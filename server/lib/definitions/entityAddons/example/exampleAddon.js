// An addon is guaranteed to run only after all groups are loaded.
// This is helpful, if your group relies on all other definitions already being loaded.
// Addons that are dependant on other addons should be named something like
// "[PARENT ADDON NAME]-[EXTENSION NAME].js", to make sure that it would run after that addon ran.

// This addon is enabled by default.
// You can disable any addon by not making them end with ".js"

import { warn } from "#utils";
import { base } from "#definitions/constants.js";
import { makeMenu } from "#definitions/facilitators.js";

export default function entityAddonInit({ definitionMap, Config }) {
    let MAX_CHILDREN = 0;
    const GUNS = [];
    const TURRETS = [];

    const alreadySeen = new Set();
    let next = [definitionMap.get(Config.spawn_class)];

    let limit = 1000;
    while (next.length && limit--) {
        const current = next;
        next = [];
        for (const definitionKey of current) {
            let definition = definitionMap.get(definitionKey);

            if (alreadySeen.has(definitionKey)) {
                continue;
            }
            alreadySeen.add(definitionKey);

            if (!definition) {
                if ("object" === typeof definitionKey) {
                    definition = definitionKey;
                }

                if ("object" !== typeof definitionKey) {
                    warn(`[ExampleAddon] Missing definition: ${definitionKey}`);
                    continue;
                }
            }

            if (definition.MAX_CHILDREN) {
                MAX_CHILDREN += definition.MAX_CHILDREN;
            }

            if (definition.GUNS) {
                GUNS.push(...definition.GUNS);
            }

            if (definition.TURRETS) {
                TURRETS.push(...definition.TURRETS);
            }

            for (const key of Object.keys(definition)) {
                if (key.startsWith("UPGRADES_TIER_")) {
                    next.push(...definition[key]);
                }
            }
        }
    }

    if (limit === 0) {
        warn("[ExampleAddon] Tree is more than 1000 upgrades deep, may wanna check that out.");
    }

    const abomination = {
        PARENT: "genericTank",
        LABEL: "The Abomination",
        SKILL_CAP: Array(10).fill(15),
        SIZE: 15,
        BODY: {
            ACCELERATION: base.ACCEL * 0.2,
            SPEED: base.SPEED * 0.5,
            HEALTH: base.HEALTH * 5,
            DAMAGE: base.DAMAGE * 5,
            PENETRATION: base.PENETRATION * 5,
            SHIELD: base.SHIELD * 5,
            REGEN: base.REGEN * 5,
            FOV: base.FOV * 2,
            DENSITY: base.DENSITY * 5,
            PUSHABILITY: 0.1,
            HETERO: 3,
            RECOIL_MULTIPLIER: 0.1
        },
        EXTRA_SKILL: 28,
        MAX_CHILDREN,
        GUNS,
        TURRETS
    };

    const exampleAddon = makeMenu("Example Addon");
    exampleAddon.UPGRADES_TIER_0 = ["abomination"];
    definitionMap.get("menu_addons").UPGRADES_TIER_0.push("exampleAddon");

    definitionMap.set("abomination", abomination);
    definitionMap.set("exampleAddon", exampleAddon);
}
