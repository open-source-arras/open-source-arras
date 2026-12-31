import EventEmitter from "events";
import { combineStats } from "#definitions/facilitators.js";
import { Gun } from "#entities/gun.js";
import { bringToLife, chats, defineSplit, ensureIsClass, entitiesToAvoid, Events, handleBatchUpgradeSplit, runFace, runMove, targetableEntities, entityMap } from "#globals";
import { Vector } from "#entities/vector.js";
import { Activation, getRealSizeLazy } from "#entities/subFunctions.js";
import { Color } from "#misc/color.js";
import { HealthType } from "#entities/healthType.js";
import { Skill } from "#entities/skills.js";
import { AntiNaN } from "#entities/antiNaN.js";
import { randomRange } from "#lib/random.js";
import { ioTypes } from "#misc/controllers.js";
import { TurretEntity } from "#entities/turretEntity.js";
import { gameManager } from "#server/game.js";
import { addArticle, clamp, error, getDistance, getJackpot, lerp, remove } from "#utils";
import { PACKETS } from "#lib/fasttalk.js";
import { Config } from "#config";

const forceTwiggle = ["autospin", "turnWithSpeed", "spin", "fastspin", "veryfastspin", "withMotion", "smoothWithMotion", "looseWithMotion"];

export class Entity extends EventEmitter {
    static entitiesIdLog = 0;
    static chatId = 0;
    constructor(position, master) {
        super();
        if (!master) {
            master = this;
        }
        this.isGhost = false;
        this.killCount = { solo: 0, assists: 0, bosses: 0, polygons: 0, killers: [] };
        this.creationTime = new Date().getTime();
        // Inheritance
        this.master = master;
        this.source = this;
        this.parent = this;
        this.bulletparent = this;
        this.onRender = false;
        this.control = {
            target: new Vector(0, 0),
            goal: new Vector(0, 0),
            main: false,
            alt: false,
            fire: false,
            power: 0
        };
        this.isInGrid = false;
        this.removeFromGrid = () => {
            this.isInGrid = false;
        };
        this.addToGrid = () => {
            if (!this.collidingBond && this.bond != null) {
                return;
            }
            this.isInGrid = true;
        };
        this.activation = new Activation(this);
        this.autoOverride = false;
        this.controllers = [];
        this.definitionEvents = [];
        this.blend = {
            color: "#FFFFFF",
            amount: 0
        };
        // Objects
        this.skill = new Skill();
        this.health = new HealthType(1, false);
        this.shield = new HealthType(0, true);
        this.guns = new Map();
        this.gunsArrayed = [];
        this.turrets = new Map();
        this.props = new Map();
        this.upgrades = [];
        this.upgradePending = null;
        this.skippedUpgrades = [];
        this.settings = {};
        this.globalStore = {};
        this.eastereggs = { braindamage: false };
        this.aiSettings = {};
        this.children = [];
        this.bulletchildren = [];
        this.color = new Color("grey");
        this.glow = { radius: null, color: new Color("mirror").compiled, alpha: 1, recursion: 1 };
        this.firingArc = [0, 360];
        this.necro = () => { };
        this.lastMovementTime = Date.now();
        this.lastFiredTime = Date.now();
        // Define it
        this.SIZE = 1;
        this.sizeMultiplier = 1;
        this.define("genericEntity");
        this.nameColor = "#FFFFFF";
        // Initalize physics and collision
        this.alwaysShowOnMinimap = false;
        this.allowedOnMinimap = true;
        this.maxSpeed = 0;
        this.facing = 0;
        this.vfacing = 0;
        this.range = 0;
        this.damageReceived = 0;
        this.stepRemaining = 1;
        this.reverseTank = 1;
        this.x = position.x;
        this.y = position.y;
        this.cameraOverrideX = null;
        this.cameraOverrideY = null;
        this.velocity = new Vector(0, 0);
        this.accel = new Vector(0, 0);
        this.damp = 0.05;
        this.collisionArray = [];
        this.invuln = false;
        this.alpha = 1;
        this.invisible = [0, 0];
        this.alphaRange = [0, 1];
        this.antiNaN = new AntiNaN(this);
        // Get a new unique id
        this.id = Entity.entitiesIdLog++;
        this.team = this.id;
        this.team = master.team;
        // This is for collisions
        this.minX = 0;
        this.minY = 0;
        this.maxX = 0;
        this.maxY = 0;
        this.collidingBond = false;
        // Optimized AABB calculation and update
        this.updateAABB = (active) => {
            this.antiNaN.update();
            if (!active || (!this.collidingBond && this.bond != null)) {
                this.isInGrid = false;
            } else {
                this.isInGrid = true;
                this.minX = this.x - this.size;
                this.minY = this.y - this.size;
                this.maxX = this.x + this.size;
                this.maxY = this.y + this.size;
            }
        };
        entityMap.set(this.id, this);
        for (const v of gameManager.views) {
            v.add(this);
        }
        Events.emit("spawn", this);
    }

    life() {
        bringToLife(this);
    }

    reset(keepPlayerController = true) {
        this.controllers = keepPlayerController
            ? [this.controllers.filter((con) => con instanceof ioTypes.listenToPlayer)[0]]
            : [];
    }

    addController(newIO) {
        if (!Array.isArray(newIO)) {
            newIO = [newIO];
        }
        for (let oldId = 0; oldId < this.controllers.length; oldId++) {
            for (let newId = 0; newId < newIO.length; newId++) {
                const oldIO = this.controllers[oldId];
                const io = newIO[newId];
                if (io.constructor === oldIO.constructor) {
                    this.controllers[oldId] = io;
                    newIO.splice(newId, 1);
                }
            }
        }
        this.controllers = this.controllers.concat(newIO);
    }

    become(player, dom = false) {
        this.addController(new ioTypes.listenToPlayer(this, { player, static: dom })); // Make it listen.
        this.sendMessage = (content, displayTime = Config.popup_message_duration) =>
            player.socket.talk(PACKETS.SERVER_MESSAGE, displayTime, content); // make sure that it sends messages.
        this.kick = (reason) => player.socket.kick(reason);
    }

    giveUp(player) {
        if (!player.body.isMothership) {
            player.body.controllers = [
                new ioTypes.nearestDifferentMaster(player.body),
                new ioTypes.spin(player.body, { onlyWhenIdle: true })
            ];
        } else {
            player.body.controllers = [
                new ioTypes.nearestDifferentMaster(player.body, {}, gameManager),
                new ioTypes.mapTargetToGoal(player.body)
            ];
        }
        player.body.name = player.body.label;
        player.body.underControl = false;
        const fakeBody = new Entity({ x: player.body.x, y: player.body.y });
        fakeBody.passive = true;
        fakeBody.underControl = true;
        player.body = fakeBody;
        player.body.kill();
    }

