import { log, rounder, saveToLog, warn } from "./lib/util.js";
import { Config, loadAllMockups, servers } from "./loaders/global.js";
import { DefinitionCombiner } from "./lib/definitions/combined.js";

// Log startup messages
log("Starting up...");
log("Importing modules...\n");

import { join, sep } from "path";
import { existsSync, lstatSync, createReadStream, readFileSync } from "fs";
import { createServer } from "http";

import { Worker } from "worker_threads";
import dotenv from "./lib/dotenv.js";

const webOnly = process.argv.includes("--webserver");

function controlBaseUrl() {
    const url = new URL(process.env.CONTROL_URL || (Config.control || {}).url || "ws://127.0.0.1:4000/control");
    url.protocol = url.protocol === "wss:" ? "https:" : "http:";
    return url.origin;
}

// Increase the stack trace limit for better debugging
Error.stackTraceLimit = Infinity;

// Optional .env. Missing file is fine, defaults and generated keys cover it.
const currentDirName = fileURLToPath(import.meta.url);
try {
    const envContent = readFileSync(join(currentDirName, "./.env")).toString();
    const environment = dotenv(envContent);
    // Exported env vars win over the file.
    for (const key in environment) {
        if (process.env[key] === undefined) {
            process.env[key] = environment[key];
        }
    }
} catch (err) {
    warn("Missing 'server/.env', using defaults. Copy or rename 'server/.env.example' to configure.", { cause: err });
}

if (Config.default_dev_token) {
    process.env.DEVELOPER_AUTH_TOKEN ??= crypto.randomBytes(10).toString("hex");
}

// Load all necessary modules and files via the loader
import { loadRooms, creationDate, creationTime } from "./loaders/loader.js";
import { GameServer } from "./game.js";
import { WebSocketServer } from "ws";
import { fileURLToPath } from "url";

// Load definitions and tile definitions
if (!webOnly) {
    new DefinitionCombiner({
        groups: join(currentDirName, "../lib/definitions/groups"),
        addonsFolder: join(currentDirName, "../lib/definitions/entityAddons")
    }).loadDefinitions();
    loadRooms(true);

    // Optionally load all mockups if enabled in configuration
    if (Config.load_all_mockups) {
        loadAllMockups();
    }
}
// Log loader information including creation date and time
log("Successfully loaded all files.");
log(`Created on date ${creationDate} at timestamp ${creationTime}`);

// Define the public directory for static files
const publicRoot = join(currentDirName, "../public/");
const mimeSet = {
    js: "application/javascript",
    json: "application/json",
    css: "text/css",
    html: "text/html",
    md: "text/markdown",
    png: "image/png",
    svg: "image/svg+xml"
};

const wsServer = WebSocketServer;
let controlHandle = null; // Embedded control server, if it booted

// Log a warning if Access-Control-Allow-Origin is enabled
if (Config.allow_ACAO) {
    warn("Access-Control-Allow-Origin is enabled, which allows any server/client to access data from the web server.");
}

let launchedOnMainServer = false;

