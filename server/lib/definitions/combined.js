import { readdirSync, statSync } from "fs";
import { isAbsolute, join } from "path";
import { addonAuthorInfos, definitionIndexMap, definitionMap, Events, loadedAddons, ensureIsClass } from "#globals";
import { error, rounder } from "#utils";
import { Config } from "#config";
import { warn } from "console";
import { pathToFileURL } from "url";

function isGroup(filename) {
    return filename.endsWith(".js");
}

function formatOrigin(definition) {
    return JSON.stringify(definition.ORIGIN, undefined, 4);
}

function setDefinitionGuarded(key, definition, keyType) {
    const alreadyLoaded = definitionMap.get(key);
    if (!alreadyLoaded) {
        definitionMap.set(key, definition);
        return;
    }

    if (!Config.verbose_logs) {
        const alreadyLoadedModule = alreadyLoaded.ORIGIN.moduleId;
        const dublicateModule = definition.ORIGIN.moduleId;
        warn(`Skipping duplicate definition: ${key} (${keyType} key) (original: ${alreadyLoadedModule}, duplicate: ${dublicateModule})`);
        return;
    }

    warn(`Skipping duplicate definition: ${key} (${keyType} key)
original: ${formatOrigin(alreadyLoaded)}
duplicate: ${formatOrigin(definition)}`);
}

export class DefinitionCombiner {
    constructor(data) {
        this.groupLoc = data.groups;
        this.tankAddonLoc = data.addonsFolder;
    }

    async loadDefinitions(log = true, includeGameAddons = true) {
        if (Config.verbose_logs && log) {
            const groupCount = this.countGroups(this.groupLoc);
            console.log(`Loading ${groupCount} groups...`);
        }

        const definitionGroupsLoadStart = performance.now();
        await this.loadGroups(this.groupLoc, log);
        const definitionGroupsLoadEnd = performance.now();

        if (Config.verbose_logs && log) {
            const rounded = rounder(definitionGroupsLoadEnd - definitionGroupsLoadStart, 3);
            console.log(`Loaded groups in ${rounded} milliseconds. \n`);
            console.log("Loading entity addons...");
        }

        await this.loadAddons(this.tankAddonLoc, log);
        const addonsLoadEnd = performance.now();

        if (Config.verbose_logs && log) {
            const rounded = rounder(addonsLoadEnd - definitionGroupsLoadEnd, 3);
            console.log(`Loaded entity addons in ${rounded} milliseconds. \n`);
        }

        if (includeGameAddons) {
            if (Config.verbose_logs && log) {
                console.log("Loading game addons...");
            }

            const gameAddonLoc = join(import.meta.dirname, "../../game/addons");
            await this.loadAddons(gameAddonLoc, log, "game addon");
            const gameAddonsLoadEnd = performance.now();

            if (Config.verbose_logs && log) {
                const rounded = rounder(gameAddonsLoadEnd - addonsLoadEnd, 3);
                console.log(`Loaded game addons in ${rounded} milliseconds. \n`);
            }
        }

        if (Config.verbose_logs && log) {
            console.log(`Combined ${this.countGroups(this.groupLoc)} definition groups and ${loadedAddons.length} addons into ${definitionMap.size} definitions!\n`);
        }

        let i = 0;
        for (const [key, value] of definitionMap.entries()) {
            value.index = i;
            definitionIndexMap.set(i++, key);
        }
        console.log(i, "definitions loaded");
    }

    countGroups(directory) {
        let total = 0;
        const folder = readdirSync(directory);
        for (const filename of folder) {
            const filepath = join(directory, filename);
            const isDirectory = statSync(filepath).isDirectory();
            if (isDirectory) {
                total += this.countGroups(filepath);
            } else if (isGroup(filename)) {
                total++;
            }
        }
        return total;
    }

    loadGroupModuleIntoDefinitionMap(groupModule, moduleId) {
        // TODO: this is required or else some imports
        // (specifically shinySentryTrap) have no value??????
        // ok listen i am not happy about this either,
        // but structuredClone does not like es6 modules! -tau
        // THIS BRICKS `ON: []` EVENT LISTENERS TOO.
        const exports = JSON.parse(JSON.stringify(groupModule));

        for (const exportKey in exports) {
            const definition = exports[exportKey];

            try {
                const referenceKey = definition.REFERENCE_KEY;
                definition.ORIGIN = { moduleId, exportKey, referenceKey };

                setDefinitionGuarded(exportKey, definition, "export");

                if (referenceKey === undefined || exportKey === referenceKey) {
                    continue;
                }

                setDefinitionGuarded(referenceKey, definition, "reference");
            } catch (_) {
                error(`Export ${exportKey} from definition group ${moduleId} is not an object!`);
            }
        }
    }

    async loadGroups(directory, log) {
        const folder = readdirSync(directory);
        for (const filename of folder) {
            const filepath = join(directory, filename);
            const realpath = isAbsolute(filepath) && process.platform === "win32" ? pathToFileURL(filepath).href : filepath;
            const isDirectory = statSync(filepath).isDirectory();
            if (isDirectory) {
                await this.loadGroups(filepath, log);
                continue;
            }

            if (!isGroup(filename)) {
                continue;
            }

            if (Config.verbose_logs && log) {
                console.log(`Loading group: ${filename}`);
            }

            const groupModule = await import(realpath);
            this.loadGroupModuleIntoDefinitionMap(groupModule, filename);
        }
    }

    async loadAddons(directory, logs = true, overrideLoadTextLog = false) {
        const folder = readdirSync(directory);
        for (const filename of folder) {
            const filepath = join(directory, filename);
            const realpath = isAbsolute(filepath) && process.platform === "win32" ? pathToFileURL(filepath).href : filepath;
            const isDirectory = statSync(filepath).isDirectory();
            if (isDirectory) {
                await this.loadAddons(filepath, logs, overrideLoadTextLog);
                continue;
            }

            if (filename.startsWith("addon") && filename.endsWith(".json")) {
                const info = await import(realpath, { with: { type: "json" } });
                addonAuthorInfos.push(info);
                continue;
            };

            if (!isGroup(filename)) {
                continue;
            }

            if (Config.verbose_logs && logs) {
                console.log(`Loading ${overrideLoadTextLog ? overrideLoadTextLog : "entity addon"}: ${filename}`);
            }

            // An entity addon has 2 things:
            // optionally, any number of its own definitions
            // optionally, a default function export
            const entityAddon = await import(realpath);
            this.loadGroupModuleIntoDefinitionMap(entityAddon, filename);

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