    define(defs, emitEvent = true, overwriteindex = true, overrideDefs = true) {
        if (!Array.isArray(defs)) {
            defs = [defs];
        }

        // Define all primary stats
        const set = ensureIsClass(defs[0]);
        this.props.clear();
        if (this.cameraInfo) {
            this.cameraInfo.guns = null;
        }
        this.store = {};
        for (const gun of this.guns.values()) {
            gun.store = {};
        }
        if (set.PARENT != null) {
            if (Array.isArray(set.PARENT)) {
                for (let i = 0; i < set.PARENT.length; i++) {
                    this.define(set.PARENT[i], false);
                }
            } else {
                this.define(set.PARENT, false);
            }
        }
        if (set.LAYER != null) {
            this.layerID = set.LAYER;
        }
        if (set.index != null && overwriteindex) {
            this.index = set.index.toString();
        }
        if (set.NAME != null) {
            this.name = set.NAME;
        }
        if (set.LABEL != null) {
            this.label = set.LABEL;
        }
        if (set.ANGLE != null) {
            this.angle = set.ANGLE;
        }
        if (set.DISPLAY_NAME != null) {
            this.displayName = set.DISPLAY_NAME;
        }
        if (set.TYPE != null) {
            this.type = set.TYPE;
        }
        if (set.WALL_TYPE != null) {
            this.walltype = set.WALL_TYPE;
        }
        if (set.SHAPE != null) {
            this.shape = typeof set.SHAPE === "number" ? set.SHAPE : (set.SHAPE_NUM ?? 0);
            this.shapeData = set.SHAPE;
        }
        if (set.COLOR != null) {
            this.color.interpret(set.COLOR);
        }
        if (set.UPGRADE_COLOR) {
            this.upgradeColor = new Color(set.UPGRADE_COLOR).compiled;
        }
        if (set.GLOW != null) {
            this.glow = {
                radius: set.GLOW.RADIUS ?? 0,
                color: new Color(set.GLOW.COLOR).compiled,
                alpha: set.GLOW.ALPHA ?? 1,
                recursion: set.GLOW.RECURSION ?? 1
            };
        }
        if (set.CONTROLLERS != null) {
            let addedSuccess = false;
            try {
                const toAdd = [];
                for (let i = 0; i < set.CONTROLLERS.length; i++) {
                    let io = set.CONTROLLERS[i];
                    if ("string" == typeof io) {
                        io = [io];
                    }
                    toAdd.push(new ioTypes[io[0]](this, io[1], gameManager));
                    addedSuccess = true;
                }
                this.addController(toAdd);
            } catch (err) {
                const errorMessage = addedSuccess ? `Controller ${set.CONTROLLERS} ran into an error!` : `Controller "${set.CONTROLLERS}" was attempted to be gotten but does not exist!`;
                throw new Error(errorMessage, { cause: err });
            }
        }
        if (set.IGNORED_BY_AI != null) {
            this.ignoredByAi = set.IGNORED_BY_AI;
        }
        if (set.MOTION_TYPE != null) {
            this.motionType = set.MOTION_TYPE;
            if (Array.isArray(this.motionType)) {
                this.motionTypeArgs = this.motionType[1];
                this.motionType = this.motionType[0];
            } else {
                this.motionTypeArgs = {};
            }
        }
        if (set.FACING_TYPE != null) {
            this.facingType = set.FACING_TYPE;
            if (Array.isArray(this.facingType)) {
                this.facingTypeArgs = this.facingType[1];
                this.facingType = this.facingType[0];
            } else {
                this.facingTypeArgs = {};
            }
        }
        if (set.NO_COLLISIONS) {
            this.settings.no_collisions = set.NO_COLLISIONS;
        }
        if (set.DRAW_HEALTH != null) {
            this.settings.drawHealth = set.DRAW_HEALTH;
        }
        if (set.DRAW_SELF != null) {
            this.settings.drawShape = set.DRAW_SELF;
        }
        if (set.DAMAGE_EFFECTS != null) {
            this.settings.damageEffects = set.DAMAGE_EFFECTS;
        }
        if (set.RATIO_EFFECTS != null) {
            this.settings.ratioEffects = set.RATIO_EFFECTS;
        }
        if (set.MOTION_EFFECTS != null) {
            this.settings.motionEffects = set.MOTION_EFFECTS;
        }
        if (set.ACCEPTS_SCORE != null) {
            this.settings.acceptsScore = set.ACCEPTS_SCORE;
        }
        if (set.GIVE_KILL_MESSAGE != null) {
            this.settings.givesKillMessage = set.GIVE_KILL_MESSAGE;
        }
        if (set.CAN_GO_OUTSIDE_ROOM != null) {
            this.settings.canGoOutsideRoom = set.CAN_GO_OUTSIDE_ROOM;
        }
        if (set.HITS_OWN_TYPE != null) {
            this.settings.hitsOwnType = set.HITS_OWN_TYPE;
        }
        if (set.DIE_AT_LOW_SPEED != null) {
            this.settings.diesAtLowSpeed = set.DIE_AT_LOW_SPEED;
        }
        if (set.DIE_AT_RANGE != null) {
            this.settings.diesAtRange = set.DIE_AT_RANGE;
        }
        if (set.INDEPENDENT != null) {
            this.settings.independent = set.INDEPENDENT;
        }
        if (set.PERSISTS_AFTER_DEATH != null) {
            this.settings.persistsAfterDeath = set.PERSISTS_AFTER_DEATH;
        }
        if (set.CLEAR_ON_MASTER_UPGRADE != null) {
            this.settings.clearOnMasterUpgrade = set.CLEAR_ON_MASTER_UPGRADE;
        }
        if (set.HEALTH_WITH_LEVEL != null) {
            this.settings.healthWithLevel = set.HEALTH_WITH_LEVEL;
        }
        if (set.OBSTACLE != null) {
            this.settings.obstacle = set.OBSTACLE;
        }
        if (set.FULL_INVISIBLE != null) {
            this.settings.fullyInvisible = set.FULL_INVISIBLE;
        }
        if (set.MIDDLE_FIRE != null) {
            this.settings.middleFire = set.MIDDLE_FIRE;
        }
        if (set.CAN_SELECT_SELF != null) {
            this.settings.canSelectSelf = set.CAN_SELECT_SELF;
        }
        if (set.CAN_SEE_INVISIBLE_ENTITIES != null) {
            this.settings.canSeeInvisible = set.CAN_SEE_INVISIBLE_ENTITIES;
        }
        if (set.HAS_NO_RECOIL != null) {
            this.settings.hasNoRecoil = set.HAS_NO_RECOIL;
        }
        if (set.CRAVES_ATTENTION != null) {
            this.settings.attentionCraver = set.CRAVES_ATTENTION;
        }
        if (set.KILL_MESSAGE != null) {
            this.settings.killMessage = set.KILL_MESSAGE === "" ? "Killed" : set.KILL_MESSAGE;
        }
        if (set.AUTOSPIN_MULTIPLIER != null) {
            this.autospinBoost = set.AUTOSPIN_MULTIPLIER;
        }
        if (set.BROADCAST_MESSAGE != null) {
            this.settings.broadcastMessage = set.BROADCAST_MESSAGE === "" ? undefined : set.BROADCAST_MESSAGE;
        }
        if (set.DEFEAT_MESSAGE) {
            this.settings.defeatMessage = true;
        }
        if (set.HEALER) {
            this.healer = true;
        }
        if (set.DAMAGE_CLASS != null) {
            this.settings.damageClass = set.DAMAGE_CLASS;
        }
        if (set.BUFF_VS_FOOD != null) {
            this.settings.buffVsFood = set.BUFF_VS_FOOD;
        }
        if (set.CAN_BE_ON_LEADERBOARD != null) {
            this.settings.leaderboardable = set.CAN_BE_ON_LEADERBOARD;
        }
        if (set.RENDER_ON_LEADERBOARD != null) {
            this.settings.renderOnLeaderboard = set.RENDER_ON_LEADERBOARD;
        }
        if (set.INTANGIBLE != null) {
            this.intangibility = set.INTANGIBLE;
        }
        if (set.IS_SMASHER != null) {
            this.settings.reloadToAcceleration = set.IS_SMASHER;
        }
        if (set.STAT_NAMES != null) {
            this.settings.skillNames = {
                body_damage: set.STAT_NAMES?.BODY_DAMAGE ?? "Body Damage",
                max_health: set.STAT_NAMES?.MAX_HEALTH ?? "Max Health",
                bullet_speed: set.STAT_NAMES?.BULLET_SPEED ?? "Bullet Speed",
                bullet_health: set.STAT_NAMES?.BULLET_HEALTH ?? "Bullet Health",
                bullet_pen: set.STAT_NAMES?.BULLET_PEN ?? "Bullet Penetration",
                bullet_damage: set.STAT_NAMES?.BULLET_DAMAGE ?? "Bullet Damage",
                reload: set.STAT_NAMES?.RELOAD ?? "Reload",
                move_speed: set.STAT_NAMES?.MOVE_SPEED ?? "Movement Speed",
                shield_regen: set.STAT_NAMES?.SHIELD_REGEN ?? "Shield Regeneration",
                shield_cap: set.STAT_NAMES?.SHIELD_CAP ?? "Shield Capacity"
            };
        }
        if (set.AI != null) {
            this.aiSettings = set.AI;
        }
        if (set.INVISIBLE != null) {
            this.invisible = set.INVISIBLE;
        }
        if (set.ALPHA != null) {
            this.alpha = ("number" === typeof set.ALPHA) ? set.ALPHA : set.ALPHA[1];
            this.alphaRange = [set.ALPHA[0] || 0, set.ALPHA[1] || 1];
        }
        if (set.DANGER != null) {
            this.dangerValue = set.DANGER;
        }
        if (set.SHOOT_ON_DEATH != null) {
            this.shootOnDeath = set.SHOOT_ON_DEATH;
        }
        if (set.BORDERLESS != null) {
            this.borderless = set.BORDERLESS;
        }
        if (set.DRAW_FILL != null) {
            this.drawFill = set.DRAW_FILL;
        }
        if (set.IS_IMMUNE_TO_TILES != null) {
            this.immuneToTiles = set.IS_IMMUNE_TO_TILES;
        }
        if (set.IS_IMMUNE_TO_PORTALS != null) {
            this.immuneToPortals = set.IS_IMMUNE_TO_PORTALS;
        }
        if (set.TEAM != null) {
            this.team = set.TEAM;
            if (gameManager.socketManager.players.length) {
                const _entity = this;
                for (let i = 0; i < gameManager.socketManager.players.length; i++) {
                    if (gameManager.socketManager.players[i].body.id == _entity.id) {
                        gameManager.socketManager.players[i].team = -_entity.team;
                    }
                }
            }
        }
        if (set.VARIES_IN_SIZE != null) {
            this.settings.variesInSize = set.VARIES_IN_SIZE;
            this.squiggle = this.settings.variesInSize ? randomRange(0.8, 1.2) : 1;
        }
        if (set.RESET_UPGRADES) {
            for (const instance of entityMap.values()) {
                if (instance.settings.clearOnMasterUpgrade && instance.master.id === this.id) {
                    instance.kill();
                }
            }
            this.skill.setCaps(this.skill.caps.map((x) => x));
            this.upgrades = [];
            this.isArenaCloser = false;
            this.ac = false;
            this.alpha = 1;
            this.reset();
        }
        if (set.RESET_UPGRADE_MENU) {
            this.upgrades = [];
        }
        if (set.RESET_STATS) {
            this.skill.setCaps(Array(10).fill(0));
        }
        if (set.ARENA_CLOSER != null) {
            this.isArenaCloser = set.ARENA_CLOSER;
            this.ac = set.ARENA_CLOSER;
        }
        if (set.BRANCH_LABEL != null) {
            this.branchLabel = set.BRANCH_LABEL;
        }
        if (set.BATCH_UPGRADES != null) {
            this.batchUpgrades = set.BATCH_UPGRADES;
        }
        for (const prop in set) {
            if (!prop.startsWith("UPGRADES_TIER_")) {
                continue;
            }
            for (let j = 0; j < set[prop].length; j++) {
                let upgrades = set[prop][j];
                let index = "";
                if (!Array.isArray(upgrades)) {
                    upgrades = [upgrades];
                }
                const redefineAll = upgrades.includes(true);
                const trueUpgrades = upgrades.slice(0, upgrades.length - redefineAll); // Ignore last element if it's true
                for (const k of trueUpgrades) {
                    const e = ensureIsClass(k);
                    index += `${e.index}-`;
                }
                const i = parseInt(prop.split("_")[2]);
                this.upgrades.push({
                    class: trueUpgrades,
                    level: Config.tier_multiplier * i,
                    index: index.substring(0, index.length - 1),
                    tier: i,
                    branch: 0,
                    branchLabel: this.branchLabel,
                    redefineAll
                });
            }
        }
        if (set.SIZE != null) {
            this.SIZE = set.SIZE * this.squiggle;
            if (this.coreSize == null) {
                this.coreSize = this.SIZE;
            }
        }
        if (set.NO_SIZE_ANIMATION != null) {
            this.settings.noSizeAnimation = set.NO_SIZE_ANIMATION;
        }
        if (set.LEVEL != null) {
            this.skill.reset();
            while (this.skill.level < set.LEVEL) {
                this.skill.score += this.skill.levelScore;
                this.skill.maintain();
            }
            this.refreshBodyAttributes();
        }
        if (set.LEVEL_CAP != null) {
            this.levelCap = set.LEVEL_CAP;
        }
        const SKILL_ORDER = [
            "RELOAD",
            "PENETRATION",
            "BULLET_HEALTH",
            "BULLET_DAMAGE",
            "BULLET_SPEED",
            "SHIELD_CAPACITY",
            "BODY_DAMAGE",
            "MAX_HEALTH",
            "SHIELD_REGENERATION",
            "MOVEMENT_SPEED"
        ];
        if (set.SKILL_CAP != null) {
            const skillCapsToSet = Array.isArray(set.SKILL_CAP) ? set.SKILL_CAP : SKILL_ORDER.map((name) =>
                set.SKILL_CAP[name] !== undefined ? set.SKILL_CAP[name] : 9 // Default max skill points to 9, cant decide if it should be 9 or 0
            );

            if (skillCapsToSet.length !== 10) {
                throw new Error("Inappropriate skill cap amount.");
            }
            this.skill.setCaps(skillCapsToSet);
        }

        if (set.SKILL != null) {
            const skillsToSet = Array.isArray(set.SKILL) ? set.SKILL : SKILL_ORDER.map((name) =>
                set.SKILL[name] !== undefined ? set.SKILL[name] : 0 // Default current skill points to 0, cant decide if it should be 9 or 0
            );

            if (skillsToSet.length !== 10) {
                throw new Error("Inappropriate skill raws.");
            }
            this.skill.set(skillsToSet);
        }
        if (set.VALUE != null) {
            this.skill.score = Math.max(this.skill.score, set.VALUE * this.squiggle);
        }
        if (set.ALT_ABILITIES != null) {
            this.abilities = set.ALT_ABILITIES;
        }
        if (set.GUNS != null) {
            this.guns.clear();
            this.gunsArrayed = [];
            const newGuns = [];
            for (let i = 0; i < set.GUNS.length; i++) {
                newGuns.push(new Gun(this, set.GUNS[i]));
            }
            for (const guns of newGuns) {
                this.guns.set(guns.id, guns);
            }
            this.gunsArrayed = newGuns;
        }
        if (set.CONNECT_CHILDREN_ON_CAMERA) {
            this.settings.connectChildrenOnCamera = set.CONNECT_CHILDREN_ON_CAMERA;
        }
        if (set.GUN_STAT_SCALE) {
            this.gunStatScale = set.GUN_STAT_SCALE;
        }
        if (set.MAX_CHILDREN != null) {
            this.maxChildren = set.MAX_CHILDREN;
        }
        if (set.MAX_BULLETS != null) {
            this.maxBullets = set.MAX_BULLETS;
        }
        if ("function" === typeof set.defineLevelSkillPoints) {
            this.skill.LSPF = set.defineLevelSkillPoints;
        }
        if (set.RECALC_SKILL != null) {
            const score = this.skill.score;
            this.skill.reset();
            this.skill.score = score;
            let hasMaintained = true;
            while (hasMaintained) {
                hasMaintained = this.skill.maintain();
            }
        }
        if (set.EXTRA_SKILL != null) {
            this.skill.points += set.EXTRA_SKILL;
        }
        if (set.BODY != null) {
            if (set.BODY.ACCELERATION != null) {
                this.ACCELERATION = set.BODY.ACCELERATION;
            }
            if (set.BODY.SPEED != null) {
                this.SPEED = set.BODY.SPEED;
            }
            if (set.BODY.HEALTH != null) {
                this.HEALTH = set.BODY.HEALTH;
            }
            if (set.BODY.RESIST != null) {
                this.RESIST = set.BODY.RESIST;
            }
            if (set.BODY.SHIELD != null) {
                this.SHIELD = set.BODY.SHIELD;
            }
            if (set.BODY.REGEN != null) {
                this.REGEN = set.BODY.REGEN;
            }
            if (set.BODY.DAMAGE != null) {
                this.DAMAGE = set.BODY.DAMAGE;
            }
            if (set.BODY.PENETRATION != null) {
                this.PENETRATION = set.BODY.PENETRATION;
            }
            if (set.BODY.RANGE != null) {
                this.RANGE = set.BODY.RANGE;
            }
            if (set.BODY.FOV != null) {
                this.FOV = set.BODY.FOV;
            }
            if (set.BODY.SHOCK_ABSORB != null) {
                this.SHOCK_ABSORB = set.BODY.SHOCK_ABSORB;
            }
            if (set.BODY.RECOIL_MULTIPLIER != null) {
                this.RECOIL_MULTIPLIER = set.BODY.RECOIL_MULTIPLIER;
            }
            if (set.BODY.DENSITY != null) {
                this.DENSITY = set.BODY.DENSITY;
            }
            if (set.BODY.STEALTH != null) {
                this.STEALTH = set.BODY.STEALTH;
            }
            if (set.BODY.PUSHABILITY != null) {
                this.PUSHABILITY = set.BODY.PUSHABILITY;
            }
            if (set.BODY.KNOCKBACK != null) {
                this.KNOCKBACK = set.BODY.KNOCKBACK;
            }
            if (set.BODY.HETERO != null) {
                this.heteroMultiplier = set.BODY.HETERO;
            }
            this.refreshBodyAttributes();
        }
        if (set.SPAWN_ON_DEATH) {
            this.spawnOnDeath = set.SPAWN_ON_DEATH;
        }
        if (set.RESET_EVENTS) {
            for (const { event, handler, once } of this.definitionEvents) {
                this.removeListener(event, handler, once);
            }
            this.definitionEvents = [];
        }
        if (set.REROOT_UPGRADE_TREE) {
            this.rerootUpgradeTree = set.REROOT_UPGRADE_TREE;
        }
        if (Array.isArray(this.rerootUpgradeTree)) {
            let finalRoot = "";
            for (const root of this.rerootUpgradeTree) {
                finalRoot += `${root}\\/`;
            }
            this.rerootUpgradeTree = finalRoot.substring(0, finalRoot.length - 2);
        }
        if (set.ON_MINIMAP != null) {
            this.allowedOnMinimap = set.ON_MINIMAP;
        }
        if (set.TURRETS != null) {
            for (const turret of this.turrets.values()) {
                turret.destroy();
            }
            this.turrets.clear();
            for (let i = 0; i < set.TURRETS.length; i++) {
                let turretDanger = false;
                const def = set.TURRETS[i];
                const o = new TurretEntity(def.POSITION, this, this.master);
                const type = Array.isArray(def.TYPE) ? def.TYPE : [def.TYPE];
                for (let j = 0; j < type.length; j++) {
                    o.define(type[j]);
                    if (type.TURRET_DANGER) {
                        turretDanger = true;
                    }
                }
                if (!turretDanger) {
                    o.define({ DANGER: 0 });
                }
                o.collidingBond = def.VULNERABLE;
                o.fixFacing();
            }
        }
        if (set.ON != null) {
            for (const { event, handler, once = false } of set.ON) {
                if ("undefined" == typeof handler) {
                    return;
                }
                this.definitionEvents.push({ event, handler, once });
                this.on(event, handler, once);
            }
        }
        if (set.SHAKE != null && this.socket) {
            const info = [];
            set.SHAKE.forEach((set) => {
                if (set.CAMERA_SHAKE) {
                    info.push({
                        type: "camera",
                        duration: set.CAMERA_SHAKE.DURATION,
                        amount: set.CAMERA_SHAKE.AMOUNT,
                        keepShake: set.CAMERA_SHAKE.KEEP_SHAKE ?? false,
                        push: set.PUSH ?? false,
                        applyOn: { // You can basicly add other stuff to trigger the shake.
                            upgrade: set.APPLY_ON_UPGRADE ?? false,
                            shoot: set.APPLY_ON_SHOOT ?? false
                        }
                    });
                }
                if (set.GUI_SHAKE) {
                    info.push({
                        type: "gui",
                        duration: set.GUI_SHAKE.DURATION,
                        amount: set.GUI_SHAKE.AMOUNT,
                        keepShake: set.GUI_SHAKE.KEEP_SHAKE ?? false,
                        push: set.PUSH ?? false,
                        applyOn: { // You can basicly add other stuff to trigger the shake.
                            upgrade: set.APPLY_ON_UPGRADE ?? false,
                            shoot: set.APPLY_ON_SHOOT ?? false
                        }
                    });
                }
                info.forEach((info) => {
                    if (info.applyOn.upgrade) {
                        this.socket.talk(PACKETS.SCREEN_SHAKE, JSON.stringify(info));
                    }
                });
            });
            this.settings.shakeProperties = info;
        }
        if (set.NECRO != null) {
            this.settings.necroTypes = Array.isArray(set.NECRO) ? set.NECRO : set.NECRO ? [this.shape] : [];

            // Necro function for tanks
            this.settings.necroDefineGuns = {};
            for (const shape of this.settings.necroTypes) {
                // Pick the first gun with the right necroType to use for stats and use its defineBullet function
                this.settings.necroDefineGuns[shape] = this.gunsArrayed.filter((gun) => gun.bulletType?.NECRO && (gun.bulletType?.NECRO === shape || (gun.bulletType?.NECRO === true && gun.bulletType?.SHAPE === this.shape) || gun.bulletType?.NECRO.includes(shape)))[0];
            }

            this.necro = (host) => {
                const gun = this.settings.necroDefineGuns[host.shape];
                if (!gun || !gun.checkShootPermission()) {
                    return false;
                }

                const savedFacing = host.facing;
                const savedSize = host.SIZE;

                host.controllers = [];
                host.define("genericEntity");
                gun.bulletInit(host);
                host.team = this.master.master.team;
                host.master = this.master;
                host.color.base = this.color.base;
                host.facing = savedFacing;
                host.SIZE = savedSize;
                host.health.amount = host.health.max;
                return true;
            };
        }
        this.syncWithTank = set.SYNC_WITH_TANK ?? false;
        if (set.mockup != null) {
            this.mockup = set.mockup;
        }
        if (overrideDefs) {
            this.defs = [];
            for (const def of defs) {
                this.defs.push(def);
            }
        }
        if (emitEvent) {
            this.emit("define", { body: this, set });
            // We dont want a broken camera
            this.cameraOverrideX = null;
            this.cameraOverrideY = null;
            for (let def of this.defs) {
                def = ensureIsClass(def);
                if (def.TOOLTIP != null && def.TOOLTIP.length > 0) {
                    this.sendMessage(def.TOOLTIP);
                }
            }
        }

        for (let branch = 1; branch < defs.length; branch++) {
            defineSplit(defs, branch, set, this);
        } // Define additional stats for other split upgrades
        // Batch upgrades
        if (this.batchUpgrades && emitEvent) {
            handleBatchUpgradeSplit(this);
        } // Batch upgrades

        // Make the entity targetble if they arent a bullet, etc.
        const checkIfTargetAble = ["bullet", "drone", "swarm", "trap", "wall", "unknown"];
        if (!checkIfTargetAble.includes(this.type)) {
            targetableEntities.set(this.id, this);
        } else {
            targetableEntities.delete(this.id);
        }
    }

