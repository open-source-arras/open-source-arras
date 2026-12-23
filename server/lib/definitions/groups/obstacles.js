import { weaponArray } from "#definitions/facilitators.js";

// Rocks
export const gravel = {
    PARENT: "genericObstacle",
    LABEL: "Gravel",
    SIZE: 16,
    SHAPE: 7
};
export const stone = {
    PARENT: "genericObstacle",
    LABEL: "Stone",
    SIZE: 32,
    SHAPE: 7,
    VARIES_IN_SIZE: true
};
export const rock = {
    PARENT: "genericObstacle",
    LABEL: "Rock",
    SIZE: 60,
    SHAPE: 9,
    VARIES_IN_SIZE: true
};
export const moon = {
    PARENT: "genericObstacle",
    LABEL: "Moon",
    SIZE: 60
};
export const pumpkinLine = {
    LABEL: "Line",
    SHAPE: -1,
    COLOR: "#ff9000",
    MIRROR_MASTER_ANGLE: true
};
export const pumpkinCircle = {
    LABEL: "Circle",
    SHAPE: 0,
    COLOR: "#654320"
};
export const pumpkinStar = {
    LABEL: "Star",
    SHAPE: -6,
    COLOR: "#267524",
    MIRROR_MASTER_ANGLE: true
};
export const pumpkin = {
    PARENT: "stone",
    LABEL: "Pumpkin",
    SHAPE: 9,
    COLOR: "#ff9000",
    GUNS: [],
    SIZE: 63,
    TURRETS: [
        ...weaponArray({
            POSITION: {
                SIZE: 6,
                X: -4.5,
                ARC: 360,
                LAYER: 1
            },
            TYPE: "pumpkinLine"
        }, 9),
        {
            POSITION: {
                SIZE: 6.5,
                ARC: 360,
                LAYER: 2
            },
            TYPE: "pumpkinCircle"
        },
        {
            POSITION: {
                SIZE: 4.5,
                ARC: 360,
                LAYER: 3
            },
            TYPE: "pumpkinStar"
        }
    ]
};

// Walls
export const wall = {
    PARENT: "genericObstacle",
    LABEL: "Wall",
    SIZE: 25,
    SHAPE: 4,
    ANGLE: 0,
    FACING_TYPE: ["noFacing", { angle: Math.PI / 2 }],
    WALL_TYPE: 1,
    VARIES_IN_SIZE: false
};
export const labyrinthWall = {
    PARENT: "wall",
    COLOR: "black",
    ALPHA: 0.5
};
export const deadlyWall = {
    PARENT: "wall",
    LABEL: "Deadly Wall",
    COLOR: "red"
};
export const healingWall = {
    PARENT: "wall",
    LABEL: "Healing Wall",
    COLOR: "green"
};
export const bouncyWall = {
    PARENT: "wall",
    LABEL: "Bouncy Wall",
    COLOR: "pureBlack"
};
export const breakerWall = {
    PARENT: "wall",
    LABEL: "Breaker Wall",
    COLOR: "pink"
};
export const chunksWall = {
    PARENT: "wall",
    LABEL: "Chunks Wall",
    COLOR: "aqua"
};
export const opticalWall = {
    PARENT: "wall",
    LABEL: "Optical Wall",
    COLOR: "gold",
    PROPS: [
        {
            TYPE: "eyeTurret",
            POSITION: {
                SIZE: 14,
                ARC: 360,
                LAYER: 1
            },
            ANGLE: Math.PI / 2
        }
    ]
};
export const oneWayWallUp = {
    PARENT: "wall",
    LABEL: "One-Way Wall (Up)",
    PROPS: [
        {
            TYPE: "triangleHat",
            POSITION: {
                SIZE: 7,
                X: -0.5,
                ANGLE: 270,
                LAYER: 1
            }
        }
    ]
};
export const oneWayWallDown = {
    PARENT: "wall",
    LABEL: "One-Way Wall (Down)",
    PROPS: [
        {
            TYPE: "triangleHat",
            POSITION: {
                SIZE: 7,
                X: -0.5,
                ANGLE: 90,
                LAYER: 1
            }
        }
    ]
};
export const oneWayWallLeft = {
    PARENT: "wall",
    LABEL: "One-Way Wall (Left)",
    PROPS: [
        {
            TYPE: "triangleHat",
            POSITION: {
                SIZE: 7,
                X: -0.5,
                ANGLE: 180,
                LAYER: 1
            }
        }
    ]
};
export const oneWayWallRight = {
    PARENT: "wall",
    LABEL: "One-Way Wall (Right)",
    PROPS: [
        {
            TYPE: "triangleHat",
            POSITION: {
                SIZE: 7,
                X: -0.5,
                LAYER: 1
            }
        }
    ]
};
export const stickyWall = {
    PARENT: "wall",
    LABEL: "Sticky Wall",
    COLOR: "veryLightGrey"
};
export const trickWall = {
    PARENT: "wall",
    LABEL: "Trick Wall",
    COLOR: "aqua"
};
export const paintWall = {
    PARENT: "wall",
    LABEL: "Paint Wall",
    COLOR: "veryLightGrey",
    PROPS: [
        {
            TYPE: "squareHat",
            POSITION: {
                SIZE: 10 * Math.SQRT2,
                ANGLE: 45,
                LAYER: 1
            }
        }
    ]
};
export const filterWall = {
    PARENT: "wall",
    LABEL: "Filter Wall",
    COLOR: "veryLightGrey",
    PROPS: [
        {
            TYPE: "squareHat",
            POSITION: {
                SIZE: 10 * Math.SQRT2,
                ANGLE: 45,
                LAYER: 1
            }
        }
    ]
};
export const teamWall = {
    PARENT: "wall",
    LABEL: "Team Wall",
    PROPS: [
        {
            TYPE: "squareHat",
            POSITION: {
                SIZE: 15,
                LAYER: 1
            },
            ANGLE: Math.PI / 2
        }
    ],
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
export const baseWall = {
    PARENT: "wall",
    LABEL: "Base Wall",
    COLOR: "red"
};
export const portalWall = {
    PARENT: "wall",
    LABEL: "Portal Wall",
    COLOR: "blue"
};
export const checkpointWall = {
    PARENT: "wall",
    LABEL: "Checkpoint Wall",
    COLOR: "green"
};
