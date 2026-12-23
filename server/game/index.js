import { gameManager } from "../game.js";
import { choose, chooseBossName, chooseBotName, chooseChance, irandomRange, randomAngle } from "../lib/random.js";
import { listify, remove, time } from "../lib/util.js";
import { Config, definitionMap, getSpawnableArea, getTeamColor, getWeakestTeam, grid, setSyncedTimeout, syncedDelaysLoop, TEAM_ENEMIES, viewGrid } from "../loaders/global.js";
import { advancedcollide, firmcollide, firmcollidehard, mazewallcollide, mazewallcustomcollide, mooncollide, simplecollide } from "../miscFiles/collisionFunctions.js";
import { activation, collide, entities, life, loops, master, physics, selfie } from "./debug/logs.js";
import { Entity } from "./entities/entity.js";
import { dirtyCheck } from "./entities/subFunctions.js";
import { Vector } from "./entities/vector.js";
import { Tag } from "./gamemodes/scripts/tag.js";

function handlePortalEntityCollision(portal, otherBody) {
    if (portal.settings.destination && otherBody.isPlayer && otherBody.socket && !otherBody.immuneToPortals) {
        gameManager.socketManager.sendToServer(otherBody.socket, portal.settings.destination, portal.settings.destNodeId);
    } else if (["bullet", "drone", "trap", "satellite"].includes(otherBody.type)) {
        if (otherBody.master !== portal) {
            otherBody.kill();
        }
    } else if (!["wall", "aura"].includes(otherBody.type)) {
        advancedcollide(portal, otherBody, false, false);
    }
}

function handleWallEntityCollision(instance, other) {
    if (instance.type === "wall" && other.type === "wall") {
        return;
    }
    if (instance.type === "aura" || other.type === "aura") {
        return;
    }
    const wall = instance.type === "wall" ? instance : other;
    const entity = instance.type === "wall" ? other : instance;
    if (entity.isArenaCloser || (entity.isArenaCloser !== false && entity.master.isArenaCloser)) {
        return;
    }

    if (wall.shape !== 4) {
        mooncollide(wall, entity);
        return;
    }

    if (wall.walltype === 1) {
        mazewallcollide(wall, entity);
        return;
    }

    mazewallcustomcollide(wall, entity);
}

function handleAssemblerMerging(instance, other) {
    instance.assemblerLevel ??= 1;
    other.assemblerLevel ??= 1;

    const [older, newer] = instance.id > other.id ?
        [instance, other] :
        [other, instance];

    if (
        newer.assemblerLevel >= 10 ||
        older.assemblerLevel >= 10 ||
        older.isDead() ||
        newer.isDead() || (
            older.parent.id !== newer.parent.id &&
            older.parent.id != null &&
            newer.parent.id != null
        )
    ) {
        advancedcollide(instance, other, false, false);
        return;
    }

    function better(state) {
        if (older[state] > newer[state]) {
            return older[state];
        }

        return newer[state];
    }

    older.assemblerLevel = Math.min(newer.assemblerLevel + older.assemblerLevel, 10);
    older.SIZE = better("SIZE") * 1.15;
    older.SPEED = better("SPEED") * 0.9;
    older.HEALTH = better("HEALTH") * 1.2;
    older.DAMAGE = better("DAMAGE") * 1.1;
    older.health.amount = older.health.max;
    older.refreshBodyAttributes();

    newer.kill();

    for (let i = 0; i < 10; ++i) {
        const o = new Entity(older, older);
        o.define("assemblerEffect");
        o.team = older.team;
        o.color = older.color;
        o.SIZE = older.SIZE / 1.5;
        o.velocity = new Vector((Math.random() - 0.5) * 25, (Math.random() - 0.5) * 15);
        o.refreshBodyAttributes();
        o.life();
    }
    advancedcollide(instance, other, false, false);
}

