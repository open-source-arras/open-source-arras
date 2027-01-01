import { combineStats, skillSet, makeAuto, makeRadialAuto, weaponArray, weaponMirror, weaponStack } from "#definitions/facilitators.js";
import { base, dfltskl, statnames } from "#definitions/constants.js";
import * as g from "#definitions/gunvals.js";
import * as preset from "#definitions/presets.js";
import { entityMap } from "#globals";
import { gameManager } from "#server/game.js";
import * as food from "#definitions/groups/food.js";
import * as tanks from "#definitions/groups/tanks/main.js";
import * as generics from "#definitions/groups/generics.js";
import * as turrets from "#definitions/groups/turrets.js";
import { PACKETS } from "#lib/fasttalk.js";
import { key } from "#utils";

// Admin Tanks
export const aeolus = {
    PARENT: "genericTank",
    LABEL: "Aeolus",
    ANGLE: 60,
    CONTROLLERS: [["whirlwind", { maxDistance: 1, minDistance: 1 }]],
    HAS_NO_RECOIL: true,
    STAT_NAMES: statnames.satellite,
    TURRETS: [
        {
            POSITION: [24, 0, 0, 0, 360, 0],
            TYPE: ["circleHat", { COLOR: "grey" }]
        }
    ],
    AI: {
        SPEED: 2
    },
    GUNS: (() => {
        const output = [];
        for (let j = 0; j < 9; j++) {
            for (let i = 3; i < 4; i++) {
                output.push({
                    POSITION: { WIDTH: 4, LENGTH: 1, DELAY: 0, ANGLE: i * 40 },
                    PROPERTIES: {
                        SHOOT_SETTINGS: combineStats([g.satellite, { reload: 14 }]),
                        TYPE: ["satellite", {
                            ANGLE: 45 * i + (j * 40), CAN_GO_OUTSIDE_ROOM: true, CONTROLLERS: [["advancedOrbit", {
                                offset: 1, invertRotation: false, spinMulti: 0.25, invertDistance: false, gradualSpin: 0.5, ovalLengthMulti: 1, ovalWidthMulti: 1, rotation: -45 * i
                            }]]
                        }],
                        MAX_CHILDREN: 1,
                        AUTOFIRE: true,
                        SYNCS_SKILLS: false,
                        WAIT_TO_CYCLE: true
                    }
                });
            }
        }
        for (let j = 0; j < 11; j++) {
            for (let i = 3; i < 4; i++) {
                output.push({
                    POSITION: { WIDTH: 4, LENGTH: 1, DELAY: 0, ANGLE: i * (360 / 11) },
                    PROPERTIES: {
                        SHOOT_SETTINGS: combineStats([g.satellite, { reload: 14 }]),
                        TYPE: ["satellite", {
                            ANGLE: 45 * i + (j * (360 / 11)), CAN_GO_OUTSIDE_ROOM: true, CONTROLLERS: [["advancedOrbit", {
                                offset: 5 / 3, invertRotation: false, spinMulti: -0.25, invertDistance: false, gradualSpin: -0.625, ovalLengthMulti: 1, ovalWidthMulti: 1, rotation: -45 * i
                            }]]
                        }],
                        MAX_CHILDREN: 1,
                        AUTOFIRE: true,
                        SYNCS_SKILLS: false,
                        WAIT_TO_CYCLE: true
                    }
                });
            }
        }
        for (let j = 0; j < 13; j++) {
            for (let i = 3; i < 4; i++) {
                output.push({
                    POSITION: { WIDTH: 4, LENGTH: 1, DELAY: 0, ANGLE: i * (360 / 13) },
                    PROPERTIES: {
                        SHOOT_SETTINGS: combineStats([g.satellite, { reload: 14 }]),
                        TYPE: ["satellite", {
                            ANGLE: 45 * i + (j * (360 / 13)), CAN_GO_OUTSIDE_ROOM: true, CONTROLLERS: [["advancedOrbit", {
                                offset: 7 / 3, invertRotation: false, spinMulti: 0.25, invertDistance: false, gradualSpin: 0.75, ovalLengthMulti: 1, ovalWidthMulti: 1, rotation: -45 * i
                            }]]
                        }],
                        MAX_CHILDREN: 1,
                        AUTOFIRE: true,
                        SYNCS_SKILLS: false,
                        WAIT_TO_CYCLE: true
                    }
                });
            }
        }
        for (let j = 0; j < 15; j++) {
            for (let i = 3; i < 4; i++) {
                output.push({
                    POSITION: { WIDTH: 4, LENGTH: 1, DELAY: 0, ANGLE: i * (360 / 15) },
                    PROPERTIES: {
                        SHOOT_SETTINGS: combineStats([g.satellite, { reload: 14 }]),
                        TYPE: ["satellite", {
                            ANGLE: 45 * i + (j * (360 / 15)), CAN_GO_OUTSIDE_ROOM: true, CONTROLLERS: [["advancedOrbit", {
                                offset: 9 / 3, invertRotation: false, spinMulti: -0.25, invertDistance: false, gradualSpin: -0.875, ovalLengthMulti: 1, ovalWidthMulti: 1, rotation: -45 * i
                            }]]
                        }],
                        MAX_CHILDREN: 1,
                        AUTOFIRE: true,
                        SYNCS_SKILLS: false,
                        WAIT_TO_CYCLE: true
                    }
                });
            }
        }
        for (let j = 0; j < 17; j++) {
            for (let i = 3; i < 4; i++) {
                output.push({
                    POSITION: { WIDTH: 4, LENGTH: 1, DELAY: 0, ANGLE: i * (360 / 17) },
                    PROPERTIES: {
                        SHOOT_SETTINGS: combineStats([g.satellite, { reload: 14 }]),
                        TYPE: ["satellite", {
                            ANGLE: 45 * i + (j * (360 / 17)), CAN_GO_OUTSIDE_ROOM: true, CONTROLLERS: [["advancedOrbit", {
                                offset: 11 / 3, invertRotation: false, spinMulti: 0.25, invertDistance: false, gradualSpin: 1, ovalLengthMulti: 1, ovalWidthMulti: 1, rotation: -45 * i
                            }]]
                        }],
                        MAX_CHILDREN: 1,
                        AUTOFIRE: true,
                        SYNCS_SKILLS: false,
                        WAIT_TO_CYCLE: true
                    }
                });
            }
        }
        for (let j = 0; j < 19; j++) {
            for (let i = 3; i < 4; i++) {
                output.push({
                    POSITION: { WIDTH: 4, LENGTH: 1, DELAY: 0, ANGLE: i * (360 / 19) },
                    PROPERTIES: {
                        SHOOT_SETTINGS: combineStats([g.satellite, { reload: 14 }]),
                        TYPE: ["satellite", {
                            ANGLE: 45 * i + (j * (360 / 19)), CAN_GO_OUTSIDE_ROOM: true, CONTROLLERS: [["advancedOrbit", {
                                offset: 13 / 3, invertRotation: false, spinMulti: -0.25, invertDistance: false, gradualSpin: -1.125, ovalLengthMulti: 1, ovalWidthMulti: 1, rotation: -45 * i
                            }]]
                        }],
                        MAX_CHILDREN: 1,
                        AUTOFIRE: true,
                        SYNCS_SKILLS: false,
                        WAIT_TO_CYCLE: true
                    }
                });
            }
        }
        for (let j = 0; j < 21; j++) {
            for (let i = 3; i < 4; i++) {
                output.push({
                    POSITION: { WIDTH: 4, LENGTH: 1, DELAY: 0, ANGLE: i * (360 / 21) },
                    PROPERTIES: {
                        SHOOT_SETTINGS: combineStats([g.satellite, { reload: 14 }]),
                        TYPE: ["satellite", {
                            ANGLE: 45 * i + (j * (360 / 21)), CAN_GO_OUTSIDE_ROOM: true, CONTROLLERS: [["advancedOrbit", {
                                offset: 15 / 3, invertRotation: false, spinMulti: 0.25, invertDistance: false, gradualSpin: 1.25, ovalLengthMulti: 1, ovalWidthMulti: 1, rotation: -45 * i
                            }]]
                        }],
                        MAX_CHILDREN: 1,
                        AUTOFIRE: true,
                        SYNCS_SKILLS: false,
                        WAIT_TO_CYCLE: true
                    }
                });
            }
        }
        for (let j = 0; j < 23; j++) {
            for (let i = 3; i < 4; i++) {
                output.push({
                    POSITION: { WIDTH: 4, LENGTH: 1, DELAY: 0, ANGLE: i * (360 / 23) },
                    PROPERTIES: {
                        SHOOT_SETTINGS: combineStats([g.satellite, { reload: 14 }]),
                        TYPE: ["satellite", {
                            ANGLE: 45 * i + (j * (360 / 23)), CAN_GO_OUTSIDE_ROOM: true, CONTROLLERS: [["advancedOrbit", {
                                offset: 17 / 3, invertRotation: false, spinMulti: -0.25, invertDistance: false, gradualSpin: -1.375, ovalLengthMulti: 1, ovalWidthMulti: 1, rotation: -45 * i
                            }]]
                        }],
                        MAX_CHILDREN: 1,
                        AUTOFIRE: true,
                        SYNCS_SKILLS: false,
                        WAIT_TO_CYCLE: true
                    }
                });
            }
        }
        for (let j = 0; j < 25; j++) {
            for (let i = 3; i < 4; i++) {
                output.push({
                    POSITION: { WIDTH: 4, LENGTH: 1, DELAY: 0, ANGLE: i * (360 / 25) },
                    PROPERTIES: {
                        SHOOT_SETTINGS: combineStats([g.satellite, { reload: 14 }]),
                        TYPE: ["satellite", {
                            ANGLE: 45 * i + (j * (360 / 25)), CAN_GO_OUTSIDE_ROOM: true, CONTROLLERS: [["advancedOrbit", {
                                offset: 19 / 3, invertRotation: false, spinMulti: 0.25, invertDistance: false, gradualSpin: 1.5, ovalLengthMulti: 1, ovalWidthMulti: 1, rotation: -45 * i
                            }]]
                        }],
                        MAX_CHILDREN: 1,
                        AUTOFIRE: true,
                        SYNCS_SKILLS: false,
                        WAIT_TO_CYCLE: true
                    }
                });
            }
        }
        return output;
    })()
};
export const alas = {
    PARENT: "manager",
    LABEL: "Alas",
    DANGER: 9,
    GUNS: [
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, { reload: 0.5, speed: 2, maxSpeed: 2 }]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 8,
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 6,
                ASPECT: -1.5,
                X: 8
            }
        },
        {
            POSITION: {
                LENGTH: 8,
                WIDTH: 1.5,
                ASPECT: -4,
                X: 8
            }
        }
    ]
};
export const average4tdmScore = {
    PARENT: "overlord",
    LABEL: "Average 4TDM Score",
    GUNS: [
        ...weaponArray({
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        }, 4),
        {
            POSITION: {
                LENGTH: 0,
                WIDTH: 20
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([{ reload: 20 }]),
                TYPE: "average4tdmScoreOctoTank",
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 8
            }
        },
        {
            POSITION: {
                LENGTH: 0,
                WIDTH: 20
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([{ reload: 20 }]),
                TYPE: "average4tdmScoreSpike",
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 1
            }
        },
        {
            POSITION: {
                LENGTH: 0,
                WIDTH: 20
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([{ reload: 20 }]),
                TYPE: "average4tdmScoreCyclone",
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 2
            }
        },
        {
            POSITION: {
                LENGTH: 0,
                WIDTH: 20
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([{ reload: 20 }]),
                TYPE: "average4tdmScorePentaShot",
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 2
            }
        }
    ]
};
export const averageL39Hunt = {
    PARENT: "overlord",
    LABEL: "Average L-39 Hunt",
    NAME: "[L-39] overprot?",
    GUNS: [
        ...weaponArray({
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        }, 4),
        {
            POSITION: {
                LENGTH: 0,
                WIDTH: 20
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([{ reload: 20 }]),
                TYPE: "averageL39HuntOctoTank",
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 5
            }
        },
        {
            POSITION: {
                LENGTH: 0,
                WIDTH: 20
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([{ reload: 20 }]),
                TYPE: "averageL39HuntSidewinder",
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 2
            }
        },
        {
            POSITION: {
                LENGTH: 0,
                WIDTH: 20
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([{ reload: 20 }]),
                TYPE: "averageL39HuntMegaSmasher",
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 3
            }
        },
        {
            POSITION: {
                LENGTH: 0,
                WIDTH: 20
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([{ reload: 20 }]),
                TYPE: "averageL39HuntSeptaTrapper",
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 3
            }
        },
        {
            POSITION: {
                LENGTH: 0,
                WIDTH: 20
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([{ reload: 20 }]),
                TYPE: "averageL39HuntSurfer",
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 6
            }
        }
    ]
};
export const beeman = {
    PARENT: "genericTank",
    LABEL: "Beeman",
    GUNS: [
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.setTrap, { reload: 0.5, range: 0.5 }]),
                TYPE: "beemanTrap"
            }
        }
    ]
};
export const bigBalls = {
    PARENT: "overseer",
    LABEL: "BIG Balls",
    DANGER: 7,
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 14,
            WIDTH: 14,
            ASPECT: 1.5,
            ANGLE: 90
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.bigBalls]),
            TYPE: "bigBall",
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true,
            MAX_CHILDREN: 1
        }
    }, 2)
};
export const cocogoat = { // WIP!!
    PARENT: "basic",
    LABEL: "Cocogoat",
    COLOR: "#A2BCD2",
    TURRETS: [
        {
            TYPE: ["cocoHorn1", { MIRROR_MASTER_ANGLE: true }],
            POSITION: {
                SIZE: 20.125,
                X: -1,
                ANGLE: -5,
                LAYER: 1
            }
        },
        {
            TYPE: ["cocoHorn2", { MIRROR_MASTER_ANGLE: true }],
            POSITION: {
                SIZE: 20.125,
                X: -1,
                ANGLE: 5,
                LAYER: 1
            }
        },
        {
            TYPE: ["othercocoHorn1", { MIRROR_MASTER_ANGLE: true }],
            POSITION: {
                SIZE: 20.125,
                X: -1,
                Y: -2,
                ANGLE: -5,
                LAYER: 1
            }
        },
        {
            TYPE: ["othercocoHorn2", { MIRROR_MASTER_ANGLE: true }],
            POSITION: {
                SIZE: 20.125,
                X: -1,
                Y: 2,
                ANGLE: 5,
                LAYER: 1
            }
        }
    ]
};
export const cxATMG = {
    PARENT: "dominator",
    LABEL: "CX-ATMG",
    UPGRADE_LABEL: "CX-ATMG",
    COLOR: food.cube.COLOR,
    SHAPE: preset.shape.flatCube,
    SIZE: 12,
    BODY: {
        RESIST: 2,
        SPEED: 2.32,
        ACCELERATION: 0.8,
        HEALTH: 200,
        DAMAGE: 6,
        PENETRATION: 0.25,
        FOV: 1.35,
        PUSHABILITY: 0,
        HETERO: 0,
        SHIELD: base.SHIELD * 1.4
    },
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
            POSITION: [24, 7, -1.3, 0, 0, 90, 0]
        },
        {
            POSITION: [24, 7, -1.3, 0, 0, -90, 0]
        },
        {
            POSITION: [5.5, 6.5, -1.8, 6.5, 0, 0, 0]
        }
    ],
    TURRETS: [{
        POSITION: [20, 0, 25, 0, 180, 1],
        TYPE: ["cxATMGArm"]
    }, {
        POSITION: [20, 0, -25, 0, 180, 1],
        TYPE: ["cxATMGArm"]
    }, {
        POSITION: [26, 0, 0, 0, 360, 0],
        TYPE: ["dominationBody"]
    }]
};
export const damoclone = {
    PARENT: "genericTank",
    LABEL: "Damoclone",
    COLOR: "trans",
    HAS_NO_RECOIL: true,
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 16,
            WIDTH: 4
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone, g.spam]),
            TYPE: "bullet"
        }
    }, 24, { delayIncrement: 1 / 24 })
};
export const developer = {
    PARENT: "genericTank",
    LABEL: "Developer",
    BODY: {
        SHIELD: 1000,
        REGEN: 10,
        HEALTH: 100,
        DAMAGE: 10,
        DENSITY: 20,
        FOV: 5
    },
    //COLOR: "mirror", // todo: make sure mirror colour doesnt grey out your leaderboard
    SKILL_CAP: Array(10).fill(dfltskl),
    IGNORED_BY_AI: true,
    RESET_CHILDREN: true,
    ACCEPTS_SCORE: true,
    CAN_BE_ON_LEADERBOARD: true,
    CAN_GO_OUTSIDE_ROOM: false,
    IS_IMMUNE_TO_TILES: false,
    DRAW_HEALTH: true,
    ARENA_CLOSER: true,
    INVISIBLE: [0, 0],
    ALPHA: [0, 1],
    HITS_OWN_TYPE: "hardOnlyTanks",
    NECRO: false,
    SHAPE: [
        [-1, -0.8],
        [-0.8, -1],
        [0.8, -1],
        [1, -0.8],
        [0.2, 0],
        [1, 0.8],
        [0.8, 1],
        [-0.8, 1],
        [-1, 0.8]
    ],
    GUNS: [
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 10,
                ASPECT: -1.4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.op, { reload: 0.2, spray: 0, speed: 3, damage: 3 }]),
                TYPE: "developerBullet"
            }
        }
    ]
};
export const fat456 = makeRadialAuto(turrets.architectGun, {
    isTurret: true,
    danger: 7,
    size: 12,
    label: "Fat456",
    body: {
        FOV: base.FOV * 1.15,
        SPEED: base.SPEED * 4
    }
}).output;
fat456.COLOR = "#654321";
fat456.SIZE = 30;
export const heptaAutoBasic = makeAuto(tanks.basic, "Hepta Auto-Basic", preset.makeAuto.hepta);
export const literallyAMachineGun = {
    PARENT: "genericTank",
    LABEL: "Literally a Machine Gun",
    UPGRADE_LABEL: "L.a.M.G.",
    DANGER: 7,
    BODY: {
        FOV: base.FOV * 1.2
    },
    TURRETS: [
        {
            TYPE: "lamgSpinnerTurret",
            POSITION: {
                SIZE: 10,
                X: 14,
                LAYER: 1
            }
        }
    ],
    GUNS: [
        {
            POSITION: {
                LENGTH: 10,
                WIDTH: 2,
                DELAY: 2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([{ spray: 0, recoil: 0, shudder: 0, reload: 2, speed: 5, maxSpeed: 5 }]),
                TYPE: "bullet",
                FIXED_RELOAD: true
            }
        },
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 8
            }
        }
    ]
};
export const machineShot = {
    PARENT: "genericTank",
    LABEL: "Machine Shot",
    DANGER: 7,
    BODY: tanks.pentaShot.BODY,
    HAS_NO_RECOIL: true,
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
                SHOOT_SETTINGS: combineStats([g.machineShot]),
                TYPE: "bullet"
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
                SHOOT_SETTINGS: combineStats([g.machineShot]),
                TYPE: "bullet"
            }
        }]),
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.machineShot]),
                TYPE: "bullet"
            }
        }
    ]
};
export const meDoingYourMom = {
    PARENT: "genericTank",
    LABEL: "Me doing your mom",
    UPGRADE_LABEL: "M.D.Y.M.",
    DANGER: 7,
    BODY: {
        FOV: base.FOV * 3.5
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 128,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.assassin, { recoil: 0.01, reload: 0.01 }]),
                FIXED_RELOAD: true,
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 8,
                ASPECT: -2.2
            }
        }
    ]
};
export const meOnMyWayToDoYourMom = {
    PARENT: "genericTank",
    LABEL: "Me on my way to do your mom",
    UPGRADE_LABEL: "MOMWTDYM",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 19.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer, g.annihilator, { reload: 0.01, recoil: 10, spray: 1 }]),
                TYPE: "bullet"
            }
        }
    ]
};
export const quadCyclone = {
    PARENT: "genericTank",
    LABEL: "Quad-Cyclone",
    DANGER: 7,
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 20,
            WIDTH: 8
        }
    }, 4),
    TURRETS: weaponArray({
        TYPE: "cycloneTurret",
        POSITION: {
            SIZE: 20,
            X: 25,
            ARC: 0,
            LAYER: 1
        }
    }, 4)
};
export const rapture = {
    PARENT: "genericTank",
    LABEL: "Rapture",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 22.5,
                WIDTH: 19.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer, g.annihilator]),
                TYPE: "speedBullet"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 12.78,
                ASPECT: -1.5,
                X: 3
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 13,
                X: 18.5
            }
        }
    ]
};
export const schoolShooter = {
    PARENT: "genericTank",
    LABEL: "School Shooter",
    SHAPE: "m 7.93294,0.3852 c -0.0125,-0.025 -0.01,-0.2325 -0.01,-0.2325 l -0.0025,-0.105 -0.1025,0.0025 -0.095,0.2025 -0.095,0.145 c 0,0 -0.37496,0.0082 -0.535,0.005 -0.25,-0.005 -0.3925,-0.1425 -0.3925,-0.1425 l -0.0075,-0.095 -0.815,-0.005 c 0,0 0.005,-0.035 -0.015,-0.04 -0.02,-0.005 -0.99,-0.0025 -0.99,-0.0025 l -0.015,-0.0325 c 0,0 -0.1625,0 -0.2025,0.0025 -0.04,0.0025 -0.0875,0.055 -0.12,0.06 -0.0325,0.005 -0.1125,0.0025 -0.1125,0.0025 L 4.42044,0.0127 4.29794,0.0102 c 0,0 -0.005,0.05 0,0.115 -0.215,0 -1.80008,0.0032 -1.8775,0.0075 -0.045,0.0025 -0.09184,0.0296 -0.11302,0.05188 -0.02356,0.02476 -0.03814,0.06458 -0.03948,0.08562 -0.0675,0.005 -0.0825,0.0175 -0.12,0.055 -0.0375,0.0375 -0.03,0.125 -0.03,0.125 0,0 -0.57478,0.07816 -0.625,0.08 -0.16482,0.00598 -0.1125,-0.07 -0.3025,-0.05 -0.1014,0.01066 -1.09,0.125 -1.115,0.125 -0.025,0 -0.08438,0.01132 -0.0625,0.075 0.08812,0.25652 0.11084,0.58902 0.1025,0.69 -0.01078,0.13054 0.4025,-0.06 0.9225,-0.215 0.52,-0.155 1.095,-0.37 1.095,-0.37 0,0 0.05824,0.03246 0.0875,0.1025 0.02988,0.07156 0.0225,0.1575 0.0225,0.1575 0,0 -0.19,0.445 -0.24,0.52 -0.05,0.075 0.03,0.08 0.03,0.08 l 0.34,0.0925 c 0.035,0.00836 0.05582,-0.0025 0.06582,-0.03832 0.01532,-0.05488 0.02336,-0.27168 0.06336,-0.33168 0.04,-0.06 0.2175,-0.2675 0.2175,-0.2675 h 0.75832 l -0.00082,-0.31168 c 0,0 0.0025,0.01168 0.04914,0.005 0,0.80296 0.67824,1.48692 0.89502,1.59918 0.05768,0.02988 0.075,-0.005 0.09,-0.0325 0.015,-0.0275 0.18832,-0.30664 0.215,-0.36 0.02666,-0.05332 0.05332,-0.07332 -0.02668,-0.12664 C 4.0857,1.46426 4.10294,0.7702 4.10294,0.7702 c 0,0 0.285,-0.005 0.3175,-0.0025 0.0325,0.0025 0.13982,0.09734 0.1975,0.0975 0.23206,0.00074 0.2725,-0.1125 0.4475,-0.115 0.08006,-0.00114 0.9275,0 0.9275,0 v -0.1475 l 2.0025,0.0025 0.0025,-0.1975 c 0,0 -0.0525,0.0025 -0.065,-0.0225 z m -5.17634,0.66116 0.00134,-0.25164 0.5175,0.0025 c -0.02058,0.00796 0.0225,0.245 0.0225,0.245 l -0.54134,0.00414 z",
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 1.5,
                X: 50,
                Y: 5
            }
        },
        {
            POSITION: {
                LENGTH: 0,
                WIDTH: 2,
                X: 50,
                Y: 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.op, { damage: 1e6, reload: 0.3, spray: 0, speed: 2 }]),
                TYPE: "developerBullet",
                ALPHA: 0
            }
        }
    ]
};
export const smasher3 = makeRadialAuto(turrets.flailBall, {
    isTurret: true,
    danger: 8,
    label: "Smasher-3"
}).output;
export const tetraGunner = {
    PARENT: "genericTank",
    LABEL: "Tetra Gunner",
    DANGER: 7,
    GUNS: weaponArray([
        ...weaponMirror({
            POSITION: {
                LENGTH: 14,
                WIDTH: 4.5,
                Y: 3,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2, size: 0.75 }]),
                TYPE: "bullet"
            }
        }),
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 3.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        }
    ], 4)
};
export const theAmalgamation = makeAuto({
    PARENT: "genericTank",
    DANGER: 12,
    STAT_NAMES: statnames.mixed,
    BODY: {
        FOV: base.FOV * 1.3
    },
    GUNS: [
        {
            POSITION: [6, 12, 1.2, 8, 0, 0, 0],
            PROPERTIES: {
                MAX_CHILDREN: 4,
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, { reload: 0.5 }]),
                TYPE: ["drone", {
                    AI: { skynet: true },
                    INDEPENDENT: true,
                    BODY: { FOV: 1 }
                }],
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone"
            }
        },
        ...weaponMirror([
            {
                POSITION: [16, 8, 1, 0, 0, -90, 0.1],
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                    TYPE: "bullet",
                    LABEL: "thruster"
                }
            },
            {
                POSITION: [7, 7.5, 0.6, 7, 0, -90, 0],
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.swarm]),
                    TYPE: ["swarm", { AI: { FARMER: true }, INDEPENDENT: true }],
                    STAT_CALCULATOR: "swarm"
                }
            },
            {
                POSITION: [18, 8, 1, 0, 0, -130, 0.1],
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: [13, 8, 1, 0, 1, -135, 0.6],
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                    TYPE: "bullet",
                    LABEL: "thruster"
                }
            },
            {
                POSITION: [16, 8, 1, 0, 0, -145, 0.1],
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                    TYPE: "bullet",
                    LABEL: "thruster"
                }
            },
            {
                POSITION: [13.5, 3, 1, 0, -8.5, -10, 0.6],
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.artillery, g.twin]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: [17.3, 3, 1, 0, -7, -7, 0.2],
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.artillery, g.twin]),
                    TYPE: "bullet"
                }
            }
        ]),
        ...weaponStack({
            POSITION: {
                LENGTH: 21,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minigun]),
                TYPE: "bullet"
            }
        }, 3, { lengthOffset: 2, delayIncrement: 1 / 3 }),
        {
            POSITION: [19, 2, 1, 0, -2.5, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.twin, { recoil: 4 }, { recoil: 1.8 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [19, 2, 1, 0, 2.5, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.twin, { recoil: 4 }, { recoil: 1.8 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [12, 11, 1, 0, 0, 0, 0]
        },
        {
            POSITION: [20.5, 19.5, 1, 0, 0, 180, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer, g.annihilator]),
                TYPE: "bullet"
            }
        }
    ]
}, "The Amalgamation");
export const theConglomerate = {
    PARENT: "genericTank",
    LABEL: "The Conglomerate",
    DANGER: 13,
    BODY: {
        SPEED: base.SPEED * 0.85,
        FOV: base.FOV * 1.3
    },
    GUNS: [
        {
            POSITION: [30, 2, 1, 0, 4, 180, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [40, 7, 1, 0, 0, 0, 0]
        },
        {
            POSITION: [30, 2, 1, 0, -4, 180, 0.8],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [30, 2, 1, 0, 2.25, 180, 0.2],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [30, 2, 1, 0, -2.25, 180, 0.6],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [30, 2, 1, 0, 0, 180, 0.4],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [5, 13, 1, 20, 0, 180, 0]
        },
        ...weaponMirror([
            {
                POSITION: [14, 8, 1, 0, 1, -140, 0.6],
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                    TYPE: "bullet",
                    LABEL: "thruster"
                }
            },
            {
                POSITION: [16, 8, 1, 0, 0, -150, 0.1],
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
                    TYPE: "bullet",
                    LABEL: "thruster"
                }
            }
        ]),
        {
            POSITION: [20, 20, 1, 0, 0, 180, 0]
        },
        {
            POSITION: [20, 8, 1, 0, 0, 180, 0]
        },
        {
            POSITION: [24, 5, 1, 0, 0, 180, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.assassin, { speed: 2, reload: 2 }]), // not sure about damage/penetration/health stats
                TYPE: "bullet"
            }
        },
        {
            POSITION: [20, 16, 1, 0, 0, 180, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic]),
                TYPE: "masterBullet",
                MAX_CHILDREN: 4,
                DESTROY_OLDEST_CHILD: true,
                ALPHA: 0
            }
        },
        ...weaponMirror([
            {
                POSITION: [15, 7, 1, 0, 0, -60, 0]
            },
            {
                POSITION: [2, 7, 1.1, 15, 0, -60, 0],
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.setTrap, g.weak]),
                    TYPE: "setTrap"
                }
            }
        ]),
        {
            POSITION: [16, 16, 1.4, 0, 0, 180, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.honcho, g.bigCheese]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 1
            }
        },
        {
            POSITION: [16, 10, 1, 0, 5, 0, 2 / 3],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, g.quintuplet]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [19, 10, 1, 0, 3, 0, 1 / 3],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, g.quintuplet]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [16, 10, 1, 0, -5, 0, 2 / 3],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, g.quintuplet]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [19, 10, 1, 0, -3, 0, 1 / 3],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, g.quintuplet]),
                TYPE: "bullet"
            }
        },
        ...weaponMirror({
            POSITION: [12, 5, 1, 0, -6, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 }),
        {
            POSITION: [22, 10, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, g.quintuplet]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [22, 7, -1.5, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minigun]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [20, 7.5, -1.5, 0, 0, 0, 1 / 3],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minigun, { size: 7 / 7.5 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [18, 8, -1.5, 0, 0, 0, 2 / 3],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minigun, { size: 7 / 8 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [7, 7.5, 0.6, 7, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }
    ],
    TURRETS: [
        {
            POSITION: [6, 40, 0, 0, 180, 1],
            TYPE: "crowbarTurretTank"
        },
        {
            POSITION: [6, 30, 0, 0, 180, 1],
            TYPE: "crowbarTurretTank"
        },
        ...weaponMirror({
            POSITION: [13, 8, 0, -90, 190, 0],
            TYPE: ["sniper3gun", { INDEPENDENT: true }]
        }),
        {
            TYPE: ["triangleHat", { COLOR: "grey" }],
            POSITION: { SIZE: 6, LAYER: 1 }
        }
    ]
};
export const tracker3 = makeRadialAuto(turrets.tracker3gun, {
    isTurret: true,
    danger: 7,
    label: "Tracker-3"
}).output;
export const undercoverCop = {
    PARENT: "genericTank",
    LABEL: "Undercover Cop",
    BODY: {
        ...tanks.booster.BODY,
        SPEED: base.SPEED * 1.3875,
        FOV: base.FOV * 3
    },
    GUNS: tanks.booster.GUNS,
    TURRETS: [
        {
            TYPE: ["hexagonHat", { COLOR: "flashBlueGrey" }],
            POSITION: {
                SIZE: 6,
                Y: 8,
                LAYER: 1
            }
        },
        {
            TYPE: ["hexagonHat", { COLOR: "flashGreyRed" }],
            POSITION: {
                SIZE: 6,
                Y: -8,
                LAYER: 1
            }
        },
        {
            TYPE: ["squareHat", { COLOR: "flashGreyBlue" }],
            POSITION: {
                SIZE: 6,
                Y: 3,
                LAYER: 1
            }
        },
        {
            TYPE: ["squareHat", { COLOR: "flashRedGrey" }],
            POSITION: {
                SIZE: 6,
                Y: -3,
                LAYER: 1
            }
        }
    ]
};
export const unknownClass = {
    PARENT: "genericTank",
    SHAPE: 0, // custom "wobbly" circle
    SIZE: 1,
    COLOR: "black",
    BODY: {
        FOV: base.FOV * 5
    }
};
export const wifeBeater = {
    PARENT: "overlord",
    LABEL: "Wife Beater",
    DANGER: 8,
    COLOR: "#FD9100",
    STAT_NAMES: statnames.drone,
    BODY: {
        ACCELERATION: base.ACCEL * 0.75,
        SPEED: base.SPEED * 0.8,
        FOV: base.FOV * 1.1
    },
    MAX_CHILDREN: 16,
    GUNS: weaponArray({
        POSITION: [6, 12, 1.2, 8, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.op]),
            TYPE: "drone",
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true
        }
    }, 4)
};
export const worstTank = {
    PARENT: "genericTank",
    LABEL: "Worst Tank",
    DANGER: 7,
    BODY: {
        HEALTH: base.HEALTH * 0.4,
        SHIELD: base.SHIELD * 0.4,
        DENSITY: base.DENSITY * 0.3,
        SPEED: base.SPEED * 13 / 15
    },
    GUNS: [
        ...weaponMirror([{
            POSITION: {
                LENGTH: 14,
                WIDTH: 3,
                ASPECT: 4,
                X: -3,
                Y: 5,
                DELAY: 0.6
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.worstTank]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 3,
                ASPECT: 4,
                Y: -2.5,
                DELAY: 0.2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.worstTank]),
                TYPE: "bullet"
            }
        }], { delayIncrement: 0.2 }),
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 3,
                ASPECT: 4,
                X: 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.worstTank]),
                TYPE: "bullet"
            }
        }
    ]
};