    refreshBodyAttributes() {
        const level = Math.min(Config.growth ? 120 : 45, this.level);
        const speedReduce = Math.min(
            Config.growth ? 4 : 2,
            this.size / (this.coreSize || this.SIZE)
        );
        this.acceleration = (gameManager.runSpeed * this.ACCELERATION) / speedReduce;
        if (this.settings.reloadToAcceleration) {
            this.acceleration *= this.skill.acl;
        }
        this.topSpeed = (gameManager.runSpeed * this.SPEED * this.skill.mob) / speedReduce;
        if (this.settings.reloadToAcceleration) {
            this.topSpeed /= Math.sqrt(this.skill.acl);
        }
        this.health.set(
            ((this.settings.healthWithLevel ? 2 * level : 0) + this.HEALTH) *
            this.skill.hlt *
            1
        );
        this.health.resist = 1 - 1 / Math.max(1, this.RESIST + this.skill.brst);
        this.shield.set(
            ((this.settings.healthWithLevel ? 0.6 * level : 0) + this.SHIELD) *
            this.skill.shi,
            Math.max(
                0,
                ((this.settings.healthWithLevel ? 0.006 * level : 0) + 1) *
                this.REGEN *
                this.skill.rgn *
                1
            )
        );
        this.damage = this.DAMAGE * this.skill.atk;
        this.penetration = (this.PENETRATION + 1.5 * (this.skill.brst + 0.8 * (this.skill.atk - 1)));
        if (this.settings.diesAtRange || !this.range) {
            this.range = this.RANGE;
        }
        this.density = (1 + 0.08 * this.level) * this.DENSITY;
        this.stealth = this.STEALTH;
        this.pushability = this.PUSHABILITY;
        this.knockback = this.KNOCKBACK ?? false;
        this.sizeMultiplier = 1;
        this.recoilMultiplier = this.RECOIL_MULTIPLIER;
    }

