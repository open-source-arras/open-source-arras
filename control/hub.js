// /control WS endpoint for nodes and admin clients, query pipeline,
// action orchestration, and live feeds.
import { createWriteStream } from "fs";
import { WebSocketServer } from "ws";
import { parseQuery } from "./pipeline/parser.js";
import { evaluate, PLAYER_ACTIONS } from "./pipeline/eval.js";
import { parseActionArgs } from "./pipeline/actions.js";
import { newBanId, normalizeBanId } from "./lib/banId.js";
import { keyOk, wrap, MAX_FRAME_BYTES, NODE_IN, CLIENT_IN, parseFrame } from "./protocol.js";
import { createHash } from "crypto";
import {
    serverLine,
    serversText,
    playersText,
    countText,
    verboseText,
    actionLine
} from "./pipeline/format.js";
import { BlockList } from "net";
import { totalPlayers } from "./serverList.js";
import { CommandBus } from "#control/commands.js";

export const WS_PATH = "/control";
const COMMAND_TYPES = {
    reset: "player.resetScore",
    kill: "player.kill",
    kick: "player.kick",
    tempBan: "player.tempBan",
    unban: "server.unban",
    restart: "server.restart",
    broadcast: "server.broadcast"
};

export class Hub {
    constructor(registry, bans, perms, auth, saves, travel, keys, options) {
        this.registry = registry;
        this.bans = bans;
        this.perms = perms;
        this.auth = auth;
        this.saves = saves;
        this.travel = travel;
        this.keys = keys;
        this.now = options.now || (() => Date.now());
        this.controlStartedAt = options.controlStartedAt || Date.now();
        this.helloTimeoutMs = options.helloTimeoutMs || 5000;
        this.maxQueryLength = options.maxQueryLength || 2000;
        this.windowMs = options.commandRateWindowMs || 60_000;
        this.maxHits = options.commandRateMax || 10;
        this.miscLog = options.log;
        this.logStream = null;
        if (options.logFile) {
            try {
                this.logStream = createWriteStream(options.logFile, { flags: "a" });
                this.logStream.on("error", () => {
                    this.logStream = null;
                });
            } catch {
                this.logStream = null;
            }
        }
        this.wss = new WebSocketServer({ noServer: true, maxPayload: MAX_FRAME_BYTES });
        this.nodeSockets = new Map();
        this.lastResults = new Map();
        this.ipBlocks = new Map();
        this.commandRates = new Map();
        this.timers = new Set();
        this.bus = new CommandBus(
            this,
            {
                now: options.now,
                timeoutMs: options.commandTimeoutMs,
                retries: options.commandRetries,
                dedupeMs: options.dedupeMs
            }
        );
    }

    writeLog(line) {
        if (typeof this.logMisc === "function") {
            try {
                this.logMisc(line);
            } catch {
                // Broken sink, drop the line.
            }
        } else if (this.logMisc !== false) {
            console.log(line);
        }
        if (this.logStream) {
            try {
                this.logStream.write(`${new Date().toISOString()} ${line}\n`);
            } catch {
                this.logStream = null;
            }
        }
    }

    log(...args) {
        this.writeLog(`[control] ${args.join(" ")}`);
    }

    later(ms, fn) {
        const timer = setTimeout(() => {
            this.timers.delete(timer);
            fn();
        }, ms);
        this.timers.add(timer);
        return timer;
    }

    attach(server, path = WS_PATH) {
        server.on("upgrade", (req, socket, head) => {
            const pathname = (req.url || "").split("?")[0];
            if (pathname !== path) {
                return;
            }
            if (this.isBlocked(req)) {
                socket.destroy();
                return;
            }
            this.wss.handleUpgrade(req, socket, head, (ws) => {
                this.onConnection(ws, req);
            });
        });
    }

    remoteIp(req) {
        return (req.socket && req.socket.remoteAddress) || "unknown";
    }

    isBlocked(req) {
        const entry = this.ipBlocks.get(this.remoteIp(req));
        if (!entry) {
            return false;
        }
        if (this.now() > entry.until) {
            this.ipBlocks.delete(this.remoteIp(req));
            return false;
        }
        return true;
    }

    strike(req) {
        const ip = this.remoteIp(req);
        const entry = this.ipBlocks.get(ip) || { strikes: 0, until: 0 };
        entry.strikes++;
        if (entry.strikes >= 5) {
            entry.until = this.now() + 60_000;
            entry.strikes = 0;
        }
        this.ipBlocks.set(ip, entry);
    }

    send(ws, type, data, id = null) {
        if (ws.readyState !== 1) {
            return false;
        }
        try {
            ws.send(wrap(type, data, id));
            return true;
        } catch {
            return false;
        }
    }

