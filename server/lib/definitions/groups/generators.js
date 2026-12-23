import { combineStats, weaponArray, weaponMirror } from "#definitions/facilitators.js";
import { base } from "#definitions/constants.js";
import { Config } from "#globals";
import * as food from "#definitions/groups/food.js";
import * as generics from "#definitions/groups/generics.js";
import * as obstacles from "#definitions/groups/obstacles.js";
import * as sentries from "#definitions/groups/bosses/sentries.js";

export const genBody = {
    PARENT: "spectator",
    BODY: {
        SPEED: 25
    },
    SKILL_CAP: [15, 0, 0, 0, 0, 0, 0, 0, 0, 15],
    LAYER: 1e99,
    ON: [],
    RESET_EVENTS: true
};
export const genWall = {
    PARENT: "wall",
    SIZE: obstacles.wall.SIZE * 2
};
export const genCrasher = {
    TYPE: [],
    PARENT: "crasher",
    ACCEPTS_SCORE: false
};
export const genSentryTrap = {
    TYPE: [],
    PARENT: "sentryTrap",
    ACCEPTS_SCORE: false,
    CONTROLLERS: ["nearestDifferentMaster", "mapTargetToGoal", "hangOutNearMaster"]
};
export const genSentryGun = {
    TYPE: [],
    PARENT: "sentryGun",
    ACCEPTS_SCORE: false,
    CONTROLLERS: ["nearestDifferentMaster", "mapTargetToGoal", "hangOutNearMaster"]
};
export const genSentrySwarm = {
    TYPE: [],
    PARENT: "sentrySwarm",
    ACCEPTS_SCORE: false,
    CONTROLLERS: ["nearestDifferentMaster", "mapTargetToGoal", "hangOutNearMaster"]
};
export const genShinySentryTrap = {
    TYPE: [],
    PARENT: "shinySentryTrap",
    VALUE: sentries.sentry.VALUE,
    SIZE: sentries.sentry.SIZE,
    ACCEPTS_SCORE: false,
    CONTROLLERS: ["nearestDifferentMaster", "mapTargetToGoal", "hangOutNearMaster"]
};
export const genDisplayShinySentryTrap = {
    PARENT: "shinySentryTrap",
    SIZE: sentries.sentry.SIZE
};
export const genShinySentryGun = {
    TYPE: [],
    PARENT: "shinySentryGun",
    VALUE: sentries.sentry.VALUE,
    SIZE: sentries.sentry.SIZE,
    ACCEPTS_SCORE: false,
    CONTROLLERS: ["nearestDifferentMaster", "mapTargetToGoal", "hangOutNearMaster"]
};
export const genDisplayShinySentryGun = {
    PARENT: "shinySentryGun",
    SIZE: sentries.sentry.SIZE
};
export const genShinySentrySwarm = {
    TYPE: [],
    PARENT: "shinySentrySwarm",
    VALUE: sentries.sentry.VALUE,
    SIZE: sentries.sentry.SIZE,
    ACCEPTS_SCORE: false,
    CONTROLLERS: ["nearestDifferentMaster", "mapTargetToGoal", "hangOutNearMaster"]
};
export const genDisplayShinySentrySwarm = {
    PARENT: "shinySentrySwarm",
    SIZE: sentries.sentry.SIZE
};

export const gaybabyjailGeneratorarrow = {
    PARENT: "genericTank",
    SHAPE: "M -1 -0.3 L 1 -0.3 L 1 -0.9 L 2 0 L 1 0.9 L 1 0.3 L -1 0.3 Z",
    INDEPENDENT: true
};
export const gaybabyjailGeneratorring = {
    PARENT: "genericTank",
    SHAPE: "M0-1A1 1 0 000 1 1 1 0 000-1M0-.7A.7 .7 0 010 .7 .7 .7 0 010-.7",
    INDEPENDENT: true
};

//EGG GENERATOR
export const eggGenerator = makeGenerator(food.egg);

//SQUARE GENERATORS
export const squareGenerator = makeGenerator(food.square);
export const shinySquareGenerator = makeGenerator(food.shinySquare, "square", 1, 2);
export const legendarySquareGenerator = makeGenerator(food.legendarySquare, "square", 1, 4);
export const shadowSquareGenerator = makeGenerator(food.shadowSquare, "square", 1, 6);
export const rainbowSquareGenerator = makeGenerator(food.rainbowSquare, "square", 1, 8);
export const transSquareGenerator = makeGenerator(food.transSquare, "square", 1, 10);