    updateBodyInfo() {
        this.fov = this.FOV * 275 * Math.sqrt(this.size);
    }

    bindToMaster(position, bond, isInvulnerable) {
        this.bond = bond;
        this.source = bond;
        this.bond.turrets.set(this.id, this);
        this.skill = this.bond.skill;
        this.label = `${this.bond.label} ${this.label}`;
        this.ignoredByAi = true;
        // It will not be in collision calculations any more nor shall it be seen or continue to run independently.
        if (!isInvulnerable) {
            this.removeFromGrid();
            this.skipLife = true;
            targetableEntities.delete(this.id);
        }
        if (isInvulnerable) {
            this.on("dead", () => {
                this.master.turrets.delete(this.id);
            });
        }
        this.settings.drawShape = false;
        // Get my position.
        if (Array.isArray(position)) {
            position = { SIZE: position[0], X: position[1], Y: position[2], ANGLE: position[3], ARC: position[4], LAYER: position[5] };
        }
        position.SIZE ??= 10;
        position.X ??= 0;
        position.Y ??= 0;
        position.ANGLE ??= 0;
        position.ARC ??= 360;
        position.LAYER ??= 0;
        const _off = new Vector(position.X, position.Y);
        this.bound = { size: position.SIZE / 20, angle: position.ANGLE * Math.PI / 180, direction: _off.direction, offset: _off.length / 10, arc: position.ARC * Math.PI / 180, layer: position.LAYER };
        // Initalize.
        this.facing = this.bond.facing + this.bound.angle;
        if (this.facingType.includes("Target") || this.facingType.includes("Speed")) {
            this.facingType = "bound";
            this.facingTypeArgs = {};
        }
        this.motionType = "bound";
        this.motionTypeArgs = {};
        this.move();
    }

