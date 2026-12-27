// Live state: which nodes exist and who plays on them. Hub owns timers
// and calls sweep().
import { normalizeName } from "./protocol.js";

function playerKey(nodeId, playerId) {
    return `${nodeId}:${playerId}`;
}

export class Registry {
    constructor(options = {}) {
        this.now = options.now || (() => Date.now());
        this.staleMs = options.staleMs || 15_000;
        this.downMs = options.downMs || 60_000;
        this.rowTtlMs = options.rowTtlMs || 90_000;
        this.nodes = new Map();
        this.players = new Map();
    }

    hello(nodeId, info = {}, osaVersion = null) {
        const node = this.nodes.get(nodeId) || { nodeId };
        node.info = {
            region: info.region || "",
            serverhost: info.serverhost || "",
            location: info.location || "",
            gamemode: Array.isArray(info.gamemode) ? info.gamemode : [],
            playerCap: typeof info.player_cap === "number" ? info.player_cap : 0,
            caps: Array.isArray(info.caps) ? info.caps : [],
            // Public list fields from the node, same shape local or remote.
            host: (info.host || "").toString().slice(0, 128),
            port: typeof info.port === "number" ? info.port : 0,
            displayName: (info.displayName || "Unknown").toString().slice(0, 64),
            featured: Boolean(info.featured),
            unlisted: Boolean(info.unlisted),
            private: Boolean(info.private),
            hidden: Boolean(info.hidden)
        };
        node.osaVersion = osaVersion;
        node.lastSeen = this.now();
        this.nodes.set(nodeId, node);
        return node;
    }

    heartbeat(nodeId, data = {}) {
        const node = this.nodes.get(nodeId);
        if (!node) {
            return null;
        }
        node.players = typeof data.players === "number" ? data.players : (node.players || 0);
        node.maxPlayers = typeof data.maxPlayers === "number" ? data.maxPlayers : (node.maxPlayers || 0);
        if (Array.isArray(data.gameMode)) {
            node.info.gamemode = data.gameMode;
        }
        // The display name is only set once the room starts, so it rides
        // the heartbeat instead of going stale from the early hello.
        if (typeof data.displayName === "string" && data.displayName) {
            node.info.displayName = data.displayName.slice(0, 64);
        }
        if (typeof data.startedAt === "number") {
            node.startedAt = data.startedAt;
        }
        node.lastSeen = this.now();
        return node;
    }

    touch(nodeId) {
        const node = this.nodes.get(nodeId);
        if (node) {
            node.lastSeen = this.now();
        }
    }

    statusOf(node) {
        const age = this.now() - (node.lastSeen || 0);
        if (age > this.downMs) {
            return "down";
        }
        if (age > this.staleMs) {
            return "stale";
        }
        return "online";
    }

    dropNodePlayers(nodeId) {
        for (const key of this.players.keys()) {
            if (key.startsWith(`${nodeId}:`)) {
                this.players.delete(key);
            }
        }
    }

    removeNode(nodeId) {
        this.dropNodePlayers(nodeId);
        return this.nodes.delete(nodeId);
    }

    playerJoin(nodeId, player = {}) {
        if (!this.nodes.has(nodeId) || player.playerId === undefined) {
            return null;
        }
        const row = {
            nodeId,
            playerId: player.playerId,
            name: (player.name || "").toString().slice(0, 40),
            nameKey: player.nameKey || normalizeName(player.name),
            team: player.team ?? null,
            tank: player.tank ?? null,
            level: typeof player.level === "number" ? player.level : 0,
            score: typeof player.score === "number" ? player.score : 0,
            // For ip bans. Not included in client list output.
            ip: (player.ip || "").toString().slice(0, 64) || null,
            ts: this.now()
        };
        this.players.set(playerKey(nodeId, player.playerId), row);
        return row;
    }

    playerLeave(nodeId, playerId) {
        return this.players.delete(playerKey(nodeId, playerId));
    }

    playerBatch(nodeId, list = []) {
        if (!this.nodes.has(nodeId)) {
            return 0;
        }
        let count = 0;
        for (const player of list) {
            if (player && player.playerId !== undefined) {
                this.playerJoin(nodeId, player);
                count++;
            }
        }
        return count;
    }

    // Mark stale nodes, drop down ones with their players.
    sweep() {
        const changed = { stale: [], down: [] };
        for (const [nodeId, node] of this.nodes) {
            const status = this.statusOf(node);
            if (status === "down") {
                this.removeNode(nodeId);
                changed.down.push(nodeId);
            } else if (status === "stale" && !node.wasStale) {
                node.wasStale = true;
                changed.stale.push(nodeId);
            } else if (status === "online") {
                node.wasStale = false;
            }
        }
        for (const [key, row] of this.players) {
            if (this.now() - row.ts > this.rowTtlMs) {
                this.players.delete(key);
            }
        }
        return changed;
    }

    getNode(nodeId) {
        return this.nodes.get(nodeId) || null;
    }

    nodeIds() {
        return [...this.nodes.keys()];
    }

    snapshot() {
        const ts = this.now();
        const nodeRows = [];
        for (const node of this.nodes.values()) {
            const status = this.statusOf(node);
            if (status === "down") {
                continue;
            }
            nodeRows.push({
                nodeId: node.nodeId,
                region: node.info.region,
                serverhost: node.info.serverhost,
                location: node.info.location,
                gameMode: node.info.gamemode,
                players: node.players || 0,
                maxPlayers: node.maxPlayers || 0,
                startedAt: node.startedAt || null,
                uptimeMs: node.startedAt ? Math.max(0, ts - node.startedAt) : null,
                status,
                caps: node.info.caps,
                host: node.info.host,
                port: node.info.port,
                displayName: node.info.displayName,
                featured: node.info.featured,
                unlisted: node.info.unlisted,
                private: node.info.private,
                hidden: node.info.hidden
            });
        }
        return { ts, nodes: nodeRows, players: [...this.players.values()] };
    }
}
