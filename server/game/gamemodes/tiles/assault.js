import { Tile } from "#globals";

export const abase2 = new Tile({
    COLOR: "green",
    NAME: "Green Tile",
    INIT: (tile, room) => {
        if (!room.spawnable["assaultDominators"]) {
            room.spawnable["assaultDominators"] = [];
        }
        room.spawnable["assaultDominators"].push(tile);
        tile.isSanctuary = false;
    }
});
export const sabase2 = new Tile({
    COLOR: "green",
    NAME: "Green Tile",
    INIT: (tile, room) => {
        if (!room.spawnable["assaultDominators"]) {
            room.spawnable["assaultDominators"] = [];
        }
        room.spawnable["assaultDominators"].push(tile);
        tile.isSanctuary = true;
    }
});
