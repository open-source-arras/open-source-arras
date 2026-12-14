import { readdirSync, statSync } from "fs";
import { join } from "path";
import { addonAuthorInfos, Class, definitionIndexMap, Config, definitionMap, Events, loadedAddons } from "../../loaders/global.js";
import { rounder } from "../util.js";
import { fileURLToPath } from "url";

export class DefinitionCombiner {
    constructor(data) {
        this.groupLoc = data.groups;
        this.tankAddonLoc = data.addonsFolder;
    }
    async loadDefinitions(log = true, includeGameAddons = true, definitionCount = 0, convertedExportsCount = 0, definitionGroupsLoadStart = performance.now()) {
        if (Config.verbose_logs && log) {
            console.log(`Loading ${this.calculateGroupsLength(this.groupLoc)} groups...`);
        }

        // Load all the groups
        await this.loadGroups(this.groupLoc, log);

        const definitionGroupsLoadEnd = performance.now();
        if (Config.verbose_logs && log) {
            console.log(`Loaded definitions in ${rounder(definitionGroupsLoadEnd - definitionGroupsLoadStart, 3)} milliseconds. \n`);
        }

        // Now we can load the tank addons
        if (Config.verbose_logs && log) {
            console.log("Loading group addons...");
        }
        await this.loadAddons(this.tankAddonLoc, log);

        // Calculate the length.
        definitionCount = Object.keys(Class).length;
        convertedExportsCount = Object.keys(Class).filter((o) => Class[o].Converted == true).length;

        const addonsLoadEnd = performance.now();
        if (Config.verbose_logs && log) {
            console.log(`Loaded group addons in ${rounder(addonsLoadEnd - definitionGroupsLoadEnd, 3)} milliseconds. \n`);
        }

        // Also include the other addons if needed!
        if (Config.verbose_logs && log) {
            console.log("Loading game addons...");
        }
        if (includeGameAddons) {
            await this.loadAddons(join(fileURLToPath(import.meta.url), "../../../game/addons"), log, "game addon");
        }

        const gameaddonsLoadEnd = performance.now();
        if (Config.verbose_logs && log) {
            console.log(`Loaded game addons in ${rounder(gameaddonsLoadEnd - addonsLoadEnd, 3)} milliseconds. \n`);
        }

        if (Config.verbose_logs && log && convertedExportsCount !== 0) {
            console.log(`Converted ${convertedExportsCount} "exports" definitio${convertedExportsCount == 1 ? "n" : "ns"} into "Class" definitio${convertedExportsCount == 1 ? "n" : "ns"}! \n`);
        }

        if (Config.verbose_logs && log) {
            console.log(`Combined ${this.calculateGroupsLength(this.groupLoc)} definition groups and ${loadedAddons.length} addons into ${definitionCount} definitions!\n`);
        }

        // Get each class a unique index
        let i = 0;
        for (const key in Class) {
            if (!Object.prototype.hasOwnProperty.call(Class, key)) {
                continue;
            }
            definitionMap.get(key).index = i;
            definitionIndexMap.set(i++, key);
        }
    }
    calculateGroupsLength(directory) {
        let total = 0;
        const folder = readdirSync(directory);
        for (const filename of folder) {
            // Create this file it's own filepath
            const filepath = `${directory}/${filename}`;
            const isDirectory = statSync(filepath).isDirectory();
            // If we are fooled and it's a folder, restart it's court
            if (isDirectory) {
                const Etotal = this.calculateGroupsLength(filepath);
                if (Etotal !== 0) {
                    total += Etotal;
                }
            }
            // Now we don't want any html files in!
            if (!filename.endsWith(".js")) {
                continue;
            }
            total++;
        }
        return total;
    }
    async loadGroups(directory, log) {
        // Take the folder
        const folder = readdirSync(directory);
        for (const filename of folder) {
            // Create this file it's own filepath
            const filepath = `${directory}/${filename}`;
            const isDirectory = statSync(filepath).isDirectory();
            // If we are fooled and it's a folder, restart it's court
            if (isDirectory) {
                this.loadGroups(filepath, log);
            }
            // Now we don't want any html files in!
            if (!filename.endsWith(".js")) {
                continue;
            }
            if (Config.verbose_logs && log) {
                console.log(`Loading group: ${filename}`);
            }
            const exports = await import(filepath);
            for (const defName in exports) {
                definitionMap.set(defName, exports[defName]);
            }
        }
    }
    async loadAddons(directory, logs = true, overrideLoadTextLog = false) {
        // Take the folder
        const folder = readdirSync(directory);
        // And check every file in it
        for (const filename of folder) {
            // Create this file it's own filepath
            const filepath = `${directory}/${filename}`;
            const isDirectory = statSync(filepath).isDirectory();
            // If we are fooled and it's a folder, restart it's court
            if (isDirectory) {
                this.loadAddons(filepath, logs, overrideLoadTextLog);
            }
            // If we found a addon folder with an info, push it. (Can be better descripted)
            if (filename.startsWith("addon") && filename.endsWith(".json")) {
                addonAuthorInfos.push(await import(filepath, { with: { type: "json" } }));
            };
            // Now we don't want any html files in!
            if (!filename.endsWith(".js")) {
                continue;
            }
            if (Config.verbose_logs && logs) {
                console.log(`Loading ${overrideLoadTextLog ? overrideLoadTextLog : "group addon"}: ${filename}`);
            }
            // Compile the addons
            import(filepath).then((result) => {
                if ("function" === typeof result) {
                    result({ Class, Config, Events });
                }
            });
            loadedAddons.push(filename.slice(0, -3));
        }
    }
};
