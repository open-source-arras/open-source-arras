// Assemble the control server. Configuration arrives as options only.
import { randomBytes } from "crypto";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { createServer } from "http";
import { join } from "path";
import { openStore } from "./store/index.js";
import { migrateStore } from "./store/schema.js";
import { createBans } from "./bans.js";
import { createPermissions } from "./permissions.js";
import { createAuth } from "./auth.js";
import { createCommandBus } from "./commands.js";
import { createHub, WS_PATH } from "./hub.js";
import { createPanel } from "./panel.js";
import { fileURLToPath } from "url";
import { snapshotToList, totalPlayers } from "./serverList.js";
import { createSaves } from "./saves.js";
import { createTravel } from "./travel.js";
import { Registry } from "./registry.js";
import * as pkg from "./package.json" with { type: "json" };

export const PUBLIC_PATHS = new Set([
    "/getServers.json",
    "/getTotalPlayers",
    "/getSkins.json",
    "/version",
    "/isOnline",
    "/api/getAddonAuthors"
]);

function createPublicHandler(registry, auth) {
    const version = pkg.version + (process.env.CONTROL_DEV_BUILD === "1" ? "-dev" : "");

    function json(res, body) {
        res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end(JSON.stringify(body));
    }

    function dataFile(name) {
        try {
            return JSON.parse(readFileSync(join(fileURLToPath(import.meta.url), name), "utf8"));
        } catch {
            return [];
        }
    }

    return (req, res) => {
        const url = req.url || "";
        if (req.method !== "GET") {
            return false;
        }
        if (process.env.CONTROL_ALLOW_ACAO === "1") {
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
            res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        }
        switch (url.split("?")[0]) {
            case "/getServers.json":
                json(res, snapshotToList(registry.snapshot()));
                return true;
            case "/getTotalPlayers":
                json(res, totalPlayers(registry.snapshot()));
                return true;
            case "/getSkins.json":
                json(res, dataFile("skins.json"));
                return true;
            case "/version":
                json(res, { ver: version });
                return true;
            case "/isOnline":
                res.writeHead(200, { "Content-Type": "text/plain" });
                res.end("true");
                return true;
            case "/api/getAddonAuthors": {
                const token = new URL(url, "http://localhost").searchParams.get("token") || "";
                auth.resolveSecret(token).then((identity) => {
                    if (!identity || !identity.allowEditor) {
                        res.writeHead(403);
                        res.end("Forbidden");
                        return;
                    }
                    json(res, dataFile("addons.json"));
                }, () => {
                    res.writeHead(500);
                    res.end("Error");
                });
                return true;
            }
        }
        return false;
    };
}

function isLoopback(bind) {
    return bind === "localhost" || bind === "127.0.0.1" || bind === "::1" ||
        bind.startsWith("127.") || bind.startsWith("::ffff:127.");
}

function randomKey() {
    return randomBytes(24).toString("base64url");
}

function loadPepper(dataDir, provided) {
    if (provided) {
        return provided;
    }
    const file = join(dataDir, ".pepper");
    try {
        const saved = readFileSync(file, "utf8").trim();
        if (saved) {
            return saved;
        }
    } catch { /* first run, generate below */ }
    // Exclusive create: two processes booting at once must end up with one
    // pepper, or secrets stop resolving on one side.
    try {
        const pepper = randomKey();
        writeFileSync(file, `${pepper}\n`, { mode: 0o600, flag: "wx" });
        return pepper;
    } catch {
        const saved = readFileSync(file, "utf8").trim();
        if (saved) {
            return saved;
        }
        throw new Error(`cannot read or create ${file}`);
    }
}

function loadKeys(dataDir, provided) {
    if (provided && provided.node && provided.bot) {
        return { keys: provided, devKeys: false };
    }
    const file = join(dataDir, "dev-keys.json");
    try {
        const saved = JSON.parse(readFileSync(file, "utf8"));
        if (saved.node && saved.bot) {
            return { keys: saved, devKeys: true };
        }
    } catch { /* first run, generate below */ }
    try {
        const keys = { node: randomKey(), bot: randomKey() };
        writeFileSync(file, `${JSON.stringify(keys, null, 4)}\n`, { mode: 0o600, flag: "wx" });
        return { keys, devKeys: true };
    } catch {
        const saved = JSON.parse(readFileSync(file, "utf8"));
        if (saved.node && saved.bot) {
            return { keys: saved, devKeys: true };
        }
        throw new Error(`cannot read or create ${file}`);
    }
}

// Shared by both entries so standalone and embedded agree. Placeholder
// values from the committed server/.env count as unset, mixed pairs throw.
export function resolveKeysFromEnv(env = process.env) {
    let node = env.CONTROL_NODE_KEY;
    let bot = env.CONTROL_BOT_KEY;
    if (node === "ChangeControlNodeKey!") {
        node = null;
    }
    if (bot === "ChangeControlBotKey!") {
        bot = null;
    }
    if ((node && !bot) || (!node && bot)) {
        throw new Error("set both CONTROL_NODE_KEY and CONTROL_BOT_KEY, or neither for generated dev keys");
    }
    return node && bot ? { node, bot } : null;
}

