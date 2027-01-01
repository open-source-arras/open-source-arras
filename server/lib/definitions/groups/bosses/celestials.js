import { combineStats, LayeredBoss, setTurretProjectileRecoil } from "#definitions/facilitators.js";
import { base } from "#definitions/constants.js";
import * as g from "#definitions/gunvals.js";
import * as preset from "#definitions/presets.js";
import * as tanks from "#definitions/groups/tanks/main.js";
import * as turrets from "#definitions/groups/turrets.js";

export const celestial = {
    PARENT: "miniboss",
    LABEL: "Celestial",
    SKILL: [6, 9, 9, 9, 1, 9, 9, 9, 4, 0],
    VALUE: 1e6,
    SHAPE: 9,
    SIZE: 45,
    CONTROLLERS: [["minion", { turnwiserange: 360 }]],
    BODY: {
        FOV: 1,
        HEALTH: 1500,
        SHIELD: 75,
        REGEN: base.REGEN * 0.3,
        SPEED: base.SPEED * 0.5,
        DAMAGE: 12
    },
    ON: [preset.on.retrograde_self_destruct]
};
export const rogueCelestial = {
    PARENT: "celestial",
    LABEL: "Rogue Celestial",
    COLOR: "darkGrey"
};

const paladinBuilder = new LayeredBoss("Paladin", "celestial", 9, "purple", "baseTrapTurret", 6.5, 5.5);
paladinBuilder.addLayer({
    gun: {
        POSITION: [3.8, 6, 1.4, 8, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.summoner, g.destroyer, { health: 1.4, damage: 1.4, resist: 1.2, density: 1.8, maxSpeed: 1.325 }]),
            TYPE: ["exorcistorDrone", { INDEPENDENT: true }],
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true
        }
    }
}, true, null, 16);
paladinBuilder.addLayer({
    turret: {
        POSITION: [10, 7.5, 0, null, 160, 0],
        TYPE: ["swarmerTurret", { GUN_STAT_SCALE: { speed: 1.45, maxSpeed: 0.5, health: 1.3, range: 1.3 } }]
    }
}, true, 6);
export const { output: paladin, paladinLayer1, paladinLayer2 } = paladinBuilder.finish();

const freyjaBuilder = new LayeredBoss("Freyja", "celestial", 9, "aqua", "baseTrapTurret", 6.5, 5.5);
freyjaBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: ["cruiserTurret", { GUN_STAT_SCALE: { health: 1.2, damage: 1.3, speed: 1.1, maxSpeed: 1.1, resist: 1.05 } }]
    }
});
freyjaBuilder.addLayer({
    turret: {
        POSITION: [10.6, 7.5, 0, null, 160, 0],
        TYPE: ["auto4gun", { GUN_STAT_SCALE: { health: 1.2, damage: 1.2, speed: 1.15, maxSpeed: 0.9, resist: 1.2 } }]
    }
}, true, 6);
export const { output: freyja, freyjaLayer1, freyjaLayer2 } = freyjaBuilder.finish();

const zaphkielBuilder = new LayeredBoss("Zaphkiel", "celestial", 9, "orange", "baseTrapTurret", 6.5, 5.5);
zaphkielBuilder.addLayer({
    gun: {
        POSITION: [3.8, 6, 1.4, 8, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.summoner, g.destroyer, { health: 1.4, damage: 1.4, resist: 1.2, density: 1.8, maxSpeed: 1.325 }]),
            TYPE: ["enchantressDrone", { INDEPENDENT: true }],
            AUTOFIRE: true,
            SYNCS_SKILLS: true
        }
    }
}, true, null, 16);
zaphkielBuilder.addLayer({
    turret: {
        POSITION: [10, 7.5, 0, null, 160, 0],
        TYPE: [setTurretProjectileRecoil(tanks.skimmerTurret, 0.65), { COLOR: "grey", INDEPENDENT: true, GUN_STAT_SCALE: { maxSpeed: 0.65 } }]
    }
}, true, 6);
export const { output: zaphkiel, zaphkielLayer1, zaphkielLayer2 } = zaphkielBuilder.finish();

