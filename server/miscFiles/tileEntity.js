import { gameManager } from "#server/game.js";
import { Tile } from "#globals";

export class TileEntity {
    constructor(tile, loc) {
        if (!(tile instanceof Tile)) {
            console.error(`Tile class definition ${loc.x},${loc.y} was attempted to be gotten but does not exist!`);
            throw new Error("Undefined tile class detected!");
        };

        this.gridLoc = {
            x: parseFloat(loc.x),
            y: parseFloat(loc.y)
        };
        this.loc = {
            get x() {
                return gameManager.room.tileWidth * (this.gridLoc.x + 0.5) - gameManager.room.width / 2;
            },
            get y() {
                return gameManager.room.tileHeight * (this.gridLoc.y + 0.5) - gameManager.room.height / 2;
            }
        };

        this.bluePrint = tile.args;
        this.color = tile.color;
        this.visibleOnBlackout = tile.visibleOnBlackout;
        this.name = tile.name;
        this.image = tile.image ?? undefined;
        this.tick = tile.tick;
        this.entities = [];
        this.data = structuredClone(tile.data);
        tile.init(this, gameManager.room);
    }

    randomInside() {
        return {
            x: gameManager.room.tileWidth * (this.gridLoc.x + Math.random()) - gameManager.room.width / 2,
            y: gameManager.room.tileHeight * (this.gridLoc.y + Math.random()) - gameManager.room.height / 2
        };
    }
};
