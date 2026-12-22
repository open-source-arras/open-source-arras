import { combineStats, makeAuto, weaponArray, makeTurret } from "../../facilitators.js";
import { smshskl, base } from "../../constants.js";
import * as g from "../../gunvals.js";
import { TEAM_ROOM } from "../../../../loaders/global.js";
import * as generics from "../generics.js";
// import { appendFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import { join } from "path";

// some bullshit because rendering the file out rn is not what we need
function appendFileSync(a, b) {
    if (Math.random() == 22) {
        console.log(a, b);
    }
}
function writeFileSync(a, b) {
    if (Math.random() == 22) {
        console.log(a, b);
    }
}

const dreadnoughtBody = {
    SPEED: base.SPEED * 0.6,
    HEALTH: base.HEALTH * 4,
    DAMAGE: base.DAMAGE * 2.5,
    SHIELD: base.SHIELD * 2.5,
    FOV: base.FOV * 1.25,
    DENSITY: base.DENSITY * 6,
    REGEN: base.REGEN
};
const dreadv1Generic = {
    damage: 1.35,
    range: 0.8,
    recoil: 0
};
const dreadv1Sniper = {
    speed: 1.07,
    maxSpeed: 1.07,
    health: 1.2,
    damage: 1.1,
    reload: 1.13,
    density: 1.8,
    pen: 1.05,
    resist: 1.2,
    range: 0.8
};
const dreadv1Slow = {
    health: 1.3,
    damage: 1.25,
    resist: 1.1,
    speed: 0.65,
    maxSpeed: 0.65
};
const dreadv1Drone = {
    health: 1.1,
    speed: 0.77,
    maxSpeed: 0.77,
    reload: 1.65,
    size: 1.2,
    recoil: 0
};
const dreadv1Trap = {
    range: 1.3,
    shudder: 0.2,
    speed: 0.95,
    reload: 2.8,
    damage: 1.45,
    health: 1.35,
    resist: 1.1,
    size: 1.25
};

// Set the below variable to true to disable the level requirements for upgrading.
// TODO: Make convar
const free_upgrades = true;

