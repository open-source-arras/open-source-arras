import { makeCrasher, makeLaby, makePolychoron, makePolyhedron, makePresent, makeRare, makeRelic } from "#definitions/facilitators.js";
import { basePolygonDamage, basePolygonHealth } from "#definitions/constants.js";
import * as preset from "#definitions/presets.js";

// Set the below variable to true to enable the flat 3D shapes from Old Dreadnoughts.
const classic_3D_shapes = false;

// Base Polygons
export const egg = {
    PARENT: "food",
    LABEL: "Egg",
    VALUE: 5,
    SHAPE: 0,
    SIZE: 4.5,
    COLOR: "veryLightGrey",
    INTANGIBLE: true,
    VISIBLE_ON_BLACKOUT: true,
    BODY: {
        DAMAGE: 0,
        DENSITY: 2,
        HEALTH: 0.5 * basePolygonHealth,
        PENETRATION: 1,
        PUSHABILITY: 0,
        ACCELERATION: 0.015
    },
    DRAW_HEALTH: false
};
export const square = {
    PARENT: "food",
    LABEL: "Square",
    VALUE: 20,
    SHAPE: 4,
    SIZE: 14,
    COLOR: "gold",
    BODY: {
        DAMAGE: basePolygonDamage,
        DENSITY: 4,
        HEALTH: basePolygonHealth,
        PENETRATION: 2,
        ACCELERATION: 0.0075
    },
    DRAW_HEALTH: true,
    INTANGIBLE: false
};
export const triangle = {
    PARENT: "food",
    LABEL: "Triangle",
    VALUE: 100,
    SHAPE: 3,
    SIZE: 10,
    COLOR: "orange",
    BODY: {
        DAMAGE: basePolygonDamage,
        DENSITY: 6,
        HEALTH: 3 * basePolygonHealth,
        RESIST: 1.15,
        PENETRATION: 1.5,
        ACCELERATION: 0.005
    },
    DRAW_HEALTH: true
};
export const pentagon = {
    PARENT: "food",
    LABEL: "Pentagon",
    VALUE: 500,
    SHAPE: 5,
    SIZE: 21,
    COLOR: "purple",
    BODY: {
        DAMAGE: 1.5 * basePolygonDamage,
        DENSITY: 8,
        HEALTH: 10 * basePolygonHealth,
        RESIST: 1.25,
        PENETRATION: 1.1,
        ACCELERATION: 0.0035
    },
    DRAW_HEALTH: true
};
export const hexagon = {
    PARENT: "food",
    LABEL: "Hexagon",
    VALUE: 2500,
    SHAPE: 6,
    SIZE: 25,
    COLOR: "aqua",
    BODY: {
        DAMAGE: 3 * basePolygonDamage,
        DENSITY: 8,
        HEALTH: 20 * basePolygonHealth,
        RESIST: 1.3,
        SHIELD: 50 * basePolygonHealth,
        PENETRATION: 1.1,
        ACCELERATION: 0.003
    },
    DRAW_HEALTH: true
};