    sendToNode(nodeId, frame) {
        const ws = this.nodeSockets.get(nodeId);
        if (!ws || ws.readyState !== 1) {
            return false;
        }
        try {
            ws.send(frame);
            return true;
        } catch {
            return false;
        }
    }

    // Half-dead sockets throw on close; callers do not care.
    tryClose(ws, code, reason) {
        try {
            ws.close(code, reason);
        } catch {
            // Already gone, nothing to do.
        }
    }

    onConnection(ws, req) {
        const conn = {
            authed: false,
            kind: null,
            nodeId: null,
            keyDigest: null,
            discordId: null,
            identity: null,
            bucket: { tokens: 100, last: this.now() },
            drops: 0,
            codeAttempts: []
        };
        conn.helloTimer = this.later(this.helloTimeoutMs, () => {
            if (!conn.authed) {
                this.tryClose(ws, 4400, "hello timeout");
            }
        });

        ws.on("message", (raw) => this.onMessage(ws, conn, req, raw));
        ws.on("close", () => this.onClose(ws, conn));
        ws.on("error", () => {
            // A close event follows on its own.
        });
    }

    takeToken(conn) {
        const t = this.now();
        conn.bucket.tokens = Math.min(100, conn.bucket.tokens + (t - conn.bucket.last) / 1000 * 20);
        conn.bucket.last = t;
        if (conn.bucket.tokens < 1) {
            return false;
        }
        conn.bucket.tokens -= 1;
        return true;
    }

    async onMessage(ws, conn, req, raw) {
        if (!this.takeToken(conn)) {
            conn.drops++;
            this.send(ws, "error", { error: "rate_limited" });
            if (conn.drops > 50) {
                this.tryClose(ws, 4408, "rate limited");
            }
            return;
        }
        const allowed = !conn.authed ? ["hello"] : (conn.kind === "node" ? NODE_IN : CLIENT_IN);
        const parsed = parseFrame(raw, allowed);
        if (!parsed.ok) {
            if (!conn.authed) {
                this.tryClose(ws, 4400, parsed.error);
            } else {
                this.send(ws, "error", { error: parsed.error });
            }
            return;
        }
        const { type, id, data } = parsed.frame;
        try {
            if (!conn.authed) {
                if (type === "hello") {
                    await this.onHello(ws, conn, req, data);
                }
                return;
            }
            if (conn.kind === "node") {
                await this.onNodeFrame(ws, conn, type, id, data);
            } else {
                await this.onClientFrame(ws, conn, type, id, data);
            }
        } catch (err) {
            console.error(`control hub error: ${err && err.message}`);
            this.send(ws, "error", { error: "internal" }, id);
        }
    }

    async onHello(ws, conn, req, data) {
        if (data.kind === "node") {
            const nodeId = (data.nodeId || "").toString();
            if (!/^[A-Za-z0-9_-]{1,32}$/.test(nodeId)) {
                this.log(`rejected node "${nodeId}": bad node id`);
                this.tryClose(ws, 4401, "bad node id");
                return;
            }
            const expected = (this.keys.nodeKeys && this.keys.nodeKeys[nodeId]) || this.keys.node;
            if (!keyOk(data.key, expected)) {
                this.strike(req);
                this.log(`rejected node "${nodeId}": bad key`);
                this.tryClose(ws, 4401, "bad key");
                return;
            }
            const digest = createHash("sha256").update(data.key).digest("hex");
            const existing = this.nodeSockets.get(nodeId);
            if (existing && existing !== ws) {
                if (existing.connKeyDigest !== digest) {
                    this.log(`rejected node "${nodeId}": id taken by another key`);
                    this.tryClose(ws, 4401, "node id taken");
                    return;
                }
                this.tryClose(existing, 4400, "replaced");
            }
            conn.authed = true;
            conn.kind = "node";
            conn.nodeId = nodeId;
            conn.keyDigest = digest;
            ws.connKeyDigest = digest;
            clearTimeout(conn.helloTimer);
            this.timers.delete(conn.helloTimer);
            this.registry.hello(nodeId, data.info || {}, data.osaVersion || null);
            this.nodeSockets.set(nodeId, ws);
            const caps = ((data.info && data.info.caps) || []).length;
            this.log(`node "${nodeId}" connected (osa ${data.osaVersion || "unknown"}, ${caps} caps)`);
            this.send(ws, "helloAck", { nodeId, serverTime: this.now(), banlistVersion: await this.bans.version() });
            await this.pushBanlist(nodeId);
            return;
        }
        if (data.kind === "bot") {
            if (!keyOk(data.key, this.keys.bot)) {
                this.strike(req);
                this.log("rejected bot: bad key");
                this.tryClose(ws, 4401, "bad key");
                return;
            }
            conn.authed = true;
            conn.kind = "bot";
            clearTimeout(conn.helloTimer);
            this.timers.delete(conn.helloTimer);
            // The bot multiplexes many Discord users over one socket and
            // asserts their ids per query. Control resolves each one.
            conn.discordId = (data.discordId || "").toString() || null;
            conn.identity = await this.resolveIdentity(conn.discordId);
            this.log("bot connected");
            this.send(ws, "helloAck", { serverTime: this.now() });
            return;
        }
        this.log(`rejected connection: bad kind "${(data.kind || "").toString().slice(0, 32)}"`);
        this.tryClose(ws, 4401, "bad kind");
    }