// Map elements
function portalRings(color = "#1c3766") {
    return [
        {
            POSITION: [22, 0, 0, 0, 1],
            TYPE: ["portalRing1_dreadsV1", { COLOR: color }]
        }, {
            POSITION: [20.5, 0, 0, -45, 1],
            TYPE: ["portalRing2_dreadsV1", { COLOR: color }]
        }, {
            POSITION: [20.5, 0, 0, 135, 1],
            TYPE: ["portalRing3_dreadsV1", { COLOR: color }]
        }, {
            POSITION: [21.2, 0, 0, 0, 1],
            TYPE: ["portalRing4_dreadsV1", { COLOR: color }]
        }
    ];
}
export const portalRing1_dreadsV1 = {
    REFERENCE_KEY: "portalRing1_dreadsV1",
    SHAPE: "M -1 0 A 1 1 90 0 0 1 0 L 0.7 0 A 0.7 0.7 90 0 1 -0.7 0 Z M -1 0 A 1 1 90 0 1 1 0 L 0.7 0 A 0.7 0.7 90 0 0 -0.7 0 Z",
    COLOR: "#1c3766",
    BORDERLESS: true
};
export const portalRing2_dreadsV1 = {
    REFERENCE_KEY: "portalRing2_dreadsV1",
    SHAPE: "M -0.707 0.707 A 1 1 0 0 1 -0.707 -0.707 A 1 1.225 0 0 0 -0.707 0.707 Z",
    COLOR: { BASE: "#1c3766", BRIGHTNESS_SHIFT: 16, SATURATION_SHIFT: 0.7 },
    BORDERLESS: true
};
export const portalRing3_dreadsV1 = {
    REFERENCE_KEY: "portalRing3_dreadsV1",
    SHAPE: "M -0.5 0.866 A 1 1 0 0 1 -0.5 -0.866 A 1 1.1 0 0 0 -0.5 0.866 Z",
    COLOR: { BASE: "#1c3766", BRIGHTNESS_SHIFT: -6, SATURATION_SHIFT: 1.1 },
    BORDERLESS: true
};
export const portalRing4_dreadsV1 = {
    REFERENCE_KEY: "portalRing4_dreadsV1",
    SHAPE: "M -0.92 0 A 0.92 0.92 90 0 0 0.92 0 L 0.84 0 A 0.84 0.84 90 0 1 -0.84 0 Z M -0.92 0 A 0.92 0.92 90 0 1 0.92 0 L 0.84 0 A 0.84 0.84 90 0 0 -0.84 0 Z",
    COLOR: { BASE: "#1c3766", BRIGHTNESS_SHIFT: 7, SATURATION_SHIFT: 0.9 },
    BORDERLESS: true
};
export const portal_dreadsV1 = {
    REFERENCE_KEY: "portal_dreadsV1",
    LABEL: "",
    TYPE: "portal",
    BODY: {
        HEALTH: 1e10,
        SHIELD: 1e10,
        REGEN: 1e10,
        DAMAGE: 0,
        PENETRATION: 1e10,
        DENSITY: 1e10,
        RANGE: 2000
    },
    ALWAYS_ACTIVE: true,
    HITS_OWN_TYPE: "never",
    GIVE_KILL_MESSAGE: false,
    DRAW_HEALTH: false,
    TEAM: TEAM_ROOM,
    COLOR: "pureBlack",
    FACING_TYPE: "noFacing",
    SIZE: 33,
    DIE_AT_RANGE: true,
    INTANGIBLE: true
};
export const spikyPortalSpikes_dreadsV1 = {
    REFERENCE_KEY: "spikyPortalSpikes_dreadsV1",
    SHAPE: "",
    INDEPENDENT: true,
    FACING_TYPE: ["spin", { speed: 0.07 }],
    GUNS: weaponArray({
        POSITION: [30, 8, 0.001, 0, 0, 0, 0],
        PROPERTIES: { COLOR: "veryLightGrey" }
    }, 5)
};
export const spikyPortalBumps_dreadsV1 = {
    REFERENCE_KEY: "spikyPortalBumps_dreadsV1",
    SHAPE: "M 1 0 L 0.666 0.216 L 0.566 0.41 L 0.41 0.566 L 0.309 0.951 L 0 0.7 L -0.215 0.665 L -0.412 0.565 L -0.809 0.588 L -0.666 0.217 L -0.699 0.001 L -0.664 -0.217 L -0.809 -0.588 L -0.412 -0.566 L -0.217 -0.664 L 0.001 -0.699 L 0.309 -0.951 L 0.411 -0.567 L 0.565 -0.412 L 0.665 -0.215 Z",
    COLOR: "veryLightGrey",
    INDEPENDENT: true,
    FACING_TYPE: ["spin", { speed: 0.12 }]
};
export const spikyPortal_dreadsV1 = {
    REFERENCE_KEY: "spikyPortal_dreadsV1",
    PARENT: "portal_dreadsV1",
    TURRETS: [
        {
            POSITION: [26, 0, 0, 0, 0, 0],
            TYPE: "spikyPortalSpikes_dreadsV1"
        }, {
            POSITION: [35, 0, 0, 0, 0, 0],
            TYPE: "spikyPortalBumps_dreadsV1"
        }
    ],
    PROPS: [
        {
            POSITION: [20, 0, 0, 0, 1],
            TYPE: ["egg", { COLOR: "#212121" }]
        },
        ...portalRings("#1c1c1c")
    ]
};
export const bluePortal_dreadsV1 = {
    REFERENCE_KEY: "bluePortal_dreadsV1",
    PARENT: "portal_dreadsV1",
    PROPS: [
        {
            POSITION: [20, 0, 0, 0, 1],
            TYPE: ["egg", { COLOR: "black" }]
        },
        ...portalRings()
    ]
};
export const greenPortal_dreadsV1 = {
    REFERENCE_KEY: "greenPortal_dreadsV1",
    PARENT: "portal_dreadsV1",
    PROPS: [
        {
            POSITION: [20, 0, 0, 0, 1],
            TYPE: ["egg", { COLOR: "black" }]
        },
        ...portalRings("#1c6620")
    ]
};