//TRIANGLE GENERATORS
export const triangleGenerator = makeGenerator(food.triangle);
export const shinyTriangleGenerator = makeGenerator(food.shinyTriangle, "triangle", 1, 3);
export const legendaryTriangleGenerator = makeGenerator(food.legendaryTriangle, "triangle", 1, 6);
export const shadowTriangleGenerator = makeGenerator(food.shadowTriangle, "triangle", 1, 9);
export const rainbowTriangleGenerator = makeGenerator(food.rainbowTriangle, "triangle", 1, 12);
export const transTriangleGenerator = makeGenerator(food.transTriangle, "triangle", 1, 15);

//PENTAGON GENERATORS
export const pentagonGenerator = makeGenerator(food.pentagon);
export const shinyPentagonGenerator = makeGenerator(food.shinyPentagon, "pentagon", 1, 4);
export const legendaryPentagonGenerator = makeGenerator(food.legendaryPentagon, "pentagon", 1, 8);
export const shadowPentagonGenerator = makeGenerator(food.shadowPentagon, "pentagon", 1, 12);
export const rainbowPentagonGenerator = makeGenerator(food.rainbowPentagon, "pentagon", 1, 16);
export const transPentagonGenerator = makeGenerator(food.transPentagon, "pentagon", 1, 20);
//beta
export const betaPentagonGenerator = makeGenerator(food.betaPentagon, null, 1, 15);
export const shinyBetaPentagonGenerator = makeGenerator(food.shinyBetaPentagon, "betaPentagon", 1, 20);
export const legendaryBetaPentagonGenerator = makeGenerator(food.legendaryBetaPentagon, "betaPentagon", 1, 25);
export const shadowBetaPentagonGenerator = makeGenerator(food.shadowBetaPentagon, "betaPentagon", 1, 30);
export const rainbowBetaPentagonGenerator = makeGenerator(food.rainbowBetaPentagon, "betaPentagon", 1, 35);
export const transBetaPentagonGenerator = makeGenerator(food.transBetaPentagon, "betaPentagon", 1, 40);
//alpha
export const alphaPentagonGenerator = makeGenerator(food.alphaPentagon, null, 1, 25);
export const shinyAlphaPentagonGenerator = makeGenerator(food.shinyAlphaPentagon, "alphaPentagon", 1, 31);
export const legendaryAlphaPentagonGenerator = makeGenerator(food.legendaryAlphaPentagon, "alphaPentagon", 1, 37);
export const shadowAlphaPentagonGenerator = makeGenerator(food.shadowAlphaPentagon, "alphaPentagon", 1, 43);
export const rainbowAlphaPentagonGenerator = makeGenerator(food.rainbowAlphaPentagon, "alphaPentagon", 1, 49);
export const transAlphaPentagonGenerator = makeGenerator(food.transAlphaPentagon, "alphaPentagon", 1, 55);

//MISC GENERATORS
export const gemGenerator = makeGenerator(food.gem, null, 0, 0);
export const wallGenerator = makeGenerator(genWall, null, 0, 0, false, 1);
export const gravelGenerator = makeGenerator(obstacles.gravel, null, 0, 0, false);
export const stoneGenerator = makeGenerator(obstacles.stone, null, 0, 0, false);
export const rockGenerator = makeGenerator(obstacles.rock, null, 0, 0, false);
export const pumpkinGenerator = makeGenerator(obstacles.pumpkin, null, 0, 0, false);
export const gaybabyjailGenerator = {
    PARENT: "genBody",
    LABEL: "Gay Baby Jail Creator",
    SHAPE: "M 0.9 0.4 L 1.2 0.3 L 1.2 -0.3 L 0.9 -0.4 A 1 1 0 0 0 0 -1 L -0.3 -1.2 L -0.8 -0.9 L -0.8 -0.6 A 1 1 0 0 0 -0.8 0.6 L -0.8 0.9 L -0.3 1.2 L 0 1 A 1 1 0 0 0 0.9 0.4",
    COLOR: "lightGrey",
    SIZE: 24,
    UPGRADES_TIER_0: [],
    BODY: { FOV: base.FOV * 1.5 },
    TURRETS: [ // bug, should be props
        ...weaponArray({
            POSITION: { SIZE: 6, X: -6, LAYER: 1, ANGLE: 60 },
            TYPE: "gaybabyjailGeneratorarrow"
        }, 3),
        {
            POSITION: { SIZE: 15, LAYER: 1 },
            TYPE: "gaybabyjailGeneratorring"
        }
    ],
    GUNS: [
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 1,
                    WIDTH: 5.25,
                    X: -105.5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([{
                        shudder: 0.1,
                        speed: 0,
                        recoil: 0.1,
                        reload: 6,
                        size: genWall.SIZE / 5.5
                    }]),
                    TYPE: ["genWall", { INDEPENDENT: true }],
                    NO_LIMITATIONS: true
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 5.25,
                    ASPECT: 2,
                    X: -110
                }
            }
        ], 4),
        ...weaponArray(weaponMirror([
            {
                POSITION: {
                    LENGTH: 1,
                    WIDTH: 5.25,
                    X: -105.5,
                    Y: 40
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([{
                        shudder: 0.1,
                        speed: 0,
                        recoil: 0.1,
                        reload: 6,
                        size: genWall.SIZE / 5.5
                    }]),
                    TYPE: ["genWall", { INDEPENDENT: true }],
                    NO_LIMITATIONS: true
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 5.25,
                    ASPECT: 2,
                    X: -110,
                    Y: 40
                }
            }
        ]), 4),
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 1,
                    WIDTH: 5.25,
                    X: -105.5,
                    ANGLE: 45
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([{
                        shudder: 0.1,
                        speed: 0,
                        recoil: 0.1,
                        reload: 6,
                        size: genWall.SIZE / 5.5
                    }]),
                    TYPE: ["genWall", { INDEPENDENT: true }],
                    NO_LIMITATIONS: true
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 5.25,
                    ASPECT: 2,
                    X: -110,
                    ANGLE: 45
                }
            }
        ], 4),
        ...weaponArray({
            POSITION: { WIDTH: 95, LENGTH: 4, X: 110 }
        }, 8)
    ]
};