// Dominators
export const dominator = {
    PARENT: "genericTank",
    LABEL: "Dominator",
    UPGRADE_LABEL: "Unknown",
    ON_MINIMAP: false,
    DANGER: 7,
    SKILL: skillSet({
        rld: 1,
        dam: 1,
        pen: 1,
        str: 1,
        spd: 1
    }),
    LEVEL: 45,
    LEVEL_CAP: 45,
    SIZE: 50,
    SYNC_WITH_TANK: true,
    BODY: {
        RESIST: 100,
        SPEED: 1.32,
        ACCELERATION: 0.8,
        HEALTH: 590,
        DAMAGE: 6,
        PENETRATION: 0.25,
        FOV: 0.5,
        PUSHABILITY: 0,
        HETERO: 0,
        SHIELD: base.SHIELD * 1.4
    },
    CONTROLLERS: ["nearestDifferentMaster", ["spin", { onlyWhenIdle: true }]],
    AI: { IGNORE_SHAPES: true },
    DISPLAY_NAME: true,
    TURRETS: [
        {
            POSITION: [22, 0, 0, 0, 360, 0],
            TYPE: "dominationBody"
        }
    ],
    CAN_BE_ON_LEADERBOARD: false,
    GIVE_KILL_MESSAGE: false,
    ACCEPTS_SCORE: false,
    HITS_OWN_TYPE: "pushOnlyTeam"
};
export const destroyerDominator = {
    PARENT: "dominator",
    UPGRADE_LABEL: "Destroyer",
    GUNS: [
        {
            POSITION: [15.25, 6.75, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.destroyerDominator]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [5, 6.75, -1.6, 6.75, 0, 0, 0]
        }
    ]
};
export const gunnerDominator = {
    PARENT: "dominator",
    UPGRADE_LABEL: "Gunner",
    GUNS: [
        {
            POSITION: [14.25, 3, 1, 0, -2, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.gunnerDominator]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [14.25, 3, 1, 0, 2, 0, 0.5],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.gunnerDominator]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [15.85, 3, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.gunnerDominator]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: [5, 8.5, -1.6, 6.25, 0, 0, 0]
        }
    ]
};
export const trapperDominator = {
    PARENT: "dominator",
    UPGRADE_LABEL: "Trapper",
    FACING_TYPE: ["spin", { speed: 0.02 }],
    GUNS: weaponArray([
        {
            POSITION: [4, 3.75, 1, 8, 0, 0, 0]
        },
        {
            POSITION: [1.25, 3.75, 1.7, 12, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.trapperDominator]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap",
                AUTOFIRE: true
            }
        }
    ], 8)
};