const nyxBuilder = new LayeredBoss("Nyx", "celestial", 9, "pink", "baseTrapTurret", 6.5, 5.5);
nyxBuilder.addLayer({
    gun: {
        POSITION: [3.8, 7, -1.4, 8, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.minion, { size: 0.7, maxSpeed: 0.85, damage: 0.8 }]),
            TYPE: ["minion", { INDEPENDENT: true }],
            AUTOFIRE: true,
            SYNCS_SKILLS: true
        }
    }
}, true, null, 16);
nyxBuilder.addLayer({
    turret: {
        POSITION: [10, 7.5, 0, null, 160, 0],
        TYPE: [setTurretProjectileRecoil(turrets.rocketeerTurret, 0.5), { INDEPENDENT: true, GUN_STAT_SCALE: { maxSpeed: 0.5 } }]
    }
}, true, 6);
export const { output: nyx, nyxLayer1, nyxLayer2 } = nyxBuilder.finish();

const theiaBuilder = new LayeredBoss("Theia", "celestial", 9, "gold", "baseTrapTurret", 6.5, 5.5);
theiaBuilder.addLayer({
    gun: {
        POSITION: [3.8, 6, 1.4, 8, 0, null, 1],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.summoner, g.destroyer, { health: 1.4, damage: 1.4, resist: 1.2, density: 1.8, maxSpeed: 1.325 }]),
            TYPE: ["summonerDrone", { INDEPENDENT: true }],
            AUTOFIRE: true,
            WAIT_TO_CYCLE: true,
            SYNCS_SKILLS: true
        }
    }
}, true, null, 35);
theiaBuilder.addLayer({
    turret: {
        POSITION: [10, 7.5, 0, null, 160, 0],
        TYPE: ["hyperTwisterTurret", { INDEPENDENT: true, COLOR: "grey", GUN_STAT_SCALE: { health: 1.3, damage: 1.1, resist: 1.2, speed: 1.1, maxSpeed: 0.8 } }]
    }
}, true, 6);
export const { output: theia, theiaLayer1, theiaLayer2 } = theiaBuilder.finish();

const atlasBuilder = new LayeredBoss("Atlas", "celestial", 9, "#EDB854", "baseTrapTurret", 6.5, 5.5);
atlasBuilder.addLayer({
    turret: {
        POSITION: [7, 9, 0, null, 180, 0],
        TYPE: "artilleryTurret"
    }
});
atlasBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: ["nailgunTurret", { GUN_STAT_SCALE: { speed: 1.1, maxSpeed: 1.1, resist: 1.3 } }]
    }
}, true, 6);
export const { output: atlas, atlasLayer1, atlasLayer2 } = atlasBuilder.finish();

const rheaBuilder = new LayeredBoss("Rhea", "celestial", 9, "#D7B070", "baseTrapTurret", 6.5, 5.5);
rheaBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "wrenchTurret"
    }
});
rheaBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "crowbarTurret"
    }
}, true, 6);
export const { output: rhea, rheaLayer1, rheaLayer2 } = rheaBuilder.finish();

const hyperionBuilder = new LayeredBoss("Hyperion", "celestial", 9, "#aec996", "baseTrapTurret", 6.5, 5.5);
hyperionBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "destroyerTurret"
    }
});
hyperionBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "skimmerTurret" // should be old sidewinder
    }
}, true, 6);
export const { output: hyperion, hyperionLayer1, hyperionLayer2 } = hyperionBuilder.finish();
// color: light - #aec996, dark - #36A5B3, natural - #a0b36e, solarized dark - #399c9e, lyric - #8c3131

