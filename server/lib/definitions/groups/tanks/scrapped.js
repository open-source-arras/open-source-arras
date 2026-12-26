import { combineStats, makeAuto, makeSnake, makeTurret, weaponArray, weaponMirror } from "#definitions/facilitators.js";
import { base, dfltskl, statnames } from "#definitions/constants.js";
import * as g from "#definitions/gunvals.js";
import * as tanks from "#definitions/groups/tanks/main.js";

// Tier 1 (Level 15)
export const flail = {
    PARENT: "genericFlail",
    LABEL: "Flail",
    TURRETS: [{
        TYPE: ["flailBolt3", {
            INDEPENDENT: true
        }],
        POSITION: {
            SIZE: 6,
            X: 10,
            ARC: 190
        }
    }],
    UPGRADES_TIER_2: ["doubleFlail", "mace", "flangle"]
};
export const whirlwind_bent = {
    PARENT: "genericTank",
    LABEL: "Whirlwind",
    UPGRADE_LABEL: "Bent Whirlwind",
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 8,
                Y: 4.5,
                ANGLE: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, { reload: 5 / 3 }]),
                TYPE: "satelliteBullet",
                INDEPENDENT_MASTER: true
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 4,
                ASPECT: -1.5,
                Y: 4.5,
                ANGLE: 15
            }
        }
    ], { delayIncrement: 0.5 }),
    UPGRADES_TIER_2: ["maelstrom", "hurricane", "monsoon", "typhoon", "tempest"].map((x) => `${x}_bent`)
};

// Tier 2 (Level 30)
export const autoTrapper = makeAuto(tanks.trapper);
export const doubleFlail = {
    PARENT: "genericFlail",
    LABEL: "Double Flail",
    DANGER: 6,
    TURRETS: weaponArray(flail.TURRETS, 2),
    UPGRADES_TIER_3: ["tripleFlail"]
};
export const flangle = {
    PARENT: "genericFlail",
    LABEL: "Flangle",
    DANGER: 6,
    STAT_NAMES: statnames.mixed,
    GUNS: weaponMirror({
        POSITION: {
            LENGTH: 16,
            WIDTH: 8,
            ANGLE: 150,
            DELAY: 0.1
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
            TYPE: "bullet",
            LABEL: "Thruster"
        }
    }),
    TURRETS: flail.TURRETS,
    SKILL_CAP: Array(10).fill(dfltskl),
    UPGRADES_TIER_3: ["flooster", "flace"]
};
export const hurricane_bent = {
    PARENT: "genericTank",
    LABEL: "Hurricane",
    DANGER: 6,
    GUNS: weaponArray([{
        POSITION: {
            LENGTH: 15,
            WIDTH: 8,
            ANGLE: 45
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.flankGuard, { reload: 5 / 3 }]),
            TYPE: "satelliteBullet",
            INDEPENDENT_MASTER: true
        }
    },
    {
        POSITION: {
            LENGTH: 16,
            WIDTH: 4,
            ASPECT: -1.5,
            ANGLE: 45
        }
    }], 4)
};
export const mace = {
    PARENT: "genericFlail",
    LABEL: "Mace",
    DANGER: 6,
    TURRETS: [{
        POSITION: [6, 10, 0, 0, 190, 0],
        TYPE: ["maceBolt3", {
            INDEPENDENT: true
        }]
    }],
    UPGRADES_TIER_3: ["bigMama", "itHurtsDontTouchIt", "flace"]
};
export const maelstrom_bent = {
    PARENT: "genericTank",
    LABEL: "Maelstrom",
    DANGER: 6,
    GUNS: [
        ...weaponMirror([{
            POSITION: {
                LENGTH: 15,
                WIDTH: 8,
                ANGLE: 45,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot, { reload: 5 / 3 }]),
                TYPE: "satelliteBullet",
                INDEPENDENT_MASTER: true
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 4,
                ASPECT: -1.5,
                ANGLE: 45
            }
        }]),
        {
            POSITION: {
                LENGTH: 17,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot, { reload: 5 / 3 }]),
                TYPE: "satelliteBullet",
                INDEPENDENT_MASTER: true
            }
        },
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 4,
                ASPECT: -1.5
            }
        }
    ]
};
export const monsoon_bent = {
    PARENT: "genericTank",
    LABEL: "Monsoon",
    DANGER: 6,
    STAT_NAMES: statnames.trap,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 8,
                Y: 2,
                ANGLE: 30
            }
        },
        {
            POSITION: {
                LENGTH: 2,
                WIDTH: 8,
                ASPECT: 1.25,
                X: 14,
                Y: 2,
                ANGLE: 30
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, { reload: 5 / 3 }]),
                TYPE: "satelliteTrap",
                STAT_CALCULATOR: "trap",
                INDEPENDENT_MASTER: true
            }
        },
        {
            POSITION: {
                LENGTH: 17,
                WIDTH: 4,
                ASPECT: -1.5,
                Y: 2,
                ANGLE: 30
            }
        }
    ], { delayIncrement: 0.5 })
};
export const tempest_bent = {
    PARENT: "genericTank",
    LABEL: "Tempest",
    DANGER: 6,
    GUNS: [
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, { reload: 5 / 3 }]), // guess, if it turns out to use satelliteDrones i'll change it
                TYPE: "satelliteBullet",
                INDEPENDENT_MASTER: true
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 6,
                ASPECT: -2
            }
        }
    ]
};
export const typhoon_bent = {
    PARENT: "genericTank",
    LABEL: "Typhoon",
    DANGER: 6,
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 12
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, { reload: 5 / 3 }]),
                TYPE: "satelliteBullet",
                INDEPENDENT_MASTER: true
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 8,
                ASPECT: -1.5
            }
        }
    ]
};
export const undertow = {
    PARENT: "genericTank",
    LABEL: "Undertow",
    DANGER: 6,
    GUNS: [
        {
            POSITION: [14, 12, 0.8, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, { size: 0.8, reload: 1.2 }]),
                TYPE: "undertowBullet"
            }
        },
        ...weaponMirror({
            POSITION: [11.25, 8, 0.15, 4.25, 4, 13.5, 0]
        })
    ]
};
export const undertowTurret = makeTurret(undertow, { canRepel: true, limitFov: true, extraStats: [] });
export const volute = {
    PARENT: "genericTank",
    LABEL: "Volute",
    DANGER: 6,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 11,
                ASPECT: -1.2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.desmos]),
                TYPE: ["bullet", { CONTROLLERS: ["snake"] }]
            }
        },
        ...weaponMirror({
            POSITION: {
                LENGTH: 6.25,
                WIDTH: 5,
                ASPECT: -4,
                X: -6.5,
                Y: -7,
                ANGLE: 90
            }
        })
    ],
    UPGRADES_TIER_3: ["sidewinder"]
};

