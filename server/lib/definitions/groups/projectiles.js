import { combineStats, makeAuto, weaponArray, weaponMirror } from "../facilitators.js";
import { base } from "../constants.js";
import * as g from "../gunvals.js";
import * as preset from "../presets.js";
import { Entity } from "../../../game/entities/entity.js";
import { clamp } from "../../util.js";
import { entities } from "../../../loaders/global.js";
import * as generics from "../groups/generics.js";
import * as tanks from "../groups/tanks/main.js";

// Bullets
export const casing = {
    PARENT: "bullet",
    LABEL: "Shell",
    TYPE: "swarm"
};
export const developerBullet = { PARENT: "bullet", SHAPE: [[-1, -1], [1, -1], [2, 0], [1, 1], [-1, 1]] };
export const flare = {
    PARENT: "growBullet",
    LABEL: "Flare",
    SHAPE: 4
};
export const growBullet = {
    PARENT: "bullet",
    MOTION_TYPE: ["grow", { speed: 0.75 }]
};
export const masterBullet = {
    PARENT: "missile",
    FACING_TYPE: ["spin", { speed: 2 }],
    MOTION_TYPE: "motor",
    HAS_NO_RECOIL: false,
    DIE_AT_RANGE: false,
    GUNS: [
        {
            POSITION: [18, 8, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.triAngleFront]),
                TYPE: "bullet",
                LABEL: "Front",
                AUTOFIRE: true
            }
        },
        {
            POSITION: [13, 8, 1, 0, -1, 140, 0.6],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                TYPE: "bullet",
                LABEL: "Thruster",
                AUTOFIRE: true
            }
        },
        {
            POSITION: [13, 8, 1, 0, 1, 220, 0.6],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                TYPE: "bullet",
                LABEL: "Thruster",
                AUTOFIRE: true
            }
        },
        {
            POSITION: [16, 8, 1, 0, 0, 150, 0.1],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                TYPE: "bullet",
                LABEL: "Thruster",
                AUTOFIRE: true
            }
        },
        {
            POSITION: [16, 8, 1, 0, 0, 210, 0.1],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                TYPE: "bullet",
                LABEL: "Thruster",
                AUTOFIRE: true
            }
        }
    ]
};
export const satelliteBullet = {
    PARENT: "bullet",
    ANGLE: 90,
    CONTROLLERS: [["whirlwind", { useOwnMaster: true }]],
    HAS_NO_RECOIL: true,
    AI: {
        SPEED: 2
    },
    GUNS: (() => {
        const output = [];
        for (let i = 0; i < 2; i++) {
            output.push({
                POSITION: { WIDTH: 16, LENGTH: 1, DELAY: 0 },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.satellite, { reload: 0 }]),
                    TYPE: ["satellite", { ANGLE: i * 180, INDEPENDENT: true }],
                    MAX_CHILDREN: 1,
                    AUTOFIRE: true,
                    SYNCS_SKILLS: false,
                    WAIT_TO_CYCLE: true
                }
            });
        }
        return output;
    })()
};
export const speedBullet = {
    PARENT: "bullet",
    MOTION_TYPE: ["glide", { damp: -0.0125 }]
};
export const spiralBulletSegment = {
    PARENT: "bullet",
    CLEAR_ON_MASTER_UPGRADE: true
};
export const spiralBullet = {
    PARENT: "bullet",
    ON: [
        {
            event: "tick",
            handler: ({ body }) => {
                const numOfSegments = 4;
                const segmentClass = "spiralBulletSegment";

                body.store.snakeSegments ??= [];

                for (let i = body.store.snakeSegments.length; i < numOfSegments; i++) {
                    const seg = new Entity(body, body);
                    //seg.health = body.health;
                    //seg.shield = body.shield;
                    seg.master = body;
                    seg.source = body;
                    seg.color = body.color;
                    seg.SIZE = body.SIZE;
                    seg.define(segmentClass);
                    body.store.snakeSegments.push(seg);
                }
                body.store.snakeSegments = body.store.snakeSegments.filter((x) => !x.isDead());
                let previous = body;
                const children = body.store.snakeSegments;

                for (const child of children) {
                    const dx = child.x - previous.x;
                    const dy = child.y - previous.y;
                    const distance = Math.hypot(dx, dy) || 1; // /0 possible ig
                    const factor = (child.size + previous.size) * 1 / distance;

                    child.x = previous.x + dx * factor;
                    child.y = previous.y + dy * factor;
                    child.velocity.x = 0; // No natural move!
                    child.velocity.y = 0; // No natural move!
                    child.life();
                    previous = child;
                }
            }
        }
    ]
};
export const pythonBullet = {
    PARENT: "bullet",
    ON: [
        {
            event: "tick",
            handler: ({ body }) => {
                const numOfSegments = 8;
                const segmentClass = "spiralBulletSegment";

                body.store.snakeSegments ??= [];

                for (let i = body.store.snakeSegments.length; i < numOfSegments; i++) {
                    const seg = new Entity(body, body);
                    //seg.health = body.health;
                    //seg.shield = body.shield;
                    seg.master = body;
                    seg.source = body;
                    seg.SIZE = body.SIZE;
                    seg.define(segmentClass);
                    body.store.snakeSegments.push(seg);
                }
                body.store.snakeSegments = body.store.snakeSegments.filter((x) => !x.isDead());
                let previous = body;
                const children = body.store.snakeSegments;

                for (const child of children) {
                    const dx = child.x - previous.x;
                    const dy = child.y - previous.y;
                    const distance = Math.hypot(dx, dy) || 1; // /0 possible ig
                    const factor = (child.size + previous.size) * 1 / distance;

                    child.x = previous.x + dx * factor;
                    child.y = previous.y + dy * factor;
                    child.velocity.x = 0; // No natural move!
                    child.velocity.y = 0; // No natural move!
                    child.life();
                    previous = child;
                }
            }
        }
    ]
};
export const undertowBullet = {
    PARENT: "bullet",
    ON: [
        {
            event: "tick",
            handler: ({ body }) => {
                for (const instance of entities.values()) {
                    const diffX = instance.x - body.x;
                    const diffY = instance.y - body.y;
                    const dist2 = diffX ** 2 + diffY ** 2;
                    if (dist2 <= ((body.size / 12) * 250) ** 1.9) {
                        if ((instance.team != body.team || (instance.type == "undertowEffect" && instance.master.id == body.master.id)) && instance.type != "wall" && instance.isTurret != true) {
                            let forceMulti = 2 / instance.size;
                            if (instance.type == "undertowEffect") {
                                forceMulti = 1;
                            } else if (instance.type == "food") {
                                forceMulti = 6 / instance.size;
                            }
                            instance.velocity.x += clamp(body.x - instance.x, -90, 90) * instance.damp * forceMulti;//0.05
                            instance.velocity.y += clamp(body.y - instance.y, -90, 90) * instance.damp * forceMulti;//0.05
                            if (instance.type != "undertowEffect" && instance.type != "bullet" && instance.type != "swarm" && instance.type != "drone" && instance.type != "trap" && instance.type != "dominator") {
                                const o = new Entity({ x: instance.x, y: instance.y });
                                o.define("undertowEffect");
                                o.team = body.team;
                                o.color = instance.color;
                                o.alpha = 0.3;
                                o.master = body.master;
                            }
                        }
                    }
                    if (dist2 < body.size ** 3 + instance.size ** 3) {
                        if (instance.master.id == body.master.id) {
                            if (instance.type == "undertowEffect") {
                                instance.kill();
                            }
                        }
                    }
                }
            }
        }
    ]
};
export const undertowEffect = {
    PARENT: "genericTank",
    TYPE: "undertowEffect",
    SIZE: 5,
    COLOR: "lime",
    HITS_OWN_TYPE: "never",
    GIVE_KILL_MESSAGE: false,
    ACCEPTS_SCORE: false,
    DRAW_HEALTH: false,
    DIE_AT_RANGE: true,
    BODY: {
        HEALTH: 9e99,
        DAMAGE: 0,
        RANGE: 5,
        PUSHABILITY: 0
    }
};
export const assemblerEffect = {
    PARENT: "bullet",
    MOTION_TYPE: "assembler",
    LABEL: "",
    BODY: {
        DAMAGE: 0,
        RANGE: 10
    },
    ALPHA: 0.8
};
export const cxATMGBullet = {
    PARENT: "bullet",
    SHAPE: preset.shape.flatCube
};