function handleHitsOwnTypeCollision(instance, other) {
    switch (instance.settings.hitsOwnType) {
        case "assembler":
            handleAssemblerMerging(instance, other);
            break;
        case "push":
            advancedcollide(instance, other, false, false);
            break;
        case "hard":
            firmcollide(instance, other);
            break;
        case "hardWithBuffer":
            firmcollide(instance, other, 30);
            break;
        case "hardOnlyTanks":
            if (
                instance.type === "tank" &&
                other.type === "tank" &&
                !instance.isDominator &&
                !other.isDominator
            ) {
                switch (Config.train) {
                    case true:
                        firmcollidehard(instance, other, 20);
                        break;
                    default:
                        firmcollide(instance, other);
                        break;
                }

            };
            break;
        case "hardOnlyBosses":
            if (instance.type === other.type && instance.type === "miniboss") {
                firmcollide(instance, other);
            }
            break;
        case "repel":
            simplecollide(instance, other);
            break;
    }
}

// Supports arbitrarily nested weighted sets where
// `set: [number, set][] | [number, string][]`
function pickFromChanceSet(set) {
    while (Array.isArray(set)) {
        const i = chooseChance(...set.map(([e]) => e));
        set = set[i][1];
    }
    return set;
}

function spawnFoodEntity(tile, layeredSet) {
    const o = new Entity(tile);
    const type = pickFromChanceSet(layeredSet);
    o.define(type);
    o.facing = randomAngle();
    o.team = TEAM_ENEMIES;
    o.isFood = true;
    return o;
}

function setupCleanup(arr, o) {
    const loop = setInterval(() => {
        if (o.isDead()) {
            remove(arr, arr.indexOf(o));
            clearInterval(loop);
        }
    }, 1500);
}

