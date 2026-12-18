import { combineStats, LayeredBoss, makeAura, makeMenu, makeRadialAuto, weaponArray, weaponMirror, weaponStack, getStatFrom, skillSet } from "../facilitators.js";
import { base, statnames } from "../constants.js";
import * as g from "../gunvals.js";
import { IO, ioTypes } from "../../../miscFiles/controllers.js";
import { Entity } from "../../../game/entities/entity.js";
import * as tanks from "../groups/tanks/main.js";
import * as food from "../groups/food.js";
import * as generics from "../groups/generics.jsjs";

export const menu_testing = makeMenu("Testing", {
    upgrades: [
        "ball",
        "rainbowTesseract",
        "tagger",
        "roaringLancer",
        "gunLayerTest",
        "diamondShape",
        "miscTest",
        "mmaTest",
        "vulnturrettest",
        "onTest",
        "alphaGunTest",
        "strokeWidthTest",
        "testLayeredBoss",
        "tooltipTank",
        "turretLayerTesting",
        "bulletSpawnTest",
        "propTest",
        "weaponArrayTest",
        "radialAutoTest",
        "imageShapeTest",
        "screenShakeTest",
        "turretStatScaleTest",
        "auraBasic",
        "auraHealer",
        "ghoster",
        "gunBenchmark",
        "switcheroo",
        "armyOfOne",
        ["developer", "developer"],
        "vanquisher",
        "syncWithTankTest",
        "airblast",
        "anglemancer",
        "backwardsExports",
        "overrideTest",
        "bulletStatsTest"
    ], tooltip: "A large selection of tanks that use many of the features of Open Source Arras.\n" + "WARNING: There are a lot of entities in here and having this menu open may cause noticeable frame drops!"
});

const tessFaceColors = Array.from({ length: 20 }, (_, i) =>
    ["red", "orange", "yellow", "green", "blue", "purple"][i % 6]
);
export const rainbowTesseract = {
    PARENT: "tesseract",
    LABEL: "Rainbow Tesseract",
    NAME: "Rainbow Tesseract",
    SHAPE: `${food.tesseract.SHAPE}/${tessFaceColors.join(",")}`
};

// Tagger
export const tagBullet = {
    PARENT: "bullet",
    ON: [
        {
            event: "collide",
            handler: ({ instance, other }) => {
                if (other.team != instance.team) {
                    other.team = instance.team;
                    other.color = instance.color;
                }
            }
        }
    ]
};
export const tagger = {
    PARENT: "genericTank",
    LABEL: "Tagger",
    GUNS: [
        {
            POSITION: {},
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic]),
                TYPE: "tagBullet"
            }
        }
    ]
};

// Lancer
statnames.lancer = {
    BULLET_SPEED: "Lance Range",
    BULLET_HEALTH: "Lance Longevity",
    BULLET_PEN: "Lance Sharpness",
    BULLET_DAMAGE: "Lance Damage",
    RELOAD: "Recharge Time"
};