// Missiles
export const missile = {
    PARENT: "bullet",
    LABEL: "Missile",
    INDEPENDENT: true,
    BODY: { RANGE: 120 },
    GUNS: [
        {
            POSITION: [14, 6, 1, 0, -2, 130, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, g.lowPower, { speed: 1.3, maxSpeed: 1.3 }]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster",
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: [14, 6, 1, 0, 2, 230, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, g.lowPower, { speed: 1.3, maxSpeed: 1.3 }]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster",
                WAIT_TO_CYCLE: true
            }
        }
    ]
};
export const hypermissile = {
    PARENT: "missile",
    GUNS: [
        {
            POSITION: [14, 6, 1, 0, -2, 150, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, { reload: 3 }]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster"
            }
        },
        {
            POSITION: [14, 6, 1, 0, 2, 210, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, { reload: 3 }]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster"
            }
        },
        {
            POSITION: [14, 6, 1, 0, -2, 90, 0.5],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, { reload: 3 }]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }]
            }
        },
        {
            POSITION: [14, 6, 1, 0, 2, 270, 0.5],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, { reload: 3 }]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }]
            }
        }
    ]
};
export const launcherMissile = {
    PARENT: "missile",
    GUNS: [
        {
            POSITION: [14, 6, 1, 0, 0, 180, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, { recoil: 0.5 }, g.lowPower]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster"
            }
        }
    ]
};
export const spinmissile = {
    PARENT: "missile",
    FACING_TYPE: ["spin", { speed: 0.2 }],
    GUNS: weaponArray({
        POSITION: [14, 8, 1, 0, 0, 0, 0.5],
        PROPERTIES: {
            AUTOFIRE: true,
            SHOOT_SETTINGS: combineStats([g.basic, g.lowPower, { reload: 0.6, size: 1.1, shudder: 0.3 }]),
            TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
            STAT_CALCULATOR: "thruster",
            WAIT_TO_CYCLE: true
        }
    }, 2)
};
export const hyperspinmissile = {
    PARENT: "spinmissile",
    GUNS: weaponArray({
        POSITION: [14, 8, 1, 0, 0, 0, 0],
        PROPERTIES: {
            AUTOFIRE: true,
            SHOOT_SETTINGS: combineStats([g.basic, g.lowPower, { size: 1.1 }]),
            TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
            STAT_CALCULATOR: "thruster"
        }
    }, 4)
};
export const hive = {
    PARENT: "bullet",
    LABEL: "Hive",
    BODY: {
        RANGE: 90,
        FOV: 0.5
    },
    FACING_TYPE: "turnWithSpeed",
    INDEPENDENT: true,
    CONTROLLERS: ["nearestDifferentMaster", "targetSelf"],
    AI: {
        NO_LEAD: true
    },
    GUNS: weaponArray({
        POSITION: [7, 9.5, 0.6, 7, 0, 108, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.swarm, g.hive, g.bee]),
            TYPE: ["bee", { PERSISTS_AFTER_DEATH: true }],
            STAT_CALCULATOR: "swarm",
            AUTOFIRE: true
        }
    }, 5, { delayIncrement: 0.2 })
};
export const protoHive = {
    PARENT: "bullet",
    LABEL: "Proto-Hive",
    BODY: {
        RANGE: 90,
        FOV: 0.5
    },
    FACING_TYPE: "turnWithSpeed",
    INDEPENDENT: true,
    CONTROLLERS: ["nearestDifferentMaster", "targetSelf"],
    AI: { NO_LEAD: true },
    GUNS: weaponArray({
        POSITION: [7, 9.5, 0.6, 7, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.swarm, g.hive, g.bee]),
            TYPE: ["bee", { PERSISTS_AFTER_DEATH: true }],
            STAT_CALCULATOR: "swarm",
            AUTOFIRE: true
        }
    }, 3, { delayIncrement: 1 / 3 })
};
export const hyperHive = {
    PARENT: "bullet",
    LABEL: "Hyper-Hive",
    BODY: {
        RANGE: 90,
        FOV: 0.5
    },
    FACING_TYPE: "turnWithSpeed",
    INDEPENDENT: true,
    CONTROLLERS: ["nearestDifferentMaster", "targetSelf"],
    AI: { NO_LEAD: true },
    GUNS: weaponArray({
        POSITION: [7, 8, 0.6, 7, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.swarm, g.hive, g.bee]),
            TYPE: ["bee", { PERSISTS_AFTER_DEATH: true }],
            STAT_CALCULATOR: "swarm",
            AUTOFIRE: true
        }
    }, 7, { delayIncrement: 1 / 7 })
};
export const snake = {
    PARENT: "missile",
    LABEL: "Snake",
    GUNS: [
        {
            POSITION: [6, 12, 1.4, 8, 0, 180, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                STAT_CALCULATOR: "thruster",
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.hunter, g.hunterSecondary, g.snake, g.snakeskin]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }]
            }
        },
        {
            POSITION: [10, 12, 0.8, 8, 0, 180, 0.5],
            PROPERTIES: {
                AUTOFIRE: true,
                NEGATIVE_RECOIL: true,
                STAT_CALCULATOR: "thruster",
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.hunter, g.hunterSecondary, g.snake]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }]
            }
        }
    ]
};
export const rocketeerMissile = {
    PARENT: "missile",
    GUNS: [
        {
            POSITION: [16.5, 10, 1.5, 0, 0, 180, 3],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, g.missileTrail, g.rocketeerMissileTrail]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster"
            }
        }
    ]
};
export const aeronautMissile = {
    PARENT: "missile",
    GUNS: rocketeerMissile.GUNS,
    TURRETS: [
        {
            TYPE: "aeronautMissileTurret",
            POSITION: {
                SIZE: 20
            }
        }
    ]
};
export const sentinelMissile = {
    PARENT: "bullet",
    LABEL: "Missile",
    INDEPENDENT: true,
    BODY: {
        RANGE: 120,
        DENSITY: 3
    },
    GUNS: [
        {
            POSITION: [12, 10, 0, 0, 0, 180, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster"
            }
        }, {
            POSITION: [14, 6, 1, 0, -2, 130, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, g.skimmer]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster"
            }
        }, {
            POSITION: [14, 6, 1, 0, 2, 230, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, g.skimmer]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster"
            }
        }
    ]
};
export const kronosMissile = {
    PARENT: "missile",
    GUNS: [
        {
            POSITION: [4, 6, 1.6, 13, 0, 90, 0.5],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.trap, g.lowPower, { reload: 2, speed: 1.3, maxSpeed: 1.3, range: 0.5 }]),
                TYPE: ["trap", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "trap"
            }
        }, {
            POSITION: [4, 6, 1.6, 13, 0, -90, 0.5],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.trap, g.lowPower, { reload: 2, speed: 1.3, maxSpeed: 1.3, range: 0.5 }]),
                TYPE: ["trap", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "trap"
            }
        }, {
            POSITION: [14, 6, 1, 0, -2, 150, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, g.lowPower, { speed: 1.3, maxSpeed: 1.3 }]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster"
            }
        }, {
            POSITION: [14, 6, 1, 0, 2, 210, 0],
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([g.basic, g.lowPower, { speed: 1.3, maxSpeed: 1.3 }]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                STAT_CALCULATOR: "thruster"
            }
        }, {
            POSITION: [13, 6, 1, 0, 0, 90, 0]
        }, {
            POSITION: [13, 6, 1, 0, 0, -90, 0]
        }
    ]
};
export const autoSmasherMissile = {
    PARENT: "missile",
    HITS_OWN_TYPE: "never",
    GUNS: [],
    TURRETS: [
        {
            POSITION: [21.5, 0, 0, 0, 360, 0],
            TYPE: ["hexagonHat_spin", { COLOR: "black" }]
        }, {
            POSITION: [12, 0, 0, 0, 360, 1],
            TYPE: "autoSmasherMissileTurret"
        }
    ]
};