// Tier 3 (Level 45)
export const badDreadnought = {
    PARENT: "genericTank",
    LABEL: "Bad Dreadnought",
    DANGER: 7,
    FACING_TYPE: "locksFacing",
    STAT_NAMES: statnames.swarm,
    BODY: tanks.cruiser.BODY,
    TURRETS: [
        {
            TYPE: ["circleHat", { COLOR: "grey" }],
            POSITION: {
                SIZE: 19.5,
                X: -4.5
            }
        }
    ],
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 7
            }
        },
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 15,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, { reload: 0.5, damage: 2, size: 0.5 }]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: -1,
                Y: 2.5,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: -1,
                Y: -2.5,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: -1,
                Y: 2.5,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: -1,
                Y: -2.5,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: 0.5,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: -1,
                Y: 2.5,
                ANGLE: 220
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: -1,
                Y: 2.5,
                ANGLE: 220
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: -1,
                Y: 2.5,
                ANGLE: 220
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: -1,
                Y: -2.5,
                ANGLE: -220
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: -1,
                Y: -2.5,
                ANGLE: -220
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 2,
                ASPECT: 4,
                X: -1,
                Y: -2.5,
                ANGLE: -200
            }
        },
        {
            POSITION: [1, 3, 1, 3, 0, 180, 0], // temporary propeller
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.machineGun, g.thruster, [0.1, 3, 1, 1, 1, 1, 1, 1, 1, 0.075, 1, 2, 1]]),
                TYPE: "bullet"
            }
        }
    ]
};
export const bender = {
    PARENT: "genericTank",
    LABEL: "Bender",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.spawner.BODY,
    GUNS: [
        {
            POSITION: [4.5, 10, 1, 10.5, 0, 0, 0]
        },
        {
            POSITION: [1, 12, 1, 15, 0, 0, 0],
            PROPERTIES: {
                MAX_CHILDREN: 4, // todo: check if this is still 3
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
                TYPE: "desmosMinion",
                STAT_CALCULATOR: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true
            }
        },
        {
            POSITION: [11.5, 12, 1, 0, 0, 0, 0]
        },
        ...weaponMirror({
            POSITION: [5, 7.5, 2.5, 1, -4.5, 95, 0]
        })
    ]
};
export const bigMama = {
    PARENT: "genericFlail",
    LABEL: "BIG MAMA",
    DANGER: 7,
    TURRETS: [{
        POSITION: [6, 10, 0, 0, 190, 0],
        TYPE: ["mamaBolt3", {
            INDEPENDENT: true
        }]
    }]
};
export const cocci = makeSnake(tanks.smasher, 5, "Cocci");
export const flace = {
    PARENT: "genericFlail",
    LABEL: "Flace",
    DANGER: 7,
    STAT_NAMES: statnames.mixed,
    GUNS: weaponMirror({
        POSITION: {
            LENGTH: 16,
            WIDTH: 8,
            ANGLE: 150,
            DELAY: 0.1
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
            TYPE: "bullet",
            LABEL: "Thruster"
        }
    }),
    TURRETS: mace.TURRETS,
    SKILL_CAP: Array(10).fill(dfltskl)
};
export const flooster = {
    PARENT: "genericFlail",
    LABEL: "Flooster",
    DANGER: 7,
    STAT_NAMES: statnames.mixed,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 8,
                ANGLE: 135,
                DELAY: 0.6
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                TYPE: "bullet",
                LABEL: "Thruster"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 8,
                ANGLE: 150,
                DELAY: 0.1
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                TYPE: "bullet",
                LABEL: "Thruster"
            }
        }
    ]),
    TURRETS: flail.TURRETS,
    SKILL_CAP: Array(10).fill(dfltskl)
};
export const itHurtsDontTouchIt = {
    PARENT: "genericFlail",
    LABEL: "It hurts dont touch it",
    DANGER: 7,
    TURRETS: [{
        POSITION: [6, 10, 0, 0, 190, 0],
        TYPE: ["ihdtiBolt3", {
            INDEPENDENT: true
        }]
    }]
};
export const iterator = {
    PARENT: "genericTank",
    LABEL: "Iterator",
    DANGER: 7,
    UPGRADE_TOOLTIP: "[DEV NOTE] This tank does not function as intended yet!",
    GUNS: [
        {
            POSITION: [22, 8, -4 / 3, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.desmos]),
                TYPE: ["superSplitterBullet", { CONTROLLERS: ["snake"] }] // nerf supersplitter when
            }
        },
        ...weaponMirror([{
            POSITION: [4.625, 10.5, 2.75, 0.375, 7, -91.5, 0]
        },
        {
            POSITION: [4, 9, 3, 1.5, 5, -95, 0]
        },
        {
            POSITION: [3.75, 10, 2.125, -1.5, 5.25, -50, 0]
        }])
    ]
};
export const jumpSmasher = {
    PARENT: "genericSmasher",
    LABEL: "Jump Smasher",
    DANGER: 7,
    BODY: {
        DENSITY: base.DENSITY,
        HEALTH: base.HEALTH * 1.4,
        SHIELD: base.SHIELD * 1.4
    },
    TURRETS: [
        {
            POSITION: [21.5, 0, 0, 0, 360, 0],
            TYPE: ["hexagonHat_spin", { COLOR: "black" }]
        }
    ],
    GUNS: [
        {
            POSITION: {
                LENGTH: 2,
                WIDTH: 2,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, { reload: 11, recoil: 9.75 }/*, { reload: 12.5, recoil: 8.2875 }*/]),
                TYPE: ["bullet", { ALPHA: 0 }]
            }
        }
    ]
};
export const mender = {
    PARENT: "genericTank",
    LABEL: "Mender",
    DANGER: 7,
    TOOLTIP: "Right click to heal yourself (use sparingly, has a long cooldown once used!)",
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 14,
                WIDTH: 6,
                Y: -4,
                ANGLE: -7,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.gunner, g.artillery]),
                TYPE: "bullet",
                LABEL: "Secondary"
            }
        }, { delayIncrement: 0.5 }),
        {
            POSITION: {
                LENGTH: 19,
                WIDTH: 9.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.artillery]),
                TYPE: "bullet",
                LABEL: "Heavy"
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 10,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 20,
                X: 15,
                ANGLE: 180 // todo: work out delay/cooldown + make healer bullet work
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([
                    g.basic,
                    g.pounder,
                    g.destroyer,
                    //[2, 0, 1, 1, 1, -1, 1, 1, 1, 0.1, 1, 1, 1],
                    { speed: -4, maxSpeed: -4 },
                    g.healer
                ]),
                TYPE: "healerBullet",
                ALT_FIRE: true
            }
        }
    ],
    TURRETS: [
        {
            TYPE: ["triangleHat", { COLOR: "grey" }],
            POSITION: { SIZE: 7, LAYER: 1 }
        }
    ]
};
export const oroboros = {
    PARENT: "genericTank",
    LABEL: "Oroboros",
    DANGER: 7,
    BODY: tanks.builder.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 16.5,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 3.5,
                WIDTH: 12,
                ASPECT: 1.1,
                X: 16.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.setTrap]),
                TYPE: ["oroborosTrap", { CONTROLLERS: [["oroboros", { range: 75, speed: Math.PI / 32 }], "snakeTillNot"] }],
                STAT_CALCULATOR: "block",
                DESTROY_OLDEST_CHILD: true,
                MAX_CHILDREN: 4
            }
        },
        ...weaponMirror({
            POSITION: {
                LENGTH: 4.5,
                WIDTH: 6,
                ASPECT: -4,
                X: -7.5,
                Y: -7,
                ANGLE: 90
            }
        })
    ]
};
export const python = {
    PARENT: "genericTank",
    LABEL: "Python", //"Super Spiral",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 24,
                WIDTH: 8,
                ASPECT: -1.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.desmos, { reload: 5 / 3 }]),
                TYPE: ["pythonBullet", { CONTROLLERS: ["snake"] }]
            }
        },
        ...weaponMirror({
            POSITION: {
                LENGTH: 6,
                WIDTH: 6,
                ASPECT: -4,
                X: -6.75,
                Y: -6,
                ANGLE: 87.5
            }
        })
    ]
};
export const rocket = makeSnake({
    PARENT: "genericTank",
    DANGER: 6,
    BODY: {
        HEALTH: base.HEALTH * 0.4,
        SHIELD: base.SHIELD * 0.4,
        DENSITY: base.DENSITY * 0.3
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.triAngleFront, { recoil: 4 }]),
                TYPE: "bullet",
                LABEL: "Front"
            }
        },
        ...weaponMirror({
            POSITION: {
                LENGTH: 14,
                WIDTH: 8,
                ANGLE: 135,
                DELAY: 0.1
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                TYPE: "bullet",
                LABEL: "Thruster"
            }
        })
    ]
}, 2, "Rocket", {
    segmentGuns: weaponMirror({
        POSITION: {
            LENGTH: 14,
            WIDTH: 8,
            ANGLE: 135,
            DELAY: 0.1
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
            TYPE: "bullet",
            LABEL: "Thruster"
        }
    })
});
export const tripleFlail = {
    PARENT: "genericFlail",
    LABEL: "Triple Flail",
    DANGER: 7,
    TURRETS: weaponArray(flail.TURRETS, 3)
};
export const wrangler = {
    PARENT: "genericTank",
    LABEL: "Wrangler", //"Ranch",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.spawner.BODY,
    UPGRADE_TOOLTIP: "[DEV NOTE] This tank does not function as intended yet!",
    GUNS: [
        {
            POSITION: [4.5, 10, 1, 10.5, 0, 0, 0]
        },
        {
            POSITION: [1, 12, 1, 15, 0, 0, 0],
            PROPERTIES: {
                MAX_CHILDREN: 3,
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
                TYPE: "wranglerMinion",
                STAT_CALCULATOR: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true
            }
        },
        {
            POSITION: [11.5, 12, 1, 0, 0, 0, 0]
        },
        ...weaponMirror({
            POSITION: [5, 7.5, 2.5, 1, -4.5, 95, 0]
        })
    ]
};
