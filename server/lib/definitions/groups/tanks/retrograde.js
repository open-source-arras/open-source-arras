import { combineStats, makeFlank, makeGuard, makeGunner, weaponArray, weaponMirror, weaponStack } from "../../facilitators.js";
import { base } from "../../constants.js";
import * as g from "../../gunvals.js";
import { Config } from "../../../../loaders/global.js";
import * as tanks from "../../groups/tanks/main.js";

// Set the below variable to true to enable OSA-specific fixes and adjustments for Retrograde and certain tank designs.
// This also enables the Arms Race Retrograde addon if it is present.
const better_retrograde = false;

// Set the below variable to true to correct certain LABELs to be closer to Arms Race's conventions.
// This also affects tanks from the Arms Race Retrograde addon if it is present.
const label_correction = false;

// Tier 2 (Level 30)
export const blaster = {
    PARENT: "genericTank",
    LABEL: "Blaster",
    DANGER: 6,
    GUNS: [
        {
            POSITION: {
                LENGTH: 7.5,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.blaster]),
                TYPE: "bullet"
            }
        }
    ],
    UPGRADES_TIER_3: ["triBlaster", "splasher"]
};
export const gatlingGun = {
    PARENT: "genericTank",
    LABEL: "Gatling Gun",
    DANGER: 6,
    BODY: tanks.sniper.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 24,
                WIDTH: 10,
                ASPECT: 1.4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.gatlingGun]),
                TYPE: "bullet"
            }
        }
    ],
    UPGRADES_TIER_3: ["sprayer_RG", "accurator", "halfNHalf"]
};
export const machineFlank = makeFlank(tanks.machineGun, 2, "Machine Flank", { extraStats: [g.doubleTwin] });
machineFlank.UPGRADES_TIER_3 = ["machineTriple", "halfNHalf"];
export const rifle_old = {
    PARENT: "genericTank",
    LABEL: "Rifle",
    DANGER: 6,
    BODY: tanks.rifle.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 7
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 10.5
            }
        }
    ],
    UPGRADES_TIER_3: ["sniperRifle", "rifleGuard", "spreadRifle"]
};

