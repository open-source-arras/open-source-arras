import { combineStats, LayeredBoss, makeMenu, setTurretProjectileRecoil } from "#definitions/facilitators.js";
import { base } from "#definitions/constants.js";
import * as g from "#definitions/gunvals.js";
import * as preset from "#definitions/presets.js";
import * as tanks from "#definitions/groups/tanks/main.js";
import * as turrets from "#definitions/groups/turrets.js";

export const terrestrial = {
    PARENT: "miniboss",
    LABEL: "Terrestrial",
    SKILL: [6, 9, 9, 9, 1, 9, 9, 9, 4, 0],
    VALUE: 5e5,
    SHAPE: 7,
    SIZE: 35,
    CONTROLLERS: [["minion", { turnwiserange: 360 }]],
    BODY: {
        FOV: 1,
        HEALTH: 1000,
        SHIELD: 50,
        REGEN: base.REGEN * 0.3,
        SPEED: base.SPEED * 0.7,
        DAMAGE: 9
    },
    ON: [preset.on.retrograde_self_destruct]
};

export const menu_terrestrials = makeMenu("Terrestrials", {
    upgrades: [
        "ares",
        "gersemi",
        "ezekiel",
        "eris",
        "selene"
    ],
    color: "orange",
    boxColor: "orange",
    shape: 7.5
});

const aresBuilder = new LayeredBoss("Ares", "terrestrial", 7, "purple", "terrestrialTrapTurret", 7, 5.5);
aresBuilder.addLayer({
    gun: {
        POSITION: [3.75, 7, 1.2, 8, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.summoner, g.destroyer, { health: 1.2, damage: 1.1, resist: 1.1, density: 1.5, maxSpeed: 1.25 }]),
            TYPE: ["exorcistorDrone", { INDEPENDENT: true }],
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true
        }
    }
}, false, null, 18);
aresBuilder.addLayer({
    turret: {
        POSITION: [10, 8.5, 0, null, 160, 0],
        TYPE: ["protoSwarmerTurret", { INDEPENDENT: true }]
    }
}, true, 6.5);
export const { output: ares, aresLayer1, aresLayer2 } = aresBuilder.finish();

const gersemiBuilder = new LayeredBoss("Gersemi", "terrestrial", 7, "aqua", "terrestrialTrapTurret", 7, 5.5);
gersemiBuilder.addLayer({
    turret: {
        POSITION: [9, 8, 0, null, 160, 0],
        TYPE: ["swarmTurret", { INDEPENDENT: true, GUN_STAT_SCALE: { health: 1.7, damage: 1.2 } }]
    }
});
gersemiBuilder.addLayer({
    turret: {
        POSITION: [9.5, 7.5, 0, null, 160, 0],
        TYPE: ["basicTurret", { INDEPENDENT: true, GUN_STAT_SCALE: { health: 1.8, damage: 1.3 } }]
    }
}, true, 6.5);
export const { output: gersemi, gersemiLayer1, gersemiLayer2 } = gersemiBuilder.finish();

const ezekielBuilder = new LayeredBoss("Ezekiel", "terrestrial", 7, "orange", "terrestrialTrapTurret", 7, 5.5);
ezekielBuilder.addLayer({
    gun: {
        POSITION: [3.75, 7, 1.2, 8, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.summoner, g.destroyer, { health: 1.2, damage: 1.1, resist: 1.1, density: 1.5, maxSpeed: 1.25 }]),
            TYPE: ["enchantressDrone", { COLOR: "orange", INDEPENDENT: true }],
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true
        }
    }
}, true, null, 18);
ezekielBuilder.addLayer({
    turret: {
        POSITION: [10, 7.5, 0, null, 160, 0],
        TYPE: [setTurretProjectileRecoil(tanks.skimmerTurret, 0.5), { COLOR: "grey", INDEPENDENT: true, GUN_STAT_SCALE: { maxSpeed: 0.5 } }]
    }
}, true, 6.5);
export const { output: ezekiel, ezekielLayer1, ezekielLayer2 } = ezekielBuilder.finish();

const erisBuilder = new LayeredBoss("Eris", "terrestrial", 7, "pink", "terrestrialTrapTurret", 7, 5.5);
erisBuilder.addLayer({
    gun: {
        POSITION: [3.75, 7, 1.2, 8, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.minion, { size: 0.7, maxSpeed: 0.85, damage: 0.8 }]),
            TYPE: ["minion", { INDEPENDENT: true, COLOR: "pink" }],
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true
        }
    }
}, false, null, 14);
erisBuilder.addLayer({
    turret: {
        POSITION: [10, 8.5, 0, null, 160, 0],
        TYPE: [setTurretProjectileRecoil(turrets.rocketeerTurret, 0.43), { INDEPENDENT: true, GUN_STAT_SCALE: { maxSpeed: 0.43 } }]
    }
}, true, 6.5);
export const { output: eris, erisLayer1, erisLayer2 } = erisBuilder.finish();

const seleneBuilder = new LayeredBoss("Selene", "terrestrial", 7, "gold", "terrestrialTrapTurret", 7, 5.5);
seleneBuilder.addLayer({
    gun: {
        POSITION: [3.75, 7, 1.2, 8, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.summoner, g.destroyer, { health: 1.2, damage: 1.1, resist: 1.1, density: 1.5, maxSpeed: 1.25 }]),
            TYPE: ["summonerDrone", { COLOR: "gold", INDEPENDENT: true }],
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true
        }
    }
}, true, null, 18);
seleneBuilder.addLayer({
    turret: {
        POSITION: [10, 7.5, 0, null, 160, 0],
        TYPE: ["hyperTwisterTurret", { COLOR: "grey", INDEPENDENT: true }]
    }
}, true, 6.5);
export const { output: selene, seleneLayer1, seleneLayer2 } = seleneBuilder.finish();
