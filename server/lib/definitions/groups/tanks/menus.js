import { combineStats, makeMenu, removeUpgrades } from "../../facilitators.js";
import { base } from "../../constants.js";
import * as g from "../../gunvals.js";
import { Config } from "../../../../loaders/global.js";

let dreadnought = "dreadnought_dreadsV2";
if (Config.classic_food) {
    dreadnought = "dreadnought_dreadsV1";
};

// Set the below variable to true to enable OSA-specific fixes and adjustments to the menus.
const better_menus = false;

// Set the below variable to true to enable the Retrograde menu in Retrograde.
// This will replace the Daily Tank if one is set!
const enable_retrograde_menu = false;

// Menus
export const menu_special = makeMenu("Special Menu", {
    upgrades: [
        Config.spawn_class,
        //"menu_gameAdmin",
        "eggGenerator",
        "menu_specialTanks",
        "menu_bosses",
        "menu_nostalgia",
        "menu_scrapped",
        "menu_memes",
        dreadnought,
        "menu_shinyMember",
        "menu_addons"
    ]
});

// Moderation/Testing Menus
export const menu_gameAdmin = makeMenu("Game Admin Menu", {
    upgrades: [
        Config.spawn_class,
        "menu_gameMod",
        "spectator",
        "guillotine",
        "banHammer"
        //"menu_nostalgia",
        //"menu_scrapped"
    ]
});
export const menu_gameMod = makeMenu("Game Mod Menu", {
    upgrades: [
        Config.spawn_class,
        "menu_betaTester",
        "spectator",
        "guillotine"
        //"menu_nostalgia",
        //"menu_scrapped"
    ]
});
export const menu_betaTester = makeMenu("Beta Tester Menu", {
    upgrades: [
        Config.spawn_class,
        //"spectator",
        "menu_tankChanges"
        //"menu_nostalgia",
        //"menu_scrapped"
    ]
});
export const menu_tankChanges = makeMenu("Tank Changes Menu", {
    upgrades: [
        "menu_betaTester",
        Config.spawn_class,

        "coil",
        "duplicator"
    ]
});

// Special Tanks Menu
export const menu_specialTanks = makeMenu("Special Tanks Menu", {
    upgrades: [
        //"menu_healers",
        "menu_dominators",
        "menu_sanctuaries",
        "arenaCloser",
        "bacteria",
        "literallyAMachineGun",
        "manager_special",
        "mothership",
        "flagship",
        "turkey",
        //"developer",
        "undercoverCop"
    ]
});
export const menu_healers = makeMenu("Healer Menu", {
    upgrades: [
        "healer",
        "medic",
        "ambulance",
        "surgeon",
        "paramedic",
        "physician",
        "doctor",
        "smasher",
        "underseer"
    ],
    guns: [
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 10,
                ASPECT: -1.4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic]),
                TYPE: ["bullet", {
                    TURRETS: [
                        {
                            POSITION: {
                                SIZE: 13,
                                ARC: 360,
                                LAYER: 1
                            },
                            TYPE: "healerHat"
                        }
                    ]
                }],
                NO_LIMITATIONS: true
            }
        }
    ],
    turrets: [
        {
            TYPE: "healerHat",
            POSITION: {
                SIZE: 13,
                LAYER: 1
            }
        }
    ]
});
export const menu_dominators = makeMenu("Dominator Menu", {
    upgrades: [
        "menu_specialTanks",
        "dominator",
        "destroyerDominator",
        "gunnerDominator",
        "trapperDominator",
        //"destroyerDominator_AR",
        //"gunnerDominator_AR",
        //"trapperDominator_AR",
        "antiTankMachineGun",
        "baseProtector",
        "baseProtector_diep"
    ]
});
export const menu_sanctuaries = makeMenu("Sanctuary Tier Menu", {
    upgrades: [
        "menu_specialTanks",
        "sanctuaryTier1",
        "sanctuaryTier2",
        "sanctuaryTier3",
        "sanctuaryTier4",
        "sanctuaryTier5",
        "sanctuaryTier6"
    ]
});