const aetherBuilder = new LayeredBoss("Aether", "celestial", 9, "#dca171", "baseTrapTurret", 6.5, 5.5);
aetherBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "rifleTurret"
    }
});
aetherBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "streamlinerTurret"
    }
}, true, 6);
export const { output: aether, aetherLayer1, aetherLayer2 } = aetherBuilder.finish();

const styxBuilder = new LayeredBoss("Styx", "celestial", 9, "#EFA5A5", "baseTrapTurret", 6.5, 5.5);
styxBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "gunnerTurret"
    }
});
styxBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "hunterTurret"
    }
}, true, 6);
export const { output: styx, styxLayer1, styxLayer2 } = styxBuilder.finish();

const erosBuilder = new LayeredBoss("Eros", "celestial", 9, "#D1818A", "baseTrapTurret", 6.5, 5.5);
erosBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "sprayerTurret"
    }
});
erosBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "singleTurret"
    }
}, true, 6);
export const { output: eros, erosLayer1, erosLayer2 } = erosBuilder.finish();

const tethysBuilder = new LayeredBoss("Tethys", "celestial", 9, "#E2CF58", "baseTrapTurret", 6.5, 5.5);
tethysBuilder.addLayer({
    turret: {
        POSITION: [7.5, 9, 0, null, 180, 0],
        TYPE: ["bentBuilderTurret", { GUN_STAT_SCALE: { reload: 1.1, health: 0.91 } }]
    }
});
tethysBuilder.addLayer({
    turret: {
        POSITION: [11.5, 8, 0, null, 160, 0],
        TYPE: ["boomerTurret", { COLOR: "grey" }]
    }
}, true, 6);
export const { output: tethys, tethysLayer1, tethysLayer2 } = tethysBuilder.finish();

const iapetusBuilder = new LayeredBoss("Iapetus", "celestial", 9, "#ED95AE", "baseTrapTurret", 6.5, 5.5);
iapetusBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "volleyTurret"
    }
});
iapetusBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "rimflakTurret"
    }
}, true, 6);
export const { output: iapetus, iapetusLayer1, iapetusLayer2 } = iapetusBuilder.finish();

const apolloBuilder = new LayeredBoss("Apollo", "celestial", 9, "#D4C1A1", "baseTrapTurret", 6.5, 5.5);
apolloBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: ["blunderbussTurret", { GUN_STAT_SCALE: { reload: 1.1, health: 1.1 } }]
    }
});
apolloBuilder.addLayer({
    turret: {
        POSITION: [11, 9, 0, null, 180, 0],
        TYPE: "heavyTurret" // https://discord.com/channels/1004907608018264094/1051533268861857863/1445496968406368266
    }
});
export const { output: apollo, apolloLayer1, apolloLayer2 } = apolloBuilder.finish();

const heraBuilder = new LayeredBoss("Hera", "celestial", 9, "#A472C3", "baseTrapTurret", 6.5, 5.5);
heraBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "barricadeTurret"
    }
});
heraBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "engineerTurret"
    }
});
export const { output: hera, heraLayer1, heraLayer2 } = heraBuilder.finish();

const sifBuilder = new LayeredBoss("Sif", "celestial", 9, "#C7E071", "baseTrapTurret", 6.5, 5.5);
sifBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "warkTurret"
    }
});
sifBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "crossbowTurret"
    }
});
export const { output: sif, sifLayer1, sifLayer2 } = sifBuilder.finish();

const freyrBuilder = new LayeredBoss("Freyr", "celestial", 9, "#E98D83", "baseTrapTurret", 6.5, 5.5);
freyrBuilder.addLayer({
    gun: {
        POSITION: [3.8, 6, 1.4, 8, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.summoner, g.destroyer, { health: 1.4, damage: 1.4, resist: 1.2, density: 1.8, maxSpeed: 1.325 }]),
            TYPE: ["enchantressDrone", { INDEPENDENT: true }], // up to devs discussion or just waiting until we see it officially to determine what this'll be
            AUTOFIRE: true,
            SYNCS_SKILLS: true
        }
    }
}, true, null, 16);
freyrBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "carrierTurret"
    }
});
export const { output: freyr, freyrLayer1, freyrLayer2 } = freyrBuilder.finish();