// Create an HTTP server to handle both API and static file requests
const server = createServer(async (req, res) => {
    let pathname = req.url.split("?")[0];
    // Decode percent-escapes (skin filenames contain spaces / non-ASCII).
    try {
        pathname = decodeURIComponent(pathname);
    } catch { /* keep raw path */ }
    const serversIP = [];
    const clientHeaders = [
        "/ext/custom-shape",
        "/ext/editor"
    ];
    let selectedHeader = null;

    // Panel page needs the trailing slash or relative assets resolve wrong.
    if (pathname === "/ext/admin") {
        res.writeHead(302, { Location: "/ext/admin/" });
        res.end();
        return;
    }

    // The permission panel UI belongs to control, not the public site.
    if (pathname.startsWith("/ext/admin/")) {
        const panelRoot = join(fileURLToPath(import.meta.url), "../control/panel");
        let fileToGet = join(panelRoot, pathname.slice("/ext/admin/".length));
        if (!fileToGet.startsWith(panelRoot + sep) || !existsSync(fileToGet) || !lstatSync(fileToGet).isFile()) {
            fileToGet = join(panelRoot, "index.html");
        }
        const extension = fileToGet.split(".").pop();
        res.writeHead(200, { "Content-Type": mimeSet[extension] || "text/html" });
        createReadStream(fileToGet).pipe(res);
        return;
    }

    // Permission panel api, loopback only (enforced per request).
    if (pathname.startsWith("/panel/")) {
        if (!controlHandle) {
            res.writeHead(503);
            res.end("Control not ready");
            return;
        }
        controlHandle.panelHandler(req, res);
        return;
    }

    // Set CORS headers if enabled in the configuration or allow only the children servers.
    for (const server of servers) {
        if (server.ip !== Config.host && server.ip) {
            const http = server.ip.startsWith("localhost") ? `http://${server.ip}` : `https://${server.ip}`;
            serversIP.push(http);
        }
    };
    if (Config.allow_ACAO || serversIP.includes(req.headers.origin)) {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    }

    // Dynamic data belongs to control. The all-in-one build delegates to the
    // embedded instance instead of duplicating these endpoints here.
    if (PUBLIC_PATHS.has(pathname)) {
        if (webOnly) {
            fetch(controlBaseUrl() + req.url).then(async (response) => {
                res.writeHead(response.status, { "Content-Type": response.headers.get("content-type") || "application/json" });
                res.end(Buffer.from(await response.arrayBuffer()));
            }, () => {
                res.writeHead(502);
                res.end("Bad Gateway");
            });
            return;
        }
        if (!controlHandle) {
            res.writeHead(503);
            res.end("Control not ready");
            return;
        }
        controlHandle.publicHandler(req, res);
        return;
    }

    for (let i = 0; i < clientHeaders.length; i++) {
        if (clientHeaders[i] == req.url) {
            selectedHeader = clientHeaders[i];
        }
    }
    // Handle specific API endpoints based on the request URL
    switch (pathname) {
        case "/portalPermission": {
            const sserver = [];
            if (Config.allow_server_travel && launchedOnMainServer) {
                for (let i = 0; i < servers.length; i++) {
                    const server = servers[i];
                    if (server.gameManager) {
                        sserver.push(server);
                    }
                }
                res.writeHead(200);
                res.end(JSON.stringify(sserver.map((server) => ({
                    ip: server.ip,
                    id: server.id,
                    players: server.players,
                    gameMode: server.gameMode
                }))));
            } else {
                res.writeHead(404);
                res.end("Denied.");
            }
        } break;
        case selectedHeader: {
            // For all other routes, serve static files from the public directory
            let fileToGet = join(publicRoot, req.url);

            // If the requested file doesn't exist or isn't a file, default to the INDEX_HTML file
            if (!existsSync(fileToGet) || !lstatSync(fileToGet).isFile()) {
                fileToGet = join(publicRoot, `${selectedHeader}/index.html`);
            }

            // Determine the file's MIME type based on its extension and serve the file stream
            const extension = fileToGet.split(".").pop();
            res.writeHead(200, { "Content-Type": mimeSet[extension] || "text/html" });
            createReadStream(fileToGet).pipe(res);
        } break;

        default: {
            // For all other routes, serve static files from the public directory
            let fileToGet = join(publicRoot, pathname);
            let httpCode = 200;

            // If the requested file doesn't exist or isn't a file, default to the index file
            if (!fileToGet.startsWith(publicRoot) || !existsSync(fileToGet) || !lstatSync(fileToGet).isFile()) {
                httpCode = 404;
                fileToGet = join(publicRoot, "index.html");
            }

            // Determine the file's MIME type based on its extension and serve the file stream
            const extension = fileToGet.split(".").pop();
            res.writeHead(httpCode, { "Content-Type": mimeSet[extension] || "text/html" });
            createReadStream(fileToGet).pipe(res);
        } break;
    }
});

// Loads a game server
function loadGameServer(host, gamemode, region, location, webProperties, properties, isFeatured, isHidden, isPrivate) {
    // Determine the new server index and initialize an empty object in the global servers array
    if (host !== Config.host) {
        const index = servers.length;
        servers.push({});

        // Create a new worker thread to load the game server asynchronously
        const worker = new Worker("./server/serverLoader.js", {
            workerData: {
                host,
                gamemode,
                region,
                location,
                webProperties,
                properties,
                isFeatured,
                isHidden,
                isPrivate,
                index
            }
        });

        // Listen for messages from the worker to update the server's status
        worker.on("message", (message) => {
            const flag = message.shift();
            switch (flag) {
                case false:
                    // Initial load: store server details
                    servers[index] = message.shift();
                    break;
                case true:
                    // Update: change the server's player count
                    servers[index].players = message.shift();
                    break;
                case "doneLoading":
                    // Once loading is complete, trigger the server loaded callback
                    onServerLoaded();
                    break;
            }
        });
    } else {
        servers.push({ loadedViaMainServer: true });
        setTimeout(() => { // Space it a little out.
            if (launchedOnMainServer) {
                console.warn("Only one server can be loaded via through the main server!\nProcess terminated.");
                process.exit(1);
            }
            launchedOnMainServer = true;
            new GameServer(Config.host, gamemode, region, location, webProperties, properties, isFeatured, isHidden, isPrivate, false, launchedOnMainServer);
        }, 10);
    }
}