// Tier 3 (Level 45)
export const accurator = {
    PARENT: "genericTank",
    LABEL: "Accurator",
    DANGER: 7,
    BODY: gatlingGun.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 0.1,
                ASPECT: -10,
                X: 24
            }
        },
        {
            POSITION: {
                LENGTH: 24,
                WIDTH: 10,
                ASPECT: 1.4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.gatlingGun]),
                TYPE: "speedBullet"
            }
        }
    ]
};
export const battery = {
    PARENT: "genericTank",
    LABEL: "Battery",
    DANGER: 7,
    GUNS: [
        ...weaponMirror([{
            POSITION: {
                LENGTH: 12,
                WIDTH: 3.5,
                Y: 7.25,
                DELAY: 0.6
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 3.5,
                Y: 3.75,
                DELAY: 0.2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        }], { delayIncrement: 0.2 }),
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 3.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        }
    ]
};
export const blower = makeGunner(tanks.destroyer, "Blower");
export const bonker = {
    PARENT: "genericSmasher",
    LABEL: "Bonker",
    SIZE: 10,
    BODY: {
        FOV: 1.2 * base.FOV,
        HEALTH: 0.95 * base.HEALTH,
        SPEED: 1.1 * base.SPEED
    },
    TURRETS: tanks.smasher.TURRETS
};
export const buttbuttin = makeGunner(tanks.assassin, "Buttbuttin");
export const deathStar = {
    PARENT: "genericTank",
    LABEL: "Death Star",
    DANGER: 7,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 12,
                ANGLE: 180,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.flankGuard, g.flankGuard]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 12
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.flankGuard, g.flankGuard]),
                TYPE: "bullet"
            }
        }
    ], 3)
};
export const doubleTrapGuard = {
    PARENT: "genericTank",
    LABEL: "Double Trap Guard",
    DANGER: 7,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                Y: 5.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.twin]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 6,
                Y: 6,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 6,
                ASPECT: 1.5,
                X: 13,
                Y: 6,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.twin]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ], { delayIncrement: 0.5 })
};
export const halfNHalf = {
    PARENT: "genericTank",
    LABEL: "Half 'n Half",
    DANGER: 7,
    HAS_NO_RECOIL: true,
    BODY: gatlingGun.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 24,
                WIDTH: 10,
                ASPECT: 1.4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.gatlingGun, g.doubleTwin]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 10,
                ASPECT: 1.4,
                X: 8,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.doubleTwin]),
                TYPE: "bullet"
            }
        }
    ]
};
export const machineTriple = makeFlank(tanks.machineGun, 3, "Machine Triple", { extraStats: [g.doubleTwin, g.tripleTwin], danger: 7 });
export const rifleGuard = makeGuard(rifle_old);
export const sniperRifle = {
    PARENT: "genericTank",
    LABEL: "Sniper Rifle",
    DANGER: 7,
    BODY: tanks.assassin.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 30,
                WIDTH: 7
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.assassin, g.rifle]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 10.5
            }
        }
    ]
};
export const splasher = {
    PARENT: "genericTank",
    LABEL: "Splasher",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 21,
                WIDTH: 7
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.lowPower, g.pelleter, { recoil: 1.15 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 10,
                WIDTH: 10,
                ASPECT: 1.4,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.blaster]),
                TYPE: "bullet"
            }
        }
    ]
};
export const sprayer_RG = {
    PARENT: "genericTank",
    LABEL: "Sprayer",
    DANGER: 7,
    BODY: gatlingGun.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 22.5,
                WIDTH: 8.5,
                ASPECT: 1.4,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.lowPower, g.pelleter, { recoil: 1.15 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 10,
                ASPECT: 1.4,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.gatlingGun]),
                TYPE: "bullet"
            }
        }
    ]
};
export const spreadRifle = {
    PARENT: "genericTank",
    LABEL: "Spread Rifle",
    DANGER: 7,
    BODY: rifle_old.BODY,
    GUNS: [
        ...weaponMirror([{
            POSITION: {
                LENGTH: 11,
                WIDTH: 4,
                X: 6,
                Y: -4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle, g.crossbow, { recoil: 0.5 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 11,
                WIDTH: 4,
                X: 3,
                Y: -5,
                DELAY: 0.08
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle, g.crossbow, { recoil: 0.5 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 11,
                WIDTH: 4,
                Y: -6,
                DELAY: 0.16
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle, g.crossbow, { recoil: 0.5 }]),
                TYPE: "bullet"
            }
        }]),
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 7
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 10.5
            }
        }
    ]
};
export const subverter = {
    PARENT: "genericTank",
    LABEL: "Subverter",
    DANGER: 7,
    BODY: tanks.minigun.BODY,
    GUNS: weaponStack({
        POSITION: {
            LENGTH: 21,
            WIDTH: 14
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.minigun]),
            TYPE: "bullet"
        }
    }, 3, { lengthOffset: 2, delayIncrement: 1 / 3 })
};
export const triBlaster = {
    PARENT: "genericTank",
    LABEL: "Tri-Blaster",
    DANGER: 7,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 5,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8,
                ANGLE: 25,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.blaster, { recoil: 0.5 }, g.lowPower]),
                TYPE: "bullet"
            }
        }),
        {
            POSITION: {
                LENGTH: 7.5,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.blaster, { recoil: 0.5 }]),
                TYPE: "bullet"
            }
        }
    ]
};

// Class Tree Modification
if (Config.retrograde) {
    tanks.machineGun.UPGRADES_TIER_2.push("blaster", "gatlingGun", "machineFlank");
    tanks.sniper.UPGRADES_TIER_2.push("gatlingGun");

    if (!better_retrograde && !Config.arms_race) {
        tanks.hexaTank.UPGRADES_TIER_3.push("tornado_AR");
    }
    tanks.tripleShot.UPGRADES_TIER_3.push("triBlaster");
};

if (Config.arms_race || Config.retrograde) {
    tanks.assassin.UPGRADES_TIER_3.push("buttbuttin");
    tanks.destroyer.UPGRADES_TIER_3.push("blower");
    tanks.gunner.UPGRADES_TIER_3.push("battery");
    tanks.hexaTank.UPGRADES_TIER_3.push("deathStar");
    tanks.minigun.UPGRADES_TIER_3.push("subverter");
    tanks.smasher.UPGRADES_TIER_3.push("bonker");
};

