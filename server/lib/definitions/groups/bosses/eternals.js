import { combineStats, LayeredBoss } from "#definitions/facilitators.js";
import { base } from "#definitions/constants.js";
import * as g from "#definitions/gunvals.js";
import * as preset from "#definitions/presets.js";

export const eternal = {
    PARENT: "miniboss",
    LABEL: "Eternal",
    SKILL: [5, 9, 9, 9, 1, 0, 9, 9, 0, 0],
    VALUE: 4e6,
    SHAPE: 11,
    SIZE: 90,
    CONTROLLERS: [["minion", { orbit: 240 }]],
    BODY: {
        FOV: 1,
        HEALTH: 3000,
        SHIELD: 150,
        REGEN: base.REGEN * 0.1,
        SPEED: base.SPEED * 0.15,
        DAMAGE: 18
    },
    ON: [preset.on.retrograde_self_destruct]
};

const odinBuilder = new LayeredBoss("Odin", "eternal", 11, "teal", "baseTrapTurret", 4.5, 3.5); // formerly Ragnarok
odinBuilder.addLayer({
    gun: {
        POSITION: [2.25, 3.25, -1.6, 9, 0, null, 0],
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.summoner, g.pounder, g.destroyer, { speed: 1.25, maxSpeed: 1.25 }]),
            TYPE: ["shamanDrone", { FACING_TYPE: ["spin", { speed: 0.2 }], INDEPENDENT: true, DRAW_HEALTH: true, COLOR: "teal" }],
            AUTOFIRE: true,
            SYNCS_SKILLS: true
        }
    }
}, true, null, 18);
odinBuilder.addLayer({
    turret: {
        POSITION: [7, 8, 0, null, 160, 0],
        TYPE: "autoSmasherLauncherTurret"
    }
}, true, 5.5);
odinBuilder.addLayer({
    turret: {
        POSITION: [8, 9, 0, null, 160, 0],
        TYPE: "gunnerCruiserTurret"
    }
}, true, 4.5);
export const { output: odin, odinLayer1, odinLayer2, odinLayer3 } = odinBuilder.finish();

const kronosBuilder = new LayeredBoss("Kronos", "eternal", 11, "veryLightGrey", "baseTrapTurret", 6, 5.5);
kronosBuilder.addLayer({
    turret: {
        POSITION: [6.5, 9, 0, null, 160, 0],
        TYPE: "kronosSkimmerTurret"
    }
});
kronosBuilder.addLayer({
    turret: {
        POSITION: [6.5, 9, 0, null, 160, 0],
        TYPE: ["carrierTurret", { GUN_STAT_SCALE: g.battleship, COLOR: "mirror" }]
    }
}, true, 4);
kronosBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 160, 0],
        TYPE: ["kronosTripletTurret", { GUN_STAT_SCALE: { health: 1.15, damage: 1.1, resist: 1.3, speed: 1.1, maxSpeed: 0.9 } }]
    }
}, true, 4);
export const { output: kronos, kronosLayer1, kronosLayer2, kronosLayer3 } = kronosBuilder.finish();

const amunBuilder = new LayeredBoss("Amun", "eternal", 11, "darkGrey", "baseTrapTurret", 6, 5.5);
amunBuilder.addLayer({
    turret: {
        POSITION: [6, 9, 0, null, 160, 0],
        TYPE: "desmosTurret"
    }
});
amunBuilder.addLayer({
    turret: {
        POSITION: [7.5, 9, 0, null, 160, 0],
        TYPE: "undertowTurret"
    }
}, true, 4);
amunBuilder.addLayer({
    turret: {
        POSITION: [8.5, 9, 0, null, 160, 0],
        TYPE: "forkTurret"
    }
}, true, 4);
export const { output: amun, amunLayer1, amunLayer2, amunLayer3 } = amunBuilder.finish();
amun.ALPHA = 0.3;