// Misc
export const genericDreadnought1 = {
    REFERENCE_KEY: "genericDreadnought1",
    PARENT: "genericTank",
    BODY: dreadnoughtBody,
    SHAPE: 6,
    COLOR: "darkGrey",
    SIZE: 22.5,
    SKILL_CAP: Array(10).fill(smshskl + 3),
    REROOT_UPGRADE_TREE: "dreadnought_dreadsV1"
};

// Turret damage modifiers:
// Automation secondary: 1x
// Automation main: 1.6x
// Mechanism secondary: 1.12x
// Mechanism main: 1.8x
export const dreadv1BodyTurret = makeTurret({
    GUNS: [{
        POSITION: [22, 10, 1, 0, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, { recoil: 0.7 }, g.turret, { size: 0.8, damage: 1.05, speed: 0.4, maxSpeed: 0.4, reload: 0.7 }]),
            TYPE: "bullet"
        }
    }]
}, { limitFov: true, fov: 0.8, independent: true, label: "Turret", extraStats: [] });
export const medicareTurret = {
    REFERENCE_KEY: "medicareTurret",
    PARENT: "genericTank",
    LABEL: "Turret",
    FACING_TYPE: ["spin", { speed: 0.04 }],
    INDEPENDENT: true,
    COLOR: "grey",
    GUNS: weaponArray([
        {
            POSITION: [8, 9, -0.5, 12.5, 0, 0, 0]
        }, {
            POSITION: [18, 10, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.flankGuard, g.healer]),
                TYPE: "healerBullet",
                AUTOFIRE: true
            }
        }
    ], 3),
    TURRETS: [{
        POSITION: [13, 0, 0, 0, 360, 1],
        TYPE: "healerHat"
    }]
};
export const medicaidTurret = {
    REFERENCE_KEY: "medicaidTurret",
    PARENT: "genericTank",
    LABEL: "Turret",
    FACING_TYPE: ["spin", { speed: 0.04 }],
    INDEPENDENT: true,
    COLOR: "grey",
    GUNS: weaponArray([
        {
            POSITION: [8, 9, -0.5, 12.5, 0, 0, 0]
        }, {
            POSITION: [18, 10, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.flankGuard, g.flankGuard, g.healer]),
                TYPE: "healerBullet",
                AUTOFIRE: true
            }
        }
    ], 5),
    TURRETS: [{
        POSITION: [13, 0, 0, 0, 360, 1],
        TYPE: "healerHat"
    }]
};
export const turretedTrap = makeAuto(generics.trap, "Auto-Trap", { size: 7.5, type: "droneAutoTurret" });
turretedTrap.BODY.RECOIL_MULTIPLIER = 0;

// T0
export const dreadnought_dreadsV1 = {
    REFERENCE_KEY: "dreadnought_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Dreadnought",
    //UPGRADE_LABEL: "Dreads V1",
    EXTRA_SKILL: 18
};

// T1
export const sword_dreadsV1 = {
    REFERENCE_KEY: "sword_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Sword",
    UPGRADE_TOOLTIP: "Snipers",
    GUNS: weaponArray({
        POSITION: [20, 7, 1, 0, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.sniper, dreadv1Generic, dreadv1Sniper]),
            TYPE: "bullet"
        }
    }, 3)
};

export const pacifier_dreadsV1 = {
    REFERENCE_KEY: "pacifier_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Pacifier",
    UPGRADE_TOOLTIP: "Bullet Spam",
    GUNS: weaponArray({
        POSITION: [15.5, 7.25, 1, 0, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, dreadv1Generic, dreadv1Slow]),
            TYPE: "bullet"
        }
    }, 3)
};

export const invader_dreadsV1 = {
    REFERENCE_KEY: "invader_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Invader",
    UPGRADE_TOOLTIP: "Drones",
    GUNS: weaponArray({
        POSITION: [5.5, 7.5, 1.3, 7.5, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.overseer, dreadv1Drone]),
            TYPE: "drone",
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true,
            MAX_CHILDREN: 4
        }
    }, 3)
};

