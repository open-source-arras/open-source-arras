import { definitionMap, ensureIsClass } from "#globals";
import { Config } from "#config";

const playableTanks = [];

const findUpgrades = (type) => {
    if (playableTanks.includes(type) || Array.isArray(type)) {
        return;
    }

    const definition = definitionMap.has(type);
    if (!definition) {
        return;
    }

    playableTanks.push(definition);
    for (let i = 0; i <= (Config.level_cap / Config.tier_multiplier); i++) {
        if (definition[`UPGRADES_TIER_${i}`]) {
            definition[`UPGRADES_TIER_${i}`].forEach((type) => findUpgrades(type));
        }
    }
};

findUpgrades(Config.spawn_class);

const findTurrets = (type) => {
    const def = ensureIsClass(type);

    if (def.TURRETS) {
        return [...def.TURRETS];
    }

    if (!def.PARENT) {
        return [];
    }

    return findTurrets(def.PARENT);
};

playableTanks.forEach((definition) => {
    definition.TURRETS = findTurrets(definition);
    definition.TURRETS.push({
        TYPE: "rcs",
        POSITION: {
            SIZE: 6,
            ANGLE: 180,
            LAYER: 1
        }
    });
});
