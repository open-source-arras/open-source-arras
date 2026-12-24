import { readdirSync, statSync } from "fs";
import { join } from "path";
import { addonAuthorInfos, definitionIndexMap, definitionMap, Events, loadedAddons, ensureIsClass } from "#globals";
import { rounder, warn } from "#utils";
import { Config } from "#config";

function isGroup(filename) {
    return filename.endsWith(".js");
}

export class DefinitionCombiner {
    constructor(data) {
        this.groupLoc = data.groups;
        this.tankAddonLoc = data.addonsFolder;
    }
    async loadDefinitions(log = true, includeGameAddons = true, definitionGroupsLoadStart = performance.now()) {
        if (Config.verbose_logs && log) {
            console.log(`Loading ${this.calculateGroupsLength(this.groupLoc)} groups...`);
        }

        await this.loadGroups(this.groupLoc, log);

        const definitionGroupsLoadEnd = performance.now();
        if (Config.verbose_logs && log) {
            console.log(`Loaded definitions in ${rounder(definitionGroupsLoadEnd - definitionGroupsLoadStart, 3)} milliseconds. \n`);
        }

        if (Config.verbose_logs && log) {
            console.log("Loading group addons...");
        }
        await this.loadAddons(this.tankAddonLoc, log);

        const addonsLoadEnd = performance.now();
        if (Config.verbose_logs && log) {
            console.log(`Loaded group addons in ${rounder(addonsLoadEnd - definitionGroupsLoadEnd, 3)} milliseconds. \n`);
        }

        if (Config.verbose_logs && log) {
            console.log("Loading game addons...");
        }
        if (includeGameAddons) {
            await this.loadAddons(join(import.meta.dirname, "../../game/addons"), log, "game addon");
        }

        const gameaddonsLoadEnd = performance.now();
        if (Config.verbose_logs && log) {
            console.log(`Loaded game addons in ${rounder(gameaddonsLoadEnd - addonsLoadEnd, 3)} milliseconds. \n`);
        }

        if (Config.verbose_logs && log) {
            console.log(`Combined ${this.calculateGroupsLength(this.groupLoc)} definition groups and ${loadedAddons.length} addons into ${definitionMap.size} definitions!\n`);
        }

        let i = 0;
        for (const [key, value] of definitionMap.entries()) {
            value.index = i;
            definitionIndexMap.set(i++, key);
        }
        console.log(i, "definitions loaded");
        console.log("abomination present:", definitionMap.has("abomination"));
    }
    calculateGroupsLength(directory) {
        let total = 0;
        const folder = readdirSync(directory);
        for (const filename of folder) {
            const filepath = join(directory, filename);
            const isDirectory = statSync(filepath).isDirectory();
            if (isDirectory) {
                total += this.calculateGroupsLength(filepath);
            } else if (isGroup(filename)) {
                total++;
            }
        }
        return total;
    }
    loadGroupModuleIntoDefinitionMap(groupModule) {
        // TODO: this is required or else some imports
        // (specifically shinySentryTrap) have no value??????
        // ok listen i am not happy about this either,
        // but structuredClone does not like es6 modules! -tau
        // THIS BRICKS `ON: []` EVENT LISTENERS TOO.
        const exports = JSON.parse(JSON.stringify(groupModule));

        for (const definitionKey in exports) {
            const definition = exports[definitionKey];

            if (definitionMap.has(definitionKey)) {
                warn(`Skipping dublicate definition: ${definitionKey} (export key)`);
            } else {
                definitionMap.set(definitionKey, definition);
            }

            const referenceKey = definition.REFERENCE_KEY;
            if (referenceKey === undefined || definitionKey === referenceKey) {
                continue;
            }

            if (definitionMap.has(referenceKey)) {
                warn(`Skipping dublicate definition: ${referenceKey} (reference key)`);
            } else {
                definitionMap.set(referenceKey, definition);
            }
        }
    }
    async loadGroups(directory, log) {
        const folder = readdirSync(directory);
        for (const filename of folder) {
            const filepath = join(directory, filename);
            const isDirectory = statSync(filepath).isDirectory();
            // If we are fooled and it's a folder, restart it's court
            if (isDirectory) {
                this.loadGroups(filepath, log);
            }
            if (!isGroup(filename)) {
                continue;
            }
            if (Config.verbose_logs && log) {
                console.log(`Loading group: ${filename}`);
            }

            const groupModule = await import(filepath);
            this.loadGroupModuleIntoDefinitionMap(groupModule);
        }
    }
    async loadAddons(directory, logs = true, overrideLoadTextLog = false) {
        // Take the folder
        const folder = readdirSync(directory);
        // And check every file in it
        for (const filename of folder) {
            // Create this file it's own filepath
            const filepath = join(directory, filename);
            const isDirectory = statSync(filepath).isDirectory();
            if (isDirectory) {
                await this.loadAddons(filepath, logs, overrideLoadTextLog);
            }
            // If we found a addon folder with an info, push it. (Can be better descripted)
            if (filename.startsWith("addon") && filename.endsWith(".json")) {
                addonAuthorInfos.push(await import(filepath, { with: { type: "json" } }));
            };
            if (!isGroup(filename)) {
                continue;
            }
            if (Config.verbose_logs && logs) {
                console.log(`Loading ${overrideLoadTextLog ? overrideLoadTextLog : "group addon"}: ${filename}`);
            }

            // An entity addon has 2 things:
            // optionally, any number of its own definitions
            // optionally, a default function export
            const entityAddon = await import(filepath);
            this.loadGroupModuleIntoDefinitionMap(entityAddon);

            const entityAddonInit = entityAddon.default;
            if ("function" === typeof entityAddonInit) {
                entityAddonInit({ definitionMap, Config, Events });
            }

            loadedAddons.push(filename.slice(0, -3));
        }
    }

    // Performance savings for define()
    static flattenDefinition = (output, definition) => {
        definition = ensureIsClass(definition);

        if (definition.PARENT) {
            if (!Array.isArray(definition.PARENT)) {
                DefinitionCombiner.flattenDefinition(output, definition.PARENT);
            } else {
                for (const parent of definition.PARENT) {
                    DefinitionCombiner.flattenDefinition(output, parent);
                }
            }
        }

        for (const key in definition) {
            if (key === "PARENT") {
                continue;
            }

            if (key !== "BODY") {
                output[key] = definition[key];
                continue;
            }

            const body = definition.BODY;
            if (!output.BODY) {
                output.BODY = {};
            }
            for (const stat in body) {
                output.BODY[stat] = body[stat];
            }
        }

        return output;
    };

};
