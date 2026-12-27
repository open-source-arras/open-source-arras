// Assemble the control server. Configuration arrives as options only.
import { randomBytes } from "crypto";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { createServer } from "http";
import { join } from "path";
import { createStore } from "./store/index.js";
import { migrateStore } from "./store/schema.js";
import { Hub, WS_PATH } from "./hub.js";
import { Panel } from "./panel.js";
import { snapshotToList, totalPlayers } from "./serverList.js";
import { Registry } from "./registry.js";
import * as pkg from "./package.json" with { type: "json" };
import { Travel } from "#control/travel.js";
import { Saves } from "#control/saves.js";
import { Auth } from "#control/auth.js";
import { Permissions } from "#control/permissions.js";
import { Bans } from "#control/bans.js";

export const PUBLIC_PATHS = new Set([
    "/getServers.json",
    "/getTotalPlayers",
    "/getSkins.json",
    "/version",
    "/isOnline",
    "/api/getAddonAuthors"
]);

function json(res, body) {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(body));
}

function dataFile(name) {
    try {
        return JSON.parse(readFileSync(join(import.meta.dirname, name), "utf8"));
    } catch {
        return [];
    }
}

function publicHandler(registry, req, res) {
    const version = pkg.version + (process.env.CONTROL_DEV_BUILD === "1" ? "-dev" : "");

    const url = req.url || "";
    if (req.method !== "GET") {
        return false;
    }
    if (process.env.CONTROL_ALLOW_ACAO !== "0") {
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
            json(res, dataFile("addons.json"));
            return true;
        }
    }
    return false;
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
    if (node === "insert_control_node_key_here") {
        node = null;
    }
    if (bot === "insert_control_bot_key_here") {
        bot = null;
    }
    if ((node && !bot) || (!node && bot)) {
        throw new Error("set both CONTROL_NODE_KEY and CONTROL_BOT_KEY, or neither for generated dev keys");
    }
    return node && bot ? { node, bot } : null;
}

export class Control {
    constructor(options = {}) {
        this.url = null;
        this.panelUrl = null;
        this.port = options.port ?? 4000;
        this.panelPort = options.panelPort ?? 4001;
        this.bind = options.bind ?? "127.0.0.1";
        const dataDir = options.dataDir ?? join(import.meta.dirname, "data");
        mkdirSync(dataDir, { recursive: true });

        const { keys, devKeys } = loadKeys(dataDir, options.keys);
        // Permission management stays loopback-only no matter what, so generated
        // keys on a public bind only deserve a warning, not a refusal.
        if (devKeys && options.server == null && !isLoopback(this.bind)) {
            console.warn("Control is using generated dev keys on a non-loopback bind. Set real CONTROL_NODE_KEY and CONTROL_BOT_KEY values.");
        }
        const pepper = loadPepper(dataDir, options.pepper);
        const now = options.now || (() => Date.now());
        const controlStartedAt = now();

        this.store = createStore({
            filename: join(dataDir, "osa.db")
        });
        migrateStore(this.store);
        const bans = new Bans(this.store, { now });
        const registry = new Registry({
            now,
            staleMs: options.staleMs,
            downMs: options.downMs,
            rowTtlMs: options.rowTtlMs
        });
        const perms = new Permissions(this.store, { now });
        const auth = new Auth(this.store, pepper, {
            now,
            codeTtlMs: options.codeTtlMs,
            perms
        });
        const saves = new Saves(this.store, {
            now,
            codeTtlMs: options.saveCodeTtlMs
        });
        const travel = new Travel({
            now,
            travelTtlMs: options.travelTtlMs
        });
        this.hub = new Hub(
            registry,
            bans,
            perms,
            auth,
            saves,
            travel,
            keys,
            {
                now,
                controlStartedAt,
                logFile: join(dataDir, "control.log"),
                commandTimeoutMs: options.commandTimeoutMs,
                commandRetries: options.commandRetries,
                dedupeMs: options.dedupeMs,
                ...options.hub
            }
        );

        this.ownServer = !options.server;
        this.server = options.server;
        if (this.ownServer) {
            this.server = createServer((req, res) => {
                if (publicHandler(registry, req, res)) {
                    return;
                }
                res.writeHead(404);
                res.end("Not found");
            });
            this.server.on("upgrade", (req, socket) => {
                if ((req.url || "").split("?")[0] !== WS_PATH) {
                    socket.destroy();
                }
            });
        }
        this.hub.attach(this.server);

        // The standalone panel is a separate listener that only ever binds
        // loopback. No keys, reaching it means sitting at the machine or an ssh
        // tunnel. Embedded setups serve the panel from the game webserver
        // instead, where panel.js enforces loopback per request.
        const staticDir = options.staticDir || join(import.meta.dirname, "panel");
        const panel = new Panel({
            registry,
            perms,
            auth,
            hub: this.hub,
            staticDir,
            panelKey: options.panelKey || null
        });
        this.panelServer = null;
        if (options.panel !== false) {
            this.panelServer = createServer((req, res) => {
                panel.handler(req, res);
            });
        }

        this.sweepTimer = setInterval(() => {
            this.hub.sweep();
        }, options.sweepMs || 5000);
    }

    async start() {
        let address = null;
        let panelAddress = null;
        try {
            if (this.ownServer) {
                await new Promise((resolve, reject) => {
                    this.server.on("error", reject);
                    this.server.listen(this.port, this.bind, resolve);
                });

                address = this.server.address();
            }

            if (this.panelServer) {
                await new Promise((resolve, reject) => {
                    this.panelServer.on("error", reject);
                    this.panelServer.listen(this.panelPort, this.bind, resolve);
                });

                panelAddress = this.panelServer.address();
            }

        } catch (err) {
            clearInterval(this.sweepTimer);
            await this.hub.close().catch(() => { });

            if (address) {
                await new Promise(this.server.close);
            }

            if (panelAddress) {
                await new Promise(this.panelServer.close);
            }

            this.store.close();
            throw err;
        }

        if (address) {
            this.url = `http://${this.bind}:${address.port}`;
        }

        if (panelAddress) {
            this.panelUrl = `http://${this.bind}:${panelAddress.port}`;
        }
    }

    async close() {
        clearInterval(this.sweepTimer);
        await this.hub.close();
        if (this.ownServer) {
            await new Promise((resolve) => this.server.close(() => resolve()));
        }
        if (this.panelServer) {
            await new Promise((resolve) => this.panelServer.close(() => resolve()));
        }
        this.store.close();
    }
}

// The panel password. Placeholder counts as unset, there is no default
// that works: set a unique value or the panel api stays offline.
export function resolvePanelKey(env = process.env) {
    const key = env.CONTROL_PANEL_KEY;
    if (!key || key === "insert_control_panel_key_here") {
        return null;
    }
    return key;
}
