import { readdirSync } from "fs";
import { join } from "path";
import { Config } from "#globals";

export async function loadRooms(log = false) {
    if (Config.verbose_logs && log) {
        console.log("Importing tile definitions...");
    }

    const tilesPath = join(import.meta.dirname, "../game/gamemodes/tiles/");
    const groups = readdirSync(tilesPath);
    for (const filename of groups) {
        if (Config.verbose_logs && log) {
            console.log(`Loading tile file: ${filename}`);
        }

        await import(join(tilesPath, filename));
    }

    console.log("Successfully imported tile definitions.\n");
};

export const creationDate = new Date();
export const creationTime = creationDate.getTime();