    async resolveIdentity(discordId) {
        if (!discordId) {
            return { rank: 0, flags: [], discordId: null };
        }
        return (await this.perms.identityFor(discordId)) || { rank: 0, flags: [], discordId };
    }

    validHeartbeat(data) {
        return data && typeof data === "object" &&
            (data.players === undefined || (typeof data.players === "number" && data.players >= 0)) &&
            (data.maxPlayers === undefined || typeof data.maxPlayers === "number") &&
            (data.startedAt === undefined || typeof data.startedAt === "number") &&
            (data.gameMode === undefined || Array.isArray(data.gameMode));
    }

    async onNodeFrame(ws, conn, type, id, data) {
        switch (type) {
            case "heartbeat": {
                if (!this.validHeartbeat(data)) {
                    this.log(`node "${conn.nodeId}": bad heartbeat, ignored`);
                    this.send(ws, "error", { error: "bad_data" }, id);
                    return;
                }
                this.registry.heartbeat(conn.nodeId, data);
                break;
            }
            case "event": {
                this.onNodeEvent(conn.nodeId, data);
                break;
            }
            case "resolveKey": {
                // Hash the raw secret here. Store only the hash.
                const identity = await this.auth.resolveSecret(data.secret);
                this.send(ws, "resolveKeyResult", { valid: Boolean(identity), identity }, id);
                break;
            }
            case "this.authCode": {
                const window = conn.codeAttempts.filter((t) => this.now() - t < 60_000);
                window.push(this.now());
                conn.codeAttempts = window;
                if (window.length > 5) {
                    this.send(ws, "this.authCodeResult", { ok: false, error: "rate_limited" }, id);
                    return;
                }
                const result = await this.auth.redeem(data.code);
                this.send(ws, "this.authCodeResult", result, id);
                break;
            }
            case "revokeSecret": {
                const revoked = await this.auth.revokeSecret(data.secret);
                this.send(ws, "revokeSecretResult", { ok: revoked }, id);
                break;
            }
            case "saveScore": {
                const saved = this.saves.insert(data);
                if (saved.ok) {
                    this.log(`node "${conn.nodeId}" saved a score code`);
                }
                this.send(ws, "saveScoreResult", saved, id);
                break;
            }
            case "createTravel": {
                const destNodeId = (data.destNodeId || "").toString();
                if (!destNodeId || !this.registry.getNode(destNodeId)) {
                    this.send(ws, "createTravelResult", { ok: false, error: "unknown_destination" }, id);
                    break;
                }
                const minted = this.travel.mint(destNodeId, data.record);
                if (minted.ok) {
                    this.log(`node "${conn.nodeId}" minted a this.travel token for "${destNodeId}"`);
                }
                this.send(ws, "createTravelResult", minted, id);
                break;
            }
            case "redeemTravel": {
                const redeemed = this.travel.redeem(conn.nodeId, data.token);
                if (redeemed.ok) {
                    this.log(`node "${conn.nodeId}" redeemed a this.travel token`);
                }
                this.send(ws, "redeemTravelResult", redeemed, id);
                break;
            }
            case "commandAck": {
                this.bus.onAck(data.commandId, conn.nodeId, data);
                break;
            }
            default:
                this.log(`node "${conn.nodeId}": unexpected frame "${type}"`);
                this.send(ws, "error", { error: "unexpected_frame" }, id);
        }
    }

    validPlayer(player) {
        return player && typeof player === "object" &&
            (typeof player.playerId === "string" || typeof player.playerId === "number");
    }

    onNodeEvent(nodeId, data) {
        if (!data || typeof data !== "object") {
            return;
        }
        if (data.name === "playerJoin" && this.validPlayer(data.player)) {
            this.registry.playerJoin(nodeId, data.player);
        } else if (data.name === "playerLeave") {
            this.registry.playerLeave(nodeId, data.playerId);
        } else if (data.name === "playerBatch" && Array.isArray(data.players)) {
            this.registry.playerBatch(nodeId, data.players.filter(this.validPlayer).slice(0, 500));
        }
    }

    actorKey(kind, discordId) {
        return `${kind}:${discordId || "owner"}`;
    }

    // One line per client request: who asked what, what came back.
    // Query text capped; no codes or secrets in the this.log line.
    shortText(text) {
        text = (text || "").toString().replace(/\s+/g, " ").trim();
        return text.length > 120 ? `${text.slice(0, 120)}...` : text;
    }