export const centaur_dreadsV1 = {
    REFERENCE_KEY: "centaur_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Centaur",
    UPGRADE_TOOLTIP: "Thrown Traps",
    GUNS: weaponArray([
        {
            POSITION: [13, 7, 1, 0, 0, 0, 0]
        }, {
            POSITION: [3, 7, 1.5, 13, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, dreadv1Generic, dreadv1Slow, dreadv1Trap]),
                TYPE: ["trap", { HITS_OWN_TYPE: "never" }],
                STAT_CALCULATOR: "trap"
            }
        }
    ], 3)
};

export const automation_dreadsV1 = {
    REFERENCE_KEY: "automation_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Automation",
    UPGRADE_TOOLTIP: "Auto Turrets",
    TURRETS: [
        ...weaponArray({
            POSITION: [3.5, 8.25, 0, 30, 180, 1],
            TYPE: "dreadv1BodyTurret"
        }, 6),
        {
            POSITION: [9, 0, 0, 0, 360, 1],
            TYPE: ["dreadv1BodyTurret", { GUN_STAT_SCALE: { damage: 1.6 } }]
        }
    ]
};

export const juggernaut_dreadsV1 = {
    REFERENCE_KEY: "juggernaut_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Juggernaut",
    UPGRADE_TOOLTIP: "Health Buff",
    BODY: {
        HEALTH: 1.7,
        SHIELD: 2.2,
        REGEN: 1.5,
        SPEED: 1.1
    },
    TURRETS: [{
        POSITION: [22, 0, 0, 0, 0, 0],
        TYPE: ["hexagon", { COLOR: "black", MIRROR_MASTER_ANGLE: true }]
    }]
};
export const medicare_dreadsV1 = {
    REFERENCE_KEY: "medicare_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Medicare",
    UPGRADE_TOOLTIP: "Healing",
    TURRETS: [{
        POSITION: [8, 0, 0, 0, 360, 1],
        TYPE: "medicareTurret"
    }]
};

// T2
export const sabre_dreadsV1 = {
    REFERENCE_KEY: "sabre_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Sabre",
    UPGRADE_TOOLTIP: "Assassins",
    GUNS: weaponArray([
        {
            POSITION: [27, 7, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.assassin, dreadv1Generic, dreadv1Sniper]),
                TYPE: "bullet"
            }
        }, {
            POSITION: [3.5, 7, -1.4, 9, 0, 0, 0]
        }
    ], 3)
};
export const gladius_dreadsV1 = {
    REFERENCE_KEY: "gladius_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Gladius",
    UPGRADE_TOOLTIP: "Rifles",
    GUNS: weaponArray([
        {
            POSITION: [17, 9, 1, 0, 0, 0, 0]
        }, {
            POSITION: [20, 6, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle, dreadv1Generic, dreadv1Sniper, { damage: 1.05 }]),
                TYPE: "bullet"
            }
        }
    ], 3)
};