//HOSTILE POLYGONS GENERATORS
export const crasherGenerator = makeGenerator(food.crasher, null, 0, 0, false);
export const sentrySwarmGenerator = makeGenerator(genSentrySwarm, null, 1, 0, 0, false);
export const sentryGunGenerator = makeGenerator(genSentryGun, null, 1, 0, 0, false);
export const sentryTrapGenerator = makeGenerator(genSentryTrap, null, 1, 0, 0, false);
export const shinySentrySwarmGenerator = makeGenerator(genShinySentrySwarm, genDisplayShinySentrySwarm, 1, 0, 0, false);
export const shinySentryGunGenerator = makeGenerator(genShinySentryGun, genDisplayShinySentryGun, 1, 0, 0, false);
export const shinySentryTrapGenerator = makeGenerator(genShinySentryTrap, genDisplayShinySentryTrap, 1, 0, 0, false);

export const nullGenerator = {
    PARENT: "genBody",
    LABEL: "Null Generator"
};

function findProperties(definition, returnTo, ...properties) {
    if (!properties.length) {
        properties = ["SHAPE", "LABEL", "COLOR", "SIZE", "VALUE"];
    }

    for (const k of properties) {
        if ("object" === typeof definition && k in definition) {
            returnTo[k] = definition[k];
            // TODO: find a solution for this
            // } else if ("PARENT" in definition) {
            //     findProperties(definition.PARENT, returnTo, k);
        } else {
            returnTo[k] = generics.genericTank[k];
        }
    }
};

function makeGenerator(entity, displayEntity, launchSpeed = 1, extraSize = 0, variesInSize = true, spawnOffset = 0.75) {
    const found = { entity: {}, displayEntity: {} };
    if (!displayEntity) {
        displayEntity = entity;
    }
    findProperties(entity, found.entity);
    findProperties(displayEntity, found.displayEntity);

    return {
        PARENT: "genBody",
        LABEL: `${found.entity.LABEL} Generator`,
        SHAPE: found.entity.SHAPE,
        COLOR: { // prevent shifts from affecting us
            BASE: found.entity.COLOR?.BASE ?? found.entity.COLOR,
            BRIGHTNESS_SHIFT: found.entity.COLOR?.BRIGHTNESS_SHIFT ?? 0,
            HUE_SHIFT: found.entity.COLOR?.HUE_SHIFT ?? 0
        },
        UPGRADES_TIER_0: [],
        TURRETS: [{
            TYPE: [displayEntity, { FACING_TYPE: "toTarget", INDEPENDENT: true }],
            POSITION: {
                SIZE: Math.sqrt(found.displayEntity.SIZE) * 2,
                LAYER: 1,
                ARC: 0
            }
        }],

        GUNS: [
            {
                POSITION: {
                    LENGTH: 2,
                    WIDTH: 10.5,
                    X: 15
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([{
                        shudder: 0.1,
                        speed: launchSpeed,
                        recoil: 0.1,
                        reload: 6,
                        size: (found.entity.SIZE + extraSize) / 13
                    }]),
                    TYPE: [entity, { INDEPENDENT: true, VARIES_IN_SIZE: variesInSize }],
                    NO_LIMITATIONS: true,
                    SPAWN_OFFSET: spawnOffset
                }
            },
            {
                POSITION: {
                    LENGTH: 11,
                    WIDTH: 10.5,
                    ASPECT: 1.4,
                    X: 4
                }
            }
        ]
    };
};
// GENERATOR UPGRADES
function generatorMatrix(matrix/*, previous, next*/) {
    const height = matrix.length;
    const width = matrix[0].length;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const [[key, definition]] = Object.entries(matrix[y][x]);
            matrix[y][x] = { key, definition };
        }
    }

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const topY = (y + height - 1) % height;
            const bottomY = (y + height + 1) % height;
            const leftX = (x + width - 1) % width;
            const rightX = (x + width + 1) % width;

            const center = matrix[y][x].definition;
            const top = matrix[topY][x].key;
            const bottom = matrix[bottomY][x].key;
            const left = matrix[y][leftX].key;
            const right = matrix[y][rightX].key;

            center.UPGRADES_TIER_0 = [
                Config.spawn_class,
                left, right,
                "menu_shinyMember",
                top, bottom
            ];
        }
    }
}