// Bosses Menu
export const menu_bosses = makeMenu("Bosses Menu", {
    upgrades: [
        "elite",
        "nester",
        "rogue",
        "mystical",
        "terrestrial",
        "celestial",
        "diep"
    ].map((x) => `menu_${x}Bosses`)
});
export const menu_sentries = makeMenu("Sentries Menu", {
    color: "pink",
    upgrades: [
        "sentryGun",
        "sentrySwarm",
        "sentryTrap",
        "sentinelGun",
        "sentinelSwarm",
        "sentinelTrap",
        "shinySentryGun",
        "shinySentrySwarm",
        "shinySentryTrap",
        "sentinelLauncher",
        "sentinelCrossbow",
        "sentinelMinigun"
    ]
});
export const menu_eliteBosses = makeMenu("Elite Bosses Menu", {
    color: "pink",
    upgrades: [
        "eliteDestroyer",
        "eliteGunner",
        "eliteSprayer",
        "eliteBattleship",
        "eliteSpawner",
        "eliteTrapGuard",
        "eliteSpinner",
        "eliteSkimmer",
        "legionaryCrasher",
        "destroyerLegion",
        "gunnerLegion",
        "sprayerLegion",
        "battleshipLegion",
        "spawnerLegion"
    ]
});
export const menu_nesterBosses = makeMenu("Nester Bosses Menu", {
    color: "purple",
    upgrades: [
        "nestKeeper",
        "nestWarden",
        "nestGuardian"
    ]
});
export const menu_rogueBosses = makeMenu("Rogue Bosses Menu", {
    color: "darkGrey",
    upgrades: [
        "roguePalisade",
        "rogueArmada"
    ]
});
export const menu_mysticalBosses = makeMenu("Mystical Bosses Menu", {
    color: "rainbow",
    upgrades: [
        "sorcerer",
        "summoner",
        "enchantress",
        "exorcistor",
        "shaman"
    ]
});
export const menu_terrestrialBosses = makeMenu("Terrestrial Bosses Menu", {
    color: "veryLightGrey",
    upgrades: [
        "ares",
        "gersemi",
        "ezekiel",
        "eris",
        "selene"
    ]
});
export const menu_celestialBosses = makeMenu("Celestial Bosses Menu", {
    color: "pureBlack",
    upgrades: [
        "paladin",
        "freyja",
        "zaphkiel",
        "nyx",
        "theia",
        "atlas",
        "rhea",
        "hyperion",
        "aether",
        "styx",
        "eros",
        "tethys",
        "iapetus",
        "apollo",
        "hera",
        "sif",
        "freyr",
        "tyr",
        "hjordis",
        "vor",
        "alcis",
        "baldr",
        "dellingr",
        "ullr",
        "isis",
        "nephthys",
        "osiris",
        "horus",
        "anubis",
        "khonsu",
        "ptah",
        "odin",
        "kronos",
        "amun",
        "julius",
        "genghis",
        "napoleon"
    ]
});
export const menu_diepBosses = makeMenu("Diep Bosses Menu", {
    color: "flashBlueRed",
    upgrades: [
        //"defender",
        //"guardian",
        //"fallenBooster",
        //"fallenOverlord"
    ].map((x) => `${x}_diep`)
});
export const menu_devBosses = makeMenu("Dev Bosses Menu", {
    color: "lime",
    shape: 4,
    upgrades: [
        "AEMKShipBoss",
        "dogeiscutBoss",
        "taureonBoss",
        "tgsBoss",
        "toothlessBoss",
        "zyrafaqBoss",
        "menu_retiredDevBosses"
    ]
});
export const menu_retiredDevBosses = makeMenu("Retired Dev Bosses Menu", {
    boxLabel: "Retired",
    boxColor: "pureBlack",
    color: "pureBlack",
    shape: 4,
    upgrades: [
        "frostBoss",
        "helenaBoss",
        "trplnrBoss"
    ]
});

// Nostalgia/Scrapped Menus
export const menu_nostalgia = makeMenu("Nostalgia Menu", {
    upgrades: [
        "oldSpreadshot",
        "oldBentBoomer",
        "quadBuilder",
        "quintuplet",
        "vulcan",
        "sniper3",
        "weirdSpike",
        "master",
        "oldCommander",
        "blunderbuss",
        "oldRimfire",
        "oldArmsman"
    ]
});
export const menu_scrapped = makeMenu("Scrapped Menu", {
    upgrades: [
        "menu_scrapped2",
        "rocketeer",
        "crowbar",
        "peashooter",
        "autoTrapper",
        "megaTrapper",
        "railgun",
        "megaSpawner",
        "badDreadnought"
    ]
});
export const menu_scrapped2 = makeMenu("Scrapped Menu 2", {
    upgrades: [
        "menu_gameMod",
        "menu_scrapped",
        "mender",
        //"infestor",
        "prodigy",
        "spawnerdrive",
        "rimfire",
        "productionist",
        "vulture"
    ]
});

// Memes/Miscellaneous
export const menu_memes = makeMenu("Memes", {
    upgrades: [
        "menu_diep",
        "menu_adminTanks",
        "menu_misc",
        "menu_digdig"
    ]
});
export const menu_diep = makeMenu("Diep Tanks", {
    upgrades: [
        "menu_diep2"
        //"tank_diep"
    ]
});
export const menu_diep2 = makeMenu("Diep2 Menu", {
    upgrades: [
        "blaster",
        "gatlingGun",
        "machineFlank",
        "rifle_old",
        "buttbuttin",
        "blower",
        "quadTwin",
        "tornado_AR",
        "subverter",
        "battery",
        "deathStar",
        "bonker",
        "protector",
        "doubleTrapGuard"
    ]
});
export const menu_adminTanks = makeMenu("Admin Tanks", {
    upgrades: [
        "developer",
        "cxATMG",
        "damoclone",
        "machineShot",
        "fat456",
        "wifeBeater",
        "literallyATank",
        "cocogoat",
        "aeolus"
    ]
});
export const menu_misc = makeMenu("Misc", {
    upgrades: [
        "theAmalgamation",
        "theConglomerate",
        "schoolShooter",
        "average4tdmScore",
        "averageL39Hunt",
        "tracker3",
        "meOnMyWayToDoYourMom",
        "meDoingYourMom",
        "rapture",
        "bigBalls",
        "tetraGunner",
        "worstTank",
        "unknownClass",
        "quadCyclone",
        "beeman",
        "heptaAutoBasic",
        "alas"
    ]
});
export const menu_digdig = makeMenu("DigDig", {
    upgrades: [
        "digDigSmile",
        "digDigSmile_kirk",
        "digDigFrown",
        "digDigFrown_kirk"
    ]
});