export const appeaser_dreadsV1 = {
    REFERENCE_KEY: "appeaser_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Appeaser",
    UPGRADE_TOOLTIP: "Machine Guns",
    GUNS: weaponArray([
        {
            POSITION: [8.5, 8.875, 1.25, 7, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.twin, dreadv1Generic, dreadv1Slow, { health: 1.13, shudder: 1.2, speed: 0.9, maxSpeed: 0.7, range: 0.7, size: 0.6 }]),
                TYPE: "bullet"
            }
        }, {
            POSITION: [8.5, 7.875, 1.2, 9, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.twin, dreadv1Generic, dreadv1Slow, { health: 1.13, shudder: 1.2, speed: 0.9, maxSpeed: 0.7, range: 0.7, size: 0.6 * 8.5 / 7.5 }]),
                TYPE: "bullet"
            }
        }
    ], 3)
};
export const peacekeeper_dreadsV1 = {
    REFERENCE_KEY: "peacekeeper_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Peacekeeper",
    UPGRADE_TOOLTIP: "Heavy Bullets",
    GUNS: weaponArray({
        POSITION: [17.5, 9, 1, 0, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer, dreadv1Generic, dreadv1Slow, { reload: 1.3, health: 1.2, range: 1.1 }]),
            TYPE: "bullet"
        }
    }, 3)
};
export const diplomat_dreadsV1 = {
    REFERENCE_KEY: "diplomat_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Diplomat",
    UPGRADE_TOOLTIP: "Triplets",
    GUNS: weaponArray([
        {
            POSITION: [15.25, 4.75, 1, 0, 3, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, dreadv1Generic, dreadv1Slow, { range: 0.9 }]),
                TYPE: "bullet"
            }
        }, {
            POSITION: [15.25, 4.75, 1, 0, -3, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, dreadv1Generic, dreadv1Slow, { range: 0.9 }]),
                TYPE: "bullet"
            }
        }, {
            POSITION: [16.25, 4.75, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, dreadv1Generic, dreadv1Slow, { range: 0.9 }]),
                TYPE: "bullet"
            }
        }
    ], 3)
};

export const inquisitor_dreadsV1 = {
    REFERENCE_KEY: "inquisitor_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Inquisitor",
    UPGRADE_TOOLTIP: "Drones",
    GUNS: weaponArray({
        POSITION: [7, 7.5, 1.3, 7.5, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.overseer, dreadv1Drone, { speed: 0.95, maxSpeed: 0.95, damage: 0.93, health: 0.92 }]),
            TYPE: "drone",
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true,
            MAX_CHILDREN: 5
        }
    }, 3)
};
export const assailant_dreadsV1 = {
    REFERENCE_KEY: "assailant_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Assailant",
    UPGRADE_TOOLTIP: "Minions",
    GUNS: weaponArray([
        {
            POSITION: [14.25, 9, 1, 0, 0, 0, 0]
        }, {
            POSITION: [1.5, 10, 1, 14.25, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.minion, g.overseer, dreadv1Drone, { damage: 0.45 }]),
                TYPE: ["minion", { GUN_STAT_SCALE: { reload: 1.5, health: 0.75, speed: 0.8, maxSpeed: 0.8 } }],
                STAT_CALCULATOR: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 4
            }
        }, {
            POSITION: [11.5, 10, 1, 0, 0, 0, 0]
        }
    ], 3)
};
export const infiltrator_dreadsV1 = {
    REFERENCE_KEY: "infiltrator_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Infiltrator",
    UPGRADE_TOOLTIP: "Swarms",
    GUNS: weaponArray([
        {
            POSITION: [7, 6, 0.6, 5.5, 2.8, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.carrier, { reload: 2, speed: 0.5, range: 0.9, health: 0.85 }]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }, {
            POSITION: [7, 6, 0.6, 5.5, -2.8, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.carrier, { reload: 2, speed: 0.5, range: 0.9, health: 0.85 }]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }, {
            POSITION: [7, 6, 0.6, 8, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.carrier, { reload: 2, speed: 0.5, range: 0.9, health: 0.85 }]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }
    ], 3)
};

