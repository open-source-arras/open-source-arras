// Log startup messages
console.log("Starting up...");
console.log("Importing modules...\n");

const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const http = require("http");

const { Worker } = require("worker_threads");

const webOnly = process.argv.includes("--webserver");

// Increase the stack trace limit for better debugging
Error.stackTraceLimit = Infinity;

// Optional .env. Missing file is fine, defaults and generated keys cover it.
const dotenv = require("./lib/dotenv.js");
try {
    const envContent = fs.readFileSync(path.join(__dirname, "./.env")).toString();
    const environment = dotenv(envContent);
    // Exported env vars win over the file.
    for (const key in environment) {
        if (process.env[key] === undefined) process.env[key] = environment[key];
    }
} catch(err) {
    console.warn("Missing server/.env; using defaults (copy server/.env.example to configure).");
}

if (require("./config.js").default_dev_token) process.env.DEVELOPER_AUTH_TOKEN ??= crypto.randomBytes(10).toString("hex");

// Load all necessary modules and files via the loader
const GLOBAL = require("./loaders/loader.js");

// Load definitions and tile definitions
if (!webOnly) {
    new definitionCombiner(
        {
            groups: path.join(__dirname, "./lib/definitions/groups"),
            addonsFolder: path.join(__dirname, "./lib/definitions/entityAddons")
        }
    ).loadDefinitions();
    GLOBAL.loadRooms(true);

    // Optionally load all mockups if enabled in configuration
    if (Config.load_all_mockups) global.loadAllMockups();
}

// Log loader information including creation date and time
console.log("Successfully loaded all files.");
console.log(`Created on date ${GLOBAL.creationDate} at timestamp ${GLOBAL.creationTime}`);

// Define the public directory for static files
const publicRoot = path.join(__dirname, "../public/"),
    mimeSet = {
        js: "application/javascript",
        json: "application/json",
        css: "text/css",
        html: "text/html",
        md: "text/markdown",
        png: "image/png",
        svg: "image/svg+xml"
    };

function serveStatic(req, res, pathname) {
    let clientHeaders = [
        "/ext/custom-shape",
        "/ext/editor"
    ];
    let selectedHeader = null;
    for (let i = 0; i < clientHeaders.length; i++) {
        if (clientHeaders[i] == req.url) {
            selectedHeader = clientHeaders[i];
        }
    }
    if (selectedHeader) {
        let fileToGet = path.join(publicRoot, req.url);
        if (!fs.existsSync(fileToGet) || !fs.lstatSync(fileToGet).isFile()) {
            fileToGet = path.join(publicRoot, `${selectedHeader}/index.html`);
        }
        const extension = fileToGet.split(".").pop();
        res.writeHead(200, { "Content-Type": mimeSet[extension] || "text/html" });
        fs.createReadStream(fileToGet).pipe(res);
        return;
    }
    let fileToGet = path.join(publicRoot, pathname);
    let httpCode = 200;
    if (!fileToGet.startsWith(publicRoot) || !fs.existsSync(fileToGet) || !fs.lstatSync(fileToGet).isFile()) {
        httpCode = 404;
        fileToGet = path.join(publicRoot, "index.html");
    }
    const extension = fileToGet.split(".").pop();
    res.writeHead(httpCode, { "Content-Type": mimeSet[extension] || "text/html" });
    fs.createReadStream(fileToGet).pipe(res);
}

let wsServer; // WebSocket server instance
let server; // HTTP server instance

// Attempt to create a WebSocket server instance using the 'ws' package
try {
    const WebSocketServer = require("ws").WebSocketServer;
    wsServer = new WebSocketServer({ noServer: true, perMessageDeflate: Config.per_message_deflate });
} catch(err) {
    throw new Error("Package 'ws' is not installed! To install it, run 'npm install ws' in the terminal.");
}

// Log a warning if Access-Control-Allow-Origin is enabled
if (Config.allow_ACAO) {
    util.warn("Access-Control-Allow-Origin is enabled, which allows any server/client to access data from the web server.");
}

