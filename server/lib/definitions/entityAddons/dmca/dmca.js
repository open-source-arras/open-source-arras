import { warn } from "#utils";

const dmca_censor_name = [
    "annihilator",
    "assassin",
    "auto3",
    "auto5",
    "autoGunner",
    "autoSmasher",
    "autoTrapper",
    "battleship",
    "booster",
    "destroyer",
    "factory",
    "fighter",
    "flankGuard",
    "gunner",
    "gunnerTrapper",
    "hunter",
    "hybrid",
    "landmine",
    "machineGun",
    "manager",
    "megaTrapper",
    "necromancer",
    "octoTank",
    "overlord",
    "overseer",
    "overtrapper",
    "pentaShot",
    "predator",
    "ranger",
    "rocketeer",
    "skimmer",
    "smasher",
    "sniper",
    "spike",
    "sprayer",
    "spreadshot",
    "stalker",
    "streamliner",
    "trapper",
    "triAngle",
    "triTrapper",
    "tripleShot",
    "tripleTwin",
    "triplet",
    "twin",
    "undercoverCop"
];

const dmca_censor_design = [
    "annihilator",
    "auto3",
    "auto5",
    "autoGunner",
    "autoTrapper",
    "basic",
    "battleship",
    "booster",
    "destroyer",
    "director",
    "doubleTwin",
    "fighter",
    "gunner",
    "gunnerTrapper",
    "hunter",
    "hybrid",
    "landmine",
    "machineGun",
    "manager",
    "megaTrapper",
    "octoTank",
    "overlord",
    "overseer",
    "overtrapper",
    "pentaShot",
    "predator",
    "ranger",
    "rocketeer",
    "skimmer",
    "smasher",
    "sniper",
    "spike",
    "sprayer",
    "spreadshot",
    "stalker",
    "streamliner",
    "trapper",
    "triAngle",
    "triTrapper",
    "tripleTwin",
    "triplet",
    "twin",
    "undercoverCop",
    "underseer"
];

export default function entityAddonInit({ definitionMap }) {
    for (const type of dmca_censor_name) {
        const definition = definitionMap.get(type);
        if (definition) {
            definition.DMCA_CENSOR_NAME = true;
        } else {
            warn(`couldnt dmca censor name for: ${type}`);
        }
    };

    for (const type of dmca_censor_design) {
        const definition = definitionMap.get(type);
        if (definition) {
            definition.DMCA_CENSOR_DESIGN = true;
        } else {
            warn(`couldnt dmca censor design for: ${type}`);
        }
    };
}
