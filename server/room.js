import { Config } from "#config";
import { irandom, pointInUnitCircle } from "#lib/random.js";
import { TileEntity } from "#misc/tileEntity.js";
import { error } from "#utils";

class RoomCenter {
    constructor(room) {
        this.room = room;
    }

    get x() {
        return this.room.xgrid * Config.map_tile_width / 2 - this.room.width / 2;
    }

    set x(v) {
        Config.map_tile_width = v * 2 / this.room.xgrid - this.room.width / 2;
    }

    get y() {
        return this.room.ygrid * Config.map_tile_height / 2 - this.room.height / 2;
    }

    set y(v) {
        Config.map_tile_height = v * 2 / this.room.ygrid - this.room.height / 2;
    }
}

class WallGrid {
    constructor() {
        this.xgrid = Config.sandbox ? 10 : 15;
        this.ygrid = Config.sandbox ? 10 : 15;
        this.width = Config.sandbox ? 600 : 900;
        this.height = Config.sandbox ? 600 : 900;
    }

    getGrid(location) {
        const x = Math.floor((location.x + this.width / 2) * this.xgrid / this.width);
        const y = Math.floor((location.y + this.height / 2) * this.ygrid / this.height);
        return {
            x: (x + .5) / this.xgrid * this.width - this.width / 2,
            y: (y + .5) / this.ygrid * this.height - this.height / 2,
            id: x * this.xgrid + y
        };
    }
}

export class Room {
    constructor(setup, roomSpeed) {
        this.lastCycle = undefined;
        this.cycleSpeed = 1000 / roomSpeed / 30;
        this.partyHash = Number(((Math.random() * 1000000 | 0) + 1000000).toString().replace("0.", ""));
        this.setup = setup;
        this.xgrid = setup[0].length;
        this.ygrid = setup.length;
        this.spawnableDefault = [];
        this.spawnable = {};
        this.frozenSize = false;
        this.center = new RoomCenter(this);
        this.wallGrid = new WallGrid();

        for (let y = 0; y < this.ygrid; y++) {
            if (setup[y].length !== this.xgrid) {
                error("room must be RECTANGLE. YOUR ROOM IS NOT THAT.");
                throw new RangeError(`Top row has length ${this.xgrid}, row i=${y} has length ${setup[y].length}`);
            }

            for (let x = 0; x < this.xgrid; x++) {
                setup[y][x] = new TileEntity(
                    this,
                    setup[y][x],
                    { x, y }
                );
            }
        };
    };

    get tileWidth() {
        return Config.map_tile_width;
    }

    set tileWidth(value) {
        Config.map_tile_width = value;
    }

    get tileHeight() {
        return Config.map_tile_height;
    }

    set tileHeight(value) {
        Config.map_tile_height = value;
    }

    get width() {
        return this.xgrid * Config.map_tile_width;
    }

    set width(value) {
        Config.map_tile_width = value / this.xgrid;
    }

    get height() {
        return this.ygrid * Config.map_tile_height;
    }

    set height(value) {
        Config.map_tile_height = value / this.ygrid;
    }

    isInRoom(location) {
        return location.x >= -this.width / 2 &&
            location.x <= this.width / 2 &&
            location.y >= -this.height / 2 &&
            location.y <= this.height / 2;
    };

    near(position, radius) {
        const point = pointInUnitCircle();
        return {
            x: Math.round(position.x + radius * point.x),
            y: Math.round(position.y + radius * point.y)
        };
    };

    random() {
        return {
            x: irandom(this.width) - this.width / 2,
            y: irandom(this.height) - this.height / 2
        };
    };

    getAt(location) {
        try {
            if (!this.isInRoom(location)) {
                return null;
            }
            const a = Math.floor((location.y + this.height / 2) / this.tileWidth);
            const b = Math.floor((location.x + this.width / 2) / this.tileHeight);
            return this.setup[a][b];
        } catch {
            return undefined;
        }
    };

    isAt(location) {
        if (!this.isInRoom(location)) {
            return false;
        }
        const x = Math.floor((location.x + this.width / 2) * this.xgrid / this.width);
        const y = Math.floor((location.y + this.height / 2) * this.ygrid / this.height);
        return {
            x: (x + .5) / this.xgrid * this.width - this.width / 2,
            y: (y + .5) / this.ygrid * this.height - this.height / 2,
            id: x * this.xgrid + y
        };
    }
}