export const roaringParent = {
    HITS_OWN_TYPE: "never",
    DISPLAY_NAME: false,
    IGNORED_BY_AI: true,
    ACCEPTS_SCORE: false,
    CAN_BE_ON_LEADERBOARD: false,
    IS_IMMUNE_TO_TILES: false,
    DRAW_HEALTH: false,
    ARENA_CLOSER: true,
    CAN_GO_OUTSIDE_ROOM: true,
    INTANGIBLE: true,
    BORDERLESS: true,
    LAYER: -1,
    BODY: {
        SHIELD: 1e9,
        REGEN: 1e6,
        HEALTH: 1e9,
        DENSITY: 0,
        SPEED: 0,
        PUSHABILITY: 0,
        DAMAGE: 0
    },
    ON: [
        {
            event: "tick",
            handler: ({ body }) => {
                body.ticking ??= 0;
                body.ticking++;

                const k = body.master.facing;
                Object.defineProperty(body, "facing", {
                    get: () => {
                        return k;
                    }, set: () => { }
                });

                body.alpha -= 0.1;
                if (body.alpha <= 0) {
                    body.kill();
                }
            }
        }
    ]
};
export const roaringHat = {
    PARENT: "circleHat",
    COLOR: "#000000",
    BORDERLESS: true
};
export const roaringHat2 = {
    PARENT: "circleHat",
    COLOR: "#FFFFFF",
    BORDERLESS: true
};
export const roaringLancer = {
    PARENT: "genericTank",
    LABEL: "Roaring Lancer",
    COLOR: "#000000",
    BORDERLESS: true,
    STAT_NAMES: statnames.lancer,
    TOOLTIP: "Click to charge in the direction you're facing.",
    ON: [
        {
            event: "fire",
            handler: ({ body, gun }) => {
                function afterImage() {
                    const o = new Entity({ x: body.x, y: body.y });
                    o.master = body;

                    o.define(body.defs[0]);
                    o.define("roaringParent");

                    o.team = body.team;
                    o.SIZE = body.size;
                    o.color.base = body.color.base;
                    o.master = body;
                }

                if (gun.identifier === "charge") {
                    const interval = setInterval(afterImage, 100);
                    setTimeout(() => clearInterval(interval), 1_000);
                };
            }
        }
    ],
    TURRETS: [
        {
            TYPE: "roaringHat2",
            POSITION: {
                SIZE: 23.5,
                LAYER: 1
            }
        },
        {
            TYPE: "roaringHat",
            POSITION: {
                SIZE: 20,
                LAYER: 1
            }
        }
    ],
    GUNS: [
        ...weaponStack({
            POSITION: {
                LENGTH: 8,
                WIDTH: 4,
                ASPECT: 1.4,
                X: 8.5
            },
            PROPERTIES: {
                AUTOFIRE: true,
                SHOOT_SETTINGS: combineStats([{ reload: 6, recoil: 0, health: 0.5, damage: 2, pen: 1.6, speed: 2 / 3, range: 0.08, spray: 180 }]),
                TYPE: ["bullet", {
                    ALPHA: 0,
                    LABEL: "Lance"
                }]
            }
        }, 2, { xPosOffset: 1.5 }),
        {
            POSITION: {
                LENGTH: 30,
                WIDTH: 0.377,
                ASPECT: -55
            },
            PROPERTIES: {
                COLOR: "#FFFFFF",
                BORDERLESS: true
            }
        },
        {
            POSITION: {
                LENGTH: 25,
                WIDTH: 0.3,
                ASPECT: -55
            },
            PROPERTIES: {
                COLOR: "#000000",
                BORDERLESS: true
            }
        },
        {
            POSITION: {
                LENGTH: 2,
                WIDTH: 2,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, { reload: 11, recoil: 9.75 * 2 }]),
                TYPE: ["bullet", { ALPHA: 0 }],
                IDENTIFIER: "charge"
            }
        }
    ]
};

export const gunLayerTest = {
    PARENT: "genericTank",
    LABEL: "Gun Layer Test",
    GUNS: [
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8,
                Y: -3,
                LAYER: -1
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8,
                Y: 3,
                LAYER: -3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic]),
                TYPE: "bullet"
            }
        }
    ]
};

