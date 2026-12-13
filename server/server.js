// Log startup messages
console.log("Starting up...");
console.log("Importing modules...\n");

const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const http = require("http");
const pjson = require("../package.json");

const { Worker } = require("worker_threads");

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
new definitionCombiner(
    {
        groups: path.join(__dirname, "./lib/definitions/groups"),
        addonsFolder: path.join(__dirname, "./lib/definitions/entityAddons")
    }
).loadDefinitions();
GLOBAL.loadRooms(true);

// Optionally load all mockups if enabled in configuration
if (Config.load_all_mockups) global.loadAllMockups();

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

let wsServer; // WebSocket server instance
let server; // HTTP server instance
global.controlHandle = null; // Embedded control server, if it booted

let formatUptime = (ms) => {
    let seconds = Math.floor(ms / 1000);
    let d = Math.floor(seconds / 86400),
    h = Math.floor((seconds % 86400) / 3600),
    m = Math.floor((seconds % 3600) / 60),
    s = seconds % 60;
    return [d > 0 && `${d}d`, (h > 0 || d > 0) && `${h}h`, (m > 0 || h > 0 || d > 0) && `${m}m`, `${s}s`].filter(Boolean).join(" ");
};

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

// Show a warning about default API key
if (process.env.API_KEY === "ChangeAPIKeyNow!") {
    util.warn("You are using the default API key, which lets anyone submit server-travel players to this server. Set a unique API_KEY in server/.env.");
}