// Sanctuaries
export const sanctuary = {
    PARENT: "dominator",
    LABEL: "Sanctuary",
    DISPLAY_NAME: false,
    DISPLAY_SCORE: false,
    LEVEL: 45,
    SIZE: 20,
    FACING_TYPE: ["spin", { speed: 0.025 }],
    SKILL: skillSet({
        rld: 1.25,
        dam: 1.25,
        str: 1.25
    }),
    BODY: {
        HEALTH: 1280,
        DAMAGE: 5.5,
        SHIELD: base.SHIELD * 1.2
    },
    TURRETS: [
        {
            TYPE: "dominationBody",
            POSITION: {
                SIZE: 22
            }
        }
    ]
};
/* Generated using:
const sancTiers = [3, 6, 8, 9, 10, 12];
const sancHealerTiers = [2, 3, 4];
let result = "";
for (const tier of sancHealerTiers) {
    result += `export const sanctuaryHealerTier${sancHealerTiers.indexOf(tier) + 1} = { PARENT: "sanctuaryHealer", FACING_TYPE: ["spin", { speed: -0.06 }], GUNS: weaponArray([ { POSITION: { LENGTH: 6, WIDTH: 9, ASPECT: -0.5, X: 12.5 } }, { POSITION: { LENGTH: 5.5, WIDTH: 10, X: 10 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.basic, { range: 0.5, reload: 1.1, speed: 0.80 }, g.healer]), SPAWN_OFFSET: 0, TYPE: "healerSanctuaryBullet", AUTOFIRE: true } } ], ${tier}) };\n`;
};
for (const tier of sancTiers) {
    const sancIndex = sancTiers.indexOf(tier);
    result += `export const sanctuaryTier${sancIndex + 1} = { PARENT: "sanctuary", TURRETS: [], UPGRADE_LABEL: "Tier ${sancIndex + 1}", GUNS: weaponArray([{ POSITION: { LENGTH: 12, WIDTH: 4 } }, { POSITION: { LENGTH: 1.5, WIDTH: 4, ASPECT: 1.7, X: 12 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.trap, { shudder: 0.15, health: 7, reload: 1.5, speed: 1 }]), TYPE: ["trap", { BODY: { PUSHABILITY: 0.5 } }], STAT_CALCULATOR: "trap", AUTOFIRE: true } }], ${tier}) };\n`;
    result += `sanctuaryTier${sancIndex + 1}.TURRETS.push({ POSITION: { SIZE: 22 }, TYPE: "dominationBody" }, { POSITION: { SIZE: 9.3, LAYER: 1 }, TYPE: "sanctuaryHealerTier${sancIndex < 2 ? 1 : sancIndex < 4 ? 2 : sancIndex < 6 ? 3 : 3}" });\n`;
};
console.log(result);
*/
export const sanctuaryHealerTier1 = { PARENT: "sanctuaryHealer", FACING_TYPE: ["spin", { speed: -0.06 }], GUNS: weaponArray([{ POSITION: { LENGTH: 6, WIDTH: 9, ASPECT: -0.5, X: 12.5 } }, { POSITION: { LENGTH: 5.5, WIDTH: 10, X: 10 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.basic, { range: 0.5, reload: 1.1, speed: 0.80 }, g.healer]), SPAWN_OFFSET: 0, TYPE: "healerSanctuaryBullet", AUTOFIRE: true } }], 2) };
export const sanctuaryHealerTier2 = { PARENT: "sanctuaryHealer", FACING_TYPE: ["spin", { speed: -0.06 }], GUNS: weaponArray([{ POSITION: { LENGTH: 6, WIDTH: 9, ASPECT: -0.5, X: 12.5 } }, { POSITION: { LENGTH: 5.5, WIDTH: 10, X: 10 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.basic, { range: 0.5, reload: 1.1, speed: 0.80 }, g.healer]), SPAWN_OFFSET: 0, TYPE: "healerSanctuaryBullet", AUTOFIRE: true } }], 3) };
export const sanctuaryHealerTier3 = { PARENT: "sanctuaryHealer", FACING_TYPE: ["spin", { speed: -0.06 }], GUNS: weaponArray([{ POSITION: { LENGTH: 6, WIDTH: 9, ASPECT: -0.5, X: 12.5 } }, { POSITION: { LENGTH: 5.5, WIDTH: 10, X: 10 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.basic, { range: 0.5, reload: 1.1, speed: 0.80 }, g.healer]), SPAWN_OFFSET: 0, TYPE: "healerSanctuaryBullet", AUTOFIRE: true } }], 4) };
export const sanctuaryTier1 = { PARENT: "sanctuary", TURRETS: [], UPGRADE_LABEL: "Tier 1", GUNS: weaponArray([{ POSITION: { LENGTH: 12, WIDTH: 4 } }, { POSITION: { LENGTH: 1.5, WIDTH: 4, ASPECT: 1.7, X: 12 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.trap, { shudder: 0.15, health: 7, reload: 1.5, speed: 1 }]), TYPE: ["trap", { BODY: { PUSHABILITY: 0.5 } }], STAT_CALCULATOR: "trap", AUTOFIRE: true } }], 3) };
sanctuaryTier1.TURRETS.push({ POSITION: { SIZE: 22 }, TYPE: "dominationBody" }, { POSITION: { SIZE: 9.3, LAYER: 1 }, TYPE: "sanctuaryHealerTier1" });
export const sanctuaryTier2 = { PARENT: "sanctuary", TURRETS: [], UPGRADE_LABEL: "Tier 2", GUNS: weaponArray([{ POSITION: { LENGTH: 12, WIDTH: 4 } }, { POSITION: { LENGTH: 1.5, WIDTH: 4, ASPECT: 1.7, X: 12 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.trap, { shudder: 0.15, health: 7, reload: 1.5, speed: 1 }]), TYPE: ["trap", { BODY: { PUSHABILITY: 0.5 } }], STAT_CALCULATOR: "trap", AUTOFIRE: true } }], 6) };
sanctuaryTier2.TURRETS.push({ POSITION: { SIZE: 22 }, TYPE: "dominationBody" }, { POSITION: { SIZE: 9.3, LAYER: 1 }, TYPE: "sanctuaryHealerTier1" });
export const sanctuaryTier3 = { PARENT: "sanctuary", TURRETS: [], UPGRADE_LABEL: "Tier 3", GUNS: weaponArray([{ POSITION: { LENGTH: 12, WIDTH: 4 } }, { POSITION: { LENGTH: 1.5, WIDTH: 4, ASPECT: 1.7, X: 12 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.trap, { shudder: 0.15, health: 7, reload: 1.5, speed: 1 }]), TYPE: ["trap", { BODY: { PUSHABILITY: 0.5 } }], STAT_CALCULATOR: "trap", AUTOFIRE: true } }], 8) };
sanctuaryTier3.TURRETS.push({ POSITION: { SIZE: 22 }, TYPE: "dominationBody" }, { POSITION: { SIZE: 9.3, LAYER: 1 }, TYPE: "sanctuaryHealerTier2" });
export const sanctuaryTier4 = { PARENT: "sanctuary", TURRETS: [], UPGRADE_LABEL: "Tier 4", GUNS: weaponArray([{ POSITION: { LENGTH: 12, WIDTH: 4 } }, { POSITION: { LENGTH: 1.5, WIDTH: 4, ASPECT: 1.7, X: 12 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.trap, { shudder: 0.15, health: 7, reload: 1.5, speed: 1 }]), TYPE: ["trap", { BODY: { PUSHABILITY: 0.5 } }], STAT_CALCULATOR: "trap", AUTOFIRE: true } }], 9) };
sanctuaryTier4.TURRETS.push({ POSITION: { SIZE: 22 }, TYPE: "dominationBody" }, { POSITION: { SIZE: 9.3, LAYER: 1 }, TYPE: "sanctuaryHealerTier2" });
export const sanctuaryTier5 = { PARENT: "sanctuary", TURRETS: [], UPGRADE_LABEL: "Tier 5", GUNS: weaponArray([{ POSITION: { LENGTH: 12, WIDTH: 4 } }, { POSITION: { LENGTH: 1.5, WIDTH: 4, ASPECT: 1.7, X: 12 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.trap, { shudder: 0.15, health: 7, reload: 1.5, speed: 1 }]), TYPE: ["trap", { BODY: { PUSHABILITY: 0.5 } }], STAT_CALCULATOR: "trap", AUTOFIRE: true } }], 10) };
sanctuaryTier5.TURRETS.push({ POSITION: { SIZE: 22 }, TYPE: "dominationBody" }, { POSITION: { SIZE: 9.3, LAYER: 1 }, TYPE: "sanctuaryHealerTier3" });
export const sanctuaryTier6 = { PARENT: "sanctuary", TURRETS: [], UPGRADE_LABEL: "Tier 6", GUNS: weaponArray([{ POSITION: { LENGTH: 12, WIDTH: 4 } }, { POSITION: { LENGTH: 1.5, WIDTH: 4, ASPECT: 1.7, X: 12 }, PROPERTIES: { SHOOT_SETTINGS: combineStats([g.trap, { shudder: 0.15, health: 7, reload: 1.5, speed: 1 }]), TYPE: ["trap", { BODY: { PUSHABILITY: 0.5 } }], STAT_CALCULATOR: "trap", AUTOFIRE: true } }], 12) };
sanctuaryTier6.TURRETS.push({ POSITION: { SIZE: 22 }, TYPE: "dominationBody" }, { POSITION: { SIZE: 9.3, LAYER: 1 }, TYPE: "sanctuaryHealerTier3" });

