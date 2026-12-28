import { gameManager } from "#server/game.js";
import { PACKETS } from "#lib/fasttalk.js";
import { getDistance, key } from "#utils";
import { definitionIndexMap, definitionMap, entityMap, getTeamColor, permissionLevelValue, setPermissionLevel, TEAM_BLUE, TEAM_BROWN, TEAM_CYAN, TEAM_ENEMIES, TEAM_GREEN, TEAM_ORANGE, TEAM_PURPLE, TEAM_RED, TEAM_YELLOW } from "#globals";
import { Entity } from "#entities/entity.js";
import { createRadialSelector, getRealSizeLazy } from "#entities/subFunctions.js";
import { Config } from "#config";

// TODO: Turn this into a convar
const USE_OLD_MENU = false;

function runKeyCommandInternal(socket, codes) {
    const wallTypes = [
        { color: "grey", label: "Wall", alpha: 1, class: "wall" },
        { color: "red", label: "deadly", alpha: 1, class: "deadlyWall" },
        { color: "green", label: "heal", alpha: 1, class: "healingWall" },
        { color: "pureBlack", label: "bouncy", alpha: 1, class: "bouncyWall" },
        { color: "pink", label: "breaker", alpha: 1, class: "breakerWall" },
        { color: "teal", label: "chunks", alpha: 1, class: "chunksWall" },
        { color: "gold", label: "optical", alpha: 1, class: "opticalWall" },
        { color: "darkGrey", label: "!up", alpha: 1, class: "oneWayWallUp" },
        { color: "darkGrey", label: "!down", alpha: 1, class: "oneWayWallDown" },
        { color: "darkGrey", label: "!left", alpha: 1, class: "oneWayWallLeft" },
        { color: "darkGrey", label: "!right", alpha: 1, class: "oneWayWallRight" }
    ];

    function selectedEntities(player, run) {
        for (const o of entityMap.values()) {
            if (o !== player.body && getDistance(o, {
                x: player.target.x + player.body.x,
                y: player.target.y + player.body.y
            }) < o.size) {
                run(o);
            }
        }
    }

    function targetEntities(player, test = () => true) {
        const array = [];
        for (const o of entityMap.values()) {
            if (o !== player.body && test(o) &&
                getDistance(o, {
                    x: player.target.x + player.body.x,
                    y: player.target.y + player.body.y
                }) < o.size) {
                array.push(o);
            }
        };
        return array;
    }

    function target(player) {
        return {
            x: player.body.x + player.target.x,
            y: player.body.y + player.target.y
        };
    }

    function nearest(array, location, test = () => true) {
        let lowest = Infinity;
        let closest;
        for (const instance of array.values()) {
            const distance = (instance.x - location.x) ** 2 + (instance.y - location.y) ** 2;
            if (distance < lowest && test(instance, distance)) {
                lowest = distance;
                closest = instance;
            }
        }
        return closest;
    }

    // +C color wheel
    const COLOR_CHOICES = [
        "guiblack", "blue", "green", "red", "magenta", "yellow",
        "darkGrey", "white", "gold", "orange", "purple", "aqua",
        "pink", "lime", "teal", "lightGrey", "grey", "pureWhite"
    ];

    function refreshEntity(entity) {
        if (entity.sleeping) {
            entity.wake();
        }
        entity.takeSelfie();
    }

    function startColorSelector(player, socket) {
        const body = player.body;
        if (body.store.colorSelector) {
            return;
        }
        const selection = (socket.selection ??= { color: COLOR_CHOICES[0] });
        let applied;
        const handle = createRadialSelector(player, {
            choices: COLOR_CHOICES,
            startAngle: -Math.PI / 2,
            currentChoice: selection.color,
            target: ({ pivot }) => nearest(entityMap, pivot, (o) => o === body || o.master !== body.master),
            onChoose: (color) => {
                selection.color = color;
                if (!handle.target || applied === color) {
                    return;
                }
                applied = color;
                handle.target.color.base = color;
                refreshEntity(handle.target);
            },
            onRelease: () => delete body.store.colorSelector
        });
        if (handle) {
            body.store.colorSelector = handle;
        }
    }

    // +Z wall type wheel
    const WALL_ORDER = [
        "wall", "deadlyWall", "healingWall", "bouncyWall", "breakerWall",
        "opticalWall", "oneWayWallUp", "oneWayWallDown", "oneWayWallLeft", "oneWayWallRight" // other wall types are WIP
    ];

    const WALL_CHOICES = WALL_ORDER.map((name) => ({
        class: name,
        walltype: wallTypes.findIndex((wall) => wall.class === name) + 1 // TODO: what the fuck is this???
    }));

    function defineWall(wall, choice) {
        const size = wall.SIZE;
        wall.define(choice.class);
        wall.walltype = choice.walltype;
        wall.SIZE = wall.coreSize = size;
        refreshEntity(wall);
    }

    function startWallSelector(player, socket) {
        const body = player.body;
        if (body.store.wallSelector) {
            return;
        }
        const selection = (socket.selection ??= { color: COLOR_CHOICES[0] });
        let applied;
        const handle = createRadialSelector(player, {
            choices: WALL_CHOICES,
            startAngle: -Math.PI / 2,
            currentChoice: WALL_CHOICES.find((choice) => choice.class === selection.wallType),
            target: ({ pivot }) => nearest(entityMap, pivot, (o) => o !== body && o.master !== body.master),
            onChoose: (choice) => {
                selection.wallType = choice.class;
                if (!handle.target || applied === choice) {
                    return;
                }
                applied = choice;
                defineWall(handle.target, choice);
            },
            onRelease: () => delete body.store.wallSelector
        });
        if (!handle) {
            return;
        }
        body.store.wallSelector = handle;
        if (handle.target && handle.target.type !== "wall") {
            socket.talk(PACKETS.SERVER_MESSAGE, 3_000, "Entity cannot be changed!");
            handle.close();
        }
    }

    function applyRememberedWall(socket, wall) {
        const choice = WALL_CHOICES.find((c) => c.class === socket.selection?.wallType);
        if (choice && choice.class !== "wall") {
            defineWall(wall, choice);
        }
    }

    const FOOD_CLASSES = definitionMap.keys().filter((name) => /^laby_\d+_\d+_\d+_0$/.test(name));
    function foodAxis(index) {
        return [...new Set(FOOD_CLASSES.map((name) => {
            return parseInt(name.split("_")[index]);
        }))].sort((a, b) => a - b);
    }
    const FOOD_SHAPES = foodAxis(1);
    const FOOD_TIERS = foodAxis(2);
    const FOOD_RARITIES = foodAxis(3);

    function foodClass({ shape, tier, rarity }) {
        return `laby_${shape}_${tier}_${rarity}_0`;
    }

    function vary(values, value) {
        values.filter((option) => option !== value);
    }

    function foodChoices(current) {
        const { shape, tier, rarity } = current;
        return [
            current,
            ...vary(FOOD_RARITIES, rarity).map((option) => ({ shape, tier, rarity: option })),
            ...vary(FOOD_TIERS, tier).map((option) => ({ shape, tier: option, rarity })),
            ...vary(FOOD_SHAPES, shape).map((option) => ({ shape: option, tier, rarity }))
        ].filter((choice) => definitionMap.has(foodClass(choice)));
    }

    function foodContext(entity) {
        const match = /^laby_(\d+)_(\d+)_(\d+)_\d+$/.exec(definitionIndexMap.get(parseInt(entity.index)) ?? "");
        return match ? { shape: parseInt(match[1]), tier: parseInt(match[2]), rarity: parseInt(match[3]) } : null;
    }

    function startFoodSelector(player, socket, target) {
        const body = player.body;
        if (body.store.wallSelector) {
            return;
        }
        const selection = (socket.selection ??= { color: COLOR_CHOICES[0] });
        selection.food ??= { shape: 0, tier: 0, rarity: 0 };
        // Build from the food we're pointing at
        const current = foodContext(target) ?? selection.food;
        const choices = foodChoices(current).map((choice) => ({ ...choice, type: foodClass(choice) }));
        let applied = foodClass(current);
        const handle = createRadialSelector(player, {
            choices,
            startAngle: -Math.PI / 2,
            currentChoice: choices[0],
            target,
            onChoose: (choice) => {
                if (applied === choice.type) {
                    return;
                }
                applied = choice.type;
                selection.food = { shape: choice.shape, tier: choice.tier, rarity: choice.rarity };
                target.define(choice.type);
                refreshEntity(target);
            },
            onRelease: () => delete body.store.wallSelector
        });
        if (handle) {
            body.store.wallSelector = handle;
        }
    }

    function startTypeSelector(player, socket) {
        const body = player.body;
        const target = nearest(entityMap, { x: body.x + player.target.x, y: body.y + player.target.y }, (o) => o !== body && o.master !== body.master);
        if (target?.type === "food") {
            startFoodSelector(player, socket, target);
        } else {
            startWallSelector(player, socket);
        }
    }

    function makeHelpList(command, showPrefix = true) {
        const name = command.name;
        let keyStr;
        let defaultChar;
        if (command.displayKey) {
            keyStr = command.displayKey;
            defaultChar = command.displayKey;
        } else {
            keyStr = command.keys.map((keys) => {
                if (!showPrefix) {
                    keys = keys.slice(-1);
                }
                return keys.map((k) => {
                    if (typeof k[0] === "number") {
                        return k[1];
                    }
                    const prefix = k[0].startsWith("-") ? "-" : "";
                    return prefix + key(prefix ? k[0].slice(1) : k[0]);
                }).join("+");
            }).join(" / ");
            defaultChar = showPrefix ? command.keys[0][0][1] : "";
        }
        const description = command.description ?? false;
        const asterisk = permissionLevelValue(command.permissionLevel) > 1 ? "*" : "";
        let text = `- [${keyStr}] ${name}${asterisk}`;
        if (name.slice(0, 1).toUpperCase() === defaultChar) {
            text = `- [${keyStr}]${name.slice(1)}${asterisk}`;
        }
        if (description) {
            text += ` - ${description}`;
        }
        return text;
    }

    const permissionLevelNames = [
        "player",
        "Arena Conductor",
        "Arena Supervisor",
        "Arena Operator",
        "Shiny Member",
        "Beta Tester",
        "Game Mod",
        "Game Admin",
        "Developer"
    ];

    const commands = [
        {
            name: "Help",
            description: "Shows this command list",
            keys: [[["KEY_SPECIAL_HELP", "/"]], [["KEY_SPECIAL_HELP_ALT", "F1"]]],
            permissionLevel: 1,
            hidden: true,
            run: ({ socket }) => {
                const lines = [
                    "Help menu:",
                    ...commands
                        .filter(
                            (c) =>
                                socket.status.permissionLevel >= permissionLevelValue(c.permissionLevel) && !c.hidden && !c.attribute && !c.skill
                        )
                        .map((command) => makeHelpList(command)),
                    "Warning: Avoid zooming all the way out to prevent lagging the server."
                ];
                if (USE_OLD_MENU) {
                    for (const line of lines.reverse()) {
                        socket.talk(PACKETS.SERVER_MESSAGE, 15_000, line);
                    }
                } else {
                    socket.talk(PACKETS.SERVER_MESSAGE, 15_000, lines.join("\n"));
                }
            }
        },
        {
            name: "Preset tank #1",
            keys: [[["KEY_SPECIAL_PRESET_1", "1"]]],
            permissionLevel: 1,
            run: ({ player }) => {
                player.body.define({ RESET_UPGRADES: true, BATCH_UPGRADES: false });
                player.body.define("spectator");
            }
        },
        {
            name: "Preset tank #2",
            keys: [[["KEY_SPECIAL_PRESET_2", "2"]]],
            permissionLevel: 1,
            tokenClass: "banHammer",
            hidden: true,
            run: ({ socket, player }) => {
                if (socket.permissions?.class) {
                    player.body.define({ RESET_UPGRADES: true, BATCH_UPGRADES: false });
                    player.body.define(socket.permissions?.class || Config.spawn_class);
                    if (!socket.status.specialTankWarned) {
                        socket.status.specialTankWarned = true;
                        player.body.sendMessage("Friendly reminder: Please do not repeatedly kill others with an overpowered tank.");
                    }
                } else {
                    player.body.define({ RESET_UPGRADES: true, BATCH_UPGRADES: false });
                    player.body.define("healer");
                }
            }
        },
        {
            name: "Preset tank #3",
            keys: [[["KEY_SPECIAL_PRESET_3", "3"]]],
            permissionLevel: 1,
            hidden: true,
            run: ({ socket, player }) => {
                if (socket.permissions?.class) {
                    player.body.define({ RESET_UPGRADES: true, BATCH_UPGRADES: false });
                    player.body.define("healer");
                } else {
                    player.body.define({
                        RESET_UPGRADES: true,
                        BATCH_UPGRADES: false,
                        SKILL: Array(10).fill(12)
                    });
                    player.body.define("undercoverCop");
                }
            }
        },
        {
            name: "Preset tank #4",
            keys: [[["KEY_SPECIAL_PRESET_4", "4"]]],
            permissionLevel: 1,
            hidden: true,
            run: ({ socket, player }) => {
                if (socket.permissions?.class) {
                    player.body.define({
                        RESET_UPGRADES: true,
                        BATCH_UPGRADES: false,
                        SKILL: Array(10).fill(12)
                    });
                    player.body.define("undercoverCop");
                }
            }
        },
        {
            name: "Basic",
            keys: [[["KEY_SPECIAL_BASIC", "Q"]]],
            permissionLevel: 1,
            run: ({ player }) => {
                player.body.define({ RESET_UPGRADES: true, BATCH_UPGRADES: false });
                player.body.define(Config.spawn_class);
            }
        },
        {
            name: "Teleport",
            keys: [[["KEY_SPECIAL_TELEPORT", "E"]]],
            permissionLevel: 1,
            run: ({ player }) => {
                player.body.x += player.target.x;
                player.body.y += player.target.y;
            }
        },
        {
            name: "Kill",
            keys: [[["KEY_SPECIAL_KILL", "K"]]],
            permissionLevel: 1,
            run: ({ socket, player }) => {
                let killed = 0;
                selectedEntities(player, (o) => {
                    if (o.bond) {
                        return;
                    }
                    o.kill();
                    killed++;
                });
                if (killed) {
                    socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `Killed ${killed} entit${killed === 1 ? "y" : "ies"}!`);
                } else {
                    socket.talk(PACKETS.SERVER_MESSAGE, 3_000, "No entity killed!");
                }
            }
        },
        {
            name: "Whirlpool",
            //description: "Picks the nearest entity at you're cursor.",
            keys: [[["KEY_SPECIAL_WHIRLPOOL", "W"]]],
            permissionLevel: 1,
            run: ({ player }) => {
                let e = player.body.store.selectedWhirlpool;
                const t = target(player);
                if (!e) {
                    e = player.body.store.selectedWhirlpool = nearest(entityMap, t);
                }
                if (!e) {
                    return;
                }
                e.x = t.x;
                e.y = t.y;
                if (e.sleeping) {
                    e.wake();
                }
                e.takeSelfie();
                e.updateAABB(true);
            }
        },
        {
            name: "Whirlpool",
            keys: [[["-KEY_SPECIAL_WHIRLPOOL", "W"]]],
            permissionLevel: 1,
            hidden: true,
            run: ({ player }) => {
                delete player.body.store.selectedWhirlpool;
            }
        },
        {
            name: "Drag",
            keys: [[["KEY_SPECIAL_DRAG", "D"]]],
            permissionLevel: 1,
            run({ socket, player }) {
                if (!player.body.store.dragInterval) {
                    const dragged = [];
                    const tx = player.body.x + player.target.x;
                    const ty = player.body.y + player.target.y;
                    for (const e of entityMap.values()) {
                        if (e.bond) {
                            continue;
                        }
                        const isSquareWall = e.type === "mazeWall" && e.shape === 4;
                        const isHovering = (e.x - tx) ** 2 + (e.y - ty) ** 2 < e.size ** 2;
                        if (!isSquareWall && isHovering) {
                            dragged.push({ e, dx: e.x - tx, dy: e.y - ty });
                        }
                    };
                    if (dragged.length === 0) {
                        socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "No entity picked up!");
                        return;
                    }
                    const body = player.body;
                    body.store.dragInterval = setInterval(() => {
                        if (body.isGhost) {
                            clearInterval(body.store.dragInterval);
                            delete body.store.dragInterval;
                            return;
                        }
                        const tx = player.body.x + player.target.x;
                        const ty = player.body.y + player.target.y;
                        for (const { e: entity, dx, dy } of dragged) {
                            if (!entity.isGhost) {
                                entity.x = dx + tx;
                                entity.y = dy + ty;
                                entity.wake();
                                entity.takeSelfie();
                                entity.updateAABB(true);
                            } else {
                                clearInterval(body.store.dragInterval);
                                delete body.store.dragInterval;
                            }
                        }
                    });
                }
            }
        },
        {
            name: "Drag",
            keys: [[["-KEY_SPECIAL_DRAG", "D"]]],
            hidden: true,
            permissionLevel: 1,
            run({ player }) {
                clearInterval(player.body.store.dragInterval);
                delete player.body.store.dragInterval;
            }
        },
        {
            name: "Color",
            keys: [[["KEY_SPECIAL_COLOR", "C"]]],
            permissionLevel: 1,
            run: ({ player, socket }) => startColorSelector(player, socket)
        },
        {
            name: "Color",
            keys: [[["-KEY_SPECIAL_COLOR", "C"]]],
            permissionLevel: 1,
            hidden: true,
            run: ({ player }) => player.body.store.colorSelector?.close()
        },
        {
            name: "Wall",
            //description: "Spawns wall at your cursor",
            keys: [[["KEY_SPECIAL_WALL", "X"]]],
            permissionLevel: 1,
            run: ({ socket, player, gameManager }) => {
                const dwall = player.body.store.wallCMD;
                if (!dwall) {
                    const targetPos = {
                        x: player.body.x + player.target.x,
                        y: player.body.y + player.target.y
                    };
                    const gridCell = gameManager.room.wallGrid.getGrid(targetPos);
                    if (!gridCell) {
                        socket.talk(PACKETS.SERVER_MESSAGE, 3_000, "No valid grid.");
                        return;
                    }
                    const pos = { x: gridCell.x, y: gridCell.y };
                    const checkWall = targetEntities(player, (o) => o.type === "wall");
                    if (!checkWall.length) {
                        const o = new Entity(pos);
                        o.define("wall");
                        o.SIZE = gameManager.room.wallGrid.width / gameManager.room.wallGrid.xgrid / 2 / getRealSizeLazy(4) * Math.SQRT2 - 2;
                        applyRememberedWall(socket, o);
                        o.team = -101;
                        o.isWallSpawn = true;
                        const pt = target(player);
                        player.body.store.wallCMD = {
                            wall: o,
                            target: pt,
                            position: pos,
                            size: gameManager.room.wallGrid.width / gameManager.room.wallGrid.xgrid / 2
                        };
                    } else {
                        for (const wall of checkWall) {
                            wall.destroy();
                        }
                    }
                } else {
                    const targetPos = {
                        x: player.body.x + player.target.x,
                        y: player.body.y + player.target.y
                    };
                    const gridCell = gameManager.room.wallGrid.getGrid(targetPos);
                    if (!gridCell) {
                        socket.talk(PACKETS.SERVER_MESSAGE, 3_000, "No valid grid.");
                        return;
                    }
                    const pos = { x: gridCell.x, y: gridCell.y };
                    const gridSize = gameManager.room.wallGrid.width / gameManager.room.wallGrid.xgrid / 2;
                    const xDiff = Math.abs(player.body.store.wallCMD.position.x - pos.x) / gridSize;
                    const yDiff = Math.abs(player.body.store.wallCMD.position.y - pos.y) / gridSize;
                    const isValidPlacement = Math.abs(xDiff - yDiff) <= 0.5;
                    if (isValidPlacement) {
                        const scaleFactor = Math.floor((Math.abs(player.body.store.wallCMD.position.x - pos.x) / gridSize / 2) + 1.5);
                        const newWallSize = Math.max(
                            player.body.store.wallCMD.size * scaleFactor,
                            player.body.store.wallCMD.size
                        );
                        player.body.store.wallCMD.wall.SIZE = (newWallSize / getRealSizeLazy(4)) * Math.SQRT2 - 2;
                        const xOffset = newWallSize - player.body.store.wallCMD.size;
                        player.body.store.wallCMD.wall.x = player.body.store.wallCMD.position.x +
                            (player.body.store.wallCMD.position.x > pos.x ? -xOffset : xOffset);
                        const yOffset = newWallSize - player.body.store.wallCMD.size;
                        player.body.store.wallCMD.wall.y = player.body.store.wallCMD.position.y +
                            (player.body.store.wallCMD.position.y > pos.y ? -yOffset : yOffset);
                    }
                }
            }
        },
        {
            name: "Wall Type",
            keys: [[["KEY_SPECIAL_WALL_TYPE", "Z"]]],
            permissionLevel: 1,
            run: ({ player, socket }) => startTypeSelector(player, socket)
        },
        {
            name: "Wall Type",
            keys: [[["-KEY_SPECIAL_WALL_TYPE", "Z"]]],
            permissionLevel: 1,
            hidden: true,
            run: ({ player }) => player.body.store.wallSelector?.close()
        },
        {
            name: "Wall",
            keys: [[["-KEY_SPECIAL_WALL", "X"]]],
            permissionLevel: 1,
            hidden: true,
            run({ player }) {
                delete player.body.store.wallCMD;
            }
        },
        // WIP
        {
            name: "Polygon (WIP)",
            keys: [[["KEY_SPECIAL_POLYGON", "F"]]],
            permissionLevel: 1,
            run: ({ player, socket }) => {
                const o = new Entity(target(player));
                o.define(foodClass(socket.selection?.food ?? { shape: 0, tier: 0, rarity: 0 }));
                o.team = TEAM_ENEMIES;
            }
        },
        {
            name: "Vanish",
            keys: [[["KEY_SPECIAL_VANISH", "V"]]],
            permissionLevel: 1,
            run: ({ player }) => {
                if (player.body.alpha === 0) {
                    if (player.body.invisible[0] === 0) {
                        player.body.invisible = [0.08, 0.03];
                    } else {
                        player.body.invisible = [0, 0];
                        player.body.alpha = 1;
                    }
                } else if (player.body.alpha === 1) {
                    if (player.body.invisible[0] === 0) {
                        player.body.invisible = [0, 0];
                        player.body.alpha = 0;
                    } else {
                        player.body.invisible = [0, 0];
                        player.body.alpha = 1;
                    }
                } else {
                    player.body.invisible = [0, 0];
                    player.body.alpha = 1;
                }
            }
        },
        {
            name: "Invulnerable",
            keys: [[["KEY_SPECIAL_INVINCIBLE", "I"]]],
            permissionLevel: 1,
            run: ({ socket, player }) => {
                player.body.godmode = !player.body.godmode;
                socket.talk(PACKETS.SERVER_MESSAGE, 4_000, `Invulnerability ${player.body.godmode ? "enabled" : "disabled"}.`);
            }
        },
        {
            name: "Team",
            //description: "Changes team at the selected entity.",
            keys: [[["KEY_SPECIAL_TEAM", "T"]]],
            permissionLevel: 1,
            run: ({ player, socket }) => {
                let changedTeamToEntity = false;
                selectedEntities(player, (o) => {
                    if (o.bond) {
                        return;
                    }
                    const color = getTeamColor(o.team);
                    player.body.team = o.team;

                    if (color < 0) {
                        player.body.color.base = color;
                    }
                    changedTeamToEntity = {
                        team: o.team
                    };
                });
                if (!changedTeamToEntity) {
                    if (player.body.team == TEAM_BLUE) {
                        player.body.team = TEAM_GREEN;
                        player.body.color.base = getTeamColor(TEAM_GREEN);
                    } else if (player.body.team == TEAM_GREEN) {
                        player.body.team = TEAM_RED;
                        player.body.color.base = getTeamColor(TEAM_RED);
                    } else if (player.body.team == TEAM_RED) {
                        player.body.team = TEAM_PURPLE;
                        player.body.color.base = getTeamColor(TEAM_PURPLE);
                    } else if (player.body.team == TEAM_PURPLE) {
                        player.body.team = TEAM_YELLOW;
                        player.body.color.base = getTeamColor(TEAM_YELLOW);
                    } else if (player.body.team == TEAM_YELLOW) {
                        player.body.team = TEAM_ORANGE;
                        player.body.color.base = getTeamColor(TEAM_ORANGE);
                    } else if (player.body.team == TEAM_ORANGE) {
                        player.body.team = TEAM_BROWN;
                        player.body.color.base = getTeamColor(TEAM_BROWN);
                    } else if (player.body.team == TEAM_BROWN) {
                        player.body.team = TEAM_CYAN;
                        player.body.color.base = getTeamColor(TEAM_CYAN);
                    } else {
                        player.body.team = TEAM_BLUE;
                        player.body.color.base = getTeamColor(TEAM_BLUE);
                    }
                }
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `Changed to team ${changedTeamToEntity ? changedTeamToEntity.team : player.body.team}`);
            }
        },
        {
            name: "Invite to team",
            keys: [[["KEY_SPECIAL_TEAM_INVITE", "Y"]]],
            permissionLevel: 1,
            run: ({ player, socket }) => {
                selectedEntities(player, (o) => {
                    o.team = player.body.team;
                    const color = getTeamColor(o.team);
                    o.color.base = color;
                    socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `Changed entity to team ${player.body.team}`);
                });
            }
        },
        {
            name: "Heal",
            keys: [[["KEY_SPECIAL_HEAL", "H"]]],
            permissionLevel: 1,
            run: ({ socket, player }) => {
                let healed = 0;
                selectedEntities(player, (o) => {
                    if (o.bond) {
                        return;
                    }
                    o.health.amount = o.health.max;
                    o.shield.amount = o.shield.max;
                    healed++;
                });
                if (healed) {
                    socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `Healed ${healed} entit${healed === 1 ? "y" : "ies"}!`);
                } else {
                    player.body.health.amount = player.body.health.max;
                    player.body.shield.amount = player.body.shield.max;
                    socket.talk(PACKETS.SERVER_MESSAGE, 4_000, "You are now fully healed.");
                }
            }
        },
        {
            name: "Skill",
            keys: [[["KEY_SPECIAL_SKILL", "S"], ["KEY_SPECIAL_HELP", "/"]], [["KEY_SPECIAL_SKILL", "S"], ["KEY_SPECIAL_HELP_ALT", "F1"]]],
            displayKey: "S+?",
            permissionLevel: 1,
            run: ({ socket }) => {
                const lines = [
                    "Help menu:",
                    ...commands
                        .filter(
                            (c) =>
                                socket.status.permissionLevel >= permissionLevelValue(c.permissionLevel) && !c.hidden && c.skill
                        )
                        .map((command) => makeHelpList(command, false))
                ];
                if (USE_OLD_MENU) {
                    for (const line of lines.reverse()) {
                        socket.talk(PACKETS.SERVER_MESSAGE, 15_000, line);
                    }
                } else {
                    socket.talk(PACKETS.SERVER_MESSAGE, 15_000, lines.join("\n"));
                }
            }
        },
        {
            name: "Reset skills",
            keys: [[["KEY_SPECIAL_SKILL", "S"], ["KEY_SPECIAL_SKILL_RESET", "R"]]],
            skill: true,
            permissionLevel: 1,
            run: ({ player }) => {
                player.body.skill.setCaps(Array(10).fill(9));
                player.body.skill.set(Array(10).fill(0));
                const score = player.body.skill.score;
                player.body.skill.reset();
                player.body.skill.score = score;
                let hasMaintained = true;
                while (hasMaintained) {
                    hasMaintained = player.body.skill.maintain();
                }
                player.body.syncTurrets();
                player.body.refreshBodyAttributes();

            }
        },
        {
            name: "Clear skills",
            keys: [[["KEY_SPECIAL_SKILL", "S"], ["KEY_SPECIAL_SKILL_CLEAR", "C"]]],
            skill: true,
            permissionLevel: 1,
            run: ({ player }) => {
                const refundedSkillPoints = player.body.skill.raw.reduce((total, amount) => total + amount, 0);
                player.body.skill.set(Array(10).fill(0));
                player.body.skill.points += refundedSkillPoints;
                player.body.syncTurrets();
                player.body.refreshBodyAttributes();
            }
        },
        {
            name: "Maximize skills",
            keys: [[["KEY_SPECIAL_SKILL", "S"], ["KEY_SPECIAL_SKILL_MAX", "M"]]],
            skill: true,
            permissionLevel: 1,
            run: ({ player }) => {
                player.body.skill.set(player.body.skill.caps);
                player.body.syncTurrets();
                player.body.refreshBodyAttributes();
            }
        },
        {
            name: "Remove skill point",
            keys: [[["KEY_SPECIAL_SKILL", "S"], ["KEY_SPECIAL_SKILL_REMOVE", "D"]]],
            skill: true,
            permissionLevel: 1,
            run: ({ player }) => {
                player.body.skill.points = Math.max(0, player.body.skill.points - 1);
                player.body.syncTurrets();
                player.body.refreshBodyAttributes();
            }
        },
        {
            name: "Add skill point",
            keys: [[["KEY_SPECIAL_SKILL", "S"], ["KEY_SPECIAL_SKILL_ADD", "F"]]],
            skill: true,
            permissionLevel: 1,
            run: ({ player }) => {
                const currentUsedPoints = player.body.skill.raw.reduce((total, v) => total + v, 0);
                const maxSkills = player.body.skill.caps.reduce((total, capAmount) => total + capAmount, 0);
                player.body.skill.points = Math.min(maxSkills - currentUsedPoints, player.body.skill.points + 1);
                player.body.syncTurrets();
                player.body.refreshBodyAttributes();
            }
        },
        {
            name: "Reduce skill cap",
            keys: [[["KEY_SPECIAL_SKILL", "S"], ["KEY_SPECIAL_SKILL_CAP_REMOVE", "G"]]],
            skill: true,
            permissionLevel: 1,
            run: ({ player }) => {
                const newSkillCaps = player.body.skill.caps.map((x) => Math.max(0, x - 1));
                let maxSkillPoints = newSkillCaps.reduce((total, x) => total + x, 0);
                player.body.skill.setCaps(newSkillCaps);
                maxSkillPoints -= player.body.skill.raw.reduce((total, x) => total + x, 0);
                player.body.skill.points = Math.min(player.body.skill.points, maxSkillPoints);
                player.body.syncTurrets();
                player.body.refreshBodyAttributes();
            }
        },
        {
            name: "Increase skill cap",
            keys: [[["KEY_SPECIAL_SKILL", "S"], ["KEY_SPECIAL_SKILL_CAP_ADD", "H"]]],
            skill: true,
            permissionLevel: 1,
            run: ({ player }) => {
                const skills = player.body.skill.caps.map((cap) => Math.min(255, cap + 1));
                player.body.skill.setCaps(skills);
                player.body.syncTurrets();
                player.body.refreshBodyAttributes();
            }
        },
        {
            name: "Get Data",
            keys: [[["KEY_SPECIAL_DATA", "G"]]],
            permissionLevel: 1,
            run: ({ socket, player }) => {
                const t = target(player);
                const e = nearest(entityMap, t);
                if (e.bond) {
                    return;
                }
                const message = [
                    `Selected ${e.name || (e.isPlayer ? "an unnamed player" : "a")}${(e.name || e.isPlayer) ? "'s" : ""} ${e.label} (ID #${e.id}).`,
                    `Score: ${e.skill.score};`,
                    `Build: ${e.skill.raw.join("/")};`
                ];
                socket.talk(PACKETS.SERVER_MESSAGE, 20_000, message.join("\n"));
            }
        },
        {
            name: "Infinite level up",
            keys: [[["KEY_SPECIAL_LEVEL_UP", "N"]]],
            permissionLevel: 1,
            run: ({ player }) => {
                player.body.skill.score += player.body.skill.levelScore;
                player.body.skill.maintain();
                player.body.refreshBodyAttributes();
            }
        },
        {
            name: "Blast",
            keys: [[["KEY_SPECIAL_BLAST", "B"]]],
            permissionLevel: 1,
            run: ({ player }) => {
                const range = 255; // 10 ** 2 was 100, but should be radius, not squared
                const force = 45;
                const t = target(player);
                for (const entity of entityMap.values()) {
                    if (entity.type == "wall" || entity.bond) {
                        continue;
                    }
                    const dx = entity.x - t.x;
                    const dy = entity.y - t.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < range && dist > 0) {
                        // Normalize direction and scale by force, inversely proportional to distance
                        const fx = (dx / dist) * force * (1 - dist / range);
                        const fy = (dy / dist) * force * (1 - dist / range);
                        entity.velocity.x += fx;
                        entity.velocity.y += fy;
                    }
                }
            }
        },
        {
            name: "Attribute",
            keys: [[["KEY_SPECIAL_ATTRIBUTE", "A"], ["KEY_SPECIAL_HELP", "/"]], [["KEY_SPECIAL_ATTRIBUTE", "A"], ["KEY_SPECIAL_HELP_ALT", "F1"]]],
            displayKey: "A+?",
            permissionLevel: 1,
            run: ({ socket }) => {
                const lines = [
                    "Help menu:",
                    ...commands
                        .filter(
                            (c) =>
                                socket.status.permissionLevel >= permissionLevelValue(c.permissionLevel) && !c.hidden && c.attribute
                        )
                        .map((command) => makeHelpList(command, false))
                ];
                if (USE_OLD_MENU) {
                    for (const line of lines.reverse()) {
                        socket.talk(PACKETS.SERVER_MESSAGE, 15_000, line);
                    }
                } else {
                    socket.talk(PACKETS.SERVER_MESSAGE, 15_000, lines.join("\n"));
                }
            }
        },
        {
            name: "All team minimap",
            keys: [[["KEY_SPECIAL_ATTRIBUTE", "A"], ["KEY_SPECIAL_ATTRIBUTE_MINIMAP_TEAM", "T"]]],
            attribute: true,
            permissionLevel: 1,
            run: ({ socket }) => {
                socket.status.seesAllTeams = !socket.status.seesAllTeams;
                socket.status.needsNewBroadcast = true;
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `${socket.status.seesAllTeams ? "Enabled" : "Disabled"} Attribute: all team minimap.`);
            }
        },
        {
            name: "Hidden from minimap",
            keys: [[["KEY_SPECIAL_ATTRIBUTE", "A"], ["KEY_SPECIAL_ATTRIBUTE_MINIMAP_HIDE", "M"]]],
            attribute: true,
            permissionLevel: 1,
            run: ({ socket, player }) => {
                player.body.allowedOnMinimap = !player.body.allowedOnMinimap;
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `${!player.body.allowedOnMinimap ? "Enabled" : "Disabled"} Attribute: hidden from minimap.`);
            }
        },
        {
            name: "Shown on leaderboard",
            keys: [[["KEY_SPECIAL_ATTRIBUTE", "A"], ["KEY_SPECIAL_ATTRIBUTE_LEADERBOARD", "L"]]],
            attribute: true,
            permissionLevel: 1,
            run: ({ player, socket }) => {
                player.body.settings.leaderboardable = !player.body.settings.leaderboardable;
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `${player.body.settings.leaderboardable ? "Enabled" : "Disabled"} Attribute: shown on leaderboard.`);
            }
        },
        {
            name: "No reload cooldown",
            keys: [[["KEY_SPECIAL_ATTRIBUTE", "A"], ["KEY_SPECIAL_ATTRIBUTE_RELOAD", "C"]]],
            attribute: true,
            permissionLevel: 1,
            run: ({ socket, player }) => {
                player.body.settings.hasNoReloadDelay = !player.body.settings.hasNoReloadDelay;
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `${player.body.settings.hasNoReloadDelay ? "Enabled" : "Disabled"} Attribute: no reload cooldown.`);
            }
        },
        {
            name: "No recoil",
            keys: [[["KEY_SPECIAL_ATTRIBUTE", "A"], ["KEY_SPECIAL_ATTRIBUTE_RECOIL", "R"]]],
            attribute: true,
            permissionLevel: 1,
            run: ({ socket, player }) => {
                player.body.settings.hasNoRecoil = !player.body.settings.hasNoRecoil;
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `${player.body.settings.hasNoRecoil ? "Enabled" : "Disabled"} Attribute: no recoil.`);
            }
        },
        {
            name: "No arena boundary force",
            keys: [[["KEY_SPECIAL_ATTRIBUTE", "A"], ["KEY_SPECIAL_ATTRIBUTE_ARENA_EDGE", "O"]]],
            attribute: true,
            permissionLevel: 1,
            run: ({ socket, player }) => {
                player.body.settings.canGoOutsideRoom = !player.body.settings.canGoOutsideRoom;
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `${player.body.settings.canGoOutsideRoom ? "Enabled" : "Disabled"} Attribute: no arena boundary force.`);
            }
        },
        {
            name: "Pass through walls",
            keys: [[["KEY_SPECIAL_ATTRIBUTE", "A"], ["KEY_SPECIAL_ATTRIBUTE_WALL", "W"]]],
            attribute: true,
            permissionLevel: 1,
            run: ({ socket }) => {
                socket.player.body.ac = !socket.player.body.ac;
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `${socket.player.body.ac ? "Enabled" : "Disabled"} Attribute: pass through walls.`);
            }
        },
        {
            name: "Accepts score",
            keys: [[["KEY_SPECIAL_ATTRIBUTE", "A"], ["KEY_SPECIAL_ATTRIBUTE_SCORE", "K"]]],
            attribute: true,
            permissionLevel: 1,
            run: ({ socket }) => {
                socket.player.body.settings.acceptsScore = !socket.player.body.settings.acceptsScore;
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `Accepting score is now ${socket.player.body.settings.acceptsScore ? "enabled" : "disabled"}.`);
            }
        },
        {
            name: "Ban",
            keys: [[["KEY_SPECIAL_BAN", "O"]]],
            permissionLevel: 6,
            run: ({ socket, player }) => {
                const types = 2;
                const typeNames = [["permanent", "permanently"], ["temporary", "temporarily"]];
                function selectPlayer(player) {
                    let found = null;
                    for (const o of entityMap.values()) {
                        if (
                            o !== player.body &&
                            o.isPlayer &&
                            getDistance(o, {
                                x: player.target.x + player.body.x,
                                y: player.target.y + player.body.y
                            }) < o.size
                        ) {
                            found = o;
                        }
                    };
                    return found;
                }
                const selected = selectPlayer(player);
                if (selected && selected.socket) {
                    if (selected.socket.status.permissionLevel >= 5) {
                        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "You cannot ban this player!");
                        return;
                    }
                    const type = player.body.store.banCommandType ?? 0;
                    const name = selected.name ? selected.name.trim() : "unnamed";
                    const typeName = typeNames[type][1];
                    socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `${typeName.charAt(0).toUpperCase() + typeName.slice(1)} banned ${name}.`);
                    if (type === 1) {
                        selected.socket.ban("Banned by operator.");
                    } else {
                        selected.socket.permaban("Permanently banned by operator.");
                    }
                } else {
                    player.body.store.banCommandType = (player.body.store.banCommandType ?? -1) + 1;
                    if (player.body.store.banCommandType >= types) {
                        player.body.store.banCommandType = 0;
                    }
                    socket.talk(PACKETS.SERVER_MESSAGE, 5_000, `Switched to ${typeNames[player.body.store.banCommandType][0]} bans.`);
                }
            }
        },
        {
            name: "Zoom-out",
            keys: [[["KEY_SPECIAL_ZOOM_OUT", "-"]]],
            permissionLevel: 1,
            run: ({ player }) => {
                player.body.FOV *= 5 / 4;
            }
        },
        {
            name: "Zoom-in",
            keys: [[["KEY_SPECIAL_ZOOM_IN", "+"]]],
            permissionLevel: 1,
            run: ({ player }) => {
                player.body.FOV *= 4 / 5;
            }
        },
        {
            name: "Clear zoom",
            keys: [[["KEY_SPECIAL_ZOOM_CLEAR", "0"]]],
            permissionLevel: 1,
            run: ({ player }) => {
                player.body.FOV = 1.02;
            }
        },
        {
            name: "Smaller",
            keys: [[["KEY_SPECIAL_SMALLER", ","]]],
            permissionLevel: 1,
            run: ({ player }) => {
                const min = 2;
                if (player.body.SIZE >= (min + 0.5)) {
                    player.body.SIZE *= 4 / 5;
                    player.body.coreSize = player.body.SIZE;
                }
            }
        },
        {
            name: "Bigger",
            keys: [[["KEY_SPECIAL_BIGGER", "."]]],
            permissionLevel: 1,
            run: ({ player }) => {
                const max = 300;
                if (player.body.SIZE <= (max - 0.5)) {
                    player.body.SIZE *= 5 / 4;
                    player.body.coreSize = player.body.SIZE;
                }
            }
        },
        {
            name: "Promote user",
            keys: [[["KEY_SPECIAL_PROMOTE", ";"]]],
            permissionLevel: 2,
            run: ({ player, socket }) => {
                const role = socket.status.permissionLevel;
                if (role < 2) {
                    player.body.sendMessage("You do not have access to this command.");
                    return;
                }
                selectedEntities(player, (o) => {
                    if (!o.isPlayer || !o.socket || o.socket === socket) {
                        return;
                    }
                    const target = o.socket.status.permissionLevel;
                    if (target >= 3 || (role === 2 && target !== 0)) {
                        player.body.sendMessage("You do not have sufficient permission to promote this player!");
                        return;
                    }
                    setPermissionLevel(o.socket, target + 1);
                    o.socket.talk(PACKETS.SERVER_MESSAGE, 8_000, `You have been promoted to ${permissionLevelNames[target + 1]}!`);
                    player.body.sendMessage(`Player promoted to ${permissionLevelNames[target + 1]}!`);
                });
            }
        },
        {
            name: "Demote user",
            keys: [[["KEY_SPECIAL_DEMOTE", "'"]]],
            permissionLevel: 2,
            run: ({ player, socket }) => {
                const role = socket.status.permissionLevel;
                if (role < 2) {
                    player.body.sendMessage("You do not have access to this command.");
                    return;
                }
                selectedEntities(player, (o) => {
                    if (!o.isPlayer || !o.socket || o.socket === socket) {
                        return;
                    }
                    const target = o.socket.status.permissionLevel;
                    if (!target || (target > 3 && target >= role) || (role === 2 && target !== 1)) {
                        player.body.sendMessage("You do not have sufficient permission to demote this player!");
                        return;
                    }
                    setPermissionLevel(o.socket, target - 1);
                    o.socket.talk(PACKETS.SERVER_MESSAGE, 8_000, `You have been demoted to ${permissionLevelNames[target - 1]}!`);
                    player.body.sendMessage(`Player demoted to ${permissionLevelNames[target - 1]}!`);
                });
            }
        },
        {
            name: "Unknown",
            keys: [[["default", "Unknown"]]],
            permissionLevel: 1,
            hidden: true,
            run: ({ socket }) => {
                if (!socket.status.givenOperatorTips) {
                    socket.status.givenOperatorTips = true;
                    socket.talk(PACKETS.SERVER_MESSAGE, 10_000, `Press ${key("sandbox")}+F1 or ${key("sandbox")}+${key("help")} for help.`);
                }
            }
        }
    ];

    if (!socket?.player?.body) {
        return;
    }
    if (!codes.length) {
        codes = ["default"];
    }
    const name = codes.find((code) => code.startsWith("-")) || codes[codes.length - 1];
    let command;
    let length = 0;
    for (const cmd of commands) {
        for (const keys of cmd.keys) {
            if (keys.length > length && keys[keys.length - 1][0] === name && keys.slice(0, -1).every((key) => codes.includes(key[0]))) {
                command = cmd;
                length = keys.length;
            }
        }
    }
    if (!command) {
        return;
    }
    if (socket.status.permissionLevel >= permissionLevelValue(command.permissionLevel) || (command.tokenClass && socket.permissions?.class === command.tokenClass)) {
        try {
            command.run({
                socket,
                player: socket.player,
                gameManager: gameManager
            });
            socket.player.body.refreshBodyAttributes();
            socket.player.body.minimapColor = "lime";
        } catch (e) {
            console.error(`${command.name.toLowerCase()} key command error`, e);
        }
    }
};

// TODO: get a solution that is less shit??

function noop(_, __) { }

export let runKeyCommand = noop;

export function initKeyCommands() {
    runKeyCommand = runKeyCommandInternal;
}