    async onClientFrame(ws, conn, type, id, data) {
        if (type === "totalPlayers") {
            this.send(ws, "totalPlayersResult", {
                totalPlayers: totalPlayers(this.registry.snapshot())
            }, id);
            return;
        }
        if (type === "mintCode") {
            // The discord bot mints $this.auth codes on behalf of its users. One
            // socket asserts many ids, so the target rides in the frame.
            const target = (data.discordId || conn.discordId || "").toString();
            if (!target) {
                this.log("mint: missing discordId -> bad_args");
                this.send(ws, "error", { error: "bad_args", detail: "discordId required" }, id);
                return;
            }
            if (!this.checkCommandRate(this.actorKey(conn.kind, target))) {
                this.log(`mint ${target} -> rate_limited`);
                this.send(ws, "error", { error: "rate_limited", detail: "too many commands, slow down" }, id);
                return;
            }
            if (data.username) {
                await this.perms.setUsername(target, data.username);
            }
            const minted = await this.auth.mintCode(target);
            if (!minted.ok) {
                this.log(`mint ${target} -> ${minted.error}`);
                this.send(ws, "error", { error: minted.error }, id);
                return;
            }
            this.log(`mint ${target} -> ok`);
            this.send(ws, "mintCodeResult", minted, id);
            return;
        }
        if (type === "saveOp") {
            const target = (data.discordId || conn.discordId || "").toString() || null;
            const result = await this.saveOperation(conn, data, target);
            this.log(`save ${data.op || "?"} ${target || "?"} -> ${result.ok ? "ok" : result.error}`);
            this.send(ws, "saveOpResult", result, id);
            return;
        }
        if (type === "query") {
            // Bot connections assert the acting Discord user per query.
            let identity = conn.identity;
            let key = this.actorKey(conn.kind, conn.discordId);
            if (data.discordId) {
                identity = await this.resolveIdentity(data.discordId.toString());
                key = this.actorKey("bot", data.discordId.toString());
            }
            const who = identity.discordId || conn.kind;
            const outcome = await this.queryPipeline({
                text: data.text,
                identity,
                source: conn.kind,
                label: who
            });
            if (!outcome.ok) {
                this.log(`query ${who} "${this.shortText(data.text)}" -> ${outcome.error}`);
                this.send(ws, "error", { error: outcome.error, detail: outcome.detail }, id);
                return;
            }
            const result = outcome.result;
            if (result.kind === "action") {
                this.log(`query ${who} "${this.shortText(data.text)}" -> action ${result.action}`);
                this.send(ws, "commandResult", result, id);
            } else {
                this.log(`query ${who} "${this.shortText(data.text)}" -> ${result.kind}`);
                this.send(ws, "queryResult", result, id);
            }
            this.lastResults.set(key, { ts: this.now(), result });
            this.pruneLastResults();
            return;
        }
        this.send(ws, "error", { error: "unexpected_frame" }, id);
    }

    pruneLastResults() {
        for (const [key, entry] of this.lastResults) {
            if (this.now() - entry.ts > 300_000) {
                this.lastResults.delete(key);
            }
        }
        if (this.lastResults.size > 100) {
            const oldest = [...this.lastResults.keys()].slice(0, this.lastResults.size - 100);
            for (const key of oldest) {
                this.lastResults.delete(key);
            }
        }
    }

    // Per-actor command throttle, separate from the per-connection frame
    // bucket. Ten destructive commands a minute.
    checkCommandRate(key) {
        const hits = (this.commandRates.get(key) || []).filter((t) => this.now() - t < this.windowMs);
        if (hits.length >= this.maxHits) {
            return false;
        }
        hits.push(this.now());
        this.commandRates.set(key, hits);
        if (this.commandRates.size > 2000) {
            for (const [other, stamps] of this.commandRates) {
                const fresh = stamps.filter((t) => this.now() - t < this.windowMs);
                if (fresh.length === 0) {
                    this.commandRates.delete(other);
                } else {
                    this.commandRates.set(other, fresh);
                }
            }
        }
        return true;
    }

    async saveOperation(conn, data, discordId) {
        const op = data.op;
        if (op === "get") {
            return this.saves.read(data.code);
        }
        if (op === "list") {
            return this.saves.list(discordId);
        }
        if (op === "restore") {
            return this.restoreSave(conn, data, discordId);
        }
        if (op === "restoreBan") {
            return this.restoreBanOperation(conn, data, discordId);
        }
        if (!discordId) {
            return {
                ok: false,
                error: "bad_args"
            };
        }
        if (!this.checkCommandRate(this.actorKey(conn.kind, discordId))) {
            return {
                ok: false,
                error: "rate_limited"
            };
        }
        if (op === "claim") {
            return this.saves.claim(data.code, discordId);
        }
        if (op === "discard") {
            return this.saves.discard(data.code, discordId);
        }
        if (op === "reinstate") {
            return this.saves.reinstate(data.code, discordId);
        }
        return {
            ok: false,
            error: "bad_op"
        };
    }