    unbindFromMaster(bond) {
        this.bond.turrets.delete(bond.id);
        this.master.turrets.delete(this.id);
        this.SIZE = this.bond.size * this.bound.size / 2;
        this.bond = undefined;
        this.source = this;
        this.ignoredByAi = false;
        this.addToGrid();
        this.skipLife = false;
        this.settings.drawShape = true;
        this.bound = undefined;
        this.collidingBond = undefined;
        // Initalize.
        this.facingType = "toTarget";
        this.facingTypeArgs = {};
        this.motionType = "motor";
        this.motionTypeArgs = {};
        this.move();
    }

    get level() {
        return Math.min(this.levelCap ?? Config.level_cap, this.skill.level);
    }

    // How this works: in 2025 growth a 3.00m player has the same size as a wall (tile)
    get size() { // todo: make this dynamic compared to the level cap and not fixed at 45
        let level = this.level;
        if (!Config.growth) {
            level = Math.min(45, level);
        }
        let levelMultiplier = 1;
        if (this.settings.healthWithLevel) {
            levelMultiplier += Math.min(45, level) / 45;
        }
        if (level > 45 && (this.isPlayer || this.isBot)) {
            const scoreSince45 = this.skill.score - 26263;
            // wall size is not accurate for some reason lol
            const multiplier = 1.065;
            const wallSize = gameManager.room.width * Math.SQRT2 * multiplier / 64;
            levelMultiplier += scoreSince45 * wallSize / 6e7;
        }
        return (this.coreSize || this.SIZE) * this.sizeMultiplier * levelMultiplier;
    }

    get mass() {
        return this.density * (this.size ** 2 + 1);
    }

    get realSize() {
        return this.size * getRealSizeLazy(Math.floor(Math.abs(this.shape)));
    }

    get xMotion() {
        return (this.velocity.x + this.accel.x) / gameManager.roomSpeed;
    }

    get yMotion() {
        return (this.velocity.y + this.accel.y) / gameManager.roomSpeed;
    }

    set gunStatScale(gunStatScale) {
        if (!Array.isArray(gunStatScale)) {
            gunStatScale = [gunStatScale];
        }
        for (const gun of this.guns.values()) {
            if (!gun.canShoot || !gun.settings) {
                continue;
            }
            gun.settings = combineStats([gun.settings, ...gunStatScale]);
            gun.trueRecoil = gun.settings.recoil;
            gun.interpret();
        }
    }


    camera() {
        // Get bound data
        const turretsAndProps = Array.from(this.turrets.values()).concat(Array.from(this.props.values()));
        turretsAndProps.sort((a, b) => a.bound.layer - b.bound.layer);

        // Calculate type value more efficiently
        const typeValue = (this.settings.drawHealth ? 0x02 : 0) +
            (((this.type === "tank" || this.type === "miniboss") && this.displayName) ? 0x04 : 0);

        // Determine layer value more efficiently
        const layerValue = this.layerID || (this.bond != null ? this.bound.layer :
            (this.type === "wall" ? 11 :
                this.type === "food" ? 10 :
                    this.type === "tank" ? 5 :
                        this.type === "crasher" ? 1 : 0));

        // Split the score in half if we are in incognito mode
        let score = this.skill.score;
        if (this.incognito) {
            if (this.skill.level < 56) {
                score = 26263;
            }
            if (this.skill.level > 56) {
                score = score / 2;
            }
        }
        // Create camera info object
        const cameraInfo = {
            type: typeValue,
            invuln: this.invuln,
            id: this.id,
            index: this.index,
            x: this.x,
            y: this.y,
            vx: this.velocity.x,
            vy: this.velocity.y,
            size: this.size,
            realSize: this.realSize,
            health: this.health.display(),
            shield: this.shield.display(),
            alpha: this.alpha,
            facing: this.facing,
            vfacing: this.vfacing,
            twiggle: forceTwiggle.includes(this.facingType) || this.eastereggs.braindamage ||
                this.settings.connectChildrenOnCamera || (this.facingType === "locksFacing" && this.control.alt) ||
                this.syncWithTank,
            layer: layerValue,
            color: this.color.compiled,
            borderless: this.borderless,
            drawFill: this.drawFill,
            name: (this.nameColor || "#ffffff") + this.name,
            score: this.settings.scoreLabel || score,
            guns: Array.from(this.guns.values()).map((gun) => gun.getPhotoInfo()),
            turrets: turretsAndProps.map((turret) => turret.camera())
        };

        // Process child camera connections if needed
        if (this.settings.connectChildrenOnCamera) {
            if (this.children.length > 0 || this.bulletchildren.length > 0) {
                // Initialize variables
                let sumX = cameraInfo.x;
                let sumY = cameraInfo.y;

                // Process all children in one pass with a single array
                const allChildren = [...this.children, ...this.bulletchildren];
                for (let i = 0; i < allChildren.length; i++) {
                    sumX += allChildren[i].x;
                    sumY += allChildren[i].y;
                }

                // Calculate average position (add 1 to count for this entity)
                const totalCount = allChildren.length + 1;
                this.cameraOverrideX = sumX / totalCount;
                this.cameraOverrideY = sumY / totalCount;
            } else {
                this.cameraOverrideX = null;
                this.cameraOverrideY = null;
            }
        }

        return cameraInfo;
    }
    /*camera() {
        // Get bound data
        if (!this.turretsAndProps) {
            this.turretsAndProps = [];
        }
        const turretsAndProps = this.turretsAndProps;
        if (!this.cameraInfo) {
            this.cameraInfo = { guns: null, turrets: null };
        }
        const cameraInfo = this.cameraInfo;
        if (!cameraInfo.guns) {
            turretsAndProps.length = 0;
            for (const turret of this.turrets.values()) {
                turretsAndProps.push(turret);
            }
            for (const prop of this.props.values()) {
                turretsAndProps.push(prop);
            }
            turretsAndProps.sort((a, b) => a.bound.layer - b.bound.layer);
            cameraInfo.guns = [];
            for (const gun of this.guns.values()) {
                cameraInfo.guns.push(gun.getPhotoInfo());
            }
            cameraInfo.turrets = [];
            for (let i = 0; i < turretsAndProps.length; i++) {
                cameraInfo.turrets.push(turretsAndProps[i].camera());
            }
        }

        // Calculate type value more efficiently
        const typeValue = (this.settings.drawHealth ? 0x02 : 0) +
            (((this.type === "tank" || this.type === "miniboss") && this.displayName) ? 0x04 : 0);

        // Determine layer value more efficiently
        const layerValue = this.layerID || (this.bond != null ? this.bound.layer :
            (this.type === "wall" ? 11 :
                this.type === "food" ? 10 :
                    this.type === "tank" ? 5 :
                        this.type === "crasher" ? 1 : 0));

        // Split the score in half if we are in incognito mode
        let score = this.skill.score;
        if (this.incognito) {
            if (this.skill.level < 56) {
                score = 26263;
            }
            if (this.skill.level > 56) {
                score = score / 2;
            }
        }
        cameraInfo.type = typeValue;
        cameraInfo.invuln = this.invuln;
        cameraInfo.id = this.id;
        cameraInfo.index = this.index;
        cameraInfo.x = this.x;
        cameraInfo.y = this.y;
        cameraInfo.vx = this.velocity.x;
        cameraInfo.vy = this.velocity.y;
        cameraInfo.size = this.size;
        cameraInfo.realSize = this.realSize;
        cameraInfo.health = this.health.display();
        cameraInfo.shield = this.shield.display();
        cameraInfo.hit = this.blend.amount;
        cameraInfo.alpha = this.alpha;
        cameraInfo.facing = this.facing;
        cameraInfo.vfacing = this.vfacing;
        cameraInfo.twiggle = forceTwiggle.includes(this.facingType) || this.eastereggs.braindamage ||
            this.settings.connectChildrenOnCamera || (this.facingType === "locksFacing" && this.control.alt) ||
            this.syncWithTank;
        cameraInfo.layer = layerValue;
        cameraInfo.color = this.color.compiled;
        cameraInfo.borderless = this.borderless;
        cameraInfo.drawFill = this.drawFill;
        cameraInfo.name = (this.nameColor || "#FFFFFF") + this.name;
        cameraInfo.score = this.settings.scoreLabel || score;
        for (const gun of this.guns.values()) {
            gun.getPhotoInfo();
        }
        for (let i = 0; i < turretsAndProps.length; i++) {
            turretsAndProps[i].camera();
        }

        // Process child camera connections if needed
        if (this.settings.connectChildrenOnCamera) {
            if (this.children.length > 0 || this.bulletchildren.length > 0) {
                // Initialize variables
                let sumX = cameraInfo.x;
                let sumY = cameraInfo.y;

                // Process all children in one pass with a single array
                const allChildren = [...this.children, ...this.bulletchildren];
                for (let i = 0; i < allChildren.length; i++) {
                    sumX += allChildren[i].x;
                    sumY += allChildren[i].y;
                }

                // Calculate average position (add 1 to count for this entity)
                const totalCount = allChildren.length + 1;
                this.cameraOverrideX = sumX / totalCount;
                this.cameraOverrideY = sumY / totalCount;
            } else {
                this.cameraOverrideX = null;
                this.cameraOverrideY = null;
            }
        }

        return cameraInfo;
    }*/

