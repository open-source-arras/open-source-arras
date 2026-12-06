import { DefinitionCombiner } from "./lib/definitions/combined.js";
import { onServerLoaded } from "./server.js";

import { workerData } from "worker_threads";

import http from "http";
import { WebSocketServer } from "ws";
import { dirname, join } from "path";

import { SocketManager } from "./game/network/sockets.js";
import { Editor } from "./game/network/editor.js";
import { LagLogger } from "./game/debug/lagLogger.js";
import { Speedcheckloop } from "./game/debug/speedLoop.js";
import { GameHandler } from "./game/index.js";
import { Config, entities, grid, loadAllMockups, servers, targetableEntities, TEAM_ENEMIES, travellingPlayers } from "./loaders/global.js";
import { log, saveToLog } from "./lib/util.js";
import { irandom, pointInUnitCircle } from "./lib/random.js";
import { TileEntity } from "./miscFiles/tileEntity.js";
import { Entity } from "./game/entities/entity.js";
import { loadRooms } from "./loaders/loader.js";
import { NodeClient } from "./game/nodeClient.js";
import { GamemodeManager } from "./game/gamemodes/manager.js";
import { ServerTravelHandler } from "./game/addons/serverTravel.js";
import { initKeyCommands } from "./game/addons/keyCommands.js";

// Gamemode names
const getName = (name, data) => {
    const nameMap = { // commented-out gamemodes haven't been implemented yet
        // FFA
        ffa: "FFA",
        halloween: "Halloween",

        // Squads
        clan_wars: "Clan Wars",
        duos: "Duos",
        squads: "Squads",
        train_wars: "Train Wars",
        trios: "Trios",

        // TDM
        tdm: `${data.teams}TDM`,
        open_tdm: `Open ${data.teams}TDM`,
        //tetromino: `${data.teams} Team Tetromino`,

        // Minigames
        assault_acropolis: "Assault Acropolis",
        assault_booster: "Assault Booster",
        assault_bunker: "Assault Bunker",
        assault_eye: "Assault Eye",
        assault_line: "Assault Line",
        assault_trenches: "Assault Trenches",
        assault_yinyang: "Assault Yin Yang",
        //ctf: "Capture The Flag",
        domination: `${data.teams} Team Domination`,
        //elimination: "Elimination",
        //grudge_ball: "Grudge Ball",
        mothership: `${data.teams == 2 ? "" : `${data.teams} Team `}Mothership`,
        old_siege: "Old Siege",
        //pandemic: "Pandemic",
        siege_blitz: "Siege Blitz",
        siege_citadel: "Siege Citadel",
        siege_classic: "Siege Classic",
        siege_fortress: "Siege Fortress",
        //soccer: "Soccer",
        tag: `${data.teams == 4 ? "" : `${data.teams} Team `}Tag`,

        // Sandbox
        sandbox: "Sandbox",

        // Lobbies
        //forge: "Forge",
        //old_forge: "Old Forge",
        limbo: "Limbo",
        nexus: "Nexus",
        sandbox_nexus: "Sandbox", // Same as Sandbox even if it's internally a different gamemode ("e0z" in arras)

        // Miscellaneous
        tartarus: "Tartarus",

        // Modifiers
        arms_race: "Arms Race",
        blackout: "Blackout",
        classic: "Classic",
        diep: "Diep",
        //dreadnoughts: "Dreadnoughts",
        old_dreadnoughts: "Old Dreadnoughts",
        fast: "Fast",
        growth: "Growth",
        //old_growth: "Old Growth",
        //overgrowth: "Overgrowth",
        //half: "Half",
        //manhunt: "Manhunt",
        march_madness: "March Madness",
        maze: "Maze",
        //labyrinth: "Labyrinth",
        //old_labyrinth: "Old Labyrinth",
        //magic_maze: "Magic Maze",
        rock: "Rock",
        //pumpkin_patch: "Pumpkin Patch",
        outbreak: "Outbreak",
        portal: "Portal",
        retrograde: "Retrograde",
        //skinwalkers: "Skinwalkers",
        space: "Space"
        //vampirism: "Vampirism"
    };
    return nameMap[name];
};

