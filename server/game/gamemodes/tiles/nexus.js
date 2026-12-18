import { Tile, tileClass } from "../../../loaders/global.js";

tileClass.nexus = new Tile({
    COLOR: "white",
    NAME: "Level 90 tile",
    TICK: (tile) => {
        for (let i = 0; i < tile.entities.length; i++) {
            const entity = tile.entities[i];
            if (entity.skill.level < 90) {
                !entity.nexus_alerted && entity.sendMessage("You need to be level 90 to enter this room!");
                entity.nexus_alerted = true;
                setTimeout(() => {
                    entity.nexus_alerted = false;
                }, 50);
                const dx = entity.x - tile.loc.x;
                const dy = entity.y - tile.loc.y;
                const dist2 = dx ** 2 + dy ** 2;
                const force = 0.3;
                entity.accel.x += (((3e4 * dx) / dist2) * force);
                entity.accel.y += (((3e4 * dy) / dist2) * force);
            }
        }
    }
});
tileClass.nexus_portal_tile = new Tile({
    COLOR: "white",
    NAME: "Portal tile",
    DATA: {
        has_portal: false
    },
    INIT: (tile, room) => {
        if (!room.portalTiles) {
            room.portalTiles = [];
        }
        room.portalTiles.push(tile);
    }
});
tileClass.greyWall = new Tile({
    COLOR: "pureBlack"
});
tileClass.nexusKillTile = new Tile({
    COLOR: "red",
    NAME: "Nexus Kill Tile",
    TICK: (tile) => {
        for (const entity of tile.entities) {
            if (entity.type === "wall" || entity.immuneToTiles) {
                continue;
            }
            const masterMaster = entity.master && entity.master.master;
            if (entity.ac || (masterMaster && masterMaster.ac && entity.ac !== false)) {
                continue;
            }
            if (entity.isArenaCloser || (masterMaster && masterMaster.isArenaCloser && entity.isArenaCloser !== false)) {
                continue;
            }
            entity.kill();
        }
    }
});