// to be sorted later
export const bacteria = {
    PARENT: "genericTank",
    LABEL: "Bacteria",
    MAX_BULLETS: 32,
    CONNECT_CHILDREN_ON_CAMERA: true,
    GUNS: [
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 32
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, { reload: 2, recoil: 0.25, shudder: 0.1, size: 0.62, speed: 2 }]),
                TYPE: "bacteriaClone",
                NO_LIMITATIONS: true,
                WAIT_TO_CYCLE: true
            }
        }
    ]
};
export const bacteriaClone = {
    PARENT: "genericTank",
    LABEL: "Bacteria",
    FACING_TYPE: "smoothToTarget",
    CONTROLLERS: ["mapTargetToGoal"],
    BODY: {
        SPEED: base.SPEED * 0.5
    },
    CONNECT_CHILDREN_ON_CAMERA: true,
    CLEAR_ON_MASTER_UPGRADE: false,
    GUNS: [
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 32
            }
        }
    ]
    //GUNS: bacteria.GUNS // server stress test mode
};
class io_turretWithMotion extends IO {
    constructor(b) {
        super(b);
    }
    think() {
        return {
            target: this.body.master.velocity,
            main: true
        };
    }
}
ioTypes.turretWithMotion = io_turretWithMotion;
export const latDeco1 = {
    PARENT: "genericTank",
    LABEL: "Tank Deco",
    FACING_TYPE: ["turnWithSpeed"],
    COLOR: "#5C533F",
    SHAPE: "M -1 -2 C -1 -2 -1 -3 0 -3 C 1 -3 1 -2 1 -2 V 2 C 1 2 1 3 0 3 C -1 3 -1 2 -1 2 V -2",
    MIRROR_MASTER_ANGLE: true
};
export const latDeco2 = {
    PARENT: "genericTank",
    LABEL: "Tank Deco",
    FACING_TYPE: ["turnWithSpeed"],
    COLOR: "#5C533F",
    SHAPE: "M -2 0 H 2 L 0 1 L -2 0",
    MIRROR_MASTER_ANGLE: true
};
export const latDeco3 = {
    PARENT: "genericTank",
    LABEL: "Tank Deco",
    FACING_TYPE: ["turnWithSpeed"],
    COLOR: "#3F3B2D",
    SHAPE: "M -10 -1 L 10 -1 L 10 1 L -10 1 L -10 -1",
    MIRROR_MASTER_ANGLE: true
};
export const latRight = {
    PARENT: "genericTank",
    LABEL: "Tank Side",
    FACING_TYPE: ["turnWithSpeed"],
    COLOR: "#96794E",
    SHAPE: "M -6 0 H 5 V 1 C 5 2 4 2 4 2 H -5 C -6 2 -6 1 -6 1 V 0",
    MIRROR_MASTER_ANGLE: true,
    TURRETS: [
        {
            POSITION: [4.8, 31, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [4.8, 24, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [4.8, 17, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [4.8, -42, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [4.8, -35, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [4.8, -28, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [18, -5, 0, 0, 0, 1],
            TYPE: "latDeco2"
        }
    ]
};
export const latLeft = {
    PARENT: "genericTank",
    LABEL: "Tank Side",
    FACING_TYPE: ["turnWithSpeed"],
    COLOR: "#96794E",
    SHAPE: "M -5 0 H 6 V 1 C 6 2 5 2 5 2 H -4 C -5 2 -5 1 -5 1 V 0",
    MIRROR_MASTER_ANGLE: true,
    TURRETS: [
        {
            POSITION: [4.8, -31, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [4.8, -24, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [4.8, -17, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [4.8, 42, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [4.8, 35, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [4.8, 28, 10, 0, 0, 1],
            TYPE: "latDeco1"
        },
        {
            POSITION: [18, 5, 0, 0, 0, 1],
            TYPE: "latDeco2"
        }
    ]
};
export const latBase = {
    PARENT: "genericTank",
    LABEL: "Tank Base",
    CONTROLLERS: ["turretWithMotion"],
    COLOR: "#96794E",
    SHAPE: [
        [1.1, 1],
        [1.4, 0],
        [1.1, -1],
        [-1.1, -1],
        [-0.8, 0],
        [-1.1, 1]
    ],
    GUNS: [
        {
            POSITION: [16, 5.5, 1, 1, 6.5, 0, 0]
        },
        {
            POSITION: [14.5, 5.5, 1, 1, 6.5, 0, 0]
        },
        {
            POSITION: [13, 5.5, 1, 1, 6.5, 0, 0]
        },
        {
            POSITION: [16, 5.5, 1, 1, -6.5, 0, 0]
        },
        {
            POSITION: [14.5, 5.5, 1, 1, -6.5, 0, 0]
        },
        {
            POSITION: [13, 5.5, 1, 1, -6.5, 0, 0]
        },
        {
            POSITION: [13, 5.5, 1, 1, 6.5, 180, 0]
        },
        {
            POSITION: [11.5, 5.5, 1, 1, 6.5, 180, 0]
        },
        {
            POSITION: [10, 5.5, 1, 1, 6.5, 180, 0]
        },
        {
            POSITION: [8.5, 5.5, 1, 1, 6.5, 180, 0]
        },
        {
            POSITION: [13, 5.5, 1, 1, -6.5, 180, 0]
        },
        {
            POSITION: [11.5, 5.5, 1, 1, -6.5, 180, 0]
        },
        {
            POSITION: [10, 5.5, 1, 1, -6.5, 180, 0]
        },
        {
            POSITION: [8.5, 5.5, 1, 1, -6.5, 180, 0]
        }
    ],
    TURRETS: [
        {
            POSITION: [5.3, 0, -10, 0, 0, 1],
            TYPE: "latLeft"
        },
        {
            POSITION: [5.3, 0, -10, 180, 0, 1],
            TYPE: "latRight"
        },
        {
            POSITION: [2, 0, -1.4, 90, 0, 1],
            TYPE: "latDeco3"
        }
    ]
};
export const literallyATank = {
    PARENT: "genericTank",
    LABEL: "Literally A Tank",
    DANGER: 6,
    BODY: {
        HEALTH: base.HEALTH * 1.2
    },
    SHAPE: "M -1 -1 H 0 C 1 -1 1 0 1 0 C 1 0 1 1 0 1 H -1 V -1",
    GUNS: [
        {
            POSITION: [30, 8, 1, 0, 0, 0, 0]
        },
        {
            POSITION: [4, 8, -1.4, 8, 0, 0, 0]
        },
        {
            POSITION: [12, 8, 1.3, 30, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, { reload: 3, damage: 1.2, shudder: 0.5 }]),
                TYPE: "developerBullet"
            }
        },
        {
            POSITION: [2, 11, 1, 34, 0, 0, 0]
        }
    ],
    TURRETS: [
        {
            POSITION: [15, 0, 0, 0, 360, 1],
            TYPE: ["circleHat", { COLOR: "#5C533F" }]
        },
        {
            POSITION: [10, 0, 0, 0, 360, 1],
            TYPE: ["circleHat", { COLOR: "#736245" }]
        },
        {
            POSITION: [35, 0, 0, 0, 360, 0],
            TYPE: ["latBase", { COLOR: "#96794E" }]
        }
    ]
};

// airblast testing
export const airblastBullet = { PARENT: "bullet", ALPHA: 0.5, BODY: { KNOCKBACK: 30 } };
export const airblast = {
    PARENT: "genericTank",
    LABEL: "Airblast",
    GUNS: [
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 10,
                ASPECT: 1.4,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun]),
                TYPE: "airblastBullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 8,
                ASPECT: 1.4,
                X: 8
            }
        }
    ]
};
export const trichip = {
    PARENT: "sunchip",
    NECRO: [3],
    SHAPE: 3
};
export const anglemancer = {
    PARENT: "genericTank",
    LABEL: "Anglemancer",
    DANGER: 7,
    NECRO: true,
    STAT_NAMES: statnames.drone,
    BODY: {
        SPEED: base.SPEED * 0.9,
        FOV: base.FOV * 1.1
    },
    SHAPE: 3,
    MAX_CHILDREN: 12,
    GUNS: weaponArray({
        POSITION: [5, 11, 1.3, 7, 0, 180, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.8 }]),
            TYPE: "trichip",
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "necro",
            WAIT_TO_CYCLE: true,
            DELAY_SPAWN: false
        }
    }, 3)
};
export const cycloneM1 = {
    PARENT: "genericTank",
    LABEL: "",
    DANGER: 6,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5,
                ANGLE: 40,
                DELAY: 1 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5,
                ANGLE: 80,
                DELAY: 2 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        }
    ], 3)
};
export const gunnerCruiser = {
    PARENT: "genericTank",
    LABEL: "Gunner Cruiser",
    DANGER: 7,
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 9,
                    WIDTH: 8.2,
                    ASPECT: 0.6,
                    X: 3,
                    Y: 1.5,
                    ANGLE: 22.5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.swarm]),
                    TYPE: "swarm",
                    STAT_CALCULATOR: "swarm"
                }
            },
            {
                POSITION: {
                    LENGTH: 19,
                    WIDTH: 2,
                    Y: -2.5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.tanks.basic, g.pelleter, g.power, g.twin, { speed: 0.7, maxSpeed: 0.7 }, g.flankGuard, { recoil: 1.8 }]),
                    TYPE: "bullet"
                }
            }
        ], { delayIncrement: 0.5 }),
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 11
            }
        }
    ]
};