// SHAPE UPGRADES
export const nullGenerator0 = { PARENT: "nullGenerator" };
export const nullGenerator1 = { PARENT: "nullGenerator" };
export const nullGenerator2 = { PARENT: "nullGenerator" };
export const nullGenerator3 = { PARENT: "nullGenerator" };
export const nullGenerator4 = { PARENT: "nullGenerator" };
export const nullGenerator5 = { PARENT: "nullGenerator" };
export const nullGenerator6 = { PARENT: "nullGenerator" };
export const nullGenerator7 = { PARENT: "nullGenerator" };
export const nullGenerator8 = { PARENT: "nullGenerator" };
export const nullGenerator9 = { PARENT: "nullGenerator" };
export const nullGenerator10 = { PARENT: "nullGenerator" };
export const nullGenerator11 = { PARENT: "nullGenerator" };
export const nullGenerator12 = { PARENT: "nullGenerator" };
export const nullGenerator13 = { PARENT: "nullGenerator" };
export const nullGenerator14 = { PARENT: "nullGenerator" };
export const nullGenerator15 = { PARENT: "nullGenerator" };
export const nullGenerator16 = { PARENT: "nullGenerator" };
export const nullGenerator17 = { PARENT: "nullGenerator" };
export const nullGenerator18 = { PARENT: "nullGenerator" };
export const nullGenerator19 = { PARENT: "nullGenerator" };
export const nullGenerator20 = { PARENT: "nullGenerator" };
export const nullGenerator21 = { PARENT: "nullGenerator" };
export const nullGenerator22 = { PARENT: "nullGenerator" };
export const nullGenerator23 = { PARENT: "nullGenerator" };
export const nullGenerator24 = { PARENT: "nullGenerator" };

generatorMatrix([[
    { wallGenerator },
    { eggGenerator },
    { gemGenerator },
    { nullGenerator0 },
    { nullGenerator1 },
    { nullGenerator2 },
    { nullGenerator3 }
], [
    { gravelGenerator },
    { squareGenerator },
    { shinySquareGenerator },
    { legendarySquareGenerator },
    { shadowSquareGenerator },
    { rainbowSquareGenerator },
    { transSquareGenerator }
], [
    { stoneGenerator },
    { triangleGenerator },
    { shinyTriangleGenerator },
    { legendaryTriangleGenerator },
    { shadowTriangleGenerator },
    { rainbowTriangleGenerator },
    { transTriangleGenerator }
], [
    { rockGenerator },
    { pentagonGenerator },
    { shinyPentagonGenerator },
    { legendaryPentagonGenerator },
    { shadowPentagonGenerator },
    { rainbowPentagonGenerator },
    { transPentagonGenerator }
], [
    { pumpkinGenerator },
    { betaPentagonGenerator },
    { shinyBetaPentagonGenerator },
    { legendaryBetaPentagonGenerator },
    { shadowBetaPentagonGenerator },
    { rainbowBetaPentagonGenerator },
    { transBetaPentagonGenerator }
], [
    { gaybabyjailGenerator },
    { alphaPentagonGenerator },
    { shinyAlphaPentagonGenerator },
    { legendaryAlphaPentagonGenerator },
    { shadowAlphaPentagonGenerator },
    { rainbowAlphaPentagonGenerator },
    { transAlphaPentagonGenerator }
], [
    { nullGenerator4 },
    { crasherGenerator },
    { nullGenerator5 },
    { nullGenerator6 },
    { nullGenerator7 },
    { nullGenerator8 },
    { nullGenerator9 }
], [
    { nullGenerator10 },
    { sentrySwarmGenerator },
    { shinySentrySwarmGenerator },
    { nullGenerator11 },
    { nullGenerator12 },
    { nullGenerator13 },
    { nullGenerator14 }
], [
    { nullGenerator15 },
    { sentryGunGenerator },
    { shinySentryGunGenerator },
    { nullGenerator16 },
    { nullGenerator17 },
    { nullGenerator18 },
    { nullGenerator19 }
], [
    { nullGenerator20 },
    { sentryTrapGenerator },
    { shinySentryTrapGenerator },
    { nullGenerator21 },
    { nullGenerator22 },
    { nullGenerator23 },
    { nullGenerator24 }
]]);