    inBase() {
        const room = gameManager.room;
        if (!room.spawnable) {
            return false;
        }
        const teamTiles = room.spawnable[this.team];
        if (!teamTiles || teamTiles.length === 0) {
            return false;
        }
        const tile = room.getAt(this);
        if (!tile) {
            return false;
        }
        return teamTiles.includes(tile);
    }

    syncTurrets() {
        for (const gun of this.guns.values()) {
            gun.syncChildren();
        }
        for (const turret of this.turrets.values()) {
            turret.skill = this.skill;
            turret.refreshBodyAttributes();
            turret.syncTurrets();
        }
    }

    skillUp(stat) {
        const suc = this.skill.upgrade(stat);
        if (suc) {
            this.refreshBodyAttributes();
            this.syncSkillsToGuns();
            this.emit("skillUp", stat);
        }
        return suc;
    }

    syncSkillsToGuns() {
        for (const gun of this.guns.values()) {
            gun.syncChildren();
        }
        for (const turret of this.turrets.values()) {
            turret.syncTurrets();
        }
    }

    refreshSkills() {
        this.skill.update();
        this.syncSkillsToGuns();
    }

    upgrade(number, branchId, skipDelay = false, dailyTankRequest = false) {
        // Account for upgrades that are too high level for the player to access
        if (!skipDelay && this.isPlayer && this.socket && !this.socket.permissions && !this.socket.sandboxOwner && Config.upgrade_delay !== 0) {
            const now = Date.now();
            const lastAction = Math.max(this.lastMovementTime, this.lastFiredTime);
            if (!this.inBase() && now - lastAction < Config.upgrade_delay) {
                let list = [];
                if (!dailyTankRequest) {
                    const upgrade = this.upgrades[number];
                    list = Array.isArray(upgrade.class) ? upgrade.class : [upgrade.class];
                } else if (Config.daily_tank) {
                    if (this.socket.status.daily_tank_watched_ad || !Config.daily_tank.ads) {
                        list = [Config.daily_tank.tank];
                    }
                }

                let tankLabel = "Unknown";
                for (const entry of list) {
                    const tank = Array.isArray(entry) ? ensureIsClass(...entry) : ensureIsClass(entry);
                    const label = tank.LABEL;
                    if (label) {
                        tankLabel = label;
                        break;
                    }
                }

                if (list.length) {
                    this.upgradePending = {
                        number,
                        branchId,
                        tankLabel,
                        lastReminder: now,
                        lastIndex: this.index,
                        dailyTankRequest
                    };
                    const delay = Math.ceil(Config.upgrade_delay / 1000);
                    this.sendMessage(`Upgrading to ${tankLabel}... Stay still for ${delay} seconds without firing to upgrade.`);
                    return;
                }
            }
        }

        let upgraded = false;
        const oldRaw = [...this.skill.raw];
        if (dailyTankRequest && Config.daily_tank && Config.daily_tank.tank) {
            let hasWatchedAd = this.socket.status.daily_tank_watched_ad;
            if (!Config.daily_tank.ads) {
                hasWatchedAd = true;
            }
            if (this.skill.level >= Config.tier_multiplier * Config.daily_tank.tier) {
                if (hasWatchedAd) {
                    upgraded = true;
                    this.upgrades = [];
                    this.define(Config.daily_tank.tank);
                } else {
                    this.sendMessage("You must watch an ad before you can upgrade.");
                }
            }
        } else {
            for (let i = 0; i < branchId && i < this.skippedUpgrades.length; i++) {
                number += this.skippedUpgrades[i] ?? 0;
            }
            if (number < this.upgrades.length && this.skill.level >= this.upgrades[number].level) {
                upgraded = true;
                const upgrade = this.upgrades[number];
                const upgradeClass = upgrade.class;
                const upgradeBranch = upgrade.branch;
                const redefineAll = upgrade.redefineAll;
                if (redefineAll) {
                    for (let i = 0; i < upgradeClass.length; i++) {
                        upgradeClass[i] = ensureIsClass(...upgradeClass[i]);
                    }
                    this.upgrades = [];
                    this.define(upgradeClass);
                } else {
                    this.defs.splice(upgradeBranch, 1, ...upgradeClass);
                    this.upgrades = [];
                    this.define(this.defs);
                }
            }
        }
        if (!upgraded) {
            return;
        }
        for (let i = 0; i < 10; i++) {
            const capped = Math.min(oldRaw[i], this.skill.caps[i]);
            if (capped > this.skill.raw[i]) {
                this.skill.points -= capped - this.skill.raw[i];
                this.skill.raw[i] = capped;
            }
        }
        this.emit("upgrade", { body: this });
        if (this.settings.shakeProperties) {
            this.settings.shakeProperties.forEach((info) => {
                if (info.applyOn.upgrade) {
                    this.socket.talk(PACKETS.SCREEN_SHAKE, JSON.stringify(info));
                }
            });
        }
        this.sendMessage(`You have upgraded to ${this.label}.`);
        for (const instance of entityMap.values()) {
            if (instance.settings.clearOnMasterUpgrade && instance.master.id === this.id) {
                instance.kill();
            }
        }
        this.skill.update();
        this.syncTurrets();
        this.refreshBodyAttributes();
    }