// Create an HTTP server to handle both API and static file requests
server = http.createServer((req, res) => {
    let pathname = req.url.split("?")[0];
    // Decode percent-escapes (skin filenames contain spaces / non-ASCII).
    try {
        pathname = decodeURIComponent(pathname); 
    } catch { /* keep raw path */ }
    if (webOnly) {
        serveStatic(req, res, pathname);
        return;
    }
    let serversIP = [];

    // Set CORS headers if enabled in the configuration or allow only the children servers.
    for (let server of global.servers) {
        if (server.ip !== Config.host && server.ip) {
            let http = server.ip.startsWith("localhost") ? `http://${server.ip}` : `https://${server.ip}`;
            serversIP.push(http);
        }
    };
    if (Config.allow_ACAO || serversIP.includes(req.headers.origin)) {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    }

    // Handle specific API endpoints based on the request URL
    switch (pathname) {
        case "/portalPermission": {
            let sserver = [];
            if (Config.allow_server_travel && global.launchedOnMainServer) {
                for (let i = 0; i < global.servers.length; i++) {
                    let server = global.servers[i];
                    if (server.gameManager) sserver.push(server);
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

        default: {
            serveStatic(req, res, pathname);
        } break;
    }
});

// Loads a game server
function loadGameServer(host, gamemode, region, location, webProperties, properties, isFeatured, isHidden, isPrivate) {
    // Determine the new server index and initialize an empty object in the global servers array
    if (host !== Config.host) {
        let index = global.servers.length;
        global.servers.push({});

        // Create a new worker thread to load the game server asynchronously
        let worker = new Worker("./server/serverLoader.js", {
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
        worker.on("message", message => {
            const flag = message.shift();
            switch (flag) {
                case false:
                    // Initial load: store server details
                    global.servers[index] = message.shift();
                    break;
                case true:
                    // Update: change the server's player count
                    global.servers[index].players = message.shift();
                    break;
                case "doneLoading":
                    // Once loading is complete, trigger the server loaded callback
                    onServerLoaded();
                    break;
            }
        });
    } else {
        global.servers.push({ loadedViaMainServer: true });
        setTimeout(() => { // Space it a little out.
            if (global.launchedOnMainServer) {
                console.warn("Only one server can be loaded via through the main server!\nProcess terminated.");
                process.exit(1);
            }
            global.launchedOnMainServer = true;
            new (require("./game.js").gameServer)(Config.host, gamemode, region, location, webProperties, properties, isFeatured, isHidden, isPrivate, false);
        }, 10);
    }
}

// Server Loaded Callback
let loadedServers = 0;
const webPort = Number(Config.host.split(":")[1]);
global.onServerLoaded = () => {
    loadedServers++;
    // Once all servers are loaded, log the status and routing table
    if (loadedServers >= global.servers.length) {
        util.saveToLog("Servers up", "All servers booted up.", 0x37F554);
        if (Config.verbose_logs) {
            util.log("Dumping endpoint -> gamemode/region routing table");
            for (const game of global.servers) {
                console.log(`> ${Config.host}/#${game.id} -> ${game.region} | ${game.location} - ${game.gameMode}`);
            }
            console.log("\n");
        }
        let serverStartEndTime = performance.now();
        console.log(`Server loaded in ${util.rounder(serverStartEndTime, 4)} milliseconds.`);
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
    startControlServer();
    Config.servers.forEach(server => {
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
if (!webOnly) server.unref();

// Run the standalone control server alongside the game/web server.
async function startControlServer() {
    try {
        process.env.CONTROL_DEV_BUILD ??= Config.dev_build ? "1" : "0";
        let { startControl, resolveKeysFromEnv, resolvePanelKey } = require("../control/index.js");
        let control = await startControl({
            port: Number(process.env.CONTROL_PORT || 4000),
            bind: process.env.CONTROL_BIND || "127.0.0.1",
            panelPort: Number(process.env.CONTROL_PANEL_PORT || 4001),
            dataDir: process.env.CONTROL_DATA_DIR || path.join(__dirname, "../control/data"),
            keys: resolveKeysFromEnv(),
            panelKey: resolvePanelKey()
        });
        if (Config.startup_logs) {
            let panel = resolvePanelKey() ? ", key gate on" : ", open";
            console.log(`Control ready on ${control.url}. Panel: ${control.panelUrl}/ (loopback${panel})`);
            console.log("Mint an $auth code from the panel (Code button), then type $auth CODE in game. Discord bot is optional.");
        }
    } catch(err) {
        console.warn("Control failed to start, continuing without it: " + (err && err.message));
    }
}

// Upgrade HTTP connections to WebSocket connections if applicable
server.on("upgrade", (req, socket, head) => {
    if (webOnly) {
        socket.destroy();
        return;
    }
    wsServer.handleUpgrade(req, socket, head, (ws) => {
        if (global.launchedOnMainServer) {
            for (let i = 0; i < global.servers.length; i++) {
                let server = global.servers[i];
                if (server.gameManager) server.gameManager.socketManager.connect(ws, req);
            }
        } else {
            ws.close();
        }
    });
});

// Set up a loop to periodically call Bun's garbage collector if available
let bunLoop = setInterval(() => {
    try {
        Bun.gc(true);
    } catch(e) {
    // If Bun.gc fails, clear the interval
        clearInterval(bunLoop);
    }
}, 1000);

// Log that the web server has been initialized if logging is enabled
if (Config.verbose_logs) console.log("Web Server initialized.");