// Old Dreadnoughts Polygons
export const crasher = {
    TYPE: "crasher",
    LABEL: "Crasher",
    COLOR: "pink",
    SHAPE: 3,
    SIZE: 5,
    VARIES_IN_SIZE: true,
    CONTROLLERS: ["nearestDifferentMaster", "mapTargetToGoal"],
    AI: {
        NO_LEAD: true
    },
    BODY: {
        SPEED: 5,
        ACCELERATION: 1.4,
        HEALTH: 0.5,
        DAMAGE: 5,
        PENETRATION: 2,
        PUSHABILITY: 0.5,
        DENSITY: 10,
        RESIST: 2
    },
    MOTION_TYPE: "motor",
    FACING_TYPE: "smoothWithMotion",
    HITS_OWN_TYPE: "hard",
    HAS_NO_MASTER: true,
    DRAW_HEALTH: true
};
export const gem = {
    PARENT: "food",
    LABEL: "Gem",
    VALUE: 2e3,
    SHAPE: 6,
    SIZE: 4.5,
    COLOR: "aqua",
    BODY: {
        DAMAGE: basePolygonDamage / 4,
        DENSITY: 4,
        HEALTH: 10,
        PENETRATION: 2,
        RESIST: 2,
        PUSHABILITY: 0.25,
        ACCELERATION: 0.015
    },
    DRAW_HEALTH: true,
    INTANGIBLE: false,
    GIVE_KILL_MESSAGE: true
};
export const jewel = {
    PARENT: "food",
    LABEL: "Jewel",
    VALUE: 1e5,
    SHAPE: 6,
    SIZE: 8,
    COLOR: "yellow",
    BODY: {
        DAMAGE: basePolygonDamage / 4,
        DENSITY: 4,
        HEALTH: 50,
        PENETRATION: 2,
        RESIST: 2,
        PUSHABILITY: 0.25,
        ACCELERATION: 0.015
    },
    DRAW_HEALTH: true,
    INTANGIBLE: false,
    GIVE_KILL_MESSAGE: true
};
export const betaPentagon = {
    PARENT: "food",
    LABEL: "Beta Pentagon",
    VALUE: 2500,
    SHAPE: 5,
    SIZE: 30,
    COLOR: "purple",
    BODY: {
        DAMAGE: 2 * basePolygonDamage,
        DENSITY: 30,
        HEALTH: 75 * basePolygonHealth,
        RESIST: Math.pow(1.25, 2),
        PENETRATION: 1.1,
        SHIELD: 20 * basePolygonHealth,
        ACCELERATION: 0.003
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};
export const alphaPentagon = {
    PARENT: "food",
    LABEL: "Alpha Pentagon",
    VALUE: 15e3,
    SHAPE: 5,
    SIZE: 58,
    COLOR: "purple",
    BODY: {
        DAMAGE: 2 * basePolygonDamage,
        DENSITY: 80,
        HEALTH: 562.5 * basePolygonHealth,
        RESIST: Math.pow(1.25, 3),
        PENETRATION: 1.1,
        SHIELD: 40 * basePolygonHealth,
        ACCELERATION: 0.0025
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};
export const hexagon_old = {
    PARENT: "food",
    LABEL: "Hexagon",
    VALUE: 21e3,
    SHAPE: 6,
    SIZE: 70,
    COLOR: "magenta",
    BODY: {
        DAMAGE: 2 * basePolygonDamage,
        DENSITY: 80,
        HEALTH: 600 * basePolygonHealth,
        RESIST: Math.pow(1.25, 3),
        PENETRATION: 1.1,
        SHIELD: 40 * basePolygonHealth,
        ACCELERATION: 0.0025
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};
export const septagon = {
    PARENT: "food",
    LABEL: "Septagon",
    VALUE: 28e3,
    SHAPE: 7,
    SIZE: 80,
    COLOR: "green",
    BODY: {
        DAMAGE: 2 * basePolygonDamage,
        DENSITY: 80,
        HEALTH: 750 * basePolygonHealth,
        RESIST: Math.pow(1.25, 3),
        PENETRATION: 1.1,
        SHIELD: 50 * basePolygonHealth,
        ACCELERATION: 0.0025
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};
export const octagon = {
    PARENT: "food",
    LABEL: "Octagon",
    VALUE: 35e3,
    SHAPE: 8,
    SIZE: 90,
    COLOR: "lavender",
    BODY: {
        DAMAGE: 2 * basePolygonDamage,
        DENSITY: 80,
        HEALTH: 900 * basePolygonHealth,
        RESIST: Math.pow(1.25, 3),
        PENETRATION: 1.1,
        SHIELD: 60 * basePolygonHealth,
        ACCELERATION: 0.0025
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};
export const nonagon = {
    PARENT: "food",
    LABEL: "Nonagon",
    VALUE: 42e3,
    SHAPE: 9,
    SIZE: 100,
    COLOR: "white",
    BODY: {
        DAMAGE: 2 * basePolygonDamage,
        DENSITY: 80,
        HEALTH: 1050 * basePolygonHealth,
        RESIST: Math.pow(1.25, 3),
        PENETRATION: 1.1,
        SHIELD: 70 * basePolygonHealth,
        ACCELERATION: 0.0025
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};

// Rarities
/* Generated using:
const rarities = [
    "shiny",
    "legendary",
    "shadow",
    "rainbow",
    "trans"];
for (const type of [
    "egg",
    "square",
    "triangle",
    "pentagon",
    "betaPentagon",
    "alphaPentagon",
    "hexagon",
    "hexagon_old",
    "septagon",
    "octagon",
    "nonagon"
]) {
    const ct = type.charAt(0).toUpperCase() + type.slice(1);
    for (let i = 0; i < rarities.length; i++) {
        const pn = `${rarities[i]}${ct}`;
        console.log(`export const ${pn} = makeRare(${type}, [${i}]);`);
    }
} */
export const shinyEgg = makeRare(egg, [0]);
export const legendaryEgg = makeRare(egg, [1]);
export const shadowEgg = makeRare(egg, [2]);
export const rainbowEgg = makeRare(egg, [3]);
export const transEgg = makeRare(egg, [4]);
export const shinySquare = makeRare(square, [0]);
export const legendarySquare = makeRare(square, [1]);
export const shadowSquare = makeRare(square, [2]);
export const rainbowSquare = makeRare(square, [3]);
export const transSquare = makeRare(square, [4]);
export const shinyTriangle = makeRare(triangle, [0]);
export const legendaryTriangle = makeRare(triangle, [1]);
export const shadowTriangle = makeRare(triangle, [2]);
export const rainbowTriangle = makeRare(triangle, [3]);
export const transTriangle = makeRare(triangle, [4]);
export const shinyPentagon = makeRare(pentagon, [0]);
export const legendaryPentagon = makeRare(pentagon, [1]);
export const shadowPentagon = makeRare(pentagon, [2]);
export const rainbowPentagon = makeRare(pentagon, [3]);
export const transPentagon = makeRare(pentagon, [4]);
export const shinyBetaPentagon = makeRare(betaPentagon, [0]);
export const legendaryBetaPentagon = makeRare(betaPentagon, [1]);
export const shadowBetaPentagon = makeRare(betaPentagon, [2]);
export const rainbowBetaPentagon = makeRare(betaPentagon, [3]);
export const transBetaPentagon = makeRare(betaPentagon, [4]);
export const shinyAlphaPentagon = makeRare(alphaPentagon, [0]);
export const legendaryAlphaPentagon = makeRare(alphaPentagon, [1]);
export const shadowAlphaPentagon = makeRare(alphaPentagon, [2]);
export const rainbowAlphaPentagon = makeRare(alphaPentagon, [3]);
export const transAlphaPentagon = makeRare(alphaPentagon, [4]);
export const shinyHexagon = makeRare(hexagon, [0]);
export const legendaryHexagon = makeRare(hexagon, [1]);
export const shadowHexagon = makeRare(hexagon, [2]);
export const rainbowHexagon = makeRare(hexagon, [3]);
export const transHexagon = makeRare(hexagon, [4]);
export const shinyHexagon_old = makeRare(hexagon_old, [0]);
export const legendaryHexagon_old = makeRare(hexagon_old, [1]);
export const shadowHexagon_old = makeRare(hexagon_old, [2]);
export const rainbowHexagon_old = makeRare(hexagon_old, [3]);
export const transHexagon_old = makeRare(hexagon_old, [4]);
export const shinySeptagon = makeRare(septagon, [0]);
export const legendarySeptagon = makeRare(septagon, [1]);
export const shadowSeptagon = makeRare(septagon, [2]);
export const rainbowSeptagon = makeRare(septagon, [3]);
export const transSeptagon = makeRare(septagon, [4]);
export const shinyOctagon = makeRare(octagon, [0]);
export const legendaryOctagon = makeRare(octagon, [1]);
export const shadowOctagon = makeRare(octagon, [2]);
export const rainbowOctagon = makeRare(octagon, [3]);
export const transOctagon = makeRare(octagon, [4]);
export const shinyNonagon = makeRare(nonagon, [0]);
export const legendaryNonagon = makeRare(nonagon, [1]);
export const shadowNonagon = makeRare(nonagon, [2]);
export const rainbowNonagon = makeRare(nonagon, [3]);
export const transNonagon = makeRare(nonagon, [4]);

let cube_shape = preset.shape.flatCube;
let tetrahedron_shape = preset.shape.flatTetrahedron;
let octahedron_shape = preset.shape.flatOctahedron;
let dodecahedron_shape = preset.shape.flatDodecahedron;
let icosahedron_shape = preset.shape.flatIcosahedron;
let tesseract_shape = preset.shape.flatTesseract;
if (!classic_3D_shapes) {
    const phi = (1 + Math.sqrt(5)) / 2;
    cube_shape = makePolyhedron({
        VERTEXES: [
            [1, 1, 1],
            [-1, 1, 1],
            [-1, -1, 1],
            [1, -1, 1],
            [1, 1, -1],
            [-1, 1, -1],
            [-1, -1, -1],
            [1, -1, -1]
        ],
        FACES: [
            [0, 1, 2, 3],
            [4, 5, 6, 7],
            [1, 2, 6, 5],
            [0, 3, 7, 4],
            [0, 1, 5, 4],
            [2, 3, 7, 6]
        ],
        SCALE: 7.5,
        VERTEXES_SCALE: 0.1
    });
    tetrahedron_shape = makePolyhedron({
        FACES: [
            [[1, 1, 1], [-1, 1, -1], [1, -1, -1]],
            [[-1, 1, -1], [-1, -1, 1], [1, -1, -1]],
            [[1, 1, 1], [1, -1, -1], [-1, -1, 1]],
            [[1, 1, 1], [-1, -1, 1], [-1, 1, -1]]
        ],
        SCALE: 5,
        VERTEXES_SCALE: 0.1
    });
    octahedron_shape = makePolyhedron({
        FACES: (() => {
            const x = 3 / (2 * Math.sqrt(2));
            const y = 3 / 2;
            return [
                [[-x, 0, x], [-x, 0, -x], [0, y, 0]],
                [[-x, 0, -x], [x, 0, -x], [0, y, 0]],
                [[x, 0, -x], [x, 0, x], [0, y, 0]],
                [[x, 0, x], [-x, 0, x], [0, y, 0]],
                [[x, 0, -x], [-x, 0, -x], [0, -y, 0]],
                [[-x, 0, -x], [-x, 0, x], [0, -y, 0]],
                [[x, 0, x], [x, 0, -x], [0, -y, 0]],
                [[-x, 0, x], [x, 0, x], [0, -y, 0]]
            ];
        })(),
        SCALE: 7.5,
        VERTEXES_SCALE: 0.1
    });
    dodecahedron_shape = makePolyhedron({
        FACES: (() => {
            const x = 1.5;
            const y = 1.5 / phi;
            const z = 3 - phi * 1.5;

            return [
                [[z, 0, x], [-z, 0, x], [-y, y, y], [0, x, z], [y, y, y]],
                [[-z, 0, x], [z, 0, x], [y, -y, y], [0, -x, z], [-y, -y, y]],
                [[z, 0, -x], [-z, 0, -x], [-y, -y, -y], [0, -x, -z], [y, -y, -y]],
                [[-z, 0, -x], [z, 0, -x], [y, y, -y], [0, x, -z], [-y, y, -y]],
                [[0, x, -z], [0, x, z], [y, y, y], [x, z, 0], [y, y, -y]],
                [[0, x, z], [0, x, -z], [-y, y, -y], [-x, z, 0], [-y, y, y]],
                [[0, -x, -z], [0, -x, z], [-y, -y, y], [-x, -z, 0], [-y, -y, -y]],
                [[0, -x, z], [0, -x, -z], [y, -y, -y], [x, -z, 0], [y, -y, y]],
                [[x, z, 0], [x, -z, 0], [y, -y, y], [z, 0, x], [y, y, y]],
                [[x, -z, 0], [x, z, 0], [y, y, -y], [z, 0, -x], [y, -y, -y]],
                [[-x, z, 0], [-x, -z, 0], [-y, -y, -y], [-z, 0, -x], [-y, y, -y]],
                [[-x, -z, 0], [-x, z, 0], [-y, y, y], [-z, 0, x], [-y, -y, y]]
            ];
        })(),
        SCALE: 6.5,
        VERTEXES_SCALE: 0.1
    });
    icosahedron_shape = makePolyhedron({
        FACES: (() => {
            const x = 3 / 2;
            const y = 3 / (2 * phi);

            return [
                [[0, y, -x], [y, x, 0], [-y, x, 0]],
                [[0, y, x], [-y, x, 0], [y, x, 0]],
                [[0, y, x], [0, -y, x], [-x, 0, y]],
                [[0, y, x], [x, 0, y], [0, -y, x]],
                [[0, y, -x], [0, -y, -x], [x, 0, -y]],
                [[0, y, -x], [-x, 0, -y], [0, -y, -x]],
                [[0, -y, x], [y, -x, 0], [-y, -x, 0]],
                [[0, -y, -x], [-y, -x, 0], [y, -x, 0]],
                [[-y, x, 0], [-x, 0, y], [-x, 0, -y]],
                [[-y, -x, 0], [-x, 0, -y], [-x, 0, y]],
                [[y, x, 0], [x, 0, -y], [x, 0, y]],
                [[y, -x, 0], [x, 0, y], [x, 0, -y]],
                [[0, y, x], [-x, 0, y], [-y, x, 0]],
                [[0, y, x], [y, x, 0], [x, 0, y]],
                [[0, y, -x], [-y, x, 0], [-x, 0, -y]],
                [[0, y, -x], [x, 0, -y], [y, x, 0]],
                [[0, -y, -x], [-x, 0, -y], [-y, -x, 0]],
                [[0, -y, -x], [y, -x, 0], [x, 0, -y]],
                [[0, -y, x], [-y, -x, 0], [-x, 0, y]],
                [[0, -y, x], [x, 0, y], [y, -x, 0]]
            ];
        })(),
        SCALE: 20,
        VERTEXES_SCALE: 0.03
    });
    tesseract_shape = makePolychoron({
        VERTEXES: [
            [-1, 1, 1, 1], [1, 1, 1, 1],
            [1, -1, 1, 1], [-1, -1, 1, 1],
            [-1, 1, -1, 1], [1, 1, -1, 1],
            [1, -1, -1, 1], [-1, -1, -1, 1],
            [-1, 1, 1, -1], [1, 1, 1, -1],
            [1, -1, 1, -1], [-1, -1, 1, -1],
            [-1, 1, -1, -1], [1, 1, -1, -1],
            [1, -1, -1, -1], [-1, -1, -1, -1]
        ],
        FACES: [
            // broken
            [0, 1, 2, 3], [7, 6, 5, 4], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7],
            [8, 9, 10, 11], [15, 14, 13, 12], [8, 9, 13, 12], [9, 10, 14, 13], [10, 11, 15, 14], [11, 8, 12, 15],
            [0, 1, 9, 8],
            [4, 5, 13, 12],
            [1, 2, 10, 9],
            [3, 0, 8, 11],
            [2, 3, 11, 10],
            [7, 6, 14, 15], [5, 6, 14, 13], [4, 7, 15, 12]
        ],
        VERTEXES_SCALE: 0.1,
        SCALE: 6
    });
}
export const sphere = {
    PARENT: "food",
    LABEL: "Sphere",
    NAME: "The Sphere",
    FACING_TYPE: "noFacing",
    VALUE: 1e7,
    SHAPE: 0,
    SIZE: 9,
    COLOR: {
        BASE: "veryLightGrey",
        BRIGHTNESS_SHIFT: -15
    },
    BODY: {
        DAMAGE: 4,
        DENSITY: 16,
        HEALTH: 30,
        RESIST: 1.25,
        PENETRATION: 15,
        ACCELERATION: 0.002
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true,
    PROPS: [{
        TYPE: ["egg", { COLOR: { BRIGHTNESS_SHIFT: -14 }, BORDERLESS: true }],
        POSITION: {
            SIZE: 17,
            LAYER: 1
        }
    }, {
        TYPE: ["egg", { COLOR: { BRIGHTNESS_SHIFT: -9 }, BORDERLESS: true }],
        POSITION: {
            SIZE: 15,
            X: 1,
            Y: -1,
            LAYER: 1
        }
    }, {
        TYPE: ["egg", { COLOR: { BRIGHTNESS_SHIFT: -8 }, BORDERLESS: true }],
        POSITION: {
            SIZE: 13,
            X: 2,
            Y: -2,
            LAYER: 1
        }
    }, {
        TYPE: ["egg", { COLOR: { BRIGHTNESS_SHIFT: -3 }, BORDERLESS: true }],
        POSITION: {
            SIZE: 11,
            X: 3,
            Y: -3,
            LAYER: 1
        }
    }, {
        TYPE: ["egg", { COLOR: { BRIGHTNESS_SHIFT: 3 }, BORDERLESS: true }],
        POSITION: {
            SIZE: 8,
            X: 3.25,
            Y: -3.25,
            LAYER: 1
        }
    }, {
        TYPE: ["egg", { COLOR: { BRIGHTNESS_SHIFT: 9 }, BORDERLESS: true }],
        POSITION: {
            SIZE: 6,
            X: 3,
            Y: -3,
            LAYER: 1
        }
    }]
};
export const cube = {
    PARENT: "food",
    LABEL: "Cube",
    NAME: "The Cube",
    VALUE: 2e7,
    SIZE: 10,
    COLOR: "veryLightGrey",
    SHAPE: cube_shape,
    BODY: {
        DAMAGE: 4.8,
        DENSITY: 20,
        HEALTH: 40,
        RESIST: 1.25,
        PENETRATION: 17.5,
        ACCELERATION: 0.002
    },
    DRAW_HEALTH: true,
    INTANGIBLE: false,
    GIVE_KILL_MESSAGE: true
};
export const tetrahedron = {
    PARENT: "food",
    LABEL: "Tetrahedron",
    NAME: "The Tetrahedron",
    VALUE: 3e7,
    SIZE: 12,
    COLOR: "veryLightGrey",
    SHAPE: tetrahedron_shape,
    BODY: {
        DAMAGE: 6,
        DENSITY: 23,
        HEALTH: 50,
        RESIST: 1.25,
        PENETRATION: 22.5,
        ACCELERATION: 0.002
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};
export const octahedron = {
    PARENT: "food",
    LABEL: "Octahedron",
    NAME: "The Octahedron",
    VALUE: 4e7,
    SIZE: 13,
    COLOR: "veryLightGrey",
    SHAPE: octahedron_shape,
    BODY: {
        DAMAGE: 6.5,
        DENSITY: 26,
        HEALTH: 60,
        RESIST: 1.25,
        PENETRATION: 30,
        ACCELERATION: 0.002
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};
export const dodecahedron = {
    PARENT: "food",
    LABEL: "Dodecahedron",
    NAME: "The Dodecahedron",
    VALUE: 5e7,
    SIZE: 18,
    COLOR: "veryLightGrey",
    SHAPE: dodecahedron_shape,
    BODY: {
        DAMAGE: 7,
        DENSITY: 28,
        HEALTH: 70,
        RESIST: 1.25,
        PENETRATION: 32.5,
        ACCELERATION: 0.002
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};
export const icosahedron = {
    PARENT: "food",
    LABEL: "Icosahedron",
    NAME: "The Icosahedron",
    VALUE: 1e8,
    SIZE: 20,
    COLOR: "veryLightGrey",
    SHAPE: icosahedron_shape,
    BODY: {
        DAMAGE: 9,
        DENSITY: 30,
        HEALTH: 80,
        RESIST: 1.25,
        PENETRATION: 35,
        ACCELERATION: 0.002
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};
export const tesseract = {
    PARENT: "food",
    LABEL: "Tesseract",
    NAME: "The Tesseract",
    VALUE: 42e7,
    SIZE: 25,
    COLOR: "veryLightGrey",
    SHAPE: tesseract_shape,
    BODY: {
        DAMAGE: 10,
        DENSITY: 40,
        RESIST: 1.25,
        HEALTH: 200,
        PENETRATION: 50,
        ACCELERATION: 0.003
    },
    DRAW_HEALTH: true,
    GIVE_KILL_MESSAGE: true
};

export const presentRY = makePresent("red", "yellow");
export const presentRP = makePresent("red", "purple");
export const presentRW = makePresent("red", "white");
export const presentGY = makePresent("green", "yellow");
export const presentGP = makePresent("green", "purple");
export const presentGW = makePresent("green", "white");
export const presentBY = makePresent("blue", "yellow");
export const presentBP = makePresent("blue", "purple");
export const presentBW = makePresent("blue", "white");

// Relics
/* Generated using:
for (const [gemColor, name] of [
    [undefined, ""],
    ["#a913cf", "Power"],
    ["#226ef6", "Space"],
    ["#ff1000", "Reality"],
    ["#ff9000", "Soul"],
    ["#00e00b", "Time"],
    ["#ffd300", "Mind"]
]) {
    if (gemColor) {
        console.log(`export const ${name}Gem = { PARENT: "gem", LABEL: "${name} Gem", SHAPE: 6, COLOR: "${gemColor}" };`);
    }

    console.log(`export const ${name}EggRelic = makeRelic(egg, 0.5, "${name}Gem", 7);`);
    console.log(`export const ${name}SquareRelic = makeRelic(square, 1, "${name}Gem");`);
    console.log(`export const ${name}TriangleRelic = makeRelic(triangle, 1.45, "${name}Gem");`);
    console.log(`export const ${name}PentagonRelic = makeRelic(pentagon, -0.6, "${name}Gem");`);
    console.log(`export const ${name}BetaPentagonRelic = makeRelic(betaPentagon, -0.6, "${name}Gem");`);
    console.log(`export const ${name}AlphaPentagonRelic = makeRelic(alphaPentagon, -0.6, "${name}Gem");`);
    console.log(`export const ${name}HexagonRelic = makeRelic(hexagon, -0.4, "${name}Gem", undefined, 6.25);`);
    console.log(`export const ${name}Hexagon_oldRelic = makeRelic(hexagon_old, -0.4, "${name}Gem", undefined, 6.25);`);
    console.log(`export const ${name}SeptagonRelic = makeRelic(septagon, -0.325, "${name}Gem", undefined, 5.25);`);
    console.log(`export const ${name}OctagonRelic = makeRelic(octagon, -0.3, "${name}Gem", undefined, 4.75);`);
    console.log(`export const ${name}NonagonRelic = makeRelic(nonagon, -0.25, "${name}Gem", undefined, 4);`);
}
*/
export const PowerGem = { PARENT: gem, LABEL: "Power Gem", SHAPE: 6, COLOR: "#a913cf" };
export const SpaceGem = { PARENT: gem, LABEL: "Space Gem", SHAPE: 6, COLOR: "#226ef6" };
export const RealityGem = { PARENT: gem, LABEL: "Reality Gem", SHAPE: 6, COLOR: "#ff1000" };
export const SoulGem = { PARENT: gem, LABEL: "Soul Gem", SHAPE: 6, COLOR: "#ff9000" };
export const TimeGem = { PARENT: gem, LABEL: "Time Gem", SHAPE: 6, COLOR: "#00e00b" };
export const MindGem = { PARENT: gem, LABEL: "Mind Gem", SHAPE: 6, COLOR: "#ffd300" };
export const EggRelic = makeRelic(egg, 0.5, "Gem", 7);
export const SquareRelic = makeRelic(square, 1, "Gem");
export const TriangleRelic = makeRelic(triangle, 1.45, "Gem");
export const PentagonRelic = makeRelic(pentagon, -0.6, "Gem");
export const BetaPentagonRelic = makeRelic(betaPentagon, -0.6, "Gem");
export const AlphaPentagonRelic = makeRelic(alphaPentagon, -0.6, "Gem");
export const HexagonRelic = makeRelic(hexagon, -0.4, "Gem", undefined, 6.25);
export const Hexagon_oldRelic = makeRelic(hexagon_old, -0.4, "Gem", undefined, 6.25);
export const SeptagonRelic = makeRelic(septagon, -0.325, "Gem", undefined, 5.25);
export const OctagonRelic = makeRelic(octagon, -0.3, "Gem", undefined, 4.75);
export const NonagonRelic = makeRelic(nonagon, -0.25, "Gem", undefined, 4);
export const PowerEggRelic = makeRelic(egg, 0.5, "PowerGem", 7);
export const PowerSquareRelic = makeRelic(square, 1, "PowerGem");
export const PowerTriangleRelic = makeRelic(triangle, 1.45, "PowerGem");
export const PowerPentagonRelic = makeRelic(pentagon, -0.6, "PowerGem");
export const PowerBetaPentagonRelic = makeRelic(betaPentagon, -0.6, "PowerGem");
export const PowerAlphaPentagonRelic = makeRelic(alphaPentagon, -0.6, "PowerGem");
export const PowerHexagonRelic = makeRelic(hexagon, -0.4, "PowerGem", undefined, 6.25);
export const PowerHexagon_oldRelic = makeRelic(hexagon_old, -0.4, "PowerGem", undefined, 6.25);
export const PowerSeptagonRelic = makeRelic(septagon, -0.325, "PowerGem", undefined, 5.25);
export const PowerOctagonRelic = makeRelic(octagon, -0.3, "PowerGem", undefined, 4.75);
export const PowerNonagonRelic = makeRelic(nonagon, -0.25, "PowerGem", undefined, 4);
export const SpaceEggRelic = makeRelic(egg, 0.5, "SpaceGem", 7);
export const SpaceSquareRelic = makeRelic(square, 1, "SpaceGem");
export const SpaceTriangleRelic = makeRelic(triangle, 1.45, "SpaceGem");
export const SpacePentagonRelic = makeRelic(pentagon, -0.6, "SpaceGem");
export const SpaceBetaPentagonRelic = makeRelic(betaPentagon, -0.6, "SpaceGem");
export const SpaceAlphaPentagonRelic = makeRelic(alphaPentagon, -0.6, "SpaceGem");
export const SpaceHexagonRelic = makeRelic(hexagon, -0.4, "SpaceGem", undefined, 6.25);
export const SpaceHexagon_oldRelic = makeRelic(hexagon_old, -0.4, "SpaceGem", undefined, 6.25);
export const SpaceSeptagonRelic = makeRelic(septagon, -0.325, "SpaceGem", undefined, 5.25);
export const SpaceOctagonRelic = makeRelic(octagon, -0.3, "SpaceGem", undefined, 4.75);
export const SpaceNonagonRelic = makeRelic(nonagon, -0.25, "SpaceGem", undefined, 4);
export const RealityEggRelic = makeRelic(egg, 0.5, "RealityGem", 7);
export const RealitySquareRelic = makeRelic(square, 1, "RealityGem");
export const RealityTriangleRelic = makeRelic(triangle, 1.45, "RealityGem");
export const RealityPentagonRelic = makeRelic(pentagon, -0.6, "RealityGem");
export const RealityBetaPentagonRelic = makeRelic(betaPentagon, -0.6, "RealityGem");
export const RealityAlphaPentagonRelic = makeRelic(alphaPentagon, -0.6, "RealityGem");
export const RealityHexagonRelic = makeRelic(hexagon, -0.4, "RealityGem", undefined, 6.25);
export const RealityHexagon_oldRelic = makeRelic(hexagon_old, -0.4, "RealityGem", undefined, 6.25);
export const RealitySeptagonRelic = makeRelic(septagon, -0.325, "RealityGem", undefined, 5.25);
export const RealityOctagonRelic = makeRelic(octagon, -0.3, "RealityGem", undefined, 4.75);
export const RealityNonagonRelic = makeRelic(nonagon, -0.25, "RealityGem", undefined, 4);
export const SoulEggRelic = makeRelic(egg, 0.5, "SoulGem", 7);
export const SoulSquareRelic = makeRelic(square, 1, "SoulGem");
export const SoulTriangleRelic = makeRelic(triangle, 1.45, "SoulGem");
export const SoulPentagonRelic = makeRelic(pentagon, -0.6, "SoulGem");
export const SoulBetaPentagonRelic = makeRelic(betaPentagon, -0.6, "SoulGem");
export const SoulAlphaPentagonRelic = makeRelic(alphaPentagon, -0.6, "SoulGem");
export const SoulHexagonRelic = makeRelic(hexagon, -0.4, "SoulGem", undefined, 6.25);
export const SoulHexagon_oldRelic = makeRelic(hexagon_old, -0.4, "SoulGem", undefined, 6.25);
export const SoulSeptagonRelic = makeRelic(septagon, -0.325, "SoulGem", undefined, 5.25);
export const SoulOctagonRelic = makeRelic(octagon, -0.3, "SoulGem", undefined, 4.75);
export const SoulNonagonRelic = makeRelic(nonagon, -0.25, "SoulGem", undefined, 4);
export const TimeEggRelic = makeRelic(egg, 0.5, "TimeGem", 7);
export const TimeSquareRelic = makeRelic(square, 1, "TimeGem");
export const TimeTriangleRelic = makeRelic(triangle, 1.45, "TimeGem");
export const TimePentagonRelic = makeRelic(pentagon, -0.6, "TimeGem");
export const TimeBetaPentagonRelic = makeRelic(betaPentagon, -0.6, "TimeGem");
export const TimeAlphaPentagonRelic = makeRelic(alphaPentagon, -0.6, "TimeGem");
export const TimeHexagonRelic = makeRelic(hexagon, -0.4, "TimeGem", undefined, 6.25);
export const TimeHexagon_oldRelic = makeRelic(hexagon_old, -0.4, "TimeGem", undefined, 6.25);
export const TimeSeptagonRelic = makeRelic(septagon, -0.325, "TimeGem", undefined, 5.25);
export const TimeOctagonRelic = makeRelic(octagon, -0.3, "TimeGem", undefined, 4.75);
export const TimeNonagonRelic = makeRelic(nonagon, -0.25, "TimeGem", undefined, 4);
export const MindEggRelic = makeRelic(egg, 0.5, "MindGem", 7);
export const MindSquareRelic = makeRelic(square, 1, "MindGem");
export const MindTriangleRelic = makeRelic(triangle, 1.45, "MindGem");
export const MindPentagonRelic = makeRelic(pentagon, -0.6, "MindGem");
export const MindBetaPentagonRelic = makeRelic(betaPentagon, -0.6, "MindGem");
export const MindAlphaPentagonRelic = makeRelic(alphaPentagon, -0.6, "MindGem");
export const MindHexagonRelic = makeRelic(hexagon, -0.4, "MindGem", undefined, 6.25);
export const MindHexagon_oldRelic = makeRelic(hexagon_old, -0.4, "MindGem", undefined, 6.25);
export const MindSeptagonRelic = makeRelic(septagon, -0.325, "MindGem", undefined, 5.25);
export const MindOctagonRelic = makeRelic(octagon, -0.3, "MindGem", undefined, 4.75);
export const MindNonagonRelic = makeRelic(nonagon, -0.25, "MindGem", undefined, 4);

// Tiered Food
/* Generated using:
const polyNames = ["egg", "square", "triangle", "pentagon", "hexagon"];
const shinyNames = ["", "shiny", "legendary", "shadow", "rainbow", "trans"];
let result = "";
for (let tier = 0; tier < 4; tier++) {
    for (let poly = 0; poly < polyNames.length; poly++) {
        let polyName = polyNames[poly];
        polyName = polyName[0].toUpperCase() + polyName.slice(1);

        for (let shiny = 0; shiny < shinyNames.length; shiny++) {
            const shinyName = shinyNames[shiny];
            let food = shinyName + polyName;
            food = food[0].toLowerCase() + food.slice(1);
            const baseScale = polyName === "Triangle" && tier > 0 ? ", 2 / 3" : "";

            const normalFoodKey = `laby_${poly}_${tier}_${shiny}_0`;
            result += `export const ${normalFoodKey} = makeLaby(${food}, ${poly}, ${shiny}, ${tier}${baseScale});\n`;
            result += `export const laby_${poly}_${tier}_${shiny}_1 = makeCrasher(${normalFoodKey});\n`;
        }
    }
}
console.log(result);
*/
export const laby_0_0_0_0 = makeLaby(egg, 0, 0, 0);
export const laby_0_0_0_1 = makeCrasher(laby_0_0_0_0);
export const laby_0_0_1_0 = makeLaby(shinyEgg, 0, 1, 0);
export const laby_0_0_1_1 = makeCrasher(laby_0_0_1_0);
export const laby_0_0_2_0 = makeLaby(legendaryEgg, 0, 2, 0);
export const laby_0_0_2_1 = makeCrasher(laby_0_0_2_0);
export const laby_0_0_3_0 = makeLaby(shadowEgg, 0, 3, 0);
export const laby_0_0_3_1 = makeCrasher(laby_0_0_3_0);
export const laby_0_0_4_0 = makeLaby(rainbowEgg, 0, 4, 0);
export const laby_0_0_4_1 = makeCrasher(laby_0_0_4_0);
export const laby_0_0_5_0 = makeLaby(transEgg, 0, 5, 0);
export const laby_0_0_5_1 = makeCrasher(laby_0_0_5_0);
export const laby_1_0_0_0 = makeLaby(square, 1, 0, 0);
export const laby_1_0_0_1 = makeCrasher(laby_1_0_0_0);
export const laby_1_0_1_0 = makeLaby(shinySquare, 1, 1, 0);
export const laby_1_0_1_1 = makeCrasher(laby_1_0_1_0);
export const laby_1_0_2_0 = makeLaby(legendarySquare, 1, 2, 0);
export const laby_1_0_2_1 = makeCrasher(laby_1_0_2_0);
export const laby_1_0_3_0 = makeLaby(shadowSquare, 1, 3, 0);
export const laby_1_0_3_1 = makeCrasher(laby_1_0_3_0);
export const laby_1_0_4_0 = makeLaby(rainbowSquare, 1, 4, 0);
export const laby_1_0_4_1 = makeCrasher(laby_1_0_4_0);
export const laby_1_0_5_0 = makeLaby(transSquare, 1, 5, 0);
export const laby_1_0_5_1 = makeCrasher(laby_1_0_5_0);
export const laby_2_0_0_0 = makeLaby(triangle, 2, 0, 0);
export const laby_2_0_0_1 = makeCrasher(laby_2_0_0_0);
export const laby_2_0_1_0 = makeLaby(shinyTriangle, 2, 1, 0);
export const laby_2_0_1_1 = makeCrasher(laby_2_0_1_0);
export const laby_2_0_2_0 = makeLaby(legendaryTriangle, 2, 2, 0);
export const laby_2_0_2_1 = makeCrasher(laby_2_0_2_0);
export const laby_2_0_3_0 = makeLaby(shadowTriangle, 2, 3, 0);
export const laby_2_0_3_1 = makeCrasher(laby_2_0_3_0);
export const laby_2_0_4_0 = makeLaby(rainbowTriangle, 2, 4, 0);
export const laby_2_0_4_1 = makeCrasher(laby_2_0_4_0);
export const laby_2_0_5_0 = makeLaby(transTriangle, 2, 5, 0);
export const laby_2_0_5_1 = makeCrasher(laby_2_0_5_0);
export const laby_3_0_0_0 = makeLaby(pentagon, 3, 0, 0);
export const laby_3_0_0_1 = makeCrasher(laby_3_0_0_0);
export const laby_3_0_1_0 = makeLaby(shinyPentagon, 3, 1, 0);
export const laby_3_0_1_1 = makeCrasher(laby_3_0_1_0);
export const laby_3_0_2_0 = makeLaby(legendaryPentagon, 3, 2, 0);
export const laby_3_0_2_1 = makeCrasher(laby_3_0_2_0);
export const laby_3_0_3_0 = makeLaby(shadowPentagon, 3, 3, 0);
export const laby_3_0_3_1 = makeCrasher(laby_3_0_3_0);
export const laby_3_0_4_0 = makeLaby(rainbowPentagon, 3, 4, 0);
export const laby_3_0_4_1 = makeCrasher(laby_3_0_4_0);
export const laby_3_0_5_0 = makeLaby(transPentagon, 3, 5, 0);
export const laby_3_0_5_1 = makeCrasher(laby_3_0_5_0);
export const laby_4_0_0_0 = makeLaby(hexagon, 4, 0, 0);
export const laby_4_0_0_1 = makeCrasher(laby_4_0_0_0);
export const laby_4_0_1_0 = makeLaby(shinyHexagon, 4, 1, 0);
export const laby_4_0_1_1 = makeCrasher(laby_4_0_1_0);
export const laby_4_0_2_0 = makeLaby(legendaryHexagon, 4, 2, 0);
export const laby_4_0_2_1 = makeCrasher(laby_4_0_2_0);
export const laby_4_0_3_0 = makeLaby(shadowHexagon, 4, 3, 0);
export const laby_4_0_3_1 = makeCrasher(laby_4_0_3_0);
export const laby_4_0_4_0 = makeLaby(rainbowHexagon, 4, 4, 0);
export const laby_4_0_4_1 = makeCrasher(laby_4_0_4_0);
export const laby_4_0_5_0 = makeLaby(transHexagon, 4, 5, 0);
export const laby_4_0_5_1 = makeCrasher(laby_4_0_5_0);
export const laby_0_1_0_0 = makeLaby(egg, 0, 0, 1);
export const laby_0_1_0_1 = makeCrasher(laby_0_1_0_0);
export const laby_0_1_1_0 = makeLaby(shinyEgg, 0, 1, 1);
export const laby_0_1_1_1 = makeCrasher(laby_0_1_1_0);
export const laby_0_1_2_0 = makeLaby(legendaryEgg, 0, 2, 1);
export const laby_0_1_2_1 = makeCrasher(laby_0_1_2_0);
export const laby_0_1_3_0 = makeLaby(shadowEgg, 0, 3, 1);
export const laby_0_1_3_1 = makeCrasher(laby_0_1_3_0);
export const laby_0_1_4_0 = makeLaby(rainbowEgg, 0, 4, 1);
export const laby_0_1_4_1 = makeCrasher(laby_0_1_4_0);
export const laby_0_1_5_0 = makeLaby(transEgg, 0, 5, 1);
export const laby_0_1_5_1 = makeCrasher(laby_0_1_5_0);
export const laby_1_1_0_0 = makeLaby(square, 1, 0, 1);
export const laby_1_1_0_1 = makeCrasher(laby_1_1_0_0);
export const laby_1_1_1_0 = makeLaby(shinySquare, 1, 1, 1);
export const laby_1_1_1_1 = makeCrasher(laby_1_1_1_0);
export const laby_1_1_2_0 = makeLaby(legendarySquare, 1, 2, 1);
export const laby_1_1_2_1 = makeCrasher(laby_1_1_2_0);
export const laby_1_1_3_0 = makeLaby(shadowSquare, 1, 3, 1);
export const laby_1_1_3_1 = makeCrasher(laby_1_1_3_0);
export const laby_1_1_4_0 = makeLaby(rainbowSquare, 1, 4, 1);
export const laby_1_1_4_1 = makeCrasher(laby_1_1_4_0);
export const laby_1_1_5_0 = makeLaby(transSquare, 1, 5, 1);
export const laby_1_1_5_1 = makeCrasher(laby_1_1_5_0);
export const laby_2_1_0_0 = makeLaby(triangle, 2, 0, 1, 2 / 3);
export const laby_2_1_0_1 = makeCrasher(laby_2_1_0_0);
export const laby_2_1_1_0 = makeLaby(shinyTriangle, 2, 1, 1, 2 / 3);
export const laby_2_1_1_1 = makeCrasher(laby_2_1_1_0);
export const laby_2_1_2_0 = makeLaby(legendaryTriangle, 2, 2, 1, 2 / 3);
export const laby_2_1_2_1 = makeCrasher(laby_2_1_2_0);
export const laby_2_1_3_0 = makeLaby(shadowTriangle, 2, 3, 1, 2 / 3);
export const laby_2_1_3_1 = makeCrasher(laby_2_1_3_0);
export const laby_2_1_4_0 = makeLaby(rainbowTriangle, 2, 4, 1, 2 / 3);
export const laby_2_1_4_1 = makeCrasher(laby_2_1_4_0);
export const laby_2_1_5_0 = makeLaby(transTriangle, 2, 5, 1, 2 / 3);
export const laby_2_1_5_1 = makeCrasher(laby_2_1_5_0);
export const laby_3_1_0_0 = makeLaby(pentagon, 3, 0, 1);
export const laby_3_1_0_1 = makeCrasher(laby_3_1_0_0);
export const laby_3_1_1_0 = makeLaby(shinyPentagon, 3, 1, 1);
export const laby_3_1_1_1 = makeCrasher(laby_3_1_1_0);
export const laby_3_1_2_0 = makeLaby(legendaryPentagon, 3, 2, 1);
export const laby_3_1_2_1 = makeCrasher(laby_3_1_2_0);
export const laby_3_1_3_0 = makeLaby(shadowPentagon, 3, 3, 1);
export const laby_3_1_3_1 = makeCrasher(laby_3_1_3_0);
export const laby_3_1_4_0 = makeLaby(rainbowPentagon, 3, 4, 1);
export const laby_3_1_4_1 = makeCrasher(laby_3_1_4_0);
export const laby_3_1_5_0 = makeLaby(transPentagon, 3, 5, 1);
export const laby_3_1_5_1 = makeCrasher(laby_3_1_5_0);
export const laby_4_1_0_0 = makeLaby(hexagon, 4, 0, 1);
export const laby_4_1_0_1 = makeCrasher(laby_4_1_0_0);
export const laby_4_1_1_0 = makeLaby(shinyHexagon, 4, 1, 1);
export const laby_4_1_1_1 = makeCrasher(laby_4_1_1_0);
export const laby_4_1_2_0 = makeLaby(legendaryHexagon, 4, 2, 1);
export const laby_4_1_2_1 = makeCrasher(laby_4_1_2_0);
export const laby_4_1_3_0 = makeLaby(shadowHexagon, 4, 3, 1);
export const laby_4_1_3_1 = makeCrasher(laby_4_1_3_0);
export const laby_4_1_4_0 = makeLaby(rainbowHexagon, 4, 4, 1);
export const laby_4_1_4_1 = makeCrasher(laby_4_1_4_0);
export const laby_4_1_5_0 = makeLaby(transHexagon, 4, 5, 1);
export const laby_4_1_5_1 = makeCrasher(laby_4_1_5_0);
export const laby_0_2_0_0 = makeLaby(egg, 0, 0, 2);
export const laby_0_2_0_1 = makeCrasher(laby_0_2_0_0);
export const laby_0_2_1_0 = makeLaby(shinyEgg, 0, 1, 2);
export const laby_0_2_1_1 = makeCrasher(laby_0_2_1_0);
export const laby_0_2_2_0 = makeLaby(legendaryEgg, 0, 2, 2);
export const laby_0_2_2_1 = makeCrasher(laby_0_2_2_0);
export const laby_0_2_3_0 = makeLaby(shadowEgg, 0, 3, 2);
export const laby_0_2_3_1 = makeCrasher(laby_0_2_3_0);
export const laby_0_2_4_0 = makeLaby(rainbowEgg, 0, 4, 2);
export const laby_0_2_4_1 = makeCrasher(laby_0_2_4_0);
export const laby_0_2_5_0 = makeLaby(transEgg, 0, 5, 2);
export const laby_0_2_5_1 = makeCrasher(laby_0_2_5_0);
export const laby_1_2_0_0 = makeLaby(square, 1, 0, 2);
export const laby_1_2_0_1 = makeCrasher(laby_1_2_0_0);
export const laby_1_2_1_0 = makeLaby(shinySquare, 1, 1, 2);
export const laby_1_2_1_1 = makeCrasher(laby_1_2_1_0);
export const laby_1_2_2_0 = makeLaby(legendarySquare, 1, 2, 2);
export const laby_1_2_2_1 = makeCrasher(laby_1_2_2_0);
export const laby_1_2_3_0 = makeLaby(shadowSquare, 1, 3, 2);
export const laby_1_2_3_1 = makeCrasher(laby_1_2_3_0);
export const laby_1_2_4_0 = makeLaby(rainbowSquare, 1, 4, 2);
export const laby_1_2_4_1 = makeCrasher(laby_1_2_4_0);
export const laby_1_2_5_0 = makeLaby(transSquare, 1, 5, 2);
export const laby_1_2_5_1 = makeCrasher(laby_1_2_5_0);
export const laby_2_2_0_0 = makeLaby(triangle, 2, 0, 2, 2 / 3);
export const laby_2_2_0_1 = makeCrasher(laby_2_2_0_0);
export const laby_2_2_1_0 = makeLaby(shinyTriangle, 2, 1, 2, 2 / 3);
export const laby_2_2_1_1 = makeCrasher(laby_2_2_1_0);
export const laby_2_2_2_0 = makeLaby(legendaryTriangle, 2, 2, 2, 2 / 3);
export const laby_2_2_2_1 = makeCrasher(laby_2_2_2_0);
export const laby_2_2_3_0 = makeLaby(shadowTriangle, 2, 3, 2, 2 / 3);
export const laby_2_2_3_1 = makeCrasher(laby_2_2_3_0);
export const laby_2_2_4_0 = makeLaby(rainbowTriangle, 2, 4, 2, 2 / 3);
export const laby_2_2_4_1 = makeCrasher(laby_2_2_4_0);
export const laby_2_2_5_0 = makeLaby(transTriangle, 2, 5, 2, 2 / 3);
export const laby_2_2_5_1 = makeCrasher(laby_2_2_5_0);
export const laby_3_2_0_0 = makeLaby(pentagon, 3, 0, 2);
export const laby_3_2_0_1 = makeCrasher(laby_3_2_0_0);
export const laby_3_2_1_0 = makeLaby(shinyPentagon, 3, 1, 2);
export const laby_3_2_1_1 = makeCrasher(laby_3_2_1_0);
export const laby_3_2_2_0 = makeLaby(legendaryPentagon, 3, 2, 2);
export const laby_3_2_2_1 = makeCrasher(laby_3_2_2_0);
export const laby_3_2_3_0 = makeLaby(shadowPentagon, 3, 3, 2);
export const laby_3_2_3_1 = makeCrasher(laby_3_2_3_0);
export const laby_3_2_4_0 = makeLaby(rainbowPentagon, 3, 4, 2);
export const laby_3_2_4_1 = makeCrasher(laby_3_2_4_0);
export const laby_3_2_5_0 = makeLaby(transPentagon, 3, 5, 2);
export const laby_3_2_5_1 = makeCrasher(laby_3_2_5_0);
export const laby_4_2_0_0 = makeLaby(hexagon, 4, 0, 2);
export const laby_4_2_0_1 = makeCrasher(laby_4_2_0_0);
export const laby_4_2_1_0 = makeLaby(shinyHexagon, 4, 1, 2);
export const laby_4_2_1_1 = makeCrasher(laby_4_2_1_0);
export const laby_4_2_2_0 = makeLaby(legendaryHexagon, 4, 2, 2);
export const laby_4_2_2_1 = makeCrasher(laby_4_2_2_0);
export const laby_4_2_3_0 = makeLaby(shadowHexagon, 4, 3, 2);
export const laby_4_2_3_1 = makeCrasher(laby_4_2_3_0);
export const laby_4_2_4_0 = makeLaby(rainbowHexagon, 4, 4, 2);
export const laby_4_2_4_1 = makeCrasher(laby_4_2_4_0);
export const laby_4_2_5_0 = makeLaby(transHexagon, 4, 5, 2);
export const laby_4_2_5_1 = makeCrasher(laby_4_2_5_0);
export const laby_0_3_0_0 = makeLaby(egg, 0, 0, 3);
export const laby_0_3_0_1 = makeCrasher(laby_0_3_0_0);
export const laby_0_3_1_0 = makeLaby(shinyEgg, 0, 1, 3);
export const laby_0_3_1_1 = makeCrasher(laby_0_3_1_0);
export const laby_0_3_2_0 = makeLaby(legendaryEgg, 0, 2, 3);
export const laby_0_3_2_1 = makeCrasher(laby_0_3_2_0);
export const laby_0_3_3_0 = makeLaby(shadowEgg, 0, 3, 3);
export const laby_0_3_3_1 = makeCrasher(laby_0_3_3_0);
export const laby_0_3_4_0 = makeLaby(rainbowEgg, 0, 4, 3);
export const laby_0_3_4_1 = makeCrasher(laby_0_3_4_0);
export const laby_0_3_5_0 = makeLaby(transEgg, 0, 5, 3);
export const laby_0_3_5_1 = makeCrasher(laby_0_3_5_0);
export const laby_1_3_0_0 = makeLaby(square, 1, 0, 3);
export const laby_1_3_0_1 = makeCrasher(laby_1_3_0_0);
export const laby_1_3_1_0 = makeLaby(shinySquare, 1, 1, 3);
export const laby_1_3_1_1 = makeCrasher(laby_1_3_1_0);
export const laby_1_3_2_0 = makeLaby(legendarySquare, 1, 2, 3);
export const laby_1_3_2_1 = makeCrasher(laby_1_3_2_0);
export const laby_1_3_3_0 = makeLaby(shadowSquare, 1, 3, 3);
export const laby_1_3_3_1 = makeCrasher(laby_1_3_3_0);
export const laby_1_3_4_0 = makeLaby(rainbowSquare, 1, 4, 3);
export const laby_1_3_4_1 = makeCrasher(laby_1_3_4_0);
export const laby_1_3_5_0 = makeLaby(transSquare, 1, 5, 3);
export const laby_1_3_5_1 = makeCrasher(laby_1_3_5_0);
export const laby_2_3_0_0 = makeLaby(triangle, 2, 0, 3, 2 / 3);
export const laby_2_3_0_1 = makeCrasher(laby_2_3_0_0);
export const laby_2_3_1_0 = makeLaby(shinyTriangle, 2, 1, 3, 2 / 3);
export const laby_2_3_1_1 = makeCrasher(laby_2_3_1_0);
export const laby_2_3_2_0 = makeLaby(legendaryTriangle, 2, 2, 3, 2 / 3);
export const laby_2_3_2_1 = makeCrasher(laby_2_3_2_0);
export const laby_2_3_3_0 = makeLaby(shadowTriangle, 2, 3, 3, 2 / 3);
export const laby_2_3_3_1 = makeCrasher(laby_2_3_3_0);
export const laby_2_3_4_0 = makeLaby(rainbowTriangle, 2, 4, 3, 2 / 3);
export const laby_2_3_4_1 = makeCrasher(laby_2_3_4_0);
export const laby_2_3_5_0 = makeLaby(transTriangle, 2, 5, 3, 2 / 3);
export const laby_2_3_5_1 = makeCrasher(laby_2_3_5_0);
export const laby_3_3_0_0 = makeLaby(pentagon, 3, 0, 3);
export const laby_3_3_0_1 = makeCrasher(laby_3_3_0_0);
export const laby_3_3_1_0 = makeLaby(shinyPentagon, 3, 1, 3);
export const laby_3_3_1_1 = makeCrasher(laby_3_3_1_0);
export const laby_3_3_2_0 = makeLaby(legendaryPentagon, 3, 2, 3);
export const laby_3_3_2_1 = makeCrasher(laby_3_3_2_0);
export const laby_3_3_3_0 = makeLaby(shadowPentagon, 3, 3, 3);
export const laby_3_3_3_1 = makeCrasher(laby_3_3_3_0);
export const laby_3_3_4_0 = makeLaby(rainbowPentagon, 3, 4, 3);
export const laby_3_3_4_1 = makeCrasher(laby_3_3_4_0);
export const laby_3_3_5_0 = makeLaby(transPentagon, 3, 5, 3);
export const laby_3_3_5_1 = makeCrasher(laby_3_3_5_0);
export const laby_4_3_0_0 = makeLaby(hexagon, 4, 0, 3);
export const laby_4_3_0_1 = makeCrasher(laby_4_3_0_0);
export const laby_4_3_1_0 = makeLaby(shinyHexagon, 4, 1, 3);
export const laby_4_3_1_1 = makeCrasher(laby_4_3_1_0);
export const laby_4_3_2_0 = makeLaby(legendaryHexagon, 4, 2, 3);
export const laby_4_3_2_1 = makeCrasher(laby_4_3_2_0);
export const laby_4_3_3_0 = makeLaby(shadowHexagon, 4, 3, 3);
export const laby_4_3_3_1 = makeCrasher(laby_4_3_3_0);
export const laby_4_3_4_0 = makeLaby(rainbowHexagon, 4, 4, 3);
export const laby_4_3_4_1 = makeCrasher(laby_4_3_4_0);
export const laby_4_3_5_0 = makeLaby(transHexagon, 4, 5, 3);
export const laby_4_3_5_1 = makeCrasher(laby_4_3_5_0);