    importBody(info) {
        this.upgrades = [];
        this.color.base = this.socket.player.teamColor;
        if (info.definition && Array.isArray(info.definition)) {
            if (info.definition.length === 1) {
                this.define(info.definition[0]);
            } else {
                for (const e of info.definition) {
                    if (e.includes("_dreadsV2")) { // Should just check if the upgrade is batched, why is this hardcoded?
                        this.batchUpgrades = true;
                    }
                }
                this.define(info.definition);
            }
        }
        this.killCount = info.killCount;
        this.skill.score = info.score;
        this.skill.deduction = info.score;
        for (let i = 0; i < Config.level_cap_cheat; i++) {
            this.skill.maintain();
        } // Skip the growth animation
        this.skill.points = info.points;
        this.skill.deduction = info.score;
        this.skill.setCaps(info.skillcap);
        this.skill.set(info.skill);
        this.refreshBodyAttributes();
        this.sendMessage("You have traveled through a portal!");
    }

    damageMultiplier() {
        switch (this.type) {
            case "swarm": return 0.25 + 1.5 * clamp(this.range / (this.RANGE + 1), 0, 1);
            default: return 1;
        }
    }

    move(now) {
        runMove(this, now ?? null);
    }

    face() {
        runFace(this);
    }

    takeSelfie() {
        if (this.settings.drawShape) {
            this.lastPhoto = this.photo;
            this.photo = this.camera();
        } else if (this.photo !== undefined) {
            // Only set to undefined if it wasn't already undefined
            this.photo = undefined;
        }
    }

    physics() {
        if (this.accel.x == null || this.velocity.x == null) {
            error("Void Error!");
            error(this.collisionArray);
            error(this.label);
            error(this);
            this.accel.null();
            this.velocity.null();
        }
        // Apply acceleration
        this.velocity.x += this.accel.x;
        this.velocity.y += this.accel.y;
        // Reset acceleration
        this.accel.null();
        // Apply motion
        this.stepRemaining = 1;
        this.x += this.stepRemaining * this.velocity.x / gameManager.roomSpeed;
        this.y += this.stepRemaining * this.velocity.y / gameManager.roomSpeed;
    }

    friction() {
        const motion = this.velocity.length;
        const excess = motion - this.maxSpeed;
        if (excess > 0 && this.damp) {
            const k = this.damp / gameManager.roomSpeed;
            const drag = excess / (k + 1);
            const finalvelocity = this.maxSpeed + drag;
            this.velocity.x = finalvelocity * this.velocity.x / motion;
            this.velocity.y = finalvelocity * this.velocity.y / motion;
        }
    }

    confinementToTheseEarthlyShackles() {
        if (this.x == null || this.x == null) {
            error("Void Error!");
            error(this.collisionArray);
            error(this.label);
            error(this);
            this.accel.null();
            this.velocity.null();
            return;
        }
        if (!this.settings.canGoOutsideRoom) {
            if (Config.round_arena) {
                const centerPoint = {
                    x: gameManager.room.width - gameManager.room.width,
                    y: gameManager.room.height - gameManager.room.height
                };
                const dist = getDistance(this, centerPoint);
                if (dist > gameManager.room.width - gameManager.room.width / 2) {
                    const strength = (dist - gameManager.room.width / 2) * Config.room_bound_force / (Config.run_speed * 350);
                    this.x = lerp(this.x, centerPoint.x, strength);
                    this.y = lerp(this.y, centerPoint.y, strength);
                }
            } else {
                this.accel.x -= Math.min(this.x - this.realSize + gameManager.room.width / 2 + 50, 0) * Config.room_bound_force / gameManager.roomSpeed;
                this.accel.x -= Math.max(this.x + this.realSize - gameManager.room.width / 2 - 50, 0) * Config.room_bound_force / gameManager.roomSpeed;
                this.accel.y -= Math.min(this.y - this.realSize + gameManager.room.height / 2 + 50, 0) * Config.room_bound_force / gameManager.roomSpeed;
                this.accel.y -= Math.max(this.y + this.realSize - gameManager.room.height / 2 - 50, 0) * Config.room_bound_force / gameManager.roomSpeed;
            }
        }
        this.pushAfkIntoBase();
    }

    pushAfkIntoBase() {
        if (this.type !== "tank" || (!this.isPlayer && !this.isBot) || this.bond != null || this.immuneToTiles) {
            return;
        }
        if (!(this.socket && this.socket.status && this.socket.status.isAFK)) {
            return;
        }
        const room = gameManager.room;
        if (!room.spawnable) {
            return;
        }
        const tiles = room.spawnable[this.team];
        if (!tiles || !tiles.length) {
            return;
        }
        const halfW = room.tileWidth / 2;
        const halfH = room.tileHeight / 2;
        const margin = Math.max(50, this.realSize || 0);
        let seen = false;
        let nx = 0;
        let ny = 0;
        const owned = new Set();
        for (const t of tiles) {
            owned.add(`${t.gridLoc.x},${t.gridLoc.y}`);
        }
        for (const t of tiles) {
            // Inclusive bounds so a body exactly on the border counts as inside.
            if (this.x < t.loc.x - halfW || this.x > t.loc.x + halfW || this.y < t.loc.y - halfH || this.y > t.loc.y + halfH) {
                continue;
            }
            seen = true;
            const gx = t.gridLoc.x;
            const gy = t.gridLoc.y;
            if (!owned.has(`${gx},${gy - 1}`) && this.y - (t.loc.y - halfH) < margin) {
                ny++;
            }
            if (!owned.has(`${gx},${gy + 1}`) && t.loc.y + halfH - this.y < margin) {
                ny--;
            }
            if (!owned.has(`${gx - 1},${gy}`) && this.x - (t.loc.x - halfW) < margin) {
                nx++;
            }
            if (!owned.has(`${gx + 1},${gy}`) && t.loc.x + halfW - this.x < margin) {
                nx--;
            }
        }
        if (seen) {
            const len = Math.hypot(nx, ny);
            if (!len) {
                return;
            }
            this.accel.x += nx / len * this.acceleration / gameManager.roomSpeed;
            this.accel.y += ny / len * this.acceleration / gameManager.roomSpeed;
            return;
        }
        // Outside: head for the closest point of the base border, not a tile's center.
        let dist = Infinity;
        let cx = 0;
        let cy = 0;
        for (const tile of tiles) {
            const px = Math.max(tile.loc.x - halfW, Math.min(this.x, tile.loc.x + halfW));
            const py = Math.max(tile.loc.y - halfH, Math.min(this.y, tile.loc.y + halfH));
            const dx = px - this.x;
            const dy = py - this.y;
            const d = dx * dx + dy * dy;
            if (d < dist) {
                dist = d;
                cx = px;
                cy = py;
            }
        }
        if (dist > 600 * 600) {
            return;
        }
        const len = Math.sqrt(dist);
        if (!len) {
            return;
        }
        this.accel.x += (cx - this.x) / len * this.acceleration / gameManager.roomSpeed;
        this.accel.y += (cy - this.y) / len * this.acceleration / gameManager.roomSpeed;
    }