// Testing tanks
export const diamondShape = {
    PARENT: "tanks.basic",
    LABEL: "Rotated Body",
    SHAPE: 4.5
};
export const miscTestHelper2 = {
    PARENT: "genericTank",
    LABEL: "Turret Reload 3",
    MIRROR_MASTER_ANGLE: true,
    COLOR: -1,
    GUNS: [
        {
            POSITION: [18, 8, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, g.noSpread]),
                TYPE: "bullet",
                COLOR: -1
            }
        }
    ]
};
export const miscTestHelper = {
    PARENT: "genericTank",
    LABEL: "Turret Reload 2",
    //MIRROR_MASTER_ANGLE: true,
    COLOR: {
        BASE: -1,
        BRIGHTNESS_SHIFT: 15
    },
    GUNS: [
        {
            POSITION: [18, 8, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, g.noSpread]),
                TYPE: "bullet",
                COLOR: -1
            }
        }
    ],
    TURRETS: [
        {
            POSITION: [20, 0, 20, 30, 0, 1],
            TYPE: "miscTestHelper2"
        }
    ]
};
export const miscTest = {
    PARENT: "genericTank",
    LABEL: "Turret Reload",
    COLOR: "teal",
    GUNS: [
        {
            POSITION: [18, 8, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, g.noSpread]),
                TYPE: "bullet"
            }
        }
    ],
    TURRETS: [
        {
            POSITION: [20, 0, 20, 30, 0, 1],
            TYPE: "miscTestHelper"
        }
    ]
};
export const mmaTest2 = {
    PARENT: "genericTank",
    MIRROR_MASTER_ANGLE: true,
    COLOR: "grey",
    GUNS: [{
        POSITION: [40, 4, 1, -20, 0, 0, 0]
    }]
};
export const mmaTest1 = {
    PARENT: "genericTank",
    COLOR: -1,
    TURRETS: [
        {
            POSITION: [10, 0, 0, 0, 360, 1],
            TYPE: "mmaTest2"
        }
    ]
};
export const mmaTest = {
    PARENT: "genericTank",
    LABEL: "Mirror Master Angle",
    TURRETS: [
        {
            POSITION: [10, 0, 0, 0, 360, 1],
            TYPE: "mmaTest2"
        },
        {
            POSITION: [20, 0, 20, 0, 360, 1],
            TYPE: "mmaTest1"
        }
    ]
};
export const vulnturrettest_turret = {
    PARENT: "genericTank",
    HITS_OWN_TYPE: "hard",
    LABEL: "Shield",
    COLOR: "teal"
};
export const vulnturrettest = {
    PARENT: "genericTank",
    LABEL: "Vulnerable Turrets",
    TOOLTIP: "[DEV NOTE] Vulnerable turrets are still being worked on and may not function as intended!",
    BODY: {
        FOV: 2
    },
    DANGER: 6,
    GUNS: [{
        POSITION: {},
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.tanks.basic]),
            TYPE: "bullet"
        }
    }],
    TURRETS: weaponArray({
        POSITION: { SIZE: 20, X: 40 },
        TYPE: "vulnturrettest_turret",
        VULNERABLE: true
    }, 10)
};
export const turretLayerTesting = {
    PARENT: "genericTank",
    LABEL: "Turret Layer Testing",
    TURRETS: [
        {
            POSITION: [20, 10, 10, 0, 0, 2],
            TYPE: ["tanks.basic", { COLOR: "lightGrey", MIRROR_MASTER_ANGLE: true }]
        },
        {
            POSITION: [20, 15, 5, 0, 0, 2],
            TYPE: ["tanks.basic", { COLOR: "grey", MIRROR_MASTER_ANGLE: true }]
        },
        {
            POSITION: [20, 10, -5, 0, 0, 1],
            TYPE: ["tanks.basic", { COLOR: "darkGrey", MIRROR_MASTER_ANGLE: true }]
        },
        {
            POSITION: [20, -10, -5, 0, 0, -2],
            TYPE: ["tanks.basic", { COLOR: "darkGrey", MIRROR_MASTER_ANGLE: true }]
        },
        {
            POSITION: [20, -10, 5, 0, 0, -1],
            TYPE: ["tanks.basic", { COLOR: "grey", MIRROR_MASTER_ANGLE: true }]
        }
    ]
};
export const alphaGunTest = {
    PARENT: "tanks.basic",
    LABEL: "Translucent Guns",
    GUNS: [{
        POSITION: {},
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.tanks.basic]),
            TYPE: "bullet",
            ALPHA: 0.5
        }
    }]
};
export const { output: radialAutoTest, radialAutoTurret: radialAutoTestTurret } = makeRadialAuto(tanks.gunner, {
    count: 5,
    isTurret: false,
    extraStats: { spray: 4, speed: 1.4, maxSpeed: 1.4, recoil: 0.2 },
    size: 8,
    x: 10,
    arc: 220,
    angle: 36,
    label: "Radial Auto Test",
    rotation: 0.04,
    danger: 10
});
export const imageShapeTest = {
    PARENT: "genericTank",
    LABEL: "Image Shape Test",
    SHAPE: "image=/favicon/256x256.png",
    GUNS: tanks.basic.GUNS
};
export const screenShakeTest = {
    PARENT: "genericTank",
    LABEL: "Screen Shake Test",
    COLOR: "rainbow",
    SHAKE: [
        {
            CAMERA_SHAKE: {
                DURATION: 2000,
                AMOUNT: 15
            },
            GUI_SHAKE: {
                DURATION: 1000,
                AMOUNT: 10
            },
            APPLY_ON_UPGRADE: true
        },
        {
            CAMERA_SHAKE: {
                DURATION: 800,
                AMOUNT: 10
            },
            GUI_SHAKE: {
                DURATION: 600,
                AMOUNT: 6
            },
            PUSH: true,
            APPLY_ON_SHOOT: true
        }
    ],
    GUNS: tanks.basic.GUNS
};
export const strokeWidthTest = {
    PARENT: "tanks.basic",
    LABEL: "Stroke Width Test",
    STROKE_WIDTH: 2,
    GUNS: [{
        POSITION: {},
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.tanks.basic]),
            TYPE: "bullet",
            STROKE_WIDTH: 0.5
        }
    }]
};
export const onTest = {
    PARENT: "genericTank",
    LABEL: "ON property test",
    TOOLTIP: "Refer to onTest in dev/tanks.js to know more.",
    ON: [{
        event: "fire",
        handler: ({ body, gun }) => {
            switch (gun.identifier) {
                case "mainGun":
                    body.sendMessage("I fired my main gun.");
                    break;
                case "secondaryGun":
                    body.sendMessage("I fired my secondary gun.");
                    break;
            }
        }
    }, {
        event: "altFire",
        handler: ({ body }) => {
            body.sendMessage("I fired my alt gun.");
        }
    }, {
        event: "dead",
        handler: ({ body, killers }) => {
            const killedOrDied = killers.length === 0 ? "died." : "got killed.";
            body.sendMessage(`I ${killedOrDied}`);
        }
    }, {
        event: "collide",
        handler: ({ body, instance, other }) => {
            instance.sendMessage(`I collided with ${other.label}.`);
            body.destroy();
            other.SIZE = other.SIZE * Math.SQRT2;
        }
    }, {
        event: "damage",
        handler: ({ body }) => {
            body.sendMessage("I got hurt.");
        }
    }],
    GUNS: [{
        POSITION: {},
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.tanks.basic]),
            TYPE: "bullet",
            IDENTIFIER: "mainGun"
        }
    }, {
        POSITION: { ANGLE: 90 },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.tanks.basic]),
            TYPE: "bullet",
            ALT_FIRE: true
        }
    }, {
        POSITION: { ANGLE: 180, DELAY: 0.5 },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.tanks.basic]),
            TYPE: "bullet",
            IDENTIFIER: "secondaryGun"
        }
    }]
};
export const turretStatScaleTest = {
    PARENT: "genericTank",
    LABEL: "Turret Stat Test",
    TURRETS: Array(5).fill().map((_, i) => ({
        POSITION: [15, 0, -40 + 20 * i, 0, 360, 1],
        TYPE: ["autoTankGun", { GUN_STAT_SCALE: { speed: 1 + i / 5, maxSpeed: 1 + i / 5, reload: 1 + i / 5, recoil: 0 } }]
    }))
};
export const auraBasicGen = makeAura();
export const auraBasic = {
    PARENT: "genericTank",
    LABEL: "Aura Basic",
    TURRETS: [
        {
            POSITION: [14, 0, 0, 0, 0, 1],
            TYPE: "auraBasicGen"
        }
    ],
    GUNS: tanks.basic.GUNS
};
export const auraHealerGen = makeAura(-1);
export const auraHealer = {
    PARENT: "genericTank",
    LABEL: "Aura Healer",
    TURRETS: [
        {
            POSITION: [14, 0, 0, 0, 0, 1],
            TYPE: "auraHealerGen"
        }
    ],
    GUNS: tanks.healer.GUNS
};
export const ghoster_ghosted = {
    PARENT: "genericTank",
    TOOLTIP: "You are now invisible, roam around and find your next target. You will be visible again in 5 seconds",
    LABEL: "Ghoster",
    BODY: {
        SPEED: 20,
        ACCELERATION: 10,
        FOV: base.FOV + 1
    },
    GUNS: [{
        POSITION: { WIDTH: 20, LENGTH: 20 }
    }],
    ALPHA: 0.6
};
export const ghoster = {
    PARENT: "genericTank",
    LABEL: "Ghoster",
    TOOLTIP: "Shooting will turn you invisible for 5 seconds",
    BODY: {
        SPEED: base.SPEED,
        ACCELERATION: base.ACCEL
    },
    ON: [
        {
            event: "fire",
            handler: ({ body }) => {
                body.define("ghoster_ghosted");
                setTimeout(() => {
                    body.SPEED = 1e-99;
                    body.ACCEL = 1e-99;
                }, 2000);
                setTimeout(() => {
                    body.SPEED = base.SPEED;
                    body.define("ghoster");
                }, 2500);
            }
        }
    ],
    GUNS: [{
        POSITION: { WIDTH: 20, LENGTH: 20 },
        PROPERTIES: {
            TYPE: "bullet",
            SHOOT_SETTINGS: combineStats([g.tanks.basic, g.pounder, g.destroyer, g.annihilator])
        }
    }],
    ALPHA: 1
};
export const switcheroo = {
    PARENT: "tanks.basic",
    LABEL: "Switcheroo",
    UPGRADES_TIER_0: [],
    RESET_UPGRADE_MENU: true,
    ON: [
        {
            event: "fire",
            handler: ({ body, globalMasterStore: store, gun }) => {
                if (gun.identifier !== "switcherooGun") {
                    return;
                }
                store.switcheroo_i ??= 0;
                store.switcheroo_i++;
                store.switcheroo_i %= 6;
                body.define(tanks.basic.UPGRADES_TIER_1[store.switcheroo_i]);
                setTimeout(() => body.define("switcheroo"), 6000);
            }
        }
    ],
    GUNS: [{
        POSITION: {},
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.tanks.basic]),
            TYPE: "bullet",
            IDENTIFIER: "switcherooGun"
        }
    }]
};
export const vanquisher = {
    PARENT: "genericTank",
    DANGER: 8,
    LABEL: "Vanquisher",
    STAT_NAMES: statnames.mixed,
    CONTROLLERS: ["stackGuns"],
    BODY: {
        SPEED: 0.8 * base.SPEED
    },
    //destroyer
    GUNS: [{
        POSITION: [21, 14, 1, 0, 0, 180, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.tanks.basic, g.pounder, g.destroyer]),
            TYPE: "bullet"
        }

        //builder
    }, {
        POSITION: [18, 12, 1, 0, 0, 0, 0]
    }, {
        POSITION: [2, 12, 1.1, 18, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.trap, g.setTrap]),
            TYPE: "setTrap",
            STAT_CALCULATOR: "block"
        }

        //launcher
    }, {
        POSITION: [10, 9, 1, 9, 0, 90, 0]
    }, {
        POSITION: [17, 13, 1, 0, 0, 90, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.pounder, g.artillery, g.artillery]), TYPE: "launcherMissile", STAT_CALCULATOR: "sustained" }

        //shotgun
    }, {
        POSITION: [4, 3, 1, 11, -3, 270, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun, g.shotgun]), TYPE: "bullet" }
    }, {
        POSITION: [4, 3, 1, 11, 3, 270, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun, g.shotgun]), TYPE: "bullet" }
    }, {
        POSITION: [4, 4, 1, 13, 0, 270, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun, g.shotgun]), TYPE: "casing" }
    }, {
        POSITION: [1, 4, 1, 12, -1, 270, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun, g.shotgun]), TYPE: "casing" }
    }, {
        POSITION: [1, 4, 1, 11, 1, 270, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun, g.shotgun]), TYPE: "casing" }
    }, {
        POSITION: [1, 3, 1, 13, -1, 270, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun, g.shotgun]), TYPE: "bullet" }
    }, {
        POSITION: [1, 3, 1, 13, 1, 270, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun, g.shotgun]), TYPE: "bullet" }
    }, {
        POSITION: [1, 2, 1, 13, 2, 270, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun, g.shotgun]), TYPE: "casing" }
    }, {
        POSITION: [1, 2, 1, 13, -2, 270, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun, g.shotgun]), TYPE: "casing" }
    }, {
        POSITION: [15, 14, 1, 6, 0, 270, 0],
        PROPERTIES: { SHOOT_SETTINGS: combineStats([g.tanks.basic, g.machineGun, g.shotgun, g.fake]), TYPE: "casing" }
    }, {
        POSITION: [8, 14, -1.3, 4, 0, 270, 0]
    }]
};
export const armyOfOneBullet = {
    PARENT: "bullet",
    LABEL: "Unstoppable",
    TURRETS: [
        {
            POSITION: [18.5, 0, 0, 0, 360, 0],
            TYPE: ["triangleHat_spin", { COLOR: "mirror" }]
        },
        {
            POSITION: [18.5, 0, 0, 180, 360, 0],
            TYPE: ["triangleHat_spin", { COLOR: "mirror" }]
        }
    ]
};
export const armyOfOne = {
    PARENT: "genericTank",
    LABEL: "Army Of One",
    DANGER: 9,
    SKILL_CAP: [31, 31, 31, 31, 31, 31, 31, 31, 31, 31],
    BODY: {
        SPEED: 0.5 * base.SPEED,
        FOV: 1.8 * base.FOV
    },
    GUNS: [
        {
            POSITION: [21, 19, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, g.pounder, g.destroyer, g.destroyer, g.destroyer, g.destroyer, g.sniper, g.sniper, g.sniper, g.sniper, g.sniper, g.sniper, g.sniper, { reload: 0.5 }, { reload: 0.5 }, { reload: 0.5 }, { reload: 0.5 }]),
                TYPE: "armyOfOneBullet"
            }
        }, {
            POSITION: [21, 11, 1, 0, 0, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, g.pounder, g.destroyer, g.destroyer, g.destroyer, g.destroyer, g.sniper, g.sniper, g.sniper, g.sniper, g.sniper, g.sniper, g.sniper, { reload: 0.5 }, { reload: 0.5 }, { reload: 0.5 }, { reload: 0.5 }, g.fake]),
                TYPE: "bullet"
            }
        }
    ]
};
export const tooltipTank = {
    PARENT: "genericTank",
    LABEL: "Tooltips",
    UPGRADE_TOOLTIP: "Allan please add details"
};
export const bulletSpawnTest = {
    PARENT: "genericTank",
    LABEL: "Bullet Spawn Position",
    GUNS: [
        {
            POSITION: [20, 10, 1, 0, -5, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, { speed: 0, maxSpeed: 0, shudder: 0, spray: 0, recoil: 0 }]),
                TYPE: ["bullet", { BORDERLESS: true }],
                BORDERLESS: true
            }
        }, {
            POSITION: [50, 10, 1, 0, 5, 0, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, { speed: 0, maxSpeed: 0, shudder: 0, spray: 0, recoil: 0 }]),
                TYPE: ["bullet", { BORDERLESS: true }],
                BORDERLESS: true
            }
        }
    ]
};
export const propTestProp = {
    PARENT: "genericTank",
    SHAPE: 6,
    COLOR: "teal",
    GUNS: [
        {
            POSITION: [20, 10, 1, 0, 0, 45, 0],
            PROPERTIES: { COLOR: "gold" }
        }, {
            POSITION: [20, 10, 1, 0, 0, -45, 0],
            PROPERTIES: { COLOR: "gold" }
        }
    ]
};
export const propTest = {
    PARENT: "genericTank",
    LABEL: "Deco Prop Test",
    GUNS: tanks.basic.GUNS,
    PROPS: [
        {
            POSITION: [10, 0, 0, 0, 1],
            TYPE: "propTestProp"
        }
    ]
};
export const weaponArrayTest = {
    PARENT: "genericTank",
    LABEL: "Weapon Array Test",
    GUNS: weaponArray([
        {
            POSITION: [20, 8, 1, 0, 0, 25, 0],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, { reload: 2 }]),
                TYPE: "bullet"
            }
        }, {
            POSITION: [17, 8, 1, 0, 0, 25, 0.1],
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, { reload: 2 }]),
                TYPE: "bullet"
            }
        }
    ], 5, { delayIncrement: 0.4, delayOverflow: true }),
    TURRETS: weaponArray(
        {
            POSITION: [7, 10, 0, -11, 180, 0],
            TYPE: "autoTankGun"
        },
        5)
};
export const gunBenchmark = {
    PARENT: "genericTank",
    LABEL: "Gun Benchmark",
    GUNS: weaponArray({
        POSITION: [60, 0.2, 0, 0, 0, 0, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.tanks.basic, { size: 0, reload: 0.15, range: 0.05 }]),
            TYPE: ["bullet", { DRAW_SELF: false }]
        }
    }, 720)
};
export const syncWithTankTest = {
    PARENT: "genericTank",
    LABEL: "Sync With Tank Test",
    SHAPE: 6,
    SYNC_WITH_TANK: true,
    FACING_TYPE: ["smoothToTarget", { smoothness: 30 }],
    GUNS: tanks.basic.GUNS
};
export const backwardsExports = {
    PARENT: "genericTank",
    LABEL: "Basic `Exports` exported tank",
    BODY: tanks.basic.BODY,
    GUNS: tanks.basic.GUNS
};
const testLayeredBossBuilder = new LayeredBoss("Test Layered Boss", "terrestrial", 7, 3, "terrestrialTrapTurret", 5, 7, true, { SPEED: 10 });
testLayeredBossBuilder.addLayer({
    gun: {
        POSITION: [3.6, 7, -1.4, 8, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.minion, { size: 0.5 }]),
            TYPE: ["minion", { INDEPENDENT: true }],
            AUTOFIRE: true,
            SYNCS_SKILLS: true
        }
    }
}, true, null, 16);
testLayeredBossBuilder.addLayer({
    turret: {
        POSITION: [10, 7.5, 0, null, 160, 0],
        TYPE: "crowbarTurret"
    }
}, true);
export const { output: testLayeredBoss, testLayeredBossLayer1, testLayeredBossLayer2 } = testLayeredBossBuilder.finish();
export const overrideTest = {
    PARENT: "genericTank",
    LABEL: "Stat Override Test",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 19.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic, g.pounder, g.destroyer, g.annihilator]),
                TYPE: "bullet",
                STAT_OVERRIDE: getStatFrom([g.tanks.basic], ["reload", "speed", "shudder", "spray", "maxSpeed"])
            }
        },
        {
            POSITION: {
                LENGTH: 23,
                WIDTH: 8,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic]),
                TYPE: "bullet",
                STAT_OVERRIDE: getStatFrom([g.tanks.basic], ["reload", "speed", "shudder", "spray", "maxSpeed"])
            }
        }
    ]
};
export const bulletStatsTestBullet = {
    PARENT: "bullet",
    GUNS: [{
        POSITION: { LENGTH: 15 },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.tanks.basic, { recoil: 0 }]),
            TYPE: "bullet",
            AUTOFIRE: true
        }
    }]
};
export const bulletStatsTest = {
    PARENT: "genericTank",
    LABEL: "Bullet Stats Test",
    GUNS: [
        {
            POSITION: { WIDTH: 12 },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.tanks.basic]),
                TYPE: "bulletStatsTestBullet",
                BULLET_STATS: skillSet({
                    rld: 0,
                    pen: 0.5,
                    str: 0.5,
                    dam: 0.5,
                    spd: 1,
                    shi: 0,
                    atk: 0,
                    hlt: 1,
                    rgn: 0,
                    mob: 0
                })
            }
        }
    ]
};
// DigDig (WIP)
export const genericDigDig = {
    PARENT: "genericSmasher",
    LABEL: "Digger",
    COLOR: "grey",
    SIZE: generics.genericTank.SIZE * 3,
    TURRETS: [
        {
            TYPE: "digDigHat",
            POSITION: { SIZE: 27 }
        }
    ]
};
export const digDigSmile = {
    PARENT: "genericDigDig",
    PROPS: []
};
export const digDigSmile_kirk = {
    PARENT: "genericDigDig",
    PROPS: []
};
export const digDigFrown = {
    PARENT: "genericDigDig",
    PROPS: []
};
export const digDigFrown_kirk = {
    PARENT: "genericDigDig",
    PROPS: []
};
