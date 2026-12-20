const { inspect } = require("util");

const prefix = "$";

function formatCommandArguments(argumentSpec) {
    if (!argumentSpec?.length) return "";
    const alternatives = argumentSpec.map(argument => Array.isArray(argument) ? argument.map(parameter => `<${parameter}>`).join(" ") : argument);
    return alternatives.length === 1 ? alternatives[0] : `<${alternatives.join("|")}>`;
}

function hasCommandName(command, name) {
    return Array.isArray(command.command) ? command.command.includes(name) : command.command === name;
}

function sendHelp(socket, commandList, parent, duration) {
    let lines = [
        "Help menu:",
        ...commandList.filter((c) => !c.hidden).map((c) => {
            let names = Array.isArray(c.command) ? c.command : [c.command];
            let usage = c.arguments ? ` ${formatCommandArguments(c.arguments)}` : c.usage ? ` ${c.usage}` : "";
            let name = parent ? `${parent} ${names[0]}` : `${prefix} ${names.join(` or ${prefix} `)}`;
            let text = `- ${name}${usage}`;
            if (c.description) text += ` - ${c.description}`;
            return text;
        })
    ];
    socket.talk(PACKETS.MULTILINE_MESSAGE, duration, JSON.stringify(lines));
}

const commands = [
    {
        command: ["help"],
        permissionLevel: 0,
        run: ({ socket }) => {
            const visible = commands.filter((c) => socket.status.permissionLevel >= permissionLevelValue(c.permissionLevel) && !c.hidden);
            sendHelp(socket, visible, "", 15_000);
        }
    },
    {
        command: ["leaderboard", "b"],
        description: "Select the leaderboard to display",
        permissionLevel: 0,
        run: ({ socket, args }) => {
            const leaderboards = [
                "default",
                "players",
                "bosses",
                "global"
            ];
            let sendAvailableLeaderboardMessage = () => {
                let lines = [
                    "Available leaderboards:",
                    ...leaderboards.map(lb => `- ${lb}`)
                ];
                socket.talk(PACKETS.MULTILINE_MESSAGE, 10_000, JSON.stringify(lines));
            };

            const choice = args[0];

            if (!choice) {
                sendAvailableLeaderboardMessage();
                return;
            }

            if (leaderboards.includes(choice)) {
                socket.status.selectedLeaderboard = choice;
                socket.status.forceNewBroadcast = true;
                socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Leaderboard changed.");
            } else {
                socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Unknown leaderboard.");
            }
        }
    },
    {
        command: ["toggle", "t"],
        description: "Enable or disable chat",
        permissionLevel: 0,
        run: ({ socket }) => {
            socket.status.disablechat = !socket.status.disablechat;
            socket.talk(PACKETS.SERVER_MESSAGE, 3_000, `In-game chat ${socket.status.disablechat ? "disabled" : "enabled"}.`);
        }
    },
    {
        command: ["auth"],
        hidden: true,
        permissionLevel: 0,
        run: ({ socket, args, gameManager }) => {
            let code = ((args[0] || "").trim() || "");
            if (code.toLowerCase() === "clear") {
                if (gameManager.nodeClient && gameManager.nodeClient.connected && socket.key) {
                    gameManager.nodeClient.revokeSecret(socket.key).catch(() => {});
                }
                gameManager.socketManager.applyControlIdentityNow(socket, null);
                socket.discordId = null;
                socket.discordUsername = null;
                socket.typeName = null;
                socket.key = null;
                socket.talk(PACKETS.ACCOUNT_KEY, "");
                socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Authentication cleared successfully.");
                return;
            }
            if (!code) {
                socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Invalid command format.");
                return;
            }
            if (Config.default_dev_token && code === process.env.DEVELOPER_AUTH_TOKEN) {
                gameManager.socketManager.applyControlIdentityNow(socket, {
                    discordId: null,
                    typeName: "Developer",
                    rank: 7,
                    class: "menu_special",
                    nameColor: "#FFFFFF",
                    //spawnAs: "developer"
                });
                socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Developer access granted.");
                return;
            }
            let nodeClient = gameManager.nodeClient;
            if (!nodeClient || !nodeClient.connected) {
                socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Invalid token.");
                return;
            }
            nodeClient.authCode(code).then((result) => {
                if (!result || !result.ok) {
                    socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Invalid token.");
                    return null;
                }
                return nodeClient.resolveKey(result.secret).then((identity) => ({ result, identity }));
            }).then((linked) => {
                if (!linked) return;
                if (global.gameManager.socketManager.clients.indexOf(socket) === -1) return;
                let identity = linked.identity || {
                    discordId: linked.result.discordId,
                    type: "player",
                    typeName: "Player",
                    rank: 0,
                    flags: [],
                    class: null,
                    nameColor: null,
                    spawnAs: null
                };
                gameManager.socketManager.applyControlIdentityNow(socket, identity);
                socket.key = linked.result.secret;
                socket.talk(PACKETS.ACCOUNT_KEY, linked.result.secret);
                socket.talk(PACKETS.MULTILINE_MESSAGE, 8_000, JSON.stringify([
                    "Authentication successful.",
                    "Warning: Do not install any userscript or paste anything into the browser console, as they can cause your account to be stolen."
                ]));
            }).catch(() => {
                socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Invalid token.");
            });
        }
    },
    {
        command: ["identity", "i"],
        description: "Show your linked Discord identity.",
        permissionLevel: 0,
        run: ({ socket }) => {
            let body = socket.player && socket.player.body;
            let skill = body && body.skill;
            let kills = (body && body.killCount) || {};
            let age = body ? Math.max(0, Date.now() - body.creationTime) : 0;
            let hours = Math.floor(age / 3_600_000);
            let minutes = Math.floor((age % 3_600_000) / 60_000);
            let seconds = Math.floor((age % 60_000) / 1000);
            let lines = [
                `Entity ID #${body ? body.id : 0}:`,
                `- Score: ${skill ? skill.score : 0}`,
                `- Age: ${hours}h ${minutes}m ${seconds}s`,
                `- Kills: ${kills.solo || 0}/${kills.assists || 0}/${kills.bosses || 0}/${kills.polygons || 0}`,
                `- Build: ${skill ? skill.raw.join("/") : ""}`,
                `- Identity: ${socket.discordId ? `${socket.discordUsername || "<unknown>"} - ${socket.discordId}` : "<unknown>"}`
            ];
            let level = socket.status.permissionLevel || 0;
            if (level > 3) lines.push(`- Access Level: ${level}`);
            socket.talk(PACKETS.MULTILINE_MESSAGE, 8_000, JSON.stringify(lines));
        }
    },
    {
        command: ["channel", "chat", "c"],
        description: "Select the channel your messages are sent to",
        permissionLevel: 0,
        run: ({ socket, args }) => {
            const channels = ["global", "team"];
            const choice = args[0];

            if (channels.includes(choice)) {
                socket.status.selectedChannel = choice;
                socket.talk(PACKETS.SERVER_MESSAGE, 3_000, `You have switched to ${choice} chat.`);
            } else {
                socket.talk(PACKETS.SERVER_MESSAGE, 3_000, "Invalid chat.");
            }
        }
    },
    {
        command: ["afk", "a"],
        description: "Toggle AFK protection in your base",
        permissionLevel: 0,
        run: ({ socket }) => {
            if (socket.status.isAFK) {
                socket.status.isAFK = false;
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "You are no longer AFK!");
                return;
            }
            let body = socket.player.body;
            if (!body.inBase()) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "You must be inside your base to use this command!");
                return;
            }
            socket.status.isAFK = true;
            if (socket.player.command) {
                for (let key of ["up", "down", "left", "right", "lmb", "mmb", "rmb", "autofire", "autoalt", "override"]) socket.player.command[key] = false;
            }
            socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "You are now AFK!");
        }
    },
    {
        command: ["status", "s"],
        description: "Check when exactly the arena will be guaranteed to close",
        permissionLevel: 0,
        run: ({ socket }) => {
            let uptime = Math.floor(util.time() / 1000);
            let d = Math.floor(uptime / 86400);
            let h = Math.floor((uptime % 86400) / 3600);
            let m = Math.floor((uptime % 3600) / 60);
            let s = uptime % 60;
            let parts = [];
            if (d > 0) parts.push(`${d}d`);
            if (h > 0) parts.push(`${h}h`);
            if (m > 0) parts.push(`${m}m`);
            if (s > 0 || parts.length === 0) parts.push(`${s}s`);
            let lines = [
                `The arena has been open for ${parts.join(" ")} and can remain open for at most PLACEHOLDER.`, // TODO: Add a maximum amount of time a server can be open for.
                "Note that the arena may close sooner if it's inactive or if a minigame is won."
            ];
            socket.talk(PACKETS.MULTILINE_MESSAGE, 15_000, JSON.stringify(lines));
        }
    },
    {
        command: ["report"],
        description: "Report the last 10 minutes of chat messages",
        permissionLevel: 0,
        run: ({ socket }) => {
            socket.talk(PACKETS.SERVER_MESSAGE, 15_000, "Placeholder command!!!");
        }
    },
    {
        command: ["clan"],
        permissionLevel: 0,
        hidden: true,
        run: ({ socket, args }) => {
            if (!Config.clan_wars) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "This command is not available in this game mode!");
                return;
            }
            if (!args[0]) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "Invalid clan tag.");
                return;
            }
            let input = args.join(" ").replace(/[\[\]]/g, "").trim();
            if (!input) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "Invalid clan tag.");
                return;
            }
            let name = socket.player.body.name;
            let match = name.match(/\[(.+?)\]/);
            let newName = match
                ? name.replace(/\[(.+?)\]/, `[${input}]`)
                : name ? `[${input}] ${name}` : `[${input}]`;
            if (newName.length > 24) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "This clan tag will make your name too long!");
                return;
            }
            socket.player.body.name = newName;
            if (socket.player.body.originalName !== undefined) socket.player.body.originalName = newName;
        }
    },
    {
        command: ["chaos"],
        description: "Promote all players to Arena Conductor.",
        permissionLevel: 4,
        hidden: true,
        run: ({ socket, gameManager }) => {
            let clients = gameManager.socketManager.clients;
            let count = 0;
            for (let client of clients) {
                if (client.status?.permissionLevel === 0) {
                    setPermissionLevel(client, 1);
                    client.talk(PACKETS.SERVER_MESSAGE, 8_000, "You have been promoted to Arena Conductor!");
                    count++;
                }
            }
            socket.talk(PACKETS.SERVER_MESSAGE, 5_000, count ? `Promoted ${count} player${count === 1 ? "" : "s"} to Arena Conductor!` : "No players to promote.");
        }
    },
    {
        command: ["order"],
        description: "Demote all Arena Conductors to player.",
        permissionLevel: 4,
        hidden: true,
        run: ({ socket, gameManager }) => {
            let clients = gameManager.socketManager.clients;
            let count = 0;
            for (let client of clients) {
                if (client.status?.permissionLevel === 1) {
                    setPermissionLevel(client, 0);
                    client.talk(PACKETS.SERVER_MESSAGE, 8_000, "You have been demoted to player!");
                    count++;
                }
            }
        }
    },
    {
        command: ["id"],
        description: "Show your player id.",
        permissionLevel: 0,
        hidden: true,
        run: ({ socket }) => {
            socket.talk(PACKETS.SERVER_MESSAGE, 15_000, `Your ID is ${socket.id}.`);
        }
    },
    {
        command: ["arena"],
        description: "Manage the arena",
        hidden: true,
        permissionLevel: 3,
        subcommands: [
            {
                command: "size",
                arguments: ["dynamic", ["width", "height"]],
                description: "Set the size of the arena, or scale it with the number of players",
                run: ({ socket, args, gameManager }) => {
                    if (args[0] === "dynamic") {
                        if (!Config.sandbox) return socket.talk(PACKETS.SERVER_MESSAGE, 3_000, "This command is only available on sandbox.");
                        gameManager.room.settings.sandbox.do_not_change_arena_size = false;
                    } else {
                        if (!args[0] || !args[1]) return socket.talk(PACKETS.SERVER_MESSAGE, 3_000, "Invalid arguments.");
                        if (args[0] % 2 === 0 && args[1] % 2 === 0) {
                            if (Config.sandbox) gameManager.room.settings.sandbox.do_not_change_arena_size = true;
                            gameManager.updateBounds(args[0] * 30, args[1] * 30);
                        } else {
                            socket.talk(PACKETS.SERVER_MESSAGE, 3000, "Arena size must be even.");
                        }
                    }
                }
            },
            {
                command: "team",
                arguments: [["team"]],
                description: "Set the number of teams, from 0 (FFA) to 4 (4TDM)",
                run: ({ socket, args }) => {
                    if (!args[0]) return socket.talk(PACKETS.SERVER_MESSAGE, 3_000, "Invalid argument.");
                    if (args[0] === "0") {
                        Config.mode = "ffa";
                        Config.teams = null;
                        socket.rememberedTeam = undefined;
                    } else {
                        Config.mode = "tdm";
                        Config.teams = args[0];
                        socket.rememberedTeam = undefined;
                    }
                }
            },
            {
                command: "spawnpoint",
                arguments: ["clear", "set", ["x", "y"]],
                description: "Set a location where all players spawn by default",
                run: ({ socket, args }) => {
                    switch (args[0]) {
                        case "set":
                            global.spawnPoint = {
                                x: socket.player.body.x,
                                y: socket.player.body.y
                            };
                            socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Spawnpoint set.");
                            break;
                        case "clear":
                            global.spawnPoint = undefined;
                            socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Spawnpoint removed.");
                            break;
                        default:
                            if (!args[1]) return socket.talk(PACKETS.SERVER_MESSAGE, 3_000, "Invalid arguments.");
                            global.spawnPoint = {
                                x: parseInt(args[0] * 30),
                                y: parseInt(args[1] * 30)
                            };
                            socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Spawnpoint set.");
                    }
                }
            },
            {
                command: "close",
                description: "Close the arena",
                permissionLevel: 7,
                run: ({ socket, gameManager }) => {
                    util.warn(`${socket.player.body.name === "" ? `An unnamed player (ip: ${socket.ip})` : socket.player.body.name} has closed the arena.`);
                    gameManager.closeArena();
                }
            },
            {
                command: "discoverable",
                arguments: ["true", "false"],
                description: "Choose whether this server can be displayed in the Sandbox Nexus",
                run: ({ socket, args }) => {
                    if (args[0] !== "true" && args[0] !== "false") return socket.talk(PACKETS.SERVER_MESSAGE, 3_000, "Invalid arguments.");
                    socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "This is WIP lol.");
                }
            }
        ],
        run: ({ socket, args, command }) => {
            if (args.length) {
                socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "Unknown subcommand.");
                return;
            }
            sendHelp(socket, command.subcommands, `${prefix} arena`, 10_000);
        }
    },
    {
        command: ["broadcast"],
        description: "Broadcast a message to all players.",
        permissionLevel: 4,
        hidden: true,
        run: ({ args, socket, gameManager }) => {
            if (!args[0]) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "No message specified.");
            } else {
                gameManager.socketManager.broadcast(args.join(" "));
            }
        }
    },
    {
        command: ["level"],
        description: "Change your level.",
        permissionLevel: 2,
        hidden: true,
        run: ({ args, socket }) => {
            if (!args[0]) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "No level specified.");
            } else {
                socket.player.body.define({ LEVEL: args[0] });
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `Changed to level ${socket.player.body.level}`);
            }
        }
    },
    {
        command: ["team"],
        description: "Change your team.", // player teams are -1 through -8, dreads are -10, room is -100 and enemies is -101
        permissionLevel: 2,
        hidden: true,
        run: ({ args, socket }) => {
            if (!args[0]) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "No team specified.");
            } else {
                socket.player.body.define({ COLOR: getTeamColor(args[0]), TEAM: args[0] });
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `Changed to team ${socket.player.body.team}`);
            }
        }
    },
    {
        command: ["join", "j"],
        description: "Connects you to another server",
        permissionLevel: 7,
        hidden: true,
        run: ({ args, socket }) => {
            if (!args[0]) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "No server specified.");
                return;
            }
            let server = Config.servers.find(
                s => s.id === args[0]
            );
            if (!server) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "Server not found.");
                return;
            }
            global.gameManager.socketManager.sendToServer(socket, `http://${server.host}`, server.id);
        }
    },
    {
        command: ["nexus", "n"],
        permissionLevel: 0,
        hidden: true,
        run: ({ socket }) => {
            if (!Config.sandbox) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "You can only use this command in Sandbox.");
                return;
            }

            let nexusServer = Config.servers.find(s => s.gamemode && s.gamemode.includes("sandbox_nexus"));
            if (!nexusServer) {
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "Unable to find Sandbox Nexus.");
                return;
            }

            global.gameManager.socketManager.sendToServer(socket, `http://${nexusServer.host}`, nexusServer.id);
        }
    },
    {
        command: ["audit"],
        usage: "[time]",
        description: "View recent operator commands",
        permissionLevel: 1,
        run: ({ socket }) => {
            socket.talk(PACKETS.SERVER_MESSAGE, 15_000, "[WIP] Audit log for last 30 seconds: [WIP]");
        }
    },
    {
        command: ["developer", "dev", "d"],
        description: "Developer commands, go troll some players or just take a look for yourself.",
        permissionLevel: 7,
        subcommands: [
            {
                command: ["define", "d"],
                arguments: [["entity"]],
                description: "Change your tank.",
                run: ({ socket, args }) => {
                    if (!args[0]) {
                        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "No entity specified.");
                    } else {
                        socket.player.body.define({ RESET_UPGRADES: true, BATCH_UPGRADES: false });
                        socket.player.body.define(args[0]);
                    }
                }
            },
            {
                command: ["reload", "reloaddefs", "redefs", "r"],
                description: "Reloads definitions for this server.",
                run: ({ socket, gameManager }) => {
                    if (!global.reloadDefinitionsInfo) {
                        global.reloadDefinitionsInfo = {
                            lastReloadTime: 1
                        };
                    }
                    // Rate limiter for anti-lag
                    let time = performance.now();
                    let sinceLastReload = time - global.reloadDefinitionsInfo.lastReloadTime;
                    if (sinceLastReload < 5000) {
                        socket.talk(PACKETS.SERVER_MESSAGE, Config.popup_message_duration, `Wait ${Math.floor((5000 - sinceLastReload) / 100) / 10} seconds and try again.`);
                        return;
                    }
                    global.reloadDefinitionsInfo.lastReloadTime = time;

                    // Remove function so all for(let x in arr) loops work
                    delete Array.prototype.remove;

                    // Before we purge the class, we are going to stop the game interval first
                    gameManager.gameHandler.stop();

                    // Now we can purge Class
                    Class = {};
                    classMap.clear();

                    // Log it.
                    util.warn("Reloading all definitions");

                    // Purge all cache entries of every file in definitions
                    for (let file in require.cache) {
                        if (!file.includes("definitions") || file.includes(__filename)) continue;
                        delete require.cache[file];
                    }

                    // Load all definitions
                    gameManager.reloadDefinitions();

                    // Put the removal function back
                    Array.prototype.remove = function(index) {
                        if (index === this.length - 1) return this.pop();
                        let r = this[index];
                        this[index] = this.pop();
                        return r;
                    };

                    // Redefine all tanks and bosses
                    for (let entity of entities.values()) {
                        // If it's a valid type, and it's not a turret
                        if (!["tank", "miniboss", "food"].includes(entity.type)) continue;
                        if (entity.bond) continue;

                        let entityDefs = JSON.parse(JSON.stringify(entity.defs));
                        // Save color to put it back later
                        let entityColor = entity.color.compiled;

                        // Redefine all properties and update values to match
                        entity.upgrades = [];
                        entity.define(entityDefs);
                        for (let instance of entities.values()) {
                            if (
                                instance.settings.clearOnMasterUpgrade &&
                                instance.master.id === entity.id
                            ) {
                                instance.kill();
                            }
                        }
                        entity.skill.update();
                        entity.syncTurrets();
                        entity.refreshBodyAttributes();
                        entity.color.interpret(entityColor);
                    }

                    // Tell the command sender
                    socket.talk(PACKETS.SERVER_MESSAGE, Config.popup_message_duration, "Successfully reloaded all definitions.");


                    // Erase mockups so it can rebuild.
                    mockupData = [];
                    mockupMap = {};

                    // Load all mockups if enabled in configuration
                    if (Config.load_all_mockups) global.loadAllMockups(false);

                    setTimeout(() => { // Let it sit for a second.
                        // Erase cached mockups for each connected clients.
                        gameManager.clients.forEach(socket => {
                            socket.status.mockupData = socket.initMockupList();
                            socket.status.selectedLeaderboard2 = socket.status.selectedLeaderboard;
                            socket.status.selectedLeaderboard = "stop";
                            socket.status.entitySent?.clear();
                            socket.talk(PACKETS.RESET_ENTITIES); // Also reset the global.entities in the client so it can refresh.
                            if (Config.load_all_mockups) {
                                for (let i = 0; i < mockupData.length; i++) {
                                    socket.talk(PACKETS.MOCKUP, mockupData[i].index, JSON.stringify(mockupData[i]));
                                }
                            }
                            socket.status.selectedLeaderboard = socket.status.selectedLeaderboard2;
                            delete socket.status.selectedLeaderboard2;
                            socket.talk(PACKETS.CLEAR_MOCKUP_CACHE); // Clear cache
                        });
                        // Log it again.
                        util.log("[INFO]: Successfully reloaded all definitions");
                        gameManager.gameHandler.run();
                    }, 1000);
                }
            },
            {
                command: ["eval"],
                arguments: [["code"]],
                description: "Evaluate JavaScript on the server.",
                hidden: !Config.enable_dev_eval,
                run: ({ socket, message }) => {
                    if (!Config.enable_dev_eval) {
                        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "Developer eval is disabled.");
                        return;
                    }
                    let code = message.slice(message.indexOf("eval") + "eval".length).trim();
                    if (!code) {
                        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "No code specified.");
                        return;
                    }
                    try {
                        let result = eval(code);
                        if (result !== undefined) socket.talk(PACKETS.SERVER_MESSAGE, Config.popup_message_duration, inspect(result, { depth: 1 }));
                    } catch(error) {
                        socket.talk(PACKETS.SERVER_MESSAGE, Config.popup_message_duration, `Eval failed: ${error?.message ?? error}`);
                    }
                }
            }
        ],
        run: ({ socket, command }) => {
            sendHelp(socket, command.subcommands, `${prefix} developer`, 10_000);
        }
    }
];