    contemplationOfMortality() {
        if (this.invuln || this.godmode) {
            this.damageReceived = 0;
            return 0;
        }
        if (this.damageReceived > 0) {
            const damageInflictor = [];
            const damageTool = [];

            for (let i = 0; i < this.collisionArray.length; i++) {
                const instance = this.collisionArray[i];
                if (instance.type === "wall" || !instance.damage) {
                    continue;
                }
                damageInflictor.push(instance.master);
                damageTool.push(instance);
            }
            this.emit("damage", { body: this, damageInflictor, damageTool });
        }
        // Life-limiting effects
        if (this.settings.diesAtRange) {
            this.range -= 1 / gameManager.roomSpeed;
            if (this.range < 0) {
                this.kill();
            }
        }
        if (this.settings.diesAtLowSpeed && !this.collisionArray.length && this.velocity.length < this.topSpeed / 2) {
            this.health.amount -= this.health.getDamage(1 / gameManager.roomSpeed);
        }
        // Shield regen and damage
        if (this.shield.max) {
            if (this.damageReceived) {
                const shieldDamage = this.shield.getDamage(this.damageReceived);
                this.damageReceived -= shieldDamage;
                this.shield.amount -= shieldDamage;
            }
        }
        // Health damage
        if (this.damageReceived) {
            const healthDamage = this.health.getDamage(this.damageReceived);
            this.blend.amount = 1;
            this.health.amount -= healthDamage;
        } else {
            this.blend.amount = 0;
        }
        this.damageReceived = 0;
        if (this.spared) {
            this.spared = false;
            if (this.health.amount < 1) {
                this.health.amount = 1;
            }
        }

        // Check for death
        if (this.readyToDie) {
            return 1;
        }
        if (this.isDead() && !this.readyToDie) {
            this.readyToDie = true;
            for (const gun of this.guns.values()) {
                if (gun.shootOnDeath && gun.body != null) {
                    gun.shoot();
                }
            }

            // Legacy death function
            if (this.onDeath) {
                this.onDeath();
            }

            // Initalize message arrays
            const killTools = [];
            let killers = [];
            let notJustFood = false;
            // If I'm a tank, call me a nameless player
            const name = this.master.name == ""
                ? this.master.type === "tank"
                    ? `an unnamed ${this.label}` : this.master.type === "miniboss"
                        ? `a visiting ${this.label}` : this.label.substring(0, 3) == "The"
                            ? this.label : addArticle(this.label)
                : `${this.master.name}'s ${this.label}`;
            // Calculate the jackpot
            const jackpot = getJackpot(this.skill.score) / this.collisionArray.length;
            // Now for each of the things that kill me...
            for (let i = 0; i < this.collisionArray.length; i++) {
                const instance = this.collisionArray[i];
                if (instance.type === "wall" || !instance.damage) {
                    continue;
                }
                if (instance.master.settings.acceptsScore) {
                    // If it's not food, give its master the score
                    if (instance.master.type === "tank" || instance.master.type === "miniboss") {
                        notJustFood = true;
                    }
                    instance.master.skill.score += jackpot;
                    killers.push(instance.master); // And keep track of who killed me
                } else if (instance.settings.acceptsScore) {
                    instance.skill.score += jackpot;
                }
                killTools.push(instance); // Keep track of what actually killed me
            }
            // Remove duplicates
            killers = killers.filter((elem, index, self) => index == self.indexOf(elem));
            killers.forEach((e) => e.emit("kill", { body: e, entity: this }));
            // If there's no valid killers (you were killed by food), change the message to be more passive
            let killText = notJustFood ? "" : "You have been killed by ";
            let killSuffix = ".";
            const doISendAText = this.settings.givesKillMessage;

            for (let i = 0; i < killers.length; i++) {
                const instance = killers[i];

                switch (this.type) {
                    case "tank":
                        killers.length > 1 ? instance.killCount.assists++ : instance.killCount.solo++;
                        break;

                    case "food":
                    case "crasher":
                        instance.killCount.polygons++;
                        break;

                    case "miniboss":
                        instance.killCount.bosses++;
                        break;
                }

                this.killCount.killers.push(instance.index);
            }
            // Add the killers to our death message, also send them a message
            if (notJustFood) {
                for (let i = 0; i < killers.length; i++) {
                    const instance = killers[i];
                    if (instance.master.type !== "food" && instance.master.type !== "crasher") {
                        killText += instance.name == "" ? killText == "" ? "An unnamed player" : "an unnamed player" : instance.name;
                        killText += " and ";
                    }
                    // Only if we give messages
                    if (doISendAText) {
                        instance.sendMessage(`You ${this.settings.killMessage ??= "killed"} ${name}${killers.length > 1 ? " (with some help)." : "."}`);
                    }
                }
                // Prepare the next part of the next
                killText = `${killText.slice(0, -4)}killed you with `;
            }
            // Broadcast
            if (this.settings.broadcastMessage) {
                gameManager.socketManager.broadcast(this.settings.broadcastMessage);
            }
            if (this.settings.defeatMessage) {
                let text = addArticle(this.label, true);
                if (notJustFood) {
                    text += " has been defeated by";
                    for (const { name } of killers) {
                        text += " ";
                        text += name === "" ? "an unnamed player" : name;
                        text += " and";
                    }
                    text = text.slice(0, -4);
                    text += "!";
                } else {
                    text += " fought a polygon... and the polygon won.";
                }
                gameManager.socketManager.broadcast(text);
            }

            // instead of "a Machine Gunner Bullet and a Machine Gunner Bullet and a Machine Gunner Bullet",
            // make it say " 3 Machine Gunner Bullets"
            const killCounts = {};
            for (const { label } of killTools) {
                if (!killCounts[label]) {
                    killCounts[label] = 0;
                }
                killCounts[label]++;
            }
            const killCountEntries = Object.entries(killCounts).map(([name]) => name);
            for (let i = 0; i < killCountEntries.length; i++) {
                killText += (killCounts[killCountEntries[i]] == 1) ? addArticle(killTools[i].label) : `${killCounts[killCountEntries[i]]} ${killCountEntries[i]}s`;
                killText += i < killCountEntries.length - 2 ? ", " : " and ";
            }

            // Prepare it and clear the collision array.
            killText = killText.slice(0, -5);
            if (killText === "You have been kille") {
                killText = "You have died a stupid death";
            }
            if (Config.outbreak && !this.zombified) {
                killText = `You died and became a Zombified ${this.label}`;
                killSuffix = "!";
            }
            if (!this.dontSendDeathMessage) {
                this.sendMessage(killText + killSuffix);
            }
            // If I'm the leader, broadcast it:
            if (Config.broadcast_leader_usurped && this.id === gameManager.room.topPlayerID) {
                let usurptText = this.name === "" ? "The leader" : this.name;
                if (notJustFood) {
                    usurptText += " has been usurped by";
                    for (let i = 0; i < killers.length; i++) {
                        usurptText += " ";
                        usurptText += killers[i].name === "" ? "an unnamed player" : killers[i].name;
                        usurptText += " and";
                    }
                    usurptText = `${usurptText.slice(0, -4)}!`;
                } else {
                    usurptText += " fought a polygon... and the polygon won.";
                }
                gameManager.socketManager.broadcast(usurptText);
            }
            this.setKillers(killers);
            this.emit("dead", { body: this, killers, killTools });
            // Kill it
            return 1;
        }
        return 0;
    }

    protect() {
        entitiesToAvoid.push(this);
        this.isProtected = true;
    }

    say(message, duration = Config.CHAT_MESSAGE_DURATION) {
        if (!chats[this.id]) {
            chats[this.id] = {};
            chats[this.id].messages = [];
        }
        chats[this.id].messages.unshift({ message, expires: Date.now() + duration, id: Entity.chatId++ });
    }

    sendMessage(_) { } // Dummy

    setKillers(_) { } // Dummy

    kill() {
        this.invuln = false;
        this.godmode = false;
        this.health.amount = -100;
    }

    destroy() {
        // Remove from the protected entities list
        if (this.isProtected) {
            remove(entitiesToAvoid, entitiesToAvoid.indexOf(this));
        }
        // Remove from minimap
        const i = gameManager.minimap.findIndex((entry) => {
            return entry[0] === this.id;
        });
        if (i != -1) {
            remove(gameManager.minimap, i);
        }
        // Remove this from views
        gameManager.views.forEach((v) => v.remove(this));
        // Remove from bullet lists if needed
        if (this.bulletparent != null) {
            remove(this.bulletparent.bulletchildren, this.bulletparent.bulletchildren.indexOf(this)); // the only reason this exists is for bacteria.
            for (const gun of this.bulletparent.guns.values()) {
                remove(gun.bulletchildren, gun.bulletchildren.indexOf(this));
            }
        }
        // Remove from parent lists if needed
        if (this.parent != null) {
            remove(this.parent.children, this.parent.children.indexOf(this));
        }
        // Kill all of its children
        for (const instance of entityMap.values()) {
            if (instance.source.id === this.id || instance.parentID == this.id) {
                if (instance.settings.persistsAfterDeath) {
                    instance.source = instance;
                } else if (this.master.label !== "Bacteria") {
                    instance.kill();
                    targetableEntities.delete(instance.id);
                }
            }
            if (instance.parent && instance.parent.id === this.id) {
                instance.parent = null;
            }
            if (instance.master.id === this.id) {
                if (this.master.label !== "Bacteria") {
                    instance.kill();
                    instance.master = instance;
                    targetableEntities.delete(instance.id);
                }
            }
        }
        // Remove everything bound to it
        for (const turret of this.turrets.values()) {
            turret.destroy();
        }
        this.removeFromGrid();
        this.isGhost = true;
        entityMap.delete(this.id);
        targetableEntities.delete(this.id);
    }

    isDead() {
        return this.health.amount <= 0;
    }
}