export const cerberus_dreadsV1 = {
    REFERENCE_KEY: "cerberus_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Cerberus",
    UPGRADE_TOOLTIP: "Thrown Trap Spam",
    GUNS: weaponArray([
        {
            POSITION: [13.25, 2.25, 1, 0, 4, 0, 0]
        }, {
            POSITION: [1.75, 2.25, 1.7, 13.25, 4, 0, 2 / 3],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, dreadv1Generic, dreadv1Slow, dreadv1Trap, { reload: 1.22, health: 0.67, damage: 0.7 }]),
                TYPE: ["trap", { HITS_OWN_TYPE: "never" }],
                STAT_CALCULATOR: "trap"
            }
        }, {
            POSITION: [13.25, 2.25, 1, 0, -4, 0, 0]
        }, {
            POSITION: [1.75, 2.25, 1.7, 13.25, -4, 0, 1 / 3],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, dreadv1Generic, dreadv1Slow, dreadv1Trap, { reload: 1.22, health: 0.67, damage: 0.7 }]),
                TYPE: ["trap", { HITS_OWN_TYPE: "never" }],
                STAT_CALCULATOR: "trap"
            }
        }, {
            POSITION: [14.75, 3, 1, 0, 0, 0, 0]
        }, {
            POSITION: [2, 3, 1.7, 14.75, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, dreadv1Generic, dreadv1Slow, dreadv1Trap, { reload: 1.22, health: 0.67, damage: 0.7 }]),
                TYPE: ["trap", { HITS_OWN_TYPE: "never" }],
                STAT_CALCULATOR: "trap"
            }
        }
    ], 3)
};
export const minotaur_dreadsV1 = {
    REFERENCE_KEY: "minotaur_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Minotaur",
    UPGRADE_TOOLTIP: "\"Set\" Traps",
    GUNS: weaponArray([
        {
            POSITION: [13, 9.5, 1, 0, 0, 0, 0]
        }, {
            POSITION: [3, 9.5, 1.6, 13, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.setTrap, dreadv1Generic, dreadv1Slow, dreadv1Trap, { damage: 0.9, reload: 1.55, range: 0.93, health: 1.55 }]),
                TYPE: ["unsetTrap", { HITS_OWN_TYPE: "never" }],
                STAT_CALCULATOR: "block"
            }
        }
    ], 3)
};
export const siren_dreadsV1 = {
    REFERENCE_KEY: "siren_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Siren",
    UPGRADE_TOOLTIP: "Auto-Thrown Traps",
    GUNS: weaponArray([
        {
            POSITION: [6, 7, -1.5, 7, 0, 0, 0]
        }, {
            POSITION: [3, 7, 1.5, 13, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, dreadv1Generic, dreadv1Slow, dreadv1Trap]),
                TYPE: ["turretedTrap", { HITS_OWN_TYPE: "never" }],
                STAT_CALCULATOR: "trap",
                NO_LIMITATIONS: true
            }
        }
    ], 3)
};

export const mechanism_dreadsV1 = {
    REFERENCE_KEY: "mechanism_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Mechanism",
    UPGRADE_TOOLTIP: "Auto Turrets",
    TURRETS: [
        ...weaponArray({
            POSITION: [4, 8.25, 0, 30, 180, 1],
            TYPE: ["dreadv1BodyTurret", { GUN_STAT_SCALE: { damage: 1.12 } }]
        }, 6),
        {
            POSITION: [9.5, 0, 0, 0, 360, 1],
            TYPE: ["dreadv1BodyTurret", { GUN_STAT_SCALE: { damage: 1.8 } }]
        }
    ]
};

export const behemoth_dreadsV1 = {
    REFERENCE_KEY: "behemoth_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Behemoth",
    UPGRADE_TOOLTIP: "Health Buff",
    BODY: {
        HEALTH: 2.3,
        SHIELD: 2.8,
        REGEN: 1.7,
        SPEED: 1.15
    },
    TURRETS: [{
        POSITION: [23.5, 0, 0, 0, 0, 0],
        TYPE: ["hexagon", { COLOR: "black", MIRROR_MASTER_ANGLE: true }]
    }]
};
export const medicaid_dreadsV1 = {
    REFERENCE_KEY: "medicaid_dreadsV1",
    PARENT: "genericDreadnought1",
    LABEL: "Medicaid",
    UPGRADE_TOOLTIP: "Healing",
    TURRETS: [{
        POSITION: [8, 0, 0, 0, 360, 1],
        TYPE: "medicaidTurret"
    }]
};

// Account for lower level cap
let tier1 = 10;
let tier2 = 12;
if (free_upgrades) {
    tier1 = 0;
    tier2 = 0;
}

