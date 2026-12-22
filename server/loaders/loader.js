import { readdirSync } from "fs";
import { join } from "path";
import { Config } from "./global.js";

const loadRooms = (log = false) => {
    if (Config.verbose_logs && log) {
        console.log("Importing tile definitions...");
    }

    const tilesPath = join(import.meta.dirname, "../game/gamemodes/tiles/");
    const groups = readdirSync(tilesPath);
    const allOfThem = Promise.all(groups.map((filename) => {
        if (Config.verbose_logs && log) {
            console.log(`Loading tile file: ${filename}`);
        }

        return import(join(tilesPath, filename));
    }));

    if (log) {
        allOfThem.then(() => {
            console.log("Successfully imported tile definitions.\n");
        });
    }
};

const creationDate = new Date();
const creationTime = creationDate.getTime();

export {
    loadRooms,
    creationDate,
    creationTime
};
