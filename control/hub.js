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

export function createHub(deps) {
    const { registry, bus, bans, perms, auth, saves, travel } = deps;
    const options = deps.options || {};
    const keys = deps.keys || {};
    const now = options.now || (() => Date.now());
    const controlStartedAt = options.controlStartedAt || Date.now();
    const helloTimeoutMs = options.helloTimeoutMs || 5000;
    const maxQueryLength = options.maxQueryLength || 2000;
    // Info log only: ids, kinds, outcomes. Keys and secrets stay out.
    // log: false, or a function, in tests. Lines also append to logFile.
    let logStream = null;
    if (options.logFile) {
        try {
            logStream = createWriteStream(options.logFile, { flags: "a" });
            logStream.on("error", () => {
                logStream = null;
            });
        } catch {
            logStream = null;
        }
    }
    function writeLog(line) {
        if (typeof options.log === "function") {
            try {
                options.log(line);
            } catch {
                // Broken sink, drop the line.
            }
        } else if (options.log !== false) {
            console.log(line);
        }
        if (logStream) {
            try {
                logStream.write(`${new Date().toISOString()} ${line}\n`);
            } catch {
                logStream = null;
            }
        }
    }
    const log = (...args) => writeLog(`[control] ${args.join(" ")}`);

    const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_FRAME_BYTES });
    const nodeSockets = new Map();
    const lastResults = new Map();
    const ipBlocks = new Map();
    const commandRates = new Map();
    const timers = new Set();
    let upgradeHandler = null;

    function later(ms, fn) {
        const timer = setTimeout(() => {
            timers.delete(timer);
            fn();
        }, ms);
        timers.add(timer);
        return timer;
    }

    function attach(server, path = WS_PATH) {
        upgradeHandler = (req, socket, head) => {
            const pathname = (req.url || "").split("?")[0];
            if (pathname !== path) {
                return;
            }
            if (isBlocked(req)) {
                socket.destroy();
                return;
            }
            wss.handleUpgrade(req, socket, head, (ws) => onConnection(ws, req));
        };
        server.on("upgrade", upgradeHandler);
    }

    function remoteIp(req) {
        return (req.socket && req.socket.remoteAddress) || "unknown";
    }

    function isBlocked(req) {
        const entry = ipBlocks.get(remoteIp(req));
        if (!entry) {
            return false;
        }
        if (now() > entry.until) {
            ipBlocks.delete(remoteIp(req));
            return false;
        }
        return true;
    }

    function strike(req) {
        const ip = remoteIp(req);
        const entry = ipBlocks.get(ip) || { strikes: 0, until: 0 };
        entry.strikes++;
        if (entry.strikes >= 5) {
            entry.until = now() + 60_000;
            entry.strikes = 0;
        }
        ipBlocks.set(ip, entry);
    }

    function send(ws, type, data, id = null) {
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

    function sendToNode(nodeId, frame) {
        const ws = nodeSockets.get(nodeId);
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
    function tryClose(ws, code, reason) {
        try {
            ws.close(code, reason);
        } catch {
            // Already gone, nothing to do.
        }
    }

    function onConnection(ws, req) {
        const conn = {
            authed: false,
            kind: null,
            nodeId: null,
            keyDigest: null,
            discordId: null,
            identity: null,
            bucket: { tokens: 100, last: now() },
            drops: 0,
            codeAttempts: []
        };
        conn.helloTimer = later(helloTimeoutMs, () => {
            if (!conn.authed) {
                tryClose(ws, 4400, "hello timeout");
            }
        });

        ws.on("message", (raw) => onMessage(ws, conn, req, raw));
        ws.on("close", () => onClose(ws, conn));
        ws.on("error", () => {
            // A close event follows on its own.
        });
    }

    function takeToken(conn) {
        const t = now();
        conn.bucket.tokens = Math.min(100, conn.bucket.tokens + (t - conn.bucket.last) / 1000 * 20);
        conn.bucket.last = t;
        if (conn.bucket.tokens < 1) {
            return false;
        }
        conn.bucket.tokens -= 1;
        return true;
    }

    async function onMessage(ws, conn, req, raw) {
        if (!takeToken(conn)) {
            conn.drops++;
            send(ws, "error", { error: "rate_limited" });
            if (conn.drops > 50) {
                tryClose(ws, 4408, "rate limited");
            }
            return;
        }
        const allowed = !conn.authed ? ["hello"] : (conn.kind === "node" ? NODE_IN : CLIENT_IN);
        const parsed = parseFrame(raw, allowed);
        if (!parsed.ok) {
            if (!conn.authed) {
                tryClose(ws, 4400, parsed.error);
            } else {
                send(ws, "error", { error: parsed.error });
            }
            return;
        }
        const { type, id, data } = parsed.frame;
        try {
            if (!conn.authed) {
                if (type === "hello") {
                    await onHello(ws, conn, req, data);
                }
                return;
            }
            if (conn.kind === "node") {
                await onNodeFrame(ws, conn, type, id, data);
            } else {
                await onClientFrame(ws, conn, type, id, data);
            }
        } catch (err) {
            console.error(`control hub error: ${err && err.message}`);
            send(ws, "error", { error: "internal" }, id);
        }
    }

    async function onHello(ws, conn, req, data) {
        if (data.kind === "node") {
            const nodeId = (data.nodeId || "").toString();
            if (!/^[A-Za-z0-9_-]{1,32}$/.test(nodeId)) {
                log(`rejected node "${nodeId}": bad node id`);
                tryClose(ws, 4401, "bad node id");
                return;
            }
            const expected = (keys.nodeKeys && keys.nodeKeys[nodeId]) || keys.node;
            if (!keyOk(data.key, expected)) {
                strike(req);
                log(`rejected node "${nodeId}": bad key`);
                tryClose(ws, 4401, "bad key");
                return;
            }
            const digest = createHash("sha256").update(data.key).digest("hex");
            const existing = nodeSockets.get(nodeId);
            if (existing && existing !== ws) {
                if (existing.connKeyDigest !== digest) {
                    log(`rejected node "${nodeId}": id taken by another key`);
                    tryClose(ws, 4401, "node id taken");
                    return;
                }
                tryClose(existing, 4400, "replaced");
            }
            conn.authed = true;
            conn.kind = "node";
            conn.nodeId = nodeId;
            conn.keyDigest = digest;
            ws.connKeyDigest = digest;
            clearTimeout(conn.helloTimer);
            timers.delete(conn.helloTimer);
            registry.hello(nodeId, data.info || {}, data.osaVersion || null);
            nodeSockets.set(nodeId, ws);
            const caps = ((data.info && data.info.caps) || []).length;
            log(`node "${nodeId}" connected (osa ${data.osaVersion || "unknown"}, ${caps} caps)`);
            send(ws, "helloAck", { nodeId, serverTime: now(), banlistVersion: await bans.version() });
            await pushBanlist(nodeId);
            return;
        }
        if (data.kind === "bot") {
            if (!keyOk(data.key, keys.bot)) {
                strike(req);
                log("rejected bot: bad key");
                tryClose(ws, 4401, "bad key");
                return;
            }
            conn.authed = true;
            conn.kind = "bot";
            clearTimeout(conn.helloTimer);
            timers.delete(conn.helloTimer);
            // The bot multiplexes many Discord users over one socket and
            // asserts their ids per query. Control resolves each one.
            conn.discordId = (data.discordId || "").toString() || null;
            conn.identity = await resolveIdentity(conn.discordId);
            log("bot connected");
            send(ws, "helloAck", { serverTime: now() });
            return;
        }
        log(`rejected connection: bad kind "${(data.kind || "").toString().slice(0, 32)}"`);
        tryClose(ws, 4401, "bad kind");
    }

    async function resolveIdentity(discordId) {
        if (!discordId) {
            return { rank: 0, flags: [], discordId: null };
        }
        return (await perms.identityFor(discordId)) || { rank: 0, flags: [], discordId };
    }

    function validHeartbeat(data) {
        return data && typeof data === "object" &&
            (data.players === undefined || (typeof data.players === "number" && data.players >= 0)) &&
            (data.maxPlayers === undefined || typeof data.maxPlayers === "number") &&
            (data.startedAt === undefined || typeof data.startedAt === "number") &&
            (data.gameMode === undefined || Array.isArray(data.gameMode));
    }

    async function onNodeFrame(ws, conn, type, id, data) {
        switch (type) {
            case "heartbeat": {
                if (!validHeartbeat(data)) {
                    log(`node "${conn.nodeId}": bad heartbeat, ignored`);
                    send(ws, "error", { error: "bad_data" }, id);
                    return;
                }
                registry.heartbeat(conn.nodeId, data);
                break;
            }
            case "event": {
                onNodeEvent(conn.nodeId, data);
                break;
            }
            case "resolveKey": {
                // Hash the raw secret here. Store only the hash.
                const identity = await auth.resolveSecret(data.secret);
                send(ws, "resolveKeyResult", { valid: Boolean(identity), identity }, id);
                break;
            }
            case "authCode": {
                const window = conn.codeAttempts.filter((t) => now() - t < 60_000);
                window.push(now());
                conn.codeAttempts = window;
                if (window.length > 5) {
                    send(ws, "authCodeResult", { ok: false, error: "rate_limited" }, id);
                    return;
                }
                const result = await auth.redeem(data.code);
                send(ws, "authCodeResult", result, id);
                break;
            }
            case "revokeSecret": {
                const revoked = await auth.revokeSecret(data.secret);
                send(ws, "revokeSecretResult", { ok: revoked }, id);
                break;
            }
            case "saveScore": {
                const saved = saves.insert(data);
                if (saved.ok) {
                    log(`node "${conn.nodeId}" saved a score code`);
                }
                send(ws, "saveScoreResult", saved, id);
                break;
            }
            case "createTravel": {
                const destNodeId = (data.destNodeId || "").toString();
                if (!destNodeId || !registry.getNode(destNodeId)) {
                    send(ws, "createTravelResult", { ok: false, error: "unknown_destination" }, id);
                    break;
                }
                const minted = travel.mint(destNodeId, data.record);
                if (minted.ok) {
                    log(`node "${conn.nodeId}" minted a travel token for "${destNodeId}"`);
                }
                send(ws, "createTravelResult", minted, id);
                break;
            }
            case "redeemTravel": {
                const redeemed = travel.redeem(conn.nodeId, data.token);
                if (redeemed.ok) {
                    log(`node "${conn.nodeId}" redeemed a travel token`);
                }
                send(ws, "redeemTravelResult", redeemed, id);
                break;
            }
            case "commandAck": {
                bus.onAck(data.commandId, conn.nodeId, data);
                break;
            }
            default:
                log(`node "${conn.nodeId}": unexpected frame "${type}"`);
                send(ws, "error", { error: "unexpected_frame" }, id);
        }
    }

    function validPlayer(player) {
        return player && typeof player === "object" &&
            (typeof player.playerId === "string" || typeof player.playerId === "number");
    }

    function onNodeEvent(nodeId, data) {
        if (!data || typeof data !== "object") {
            return;
        }
        if (data.name === "playerJoin" && validPlayer(data.player)) {
            registry.playerJoin(nodeId, data.player);
        } else if (data.name === "playerLeave") {
            registry.playerLeave(nodeId, data.playerId);
        } else if (data.name === "playerBatch" && Array.isArray(data.players)) {
            registry.playerBatch(nodeId, data.players.filter(validPlayer).slice(0, 500));
        }
    }

    function actorKey(kind, discordId) {
        return `${kind}:${discordId || "owner"}`;
    }

    // One line per client request: who asked what, what came back.
    // Query text capped; no codes or secrets in the log line.
    function shortText(text) {
        text = (text || "").toString().replace(/\s+/g, " ").trim();
        return text.length > 120 ? `${text.slice(0, 120)}...` : text;
    }

    async function onClientFrame(ws, conn, type, id, data) {
        if (type === "totalPlayers") {
            send(ws, "totalPlayersResult", {
                totalPlayers: totalPlayers(registry.snapshot())
            }, id);
            return;
        }
        if (type === "mintCode") {
            // The discord bot mints $auth codes on behalf of its users. One
            // socket asserts many ids, so the target rides in the frame.
            const target = (data.discordId || conn.discordId || "").toString();
            if (!target) {
                log("mint: missing discordId -> bad_args");
                send(ws, "error", { error: "bad_args", detail: "discordId required" }, id);
                return;
            }
            if (!checkCommandRate(actorKey(conn.kind, target))) {
                log(`mint ${target} -> rate_limited`);
                send(ws, "error", { error: "rate_limited", detail: "too many commands, slow down" }, id);
                return;
            }
            if (data.username) {
                await perms.setUsername(target, data.username);
            }
            const minted = await auth.mintCode(target);
            if (!minted.ok) {
                log(`mint ${target} -> ${minted.error}`);
                send(ws, "error", { error: minted.error }, id);
                return;
            }
            log(`mint ${target} -> ok`);
            send(ws, "mintCodeResult", minted, id);
            return;
        }
        if (type === "saveOp") {
            const target = (data.discordId || conn.discordId || "").toString() || null;
            const result = await saveOperation(conn, data, target);
            log(`save ${data.op || "?"} ${target || "?"} -> ${result.ok ? "ok" : result.error}`);
            send(ws, "saveOpResult", result, id);
            return;
        }
        if (type === "query") {
            // Bot connections assert the acting Discord user per query.
            let identity = conn.identity;
            let key = actorKey(conn.kind, conn.discordId);
            if (data.discordId) {
                identity = await resolveIdentity(data.discordId.toString());
                key = actorKey("bot", data.discordId.toString());
            }
            const who = identity.discordId || conn.kind;
            const outcome = await queryPipeline({
                text: data.text,
                identity,
                source: conn.kind,
                label: who
            });
            if (!outcome.ok) {
                log(`query ${who} "${shortText(data.text)}" -> ${outcome.error}`);
                send(ws, "error", { error: outcome.error, detail: outcome.detail }, id);
                return;
            }
            const result = outcome.result;
            if (result.kind === "action") {
                log(`query ${who} "${shortText(data.text)}" -> action ${result.action}`);
                send(ws, "commandResult", result, id);
            } else {
                log(`query ${who} "${shortText(data.text)}" -> ${result.kind}`);
                send(ws, "queryResult", result, id);
            }
            lastResults.set(key, { ts: now(), result });
            pruneLastResults();
            return;
        }
        send(ws, "error", { error: "unexpected_frame" }, id);
    }

    function pruneLastResults() {
        for (const [key, entry] of lastResults) {
            if (now() - entry.ts > 5 * 60_000) {
                lastResults.delete(key);
            }
        }
        if (lastResults.size > 100) {
            const oldest = [...lastResults.keys()].slice(0, lastResults.size - 100);
            for (const key of oldest) {
                lastResults.delete(key);
            }
        }
    }

    // Per-actor command throttle, separate from the per-connection frame
    // bucket. Ten destructive commands a minute.
    function checkCommandRate(key) {
        const windowMs = options.commandRateWindowMs || 60_000;
        const max = options.commandRateMax || 10;
        const hits = (commandRates.get(key) || []).filter((t) => now() - t < windowMs);
        if (hits.length >= max) {
            return false;
        }
        hits.push(now());
        commandRates.set(key, hits);
        if (commandRates.size > 2000) {
            for (const [other, stamps] of commandRates) {
                const fresh = stamps.filter((t) => now() - t < windowMs);
                if (fresh.length === 0) {
                    commandRates.delete(other);
                } else {
                    commandRates.set(other, fresh);
                }
            }
        }
        return true;
    }

    async function saveOperation(conn, data, discordId) {
        const op = data.op;
        if (op === "get") {
            return saves.read(data.code);
        }
        if (op === "list") {
            return saves.list(discordId);
        }
        if (op === "restore") {
            return restoreSave(conn, data, discordId);
        }
        if (op === "restoreBan") {
            return restoreBanOperation(conn, data, discordId);
        }
        if (!discordId) {
            return { ok: false, error: "bad_args" };
        }
        if (!checkCommandRate(actorKey(conn.kind, discordId))) {
            return { ok: false, error: "rate_limited" };
        }
        if (op === "claim") {
            return saves.claim(data.code, discordId);
        }
        if (op === "discard") {
            return saves.discard(data.code, discordId);
        }
        if (op === "reinstate") {
            return saves.reinstate(data.code, discordId);
        }
        return { ok: false, error: "bad_op" };
    }

    async function restoreBanOperation(conn, data, discordId) {
        if (!discordId) {
            return { ok: false, error: "bad_args" };
        }
        if (!checkCommandRate(actorKey(conn.kind, discordId))) {
            return { ok: false, error: "rate_limited" };
        }
        const identity = await perms.identityFor(discordId);
        const allowed = perms.canRun(identity, "restore-ban");
        if (!allowed.ok) {
            return { ok: false, error: "forbidden", detail: allowed.reason };
        }
        const target = String(data.targetDiscordId || "").trim();
        if (!target) {
            return { ok: false, error: "bad_args" };
        }
        return saves.toggleRestoreBan(target, discordId, String(data.reason || "").slice(0, 256), data.durationMs);
    }

    async function restoreSave(conn, data, discordId) {
        if (!discordId) {
            return { ok: false, error: "bad_args" };
        }
        const found = saves.read(data.code);
        if (!found.ok) {
            return found;
        }
        const row = found.save;
        const target = String(data.targetDiscordId || discordId);
        if (row.expired) {
            return { ok: false, error: "expired" };
        }
        if (row.used_at) {
            return { ok: false, error: "used" };
        }
        if (row.discord_id !== target) {
            return { ok: false, error: "forbidden" };
        }
        const ban = saves.getRestoreBan(target);
        if (ban) {
            return {
                ok: false,
                error: "restore_banned",
                reason: ban.reason,
                expiresAt: ban.expires_at,
                remainingMs: Math.max(0, ban.expires_at - now())
            };
        }
        if (!data.nodeId || data.playerId === undefined) {
            return { ok: false, error: "bad_args" };
        }
        if (!checkCommandRate(actorKey(conn.kind, discordId))) {
            return { ok: false, error: "rate_limited" };
        }

        const summary = await bus.dispatch({
            type: "player.restore",
            targets: { [data.nodeId]: [data.playerId] },
            args: { score: row.score, tank: row.tank_label, tankDefs: row.tank_defs, build: row.build },
            actor: { source: "bot", user: discordId }
        });
        if (!summary.ok) {
            const failed = summary.results.find((result) => !result.ok);
            return { ok: false, error: (failed && failed.error) || "failed" };
        }
        saves.markUsed(row.secret);
        return { ok: true, score: row.score };
    }

    function needsPlayers(ast) {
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
    async function queryPipeline({ text, identity, source, label }) {
        if (typeof text !== "string" || text.length === 0 || text.length > maxQueryLength) {
            return { ok: false, error: "bad_query" };
        }
        const parsed = parseQuery(text);
        if (!parsed.ok) {
            return { ok: false, error: parsed.error, detail: parsed.detail };
        }
        const ast = parsed.ast;
        if (ast.terminal.kind === "%") {
            const last = lastResults.get(actorKey(source, identity.discordId));
            if (!last) {
                return { ok: false, error: "no_last_result" };
            }
            return { ok: true, result: last.result };
        }
        if (needsPlayers(ast)) {
            const allowed = perms.canList(identity);
            if (!allowed.ok) {
                return { ok: false, error: "forbidden", detail: allowed.reason };
            }
        }
        const evaluated = evaluate(ast, registry.snapshot(), { controlStartedAt, now });
        if (evaluated.ok === false) {
            return evaluated;
        }
        if (evaluated.kind !== "action") {
            return { ok: true, result: renderView(evaluated) };
        }
        const allowed = perms.canRun(identity, evaluated.action);
        if (!allowed.ok) {
            return { ok: false, error: "forbidden", detail: allowed.reason };
        }
        return runAction(text, evaluated, { source, label });
    }

    function stripIp(rows) {
        return rows.map((row) => {
            const copy = { ...row };
            delete copy.ip;
            return copy;
        });
    }

    function renderView(evaluated) {
        switch (evaluated.kind) {
            case "servers": return { kind: "servers", text: serversText(evaluated), rows: evaluated.rows };
            case "players":
                return { kind: "players", text: playersText({ ...evaluated, rows: stripIp(evaluated.rows) }), rows: stripIp(evaluated.rows) };
            case "ping": return { kind: "ping", text: evaluated.rows.map(serverLine).join("\n") || "No servers.", rows: evaluated.rows };
            case "count": return { kind: "count", text: countText(evaluated), ...evaluated };
            case "verbose":
                if (evaluated.of === "players") {
                    return { kind: "verbose", text: playersText({ ...evaluated, rows: stripIp(evaluated.rows) }), rows: stripIp(evaluated.rows) };
                }
                return { kind: "verbose", text: verboseText(evaluated), rows: evaluated.rows };
            case "message": return { kind: "message", text: evaluated.text };
            default: return { kind: "message", text: "Nothing to show." };
        }
    }

    function groupTargets(targets) {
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
    function playersOnIp(serverIds, pattern) {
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
        const snap = registry.snapshot();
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

    function supportedTargets(grouped) {
        const ok = {};
        const unsupported = [];
        for (const nodeId in grouped) {
            const node = registry.getNode(nodeId);
            if (!node || !nodeSockets.has(nodeId)) {
                unsupported.push({ nodeId, error: "node_unreachable" });
            } else {
                ok[nodeId] = grouped[nodeId];
            }
        }
        return { ok, unsupported };
    }

    async function runAction(text, evaluated, { source, label }) {
        if (!checkCommandRate(`${source}:${label}`)) {
            return { ok: false, error: "rate_limited", detail: "too many commands, slow down" };
        }
        const parsed = parseActionArgs(evaluated.action, evaluated.args, {
            hasTargets: evaluated.playerTargets.length > 0,
            validIp: (ip) => bans.validIp(ip)
        });
        if (!parsed.ok) {
            return parsed;
        }
        const params = parsed.params;
        const actor = { source, user: label, discordId: null };
        const lines = [];
        const summaries = [];
        let banId = null;

        async function dispatchTo(type, grouped, args, names, lineTargets = evaluated.playerTargets) {
            const { ok, unsupported } = supportedTargets(grouped);
            for (const entry of unsupported) {
                lines.push(actionLine({ action: evaluated.action, name: names[entry.nodeId] || entry.nodeId, nodeId: entry.nodeId, ok: false, error: entry.error }));
                summaries.push({ nodeId: entry.nodeId, ok: false, error: entry.error });
            }
            const nodeIds = Object.keys(ok);
            if (nodeIds.length === 0) {
                return;
            }
            // Nodes that do not know the command fail fast instead of hanging.
            const capable = {};
            for (const nodeId of nodeIds) {
                const node = registry.getNode(nodeId);
                const caps = (node && node.info && node.info.caps) || [];
                if (caps.length === 0 || caps.includes(type)) {
                    capable[nodeId] = ok[nodeId];
                } else {
                    lines.push(actionLine({ action: evaluated.action, name: names[nodeId] || nodeId, nodeId, ok: false, error: "unsupported" }));
                    summaries.push({ nodeId, ok: false, error: "unsupported" });
                }
            }
            if (Object.keys(capable).length === 0) {
                return;
            }
            const summary = await bus.dispatch({ type, targets: capable, args, actor });
            for (const result of summary.results) {
                summaries.push(result);
                const perTarget = lineTargets.filter((t) => t.nodeId === result.nodeId);
                if (perTarget.length === 0) {
                    lines.push(actionLine({ action: evaluated.action, name: result.nodeId, nodeId: result.nodeId, ok: result.ok, error: result.error }));
                }
                for (const target of perTarget) {
                    lines.push(actionLine({ action: evaluated.action, name: target.name, nodeId: result.nodeId, ok: result.ok, error: result.error }));
                }
            }
        }

        switch (evaluated.action) {
            case "reset":
                if (evaluated.playerTargets.length === 0) {
                    return { ok: false, error: "bad_args", detail: "no players in scope" };
                }
                await dispatchTo(COMMAND_TYPES.reset, groupTargets(evaluated.playerTargets), {}, namesByNode(evaluated.playerTargets));
                break;
            case "kill":
                if (evaluated.playerTargets.length === 0) {
                    return { ok: false, error: "bad_args", detail: "no players in scope" };
                }
                await dispatchTo(COMMAND_TYPES.kill, groupTargets(evaluated.playerTargets), {}, namesByNode(evaluated.playerTargets));
                break;
            case "kick":
                if (evaluated.playerTargets.length === 0) {
                    return { ok: false, error: "bad_args", detail: "no players in scope" };
                }
                await dispatchTo(COMMAND_TYPES.kick, groupTargets(evaluated.playerTargets), { reason: params.reason }, namesByNode(evaluated.playerTargets));
                break;
            case "ban": {
                if (evaluated.playerTargets.length === 0 && !params.ip) {
                    return { ok: false, error: "bad_args", detail: "no players in scope" };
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
                        targets = playersOnIp(evaluated.serverIds, params.ip);
                    }
                    grouped = Object.fromEntries(evaluated.serverIds.map((id) => [id, []]));
                    for (const target of targets) {
                        if (!grouped[target.nodeId]) {
                            grouped[target.nodeId] = [];
                        }
                        grouped[target.nodeId].push(target.playerId);
                    }
                } else {
                    grouped = groupTargets(targets);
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
                await dispatchTo(COMMAND_TYPES.tempBan, grouped, args, namesByNode(targets), targets);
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
                    await dispatchTo(COMMAND_TYPES.kick, groupTargets(targets), { reason: `banned${params.reason ? `: ${params.reason}` : ""}`, banId }, namesByNode(targets), targets);
                }
                break;
            }
            case "restart":
                if (evaluated.serverIds.length === 0) {
                    return { ok: false, error: "bad_args", detail: "no servers in scope" };
                }
                await dispatchTo(COMMAND_TYPES.restart, Object.fromEntries(evaluated.serverIds.map((id) => [id, []])), {}, {});
                break;
            case "unban": {
                if (evaluated.serverIds.length === 0) {
                    return { ok: false, error: "bad_args", detail: "no servers in scope" };
                }
                const targetBanId = normalizeBanId(params.banId);
                if (!targetBanId) {
                    return { ok: false, error: "bad_args", detail: "invalid ban id" };
                }
                await dispatchTo(COMMAND_TYPES.unban, Object.fromEntries(evaluated.serverIds.map((id) => [id, []])), { banId: targetBanId }, {});
                break;
            }
            case "broadcast": {
                if (evaluated.serverIds.length === 0) {
                    return { ok: false, error: "bad_args", detail: "no servers in scope" };
                }
                await dispatchTo(COMMAND_TYPES.broadcast, Object.fromEntries(evaluated.serverIds.map((id) => [id, []])), { message: params.message }, {});
                break;
            }
            default: return { ok: false, error: "unknown_action", detail: evaluated.action };
        }

        const okCount = summaries.filter((r) => r.ok).length;
        log(`action ${evaluated.action} by ${label}: ${okCount}/${summaries.length} ok`);
        return { ok: true, result: { kind: "action", action: evaluated.action, ok: summaries.every((r) => r.ok), lines, results: summaries, banId } };
    }

    function namesByNode(targets) {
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

    async function banEntries() {
        return (await bans.listBans()).map((ban) => ({ ip: ban.ip, reason: ban.reason, expiresAt: ban.expires_at }));
    }

    async function pushRevocation(hash) {
        const frame = wrap("revokeKey", { hash });
        for (const id of nodeSockets.keys()) {
            sendToNode(id, frame);
        }
    }

    async function pushBanlist(nodeId = null) {
        const frame = wrap("banlist", { version: await bans.version(), entries: await banEntries() });
        if (nodeId) {
            sendToNode(nodeId, frame);
            return;
        }
        for (const id of nodeSockets.keys()) {
            sendToNode(id, frame);
        }
    }

    function onClose(ws, conn) {
        if (conn.helloTimer) {
            clearTimeout(conn.helloTimer);
            timers.delete(conn.helloTimer);
        }
        pruneLastResults();
        if (conn.kind === "node" && conn.nodeId) {
            if (nodeSockets.get(conn.nodeId) === ws) {
                nodeSockets.delete(conn.nodeId);
            }
            registry.removeNode(conn.nodeId);
            if (conn.authed) {
                log(`node "${conn.nodeId}" disconnected`);
            }
        } else if (conn.kind === "bot" && conn.authed) {
            log("bot disconnected");
        }
    }

    function sweep() {
        const changed = registry.sweep();
        for (const nodeId of changed.down) {
            log(`node "${nodeId}" timed out, dropped`);
            const ws = nodeSockets.get(nodeId);
            if (ws) {
                ws.terminate();
                nodeSockets.delete(nodeId);
            }
        }
        auth.pruneCodes().catch(() => {
            // Gone with the next sweep anyway, retry then.
        });
        saves.expireDue();
        travel.expireDue();
    }

    function close() {
        for (const timer of timers) {
            clearTimeout(timer);
        }
        timers.clear();
        if (logStream) {
            try {
                logStream.end();
            } catch {
                // Already gone, nothing to flush.
            }
            logStream = null;
        }
        for (const ws of nodeSockets.values()) {
            ws.terminate();
        }
        nodeSockets.clear();
        wss.clients.forEach((ws) => {
            ws.terminate();
        });
        bus.close();
        return new Promise((resolve) => wss.close(() => resolve()));
    }

    return {
        attach,
        queryPipeline,
        sendToNode,
        pushBanlist,
        pushRevocation,
        sweep,
        close,
        nodeCount: () => nodeSockets.size
    };
}