    async restoreBanOperation(conn, data, discordId) {
        if (!discordId) {
            return {
                ok: false,
                error: "bad_args"
            };
        }
        if (!this.checkCommandRate(this.actorKey(conn.kind, discordId))) {
            return {
                ok: false,
                error: "rate_limited"
            };
        }
        const identity = await this.perms.identityFor(discordId);
        const allowed = this.perms.canRun(identity, "restore-ban");
        if (!allowed.ok) {
            return {
                ok: false,
                error: "forbidden",
                detail: allowed.reason
            };
        }
        const target = String(data.targetDiscordId || "").trim();
        if (!target) {
            return {
                ok: false,
                error: "bad_args"
            };
        }
        return this.saves.toggleRestoreBan(target, discordId, String(data.reason || "").slice(0, 256), data.durationMs);
    }

    async restoreSave(conn, data, discordId) {
        if (!discordId) {
            return {
                ok: false,
                error: "bad_args"
            };
        }
        const found = this.saves.read(data.code);
        if (!found.ok) {
            return found;
        }
        const row = found.save;
        const target = String(data.targetDiscordId || discordId);
        if (row.expired) {
            return {
                ok: false,
                error: "expired"
            };
        }
        if (row.used_at) {
            return {
                ok: false,
                error: "used"
            };
        }
        if (row.discord_id !== target) {
            return {
                ok: false,
                error: "forbidden"
            };
        }
        const ban = this.saves.getRestoreBan(target);
        if (ban) {
            return {
                ok: false,
                error: "restore_banned",
                reason: ban.reason,
                expiresAt: ban.expires_at,
                remainingMs: Math.max(0, ban.expires_at - this.now())
            };
        }
        if (!data.nodeId || data.playerId === undefined) {
            return {
                ok: false,
                error: "bad_args"
            };
        }
        if (!this.checkCommandRate(this.actorKey(conn.kind, discordId))) {
            return {
                ok: false,
                error: "rate_limited"
            };
        }

        const summary = await this.bus.dispatch({
            type: "player.restore",
            targets: { [data.nodeId]: [data.playerId] },
            args: { score: row.score, tank: row.tank_label, tankDefs: row.tank_defs, build: row.build },
            actor: { source: "bot", user: discordId }
        });
        if (!summary.ok) {
            const failed = summary.results.find((result) => !result.ok);
            return {
                ok: false,
                error: (failed & failed.error) || "failed"
            };
        }
        this.saves.markUsed(row.secret);
        return {
            ok: true,
            score: row.score
        };
    }

    needsPlayers(ast) {
        if (ast.input === "players") {
            return true;
        }
        if (ast.ops.some((op) => op.input === "players")) {
            return true;
        }
        if (ast.terminal.kind === "players") {
            return true;
        }
        if (ast.terminal.kind === "verbose") {
            return true;
        }
        if (ast.terminal.kind === "action" && PLAYER_ACTIONS.includes(ast.terminal.action)) {
            return true;
        }
        return false;
    }

    // Shared by WS queries and the REST api. Returns outcomes, no throws.
    async queryPipeline({ text, identity, source, label }) {
        if (typeof text !== "string" || text.length === 0 || text.length > this.maxQueryLength) {
            return {
                ok: false,
                error: "bad_query"
            };
        }
        const parsed = parseQuery(text);
        if (!parsed.ok) {
            return {
                ok: false,
                error: parsed.error, detail: parsed.detail
            };
        }
        const ast = parsed.ast;
        if (ast.terminal.kind === "%") {
            const last = this.lastResults.get(this.actorKey(source, identity.discordId));
            if (!last) {
                return {
                    ok: false,
                    error: "no_last_result"
                };
            }
            return {
                ok: true,
                result: last.result
            };
        }
        if (this.needsPlayers(ast)) {
            const allowed = this.perms.canList(identity);
            if (!allowed.ok) {
                return {
                    ok: false,
                    error: "forbidden",
                    detail: allowed.reason
                };
            }
        }
        const evaluated = evaluate(ast, this.registry.snapshot(), {
            controlStartedAt: this.controlStartedAt,
            now: this.now
        });
        if (evaluated.ok === false) {
            return evaluated;
        }
        if (evaluated.kind !== "action") {
            return {
                ok: true,
                result: this.renderView(evaluated)
            };
        }
        const allowed = this.perms.canRun(identity, evaluated.action);
        if (!allowed.ok) {
            return {
                ok: false,
                error: "forbidden",
                detail: allowed.reason
            };
        }
        return this.runAction(text, evaluated, { source, label });
    }