// Server Loaded Callback
let loadedServers = 0;
const webPort = parseInt(Config.host.split(":")[1]);
export function onServerLoaded() {
    loadedServers++;
    // Once all servers are loaded, log the status and routing table
    if (loadedServers >= servers.length) {
        saveToLog("Servers up", "All servers booted up.", 0x37F554);
        if (Config.verbose_logs) {
            log("Dumping endpoint -> gamemode/region routing table");
            for (const game of servers) {
                console.log(`> ${Config.host}/#${game.id} -> ${game.region} | ${game.location} - ${game.gameMode}`);
            }
            console.log("\n");
        }
        const serverStartEndTime = performance.now();
        console.log(`Server loaded in ${rounder(serverStartEndTime, 4)} milliseconds.`);
        console.log(`[WS] Listening on port ${webPort}`);
        if (Config.default_dev_token) {
            console.log(`\nDeveloper auth code: $auth ${process.env.DEVELOPER_AUTH_TOKEN}\n`);
        }
    }
};

// Start the HTTP Server & Load Game Servers
server.listen(webPort, () => {
    if (webOnly) {
        console.warn("The built-in webserver is intended for development and split-setup testing only. For production, serve the static files with nginx or a similar reverse proxy and forward the dynamic routes to control.");
        return;
    }
    startEmbeddedControl();
    Config.servers.forEach((server) => {
        // Load all of the servers.
        loadGameServer(
            server.host,
            server.gamemode,
            server.region,
            server.location,
            { id: server.id, maxPlayers: server.player_cap },
            server.properties,
            server.featured,
            server.hidden,
            server.private
        );
    });
});
// Idle listener does not pin the process, live connections still do.
// The web-only role has nothing else keeping it alive, so it stays referenced.
if (!webOnly) {
    server.unref();
}

// Boot control in this process. Shares the web server: /control upgrades
// go to the hub, /panel/* and /ext/admin serve the permission panel.
import { startControl, resolveKeysFromEnv, resolvePanelKey, PUBLIC_PATHS } from "../control/index.js";
async function startEmbeddedControl() {
    try {
        process.env.CONTROL_DEV_BUILD ??= Config.dev_build ? "1" : "0";
        process.env.CONTROL_ALLOW_ACAO ??= Config.allow_ACAO ? "1" : "0";
        controlHandle = await startControl({
            server,
            panel: false,
            dataDir: process.env.CONTROL_DATA_DIR || join(fileURLToPath(import.meta.url), "../control/data"),
            keys: resolveKeysFromEnv(),
            panelKey: resolvePanelKey()
        });
        if (Config.startup_logs) {
            const panel = resolvePanelKey() ? ", key gate on" : ", open";
            console.log(`Control ready on this port. Panel: http://127.0.0.1:${webPort}/ext/admin/ (loopback${panel})`);
            console.log("Mint an $auth code from the panel (Code button), then type $auth CODE in game. Discord bot is optional.");
        }
    } catch (err) {
        controlHandle = null;
        console.warn("Control failed to start, continuing without it", { cause: err });
    }
}

// Upgrade HTTP connections to WebSocket connections if applicable
server.on("upgrade", (req, socket, head) => {
    if (webOnly) {
        socket.destroy();
        return;
    }
    if ((req.url || "").split("?")[0] === "/control") {
        return;
    } // Hub handles this path
    wsServer.handleUpgrade(req, socket, head, (ws) => {
        if (launchedOnMainServer) {
            for (let i = 0; i < servers.length; i++) {
                const server = servers[i];
                if (server.gameManager) {
                    server.gameManager.socketManager.connect(ws, req);
                }
            }
        } else {
            ws.close();
        }
    });
});

// Set up a loop to periodically call Bun's garbage collector if available
const bunLoop = setInterval(() => {
    try {
        Bun.gc(true);
    } catch {
        // If Bun.gc fails, clear the interval
        clearInterval(bunLoop);
    }
}, 1000);

// Log that the web server has been initialized if logging is enabled
if (Config.verbose_logs) {
    console.log("Web Server initialized.");
}