// Healer Projectiles
export const healerBullet = {
    PARENT: "bullet",
    HITS_OWN_TYPE: "push",
    BODY: {
        PENETRATION: generics.bullet.BODY.PENETRATION,
        SPEED: generics.bullet.BODY.SPEED,
        RANGE: generics.bullet.BODY.RANGE,
        DENSITY: generics.bullet.BODY.DENSITY,
        HEALTH: generics.bullet.BODY.HEALTH,
        DAMAGE: generics.bullet.BODY.DAMAGE + 20,
        PUSHABILITY: generics.bullet.BODY.PENETRATION
    },
    HEALER: true
};
export const healerSatellite = {
    PARENT: "satellite",
    HITS_OWN_TYPE: "push",
    BODY: {
        PENETRATION: generics.satellite.BODY.PENETRATION,
        SPEED: generics.satellite.BODY.SPEED,
        RANGE: generics.satellite.BODY.RANGE,
        DENSITY: generics.satellite.BODY.DENSITY,
        HEALTH: generics.satellite.BODY.HEALTH,
        DAMAGE: generics.satellite.BODY.DAMAGE + 20,
        PUSHABILITY: generics.satellite.BODY.PENETRATION
    },
    HEALER: true,
    TURRETS: [
        {
            POSITION: {
                SIZE: 13,
                LAYER: 1
            },
            TYPE: "healerHat"
        }
    ]
};
export const healerSanctuaryBullet = {
    PARENT: "healerBullet",
    HITS_OWN_TYPE: "never"
};