const tyrBuilder = new LayeredBoss("Tyr", "celestial", 9, "#D78DCA", "baseTrapTurret", 6.5, 5.5);
tyrBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "machineGunTurret"
    }
});
tyrBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "musketTurret"
    }
});
export const { output: tyr, tyrLayer1, tyrLayer2 } = tyrBuilder.finish();

const hjordisBuilder = new LayeredBoss("Hjordis", "celestial", 9, "#988AC7", "baseTrapTurret", 6.5, 5.5); // renamed from "Gersemi"
hjordisBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "tripleShotTurret"
    }
});
hjordisBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "constructorTurret"
    }
});
export const { output: hjordis, hjordisLayer1, hjordisLayer2 } = hjordisBuilder.finish();

const vorBuilder = new LayeredBoss("Vor", "celestial", 9, "#C5D07A", "baseTrapTurret", 6.5, 5.5);
vorBuilder.addLayer({
    turret: {
        POSITION: [7.5, 9, 0, null, 180, 0],
        TYPE: "tripletTurret"
    }
});
vorBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "builderTurret"
    }
});
export const { output: vor, vorLayer1, vorLayer2 } = vorBuilder.finish();

const alcisBuilder = new LayeredBoss("Alcis", "celestial", 9, "#E99965", "baseTrapTurret", 6.5, 5.5);
alcisBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "trapperTurret"
    }
});
alcisBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "spreadshotTurret"
    }
});
export const { output: alcis, alcisLayer1, alcisLayer2 } = alcisBuilder.finish();

const baldrBuilder = new LayeredBoss("Baldr", "celestial", 9, "#EFBC69", "baseTrapTurret", 6.5, 5.5);
baldrBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "minigunTurret"
    }
});
baldrBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "rangerTurret"
    }
});
export const { output: baldr, baldrLayer1, baldrLayer2 } = baldrBuilder.finish();

const dellingrBuilder = new LayeredBoss("Dellingr", "celestial", 9, "#BE82D1", "baseTrapTurret", 6.5, 5.5);
dellingrBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "sniperTurret"
    }
});
dellingrBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "pentaShotTurret"
    }
});
export const { output: dellingr, dellingrLayer1, dellingrLayer2 } = dellingrBuilder.finish();

const ullrBuilder = new LayeredBoss("Ullr", "celestial", 9, "#CB4969", "baseTrapTurret", 6.5, 5.5);
ullrBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "ullrLowerTurret"
    }
}, true, null, 32);
ullrBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "dualTurret"
    }
});
export const { output: ullr, ullrLayer1, ullrLayer2 } = ullrBuilder.finish();

const isisBuilder = new LayeredBoss("Isis", "celestial", 9, "#C78795", "baseTrapTurret", 6.5, 5.5);
isisBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "isisLowerTurret"
    }
});
isisBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "predatorTurret"
    }
});
export const { output: isis, isisLayer1, isisLayer2 } = isisBuilder.finish();

const nephthysBuilder = new LayeredBoss("Nephthys", "celestial", 9, "#679DB4", "baseTrapTurret", 6.5, 5.5);
nephthysBuilder.addLayer({
    gun: {
        POSITION: [4.6, 6, 1.4, 8, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.summoner, g.destroyer, { health: 1.4, damage: 1.4, resist: 1.2, density: 1.8, maxSpeed: 1.325 }]),
            TYPE: ["exorcistorDrone", { INDEPENDENT: true }], // up to devs discussion or just waiting until we see it officially to determine what this'll be
            AUTOFIRE: true,
            SYNCS_SKILLS: true
        }
    }
}, true, null, 16);
nephthysBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "rangerTurret"
    }
});
export const { output: nephthys, nephthysLayer1, nephthysLayer2 } = nephthysBuilder.finish();