export async function startControl(options = {}) {
    const port = options.port ?? 4000;
    const bind = options.bind || "127.0.0.1";
    const dataDir = options.dataDir || join(fileURLToPath(import.meta.url), "data");
    mkdirSync(dataDir, { recursive: true });

    const { keys, devKeys } = loadKeys(dataDir, options.keys);
    // Permission management stays loopback-only no matter what, so generated
    // keys on a public bind only deserve a warning, not a refusal.
    if (devKeys && options.server == null && !isLoopback(bind)) {
        console.warn("Control is using generated dev keys on a non-loopback bind. Set real CONTROL_NODE_KEY and CONTROL_BOT_KEY values.");
    }
    const pepper = loadPepper(dataDir, options.pepper);
    const now = options.now || (() => Date.now());
    const controlStartedAt = Date.now();

    const store = openStore({ filename: join(dataDir, "osa.db") });
    await migrateStore(store);
    const registry = new Registry({ now, staleMs: options.staleMs, downMs: options.downMs, rowTtlMs: options.rowTtlMs });
    const bans = createBans(store, { now });
    const perms = createPermissions(store, { now });
    const auth = createAuth(store, pepper, { now, codeTtlMs: options.codeTtlMs, perms });
    const saves = createSaves(store, { now, codeTtlMs: options.saveCodeTtlMs });
    const travel = createTravel({ now, travelTtlMs: options.travelTtlMs });
    const publicHandler = createPublicHandler(registry, auth);

    let hub = null;
    const bus = createCommandBus({
        send: (nodeId, frame) => (hub ? hub.sendToNode(nodeId, frame) : false),
        now,
        commandTimeoutMs: options.commandTimeoutMs,
        commandRetries: options.commandRetries,
        dedupeMs: options.dedupeMs
    });
    hub = createHub({
        registry, bus, bans, perms, auth, saves, travel, keys,
        options: { now, controlStartedAt, logFile: join(dataDir, "control.log"), ...options.hub }
    });

    let server = options.server || null;
    if (server) {
        // Embedded in the game webserver, it owns every path but /control.
        hub.attach(server);
    } else {
        server = createServer((req, res) => {
            if (publicHandler(req, res)) {
                return;
            }
            res.writeHead(404);
            res.end("Not found");
        });
        hub.attach(server);
        server.on("upgrade", (req, socket) => {
            if ((req.url || "").split("?")[0] !== WS_PATH) {
                socket.destroy();
            }
        });
    }

    // The standalone panel is a separate listener that only ever binds
    // loopback. No keys, reaching it means sitting at the machine or an ssh
    // tunnel. Embedded setups serve the panel from the game webserver
    // instead, where panel.js enforces loopback per request.
    const panelPort = options.panelPort ?? 4001;
    const staticDir = options.staticDir || join(fileURLToPath(import.meta.url), "panel");
    const panel = createPanel({ registry, perms, auth, hub, staticDir, panelKey: options.panelKey || null });
    let panelServer = null;
    let panelAddress = null;
    if (options.panel !== false) {
        panelServer = createServer((req, res) => panel.handler(req, res));
    }

    const sweepTimer = setInterval(() => hub.sweep(), options.sweepMs || 5000);

    let address = null;
    try {
        if (!options.server) {
            await new Promise((resolve, reject) => {
                server.on("error", reject);
                server.listen(port, bind, () => resolve());
            });
            address = server.address();
        }
        if (panelServer) {
            await new Promise((resolve, reject) => {
                panelServer.on("error", reject);
                panelServer.listen(panelPort, "127.0.0.1", () => resolve());
            });
            panelAddress = panelServer.address();
        }
    } catch (err) {
        // Close a half-booted listener so it does not squat the port.
        clearInterval(sweepTimer);
        await hub.close().catch(() => { });
        if (address) {
            await new Promise((resolve) => server.close(() => resolve()));
        }
        if (panelAddress) {
            await new Promise((resolve) => panelServer.close(() => resolve()));
        }
        store.close();
        throw err;
    }

    async function close() {
        clearInterval(sweepTimer);
        await hub.close();
        if (!options.server) {
            await new Promise((resolve) => server.close(() => resolve()));
        }
        if (panelServer) {
            await new Promise((resolve) => panelServer.close(() => resolve()));
        }
        store.close();
    }

    return {
        close,
        port: address ? address.port : null,
        bind,
        devKeys,
        controlStartedAt,
        url: address ? `http://${bind}:${address.port}` : null,
        panelPort: panelAddress ? panelAddress.port : null,
        panelUrl: panelAddress ? `http://127.0.0.1:${panelAddress.port}` : null,
        panelHandler: (req, res) => panel.handler(req, res),
        publicHandler,
        registry,
        bans,
        perms,
        auth,
        saves,
        bus,
        hub
    };
}

// The panel password. Placeholder counts as unset, there is no default
// that works: set a unique value or the panel api stays offline.
export function resolvePanelKey(env = process.env) {
    const key = env.CONTROL_PANEL_KEY;
    if (!key || key === "ChangeControlPanelKey!") {
        return null;
    }
    return key;
}