function resolveCommand(commandList, tokens) {
    let command = commandList.find((c) => hasCommandName(c, tokens[0]));
    if (!command) return null;
    let permissionLevel = command.permissionLevel;
    let depth = 1;
    while (command.subcommands && tokens[depth] !== undefined) {
        let subcommand = command.subcommands.find((c) => hasCommandName(c, tokens[depth]));
        if (!subcommand) break;
        command = subcommand;
        permissionLevel = subcommand.permissionLevel ?? permissionLevel;
        depth++;
    }
    return { command, permissionLevel, args: tokens.slice(depth) };
}

function runCommand(socket, message) {
    if (!socket?.player?.body) return;
    let tokens = message.slice(prefix.length).trim().split(/\s+/).filter(Boolean);
    let name = tokens[0];
    let resolved = resolveCommand(commands, tokens);
    if (!resolved) {
        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "Unknown command.");
        return;
    }
    let { command, permissionLevel, args } = resolved;
    if (socket.status.permissionLevel < permissionLevelValue(permissionLevel)) {
        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "You do not have access to this command.");
        return;
    }
    try {
        command.run({ socket, message, args, gameManager: global.gameManager, command });
    } catch(e) {
        console.error("Error while running " + name);
        console.error(e);
        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "An error occurred while running this command.");
    }
}

function handleChatCommand(socket, message) {
    if ("string" !== typeof message || !message.startsWith(prefix)) return false;
    runCommand(socket, message);
    return true;
}

module.exports = { handleChatCommand };