// Drones
export const bigBall = { PARENT: "drone", SHAPE: 8 };
export const sunchip = {
    PARENT: "drone",
    SHAPE: 4,
    NECRO: [4],
    HITS_OWN_TYPE: "hardWithBuffer",
    BODY: {
        FOV: 0.5
    },
    AI: {
        BLIND: true,
        FARMER: true
    },
    DRAW_HEALTH: false
};
export const eggchip = {
    PARENT: "sunchip",
    REFERENCE_KEY: "eggchip",
    NECRO: [0],
    SHAPE: 0
};
export const pentachip = {
    PARENT: "sunchip",
    REFERENCE_KEY: "pentachip",
    NECRO: [5],
    SHAPE: 5
};

// Mystical Drones
export const summonerDrone = { PARENT: "sunchip", NECRO: false };
export const sorcererDrone = { ...summonerDrone, SHAPE: 0 };
export const enchantressDrone = { ...summonerDrone, SHAPE: 3 };
export const exorcistorDrone = { ...summonerDrone, SHAPE: 5 };
export const shamanDrone = { ...summonerDrone, SHAPE: 6 };

// Minions
export const genericMinion = {
    PARENT: "genericTank",
    LABEL: "Minion",
    TYPE: "minion",
    HITS_OWN_TYPE: "hardWithBuffer",
    FACING_TYPE: "smoothToTarget",
    BODY: {
        FOV: 0.5,
        SPEED: 1.8,
        ACCELERATION: 1,
        HEALTH: 5,
        SHIELD: 0,
        DAMAGE: 1.2,
        RESIST: 1,
        PENETRATION: 1,
        DENSITY: 0.4
    },
    AI: {
        BLIND: true
    },
    DRAW_HEALTH: false,
    CLEAR_ON_MASTER_UPGRADE: true,
    GIVE_KILL_MESSAGE: false,
    CONTROLLERS: [
        "nearestDifferentMaster",
        "mapAltToFire",
        "minion",
        "canRepel",
        "hangOutNearMaster"
    ]
};
export const minion = {
    PARENT: "genericMinion",
    REFERENCE_KEY: "minion",
    GUNS: [
        {
            POSITION: {
                LENGTH: 17,
                WIDTH: 9
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minionGun]),
                WAIT_TO_CYCLE: true,
                TYPE: "bullet"
            }
        }
    ]
};
export const tinyMinion = {
    PARENT: "minion",
    LABEL: "Swarm Minion",
    REFERENCE_KEY: "tinyMinion",
    ACCEPTS_SCORE: false,
    SHAPE: 0,
    MOTION_TYPE: "swarm",
    CRAVES_ATTENTION: true,
    BODY: {
        ACCELERATION: 3,
        PENETRATION: 1.5,
        HEALTH: 0.35 * 0.5,
        DAMAGE: 2.25,
        RESIST: 1.6,
        RANGE: 300,
        DENSITY: 12,
        PUSHABILITY: 0.5,
        FOV: 1.5
    },
    AI: { BLIND: true },
    GUNS: [
        {
            POSITION: [17, 9, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minionGun, g.lowPower]),
                WAIT_TO_CYCLE: true,
                TYPE: "bullet"
            }
        }
    ],
    DIE_AT_RANGE: true,
    BUFF_VS_FOOD: true
};
export const megaMinion = {
    PARENT: "minion",
    LABEL: "Mega Minion",
    REFERENCE_KEY: "megaMinion",
    BODY: {
        FOV: 0.5,
        SPEED: 3,
        ACCELERATION: 0.7,
        HEALTH: 5,
        SHIELD: 0,
        DAMAGE: 1.2,
        RESIST: 1,
        PENETRATION: 1,
        DENSITY: 0.4
    },
    GUNS: [
        {
            POSITION: [17, 13, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minionGun, g.pounder]),
                WAIT_TO_CYCLE: true,
                TYPE: "bullet"
            }
        }
    ]
};
export const desmosMinion = {
    PARENT: "minion",
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                ASPECT: -1.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minionGun, g.desmos]),
                TYPE: ["bullet", { CONTROLLERS: ["snake"] }]
            }
        },
        ...weaponMirror({
            POSITION: {
                LENGTH: 5,
                WIDTH: 5,
                ASPECT: -4,
                X: -5.25,
                Y: -7,
                ANGLE: 90
            }
        })
    ]
};
export const wranglerMinion = {
    PARENT: "minion",
    ON: [
        {
            event: "tick",
            handler: ({ body }) => {
                const numOfSegments = 2;
                const segmentClass = "genericEntity";

                body.store.snakeSegments ??= [];

                for (let i = body.store.snakeSegments.length; i < numOfSegments; i++) {
                    const seg = new Entity(body, body);
                    //seg.health = body.health;
                    //seg.shield = body.shield;
                    seg.master = body;
                    seg.source = body;
                    seg.SIZE = body.SIZE;
                    seg.define(segmentClass);
                    body.store.snakeSegments.push(seg);
                }
                body.store.snakeSegments = body.store.snakeSegments.filter((x) => !x.isDead());
                let previous = body;
                const children = body.store.snakeSegments;

                for (const child of children) {
                    const dx = child.x - previous.x;
                    const dy = child.y - previous.y;
                    const distance = Math.hypot(dx, dy) || 1; // /0 possible ig
                    const factor = (child.size + previous.size) * 1 / distance;

                    child.x = previous.x + dx * factor;
                    child.y = previous.y + dy * factor;
                    child.velocity.x = 0; // No natural move!
                    child.velocity.y = 0; // No natural move!
                    child.life();
                    previous = child;
                }
            }
        }
    ]
};