// Motherships
export const mothership = {
    PARENT: "genericTank",
    LABEL: "Mothership",
    NAME: "Mothership",
    DANGER: 10,
    SIZE: generics.genericTank.SIZE * (12 / 3),
    SHAPE: 16,
    STAT_NAMES: statnames.drone,
    VALUE: 5e5,
    SKILL: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9],
    BODY: {
        REGEN: 0.5,
        FOV: 1,
        SHIELD: 0,
        ACCEL: 0.2,
        SPEED: 0.3,
        HEALTH: 4000,
        PUSHABILITY: 0.15,
        DENSITY: 0.2,
        DAMAGE: 1.5
    },
    HITS_OWN_TYPE: "pushOnlyTeam",
    GUNS:
        weaponArray([
            {
                POSITION: [4.3, 3.1, 1.2, 8, 0, 22.5, 0],
                PROPERTIES: {
                    MAX_CHILDREN: 2,
                    SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.mothership]),
                    TYPE: "drone",
                    AUTOFIRE: true,
                    SYNCS_SKILLS: true,
                    STAT_CALCULATOR: "drone",
                    WAIT_TO_CYCLE: true
                }
            }, {
                POSITION: [4.3, 3.1, 1.2, 8, 0, 45, 1 / 32],
                PROPERTIES: {
                    MAX_CHILDREN: 2,
                    SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.mothership]),
                    TYPE: ["drone", {
                        AI: { skynet: true },
                        INDEPENDENT: true,
                        BODY: { FOV: 2 }
                    }],
                    AUTOFIRE: true,
                    SYNCS_SKILLS: true,
                    STAT_CALCULATOR: "drone",
                    WAIT_TO_CYCLE: true
                }
            }
        ], 8, { delayIncrement: 1 / 16 })
};
export const flagship = {
    PARENT: "mothership",
    LABEL: "Flagship",
    NAME: "Flagship",
    TURRETS: [
        {
            TYPE: "flagshipTurret",
            POSITION: {
                SIZE: 10,
                ANGLE: 45,
                LAYER: 1
            }
        }
    ]
};
export const turkeyNose = {
    COLOR: "pureBlack",
    LABEL: "",
    SIZE: 6.45
};
export const turkeyEye = {
    COLOR: "white",
    LABEL: "",
    TURRETS: [
        {
            POSITION: [10.75, 1, 0, 0, 360, 1],
            TYPE: "turkeyNose"
        }
    ]
};
export const turkeyHead = {
    LABEL: "Turkey",
    SIZE: 26.9,
    GUNS: [
        {
            POSITION: [19.8, 8.1, -1.75, 5.5, 0, 0, 0]
        }
    ],
    SHAPE: 0,
    TURRETS: [
        {
            POSITION: [6.5, 7, -5, 0, 360, 1],
            TYPE: "turkeyEye"
        },
        {
            POSITION: [6.5, 7, 5, 0, 360, 1],
            TYPE: "turkeyEye"
        }
    ]
};
export const turkey = {
    PARENT: "genericTank",
    LABEL: "Turkey",
    NAME: "Turkey",
    SIZE: 50,
    MAX_CHILDREN: 16,
    SHAPE: 16,
    BODY: {
        FOV: 1.5,
        SHIELD: 0,
        ACCEL: 0.2,
        SPEED: 0.3,
        HEALTH: 2000,
        PUSHABILITY: 0.15,
        DENSITY: 0.2,
        DAMAGE: 1.5
    },
    GUNS: [
        {
            POSITION: [18, 4.69, 1, 0, 0, 135, 0],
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
            POSITION: [20.96, 6.69, 1, 0, 0, 157.5, 0],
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
            POSITION: [18, 4.69, 1, 0, 0, 225, 0],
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
            POSITION: [20.96, 6.69, 1, 0, 0, 202.5, 0],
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
            POSITION: [24.09, 8.69, 1, 0, 0, 180, 0],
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
            POSITION: [24.09, 8.69, 1, 0, 0, 180, 0],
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
            POSITION: [4, 5, 1, 10, 0, 105, 0],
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
            POSITION: [4, 5, 1, 10, 0, -105, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.mothership]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true
            }
        }
    ],
    TURRETS: [
        {
            POSITION: [10, 8.75, 0, 0, 360, 1],
            TYPE: "turkeyHead"
        }
    ]
};