export class GameHandler {
    constructor() {
        this.loopCounter = 0;
        this.loophealCounter = 0;
        this.broadcastTick = 0;
        this.bots = [];
        this.foods = [];
        this.nestFoods = [];
        this.enemyFoods = [];
        this.auraCollideTypes = ["miniboss", "tank", "food", "crasher"];
        this.naturallySpawnedBosses = [];
        this.bossTimer = 0;
        this.active = false;
    }
    checkUsers() {
        return gameManager.clients.length >= 1;
    }
    collide(instance, other) {
        if (instance.noclip || other.noclip) {
            return;
        }

        instance.emit("collide", { body: instance, instance, other });
        other.emit("collide", { body: other, instance: other, other: instance });

        if (instance.tickHandler) {
            instance.tickHandler(instance, instance, other);
        }
        if (other.tickHandler) {
            other.tickHandler(other, other, instance);
        }

        if (instance.settings.no_collisions ||
            instance.master.master.settings.no_collisions ||
            other.settings.no_collisions ||
            other.master.master.settings.no_collisions
        ) {
            return;
        }

        for (const obj of [instance, other]) {
            if (obj.isGhost || obj.isDead()) {
                if (obj.isInGrid) {
                    obj.destroy();
                }
                return;
            }
        }

        if (
            (instance.socket?.status?.isAFK || other.socket?.status?.isAFK) &&
            (instance.isPlayer || instance.isBot) &&
            (other.isPlayer || other.isBot)
        ) {
            return;
        }

        if (
            (instance.isArenaCloser && !instance.alpha) ||
            (other.isArenaCloser && !other.alpha)
        ) {
            return;
        }

        if (
            instance.settings.hitsOwnType === "never" &&
            other.settings.hitsOwnType === "never" &&
            instance.team === other.team &&
            instance.type === "wall" && other.type === "wall"
        ) {
            return;
        }

        switch (true) {
            case instance.isPortal || other.isPortal:
                if (instance.isPortal) {
                    handlePortalEntityCollision(instance, other);
                } else {
                    handlePortalEntityCollision(other, instance);
                }
                break;
            case instance.type === "wall" || other.type === "wall":
                handleWallEntityCollision(instance, other);
                break;
            case instance.team === other.team &&
                (instance.settings.hitsOwnType === "pushOnlyTeam" ||
                    other.settings.hitsOwnType === "pushOnlyTeam"):
                {
                    const pusher = instance.settings.hitsOwnType === "pushOnlyTeam" ? instance : other;
                    const entity = instance.settings.hitsOwnType === "pushOnlyTeam" ? other : instance;
                    if (
                        instance.settings.hitsOwnType === other.settings.hitsOwnType ||
                        entity.settings.hitsOwnType === "never"
                    ) {
                        return;
                    }
                    const a = 1 + 10 / (Math.max(
                        entity.velocity.length,
                        pusher.velocity.length
                    ) + 10);
                    advancedcollide(pusher, entity, false, false, a);
                }
                break;
            case instance.team === other.team &&
                (instance.settings.hitsOwnType === "droneCollision" &&
                    other.settings.hitsOwnType === "droneCollision"):
                {
                    const a = 1 + 10 / (Math.max(instance.velocity.length, other.velocity.length));
                    firmcollide(instance, other, a);
                }
                break;
            case (instance.type === "crasher" && other.type === "food" && instance.team === other.team) ||
                (other.type === "crasher" && instance.type === "food" && other.team === instance.team):
                firmcollide(instance, other);
                break;
            case instance.team !== other.team || (
                instance.team === other.team && (
                    instance.healer &&
                    instance.master.id !== other.id
                ) || (
                    other.healer &&
                    other.master.id !== instance.id
                )):
                if (instance.type === "aura") {
                    if (!(this.auraCollideTypes.includes(other.type))) {
                        return;
                    }
                } else if (other.type === "aura") {
                    if (!(this.auraCollideTypes.includes(instance.type))) {
                        return;
                    }
                }
                advancedcollide(instance, other, true, true);
                break;
            case instance.settings.hitsOwnType == "never" ||
                other.settings.hitsOwnType == "never":
                break;
            case instance.settings.hitsOwnType === other.settings.hitsOwnType:
                handleHitsOwnTypeCollision(instance, other);
                break;
        }
    }
    gameloopEntityTick(instance) {
        if (instance.sleeping) {
            return;
        }

        if (instance.contemplationOfMortality() === 1) {
            if (Config.outbreak && !instance.zombified && (instance.isPlayer || instance.isBot)) {
                instance.zombified = true;
                instance.settings.no_collisions = true;
                instance.alpha = 0;
                instance.takeSelfie();
                Config.outbreak_functions.zombify(instance);
            } else {
                instance.destroy();
            }
            return;
        }

        instance.collisionArray = [];

        if (instance.bond == null) {
            physics.set();
            instance.physics();
            physics.mark();
        }

        if (instance.activation.active || instance.isPlayer) {
            entities.tally();

            life.set();
            instance.life();
            life.mark();

            selfie.set();
            instance.takeSelfie();
            selfie.mark();

            if (!Config.space || instance.type !== "tank") {
                instance.friction();
            }

            instance.confinementToTheseEarthlyShackles();
        }

        instance.updateAABB(instance.activation.active);

        collide.set();
        for (const other of grid.query(instance.minX, instance.minY, instance.maxX, instance.maxY).values()) {
            if (other.sleeping) {
                other.wake();
            }
            this.collide(instance, other);
        }

        if (instance.isInGrid) {
            grid.insert(instance, instance.minX, instance.minY, instance.maxX, instance.maxY);
        }

        if (instance.type === "satellite") {
            instance.takeSelfie();
        }
        collide.mark();

        if ((instance.touchingSizeWall === false || instance.collisionArray.length === 0) && instance.originalSize) {
            instance.SIZE = instance.originalSize;
            instance.originalSize = undefined;
        }
        if ((instance.touchingFovWall === false || instance.collisionArray.length === 0) && instance.originalFov) {
            instance.FOV = instance.originalFov;
            instance.originalFov = undefined;
        }

        activation.set();
        instance.activation.update();
        activation.mark();

        instance.emit("tick", { body: instance });

        if (Config.entity_sleep &&
            (instance.type === "wall" || instance.type === "food") &&
            instance.canSleep()
        ) {
            instance.sleeping = true;
        }
    }
    gameloop() {
        loops.tally();
        master.set();
        entities.set();
        grid.clear();

        for (const instance of entities.values()) {
            if (instance.sleeping) {
                grid.insert(instance, instance.minX, instance.minY, instance.maxX, instance.maxY);
            }
        }

        for (const instance of entities.values()) {
            this.gameloopEntityTick(instance);
        }

        entities.mark();
        master.mark();

        gameManager.room.lastCycle = time();
        viewGrid.clear();
        for (const instance of entities.values()) {
            const half = 1.5 * instance.size;
            viewGrid.insert(instance, instance.x - half, instance.y - half, instance.x + half, instance.y + half);
        }

        if (++this.broadcastTick >= (Config.broadcast_divisor || 1)) {
            this.broadcastTick = 0;
            for (let i = 0; i < gameManager.clients.length; i++) {
                const client = gameManager.clients[i];
                if (client.status.readyToBroadcast) {
                    client.view.gazeUpon();
                }
            }
        }
    }
    spawnFood(foodList, foodCap, foodTypes, totalFoods) {
        if (foodList.length >= foodCap) {
            return;
        }

        const tile = choose(gameManager.room.spawnableDefault);
        const position = tile.randomInside();
        for (let i = 0; i < totalFoods; i++) {
            const o = spawnFoodEntity(position, foodTypes);
            foodList.push(o);
            setupCleanup(foodList, o);
        }
    }
    foodloop() {
        if (gameManager.arenaClosed) {
            return;
        }

        // TODO: 10% per WHAT
        // also let this be configurable
        if (Math.random() >= 0.1) {
            return;
        }

        let totalFoods = 1;
        if (Math.random() < 0.2) {
            totalFoods += Math.floor(Math.random() * Config.food_group_cap);
        }

        if (Math.random() > 1 / 3 ||
            !gameManager.room.spawnable[TEAM_ENEMIES]
        ) {
            this.spawnFood(
                this.foods,
                Config.food_cap,
                Config.classic_food ?
                    Config.classic_food_types :
                    Config.food_types,
                totalFoods
            );
            return;
        }

        if (Config.classic_food &&
            Math.random() < 1 / 3 &&
            this.enemyFoods.length < Config.enemy_cap_nest
        ) {
            const tile = choose(gameManager.room.spawnable[TEAM_ENEMIES]);
            const position = tile.randomInside();
            const o = spawnFoodEntity(position, Config.classic_enemy_types_nest);
            this.enemyFoods.push(o);
            setupCleanup(this.enemyFoods, o);
        }

        this.spawnFood(
            this.nestFoods,
            Config.food_cap_nest,
            Config.classic_food ?
                Config.classic_food_types_nest :
                Config.food_types_nest,
            totalFoods
        );
    }
    regenHealthAndShield() {
        for (const instance of entities.values()) {
            if (instance.shield.max) {
                instance.shield.regenerate();
            }
            if (instance.health.amount) {
                instance.health.regenerate(instance.shield.max && instance.shield.max === instance.shield.amount);
            }
        }
    }
    maintainloop() {
        for (const bot of this.bots) {
            if (bot.skill.level < Config.level_cap &&
                bot.skill.level >= Config.bot_start_level
            ) {
                bot.skill.score += Config.bot_xp_gain;
            }
        }

        if (this.checkUsers() &&
            Config.enable_bosses &&
            !this.naturallySpawnedBosses.length &&
            this.bossTimer++ > Config.boss_spawn_cooldown
        ) {
            this.bossTimer = -Config.boss_spawn_delay - 2;
            const selection = Config.boss_types[chooseChance(...Config.boss_types.map((selection) => selection.chance))];
            const amount = chooseChance(...selection.amount) + 1;
            if (selection.message) {
                gameManager.socketManager.broadcast(selection.message);
            }
            gameManager.socketManager.broadcast(amount > 1 ? "Visitors are coming." : "A visitor is coming.");
            setSyncedTimeout(() => {
                const names = chooseBossName(selection.nameType, amount);

                for (let i = 0; i < amount; i++) {
                    let spot;
                    let attempts = 30;
                    const name = names[i];
                    do {
                        spot = getSpawnableArea(TEAM_ENEMIES, gameManager);
                    } while (attempts-- && dirtyCheck(spot, 500));

                    const boss = new Entity(spot);
                    boss.define(selection.bosses.sort(() => 0.5 - Math.random())[i % selection.bosses.length]);
                    boss.team = TEAM_ENEMIES;
                    boss.isBoss = true;
                    if (name) {
                        boss.name = name;
                    }

                    this.naturallySpawnedBosses.push(boss);
                    boss.on("dead", () => remove(this.naturallySpawnedBosses, this.naturallySpawnedBosses.indexOf(boss)));
                }

                gameManager.socketManager.broadcast(`${listify(names)} ha${names.length == 1 ? "s" : "ve"} arrived!`);
            }, Config.boss_spawn_delay * 30);
        }
    }
    quickMaintainLoop() {
        // Auto get score
        for (let i = 0; i < this.bots.length; i++) {
            const o = this.bots[i];
            o.skill.maintain();
            o.skillUp(["atk", "hlt", "spd", "str", "pen", "dam", "rld", "mob", "rgn", "shi"][chooseChance(...Config.bot_skill_upgrade_chances)]);
            o.refreshSkills();
            if (o.leftoverUpgrades && o.upgrade(irandomRange(0, o.upgrades.length))) {
                o.leftoverUpgrades--;
            }
        }
        // Add new bots if arena is open
        if (!gameManager.arenaClosed && !gameManager.cannotRespawn && this.bots.length < Config.bot_cap) {
            const team = Config.mode === "tdm" || Config.mode === "tag" ? getWeakestTeam(gameManager) : undefined;
            let limit = 20; // give up after 20 attempts and just pick whatever is currently chosen
            let loc;
            do {
                loc = getSpawnableArea(team, gameManager);
            } while (limit-- && dirtyCheck(loc, 50, gameManager));

            this.spawnBots(loc, team);
        }
    }
    spawnBots(loc, team) {
        const botName = Config.bot_name_prefix + chooseBotName();
        const o = new Entity(loc);
        o.define(Config.spawn_class);
        o.define({ CONTROLLERS: ["nearestDifferentMaster"] }, false, false, false);
        o.refreshBodyAttributes();
        o.isBot = true;
        o.name = botName;
        o.invuln = true;
        o.leftoverUpgrades = chooseChance(...Config.bot_class_upgrade_chances);
        const color = team ? getTeamColor(team) : Config.random_body_colors ? choose(["teal", "lime", "orange", "yellow", "lavender", "aqua", "pink", "veryLightGrey", "lightGrey", "pureWhite", "black", "blue", "green", "red", "gold", "purple", "magenta", "grey", "darkGrey"]) : "red";
        o.color.base = color;
        o.leaderboardColor = color;
        o.minimapColor = color;
        o.skill.reset();
        const leveling = setInterval(() => {
            if (o.skill.level < Config.bot_start_level) {
                o.skill.score += o.skill.levelScore;
                o.skill.maintain();
            } else {
                clearInterval(leveling);
            }
        }, 100);
        o.refreshBodyAttributes();
        if (team) {
            o.team = team;
        }
        this.bots.push(o);
        if (Config.tag) {
            Config.tag_data.addBot(o);
            Tag.nextTagBotTeam = null;
        }
        setTimeout(() => {
            // allow them to move
            let CC = definitionMap.get(o.defs[0]);
            if (!CC) {
                CC = {};
            }
            const bot = definitionMap.get("bot");
            o.controllers = [];
            o.define({
                CONTROLLERS: CC.CONTROLLERS ? [...bot.CONTROLLERS, ...CC.CONTROLLERS] : bot.CONTROLLERS,
                FACING_TYPE: CC.FACING_TYPE ? CC.FACING_TYPE : bot.FACING_TYPE,
                AI: { ...(CC.AI ?? {}), ...bot.AI }
            }, false, true, false);
            if (CC && CC.HEALING_TANK) {
                o.controllers = [];
                o.define({
                    CONTROLLERS: ["healTeamMasters", "minion", ["wanderAroundMap", { replicatePlayerMovement: true, lookAtGoal: true }]],
                    FACING_TYPE: CC.FACING_TYPE ? CC.FACING_TYPE : bot.FACING_TYPE,
                    AI: { ...(CC.AI ?? {}), ...bot.AI }
                }, false, true, false);
            }
            o.name = botName;
            o.refreshBodyAttributes();
            o.invuln = false;
            o.on("define", () => {
                const CC = definitionMap.get(o.defs[0]);
                if (CC && CC.HEALING_TANK) {
                    o.controllers = [];
                    o.define({
                        CONTROLLERS: ["healTeamMasters", "minion", ["wanderAroundMap", { replicatePlayerMovement: true, lookAtGoal: true }]],
                        FACING_TYPE: CC.FACING_TYPE ? CC.FACING_TYPE : bot.FACING_TYPE,
                        AI: { ...(CC.AI ?? {}), ...bot.AI }
                    }, false, true, false);
                }
                o.define({ FACING_TYPE: CC.FACING_TYPE ? CC.FACING_TYPE : bot.FACING_TYPE, AI: { ...(CC.AI ?? {}), ...bot.AI } }, false, true, false); // Just reoverride the facing type.
            });
        }, 3000 + Math.floor(Math.random() * 7000));
        o.on("dead", () => {
            setTimeout(() => {
                if (Tag.nextTagBotTeam) {
                    const loc = getSpawnableArea(Tag.nextTagBotTeam, gameManager);
                    this.spawnBots(loc, Tag.nextTagBotTeam);
                }
            }, 10);
            remove(this.bots, this.bots.indexOf(o));
        });
    }
    run() {
        this.active = true;

        const gameLoop = setInterval(() => {
            if (!this.active) {
                clearInterval(gameLoop);
                return;
            }
            try {
                // Empty room skips physics, but tick callbacks still fire so
                // deferred commands do not hang after the last client leaves.
                // Arena close keeps simulating so closers can finish the map.
                if (this.checkUsers() || gameManager.arenaClosed) {
                    this.gameloop();
                    if (Config.enable_food) {
                        this.foodloop();
                    }
                    gameManager.roomLoop();
                    gameManager.gamemodeManager.request("quickloop");
                }
                syncedDelaysLoop();
            } catch (e) {
                gameManager.gameSpeedCheckHandler.onError(e);
                this.stop();
            };
        }, gameManager.room.cycleSpeed);

        const maintainloop = setInterval(() => {
            if (!this.active) {
                clearInterval(maintainloop);
                return;
            }
            gameManager.gameSpeedCheckHandler.update();
            gameManager.gamemodeManager.request("loop");
            this.maintainloop();
        }, 1000);

        const otherloop = setInterval(() => {
            if (!this.active) {
                clearInterval(otherloop);
                return;
            }
            this.quickMaintainLoop();
            gameManager.socketManager.chatLoop();
        }, 200);

        const healingLoop = setInterval(() => {
            if (!this.active) {
                clearInterval(healingLoop);
                return;
            }
            this.regenHealthAndShield();
        }, Config.regenerate_tick);
    }
    stop() {
        this.active = false;
    }
}