    stripIp(rows) {
        return rows.map((row) => {
            const copy = { ...row };
            delete copy.ip;
            return copy;
        });
    }

    renderView(evaluated) {
        switch (evaluated.kind) {
            case "servers": return {
                kind: "servers",
                text: serversText(evaluated),
                rows: evaluated.rows
            };
            case "players":
                return {
                    kind: "players",
                    text: playersText({
                        ...evaluated,
                        rows: this.stripIp(evaluated.rows)
                    }),
                    rows: this.stripIp(evaluated.rows)
                };
            case "ping": return {
                kind: "ping",
                text: evaluated.rows.map(serverLine).join("\n") || "No servers.",
                rows: evaluated.rows
            };
            case "count": return {
                kind: "count",
                text: countText(evaluated),
                ...evaluated
            };
            case "verbose":
                if (evaluated.of === "players") {
                    return {
                        kind: "verbose",
                        text: playersText({
                            ...evaluated,
                            rows: this.stripIp(evaluated.rows)
                        }),
                        rows: this.stripIp(evaluated.rows)
                    };
                }
                return {
                    kind: "verbose",
                    text: verboseText(evaluated),
                    rows: evaluated.rows
                };
            case "message": return {
                kind: "message",
                text: evaluated.text
            };
            default: return {
                kind: "message",
                text: "Nothing to show."
            };
        }
    }

    groupTargets(targets) {
        const grouped = {};
        for (const target of targets) {
            if (!grouped[target.nodeId]) {
                grouped[target.nodeId] = [];
            }
            grouped[target.nodeId].push(target.playerId);
        }
        return grouped;
    }

    // Who is online from a ban pattern right now. CIDR and single addresses
    // both work; mapped forms are normalized the same way the node does.
    playersOnIp(serverIds, pattern) {
        const rules = new BlockList();
        try {
            if (pattern.includes("/")) {
                const [base, mask] = pattern.split("/");
                rules.addSubnet(base, Number(mask));
            } else {
                rules.addAddress(pattern);
            }
        } catch {
            return [];
        }
        const snap = this.registry.snapshot();
        const hits = [];
        for (const row of snap.players) {
            if (!serverIds.includes(row.nodeId) || !row.ip) {
                continue;
            }
            let text = row.ip.toString().trim().toLowerCase();
            if (text.startsWith("::ffff:")) {
                text = text.slice(7);
            }
            try {
                if (rules.check(text)) {
                    hits.push({ nodeId: row.nodeId, playerId: row.playerId, name: row.name, ip: row.ip });
                }
            } catch {
                continue;
            }
        }
        return hits;
    }

    supportedTargets(grouped) {
        const ok = {};
        const unsupported = [];
        for (const nodeId in grouped) {
            const node = this.registry.getNode(nodeId);
            if (!node || !this.nodeSockets.has(nodeId)) {
                unsupported.push({ nodeId, error: "node_unreachable" });
            } else {
                ok[nodeId] = grouped[nodeId];
            }
        }
        return { ok, unsupported };
    }

    async dispatchTo(type, lines, actor, action, summaries, grouped, args, names, lineTargets) {
        const { ok, unsupported } = this.supportedTargets(grouped);
        for (const entry of unsupported) {
            lines.push(actionLine({ action: action, name: names[entry.nodeId] || entry.nodeId, nodeId: entry.nodeId, ok: false, error: entry.error }));
            summaries.push({ nodeId: entry.nodeId, ok: false, error: entry.error });
        }
        const nodeIds = Object.keys(ok);
        if (nodeIds.length === 0) {
            return;
        }
        // Nodes that do not know the command fail fast instead of hanging.
        const capable = {};
        for (const nodeId of nodeIds) {
            const node = this.registry.getNode(nodeId);
            const caps = (node && node.info && node.info.caps) || [];
            if (caps.length === 0 || caps.includes(type)) {
                capable[nodeId] = ok[nodeId];
            } else {
                lines.push(actionLine({ action: action, name: names[nodeId] || nodeId, nodeId, ok: false, error: "unsupported" }));
                summaries.push({ nodeId, ok: false, error: "unsupported" });
            }
        }
        if (Object.keys(capable).length === 0) {
            return;
        }
        const summary = await this.bus.dispatch({ type, targets: capable, args, actor });
        for (const result of summary.results) {
            summaries.push(result);
            const perTarget = lineTargets.filter((t) => t.nodeId === result.nodeId);
            if (perTarget.length === 0) {
                lines.push(actionLine({ action: action, name: result.nodeId, nodeId: result.nodeId, ok: result.ok, error: result.error }));
            }
            for (const target of perTarget) {
                lines.push(actionLine({ action: action, name: target.name, nodeId: result.nodeId, ok: result.ok, error: result.error }));
            }
        }
    }

