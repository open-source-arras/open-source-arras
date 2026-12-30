export default function entityAddonInit({ definitionMap, Config }) {
    if (!Config.march_madness) {
        return;
    }

    const gunShuffleOffset = Math.floor(Math.random() * 5) + 1;
    const r = 1;
    const projectiles = [
        "bullet",
        ["bullet", { CONTROLLERS: ["snake"] }],
        "casing",
        "growBullet",
        "speedBullet",
        "trap",
        "setTrap",
        "unsetTrap",
        "pillbox",
        "missile",
        "launcherMissile",
        "spinmissile",
        "drone",
        "swarm",
        "splitterBullet",
        "boomerang",
        "desmosMinion",
        "undertowBullet",
        "hive",
        "assemblent"
    ];

    for (const definition of definitionMap.values()) {
        if (definition.NECRO) {
            continue;
        }

        const guns = definition?.GUNS;

        if (!guns?.length) {
            continue;
        }

        for (let i = 0; i < r; i++) {
            const gunsClone = guns.slice();
            for (let j = 0; j < guns.length; j++) {
                const si = (j + gunShuffleOffset) % guns.length;
                guns[j] = { ...gunsClone[si] };
            }

            for (const gun of guns) {
                const ct = gun?.PROPERTIES?.TYPE;

                if (projectiles.some((type) => JSON.stringify(type) === JSON.stringify(ct))) {
                    const ft = projectiles.filter(
                        (type) => JSON.stringify(type) !== JSON.stringify(ct)
                    );

                    gun.PROPERTIES.TYPE = ft[Math.floor(Math.random() * ft.length)];
                }

                if (typeof gun?.PROPERTIES?.TYPE !== "string") {
                    continue;
                }

                if (["drone", "minion"].includes(gun.PROPERTIES.TYPE)) {
                    gun.PROPERTIES.MAX_CHILDREN = 6;
                } else if (["missile", "launcherMissile", "spinmissile", "hypermissile", "swarm"].includes(gun.PROPERTIES.TYPE)) {
                    gun.PROPERTIES.MAX_CHILDREN = 8;
                    gun.PROPERTIES.DESTROY_OLDEST_CHILD = true;
                } else if (["setTrap", "unsetTrap", "pillbox"].includes(gun.PROPERTIES.TYPE)) {
                    gun.PROPERTIES.MAX_CHILDREN = 4;
                    gun.PROPERTIES.DESTROY_OLDEST_CHILD = true;
                }
            }
        }
    }
}