dreadnought_dreadsV1[`UPGRADES_TIER_${tier1}`] = ["sword", "pacifier", "invader", "centaur"].map((x) => `${x}_dreadsV1`);
sword_dreadsV1.UPGRADE_M1 = [sabre_dreadsV1, gladius_dreadsV1];
pacifier_dreadsV1.UPGRADE_M1 = [appeaser_dreadsV1, peacekeeper_dreadsV1, diplomat_dreadsV1];
invader_dreadsV1.UPGRADE_M1 = [inquisitor_dreadsV1, assailant_dreadsV1, infiltrator_dreadsV1];
centaur_dreadsV1.UPGRADE_M1 = [cerberus_dreadsV1, minotaur_dreadsV1, siren_dreadsV1];
automation_dreadsV1.UPGRADE_M1 = [mechanism_dreadsV1];
juggernaut_dreadsV1.UPGRADE_M1 = [behemoth_dreadsV1];
medicare_dreadsV1.UPGRADE_M1 = [medicaid_dreadsV1];

function mergeDreads(dread1, dread2, sourceDread, tier) {
    const GUNS = [];
    const TURRETS = [];
    const BODY = structuredClone(dreadnoughtBody);
    let LABEL = `${dread1.LABEL}-${dread2.LABEL}`;
    let UPGRADE_TOOLTIP = `${dread1.UPGRADE_TOOLTIP ?? ""} + ${dread2.UPGRADE_TOOLTIP ?? ""}`;

    if (dread1.LABEL == dread2.LABEL) {
        LABEL = `${dread1.LABEL} II`;
    }

    if (dread1.UPGRADE_TOOLTIP == dread2.UPGRADE_TOOLTIP) {
        UPGRADE_TOOLTIP = dread1.UPGRADE_TOOLTIP;
    }

    if (dread1.GUNS) {
        GUNS.push(...dread1.GUNS);
    }

    if (dread2.GUNS) {
        for (const gun of structuredClone(dread2.GUNS)) {
            const POSITION = gun.POSITION;
            const PROPERTIES = gun.PROPERTIES;
            if (Array.isArray(POSITION)) {
                POSITION[5] += 60;
            } else {
                POSITION.ANGLE += 60;
            }
            GUNS.push({ POSITION, PROPERTIES });
        }
    }

    if (dread1.TURRETS) {
        TURRETS.push(...dread1.TURRETS);
    }

    if (dread2.TURRETS) {
        TURRETS.push(...dread2.TURRETS);
    }

    if (dread1.BODY) {
        for (const m in dread1.BODY) {
            BODY[m] += (dread1.BODY[m] - dreadnoughtBody[m]) / 2;
        }
    }
    if (dread2.BODY) {
        for (const m in dread2.BODY) {
            BODY[m] += (dread2.BODY[m] - dreadnoughtBody[m]) / 2;
        }
    }

    const definitionName = dread1.REFERENCE_KEY + dread2.REFERENCE_KEY;
    const definition = {
        PARENT: "genericDreadnought1",
        BODY,
        LABEL,
        UPGRADE_TOOLTIP,
        GUNS,
        TURRETS
    };

    appendFileSync(
        join(fileURLToPath(import.meta.url), "../renderedV1.js"),
        `export const ${definitionName} = ${JSON.stringify(definition, undefined, 4)};\nforcePush(${sourceDread.REFERENCE_KEY}, "UPGRADES_TIER_${[undefined, tier1, tier2][tier]}", "${definitionName}");\n`
    );

    if (!dread1.UPGRADE_M1 || !dread2.UPGRADE_M1) {
        return;
    }

    for (const upgrade1 of dread1.UPGRADE_M1) {
        for (const upgrade2 of dread2.UPGRADE_M1) {
            mergeDreads(upgrade1, upgrade2, definition, tier + 1);
        }
    }
}

writeFileSync(join(fileURLToPath(import.meta.url), "../renderedV1.js"), "");
for (const branch1 of [sword_dreadsV1, pacifier_dreadsV1, invader_dreadsV1, centaur_dreadsV1]) {
    for (const branch2 of [sword_dreadsV1, pacifier_dreadsV1, invader_dreadsV1, centaur_dreadsV1, medicare_dreadsV1, automation_dreadsV1, juggernaut_dreadsV1]) {
        mergeDreads(branch1, branch2, branch1, 1);
    }
}

console.log("---\nDreadsV1 exported\n---");