    async runAction(text, evaluated, { source, label }) {
        if (!this.checkCommandRate(`${source}:${label}`)) {
            return {
                ok: false,
                error: "rate_limited",
                detail: "too many commands, slow down"
            };
        }
        const parsed = parseActionArgs(evaluated.action, evaluated.args, {
            hasTargets: evaluated.playerTargets.length > 0,
            validIp: (ip) => this.bans.validIp(ip)
        });
        if (!parsed.ok) {
            return parsed;
        }
        const params = parsed.params;
        const actor = { source, user: label, discordId: null };
        const lines = [];
        const summaries = [];
        let banId = null;

        switch (evaluated.action) {
            case "reset":
                if (evaluated.playerTargets.length === 0) {
                    return {
                        ok: false,
                        error: "bad_args",
                        detail: "no players in scope"
                    };
                }
                await this.dispatchTo(
                    COMMAND_TYPES.reset,
                    lines,
                    actor,
                    evaluated.action,
                    summaries,
                    this.groupTargets(evaluated.playerTargets),
                    {},
                    this.namesByNode(evaluated.playerTargets),
                    evaluated.playerTargets
                );
                break;
            case "kill":
                if (evaluated.playerTargets.length === 0) {
                    return {
                        ok: false,
                        error: "bad_args",
                        detail: "no players in scope"
                    };
                }
                await this.dispatchTo(
                    COMMAND_TYPES.kill,
                    lines,
                    actor,
                    evaluated.action,
                    summaries,
                    this.groupTargets(evaluated.playerTargets),
                    {},
                    this.namesByNode(evaluated.playerTargets),
                    evaluated.playerTargets
                );
                break;
            case "kick":
                if (evaluated.playerTargets.length === 0) {
                    return {
                        ok: false,
                        error: "bad_args",
                        detail: "no players in scope"
                    };
                }
                await this.dispatchTo(
                    COMMAND_TYPES.kick,
                    lines,
                    actor,
                    evaluated.action,
                    summaries,
                    this.groupTargets(evaluated.playerTargets),
                    { reason: params.reason },
                    this.namesByNode(evaluated.playerTargets),
                    evaluated.playerTargets
                );
                break;
            case "ban": {
                if (evaluated.playerTargets.length === 0 && !params.ip) {
                    return {
                        ok: false,
                        error: "bad_args",
                        detail: "no players in scope"
                    };
                }
                banId = newBanId("moderator");
                // Node-local temp ban: memory only, gone on restart.
                // Not in the DB, not pushed to other nodes.
                let targets = evaluated.playerTargets;
                let grouped;
                if (params.ip) {
                    // Every scoped node holds the ip. Also pull whoever is
                    // online from that address so they get kicked now.
                    if (targets.length === 0) {
                        targets = this.playersOnIp(evaluated.serverIds, params.ip);
                    }
                    grouped = Object.fromEntries(evaluated.serverIds.map((id) => [id, []]));
                    for (const target of targets) {
                        if (!grouped[target.nodeId]) {
                            grouped[target.nodeId] = [];
                        }
                        grouped[target.nodeId].push(target.playerId);
                    }
                } else {
                    grouped = this.groupTargets(targets);
                }
                const args = { reason: params.reason, banId };
                if (params.durationMs != null) {
                    args.durationMs = params.durationMs;
                }
                if (params.ip) {
                    args.ip = params.ip;
                }
                const before = summaries.length;
                const firstLine = lines.length;
                await this.dispatchTo(
                    COMMAND_TYPES.tempBan,
                    lines,
                    actor,
                    evaluated.action,
                    summaries,
                    grouped,
                    args,
                    this.namesByNode(targets),
                    targets
                );
                lines.length = firstLine;
                for (const summary of summaries.slice(before)) {
                    const scoped = targets.filter((t) => t.nodeId === summary.nodeId);
                    if (scoped.length === 0) {
                        lines.push(summary.ok ? `tempban ok: ${params.ip || summary.nodeId}`
                            : `tempban failed: ${summary.nodeId} (${summary.error || "failed"})`);
                    }
                    for (const target of scoped) {
                        lines.push(summary.ok ? `tempban ok: ${target.name} (${target.nodeId})`
                            : `tempban failed: ${target.name} (${target.nodeId}, ${summary.error || "failed"})`);
                    }
                }
                if (targets.length > 0) {
                    await this.dispatchTo(
                        COMMAND_TYPES.kick,
                        lines,
                        actor,
                        evaluated.action,
                        summaries,
                        this.groupTargets(targets),
                        {
                            reason: `banned${params.reason ? `: ${params.reason}` : ""}`,
                            banId
                        },
                        this.namesByNode(targets),
                        targets
                    );
                }
                break;
            }
            case "restart":
                if (evaluated.serverIds.length === 0) {
                    return {
                        ok: false,
                        error: "bad_args",
                        detail: "no servers in scope"
                    };
                }
                await this.dispatchTo(
                    COMMAND_TYPES.restart,
                    lines,
                    actor,
                    evaluated.action,
                    summaries,
                    Object.fromEntries(evaluated.serverIds.map((id) => [id, []])),
                    {},
                    {},
                    evaluated.playerTargets
                );
                break;
            case "unban": {
                if (evaluated.serverIds.length === 0) {
                    return {
                        ok: false,
                        error: "bad_args",
                        detail: "no servers in scope"
                    };
                }
                const targetBanId = normalizeBanId(params.banId);
                if (!targetBanId) {
                    return {
                        ok: false,
                        error: "bad_args",
                        detail: "invalid ban id"
                    };
                }
                await this.dispatchTo(
                    COMMAND_TYPES.unban,
                    lines,
                    actor,
                    evaluated.action,
                    summaries,
                    Object.fromEntries(evaluated.serverIds.map((id) => [id, []])),
                    { banId: targetBanId },
                    {},
                    evaluated.playerTargets
                );
                break;
            }
            case "broadcast": {
                if (evaluated.serverIds.length === 0) {
                    return {
                        ok: false,
                        error: "bad_args",
                        detail: "no servers in scope"
                    };
                }
                await this.dispatchTo(
                    COMMAND_TYPES.broadcast,
                    lines,
                    actor,
                    evaluated.action,
                    summaries,
                    Object.fromEntries(evaluated.serverIds.map((id) => [id, []])),
                    { message: params.message },
                    {},
                    evaluated.playerTargets
                );
                break;
            }
            default: return {
                ok: false,
                error: "unknown_action",
                detail: evaluated.action
            };
        }

        const okCount = summaries.filter((r) => r.ok).length;
        this.log(`action ${evaluated.action} by ${label}: ${okCount}/${summaries.length} ok`);
        return {
            ok: true,
            result: {
                kind: "action",
                action: evaluated.action,
                ok: summaries.every((r) => r.ok),
                lines,
                results: summaries,
                banId
            }
        };
    }