// Here is our actual game server
export class GameServer {
    constructor(host, gamemode, region, location, webProperties, serverProperties = {}, isfeatured, isHidden, isPrivate, parentPort, launchedOnMainServer) {
        gameManager = this; // TODO: This is dumb.

        // Override the default settings in Config.js.
        Object.entries(serverProperties).forEach(([key, value]) => {
            Config[key] = value;
        });

        // Define host, port, gamemode, region, and publicly define webProperties, and serverProperties.
        this.host = host;
        this.port = parseInt(this.host.split(":")[1]);
        this.gamemode = gamemode;
        this.region = region;
        this.location = location;
        this.webProperties = webProperties;
        this.serverProperties = serverProperties;
        this.name = "Unknown";
        this.featured = isfeatured;
        this.hidden = isHidden;
        this.private = isPrivate;
        this.parentPort = parentPort;
        this.startedAt = Date.now();
        this.definitionsCombiner = new DefinitionCombiner({
            groups: join(dirname(), "../lib/definitions/groups"),
            addonsFolder: join(dirname(), "../lib/definitions/entityAddons")
        });
        if (!Number.isInteger(this.port)) {
            throw Error(`One of your servers (#${this.webProperties.id} at ${this.host}) does not have a valid port set!`);
        };

        // Initalize.
        this.sendTileColorsToClient = false;
        this.spawnPoint = undefined;
        this.cannotRespawn = false;
        this.roomSpeed = Config.game_speed;
        this.runSpeed = Config.run_speed;
        this.clients = [];
        this.views = [];
        this.minimap = [];
        this.walls = [];
        this.room = {};
        this.arenaClosed = false;
        this.importedRoom = [];
        this.importRoom = [];
        this.currentRoom = null;
        this.showConsoleLoggings = true;
        this.lagLogger = new LagLogger();
        this.socketManager = new SocketManager(this);
        this.editor = new Editor(this);
        this.gameHandler = new GameHandler(this);
        this.gameSpeedCheckHandler = new Speedcheckloop(this);
        initKeyCommands(); // TODO: Add config for disabling this

        // Modify the console log with an instance index on it.
        // TODO: Do something less stupid than this
        if (!launchedOnMainServer) {
            console._log = console.log;
            console.log = (...args) => this.showConsoleLoggings && console._log(`[I${workerData.index}]`, ...args);
        }

        // Don't forget to bind our manager!
        this.gamemodeManager = new GamemodeManager(this);

        // Link up to control. Game runs fine without it.
        this.nodeClient = null;
        try {
            this.nodeClient = new NodeClient(this);
            this.nodeClient.connect();
        } catch (err) {
            console.warn(`Control link failed, continuing standalone: ${err && err.message}`);
        }

        // Start the party
        this.startServer();
    }
    // Get the game info
    getInfo(includegameManager = false) {
        return {
            ip: this.host,
            port: this.port,
            players: this.socketManager.clients.length,
            maxPlayers: this.webProperties.maxPlayers,
            id: this.webProperties.id,
            featured: this.featured,
            hidden: this.hidden,
            private: this.private,
            region: this.region,
            location: this.location,
            gameMode: this.name,
            gameManager: includegameManager ? this : false
        };
    }
    // Create a new web server class to handle incoming requests
    startWebServer(socketManager) {
    // Create the socket
        this.wsServer = new WebSocketServer({ noServer: true, perMessageDeflate: Config.per_message_deflate });
        // Create the http server
        this.httpServer = http.createServer((req, res) => {
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
            res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
            const { pathname, searchParams } = new URL(req.url, "http://localhost");
            switch (pathname) {
                case "/api/sendPlayer": {
                    if (searchParams.get("api_key") !== process.env.API_KEY) {
                        res.writeHead(403);
                        res.end("Access Denied");
                        return;
                    }
                    let body = "";
                    req.on("data", (c) => {
                        body += c;
                    });
                    req.on("end", () => {
                        try {
                            const json = JSON.parse(body);
                            if (json) {
                                const { id, name, definition, score, level, skillcap, skill, points, killCount } = json;
                                travellingPlayers.push({ id, name, definition, score, level, skillcap, skill, points, killCount });
                                res.writeHead(200);
                                res.end("OK");
                            } else {
                                res.writeHead(400);
                                res.end("Invalid JSON body");
                            }
                        } catch {
                            res.writeHead(400);
                            res.end("Invalid JSON body");
                        }
                    });
                } break;
                case "/portalPermission": {
                    if (Config.allow_server_travel) {
                        res.writeHead(200);
                        res.end(JSON.stringify([{
                            ip: this.host,
                            id: this.webProperties.id,
                            players: this.socketManager.clients.length,
                            gameMode: this.name
                        }]));
                    } else {
                        res.writeHead(404);
                        res.end("Denied.");
                    }
                } break;
                case "/isOnline": {
                    res.writeHead(200);
                    res.end("True");
                } break;
                default: {
                    // Return the file
                    res.writeHead(200);
                    res.end("Not found");
                } break;
            }
        }).listen(this.port);
        // Reroute all the upgrade messages to our socket
        this.httpServer.on("upgrade", (req, socket, head) => {
            this.wsServer.handleUpgrade(req, socket, head, (ws) => {
                if (req.url.startsWith("/api/editor")) {
                    this.editor.connect(ws, req);
                } else {
                    socketManager.connect(ws, req);
                }
            });
        });
    }
    // Start our server
    startServer() {
    // This code is for loading through the main server only!
        if (!this.parentPort) {
            // Start the server
            this.start();
            // Send the info to the main server so the client can get the info. (in a expensive way)
            for (let i = 0; i < servers.length; i++) {
                const server = servers[i];
                if (server.loadedViaMainServer) {
                    servers[i] = this.getInfo(true);
                }
            }
            console.log(servers.length == 1 ? `Your game server (${this.name}) has successfully started. Listening on port ${this.port}` : `Game server #${this.webProperties.id} (${this.name}) successfully started via main server. Listening on port ${this.port}`);
            onServerLoaded();
            return;
        };

        // Start the WS Server
        this.startWebServer(this.socketManager);

        // Start the server and send data!
        this.start();

        // If no errors has accoured then annouce that the game server has succssfully booted up.
        console.log(`Game server #${this.webProperties.id} (${this.name}) successfully started. Listening on port ${this.port}`);

        // Send the info to the main server so the client can get the info.
        this.parentPort.postMessage([false, this.getInfo()]);

        // let the main server know that it successfully booted.
        this.parentPort.postMessage(["doneLoading"]);
    }
    // Start our game
    async start(softStart = false) {
        // Uptime counts from the last (re)start, arena closes reset it too.
        this.startedAt = Date.now();
        // Fresh arena, fresh identities: drop whatever the last one cached.
        if (this.nodeClient) {
            this.nodeClient.refreshPerms();
        }
        // Are we starting for the first time?
        if (!softStart) {
            let overrideRoom = true;
            // Get gamemode
            for (const gamemode of this.gamemode) {
                const mode = await import(`./game/gamemodes/config/${gamemode}.js`);
                for (const key in mode) {
                    if (key == "do_not_override_room") {
                        overrideRoom = mode[key];
                    } else if (key == "room_setup") {
                        if (!overrideRoom) {
                            Config.room_setup = mode[key];
                        } else {
                            Config[key].push(...mode[key]);
                        }
                    } else {
                        Config[key] = mode[key];
                    }
                }
            };
            // Re-sync the cached speed values, since the gamemode config may have overridden them (issue #54)
            this.roomSpeed = Config.game_speed;
            this.runSpeed = Config.run_speed;

            // Update the server gamemode name
            this.name = this.gamemode.map((x) => getName(x, Config) || (x[0].toUpperCase() + x.slice(1))).join(" ");

            this.showConsoleLoggings = false; // We do not like duplicate messages that uses console.log();

            // Get the definitions before we can initalize the rest.
            this.definitionsCombiner.loadDefinitions(false);

            // Get the tile definitions
            if (this.parentPort) {
                loadRooms(false);
            }

            // Also load all mockups if needed.
            if (Config.load_all_mockups) {
                loadAllMockups(false);
            }

            // Now we can show everything whatever it shows.
            this.showConsoleLoggings = true;

            // Initalize the room
            this.setRoom();

            setTimeout(() => {
                // Set the gamemode manager
                this.gamemodeManager.redefine(this);
                // Wake it up
                this.gamemodeManager.request("start");
            }, 200);

            // Check if we have a server travel properties.
            if (Config.server_travel) {
                if (!Config.server_travel_properties) {
                    console.warn(`${this.name} Config.server_travel_properties is not set up! Please set the properties for the server travel system to work.\nProcess terminated.`);
                    process.exit(1);
                }
                this.serverTravelHandler = [];
                for (let i = 0; i < Config.server_travel.length; i++) {
                    const instance = Config.server_travel[i];
                    this.serverTravelHandler[i] = new ServerTravelHandler(instance, instance.portal_properties.spawn_chance, instance.portal_properties.color);
                    setInterval(() => {
                        let y = 1;
                        if (Config.server_travel_properties.portals) {
                            y = Config.server_travel_properties.portals;
                        }
                        for (let o = 0; o < y; o++) {
                            this.serverTravelHandler[i].spawnRandom();
                        }
                    }, Config.server_travel_properties.loop_interval);
                }
            }
        }
        // If not, then...
        if (softStart) {
            // Reset 2 stats so we can respawn.
            this.arenaClosed = false;
            this.cannotRespawn = false;
            // Redefine the room
            this.defineRoom();
            // Log that we are running again
            log("New game instance is now running");

            // Init every tile
            for (let y = 0; y < this.room.setup.length; y++) {
                for (let x = 0; x < this.room.setup[y].length; x++) {
                    const tile = this.room.setup[y][x];
                    tile.entities = [];
                    tile.init(tile, this.room, this);
                }
            };


            // Set the gamemode manager again.
            this.gamemodeManager.redefine(this);
            // Wake up gamemode manager
            this.gamemodeManager.request("start");
        }

        // Run the server
        this.gameHandler.run();
    }
    // Define the room itself
    defineRoom() {
        this.room = {
            lastCycle: undefined,
            cycleSpeed: 1000 / this.roomSpeed / 30,
            partyHash: Number(((Math.random() * 1000000 | 0) + 1000000).toString().replace("0.", "")),
            setup: this.importedRoom,
            roomxgrid: this.importedRoom[0].length,
            roomygrid: this.importedRoom.length,
            xgrid: this.importedRoom[0].length,
            ygrid: this.importedRoom.length,
            spawnableDefault: [],
            center: {},
            spawnable: {},
            settings: {
                sandbox: {
                    do_not_change_arena_size: false
                }
            }
        };
        if (!this.wallGrid) {
            this.room.wallGrid = {
                xgrid: Config.sandbox ? 10 : 15,
                ygrid: Config.sandbox ? 10 : 15,
                width: Config.sandbox ? 600 : 900,
                height: Config.sandbox ? 600 : 900,
                getGrid: (location) => {
                    const x = Math.floor((location.x + this.room.wallGrid.width / 2) * this.room.wallGrid.xgrid / this.room.wallGrid.width);
                    const y = Math.floor((location.y + this.room.wallGrid.height / 2) * this.room.wallGrid.ygrid / this.room.wallGrid.height);
                    return {
                        x: (x + .5) / this.room.wallGrid.xgrid * this.room.wallGrid.width - this.room.wallGrid.width / 2,
                        y: (y + .5) / this.room.wallGrid.ygrid * this.room.wallGrid.height - this.room.wallGrid.height / 2,
                        id: x * this.room.wallGrid.xgrid + y
                    };
                }
            };
        }

        // Set properties.
        this.setRoomProperties();

        // And a bunch of functions to it

        // Are we in the room?
        this.room.isInRoom = (location) => {
            return location.x >= -this.room.width / 2 && location.x <= this.room.width / 2 && location.y >= -this.room.height / 2 && location.y <= this.room.height / 2;
        };

        // Are we near the circle?
        this.room.near = function(position, radius) {
            const point = pointInUnitCircle();
            return {
                x: Math.round(position.x + radius * point.x),
                y: Math.round(position.y + radius * point.y)
            };
        };

        // Get a random position in the room
        this.room.random = () => {
            return {
                x: irandom(this.room.width) - this.room.width / 2,
                y: irandom(this.room.height) - this.room.height / 2
            };
        };

        // Get a tile in the room
        this.room.getAt = (location) => {
            try {
                if (!this.room.isInRoom(location)) {
                    return null;
                }
                const a = Math.floor((location.y + this.room.height / 2) / this.room.tileWidth);
                const b = Math.floor((location.x + this.room.width / 2) / this.room.tileHeight);
                return this.room.setup[a][b];
            } catch {
                return undefined;
            }
        };

        // Tile locator
        this.room.isAt = (location) => {
            if (!this.room.isInRoom(location)) {
                return false;
            }
            const x = Math.floor((location.x + this.room.width / 2) * this.room.xgrid / this.room.width);
            const y = Math.floor((location.y + this.room.height / 2) * this.room.ygrid / this.room.height);
            return {
                x: (x + .5) / this.room.xgrid * this.room.width - this.room.width / 2,
                y: (y + .5) / this.room.ygrid * this.room.height - this.room.height / 2,
                id: x * this.room.xgrid + y
            };
        };
    }
    // Define room properties
    setRoomProperties() {
        Object.defineProperties(this.room, {
            tileWidth: { get: () => Config.map_tile_width, set: (v) => {
                Config.map_tile_width = v;
            }},
            tileHeight: { get: () => Config.map_tile_height, set: (v) => {
                Config.map_tile_height = v;
            }},
            width: { get: () => this.room.xgrid * Config.map_tile_width, set: (v) => {
                Config.map_tile_width = v / this.room.xgrid;
            }},
            height: { get: () => this.room.ygrid * Config.map_tile_height, set: (v) => {
                Config.map_tile_height = v / this.room.ygrid;
            }}
        });
        Object.defineProperties(this.room.center, {
            x: { get: () => this.room.xgrid * Config.map_tile_width / 2 - this.room.width / 2, set: (v) => {
                Config.map_tile_width = v * 2 / this.room.xgrid - this.room.width / 2;
            }},
            y: { get: () => this.room.ygrid * Config.map_tile_height / 2 - this.room.height / 2, set: (v) => {
                Config.map_tile_height = v * 2 / this.room.ygrid - this.room.height / 2;
            }}
        });
    }
    // Set up the room
    async setRoom() {
    // Get the room setup(s)
        for (const filename of Config.room_setup) {
            // ... get the current setup
            this.currentRoom = await import(`./game/gamemodes/rooms/${filename}.js`);
            Config.roomHeight = this.currentRoom.length;
            Config.roomWidth = this.currentRoom[0].length;

            // Now we loop for tiles
            for (let y = 0; y < Config.roomHeight; y++) {
                for (let x = 0; x < Config.roomWidth; x++) {
                    if (this.importedRoom[y] == null) {
                        this.importedRoom[y] = this.currentRoom[y];
                    } else if (this.currentRoom[y][x]) {
                        this.importedRoom[y][x] = this.currentRoom[y][x];
                    }
                }
            }
        };

        // Set the room
        this.defineRoom();

        // Now lets make the tiles as TileEntity so they can work properly
        for (const y in this.room.setup) {
            for (const x in this.room.setup[y]) {
                const tile = this.room.setup[y][x] = new TileEntity(this.room.setup[y][x], { x, y }, this);
                // Initialize the tile
                tile.init(tile, this.room, this);
            }
        };
    }
    // Room living loop
    roomLoop() {
    // Update all the entities
        for (const entity of entities.values()) {
            const tile = this.room.getAt(entity);
            if (tile && !entity.godmode && !entity.bond && !entity.immuneToTiles) {
                tile.entities.push(entity);
            }
        }
        // Update all the tiles
        for (let y = 0; y < this.room.setup.length; y++) {
            for (let x = 0; x < this.room.setup[y].length; x++) {
                const tile = this.room.setup[y][x];
                tile.tick(tile, this.room, this);
                // We can clean the tile entities now
                tile.entities = [];
            }
        }

        // If a client doesn't yet know what are we doing, broadcast it to him.
        // But only once
        if (this.sendTileColorsToClient) {
            this.sendTileColorsToClient = false;
            this.socketManager.broadcastRoom();
        }
    }
    // Arena closers here we come
    closeArena() {
        if (this.arenaClosed) {
            return;
        }
        // Log this
        saveToLog("Game Instance Ending", `Game running ${this.gamemode} at \`${this.gamemode}\` is now closing.`, 0xEE4132);
        log("Arena Closing initiated");
        // And broadcast it
        this.socketManager.broadcast("Arena closed: No players may join!");
        this.arenaClosed = true;
        // Closing arena drops temp bans and cached permissions with it.
        if (this.nodeClient) {
            this.nodeClient.clearTempBans();
            this.nodeClient.refreshPerms();
        }
        // Nobody online, nothing to clear.
        if (this.socketManager.clients.length === 0) {
            this.close();
            return;
        }
        // Wait half a second, then spawn arena closers
        const spawnTimeout = setTimeout(() => {
            for (let i = 0; i < 15; i++) {
                // Decide where we are facing
                const angle = ((Math.PI * 2) / 15) * i;
                // Spawn the entity
                const o = new Entity({
                    x: (this.room.width / 2 * this.room.xgrid / this.room.width) + (this.room.width / 0.7) * Math.cos(angle),
                    y: (this.room.width / 2 * this.room.xgrid / this.room.width) + (this.room.width / 0.7) * Math.sin(angle)
                });

                // Define it as arena closer
                o.define("arenaCloser");
                o.define({
                    COLOR: "yellow",
                    SIZE: 68,
                    ACCEPTS_SCORE: false,
                    AI: {
                        FULL_VIEW: true,
                        SKYNET: true,
                        BLIND: true,
                        CHASE: true
                    },
                    CAN_BE_ON_LEADERBOARD: false,
                    CAN_GO_OUTSIDE_ROOM: true,
                    CONTROLLERS: [["nearestDifferentMaster", { lockThroughWalls: true }], "mapTargetToGoal"],
                    SKILL: Array(10).fill(9)
                });
                // Set it's team, name and minimap color
                o.team = TEAM_ENEMIES;
                o.name = "Arena Closer";
                o.minimapColor = "yellow";
                o.alwaysActive = true;
            }
        }, 500);
        // Every second we check how well arena closers are doing
        let ticks = 0;
        const loop = setInterval(() => {
            ticks++;
            // If they fail, we close anyway
            if (ticks >= 50) {
                clearInterval(loop), this.close(spawnTimeout);
                return;
            }
            // Last client left, closers have nobody left to clear
            if (this.socketManager.clients.length === 0) {
                clearInterval(loop), this.close(spawnTimeout);
                return;
            }

            let alive = false;
            for (const instance of entities.values()) {
                if (
                    (instance.isPlayer && !instance.invuln && !instance.godmode) ||
                    instance.isMothership ||
                    instance.isBot ||
                    (instance.isDominator && instance.team !== TEAM_ENEMIES)
                ) {
                    alive = true;
                }
            }

            // Can we close?
            if (!alive) {
                clearInterval(loop);
                this.close(spawnTimeout);
            }
        }, 1000);
    }
    // For sandbox mainly
    updateBounds(width, height) {
    // Get room size
        const widthSize = parseInt(width);
        const heightSize = parseInt(height);
        // Update the value
        this.room.width = widthSize;
        this.room.height = heightSize;
        // Rebroadcast the room
        this.socketManager.broadcastRoom();
    }
    close(spawnTimeout) {
    // Log that we are closing
        log("Ending Game instance");
        // Clear the timeout if the arena closers did not spawn yet
        if (spawnTimeout) {
            clearTimeout(spawnTimeout);
        }
        // Now broadcast it
        this.socketManager.broadcast("Closing!");
        this.arenaClosed = true;
        for (const entity of entities.values()) {
            if (entity.isPlayer || entity.isBot) {
                entity.kill();
            }
        } // Kill all players and bots.
        setTimeout(() => {
            // Wipe everyone
            for (const client of this.clients) {
                client.close();
            };
            // Kill the gamemode and the game looper
            this.gamemodeManager.terminate();
            this.gameHandler.stop();

            setTimeout(() => {
                // Wipe everything
                entities.clear();
                targetableEntities.clear();
                this.views = [];
                this.minimap = [];
                this.walls = [];
                this.gameHandler.bots = [];
                this.gameHandler.foods = [];
                this.gameHandler.nestFoods = [];
                grid.clear();
                this.spawnPoint = undefined;
                this.onEnd();
            }, 1000);
        }, 1000);
    }
    onEnd() {
    // Log that we are restarting
        log("Game instance is now over. Soft restarting the server.");
        // Set this to true to run the softstart code
        this.start(true);
    }

    reloadDefinitions = () => this.definitionsCombiner.loadDefinitions(false, false);
}

export let gameManager;
