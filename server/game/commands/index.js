import { gameManager } from "#server/game.js";
import { definitionMap, flatten, setSyncedTimeout } from "#globals";
import { banMessage } from "#lib/banId.js";
import { Config } from "#config";

function targets(gameManager, playerIds) {
    if (!Array.isArray(playerIds)) {
        return [];
    }
    return gameManager.socketManager.clients.filter((socket) => playerIds.includes(socket.id));
}

function bodies(gameManager, playerIds) {
    const found = [];
    for (const socket of targets(gameManager, playerIds)) {
        if (socket.player && socket.player.body) {
            found.push({ socket, body: socket.player.body });
        }
    }
    return found;
}

// Next tick while the loop runs, immediately when the room is idle.
function onTick(fn) {
    return new Promise((resolve) => {
        const run = () => {
            try {
                resolve(fn());
            } catch {
                resolve({ ok: false, error: "failed" });
            }
        };
        if (gameManager.socketManager.clients.length > 0) {
            setSyncedTimeout(run, 0);
        } else {
            setImmediate(run);
        }
    });
}

function tankKey(label) {
    return definitionMap.values().find((definition) => {
        const def = flatten({}, definition);
        return def.TYPE === "tank" && def.LABEL === label;
    });
}

// TODO: Map<> this
const handlers = {
    "player.resetScore": ({ gameManager, target }) => onTick(() => {
        const found = targets(gameManager, target.playerIds);
        let reset = 0;
        for (const socket of found) {
            const body = socket.player && socket.player.body;
            if (!body || body.isDead()) {
                continue;
            }
            const keep = Math.max(45, body.skill.level || 0);
            // Back to a fresh spawn: spawn tank, no upgrades, level 45
            // (or the player's level if higher), and the exact score of a
            // new level 45. Level holds still once earned, so it survives
            // the zeroed bar below.
            body.define({ RESET_UPGRADES: true, BATCH_UPGRADES: false });
            body.define(socket.permissions?.spawnAs || Config.spawn_class);
            body.skill.reset();
            while (body.skill.level < keep) {
                body.skill.score += body.skill.levelScore;
                body.skill.maintain();
            }
            body.skill.score = 26263;
            body.refreshBodyAttributes();
            reset++;
        }
        return { ok: true, result: `reset ${reset}/${target.playerIds.length}` };
    }),
    "player.kill": ({ gameManager, target }) => onTick(() => {
        const found = bodies(gameManager, target.playerIds);
        for (const { body } of found) {
            body.kill();
        }
        return { ok: true, result: `killed ${found.length}/${target.playerIds.length}` };
    }),
    "player.restore": ({ gameManager, target, args }) => onTick(() => {
        const found = bodies(gameManager, target.playerIds).filter(({ body }) => !body.isDead());
        if (found.length === 0) {
            return { ok: false, error: "not_found" };
        }
        const score = Math.floor(Number(args && args.score));
        if (!Number.isSafeInteger(score) || score < 0) {
            return { ok: false, error: "bad_args" };
        }
        const body = found[0].body;
        const defs = Array.isArray(args.tankDefs) && args.tankDefs.length ? args.tankDefs : (args.tank && tankKey(args.tank));
        if (defs) {
            body.define({ RESET_UPGRADES: true, BATCH_UPGRADES: false });
            body.define(Array.isArray(defs) ? defs : [defs]);
        }
        body.skill.set(args.build);
        body.skill.score = score;
        body.savedScore = score;
        body.skill.maintain();
        body.refreshBodyAttributes();
        return { ok: true, result: `restored ${body.name || body.id}` };
    }),
    "player.kick": ({ gameManager, target, args }) => onTick(() => {
        const found = targets(gameManager, target.playerIds);
        const message = args && args.banId ? banMessage(args.banId) : null;
        for (const socket of found) {
            socket.kick((args && args.reason) || "Kicked.", message);
        }
        return { ok: true, result: `kicked ${found.length}/${target.playerIds.length}` };
    }),
    "player.tempBan": ({ gameManager, target, args }) => onTick(() => {
        const node = gameManager.nodeClient;
        if (!node || typeof node.addTempBan !== "function") {
            return { ok: false, error: "unsupported" };
        }
        let ips = targets(gameManager, target.playerIds).map((socket) => socket.ip).filter(Boolean);
        if (args && args.ip) {
            ips.push(args.ip);
        }
        ips = [...new Set(ips)];
        if (ips.length === 0) {
            return { ok: false, error: "bad_args" };
        }
        // No duration means until restart, which infinity models exactly:
        // memory dies with the process or the arena, whichever comes first.
        const expiresAt = args && args.durationMs ? Date.now() + args.durationMs : Infinity;
        for (const ip of ips) {
            node.addTempBan(ip, (args && args.reason) || "", expiresAt, args && args.banId);
        }
        return { ok: true, result: `tempbanned ${ips.length}` };
    }),
    "server.restart": ({ gameManager }) => onTick(() => {
        if (gameManager.arenaClosed) {
            return { ok: false, error: "already_restarting" };
        }
        gameManager.closeArena();
        return { ok: true, result: "restarting" };
    }),
    "server.unban": ({ gameManager, args }) => onTick(() => {
        const node = gameManager.nodeClient;
        const banId = args && args.banId;
        if (!banId) {
            return { ok: false, error: "bad_args" };
        }
        if (!node || typeof node.removeTempBan !== "function") {
            return { ok: false, error: "unsupported" };
        }
        if (node.removeTempBan(banId) === 0) {
            return { ok: false, error: "unknown_ban" };
        }
        return { ok: true, result: "unbanned" };
    }),
    "server.broadcast": ({ gameManager, args }) => onTick(() => {
        if (!args || !args.message) {
            return { ok: false, error: "bad_args" };
        }
        gameManager.socketManager.broadcast(args.message);
        return { ok: true, result: "broadcast" };
    })
};

export function dispatch(gameManager, command) {
    const handler = handlers[command && command.type];
    if (!handler) {
        return Promise.resolve({ ok: false, error: "unsupported" });
    }
    return handler({
        gameManager,
        target: command.target || {},
        args: command.args || {},
        actor: command.actor || {}
    });
}

export const capabilities = Object.keys(handlers);