// Spectators
function spectatorSelect(body, playersOnly, canSelectSelf) {
    const cursor = {
        x: body.control.target.x + body.x,
        y: body.control.target.y + body.y
    };
    let lowest = Infinity;
    let closest;
    for (const instance of entityMap.values()) {
        if (instance.source === body && (instance !== body || !canSelectSelf)) {
            continue;
        }
        if (playersOnly && (!instance.isPlayer || instance.isBot)) {
            continue;
        }
        const distance = (instance.x - cursor.x) ** 2 + (instance.y - cursor.y) ** 2;
        if (distance < lowest) {
            lowest = distance;
            closest = instance;
        }
    }
    if (!closest || closest.bond) {
        return;
    }
    const message = [
        `Selected ${closest.name || (closest.isPlayer ? "an unnamed player" : "a")}${(closest.name || closest.isPlayer) ? "'s" : ""} ${closest.label} (ID #${closest.id}).`,
        `Score: ${closest.skill.score};`,
        `Build: ${closest.skill.raw.join("/")};`
    ];
    body.socket.talk(PACKETS.SERVER_MESSAGE, 20_000, message.join("\n"));
    body.store.selectedEntity = closest;
}
export const spectator = {
    PARENT: "genericTank",
    LABEL: "Spectator",
    ALPHA: 0,
    CAN_BE_ON_LEADERBOARD: false,
    CAN_GO_OUTSIDE_ROOM: true,
    ACCEPTS_SCORE: false,
    DRAW_HEALTH: false,
    HITS_OWN_TYPE: "never",
    IGNORED_BY_AI: true,
    ARENA_CLOSER: true,
    IS_IMMUNE_TO_TILES: true,
    IS_IMMUNE_TO_PORTALS: true,
    FULL_INVISIBLE: true,
    MIDDLE_FIRE: true,
    CAN_SELECT_SELF: true,
    CAN_SEE_INVISIBLE_ENTITIES: true,
    LAYER: 13,
    BODY: {
        PUSHABILITY: 0,
        SPEED: base.SPEED * 3.5,
        ACCELERATION: base.ACCEL * 1.5,
        FOV: 4,
        DAMAGE: 0,
        HEALTH: 1e100,
        SHIELD: 1e100,
        REGEN: 1e100
    },
    GUNS: [{
        POSITION: {
            LENGTH: 0,
            WIDTH: 0
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, { reload: 0.2 }, g.fake]),
            TYPE: "bullet",
            ALPHA: 0,
            IDENTIFIER: "spectatorSelect"
        }
    }, {
        POSITION: {
            LENGTH: 0,
            WIDTH: 0
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, { reload: 0.25 }, g.fake]),
            TYPE: "bullet",
            ALPHA: 0,
            ALT_FIRE: true
        }
    }],
    ON: [{
        event: "altFire",
        handler: ({ body }) => {
            body.x = body.x + body.control.target.x;
            body.y = body.y + body.control.target.y;
        }
    }, {
        event: "fire",
        handler: ({ body, gun }) => {
            if (!body.socket || gun.identifier !== "spectatorSelect") {
                return;
            }
            spectatorSelect(body, !body.socket.player.command.mmb, body.settings.canSelectSelf);
        }
    }]
};
export const guillotine = {
    PARENT: "spectator",
    LABEL: "Guillotine",
    CAN_SELECT_SELF: false,
    TOOLTIP: `Use left click to inspect players and middle click to inspect any entity. Right click to teleport. Press ${key("ability")} to kill the selected entity.`,
    GUNS: [
        {
            POSITION: {
                LENGTH: 8,
                WIDTH: 12,
                X: 31
            }
        },
        {
            POSITION: {
                LENGTH: 10,
                WIDTH: 10,
                ASPECT: 1.6,
                X: -5,
                Y: -8,
                ANGLE: 90
            }
        },
        ...weaponMirror({
            POSITION: {
                LENGTH: 40,
                WIDTH: 2,
                Y: 7
            }
        }),
        ...spectator.GUNS
    ],
    TURRETS: [
        {
            POSITION: {
                SIZE: 2,
                X: 35,
                LAYER: 1
            },
            TYPE: ["circleHat", { COLOR: "grey" }]
        }
    ],
    ON: [
        {
            event: "control",
            handler: ({ body }) => {
                const s = body.store;
                if (!s.selectedEntity) {
                    return;
                }
                s.selectedEntity.kill();
                body.sendMessage("Killed the selected entity.");
            }
        }
    ]
};
export const banHammer = {
    PARENT: "spectator",
    LABEL: "Ban Hammer",
    CAN_SELECT_SELF: false,
    TOOLTIP: `Use left click to inspect players and middle click to inspect any entity. Right click to teleport. Press ${key("ability")} to ban the selected player.`,
    GUNS: [
        { POSITION: [30, 7, 1.3, 0, 0, 0, 0] },
        { POSITION: [3, 11, 0.75, 7.5, -36, 90, 0] },
        { POSITION: [3, 11, 0.75, 7.5, 36, -90, 0] },
        { POSITION: [11, 14, 1, 30.5, 0, 0, 0] },
        { POSITION: [13, 10.5, -1.2, 0, 0, 0, 0] },
        ...spectator.GUNS
    ],
    ON: [
        {
            event: "control",
            handler: ({ body }) => {
                const selected = body.store.selectedEntity;
                if (!selected || !selected.isPlayer || !selected.socket) {
                    return;
                }
                if (selected.socket.status.opera >= 4) {
                    body.sendMessage("You cannot ban this player!");
                    return;
                }
                const type = body.store.banCommandType ?? 1;
                if (type === 1) {
                    gameManager.socketManager.ban(selected.socket, "Ban Hammer");
                    body.sendMessage("Banned the selected player.");
                } else {
                    gameManager.socketManager.permaban(selected.socket, "Ban Hammer");
                    body.sendMessage("Permanently banned the selected player.");
                }
            }
        }
    ]
};

