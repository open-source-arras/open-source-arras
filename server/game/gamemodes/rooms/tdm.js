import { Config } from "#config";
import * as baseTiles from "#tiles/teams.js";
import defaultRoom from "#gamemodes/rooms/default.js";

const room = defaultRoom.map((arr) => arr.slice());

const roomHeight = room.length;
const roomWidth = room[0].length;

const spacing = 0;
const roomWidthHalf = Math.floor(roomWidth / 2);
const roomHeightHalf = Math.floor(roomHeight / 2);
const locations = [[
    [
        [0 + spacing, 0 + spacing],
        [1 + spacing, 0 + spacing],
        [0 + spacing, 1 + spacing]
    ], [
        [1 + spacing, 1 + spacing]
    ]
], [
    [
        [roomHeight - 1 - spacing, roomWidth - 1 - spacing],
        [roomHeight - 2 - spacing, roomWidth - 1 - spacing],
        [roomHeight - 1 - spacing, roomWidth - 2 - spacing]
    ], [
        [roomHeight - 2 - spacing, roomWidth - 2 - spacing]
    ]
], [
    [
        [0 + spacing, roomWidth - 1 - spacing],
        [1 + spacing, roomWidth - 1 - spacing],
        [0 + spacing, roomWidth - 2 - spacing]
    ], [
        [1 + spacing, roomWidth - 2 - spacing]
    ]
], [
    [
        [roomHeight - 1 - spacing, 0 + spacing],
        [roomHeight - 1 - spacing, 1 + spacing],
        [roomHeight - 2 - spacing, 0 + spacing]
    ], [
        [roomHeight - 2 - spacing, 1 + spacing]
    ]
], [
    [
        [0 + spacing, roomWidthHalf - 1],
        [1 + spacing, roomWidthHalf],
        [0 + spacing, roomWidthHalf + 1]
    ], [
        [0 + spacing, roomWidthHalf]
    ]
], [
    [
        [roomHeightHalf - 1, roomWidth - 1 - spacing],
        [roomHeightHalf, roomWidth - 2 - spacing],
        [roomHeightHalf + 1, roomWidth - 1 - spacing]
    ], [
        [roomHeightHalf, roomWidth - 1 - spacing]
    ]
], [
    [
        [roomHeight - 1 - spacing, roomWidthHalf - 1],
        [roomHeight - 2 - spacing, roomWidthHalf],
        [roomHeight - 1 - spacing, roomWidthHalf + 1]
    ], [
        [roomHeight - 1 - spacing, roomWidthHalf]
    ]
], [
    [
        [roomHeightHalf - 1, 0 + spacing],
        [roomHeightHalf, 1 + spacing],
        [roomHeightHalf + 1, 0 + spacing]
    ], [
        [roomHeightHalf, 0 + spacing]
    ]
]];

if (Config.teams === 2 && !spacing) {
    const baseprotGap = Math.ceil((roomHeight - 1) / 6);
    for (let y = 0; y < roomHeight; y++) {
        room[y][0] = baseTiles.base1;
        room[y][roomWidth - 1] = baseTiles.base2;
    }
    for (let i = -2; i <= 2; i++) {
        const y = Math.floor(roomHeight / 2 - baseprotGap * i);
        room[y][0] = baseTiles.baseprotected1;
        room[y][roomWidth - 1] = baseTiles.baseprotected2;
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
        const [spawns, protectors] = locations[i];
        for (const [y, x] of spawns) {
            room[y][x] = bases[i];
        }
        for (const [y, x] of protectors) {
            room[y][x] = basesProtected[i];
        }
    }
}

export default room;