// OSA Retrograde Fixes
if (label_correction) {
    machineFlank.LABEL = "Double Machine";
    machineTriple.LABEL = "Triple Machine";
    triBlaster.LABEL = "Bent Blaster";
};
const flamethrowerRG = {
    reload: 1.75,
    recoil: 4 / 3,
    shudder: 2,
    size: 0.3125,
    health: 10,
    damage: 0.2,
    pen: 4,
    speed: 2,
    maxSpeed: 0,
    range: 3,
    density: 0.25
};
// this used to be in `if (better_retrograde)`
export const flamethrower_RG = {
    PARENT: "genericTank",
    LABEL: "Flamethrower",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 20,
                ASPECT: 0.95,
                X: 13
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.blaster, flamethrowerRG]),
                TYPE: "growBullet"
            }
        },
        {
            POSITION: {
                LENGTH: 9,
                WIDTH: 12,
                ASPECT: 2,
                X: 4
            }
        }
    ]
};
if (better_retrograde) {
    const blasterFix = { size: 1.25 };
    accurator.GUNS[0].POSITION = {
        LENGTH: 8,
        WIDTH: 8,
        ASPECT: 0.1,
        X: 18
    };
    accurator.GUNS[1].POSITION = {
        LENGTH: 14,
        WIDTH: 9.5,
        ASPECT: 1.25,
        X: 8
    };
    blaster.GUNS[0].POSITION = {
        LENGTH: 13,
        WIDTH: 8,
        ASPECT: 1.9,
        X: 4
    };
    blaster.GUNS[0].PROPERTIES.SHOOT_SETTINGS = combineStats([g.basic, g.machineGun, g.blaster, blasterFix]);
    gatlingGun.GUNS[0].POSITION = {
        LENGTH: 14,
        WIDTH: 9.5,
        ASPECT: 1.25,
        X: 8
    };
    halfNHalf.GUNS[0].POSITION = {
        LENGTH: 14,
        WIDTH: 9.5,
        ASPECT: 1.25,
        X: 8
    };
    halfNHalf.GUNS[1].POSITION = {
        LENGTH: 13,
        WIDTH: 8,
        ASPECT: 1.9,
        X: 4,
        ANGLE: 180
    };
    Class.halfNHalf.GUNS[1].PROPERTIES.SHOOT_SETTINGS = combineStats([g.basic, g.machineGun, g.blaster, blasterFix, g.doubleTwin]);
    Class.rifle_old.GUNS[0].POSITION = {
        LENGTH: 25,
        WIDTH: 7
    };
    Class.rifle_old.GUNS[1].POSITION = {
        LENGTH: 14,
        WIDTH: 9.5
    };
    Class.sniperRifle.GUNS[0].POSITION = {
        LENGTH: 28,
        WIDTH: 7
    };
    Class.sniperRifle.GUNS[1].POSITION = {
        LENGTH: 14,
        WIDTH: 9.5
    };
    Class.splasher.GUNS[0].POSITION = {
        LENGTH: 20,
        WIDTH: 7
    };
    Class.spreadRifle.GUNS = [
        ...weaponMirror([{
            POSITION: {
                LENGTH: 16,
                WIDTH: 3,
                Y: 3.5,
                ANGLE: 2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle, g.crossbow, { recoil: 0.5 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 3,
                Y: 3.75,
                ANGLE: 4,
                DELAY: 0.08
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle, g.crossbow, { recoil: 0.5 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 3,
                Y: 4,
                ANGLE: 6,
                DELAY: 0.16
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle, g.crossbow, { recoil: 0.5 }]),
                TYPE: "bullet"
            }
        }]),
        {
            POSITION: {
                LENGTH: 25,
                WIDTH: 7
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 9.5
            }
        }
    ];
    Class.splasher.GUNS[1] = Class.blaster.GUNS[0];
    Class.triBlaster.GUNS = [
        ...weaponMirror({
            POSITION: {
                LENGTH: 13,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 4,
                Y: 2,
                ANGLE: 15,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.blaster, blasterFix, { recoil: 0.5 }, g.lowPower]),
                TYPE: "bullet"
            }
        }),
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 8,
                ASPECT: 1.9,
                X: 6
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.blaster, blasterFix, { recoil: 0.5 }]),
                TYPE: "bullet"
            }
        }
    ];

    blaster.UPGRADES_TIER_3.push("flamethrower_RG", "halfNHalf", "subverter");
    gatlingGun.UPGRADES_TIER_3.splice(0, 1, "focal");
    gatlingGun.UPGRADES_TIER_3.push("nailgun");

    if (Config.retrograde) {
        tanks.flankGuard.UPGRADES_TIER_3.push("machineTriple");
        tanks.focal.BODY = gatlingGun.BODY;
        tanks.focal.CONTROLLERS = ["zoom"];
        tanks.hunter.UPGRADES_TIER_3.push("focal");
        tanks.sprayer.UPGRADES_TIER_3.push("splasher");

        if (Config.arms_race) {
            import("./armsRace.js");
        } else {
            tanks.pounder.UPGRADES_TIER_3.push("subverter", "deathStar");
        };
    };
};