// Other
export const antiTankMachineGun = {
    PARENT: "dominator",
    LABEL: "Anti-Tank Machine Gun",
    UPGRADE_LABEL: "A.T.M.G.",
    CONTROLLERS: [["spin", { onlyWhenIdle: true }], "nearestDifferentMaster"],
    LEVEL: 45,
    SIZE: 32,
    BODY: {
        RESIST: 100,
        SPEED: 1.32,
        ACCELERATION: 0.8,
        HEALTH: 1e99,
        DAMAGE: 6,
        PENETRATION: 0.25,
        FOV: 1.35,
        PUSHABILITY: 0,
        HETERO: 0,
        SHIELD: base.SHIELD * 1.4
    },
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
            POSITION: { LENGTH: 10, WIDTH: 8.00000011920929, ASPECT: -1.2000000476837158, X: 9.999999999999998, Y: -6.123234262925839e-16, ANGLE: 90.00000250447816 }
        },
        {
            POSITION: { LENGTH: 10, WIDTH: 8.00000011920929, ASPECT: -1.2000000476837158, X: 9.999999999999998, Y: -6.123233601181349e-16, ANGLE: -90.00000250447816 }
        },
        {
            POSITION: { LENGTH: 5, WIDTH: 6.000000238418579, ASPECT: -1.600000023841858, X: 7.5, Y: -4.592425496802574e-16, ANGLE: 0 }
        }
    ],
    TURRETS: [{
        POSITION: [20, 0, 25, 0, 180, 1],
        TYPE: ["antiTankMachineGunArm"]
    }, {
        POSITION: [20, 0, -25, 0, 180, 1],
        TYPE: ["antiTankMachineGunArm"]
    }, {
        POSITION: [25, 0, 0, 0, 360, 0],
        TYPE: ["dominationBody"]
    }]
};
export const arenaCloser = {
    PARENT: "genericTank",
    LABEL: "Arena Closer",
    DISPLAY_NAME: false,
    DANGER: 10,
    SIZE: 34,
    COLOR: "yellow",
    LAYER: 13,
    BODY: {
        REGEN: 1e5,
        HEALTH: 1e6,
        DENSITY: 30,
        DAMAGE: 1e5,
        FOV: 10,
        SPEED: 4
    },
    SKILL: skillSet({ rld: 1, dam: 1, pen: 1, str: 1, spd: 1, atk: 1, hlt: 1, shi: 1, rgn: 1, mob: 1 }),
    DRAW_HEALTH: false,
    HITS_OWN_TYPE: "never",
    ARENA_CLOSER: true,
    IS_IMMUNE_TO_TILES: true,
    GUNS: [
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 10
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, { reload: 0.8, recoil: 0.25, health: 1e3, damage: 1e3, pen: 1e3, speed: 3, maxSpeed: 1, range: 1.8, density: 4, spray: 0.25 }]),
                TYPE: ["bullet", { LAYER: 12 }]
            }
        }
    ]
};
export const arrasPolice = {
    PARENT: "undercoverCop",
    LABEL: "ARRAS POLICE",
    SIZE: 60,
    COLOR: "grey",
    UPGRADE_COLOR: "flashBlueRed"
};
export const baseProtector = {
    PARENT: "genericTank",
    LABEL: "Base",
    ON_MINIMAP: false,
    SIZE: 64,
    DAMAGE_CLASS: 0,
    ACCEPTS_SCORE: false,
    CAN_BE_ON_LEADERBOARD: false,
    IGNORED_BY_AI: true,
    HITS_OWN_TYPE: "pushOnlyTeam",
    SKILL: skillSet({
        rld: 1,
        dam: 1,
        pen: 1,
        spd: 1,
        str: 1
    }),
    BODY: {
        SPEED: 0,
        HEALTH: 1e4,
        DAMAGE: 10,
        PENETRATION: 0.25,
        SHIELD: 1e3,
        REGEN: 100,
        FOV: 1,
        PUSHABILITY: 0,
        RESIST: 10000,
        HETERO: 0
    },
    FACING_TYPE: ["spin", { speed: 0.04 }],
    TURRETS: [
        {
            POSITION: [25, 0, 0, 0, 360, 0],
            TYPE: "dominationBody"
        },
        ...weaponArray({
            POSITION: [12, 7, 0, 45, 100, 0],
            TYPE: "baseSwarmTurret"
        }, 4)
    ],
    GUNS: weaponArray([
        {
            POSITION: [4.5, 11.5, -1.3, 6, 0, 45, 0]
        },
        {
            POSITION: [4.5, 8.5, -1.5, 7, 0, 45, 0]
        }
    ], 4)
};
export const baseProtector_diep = {
    PARENT: "genericTank",
    LABEL: "Base",
    STAT_NAMES: statnames.drone,
    ON_MINIMAP: false,
    SIZE: 20,
    DAMAGE_CLASS: 0,
    ACCEPTS_SCORE: false,
    CAN_BE_ON_LEADERBOARD: false,
    IGNORED_BY_AI: true,
    HITS_OWN_TYPE: "pushOnlyTeam",
    SKILL: skillSet({
        rld: 1,
        dam: 1,
        pen: 1,
        spd: 1,
        str: 1
    }),
    BODY: {
        SPEED: 0,
        HEALTH: 1e4,
        DAMAGE: 10,
        PENETRATION: 0.25,
        SHIELD: 1e3,
        REGEN: 100,
        FOV: 1,
        PUSHABILITY: 0,
        RESIST: 10000,
        HETERO: 0
    },
    FACING_TYPE: ["spin", { speed: 0.04 }],
    ALPHA: 0,
    GUNS: [
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, { reload: 1 / 3, size: 2 / 3 }]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 12,
                LABEL: "Protector"
            }
        }
    ]
};
export const manager_special = {
    PARENT: "spectator",
    LABEL: "Manager",
    MIDDLE_FIRE: false,
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    GUNS: [
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, { reload: 0.05, speed: 2, maxSpeed: 2, damage: 100 }]),
                TYPE: ["drone", { ARENA_CLOSER: false }],
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 8
            }
        }
    ]
};