// Satellites
export const satellite_old = {
    PARENT: "satellite",
    TURRETS: [
        {
            TYPE: ["circleHat", { COLOR: "grey" }],
            POSITION: { SIZE: 28 }
        }
    ]
};
export const squareSatellite = { PARENT: "satellite", SHAPE: 4 };

// Traps
export const autoTrap = makeAuto(tanks.trap, "Auto-Trap", { type: "droneAutoTurret" }); //sorta counts
export const satelliteTrap = {
    PARENT: "trap",
    ANGLE: 60,
    CONTROLLERS: ["whirlwind"],
    HAS_NO_RECOIL: true,
    AI: {
        SPEED: 2
    },
    GUNS: (() => {
        const output = [];
        for (let i = 0; i < 3; i++) {
            output.push({
                POSITION: { WIDTH: 16, LENGTH: 1, DELAY: 0 },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.satellite, { reload: 0 }]),
                    TYPE: ["satellite", { ANGLE: i * 120, INDEPENDENT: true }],
                    MAX_CHILDREN: 1,
                    AUTOFIRE: true,
                    SYNCS_SKILLS: false,
                    WAIT_TO_CYCLE: true,
                    ALPHA: 0
                }
            });
        }
        return output;
    })()
};
export const setTrap = {
    PARENT: "trap",
    LABEL: "Set Trap",
    SHAPE: -4,
    MOTION_TYPE: "motor",
    CONTROLLERS: ["goToMasterTarget"],
    BODY: {
        SPEED: 1,
        DENSITY: 5
    }
};
export const unsetTrap = {
    PARENT: "trap",
    LABEL: "Set Trap",
    SHAPE: -4,
    MOTION_TYPE: "motor",
    BODY: {
        SPEED: 1,
        DENSITY: 5
    }
};
export const assemblent = {
    PARENT: "setTrap",
    LABEL: "Assemblent",
    BODY: {
        SPEED: 0.7,
        ACCEL: 0.75,
        RANGE: 200
    },
    DIE_AT_RANGE: true,
    TURRETS: [
        {
            TYPE: ["squareHatCurved", { COLOR: "darkGrey" }],
            POSITION: [4, 0, 0, 0, 360, 1]
        }
    ],
    HITS_OWN_TYPE: "assembler"
};
export const boomerang = {
    PARENT: "trap",
    LABEL: "Boomerang",
    CONTROLLERS: ["boomerang"],
    MOTION_TYPE: "motor",
    HITS_OWN_TYPE: "never",
    SHAPE: -5,
    BODY: {
        SPEED: 1.25,
        RANGE: 120
    }
};
export const shotTrapBox = {
    PARENT: "unsetTrap",
    MOTION_TYPE: "glide"
};
export const oroborosTrapSegment = {
    PARENT: "unsetTrap",
    COLOR: "mirror",
    DIE_AT_RANGE: false,
    CLEAR_ON_MASTER_UPGRADE: true
};
export const oroborosTrap = {
    PARENT: "unsetTrap",
    ON: [
        {
            event: "tick",
            handler: ({ body }) => {
                const numOfSegments = 5;
                const segmentClass = "oroborosTrapSegment";

                body.store.snakeSegments ??= [];

                for (let i = body.store.snakeSegments.length; i < numOfSegments; i++) {
                    const seg = new Entity(body, body);
                    seg.define(segmentClass);
                    seg.master = body;
                    seg.source = body;
                    seg.SIZE = body.SIZE;
                    seg.skill.raw = body.skill.raw;
                    seg.skill = body.skill;
                    seg.DAMAGE = body.DAMAGE;
                    seg.HEALTH = body.HEALTH;
                    seg.PENETRATION = body.PENETRATION;
                    seg.refreshBodyAttributes();
                    seg.refreshSkills();

                    body.store.snakeSegments.push(seg);
                }
                body.store.snakeSegments = body.store.snakeSegments.filter((x) => !x.isDead());
                let previous = body;
                const children = body.store.snakeSegments;

                for (const child of children) {
                    const dx = child.x - previous.x;
                    const dy = child.y - previous.y;
                    const distance = Math.hypot(dx, dy) || 1; // /0 possible ig
                    const factor = (child.size + previous.size) * 1 / distance;

                    child.x = previous.x + dx * factor;
                    child.y = previous.y + dy * factor;
                    child.velocity.x = 0; // No natural move!
                    child.velocity.y = 0; // No natural move!
                    child.life();
                    previous = child;
                }
            }
        }
    ]
};
export const beemanTrap = {
    PARENT: "setTrap",
    SHAPE: 9,
    INDEPENDENT: true,
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 1,
            WIDTH: 8
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.swarm, g.bee, { shudder: 10, speed: 1.5 }]),
            TYPE: "bee",
            SHOOT_ON_DEATH: true
        }
    }, 100)
};