    namesByNode(targets) {
        const names = {};
        for (const target of targets) {
            if (!names[target.nodeId]) {
                names[target.nodeId] = [];
            }
            names[target.nodeId].push(target.name);
        }
        for (const nodeId in names) {
            names[nodeId] = names[nodeId].join(", ");
        }
        return names;
    }

    async banEntries() {
        return (await this.bans.listBans()).map((ban) => ({ ip: ban.ip, reason: ban.reason, expiresAt: ban.expires_at }));
    }

    async pushRevocation(hash) {
        const frame = wrap("revokeKey", { hash });
        for (const id of this.nodeSockets.keys()) {
            this.sendToNode(id, frame);
        }
    }

    async pushBanlist(nodeId = null) {
        const frame = wrap("banlist", {
            version: await this.bans.version(),
            entries: await this.banEntries()
        });
        if (nodeId) {
            this.sendToNode(nodeId, frame);
            return;
        }
        for (const id of this.nodeSockets.keys()) {
            this.sendToNode(id, frame);
        }
    }

    onClose(ws, conn) {
        if (conn.helloTimer) {
            clearTimeout(conn.helloTimer);
            this.timers.delete(conn.helloTimer);
        }
        this.pruneLastResults();
        if (conn.kind === "node" && conn.nodeId) {
            if (this.nodeSockets.get(conn.nodeId) === ws) {
                this.nodeSockets.delete(conn.nodeId);
            }
            this.registry.removeNode(conn.nodeId);
            if (conn.authed) {
                this.log(`node "${conn.nodeId}" disconnected`);
            }
        } else if (conn.kind === "bot" && conn.authed) {
            this.log("bot disconnected");
        }
    }

    sweep() {
        const changed = this.registry.sweep();
        for (const nodeId of changed.down) {
            this.log(`node "${nodeId}" timed out, dropped`);
            const ws = this.nodeSockets.get(nodeId);
            if (ws) {
                ws.terminate();
                this.nodeSockets.delete(nodeId);
            }
        }
        this.auth.pruneCodes().catch(() => {
            // Gone with the next sweep anyway, retry then.
        });
        this.saves.expireDue();
        this.travel.expireDue();
    }

    close() {
        for (const timer of this.timers) {
            clearTimeout(timer);
        }
        this.timers.clear();
        if (this.logStream) {
            try {
                this.logStream.end();
            } catch {
                // Already gone, nothing to flush.
            }
            this.logStream = null;
        }
        for (const ws of this.nodeSockets.values()) {
            ws.terminate();
        }
        this.nodeSockets.clear();
        this.wss.clients.forEach((ws) => {
            ws.terminate();
        });
        this.bus.close();
        return new Promise((resolve) => this.wss.close(() => resolve()));
    }
}