const osirisBuilder = new LayeredBoss("Osiris", "celestial", 9, "#A3BF42", "baseTrapTurret", 6.5, 5.5);
osirisBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "fieldGunTurret"
    }
});
osirisBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "beekeeperTurret"
    }
});
export const { output: osiris, osirisLayer1, osirisLayer2 } = osirisBuilder.finish();

const horusBuilder = new LayeredBoss("Horus", "celestial", 9, "#8BA867", "baseTrapTurret", 6.5, 5.5);
horusBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: ["basicTurret", { INDEPENDENT: true, GUN_STAT_SCALE: { health: 1.8, damage: 1.3 } }]
    }
});
horusBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: ["basicTurret", { INDEPENDENT: true, GUN_STAT_SCALE: { health: 1.8, damage: 1.3 } }]
    }
});
export const { output: horus, horusLayer1, horusLayer2 } = horusBuilder.finish();

const anubisBuilder = new LayeredBoss("Anubis", "celestial", 9, "#D66950", "baseTrapTurret", 6.5, 5.5);
anubisBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: ["basicTurret", { INDEPENDENT: true, GUN_STAT_SCALE: { health: 1.8, damage: 1.3 } }]
    }
});
anubisBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "annihilatorTurret"
    }
});
export const { output: anubis, anubisLayer1, anubisLayer2 } = anubisBuilder.finish();

const khonsuBuilder = new LayeredBoss("Khonsu", "celestial", 9, "#D36F90", "baseTrapTurret", 6.5, 5.5);
khonsuBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "sprayerTurret"
    }
});
khonsuBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "mortarTurret"
    }
});
export const { output: khonsu, khonsuLayer1, khonsuLayer2 } = khonsuBuilder.finish();

const ptahBuilder = new LayeredBoss("Ptah", "celestial", 9, "#69A1C9", "baseTrapTurret", 6.5, 5.5);
ptahBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "ordnanceTurret"
    }
});
ptahBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "focalTurret"
    }
});
export const { output: ptah, ptahLayer1, ptahLayer2 } = ptahBuilder.finish();

// Rogue Celestials
const juliusBuilder = new LayeredBoss("Julius", "rogueCelestial", 9, "darkGrey", "baseTrapTurret", 6.5, 5.5); // ??? / Charon
juliusBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "juliusLowerTurret"
    }
});
juliusBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: [setTurretProjectileRecoil(tanks.launcherTurret, 0.82), { GUN_STAT_SCALE: { health: 1.3, damage: 1.3, maxSpeed: 0.82 } }]
    }
}, true, 6);
export const { output: julius, juliusLayer1, juliusLayer2 } = juliusBuilder.finish();

const genghisBuilder = new LayeredBoss("Genghis", "rogueCelestial", 9, "darkGrey", "baseTrapTurret", 6.5, 5.5); // Tyr
genghisBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "genghisLowerTurret"
    }
});
genghisBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: ["auto4gun", { GUN_STAT_SCALE: { speed: 1.2, maxSpeed: 0.85, health: 1.15, damage: 1.2, resist: 1.2 } }]
    }
}, true, 6);
export const { output: genghis, genghisLayer1, genghisLayer2 } = genghisBuilder.finish();

const napoleonBuilder = new LayeredBoss("Napoleon", "rogueCelestial", 9, "darkGrey", "baseTrapTurret", 6.5, 5.5); // Fiolnir
napoleonBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 180, 0],
        TYPE: "napoleonLowerTurret"
    }
});
napoleonBuilder.addLayer({
    turret: {
        POSITION: [10.5, 8, 0, null, 160, 0],
        TYPE: "napoleonUpperTurret"
    }
}, true, 6);
export const { output: napoleon, napoleonLayer1, napoleonLayer2 } = napoleonBuilder.finish();