// Pillboxes
export const pillbox = {
    PARENT: "setTrap",
    LABEL: "Pillbox",
    INDEPENDENT: true,
    DIE_AT_RANGE: true,
    TURRETS: [
        {
            POSITION: [11, 0, 0, 0, 360, 1],
            TYPE: "pillboxTurret"
        }
    ]
};
export const legionaryPillbox = {
    PARENT: "unsetTrap",
    LABEL: "Pillbox",
    BODY: {
        SPEED: 1,
        DENSITY: 5
    },
    DIE_AT_RANGE: true,
    TURRETS: [
        {
            POSITION: [11, 0, 0, 0, 360, 1],
            TYPE: "legionaryTwin"
        }
    ]
};
export const unsetPillbox = {
    PARENT: "unsetTrap",
    LABEL: "Pillbox",
    INDEPENDENT: true,
    DIE_AT_RANGE: true,
    TURRETS: [
        {
            POSITION: [11, 0, 0, 0, 360, 1],
            TYPE: "pillboxTurret"
        }
    ]
};
export const medkit = {
    PARENT: "trap",
    LABEL: "Medkit",
    SHAPE: -6,
    MOTION_TYPE: "motor",
    CONTROLLERS: ["goToMasterTarget"],
    INDEPENDENT: true,
    BODY: {
        SPEED: 1,
        DENSITY: 5
    },
    DIE_AT_RANGE: true,
    TURRETS: [
        {
            TYPE: "medkitTurret",
            POSITION: {
                SIZE: 11,
                ARC: 360,
                LAYER: 1
            }
        }
    ]
};

