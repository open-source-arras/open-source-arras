export default function entityAddonInit({ definitionMap, Config }) {
    if (!Config.space) {
        return;
    }

    const playableTanks = [];

    function findUpgrades(type) {
        if (playableTanks.includes(type)) {
            return;
        }

        if (Array.isArray(type)) {
            findUpgrades(type[0]);
            return;
        }

        const definition = definitionMap.get(type);
        if (!definition) {
            return;
        }

        playableTanks.push(definition);
        for (let i = 0; i <= (Config.level_cap / Config.tier_multiplier); i++) {
            definition[`UPGRADES_TIER_${i}`]?.forEach(findUpgrades);
        }
    }

    findUpgrades(Config.spawn_class);

    function findTurrets(def) {
        if (def.TURRETS) {
            return [...def.TURRETS];
        }

        if (!def.PARENT) {
            return [];
        }

        if (!Array.isArray(def.PARENT)) {
            return findTurrets(definitionMap.get(def.PARENT));
        }

        let parentTurrets = [];

        for (const parent of def.PARENT) {
            const current = findTurrets(definitionMap.get(parent));

            if (current.length) {
                parentTurrets = current;
            }
        }

        return parentTurrets;
    }

    for (const definition of playableTanks) {
        definition.TURRETS = findTurrets(definition);
        definition.TURRETS.push({
            TYPE: "rcs",
            POSITION: {
                SIZE: 6,
                ANGLE: 180,
                LAYER: 1
            }
        });
    }
}