// Shiny Member Menu
export const menu_shinyMember = makeMenu("Shiny Member Menu", {
    upgrades: [
        "eggGenerator",
        "menu_specialTanks",
        "menu_bosses",
        "menu_nostalgia",
        "menu_scrapped",
        "menu_diep",
        dreadnought,
        "tracker3",
        "meOnMyWayToDoYourMom",
        "meDoingYourMom",
        "rapture",
        "bigBalls",
        "tetraGunner",
        "worstTank",
        "machineShot"
    ]
});
export const menu_youtuber = {
    PARENT: "menu_shinyMember",
    LABEL: "YouTuber",
    COLOR: "#FF0000",
    BODY: {
        SPEED: 20,
        HEALTH: 1e6,
        DAMAGE: 10,
        SHIELD: 1e4,
        REGEN: 10,
        FOV: base.FOV * 3
    },
    PROPS: [
        {
            TYPE: ["triangleHat", { COLOR: "pureWhite" }],
            POSITION: {
                SIZE: 6,
                LAYER: 1,
                ANGLE: 0
            },
            FORCE_ANGLE: true
        }
    ],
    GUNS: [
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8,
                ASPECT: 1
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic]),
                TYPE: ["bullet", { COLOR: "#FFFFFF" }]
            }
        }
    ]
};

// Retrograde Menus
export const menu_retrograde = makeMenu("Retrograde", {
    upgrades: [
        "menu_diep",
        "menu_digdig",
        "menu_celestialBosses",
        "menu_eliteBosses",
        "menu_mysticalBosses",
        "menu_nostalgia",
        "menu_scrapped",
        "menu_miscRetrograde"
    ]
});
export const menu_miscRetrograde = makeMenu("Misc Retrograde", {
    upgrades: [
        "tracker3",
        "tetraGunner",
        "worstTank"
    ]
});
if (Config.retrograde && enable_retrograde_menu) {
    Config.daily_tank = {
        tank: "menu_retrograde",
        tier: 3,
        ads: false
    };
};

// Dynamic Addon Menu + OSA fixes
export const menu_addons = makeMenu("Addons Menu", {
    tooltip: "Content that is (usually) not part of Open Source Arras but was added by someone else.",
    boxColor: "rainbow",
    upgrades: [
        "menu_youtuber",
        "menu_gameAdmin",
        "menu_devBosses",
        "menu_testing",
        "menu_armsRace",
        "menu_sentries",
        "bob"
    ]
});
export const menu_armsRace = makeMenu("Special AR Tanks", {
    tooltip: "Contains arms race tanks that have been removed, edited or changed or got a redesign.\nAnd the aspected minigun used for generating bird tanks",
    boxColor: "black",
    upgrades: [
        "menu_editedArmsRace",
        "menu_removedArmsRace",
        "menu_changedArmsRace",
        "minigunAspected"
    ]
});
export const menu_editedArmsRace = makeMenu("Edited AR Tanks",
    {
        boxLabel: "Edited AR",
        upgrades: ["oldBand", "oldHewnTriple"]
    }
);

export const menu_changedArmsRace = makeMenu("Old AR Tank Designs",
    {
        boxLabel: "Old AR",
        upgrades: [/*"oldDustStorm", "oldGrazer",*/"oldRattler"]
    }
);

export const menu_removedArmsRace = makeMenu("Removed AR Tanks",
    {
        boxLabel: "Unused AR",
        upgrades: ["aeronaut", "autoProdigy", "duster", "shikra", "virago"]
    }
);


if (better_menus) {
    removeUpgrades("menu_nostalgia", 0, ["quintuplet", "vulcan", "sniper3", "oldArmsman"]);
    removeUpgrades("menu_scrapped", 0, ["menu_scrapped2", "rocketeer", "crowbar", "peashooter", "megaTrapper", "railgun", "megaSpawner"]);

    menu_bosses.UPGRADES_TIER_0.push("menu_devBosses", "menu_sentries", "bob");
    menu_nostalgia.UPGRADES_TIER_0.push(...menu_armsRace.UPGRADES_TIER_0);
    menu_scrapped.UPGRADES_TIER_0.push("mender");
};