// Swarms
export const bee = {
    PARENT: "swarm",
    PERSISTS_AFTER_DEATH: true,
    SHAPE: 4,
    LABEL: "Drone",
    HITS_OWN_TYPE: "hardWithBuffer"
};
export const baseSwarmTurret_swarm = {
    PARENT: "swarm",
    MOTION_TYPE: ["swarm", { turnVelocity: 10 }],
    AI: { IGNORE_SHAPES: true },
    BODY: {
        ACCELERATION: generics.swarm.BODY.ACCELERATION,
        PENETRATION: generics.swarm.BODY.PENETRATION,
        HEALTH: generics.swarm.BODY.HEALTH,
        DAMAGE: generics.swarm.BODY.DAMAGE,
        SPEED: generics.swarm.BODY.SPEED,
        RESIST: generics.swarm.BODY.RESIST,
        RANGE: 345,
        DENSITY: generics.swarm.BODY.DENSITY,
        PUSHABILITY: generics.swarm.BODY.PUSHABILITY,
        FOV: 1.7,
        KNOCKBACK: 15
    }
};
export const homingBullet = {
    PARENT: "bullet",
    LABEL: "Homing Bullet",
    MOTION_TYPE: "swarm",
    FACING_TYPE: "smoothWithMotion",
    CONTROLLERS: ["nearestDifferentMaster", "mapTargetToGoal"]
};
export const autoHomingBullet = {
    PARENT: "homingBullet",
    AI: {
        FARMER: true
    },
    INDEPENDENT: true
};
export const splitterBullet = {
    PARENT: "bullet",
    INDEPENDENT: true,
    GUNS: [
        {
            POSITION: [8, 8, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    { size: 2.4, range: 0.1 }
                ]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                SHOOT_ON_DEATH: true
            }
        },
        {
            POSITION: [8, 8, 1, 0, 0, 30, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    { size: 2.4, range: 0.1 }
                ]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                SHOOT_ON_DEATH: true
            }
        },
        {
            POSITION: [8, 8, 1, 0, 0, -30, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    { size: 2.4, range: 0.1 }
                ]),
                TYPE: ["bullet", { PERSISTS_AFTER_DEATH: true }],
                SHOOT_ON_DEATH: true
            }
        }
    ]
};
export const superSplitterBullet = {
    PARENT: "bullet",
    INDEPENDENT: true,
    GUNS: [
        {
            POSITION: [8, 8, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    { size: 2.4, range: /*0.*/1 },
                    g.weak
                ]),
                TYPE: ["splitterBullet", { PERSISTS_AFTER_DEATH: true }],
                SHOOT_ON_DEATH: true
            }
        },
        {
            POSITION: [8, 8, 1, 0, 0, 30, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    { size: 2.4, range: /*0.*/1 },
                    g.weak
                ]),
                TYPE: ["splitterBullet", { PERSISTS_AFTER_DEATH: true }],
                SHOOT_ON_DEATH: true
            }
        },
        {
            POSITION: [8, 8, 1, 0, 0, -30, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    { size: 2.4, range: /*0.*/1 },
                    g.weak
                ]),
                TYPE: ["splitterBullet", { PERSISTS_AFTER_DEATH: true }],
                SHOOT_ON_DEATH: true
            }
        }
    ]
};