// Create an HTTP server to handle both API and static file requests
server = http.createServer((req, res) => {
    let query = {};
    let pathname = req.url.split("?")[0];
    // Decode percent-escapes (skin filenames contain spaces / non-ASCII).
    try {
        pathname = decodeURIComponent(pathname); 
    } catch { /* keep raw path */ }
    if (req.url.includes("?")) {
        req.url.split("?")[1].split("&").map(i => {
            let key = i.split("=")[0];
            let value = i.split("=")[1];
            query[key] = value;
        }); 
    }
    let readString = ""; // Response content for API endpoints
    let ok = true; // Flag to indicate whether we use default API response
    let serversIP = [];
    let clientHeaders = [
        "/ext/admin/",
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

    // Permission panel api, loopback only (enforced per request).
    if (pathname.startsWith("/panel/")) {
        if (!global.controlHandle) {
            res.writeHead(503);
            res.end("Control not ready");
            return;
        }
        global.controlHandle.panelHandler(req, res);
        return;
    }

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
    for (let i = 0; i < clientHeaders.length; i++) {
        if (clientHeaders[i] == req.url) {
            selectedHeader = clientHeaders[i];
        }
    }
    // Handle specific API endpoints based on the request URL
    switch (pathname) {
        case "/getServers.json": {
            // Control registry covers local and remote nodes; fall back
            if (global.controlHandle) {
                readString = JSON.stringify(require("./control/serverList.js").snapshotToList(global.controlHandle.registry.snapshot()));
            } else {
                readString = JSON.stringify(servers.filter((s) => s).map((server) => ({
                    ip: server.ip,
                    players: server.players,
                    maxPlayers: server.maxPlayers,
                    id: server.id,
                    featured: server.featured,
                    hidden: server.hidden,
                    private: server.private,
                    region: server.region,
                    location: server.location,
                    gameMode: server.gameMode,
                    uptime: formatUptime(util.time())
                })));
            }
        } break;
        case "/getSkins.json": {
            readString = JSON.stringify(fs.readdirSync(path.join(publicRoot, "img/skins"))
                .filter((file) => file.endsWith(".png"))
                .map((file) => file.slice(0, -4))
                .sort());
        } break;
        case "/getTotalPlayers": {
            let countPlayers = 0;
            if (global.controlHandle) {
                countPlayers = require("./control/serverList.js").totalPlayers(global.controlHandle.registry.snapshot());
            } else {
                servers.forEach((s) => {
                    countPlayers += s.players;
                });
            }
            readString = JSON.stringify(countPlayers);
        } break;
        case "/version": {
            readString = JSON.stringify({ver: `${pjson.version}${Config.dev_build ? "-dev" : ""}`});
        } break;
        
        case "/api/getAddonAuthors": {
            ok = false;
            let auth = global.controlHandle && global.controlHandle.auth;
            if (!auth) {
                res.writeHead(503);
                res.end("Service Unavailable");
                return;
            }
            auth.resolveSecret(query.token || "").then((identity) => {
                if (!identity || !identity.allowEditor) {
                    res.writeHead(403);
                    res.end("Forbidden");
                    return;
                }
                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(JSON.stringify(global.addonAuthorInfos));
            }, () => {
                res.writeHead(500);
                res.end("Error");
            });
        } break;

        case "/api/sendPlayer": {
            ok = false;
            if (query.api_key !== process.env.API_KEY) {
                res.writeHead(403);
                res.end("Access Denied");
                return;
            }
            let body = "";
            req.on("data", c => body += c);
            req.on("end", () => {
                let json = null;
                try {
                    json = JSON.parse(body);
                } catch { }
                if (json) {
                    let { id, name, definition, score, level, skillcap, skill, points, killCount } = json;
                    global.travellingPlayers.push({ id, name, definition, score, level, skillcap, skill, points, killCount });
                    res.writeHead(200);
                    res.end("OK");
                } else {
                    res.writeHead(400);
                    res.end("Invalid JSON body");
                }
            });
        } break;
        case "/portalPermission": {
            ok = false;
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
        case "/isOnline": {
            readString = "true";
        } break;
        case selectedHeader: {
            // For all other routes, serve static files from the public directory
            ok = false;
            let fileToGet = path.join(publicRoot, req.url);

            // If the requested file doesn't exist or isn't a file, default to the INDEX_HTML file
            if (!fs.existsSync(fileToGet) || !fs.lstatSync(fileToGet).isFile()) {
                fileToGet = path.join(publicRoot, `${selectedHeader}/index.html`);
            }

            // Determine the file's MIME type based on its extension and serve the file stream
            const extension = fileToGet.split(".").pop();
            res.writeHead(200, { "Content-Type": mimeSet[extension] || "text/html" });
            fs.createReadStream(fileToGet).pipe(res);
        } break;

        default: {
            // For all other routes, serve static files from the public directory
            ok = false;
            let fileToGet = path.join(publicRoot, pathname);
            let httpCode = 200;

            // If the requested file doesn't exist or isn't a file, default to the index file
            if (!fileToGet.startsWith(publicRoot) || !fs.existsSync(fileToGet) || !fs.lstatSync(fileToGet).isFile()) {
                httpCode = 404;
                fileToGet = path.join(publicRoot, "index.html");
            }

            // Determine the file's MIME type based on its extension and serve the file stream
            const extension = fileToGet.split(".").pop();
            res.writeHead(httpCode, { "Content-Type": mimeSet[extension] || "text/html" });
            fs.createReadStream(fileToGet).pipe(res);
        } break;
    }

    // If an API endpoint was handled, send the JSON response
    if (ok) {
        res.writeHead(200);
        res.end(readString);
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
    startEmbeddedControl();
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
server.unref();

// Boot control in this process. Shares the web server: /control upgrades
// go to the hub, /panel/* and /ext/admin serve the permission panel.
async function startEmbeddedControl() {
    try {
        let { startControl, resolveKeysFromEnv, resolvePanelKey } = require("./control/index.js");
        global.controlHandle = await startControl({
            server,
            panel: false,
            dataDir: process.env.CONTROL_DATA_DIR || path.join(__dirname, "control/data"),
            keys: resolveKeysFromEnv(),
            panelKey: resolvePanelKey()
        });
        if (Config.startup_logs) {
            let panel = resolvePanelKey() ? ", key gate on" : ", open";
            console.log(`Control ready on this port. Panel: http://127.0.0.1:${webPort}/ext/admin/ (loopback${panel})`);
            console.log("Mint an $auth code from the panel (Code button), then type $auth CODE in game. Discord bot is optional.");
        }
    } catch(err) {
        global.controlHandle = null;
        console.warn("Control failed to start, continuing without it: " + (err && err.message));
    }
}

// Upgrade HTTP connections to WebSocket connections if applicable
server.on("upgrade", (req, socket, head) => {
    if ((req.url || "").split("?")[0] === "/control") return; // Hub handles this path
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
