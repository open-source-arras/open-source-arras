import { combineStats, makeAuto, makeTurret, weaponArray, weaponMirror, skillSet } from "../facilitators.js";
import { base } from "../constants.js";
import * as g from "../gunvals.js";
import * as preset from "../presets.js";
import * as hats from "./hats.js";
import * as projectiles from "./projectiles.js";
import * as food from "./food.js";
import * as generics from "./generics.js";
import * as tanks from "./tanks/main.js";

// Radial Auto Guns
export const autoTankGun = makeTurret({
    GUNS: [
        {
            POSITION: [22, 10, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true, fov: 3 });
export const bigAutoTankGun = makeTurret({
    GUNS: [
        {
            POSITION: [22, 12, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, { damage: 1.05 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true, fov: 3 });
export const bansheegun = makeTurret({
    GUNS: [
        {
            POSITION: [26, 10, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, { reload: 1.5 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { limitFov: true, independent: true });
export const auto4gun = makeTurret({
    GUNS: [
        {
            POSITION: [16, 4, 1, 0, -3.5, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.twin, g.power, { speed: 0.7, maxSpeed: 0.7 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [16, 4, 1, 0, 3.5, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.twin, g.power, { speed: 0.7, maxSpeed: 0.7 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true });
export const bigauto4gun = makeTurret({
    GUNS: [
        {
            POSITION: [14, 5, 1, 0, -4.5, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.twin, g.twin, g.power, { reload: 2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [14, 5, 1, 0, 4.5, 0, 0.33],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.twin, g.twin, g.power, { reload: 2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [16, 5, 1, 0, 0, 0, 0.67],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.twin, g.twin, g.power, { reload: 2 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true, fov: 3 });
export const megaAutoTankGun = makeTurret({
    GUNS: [
        {
            POSITION: [22, 14, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true });
export const ultraAutoTankGun = makeTurret({
    GUNS: [
        {
            POSITION: [22, 19.5, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true });
export const sniper3gun = makeTurret({
    GUNS: [
        {
            POSITION: [27, 9, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.autoTurret, g.assassin]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [5, 9, -1.5, 8, 0, 0, 0]
        }
    ]
}, { canRepel: true, limitFov: true, fov: 5 });
export const architectGun = makeTurret({
    GUNS: [
        {
            POSITION: [20, 16, 1, 0, 0, 0, 0]
        },
        {
            POSITION: [2, 16, 1.1, 20, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.setTrap, g.flankGuard]),
                TYPE: "setTrap",
                STAT_CALCULATOR: "block"
            }
        }
    ]
}, { canRepel: true, forceOverride: true, fov: 3 });

// NPC turrets
export const trapTurret = makeTurret({
    GUNS: [
        {
            POSITION: [16, 14, 1, 0, 0, 0, 0]
        },
        {
            POSITION: [4, 14, 1.8, 16, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.lowPower, { shudder: 0.4, speed: 0.9, reload: 2 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
}, { limitFov: true, aiSettings: { SKYNET: true, FULL_VIEW: true, independent: true, extraStats: [] } });
export const megaTrapTurret = makeTurret({
    GUNS: [
        {
            POSITION: [16, 18, 1, 0, 0, 0, 0]
        },
        {
            POSITION: [4, 18, 1.8, 16, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.lowPower, { shudder: 0.4, speed: 0.9, reload: 2 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
}, { limitFov: true, aiSettings: { SKYNET: true, FULL_VIEW: true, independent: true, extraStats: [] } });
export const baseTrapTurret = makeTurret({
    GUNS: [
        {
            POSITION: [16, 14, 1, 0, 0, 0, 0]
        }, {
            POSITION: [4, 14, 1.8, 16, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.pounder, g.hexaTrapper, { reload: 1.3, size: 1.2, health: 1.35, damage: 1.4, speed: 0.9, shudder: 0.1 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap",
                AUTOFIRE: true
            }
        }
    ]
}, { independent: true, hasAI: false, extraStats: [] });
export const baseMechTurretTrap = makeAuto(generics.trap);
export const baseMechTurret = makeTurret({
    GUNS: [
        {
            POSITION: [14, 14, 1, 0, 0, 0, 0]
        }, {
            POSITION: [4, 12, 1, 15, 0, 0, 0]
        }, {
            POSITION: [4, 14, 1.8, 19, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.pounder, g.hexaTrapper, { reload: 1.3, size: 1.2, health: 1.35, damage: 1.4, speed: 0.9, shudder: 0.1 }]),
                TYPE: "baseMechTurretTrap",
                STAT_CALCULATOR: "trap",
                NO_LIMITATIONS: true,
                AUTOFIRE: true
            }
        }
    ]
}, { independent: true, hasAI: false, extraStats: [] });
export const terrestrialTrapTurret = makeTurret({
    GUNS: [
        {
            POSITION: [13, 14, 1, 0, 0, 0, 0]
        }, {
            POSITION: [4, 14, 1.8, 13, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.pounder, g.hexaTrapper, { reload: 1.3, size: 1.2, health: 1.35, damage: 1.4, speed: 0.9, shudder: 0.1 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap",
                AUTOFIRE: true
            }
        }
    ]
}, { independent: true, hasAI: false, extraStats: [] });
const shottrapTurretProperties = {
    SHOOT_SETTINGS: combineStats([g.trap, g.setTrap, g.shotgun, g.machineGun, { reload: 0.65, speed: 0.7, maxSpeed: 0.1, damage: 0.7, range: 0.5 }]),
    AUTOFIRE: true,
    TYPE: "shotTrapBox",
    STAT_CALCULATOR: "block"
};
export const shottrapTurret = makeTurret({
    GUNS: [{
        POSITION: [4, 1.5, 1, 11, -3, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [4, 2, 1, 11, 3, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [4, 1.5, 1, 13, 0, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [1, 2, 1, 11, 1, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [1, 2, 1, 12, -1, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [1, 1.5, 1, 11, 1, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [1, 2, 1, 13, -1, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [1, 2.5, 1, 13, 1, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [1, 2, 1, 13, 2, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [1, 2, 1, 13, -2, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [1, 2.5, 1, 13, -2, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [1, 2.5, 1, 13, 2, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [1, 2, 1, 13, -2, 0, 0], PROPERTIES: shottrapTurretProperties
    }, {
        POSITION: [16, 14, -1.4, 0, 0, 0, 0]
    }, {
        POSITION: [6, 14, 1.6, 16, 0, 0, 0], PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.trap, g.setTrap, g.shotgun, g.machineGun, { reload: 0.65 }, g.fake]),
            AUTOFIRE: true,
            TYPE: "bullet"
        }
    }]
}, { limitFov: true, aiSettings: { SKYNET: true, FULL_VIEW: true, independent: true, extraStats: [] } });
export const machineTripleTurret = {
    PARENT: "genericTank",
    LABEL: "Snowstorm",
    FACING_TYPE: ["spin", { speed: 0.06 }],
    INDEPENDENT: true,
    COLOR: "mirror",
    GUNS: weaponArray({
        POSITION: [12, 10, 1.4, 8, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.flankGuard]),
            TYPE: "bullet",
            AUTOFIRE: true
        }
    }, 3)
};
export const cycloneTurret = makeTurret(tanks.cyclone, { hasAI: false });
export const launcherTurret = makeTurret(tanks.launcher, { canRepel: true, limitFov: true, extraStats: [] });
export const skimmerTurret = makeTurret(tanks.skimmer, { canRepel: true, limitFov: true, extraStats: [], color: "mirror" });
export const hyperSkimmerTurret = makeTurret({
    GUNS: [
        {
            POSITION: {
                LENGTH: 10,
                WIDTH: 14,
                ASPECT: -0.5,
                X: 9
            }
        },
        {
            POSITION: {
                LENGTH: 17,
                WIDTH: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.artillery, g.artillery, g.skimmer]),
                TYPE: "hypermissile",
                STAT_CALCULATOR: "sustained"
            }
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [], color: "mirror" });
export const kronosSkimmerTurret = makeTurret({
    GUNS: [
        {
            POSITION: [8, 20, -0.25, 11, 0, 0, 0]
        }, {
            POSITION: [15, 18, -0.8, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.artillery, g.artillery, g.skimmer, { reload: 3, health: 1.7, damage: 1.4, resist: 1.2 }]),
                TYPE: "kronosMissile",
                NO_LIMITATIONS: true
            }
        }
    ]
}, { canRepel: true, limitFov: true, fov: 10, independent: true, color: "mirror", extraStats: [] });
export const autoSmasherLauncherTurret = makeTurret({
    GUNS: [
        {
            POSITION: [4, 12, 1.2, 16, 0, 0, 0]
        }, {
            POSITION: [18, 20, -0.7, 0, 0, 0, 1],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.artillery, g.artillery, g.skimmer, { reload: 3.1, health: 1.9, damage: 1.2, resist: 1.2, speed: 1.3, maxSpeed: 1.3, range: 2.5 }]),
                TYPE: "autoSmasherMissile",
                NO_LIMITATIONS: true
            }
        }
    ]
}, { canRepel: true, limitFov: true, fov: 10, independent: true, extraStats: [] });
export const twisterTurret = makeTurret(tanks.twister, { canRepel: true, limitFov: true, color: "mirror", extraStats: [{ speed: 1.3, maxSpeed: 1.3 }] });
export const hyperTwisterTurret = makeTurret({
    GUNS: [
        {
            POSITION: {
                LENGTH: 10,
                WIDTH: 13,
                ASPECT: -0.5,
                X: 9
            }
        },
        {
            POSITION: {
                LENGTH: 17,
                WIDTH: 14,
                ASPECT: -1.4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.artillery, g.artillery, g.skimmer, { speed: 0.6, reload: 4 / 3, shudder: 0.1 }]),
                TYPE: "hyperspinmissile",
                STAT_CALCULATOR: "sustained+lowspeed"
            }
        }
    ]
}, { canRepel: true, limitFov: true, color: "mirror", extraStats: [] });
export const rocketeerTurret = makeTurret({
    PARENT: "genericTank",
    LABEL: "Rocketeer",
    DANGER: 7,
    BODY: {
        FOV: 1.15 * base.FOV
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 19,
                WIDTH: 7.73,
                ASPECT: 1.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.launcher, g.rocketeer]),
                TYPE: "rocketeerMissile",
                STAT_CALCULATOR: "sustained"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 11,
                ASPECT: -1.5
            }
        }
    ]
}, { canRepel: true, limitFov: true });
export const boomerTurret = makeTurret(tanks.boomer, { canRepel: true, limitFov: true, color: "mirror", extraStats: [] });
export const ultraBoomerTurret = makeTurret({
    GUNS: [
        {
            POSITION: [5, 12, 1, 11, 0, 0, 0]
        },
        {
            POSITION: [6, 12, -1.5, 5, 0, 0, 0]
        },
        {
            POSITION: [2, 12, 1.3, 16, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.setTrap, g.boomerang, g.pounder, g.destroyer, { maxSpeed: 1.25, speed: 1.25 }]),
                TYPE: "boomerang",
                STAT_CALCULATOR: "block"
            }
        }
    ]
}, { canRepel: true, limitFov: true, color: "mirror", extraStats: [] });
export const triTrapGuardTurret = {
    PARENT: "genericTank",
    COLOR: "mirror",
    FACING_TYPE: ["spin", { independent: true }],
    GUNS: weaponArray([
        {
            POSITION: [17, 8, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard]),
                TYPE: "bullet"
            }
        }, {
            POSITION: [13, 8, 1, 0, 0, 60, 0]
        }, {
            POSITION: [4, 8, 1.7, 13, 0, 60, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ], 3)
};
export const eliteSpinnerCyclone = {
    PARENT: "genericTank",
    COLOR: "mirror",
    FACING_TYPE: ["spin", { speed: -0.1, independent: true }],
    GUNS: weaponArray([
        {
            POSITION: [15, 3.5, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [15, 3.5, 1, 0, 0, 30, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [15, 3.5, 1, 0, 0, 60, 0.25],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [15, 3.5, 1, 0, 0, 90, 0.75],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        }
    ], 3)
};
export const barricadeTurret = makeTurret(tanks.barricade, { aiSettings: { SKYNET: true, FULL_VIEW: true, independent: true, extraStats: [] } });
export const ultraBarricadeTurret = makeTurret({
    GUNS: [
        {
            POSITION: [24, 8, 1, 0, 0, 0, 0]
        },
        {
            POSITION: [4, 8, 1.3, 26, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.minigun, g.barricade]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: [4, 8, 1.3, 22, 0, 0, 1 / 4],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.minigun, g.barricade]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: [4, 8, 1.3, 18, 0, 0, 2 / 4],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.minigun, g.barricade]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: [4, 8, 1.3, 14, 0, 0, 3 / 4],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.minigun, g.barricade]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
}, { aiSettings: { SKYNET: true, FULL_VIEW: true, independent: true, extraStats: [] } });
export const artilleryTurret = makeTurret(tanks.artillery, { canRepel: true, limitFov: true, extraStats: [] });
export const nailgunTurret = makeTurret(tanks.nailgun, { canRepel: true, limitFov: true, extraStats: [] });
export const crowbarTurret = makeTurret({
    GUNS: [
        {
            POSITION: [37, 6.5, 1, 0, 0, 0, 0]
        }, {
            POSITION: [5, 8.5, -1.5, 8, 0, 0, 0]
        }
    ],
    TURRETS: [
        {
            POSITION: [6, 38, 0, 0, 360, 1],
            TYPE: ["autoTankGun", { GUN_STAT_SCALE: g.flankGuard, INDEPENDENT: true, HAS_NO_RECOIL: true }]
        }, {
            POSITION: [6, 28, 0, 0, 360, 1],
            TYPE: ["autoTankGun", { GUN_STAT_SCALE: g.flankGuard, INDEPENDENT: true, HAS_NO_RECOIL: true }]
        }, {
            POSITION: [6, 18, 0, 0, 360, 1],
            TYPE: ["autoTankGun", { GUN_STAT_SCALE: g.flankGuard, INDEPENDENT: true, HAS_NO_RECOIL: true }]
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const wrenchTurret = makeTurret({
    GUNS: [
        {
            POSITION: [67, 6.5, 1, 0, 0, 0, 0]
        }, {
            POSITION: [5, 8.5, -1.5, 8, 0, 0, 0]
        }
    ],
    TURRETS: [
        {
            POSITION: [6, 68, 0, 0, 360, 1],
            TYPE: ["autoTankGun", { GUN_STAT_SCALE: g.flankGuard, INDEPENDENT: true, HAS_NO_RECOIL: true }]
        }, {
            POSITION: [6, 58, 0, 0, 360, 1],
            TYPE: ["autoTankGun", { GUN_STAT_SCALE: g.flankGuard, INDEPENDENT: true, HAS_NO_RECOIL: true }]
        }, {
            POSITION: [6, 48, 0, 0, 360, 1],
            TYPE: ["autoTankGun", { GUN_STAT_SCALE: g.flankGuard, INDEPENDENT: true, HAS_NO_RECOIL: true }]
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const protoSwarmerTurret = makeTurret({
    GUNS: [
        {
            POSITION: [10, 14, -1.2, 5, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer, g.hive, { speed: 1.3, maxSpeed: 0.5, health: 1.3, range: 1.3 }]),
                TYPE: "protoHive"
            }
        }, {
            POSITION: [11, 12, 1, 5, 0, 0, 0]
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const hyperSwarmerTurret = makeTurret({
    GUNS: [
        {
            POSITION: [10, 14, -1.2, 5, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer, g.hive, { speed: 1.3, maxSpeed: 0.5, health: 1.3, range: 1.3 }]),
                TYPE: "hyperHive"
            }
        }, {
            POSITION: [11, 12, 1, 5, 0, 0, 0]
        }, {
            POSITION: [8, 8, 1, 5, 0, 0, 0]
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const swarmTurret = makeTurret({
    GUNS: [
        {
            POSITION: [7, 7.5, 0.6, 7, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: ["swarm", { AI: { FARMER: true }, INDEPENDENT: true }],
                STAT_CALCULATOR: "swarm"
            }
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const crasherSpawner = makeTurret({
    MAX_CHILDREN: 4,
    GUNS: [
        {
            POSITION: [6, 12, 1.2, 8, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.weak, g.weak, { health: 1.1 }]),
                TYPE: [
                    "drone",
                    {
                        LABEL: "Crasher",
                        DRAW_HEALTH: true
                    }
                ],
                SYNCS_SKILLS: true,
                AUTOFIRE: true,
                STAT_CALCULATOR: "drone"
            }
        }
    ]
}, { independent: true, aiSettings: { chase: true }, label: "Spawned", color: "pink" });
export const genghisLowerTurret = makeTurret({
    MAX_CHILDREN: 4,
    GUNS: [
        {
            POSITION: [7, 11, 0.6, 6, 0, 0, 0.5]
        }, {
            POSITION: [2, 12, 1, 13, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.spawner, { reload: 1.5, health: 2, damage: 2, range: 2 }]),
                TYPE: ["tinyMinion", { INDEPENDENT: true }],
                AUTOFIRE: true,
                SYNCS_SKILLS: true
            }
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const cruiserTurret = makeTurret(tanks.cruiser, { canRepel: true, limitFov: true });
export const carrierTurret = makeTurret(tanks.carrier, { canRepel: true, limitFov: true });
export const napoleonLowerTurret = makeTurret({
    GUNS: [
        {
            POSITION: [8, 8, 0.6, 6, 0, 30, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.bee, g.pounder]),
                TYPE: ["bee", { INDEPENDENT: true }],
                STAT_CALCULATOR: "swarm"
            }
        }, {
            POSITION: [8, 8, 0.6, 6, 0, -30, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.bee, g.pounder]),
                TYPE: ["bee", { INDEPENDENT: true }],
                STAT_CALCULATOR: "swarm"
            }
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const gunnerCruiserTurret = makeTurret({
    GUNS: [
        {
            POSITION: [4, 7.5, 0.6, 6, 4.5, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.battleship, { maxSpeed: 1.1 }]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }, {
            POSITION: [4, 7.5, 0.6, 6, -4.5, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.battleship, { maxSpeed: 1.1 }]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }, {
            POSITION: [16, 3, 1, 0, -3, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.twin, { health: 1.2, damage: 1.2, speed: 1.2, maxSpeed: 0.9 }]),
                TYPE: "bullet"
            }
        }, {
            POSITION: [16, 3, 1, 0, 3, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.twin, { health: 1.2, damage: 1.2, speed: 1.2, maxSpeed: 0.9 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true, independent: true, fov: 10, extraStats: [] });
export const juliusLowerTurret = makeTurret({
    MAX_CHILDREN: 3,
    GUNS: [
        {
            POSITION: [8.5, 11, 0.6, 6, 0, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { size: 0.8, health: 1.5, damage: 1.5, density: 1.2, maxSpeed: 0.8 }]),
                TYPE: "sorcererDrone",
                STAT_CALCULATOR: "drone"
            }
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const swarmerTurret = makeTurret(tanks.swarmer, { canRepel: true, limitFov: true, extraStats: [] });
export const basicTurret = makeTurret({
    GUNS: [
        {
            POSITION: [18, 8, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.autoTurret, g.pelleter, g.twin, g.power, { speed: 0.7, maxSpeed: 0.7 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const kronosTripletTurret = makeTurret({
    GUNS: [
        {
            POSITION: [18, 10, 1, 0, 5, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet]),
                TYPE: "bullet"
            }
        }, {
            POSITION: [18, 10, 1, 0, -5, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet]),
                TYPE: "bullet"
            }
        }, {
            POSITION: [21, 10, 1.2, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true, color: "mirror", extraStats: [] });
export const napoleonUpperTurretBullet = makeAuto(generics.bullet, "Auto-Bullet", { type: "bulletAutoTurret", size: 14, color: "veryLightGrey", angle: 0 });
export const napoleonUpperTurret = makeTurret({
    GUNS: [
        {
            POSITION: [12, 17, -0.6, 0, 0, 0, 0]
        }, {
            POSITION: [16, 12, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, { reload: 1.2, health: 1.2, damage: 1.2, speed: 0.93, maxSpeed: 0.93, range: 1.5 }]),
                TYPE: ["napoleonUpperTurretBullet", { COLOR: "veryLightGrey" }]
            }
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const gadgetGunTripleTurret = {
    PARENT: "genericTank",
    FACING_TYPE: ["spin", { speed: 0.06 }],
    INDEPENDENT: true,
    COLOR: "mirror",
    GUNS: weaponArray([{
        POSITION: [7.25, 12, 1.4, 12.75, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.flankGuard, g.single]),
            TYPE: "bullet",
            AUTOFIRE: true
        }
    },
    {
        POSITION: [11, 12, -1.2, 1.75, 0, 0, 0]
    }
    ], 3)
};

// Mounted Turrets
export const autoTurret = makeTurret({
    GUNS: [
        {
            POSITION: [22, 10, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, { recoil: 1.15 }, g.turret]),
                TYPE: "bullet"
            }
        }
    ]
}, { label: "Turret", fov: 0.8, extraStats: [] });
export const machineAutoTurret = makeTurret({
    GUNS: [
        {
            POSITION: [14, 11, 1.3, 8, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, { recoil: 1.15 }, g.turret, g.machineGun, { speed: 0.7, maxSpeed: 0.7 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { label: "Turret", fov: 0.8, extraStats: [] });
export const megaAutoTurret = makeTurret({
    GUNS: [
        {
            POSITION: [22, 14, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.pelleter, g.power, { recoil: 1.15 }, g.turret]),
                TYPE: "bullet"
            }
        }
    ]
}, { label: "Turret", fov: 0.8, extraStats: [] });
export const ultraAutoTurret = makeTurret({
    GUNS: [
        {
            POSITION: [22, 19.5, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer, g.pelleter, g.power, { recoil: 1.15 }, g.turret]),
                TYPE: "bullet"
            }
        }
    ]
}, { label: "Turret", fov: 0.8, extraStats: [] });
export const driveAutoTurret = { PARENT: "autoTurret", SHAPE: 4 };
export const swarmdriveAutoTurret = { PARENT: "autoTurret", SHAPE: 3 };
export const driveMegaAutoTurret = { PARENT: "megaAutoTurret", SHAPE: 4 };
export const stormAutoTurret = {
    PARENT: "autoTurret",
    SHAPE: 4,
    GUNS: [
        ...autoTurret.GUNS,
        ...hats.stormHat.GUNS
    ]
};
export const droneAutoTurret = makeTurret({
    GUNS: [
        {
            POSITION: [22, 10, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, { recoil: 1.15 }, g.turret, g.overdrive]),
                TYPE: "bullet"
            }
        }
    ]
}, { label: "Turret", fov: 0.8, extraStats: [] });
export const droneHybridTurret = makeTurret({
    GUNS: [
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 13,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, { size: 1.15 }]),
                TYPE: ["drone", { INDEPENDENT: true }],
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 3
            }
        }
    ]
}, { label: "Turret", fov: 0.8, extraStats: [] });
export const bulletAutoTurret = makeTurret({
    GUNS: [
        {
            POSITION: [22, 10, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.turret, { speed: 0.8, maxSpeed: 0.8, reload: 1.2, health: 1.4 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { label: "Turret", fov: 0.8, extraStats: [] });
export const autoSmasherTurret = makeTurret({
    GUNS: weaponMirror({
        POSITION: [20, 6, 1, 0, 5, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, { recoil: 1.15 }, g.turret, { speed: 1.2 }, g.machineGun, g.pounder, { reload: 0.75 }, { reload: 0.75 }]),
            TYPE: "bullet",
            STAT_CALCULATOR: "fixedReload"
        }
    }, { delayIncrement: 0.5 })
}, { label: "Turret", fov: 0.8, extraStats: [] });
export const pillboxTurret = makeTurret({
    HAS_NO_RECOIL: true,
    GUNS: [
        {
            POSITION: [22, 11, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minionGun, g.turret, g.power, g.autoTurret, { density: 0.1, speed: 0.5, range: 1.5 }]),
                TYPE: "bullet",
                WAIT_TO_CYCLE: true
            }
        }
    ]
}, { independent: true, extraStats: [] });
export const autoSmasherMissileTurret = makeTurret({
    HAS_NO_RECOIL: true,
    GUNS: [
        {
            POSITION: [19, 6, 1, 0, 4.5, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.pelleter, g.power, g.turret]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [19, 6, 1, 0, -4.5, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.pelleter, g.power, g.turret]),
                TYPE: "bullet"
            }
        }
    ]
}, { fov: 5, independent: true, aiSettings: { SKYNET: true, BLIND: true }, extraStats: [] });
export const legionaryTwin = makeTurret({
    GUNS: [
        {
            POSITION: [18, 7, 1, 0, 5, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.pelleter, g.power, g.turret, { reload: 0.85 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [18, 7, 1, 0, -5, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.pelleter, g.power, g.turret, { reload: 0.85 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { fov: 5, independent: true, extraStats: [] });
export const stormTurret = makeTurret({
    GUNS: weaponMirror({
        POSITION: {
            LENGTH: 9,
            WIDTH: 8.2,
            ASPECT: 0.6,
            X: 5,
            ANGLE: 90
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.swarm]),
            TYPE: "swarm",
            STAT_CALCULATOR: "swarm"
        }
    })
}, { label: "Storm Turret", fov: 0.8, extraStats: [] });
export const vortexTurret = makeTurret({
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 9,
            WIDTH: 8.2,
            ASPECT: 0.6,
            X: 5
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.swarm]),
            TYPE: "swarm",
            STAT_CALCULATOR: "swarm"
        }
    }, 4)
}, { label: "Vortex Turret", fov: 0.8, extraStats: [] });
export const aeronautMissileTurret = {
    SHAPE: 1,
    FACING_TYPE: ["spin", { speed: 0.2 }],
    GUNS: projectiles.spinmissile.GUNS
};

// Healer turrets
export const sanctuaryHealer = {
    PARENT: "genericTank",
    LABEL: "",
    COLOR: "grey",
    BODY: {
        FOV: base.FOV * 1.2
    },
    FACING_TYPE: ["spin", { speed: -0.05 }],
    TURRETS: [{
        POSITION: { SIZE: 13, LAYER: 1 },
        TYPE: ["healerHat", { FACING_TYPE: ["noFacing", { angle: Math.PI / 2 }] }]
    }]
};
export const medkitTurret = {
    PARENT: "genericTank",
    LABEL: "",
    COLOR: "grey",
    HAS_NO_RECOIL: true,
    FACING_TYPE: ["spin", { speed: 0.23 }],
    TURRETS: [
        {
            POSITION: [13, 0, 0, 0, 360, 1],
            TYPE: "healerHat"
        }
    ],
    GUNS: weaponArray({
        POSITION: [17, 11, 1, 0, 0, 90, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.healer, g.minionGun, g.turret, g.power, g.autoTurret, { density: 0.1, reload: 0.5 }]),
            TYPE: "healerBullet",
            AUTOFIRE: true
        }
    }, 2)
};

// RCS (for space)
export const rcs = {
    PARENT: "genericTank",
    LABEL: "RCS Thruster",
    INDEPENDENT: true,
    CONTROLLERS: ["rcs"],
    GUNS: [
        {
            POSITION: [18, 10, 1.3, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, { size: 1.3, reload: 0.1, spray: 2, damage: 0, range: 0.05 }]),
                TYPE: "bullet",
                BULLET_STATS: skillSet({
                    rld: 0,
                    pen: 0,
                    str: 0,
                    dam: 0,
                    spd: 0,
                    shi: 0,
                    atk: 0,
                    hlt: 0,
                    rgn: 0,
                    mob: 0
                })
            }
        }
    ]
};

// Miscellaneous
export const baseSwarmTurret = makeTurret({
    GUNS: [
        {
            POSITION: [5, 4.5, 0.6, 7, 2, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.baseProtector, { speed: 0.5 }]),
                TYPE: "baseSwarmTurret_swarm",
                STAT_CALCULATOR: "swarm"
            }
        },
        {
            POSITION: [5, 4.5, 0.6, 7, -2, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.baseProtector, { speed: 0.5 }]),
                TYPE: "baseSwarmTurret_swarm",
                STAT_CALCULATOR: "swarm"
            }
        },
        {
            POSITION: [5, 4.5, 0.6, 7.5, 0, 0, 0.75],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.baseProtector, { speed: 0.4 }]),
                TYPE: "baseSwarmTurret_swarm"
            }
        }
    ]
}, { label: "Protector", independent: true, fov: 0.8, aiSettings: { NO_LEAD: true, CHASE: true, IGNORE_SHAPES: true } });
export const antiTankMachineGunArm = {
    PARENT: "genericTank",
    COLOR: "grey",
    CONTROLLERS: ["mapTargetToGoal"],
    SKILL_CAP: Array(10).fill(15),
    SKILL: Array(10).fill(15),
    GUNS: [
        {
            POSITION: { LENGTH: 15, WIDTH: 3.0000001192092896, X: -6.556708751634699e-8, Y: 1.5000000596046434, ANGLE: 0 },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.op, { reload: 0.5, health: 100, damage: 100, recoil: 0, spray: 0.1, speed: 2, maxSpeed: 2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: { LENGTH: 15, WIDTH: 3.0000001192092896, X: -6.556708770004402e-8, Y: -1.5000000596046434, ANGLE: 0 },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.op, { reload: 0.5, health: 100, damage: 100, recoil: 0, spray: 0.1, speed: 2, maxSpeed: 2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: { LENGTH: 17.000000476837158, WIDTH: 3.0000001192092896, X: 0, Y: 0, ANGLE: 0 },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.op, { reload: 0.5, health: 100, damage: 100, recoil: 0, spray: 0.1, speed: 2, maxSpeed: 2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: { LENGTH: 5, WIDTH: 6.000000238418579, ASPECT: -1.600000023841858, X: 7.5, Y: -4.592425496802574e-16, ANGLE: 0 }
        }
    ]
};
export const cxATMGArm = {
    PARENT: "genericTank",
    COLOR: food.cube.COLOR,
    SHAPE: preset.shape.flatCube,
    SKILL_CAP: Array(10).fill(15),
    SKILL: Array(10).fill(15),
    GUNS: [
        {
            POSITION: [15, 2.5, 1, 0, 2, 0, 0.2],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, { reload: 0.5 }]),
                TYPE: "cxATMGBullet"
            }
        },
        {
            POSITION: [15, 2.5, 1, 0, -2, 0, 0.2],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, { reload: 0.5 }]),
                TYPE: "cxATMGBullet"
            }
        },
        {
            POSITION: [1, 2.5, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, { reload: 0.5 }]),
                TYPE: "cxATMGBullet"
            }
        },
        {
            POSITION: [16.5, 3.5, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, { reload: 0.5 }]),
                TYPE: "cxATMGBullet"
            }
        },
        {
            POSITION: [5.5, 6.5, -1.8, 6.5, 0, 0, 0]
        }
    ]
};
export const flagshipTurret = {
    MAX_CHILDREN: 16,
    SHAPE: 8,
    INDEPENDENT: true,
    GUNS: [
        { // DRONES
            POSITION: [12, 7, 1.2, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.mothership]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: [12, 7, 1.2, 0, 0, 90, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.mothership]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: [12, 7, 1.2, 0, 0, 180, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.mothership]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: [12, 7, 1.2, 0, 0, -90, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.mothership]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        },
        {  // MINIONS
            POSITION: [2.5, 5, 1, 10.5, 0, 45, 0.5]
        },
        {
            POSITION: [1, 7, 1, 13, 0, 45, 0.5],
            PROPERTIES: {
                MAX_CHILDREN: 4,
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
                TYPE: "minion",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: [3.5, 7, 1, 8, 0, 45, 0.5]
        },
        {
            POSITION: [2.5, 5, 1, 10.5, 0, -45, 0.5]
        },
        {
            POSITION: [1, 7, 1, 13, 0, -45, 0.5],
            PROPERTIES: {
                MAX_CHILDREN: 4,
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
                TYPE: "minion",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: [3.5, 7, 1, 8, 0, -45, 0.5]
        },
        {
            POSITION: [2.5, 5, 1, 10.5, 0, 135, 0.5]
        },
        {
            POSITION: [1, 7, 1, 13, 0, 135, 0.5],
            PROPERTIES: {
                MAX_CHILDREN: 4,
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
                TYPE: "minion",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: [3.5, 7, 1, 8, 0, 135, 0.5]
        },
        {
            POSITION: [2.5, 5, 1, 10.5, 0, -135, 0.5]
        },
        {
            POSITION: [1, 7, 1, 13, 0, -135, 0.5],
            PROPERTIES: {
                MAX_CHILDREN: 4,
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
                TYPE: "minion",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: [3.5, 7, 1, 8, 0, -135, 0.5]
        }
    ]
};
export const tracker3gun = makeTurret({
    GUNS: [
        {
            POSITION: [24, 10, 1, 0, 0, 0, 0]
        },
        {
            POSITION: [12, 10, -2, 20, 0, 0, 0]
        }
    ]
}, { canRepel: true, limitFov: true, fov: 3, independent: true, color: "#1AFF00" });

// FLAIL!!!
export const flailBallSpike = {
    PARENT: "genericTank",
    COLOR: "black",
    SHAPE: 6,
    INDEPENDENT: true
};
export const flailBall = {
    PARENT: "genericTank",
    COLOR: "grey",
    HITS_OWN_TYPE: "hard",
    INDEPENDENT: true,
    TURRETS: [{
        POSITION: [21.5, 0, 0, 0, 360, 0],
        TYPE: "flailBallSpike"
    }],
    GUNS: [
        {
            POSITION: { WIDTH: 10, LENGTH: -10 },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, {
                    range: 0.1,
                    speed: 0,
                    maxSpeed: 0,
                    recoil: 0,
                    reload: 0.1,
                    damage: 4,
                    size: 2,
                    health: 1
                }]),
                TYPE: ["bullet", {
                    ALPHA: 0,
                    ON: [{
                        event: "tick",
                        handler: ({ body }) => {
                            body.DAMAGE -= 1;
                            body.SIZE -= 0.6;
                            if (body.SIZE < 1) {
                                body.kill();
                            }
                        }
                    }]
                }],
                AUTOFIRE: true,
                BORDERLESS: true,
                DRAW_FILL: false
            }
        }
    ]
};
export const flailBolt1 = {
    PARENT: "genericTank",
    COLOR: "grey",
    INDEPENDENT: true,
    GUNS: [{
        POSITION: [40, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [48, 56, 0, 0, 360, 1],
        TYPE: "flailBall"
    }]
};
export const flailBolt2 = {
    PARENT: "genericTank",
    COLOR: "grey",
    INDEPENDENT: true,
    GUNS: [{
        POSITION: [30, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [20, 36, 0, 0, 360, 1],
        TYPE: "flailBolt1"
    }]
};
export const flailBolt3 = {
    PARENT: "genericTank",
    COLOR: "grey",
    GUNS: [{
        POSITION: [30, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [20, 36, 0, 0, 360, 1],
        TYPE: "flailBolt2"
    }]
};

export const maceBallSpike = {
    PARENT: "genericTank",
    COLOR: "black",
    SHAPE: 3,
    INDEPENDENT: true
};
export const maceBall = {
    PARENT: "genericTank",
    COLOR: "grey",
    HITS_OWN_TYPE: "hard",
    INDEPENDENT: true,
    TURRETS: [{
        POSITION: [21.5, 0, 0, 0, 360, 0],
        TYPE: ["maceBallSpike", { SHAPE: 3 }]
    }],
    GUNS: [
        {
            POSITION: { WIDTH: 10, LENGTH: -10 },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, {
                    range: 0.1,
                    speed: 0,
                    maxSpeed: 0,
                    recoil: 0,
                    reload: 0.1,
                    damage: 4,
                    size: 2,
                    health: 1
                }]),
                TYPE: ["bullet", {
                    ALPHA: 0,
                    ON: [{
                        event: "tick",
                        handler: ({ body }) => {
                            body.DAMAGE -= 1;
                            body.SIZE -= 0.6;
                            if (body.SIZE < 1) {
                                body.kill();
                            }
                        }
                    }]
                }],
                AUTOFIRE: true,
                BORDERLESS: true,
                DRAW_FILL: false
            }
        }
    ]
};
export const maceBolt1 = {
    PARENT: "genericTank",
    COLOR: "grey",
    INDEPENDENT: true,
    GUNS: [{
        POSITION: [48, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [76, 56, 0, 0, 190, 1],
        TYPE: "maceBall"
    }]
};
export const maceBolt2 = {
    PARENT: "genericTank",
    COLOR: "grey",
    INDEPENDENT: true,
    GUNS: [{
        POSITION: [24, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [20, 28, 0, 0, 190, 1],
        TYPE: "maceBolt1"
    }
    ]
};
export const maceBolt3 = {
    PARENT: "genericTank",
    COLOR: "grey",
    GUNS: [{
        POSITION: [24, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [20, 28, 0, 0, 190, 1],
        TYPE: "maceBolt2"
    }]
};

export const mamaBolt1 = {
    PARENT: "genericTank",
    COLOR: "grey",
    INDEPENDENT: true,
    GUNS: [{
        POSITION: [48, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [104, 56, 0, 0, 190, 1],
        TYPE: "maceBall"
    }
    ]
};
export const mamaBolt2 = {
    PARENT: "genericTank",
    COLOR: "grey",
    INDEPENDENT: true,
    GUNS: [{
        POSITION: [18, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [20, 20, 0, 0, 190, 1],
        TYPE: "mamaBolt1"
    }
    ]
};
export const mamaBolt3 = {
    PARENT: "genericTank",
    COLOR: "grey",
    INDEPENDENT: true,
    GUNS: [{
        POSITION: [18, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [20, 20, 0, 0, 190, 1],
        TYPE: "mamaBolt2"
    }
    ]
};

export const ihdtiBall = {
    PARENT: "genericTank",
    COLOR: "grey",
    HITS_OWN_TYPE: "hard",
    INDEPENDENT: true,
    TURRETS: [{
        POSITION: [21.5, 0, 0, 0, 360, 0],
        TYPE: "maceBallSpike"
    }, {
        POSITION: [21.5, 0, 0, 180, 360, 0],
        TYPE: "maceBallSpike"
    }],
    GUNS: [
        {
            POSITION: { WIDTH: 10, LENGTH: -10 },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, {
                    range: 0.1,
                    speed: 0,
                    maxSpeed: 0,
                    recoil: 0,
                    reload: 0.1,
                    damage: 6,
                    size: 2,
                    health: 1
                }]),
                TYPE: ["bullet", {
                    ALPHA: 0,
                    ON: [{
                        event: "tick",
                        handler: ({ body }) => {
                            body.DAMAGE -= 1;
                            body.SIZE -= 0.6;
                            if (body.SIZE < 1) {
                                body.kill();
                            }
                        }
                    }]
                }],
                AUTOFIRE: true,
                BORDERLESS: true,
                DRAW_FILL: false
            }
        }
    ]
};
export const ihdtiBolt1 = {
    PARENT: "genericTank",
    COLOR: "grey",
    INDEPENDENT: true,
    GUNS: [{
        POSITION: [48, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [76, 56, 0, 0, 190, 1],
        TYPE: "ihdtiBall"
    }
    ]
};
export const ihdtiBolt2 = {
    PARENT: "genericTank",
    COLOR: "grey",
    INDEPENDENT: true,
    GUNS: [{
        POSITION: [24, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [20, 28, 0, 0, 190, 1],
        TYPE: "ihdtiBolt1"
    }
    ]
};
export const ihdtiBolt3 = {
    PARENT: "genericTank",
    COLOR: "grey",
    GUNS: [{
        POSITION: [24, 5, 1, 8, 0, 0, 0]
    }],
    TURRETS: [{
        POSITION: [20, 28, 0, 0, 190, 1],
        TYPE: "ihdtiBolt2"
    }
    ]
};

// thing for later
export const crowbarTurretTank = {
    PARENT: "genericTank",
    LABEL: "",
    CONTROLLERS: ["onlyAcceptInArc", "nearestDifferentMaster"],
    COLOR: "grey",
    INDEPENDENT: true,
    BODY: {
        FOV: 1
    },
    GUNS: [
        {
            POSITION: [24, 11, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.autoTurret, { recoil: 0, damage: 0.91 }]),
                TYPE: "bullet"
            }
        }
    ]
};

// Arras celestial leaks
export const desmosTurret = makeTurret(tanks.desmos, { canRepel: true, limitFov: true, extraStats: [] });
export const undertowTurret = makeTurret(tanks.undertow, { canRepel: true, limitFov: true, extraStats: [] });
export const forkTurret = makeTurret(tanks.fork, { canRepel: true, limitFov: true, extraStats: [] });
export const destroyerTurret = makeTurret(tanks.destroyer, { canRepel: true, limitFov: true, extraStats: [] });
export const rifleTurret = makeTurret(tanks.rifle, { canRepel: true, limitFov: true, extraStats: [] });
export const streamlinerTurret = makeTurret(tanks.streamliner, { canRepel: true, limitFov: true, extraStats: [] });
export const gunnerTurret = makeTurret(tanks.gunner, { canRepel: true, limitFov: true, extraStats: [] });
export const singleTurret = makeTurret(tanks.single, { canRepel: true, limitFov: true, extraStats: [] });
export const sprayerTurret = makeTurret(tanks.sprayer, { canRepel: true, limitFov: true, extraStats: [] });
export const crossbowTurret = makeTurret(tanks.crossbow, { canRepel: true, limitFov: true, extraStats: [] });
export const machineGunTurret = makeTurret(tanks.machineGun, { canRepel: true, limitFov: true, extraStats: [] });
export const tripleShotTurret = makeTurret(tanks.tripleShot, { canRepel: true, limitFov: true, extraStats: [] });
export const constructorTurret = makeTurret(tanks.construct, { canRepel: true, limitFov: true, extraStats: [] });
export const musketTurret = makeTurret(tanks.musket, { canRepel: true, limitFov: true, extraStats: [] });
export const builderTurret = makeTurret(tanks.builder, { canRepel: true, limitFov: true, extraStats: [] });
export const trapperTurret = makeTurret(tanks.trapper, { canRepel: true, limitFov: true, extraStats: [] });
export const spreadshotTurret = makeTurret(tanks.spreadshot, { canRepel: true, limitFov: true, extraStats: [] });
export const minigunTurret = makeTurret(tanks.minigun, { canRepel: true, limitFov: true, extraStats: [] });
export const rangerTurret = makeTurret(tanks.ranger, { canRepel: true, limitFov: true, extraStats: [] });
export const sniperTurret = makeTurret(tanks.sniper, { canRepel: true, limitFov: true, extraStats: [] });
export const pentaShotTurret = makeTurret(tanks.pentaShot, { canRepel: true, limitFov: true, extraStats: [] });
export const dualTurret = makeTurret(tanks.dual, { canRepel: true, limitFov: true, extraStats: [] });
export const predatorTurret = makeTurret(tanks.predator, { canRepel: true, limitFov: true, extraStats: [] });
export const fieldGunTurret = makeTurret(tanks.fieldGun, { canRepel: true, limitFov: true, extraStats: [] });
export const beekeeperTurret = makeTurret(tanks.beekeeper, { canRepel: true, limitFov: true, extraStats: [] });
export const annihilatorTurret = makeTurret(tanks.annihilator, { canRepel: true, limitFov: true, extraStats: [] });
export const mortarTurret = makeTurret(tanks.mortar, { canRepel: true, limitFov: true, extraStats: [] });
export const ordnanceTurret = makeTurret(tanks.ordnance, { canRepel: true, limitFov: true, extraStats: [] });
export const focalTurret = makeTurret(tanks.focal, { canRepel: true, limitFov: true, extraStats: [] });
export const hunterTurret = makeTurret(tanks.hunter, { canRepel: true, limitFov: true, extraStats: [] });
export const tripletTurret = makeTurret(tanks.triplet, { canRepel: true, limitFov: true, extraStats: [] });
export const heavyTurret = makeTurret({
    GUNS: [
        {
            POSITION: [19, 9, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.single, g.pounder, g.destroyer, g.annihilator]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [5.5, 9, -1.8, 6.5, 0, 0, 0]
        }
    ]
}, { canRepel: true, limitFov: true, color: "grey", extraStats: [{ health: 1.1, damage: 1.1 }] });
export const engineerTurret = makeTurret({
    GUNS: [
        {
            POSITION: [5, 11, 1, 10.5, 0, 0, 0]
        },
        {
            POSITION: [3, 14, 1, 15.5, 0, 0, 0]
        },
        {
            POSITION: [2, 14, 1.3, 18, 0, 0, 0],
            PROPERTIES: {
                MAX_CHILDREN: 6,
                SHOOT_SETTINGS: combineStats([g.trap, g.setTrap]),
                TYPE: "pillbox",
                NO_LIMITATIONS: true,
                SYNCS_SKILLS: true,
                DESTROY_OLDEST_CHILD: true,
                STAT_CALCULATOR: "block"
            }
        },
        {
            POSITION: [4, 14, 1, 8, 0, 0, 0]
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const warkTurret = makeTurret({
    GUNS: weaponMirror([
        {
            POSITION: [14, 7, 1, 0, -5.5, -5, 0]
        },
        {
            POSITION: [3, 8, 1.5, 14, -5.5, -5, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.twin]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ], { delayIncrement: 0.5 })
}, { canRepel: true, limitFov: true, extraStats: [] });
export const ullrLowerTurret = makeTurret({
    GUNS: weaponMirror([
        {
            POSITION: [4.5, 6, 1, 10.5, -5.5, 0, 0]
        },
        {
            POSITION: [1, 8, 1, 15, -5.5, 0, 0],
            PROPERTIES: {
                MAX_CHILDREN: 4,
                SHOOT_SETTINGS: combineStats([g.swarm, g.spawner, { size: 1.2, reload: 1.5 }]),
                TYPE: "minion",
                STAT_CALCULATOR: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true
            }
        },
        {
            POSITION: [11.5, 8, 1, 0, -5.5, 0, 0]
        }
    ], { delayIncrement: 0.5 })
}, { canRepel: true, limitFov: true, extraStats: [] });
export const isisLowerTurret = makeTurret({
    GUNS: [
        {
            POSITION: [20, 12, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.hunter, g.hunterSecondary, g.pounder, g.destroyer]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [16.5, 16, 1, 0, 0, 0, 0.25],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.hunter, g.pounder, g.destroyer]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const blunderbussTurret = makeTurret({
    GUNS: [
        {
            POSITION: [13, 4, 1, 0, -3, -9, 0.3],
            PROPERTIES: {
                TYPE: "bullet",
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    g.sniper,
                    g.rifle,
                    g.blunderbuss
                ])
            }
        },
        {
            POSITION: [15, 4, 1, 0, -2.5, -6, 0.2],
            PROPERTIES: {
                TYPE: "bullet",
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    g.sniper,
                    g.rifle,
                    g.blunderbuss
                ])
            }
        },
        {
            POSITION: [16, 4, 1, 0, -2, -3, 0.1],
            PROPERTIES: {
                TYPE: "bullet",
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    g.sniper,
                    g.rifle,
                    g.blunderbuss
                ])
            }
        },
        {
            POSITION: [13, 4, 1, 0, 3, 9, 0.3],
            PROPERTIES: {
                TYPE: "bullet",
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    g.sniper,
                    g.rifle,
                    g.blunderbuss
                ])
            }
        },
        {
            POSITION: [15, 4, 1, 0, 2.5, 6, 0.2],
            PROPERTIES: {
                TYPE: "bullet",
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    g.sniper,
                    g.rifle,
                    g.blunderbuss
                ])
            }
        },
        {
            POSITION: [16, 4, 1, 0, 2, 3, 0.1],
            PROPERTIES: {
                TYPE: "bullet",
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    g.sniper,
                    g.rifle,
                    g.blunderbuss
                ])
            }
        },
        {
            POSITION: [25, 7, 1, 0, 0, 0, 0],
            PROPERTIES: {
                TYPE: "bullet",
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle])
            }
        },
        {
            POSITION: [14, 10.5, 1, 0, 0, 0, 0]
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const bentBuilderTurret = makeTurret({
    GUNS: weaponMirror([
        {
            POSITION: [16, 11, 1, 0, -2, -35, 0]
        },
        {
            POSITION: [2, 11, 1.1, 16, -2, -35, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.setTrap, g.twin]),
                TYPE: "setTrap",
                STAT_CALCULATOR: "block"
            }
        }
    ], { delayIncrement: 0.5 })
}, { canRepel: true, limitFov: true, extraStats: [] });
export const volleyTurret = makeTurret({
    GUNS: [
        {
            POSITION: [12, 5.5, 1, 0, 7.25, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.06, health: 1.15 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [12, 5.5, 1, 0, -7.25, 0, 0.75],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.06, health: 1.15 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [16, 5.5, 1, 0, 3.75, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.06, health: 1.15 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [16, 5.5, 1, 0, -3.75, 0, 0.25],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });
export const rimflakTurret = makeTurret({
    GUNS: [
        {
            POSITION: [7, 7.5, 1, 0, 0, 0, 0]
        },
        {
            POSITION: [12, 3.5, 1, 0, 7.25, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [12, 3.5, 1, 0, -7.25, 0, 0.75],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [16, 3.5, 1, 0, 3.75, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2, reload: 0.91 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [16, 3.5, 1, 0, -3.75, 0, 0.25],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2, reload: 0.91 }]),
                TYPE: "bullet"
            }
        }
    ]
}, { canRepel: true, limitFov: true, extraStats: [] });

// LAMG
export const lamgSpinnerTurret = {
    PARENT: "genericTank",
    FACING_TYPE: ["spinOnFire", { speed: 0.5 }],
    LABEL: "Spinner Turret",
    COLOR: "grey",
    GUNS: weaponArray({
        POSITION: [15, 3.5, 1, 0, 0, 0, 0]
    }, 10)
};

// i
export const eyeTurret = {
    PARENT: "genericEntity",
    COLOR: "pureBlack",
    SHAPE: [[0.7222222089767456, 0], [0.7044034600257874, 0.1604112833738327], [0.6533481478691101, 0.31666800379753113], [0.5757527351379395, 0.4647231698036194], [0.48120468854904175, 0.6007422804832458], [0.38019800186157227, 0.7212024331092834], [0.28201842308044434, 0.8229838609695435], [0.19297508895397186, 0.9034504294395447], [0.11537414789199829, 0.9605181217193604], [0.047459136694669724, 0.9927088618278503], [-0.015680737793445587, 0.999189019203186], [-0.0804554671049118, 0.9797906279563904], [-0.15276512503623962, 0.9350162148475647], [-0.2361111044883728, 0.8660253882408142], [-0.3302743136882782, 0.7746049761772156], [-0.4308764636516571, 0.6631226539611816], [-0.5299378037452698, 0.5344658493995667], [-0.6173150539398193, 0.3919666111469269], [-0.6826998591423035, 0.23931565880775452], [-0.7177289724349976, 0.08046656847000122], [-0.7177289724349976, -0.08046656847000122], [-0.6826998591423035, -0.23931565880775452], [-0.6173150539398193, -0.3919666111469269], [-0.5299378037452698, -0.5344658493995667], [-0.4308764636516571, -0.6631226539611816], [-0.3302743136882782, -0.7746049761772156], [-0.2361111044883728, -0.8660253882408142], [-0.15276512503623962, -0.9350162148475647], [-0.0804554671049118, -0.9797906279563904], [-0.015680737793445587, -0.999189019203186], [0.047459136694669724, -0.9927088618278503], [0.11537414789199829, -0.9605181217193604], [0.19297508895397186, -0.9034504294395447], [0.28201842308044434, -0.8229838609695435], [0.38019800186157227, -0.7212024331092834], [0.48120468854904175, -0.6007422804832458], [0.5757527351379395, -0.4647231698036194], [0.6533481478691101, -0.31666800379753113], [0.7044034600257874, -0.1604112833738327]],
    TURRETS: [
        {
            POSITION: [12.3, 0, 0, 0, 360, 1],
            TYPE: ["whiteEyeturret", { COLOR: "pureWhite" }]
        }
    ]
};
export const hwEye = {
    PARENT: "spectator",
    COLOR: "red",
    DRAW_FILL: false,
    BORDERLESS: true,
    LAYER: 12,
    ALPHA: 0.3,
    LABEL: "",
    TURRETS: [
        {
            POSITION: [45, 0, 0, 0, 360, 0],
            TYPE: ["eyeShape", { COLOR: "pureWhite" }]
        },
        {
            POSITION: [20, 0, 0, 0, 360, 1],
            TYPE: ["genericEntity", {
                COLOR: "red",
                BODY: {
                    FOV: 0.5
                },
                AI: { IGNORE_SHAPES: true, CHASE: true },
                CONTROLLERS: [["nearestDifferentMaster", { lockThroughWalls: true }]],
                TURRETS: [
                    {
                        POSITION: [12, 2.5, 0, 0, 360, 1],
                        TYPE: ["genericEntity", {
                            COLOR: "pureBlack"
                        }]
                    }
                ]
            }]
        }
    ]
};
