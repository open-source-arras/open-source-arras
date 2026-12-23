import { Config } from "#globals";
import { combineStats, weaponMirror, makeBird } from "#definitions/facilitators.js";
import * as g from "#definitions/gunvals.js";
import * as preset from "#definitions/presets.js";
import * as tanks from "#definitions/groups/tanks/main.js";

// Tier 2 (Level 30)
export const crossfire = {
    PARENT: "genericTank",
    LABEL: "Crossfire",
    DANGER: 6,
    BODY: tanks.sniper.BODY,
    ...preset.placeholder,
    GUNS: [
        {
            POSITION: {
                LENGTH: 17,
                WIDTH: 1.4,
                ASPECT: -9,
                X: -20,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 8,
                WIDTH: 2,
                ASPECT: -1.7,
                Y: -20,
                ANGLE: 90
            }
        },
        {
            POSITION: {
                LENGTH: 8,
                WIDTH: 2,
                ASPECT: -1.7,
                Y: 20,
                ANGLE: 270
            }
        },
        {
            POSITION: {
                LENGTH: 24,
                WIDTH: 8
            }
        }
    ],
    UPGRADES_TIER_3: [/*"dispute", "puncturer", "vigilante", "forager", "spitfire", "quickdraw"*/],
    UPGRADES_TIER_4: [/*"brushguard", "hailshot", "sheepfold"*/]
};
export const fusion = {
    PARENT: "genericTank",
    LABEL: "Fusion",
    DANGER: 6,
    TURRETS: preset.turret.assemblerHat,
    ...preset.placeholder,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 2,
                WIDTH: 12,
                X: 13
            }
        }
    ],
    UPGRADES_TIER_3: ["slugger", "nexus", "concussor", "assembler", "payload"],
    UPGRADES_TIER_4: ["kingfisher"/*, "saboteur", "scattergun"*/]
};

// Tier 3 (Level 45)
export const concussor = {
    PARENT: "genericTank",
    LABEL: "Concussor",
    DANGER: 7,
    TURRETS: preset.turret.assemblerHat,
    ...preset.placeholder,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 17,
                WIDTH: 5,
                Y: -5,
                ANGLE: -7,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.artillery]),
                TYPE: "bullet",
                LABEL: "Secondary"
            }
        }, { delayIncrement: 0.5 }),
        {
            POSITION: {
                LENGTH: 19,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 2,
                WIDTH: 12,
                X: 13
            }
        }
    ],
    UPGRADES_TIER_4: [/*"tremor", "aether", "blacksmith", "superorganism", "megaton", "caliber", "warforge", "flak", "siegecraft", "parabola", "autoConcussor"*/]
};
export const kingfisher = makeBird(fusion, "Kingfisher");
export const nexus = {
    PARENT: "genericTank",
    LABEL: "Nexus",
    DANGER: 7,
    TURRETS: preset.turret.doubleAssemblerHat,
    ...preset.placeholder,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 12,
                X: 12
            }
        }
    ],
    UPGRADES_TIER_4: [/*"rasengan", "proliferator", "aether", "disintegrator", "bricklayer"*/]
};
export const payload = {
    PARENT: "genericTank",
    LABEL: "Payload",
    DANGER: 7,
    TURRETS: preset.turret.assemblerHat,
    ...preset.placeholder,
    GUNS: [
        {
            POSITION: {
                LENGTH: 19.2,
                WIDTH: 13,
                ASPECT: 0.7
            }
        },
        {
            POSITION: {
                LENGTH: 17,
                WIDTH: 13
            }
        },
        {
            POSITION: {
                LENGTH: 2,
                WIDTH: 13,
                X: 13
            }
        }
    ],
    UPGRADES_TIER_4: [/*"proliferator", "swooper", "maelstrom", "hornet", "ouroboros", "caliber", "skybreaker", "amplifier", "behemoth", "tossup", "autoPayload", "injector", "primordial", "boulder"*/]
};
export const slugger = {
    PARENT: "genericTank",
    LABEL: "Slugger",
    DANGER: 7,
    TURRETS: preset.turret.assemblerHat,
    ...preset.placeholder,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 14
            }
        },
        {
            POSITION: {
                LENGTH: 2,
                WIDTH: 14,
                X: 13
            }
        }
    ],
    UPGRADES_TIER_4: [/*"dominion", "disintegrator", "organizer", "connector", "doomsday", "chimera", "piledriver", "poltergeist", "megaton", "autoSlugger", "boulder"*/]
};

// Existing Upgrade Management
import enable_missing_tanks from "#definitions/groups/tanks/armsRace.js";
if (enable_missing_tanks && Config.arms_race) {
    tanks.pounder.UPGRADES_TIER_2.push("fusion");
    tanks.sniper.UPGRADES_TIER_2.push("crossfire");
}