// 4TDM Score Tanks (optimize this!!!)
const averageMinionStats = {
    INDEPENDENT: true,
    HITS_OWN_TYPE: "hardWithBuffer",
    FACING_TYPE: "smoothToTarget",
    BODY: {
        SPEED: 1.8,
        ACCELERATION: 0.5
    },
    AI: { BLIND: true },
    CLEAR_ON_MASTER_UPGRADE: true,
    GIVE_KILL_MESSAGE: false,
    CONTROLLERS: [
        "mapAltToFire",
        "minion",
        "canRepel",
        "hangOutNearMaster"
    ],
    TURRETS: [] // for some reason DRAW_HEALTH and NAME will not work without this
};
export const average4tdmScoreOctoTank = {
    PARENT: "genericTank",
    NAME: "- (◉) 🛧 ĐZY ツ 〜 ⛵︎", // couldn't find the original plane and ship symbols
    DANGER: 7,
    ...averageMinionStats,
    FACING_TYPE: "spin",
    LABEL: "Octo Tank",
    GUNS: weaponArray([
        // Must be kept like this to preserve visual layering
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8,
                ANGLE: 45,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.spam]),
                TYPE: "bullet",
                AUTOFIRE: true
            }
        },
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.spam]),
                TYPE: "bullet",
                AUTOFIRE: true
            }
        }
    ], 4)
};
export const average4tdmScoreSpike = {
    PARENT: "genericSmasher",
    LABEL: "Spike",
    DANGER: 7,
    NAME: "",
    BODY: {
        DAMAGE: base.DAMAGE * 1.1,
        SPEED: base.SPEED
    },
    ...averageMinionStats,
    TURRETS: weaponArray([{
        TYPE: ["triangleHat_spin", { COLOR: "black" }],
        POSITION: { SIZE: 18 }
    }], 4)
};
export const average4tdmScoreCyclone = {
    PARENT: "genericTank",
    LABEL: "Cyclone",
    DANGER: 7,
    NAME: "[APS] Protect",
    ...averageMinionStats,
    FACING_TYPE: "spin",
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet",
                AUTOFIRE: true
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5,
                ANGLE: 30,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet",
                AUTOFIRE: true
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5,
                ANGLE: 60,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet",
                AUTOFIRE: true
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5,
                ANGLE: 90,
                DELAY: 0.75
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet",
                AUTOFIRE: true
            }
        }
    ], 3)
};
export const average4tdmScorePentaShot = {
    PARENT: "genericTank",
    LABEL: "Penta Shot",
    DANGER: 7,
    ...averageMinionStats,
    NAME: "<!k>",
    GUNS: [
        ...weaponMirror([{
            POSITION: {
                LENGTH: 16,
                WIDTH: 8,
                Y: 3,
                ANGLE: 30,
                DELAY: 2 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot]),
                TYPE: "bullet",
                AUTOFIRE: true
            }
        },
        {
            POSITION: {
                LENGTH: 19,
                WIDTH: 8,
                Y: 2,
                ANGLE: 15,
                DELAY: 1 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot]),
                TYPE: "bullet",
                AUTOFIRE: true
            }
        }]),
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot]),
                TYPE: "bullet",
                AUTOFIRE: true
            }
        }
    ]
};
export const averageL39HuntOctoTank = {
    PARENT: "average4tdmScoreOctoTank",
    NAME: "[L-39]",
    TURRETS: [] // need to reapply for it to work again
};
export const averageL39HuntSidewinder = {
    PARENT: "genericTank",
    LABEL: "Sidewinder",
    NAME: "[L-39]",
    DANGER: 7,
    BODY: {
        SPEED: 0.8 * base.SPEED,
        FOV: 1.3 * base.FOV
    },
    ...averageMinionStats,
    GUNS: [
        {
            POSITION: {
                LENGTH: 10,
                WIDTH: 11,
                ASPECT: -0.5,
                X: 14
            }
        },
        {
            POSITION: {
                LENGTH: 21,
                WIDTH: 12,
                ASPECT: -1.1
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.hunter, g.sidewinder]),
                TYPE: "snake",
                STAT_CALCULATOR: "sustained",
                AUTOFIRE: true
            }
        }
    ]
};
export const averageL39HuntMegaSmasher = {
    PARENT: "genericSmasher",
    LABEL: "Mega-Smasher",
    NAME: "Salt",
    BODY: {
        FOV: 1.1 * base.FOV,
        SPEED: 1.2 * base.SPEED,
        DENSITY: 4 * base.DENSITY
    },
    ...averageMinionStats,
    TURRETS: [
        {
            TYPE: ["hexagonHat_spin", { COLOR: "black" }],
            POSITION: { SIZE: 25 }
        }
    ]
};
export const averageL39HuntSeptaTrapper = {
    PARENT: "genericTank",
    LABEL: "Septa-Trapper",
    DANGER: 7,
    BODY: {
        SPEED: base.SPEED * 0.8
    },
    ...averageMinionStats,
    NAME: "[L-39]",
    HAS_NO_RECOIL: true,
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 7
            }
        },
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 7,
                ASPECT: 1.7,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.hexaTrapper]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap",
                AUTOFIRE: true
            }
        },
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 7,
                    ANGLE: 360 / 7,
                    DELAY: 1 / 3
                }
            },
            {
                POSITION: {
                    LENGTH: 3,
                    WIDTH: 7,
                    ASPECT: 1.7,
                    X: 15,
                    ANGLE: 360 / 7,
                    DELAY: 1 / 3
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.hexaTrapper]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap",
                    AUTOFIRE: true
                }
            },
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 7,
                    ANGLE: 360 / 7 * 2,
                    DELAY: 2 / 3
                }
            },
            {
                POSITION: {
                    LENGTH: 3,
                    WIDTH: 7,
                    ASPECT: 1.7,
                    X: 15,
                    ANGLE: 360 / 7 * 2,
                    DELAY: 2 / 3
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.hexaTrapper]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap",
                    AUTOFIRE: true
                }
            },
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 7,
                    ANGLE: 360 / 7 * 3,
                    DELAY: 1
                }
            },
            {
                POSITION: {
                    LENGTH: 3,
                    WIDTH: 7,
                    ASPECT: 1.7,
                    X: 15,
                    ANGLE: 360 / 7 * 3,
                    DELAY: 1
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.hexaTrapper]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap",
                    AUTOFIRE: true
                }
            }
        ], { delayOverflow: true })
    ]
};
export const averageL39HuntSurfer = {
    PARENT: "genericTank",
    LABEL: "Surfer",
    BODY: {
        DENSITY: 0.6 * base.DENSITY
    },
    ...averageMinionStats,
    DANGER: 7,
    NAME: "[L-39]",
    GUNS: [
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.triAngleFront]),
                TYPE: "bullet",
                LABEL: "Front",
                AUTOFIRE: true
            }
        },
        ...weaponMirror([{
            POSITION: {
                LENGTH: 7,
                WIDTH: 7.5,
                ASPECT: 0.6,
                X: 7,
                Y: 1,
                ANGLE: -90
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: ["swarm", { AI: { FARMER: true }, INDEPENDENT: true }],
                STAT_CALCULATOR: "swarm",
                AUTOFIRE: true
            }
        }]),
        ...weaponMirror({
            POSITION: {
                LENGTH: 16,
                WIDTH: 8,
                ANGLE: 150,
                DELAY: 0.1
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                TYPE: "bullet",
                LABEL: "Thruster",
                AUTOFIRE: true
            }
        })
    ]
};
