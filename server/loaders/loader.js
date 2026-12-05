import { readdirSync } from "fs";
import { dirname, join } from "path";
import { Config } from "./global.js";

const loadRooms = (log = false) => {
    if (Config.verbose_logs && log) {
        console.log("Importing tile definitions...");
    }

    const groups = readdirSync(join(dirname(), "../game/gamemodes/tiles/"));
    const allOfThem = Promise.all(groups.forEach((filename) => {
        if (Config.verbose_logs && log) {
            console.log(`Loading tile file: ${filename}`);
        }

        return import(`../game/gamemodes/tiles/${filename}`);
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
