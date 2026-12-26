import { Config } from "#config";
import * as baseTiles from "#tiles/teams.js";

const room = Array(Config.roomHeight).fill(() => {
    return Array(Config.roomWidth).fill();
}).map((x) => x());
const spacing = 0;
const roomWidthHalf = Math.floor(Config.roomWidth / 2);
const roomHeightHalf = Math.floor(Config.roomHeight / 2);
const locations = [[
    [
        [0 + spacing,  0 + spacing],
        [1 + spacing,  0 + spacing],
        [0 + spacing,  1 + spacing]
    ], [
        [1 + spacing,  1 + spacing]
    ]
], [
    [
        [Config.roomHeight - 1 - spacing, Config.roomWidth - 1 - spacing],
        [Config.roomHeight - 2 - spacing, Config.roomWidth - 1 - spacing],
        [Config.roomHeight - 1 - spacing, Config.roomWidth - 2 - spacing]
    ], [
        [Config.roomHeight - 2 - spacing, Config.roomWidth - 2 - spacing]
    ]
], [
    [
        [0 + spacing, Config.roomWidth - 1 - spacing],
        [1 + spacing, Config.roomWidth - 1 - spacing],
        [0 + spacing, Config.roomWidth - 2 - spacing]
    ], [
        [1 + spacing, Config.roomWidth - 2 - spacing]
    ]
], [
    [
        [Config.roomHeight - 1 - spacing,  0 + spacing],
        [Config.roomHeight - 1 - spacing,  1 + spacing],
        [Config.roomHeight - 2 - spacing,  0 + spacing]
    ], [
        [Config.roomHeight - 2 - spacing,  1 + spacing]
    ]
], [
    [
        [0 + spacing,  roomWidthHalf - 1],
        [1 + spacing,  roomWidthHalf],
        [0 + spacing,  roomWidthHalf + 1]
    ], [
        [0 + spacing,  roomWidthHalf]
    ]
], [
    [
        [roomHeightHalf - 1,  Config.roomWidth - 1 - spacing],
        [roomHeightHalf,      Config.roomWidth - 2 - spacing],
        [roomHeightHalf + 1,  Config.roomWidth - 1 - spacing]
    ], [
        [roomHeightHalf,      Config.roomWidth - 1 - spacing]
    ]
], [
    [
        [Config.roomHeight - 1 - spacing,  roomWidthHalf - 1],
        [Config.roomHeight - 2 - spacing,  roomWidthHalf],
        [Config.roomHeight - 1 - spacing,  roomWidthHalf + 1]
    ], [
        [Config.roomHeight - 1 - spacing,  roomWidthHalf]
    ]
], [
    [
        [roomHeightHalf - 1,  0 + spacing],
        [roomHeightHalf,  	  1 + spacing],
        [roomHeightHalf + 1,  0 + spacing]
    ], [
        [roomHeightHalf,      0 + spacing]
    ]
]];

if (Config.teams === 2 && !spacing) {
    const baseprotGap = Math.ceil((Config.roomHeight - 1) / 6);
    for (let y = 0; y < Config.roomHeight; y++) {
        room[y][0] = baseTiles.base1;
        room[y][Config.roomWidth - 1] = baseTiles.base2;
    }
    for (let i = -2; i <= 2; i++) {
        const y = Math.floor(Config.roomHeight / 2 - baseprotGap * i);
        room[y][0] = baseTiles.baseprotected1;
        room[y][Config.roomWidth - 1] = baseTiles.baseprotected2;
    }
} else {
    const bases = [
        baseTiles.base1,
        baseTiles.base2,
        baseTiles.base3,
        baseTiles.base4,
        baseTiles.base5,
        baseTiles.base6,
        baseTiles.base7,
        baseTiles.base8
    ];
    const basesProtected = [
        baseTiles.baseprotected1,
        baseTiles.baseprotected2,
        baseTiles.baseprotected3,
        baseTiles.baseprotected4,
        baseTiles.baseprotected5,
        baseTiles.baseprotected6,
        baseTiles.baseprotected7,
        baseTiles.baseprotected8
    ];

    for (let i = 0; i < Config.teams; i++) {
        const [spawns, protectors] = locations[i - 1];
        for (const [y, x] of spawns) {
            room[y][x] = bases[i];
        }
        for (const [y, x] of protectors) {
            room[y][x] = basesProtected[i];
        }
    }
}

export default room;
