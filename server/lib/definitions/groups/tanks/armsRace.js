import { combineStats, removeUpgrades, makeAuto, makeBattle, makeBird, makeCap, makeDrive, makeFlank, makeFore, makeGuard, makeGunner, makeOver, makeRadialAuto, makeStorm, makeVortex, weaponArray, weaponMirror, weaponStack } from "../../facilitators.js";
import { base, statnames } from "../../constants.js";
import { Config } from "#globals";
import { makeBomber, makeDope } from "../../facilitators.js";
import * as g from "../../gunvals.js";
import * as preset from "../../presets.js";
import * as tanks from "../../groups/tanks/main.js";
import * as retrograde from "../../groups/tanks/retrograde.js";
import * as generics from "../../groups/generics.js";
import * as projectiles from "../../groups/projectiles.js";
import * as turrets from "../../groups/turrets.js";
import { key } from "#utils";


export const makeAutoPresets = {
    mega: {
        type: turrets.megaAutoTurret, size: 12
    },
    ultra: {
        type: turrets.ultraAutoTurret, size: 14
    },
    triple: {
        size: 6.5, x: 5.2, angle: 0, total: 3
    },
    tripleMega: {
        type: turrets.megaAutoTurret, size: 7.5, x: 5.5, angle: 0, total: 3
    },
    tripleUltra: {
        type: turrets.ultraAutoTurret, size: 8.5, x: 5.8, angle: 0, total: 3
    },
    penta: {
        size: 5.2, x: 6.5, angle: 0, total: 5
    },
    pentaMega: {
        type: turrets.megaAutoTurret, size: 5.7, x: 6.9, angle: 0, total: 5
    },
    pentaUltra: {
        type: turrets.ultraAutoTurret, size: 6.2, x: 7.3, angle: 0, total: 5
    },
    hepta: {
        size: 4, x: 6.5, angle: 0, total: 7
    },
    heptaMega: {
        type: turrets.megaAutoTurret, size: 4.25, x: 7, angle: 0, total: 7
    },
    heptaUltra: {
        type: turrets.ultraAutoTurret, size: 4.5, x: 7.5, angle: 0, total: 7
    },
    drive: {
        type: turrets.driveAutoTurret, clearTurrets: true, size: 9
    },
    driveMega: {
        type: turrets.driveMegaAutoTurret, clearTurrets: true, size: 11
    },
    driveTriple: {
        type: turrets.driveAutoTurret, clearTurrets: true, size: 6.5, x: 5.2, angle: 0, total: 3
    },
    storm: {
        type: turrets.stormAutoTurret, clearTurrets: true, size: 9
    },
    swarmdrive: {
        type: turrets.swarmdriveAutoTurret, clearTurrets: true, size: 8
    }
};

// Set the below variable to true to enable tanks that would otherwise be inaccessible in Arms Race.
// This will also enable the Better Arms Race addon if it is present.
const enable_missing_tanks = true;

// Set the below variable to true to fix naming errors.
const fix_names = true;

// Set the variable below to true to fix upgrade orders.
const fix_upgrades = true;

// Tier 2 (Level 30)
export const diesel = {
    PARENT: "genericTank",
    LABEL: "Diesel",
    DANGER: 6,
    GUNS: [
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 12,
                ASPECT: 1.6,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.diesel]),
                TYPE: "bullet"
            }
        }
    ],
    UPGRADES_TIER_3: ["jalopy", "machineGunner"/*, "dieselTrapper"*/, "polluter", "autoDiesel", "foamer"],
    UPGRADES_TIER_4: [/*"gizmo"*/]
};
export const directordrive = makeDrive(tanks.director).output;
directordrive.UPGRADES_TIER_3 = ["directorstorm", "overdrive", "cruiserdrive", "underdrive", "spawnerdrive", "autoDirectordrive", "honchodrive", "doperdrive"];
directordrive.UPGRADES_TIER_4 = ["managerdrive"];
export const doper = {
    PARENT: "genericTank",
    LABEL: "Doper",
    DANGER: 6,
    STAT_NAMES: statnames.drone,
    BODY: tanks.director.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 11,
                ASPECT: 1.3,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.doper]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 6,
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8
            }
        }
    ],
    UPGRADES_TIER_3: ["brisker", "dopeseer", "mosey", "overdose", "issuer", "junkie", "doperdrive", "autoDoper"],
    UPGRADES_TIER_4: ["controller"]
};
export const honcho = {
    PARENT: "genericTank",
    LABEL: "Honcho",
    DANGER: 6,
    STAT_NAMES: statnames.drone,
    BODY: tanks.director.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 11,
                WIDTH: 14,
                ASPECT: 1.3,
                X: 2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.honcho]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 3,
                WAIT_TO_CYCLE: true
            }
        }
    ],
    UPGRADES_TIER_3: ["foreman", "baltimore", "foundry", "bigCheese", "autoHoncho", "honchodrive", "junkie"],
    UPGRADES_TIER_4: ["minister"]
};
export const machineTrapper = {
    PARENT: "genericTank",
    LABEL: "Machine Trapper",
    DANGER: 6,
    STAT_NAMES: statnames.trap,
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 9,
                ASPECT: 1.4
            }
        },
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 13,
                ASPECT: 1.3,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trapSpray, g.machineGun, { size: 2 / 3, spray: 5 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ],
    UPGRADES_TIER_3: [/*"dieselTrapper", */"barricade", "equalizer"/*, "machineGuard", "encircler", "machineMech"*/, "triMachine", "expeller", "autoMachineTrapper", "deviation", "frother"],
    UPGRADES_TIER_4: [/*"machineMegaTrapper"*/]
};
export const mech = {
    PARENT: "genericTank",
    LABEL: "Mech",
    DANGER: 6,
    STAT_NAMES: statnames.trap,
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 8
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 11
            }
        },
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 7,
                ASPECT: 1.7,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "autoTrap",
                STAT_CALCULATOR: "trap"
            }
        }
    ],
    UPGRADES_TIER_3: ["engineer"/*, "triMech", "machineMech", "mechGuard", "operator"*/, "cog", "cobbler", "autoMech"],
    UPGRADES_TIER_4: [/*"propper", "technician"*/]
};
export const pen = {
    PARENT: "genericTank",
    LABEL: "Pen",
    DANGER: 6,
    STAT_NAMES: statnames.trap,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pen]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 13
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ],
    UPGRADES_TIER_3: [/*"stall", "triPen", "encircler", "incarcerator", "operator", "cockatiel", */"hutch", "interner", "autoPen"],
    UPGRADES_TIER_4: [/*"fortifier", "sty"*/]
};
export const wark = {
    PARENT: "genericTank",
    LABEL: "Wark",
    STAT_NAMES: statnames.trap,
    DANGER: 6,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 8,
                Y: 5.5,
                ANGLE: 5
            }
        },
        {
            POSITION: {
                LENGTH: 3.25,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 14,
                Y: 5.5,
                ANGLE: 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.twin]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ], { delayIncrement: 0.5 }),
    UPGRADES_TIER_3: ["warkwark", "waarrk", "equalizer", "hexaTrapper", "hutch", "cog", "expeller", "bulwark", "coalesce", "autoWark"]
};

// just used for birds, only directly accessible through menu_armsRace
export const minigunAspected = {
    PARENT: "genericTank",
    LABEL: "Minigun (Aspected)",
    DANGER: 6,
    BODY: tanks.minigun.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 7,
                ASPECT: -1.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minigun]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 7.5,
                ASPECT: -1.5,
                DELAY: 1 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minigun, { size: 7 / 7.5 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8,
                ASPECT: -1.5,
                DELAY: 2 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minigun, { size: 7 / 8 }]),
                TYPE: "bullet"
            }
        }
    ]
};

// Tier 3 (Level 45)
export const autoArtillery = makeAuto(tanks.artillery);
export const megaAutoArtillery = makeAuto(tanks.artillery, "Mega Auto-Artillery", makeAutoPresets.mega);
export const tripleAutoArtillery = makeAuto(tanks.artillery, "Triple Auto-Artillery", makeAutoPresets.triple);
autoArtillery.UPGRADES_TIER_4 = ["megaAutoArtillery", "tripleAutoArtillery"];
export const autoAssassin = makeAuto(tanks.assassin);
export const megaAutoAssassin = makeAuto(tanks.assassin, "Mega Auto-Assassin", makeAutoPresets.mega);
export const tripleAutoAssassin = makeAuto(tanks.assassin, "Triple Auto-Assassin", makeAutoPresets.triple);
autoAssassin.UPGRADES_TIER_4 = ["megaAutoAssassin", "tripleAutoAssassin"];
export const autoAuto3 = makeAuto(tanks.auto3);
export const megaAutoAuto3 = makeAuto(tanks.auto3, "Mega Auto-Auto3", makeAutoPresets.mega);
export const tripleAutoAuto3 = makeAuto(tanks.auto3, "Triple Auto-Auto3", makeAutoPresets.triple);
autoAuto3.UPGRADES_TIER_4 = ["megaAutoAuto3", "tripleAutoAuto3"];
export const autoBuilder = makeAuto(tanks.builder);
export const megaAutoBuilder = makeAuto(tanks.builder, "Mega Auto-Builder", makeAutoPresets.mega);
export const tripleAutoBuilder = makeAuto(tanks.builder, "Triple Auto-Builder", makeAutoPresets.triple);
autoBuilder.UPGRADES_TIER_4 = ["megaAutoBuilder", "tripleAutoBuilder"];
export const autoCruiser = makeAuto(tanks.cruiser);
export const megaAutoCruiser = makeAuto(tanks.cruiser, "Mega Auto-Cruiser", makeAutoPresets.mega);
export const tripleAutoCruiser = makeAuto(tanks.cruiser, "Triple Auto-Cruiser", makeAutoPresets.triple);
autoCruiser.UPGRADES_TIER_4 = ["megaAutoCruiser", "tripleAutoCruiser"];
export const autoDestroyer = makeAuto(tanks.destroyer);
export const megaAutoDestroyer = makeAuto(tanks.destroyer, "Mega Auto-Destroyer", makeAutoPresets.mega);
export const tripleAutoDestroyer = makeAuto(tanks.destroyer, "Triple Auto-Destroyer", makeAutoPresets.triple);
autoDestroyer.UPGRADES_TIER_4 = ["megaAutoDestroyer", "tripleAutoDestroyer"];
export const autoDiesel = makeAuto(diesel);
export const megaAutoDiesel = makeAuto(diesel, "Mega Auto-Diesel", makeAutoPresets.mega);
export const tripleAutoDiesel = makeAuto(diesel, "Triple Auto-Diesel", makeAutoPresets.triple);
autoDiesel.UPGRADES_TIER_4 = ["megaAutoDiesel", "tripleAutoDiesel"];
export const autoDoper = makeAuto(doper);
export const megaAutoDoper = makeAuto(doper, "Mega Auto-Doper", makeAutoPresets.mega);
export const tripleAutoDoper = makeAuto(doper, "Triple Auto-Doper", makeAutoPresets.triple);
autoDoper.UPGRADES_TIER_4 = ["megaAutoDoper", "tripleAutoDoper"];
export const autoGunner = makeAuto(tanks.gunner);
export const megaAutoGunner = makeAuto(tanks.gunner, "Mega Auto-Gunner", makeAutoPresets.mega);
export const tripleAutoGunner = makeAuto(tanks.gunner, "Triple Auto-Gunner", makeAutoPresets.triple);
autoGunner.UPGRADES_TIER_4 = ["megaAutoGunner", "tripleAutoGunner"];
export const autoHexaTank = makeAuto(tanks.hexaTank);
export const megaAutoHexaTank = makeAuto(tanks.hexaTank, "Mega Auto-Hexa Tank", makeAutoPresets.mega);
export const tripleAutoHexaTank = makeAuto(tanks.hexaTank, "Triple Auto-Hexa Tank", makeAutoPresets.triple);
autoHexaTank.UPGRADES_TIER_4 = ["megaAutoHexaTank", "tripleAutoHexaTank"];
export const autoHoncho = makeAuto(honcho);
export const megaAutoHoncho = makeAuto(honcho, "Mega Auto-Honcho", makeAutoPresets.mega);
export const tripleAutoHoncho = makeAuto(honcho, "Triple Auto-Honcho", makeAutoPresets.triple);
autoHoncho.UPGRADES_TIER_4 = ["megaAutoHoncho", "tripleAutoHoncho"];
export const autoHunter = makeAuto(tanks.hunter);
export const megaAutoHunter = makeAuto(tanks.hunter, "Mega Auto-Hunter", makeAutoPresets.mega);
export const tripleAutoHunter = makeAuto(tanks.hunter, "Triple Auto-Hunter", makeAutoPresets.triple);
autoHunter.UPGRADES_TIER_4 = ["megaAutoHunter", "tripleAutoHunter"];
export const autoLauncher = makeAuto(tanks.launcher);
export const megaAutoLauncher = makeAuto(tanks.launcher, "Mega Auto-Launcher", makeAutoPresets.mega);
export const tripleAutoLauncher = makeAuto(tanks.launcher, "Triple Auto-Launcher", makeAutoPresets.triple);
autoLauncher.UPGRADES_TIER_4 = ["megaAutoLauncher", "tripleAutoLauncher"];
export const autoMachineTrapper = makeAuto(machineTrapper);
export const megaAutoMachineTrapper = makeAuto(machineTrapper, "Mega Auto-Machine Trapper", makeAutoPresets.mega);
export const tripleAutoMachineTrapper = makeAuto(machineTrapper, "Triple Auto-Machine Trapper", makeAutoPresets.triple);
autoMachineTrapper.UPGRADES_TIER_4 = ["megaAutoMachineTrapper", "tripleAutoMachineTrapper"];
export const autoMech = makeAuto(mech);
export const megaAutoMech = makeAuto(mech, "Mega Auto-Mech", makeAutoPresets.mega);
export const tripleAutoMech = makeAuto(mech, "Triple Auto-Mech", makeAutoPresets.triple);
autoMech.UPGRADES_TIER_4 = ["megaAutoMech", "tripleAutoMech"];
export const autoMinigun = makeAuto(tanks.minigun);
export const megaAutoMinigun = makeAuto(tanks.minigun, "Mega Auto-Minigun", makeAutoPresets.mega);
export const tripleAutoMinigun = makeAuto(tanks.minigun, "Triple Auto-Minigun", makeAutoPresets.triple);
autoMinigun.UPGRADES_TIER_4 = ["megaAutoMinigun", "tripleAutoMinigun"];
export const autoOverseer = makeAuto(tanks.overseer);
export const megaAutoOverseer = makeAuto(tanks.overseer, "Mega Auto-Overseer", makeAutoPresets.mega);
export const tripleAutoOverseer = makeAuto(tanks.overseer, "Triple Auto-Overseer", makeAutoPresets.triple);
autoOverseer.UPGRADES_TIER_4 = ["megaAutoOverseer", "tripleAutoOverseer"];
export const autoPen = makeAuto(pen);
export const megaAutoPen = makeAuto(pen, "Mega Auto-Pen", makeAutoPresets.mega);
export const tripleAutoPen = makeAuto(pen, "Triple Auto-Pen", makeAutoPresets.triple);
autoPen.UPGRADES_TIER_4 = ["megaAutoPen", "tripleAutoPen"];
export const autoRifle = makeAuto(tanks.rifle);
export const megaAutoRifle = makeAuto(tanks.rifle, "Mega Auto-Rifle", makeAutoPresets.mega);
export const tripleAutoRifle = makeAuto(tanks.rifle, "Triple Auto-Rifle", makeAutoPresets.triple);
autoRifle.UPGRADES_TIER_4 = ["megaAutoRifle", "tripleAutoRifle"];
export const autoSpawner = makeAuto(tanks.spawner);
export const megaAutoSpawner = makeAuto(tanks.spawner, "Mega Auto-Spawner", makeAutoPresets.mega);
export const tripleAutoSpawner = makeAuto(tanks.spawner, "Triple Auto-Spawner", makeAutoPresets.triple);
autoSpawner.UPGRADES_TIER_4 = ["megaAutoSpawner", "tripleAutoSpawner"];
export const autoSprayer = makeAuto(tanks.sprayer);
export const megaAutoSprayer = makeAuto(tanks.sprayer, "Mega Auto-Sprayer", makeAutoPresets.mega);
export const tripleAutoSprayer = makeAuto(tanks.sprayer, "Triple Auto-Sprayer", makeAutoPresets.triple);
autoSprayer.UPGRADES_TIER_4 = ["megaAutoSprayer", "tripleAutoSprayer"];
export const autoTrapGuard = makeAuto(tanks.trapGuard);
export const megaAutoTrapGuard = makeAuto(tanks.trapGuard, "Mega Auto-Trap Guard", makeAutoPresets.mega);
export const tripleAutoTrapGuard = makeAuto(tanks.trapGuard, "Triple Auto-Trap Guard", makeAutoPresets.triple);
autoTrapGuard.UPGRADES_TIER_4 = ["megaAutoTrapGuard", "tripleAutoTrapGuard"];
export const autoTriAngle = makeAuto(tanks.triAngle);
export const megaAutoTriAngle = makeAuto(tanks.triAngle, "Mega Auto-Tri Angle", makeAutoPresets.mega);
export const tripleAutoTriAngle = makeAuto(tanks.triAngle, "Triple Auto-Tri Angle", makeAutoPresets.triple);
autoTriAngle.UPGRADES_TIER_4 = ["megaAutoTriAngle", "tripleAutoTriAngle"];
export const autoTripleShot = makeAuto(tanks.tripleShot);
export const megaAutoTripleShot = makeAuto(tanks.tripleShot, "Mega Auto-Triple Shot", makeAutoPresets.mega);
export const tripleAutoTripleShot = makeAuto(tanks.tripleShot, "Triple Auto-Triple Shot", makeAutoPresets.triple);
autoTripleShot.UPGRADES_TIER_4 = ["megaAutoTripleShot", "tripleAutoTripleShot"];
export const autoUnderseer = makeAuto(tanks.underseer);
export const megaAutoUnderseer = makeAuto(tanks.underseer, "Mega Auto-Underseer", makeAutoPresets.mega);
export const tripleAutoUnderseer = makeAuto(tanks.underseer, "Triple Auto-Underseer", makeAutoPresets.triple);
autoUnderseer.UPGRADES_TIER_4 = ["megaAutoUnderseer", "tripleAutoUnderseer"];
export const autoWark = makeAuto(wark);
export const megaAutoWark = makeAuto(wark, "Mega Auto-Wark", makeAutoPresets.mega);
export const tripleAutoWark = makeAuto(wark, "Triple Auto-Wark", makeAutoPresets.triple);
autoWark.UPGRADES_TIER_4 = ["megaAutoWark", "tripleAutoWark"];

export const { output: cruiserdrive, makeDriveProjectile: autoSwarm } = makeDrive(tanks.cruiser, "Cruiserdrive", generics.swarm);
export const doperdrive = makeDrive(doper, "Doperdrive").output;
export const honchodrive = makeDrive(honcho, "Honchodrive").output;
export const { output: spawnerdrive, makeDriveProjectile: autoMinion } = makeDrive(tanks.spawner, "Spawnerdrive", projectiles.minion);
export const { output: underdrive, makeDriveProjectile: autoSunchip } = makeDrive(tanks.underseer, "Underdrive", projectiles.sunchip);

export const force = makeOver(tanks.artillery, "Force", preset.hybrid);
export const overartillery = makeOver(tanks.artillery, "Overartillery");
export const mixer = makeBattle(tanks.artillery, "Mixer", preset.hybrid);
export const generator = makeCap(tanks.artillery, "Generator", preset.hybrid);
export const energizer = makeFore(tanks.artillery, "Energizer", preset.makeFore.hybrid);
export const forcedrive = makeDrive(force, "Forcedrive").output;
force.UPGRADES_TIER_4 = ["overartillery", "mixer", "generator", "forcedrive", "energizer"];
export const hitman = makeOver(tanks.assassin, "Hitman", preset.hybrid);
export const overassassin = makeOver(tanks.assassin, "Overassassin");
export const gunman = makeBattle(tanks.assassin, "Gunman", preset.hybrid);
export const formulator = makeCap(tanks.assassin, "Formulator", preset.hybrid);
export const contractor = makeFore(tanks.assassin, "Contractor", preset.makeFore.hybrid);
export const hitmandrive = makeDrive(hitman, "Hitmandrive").output;
hitman.UPGRADES_TIER_4 = ["overassassin", "gunman", "formulator", "hitmandrive", "contractor"];
export const fashioner = makeOver(tanks.builder, "Fashioner", preset.hybrid);
export const overbuilder = makeOver(tanks.builder, "Overbuilder");
export const stylist = makeBattle(tanks.builder, "Stylist", preset.hybrid);
export const experimenter = makeCap(tanks.builder, "Experimenter", preset.hybrid);
export const methodist = makeFore(tanks.builder, "Methodist", preset.makeFore.hybrid);
export const fashionerdrive = makeDrive(fashioner, "Fashionerdrive").output;
fashioner.UPGRADES_TIER_4 = ["overbuilder", "stylist", "experimenter", "fashionerdrive", "methodist"];
export const polluter = makeOver(diesel, "Polluter", preset.hybrid);
export const overdiesel = makeOver(diesel, "Overdiesel");
export const depraver = makeBattle(diesel, "Depraver", preset.hybrid);
export const tainter = makeCap(diesel, "Tainter", preset.hybrid);
export const befouler = makeFore(diesel, "Befouler", preset.makeFore.hybrid);
export const polluterdrive = makeDrive(polluter, "Polluterdrive").output;
polluter.UPGRADES_TIER_4 = ["overdiesel", "depraver", "tainter", "polluterdrive", "befouler"];
export const hybrid = makeOver(tanks.destroyer, "Hybrid", preset.hybrid);
export const overdestroyer = makeOver(tanks.destroyer, "Overdestroyer");
export const synthesis = makeBattle(tanks.destroyer, "Synthesis", preset.hybrid);
export const enactor = makeCap(tanks.destroyer, "Enactor", preset.hybrid);
export const crossbreed = makeFore(tanks.destroyer, "Crossbreed", preset.makeFore.hybrid);
export const hybriddrive = makeDrive(hybrid, "Hybriddrive").output;
hybrid.UPGRADES_TIER_4 = ["overdestroyer", "synthesis", "enactor", "hybriddrive", "crossbreed"];
export const poacher = makeOver(tanks.hunter, "Poacher", preset.hybrid);
export const overhunter = makeOver(tanks.hunter, "Overhunter");
export const plunderer = makeBattle(tanks.hunter, "Plunderer", preset.hybrid);
export const maker = makeCap(tanks.hunter, "Maker", preset.hybrid);
export const nabber = makeFore(tanks.hunter, "Nabber", preset.makeFore.hybrid);
export const poacherdrive = makeDrive(poacher, "Poacherdrive").output;
poacher.UPGRADES_TIER_4 = ["overhunter", "plunderer", "maker", "poacherdrive", "nabber"];
export const heaver = makeOver(tanks.launcher, "Heaver", preset.hybrid);
export const overlauncher = makeOver(tanks.launcher, "Overlauncher");
export const lobber = makeBattle(tanks.launcher, "Lobber", preset.hybrid);
export const duper = makeCap(tanks.launcher, "Duper", preset.hybrid);
export const emitter = makeFore(tanks.launcher, "Emitter", preset.makeFore.hybrid);
export const heaverdrive = makeDrive(heaver, "Heaverdrive").output;
heaver.UPGRADES_TIER_4 = ["overlauncher", "lobber", "duper", "heaverdrive", "emitter"];
export const deviation = makeOver(machineTrapper, "Deviation", preset.hybrid);
export const overmach = makeOver(machineTrapper, "Overmach");
export const anomaly = makeBattle(machineTrapper, "Anomaly", preset.hybrid);
export const sire = makeCap(machineTrapper, "Sire", preset.hybrid);
export const contradictor = makeFore(machineTrapper, "Contradictor", preset.makeFore.hybrid);
export const deviationdrive = makeDrive(deviation, "Deviationdrive").output;
deviation.UPGRADES_TIER_4 = ["overmach", "anomaly", "sire", "deviationdrive", "contradictor"];
export const cobbler = makeOver(mech, "Cobbler", preset.hybrid);
export const overmech = makeOver(mech, "Overmech");
export const fuser = makeBattle(mech, "Fuser", preset.hybrid);
export const automaton = makeCap(mech, "Automaton", preset.hybrid);
export const restorer = makeFore(mech, "Restorer", preset.makeFore.hybrid);
export const cobblerdrive = makeDrive(cobbler, "Cobblerdrive").output;
cobbler.UPGRADES_TIER_4 = ["overmech", "fuser", "automaton", "cobblerdrive", "restorer"];
export const cropDuster = makeOver(tanks.minigun, "Crop Duster", preset.hybrid);
export const overminigun = makeOver(tanks.minigun, "Overminigun");
export const trimmer = makeBattle(tanks.minigun, "Trimmer", preset.hybrid);
export const shearer = makeCap(tanks.minigun, "Shearer", preset.hybrid);
export const sweeper = makeFore(tanks.minigun, "Sweeper", preset.makeFore.hybrid);
export const cropDusterdrive = makeDrive(cropDuster, "Crop Dusterdrive").output;
cropDuster.UPGRADES_TIER_4 = ["overminigun", "trimmer", "shearer", "cropDusterdrive", "sweeper"];
export const interner = makeOver(pen, "Interner", preset.hybrid);
export const overpen = makeOver(pen, "Overpen");
export const kettle = makeBattle(pen, "Kettle", preset.hybrid);
export const ringer = makeCap(pen, "Ringer", preset.hybrid);
export const probationer = makeFore(pen, "Probationer", preset.makeFore.hybrid);
export const internerdrive = makeDrive(interner, "Internerdrive").output;
interner.UPGRADES_TIER_4 = ["overpen", "kettle", "ringer", "internerdrive", "probationer"];
export const shower = makeOver(tanks.sprayer, "Shower", preset.hybrid);
export const oversprayer = makeOver(tanks.sprayer, "Oversprayer");
export const powder = makeBattle(tanks.sprayer, "Powder", preset.hybrid);
export const spritz = makeCap(tanks.sprayer, "Spritz", preset.hybrid);
export const waterspout = makeFore(tanks.sprayer, "Waterspout", preset.makeFore.hybrid);
export const slosher = makeDrive(shower, "Slosher").output;
shower.UPGRADES_TIER_4 = ["oversprayer", "powder", "spritz", "slosher", "waterspout"];
export const bentHybrid = makeOver(tanks.tripleShot, "Bent Hybrid", preset.hybrid);
export const overshot = makeOver(tanks.tripleShot, "Overshot");
export const bentSynthesis = makeBattle(tanks.tripleShot, "Bent Synthesis", preset.hybrid);
export const hatcher = makeCap(tanks.tripleShot, "Hatcher", preset.hybrid);
export const bentCrossbreed = makeFore(tanks.tripleShot, "Bent Crossbreed", preset.makeFore.hybrid);
export const bentHybriddrive = makeDrive(bentHybrid, "Bent Hybriddrive").output;
bentHybrid.UPGRADES_TIER_4 = ["overshot", "bentSynthesis", "hatcher", "bentHybriddrive", "bentCrossbreed"];
export const armsman = makeOver(tanks.rifle, "Armsman", preset.hybrid);
export const overrifle = makeOver(tanks.rifle, "Overrifle");
export const partisan = makeBattle(tanks.rifle, "Partisan", preset.hybrid);
export const copier = makeCap(tanks.rifle, "Copier", preset.hybrid);
export const vendor = makeFore(tanks.rifle, "Vendor", preset.makeFore.hybrid);
export const armsmandrive = makeDrive(armsman, "Armsmandrive").output;
armsman.UPGRADES_TIER_4 = ["overrifle", "partisan", "copier", "armsmandrive", "vendor"];
export const coalesce = makeOver(wark, "Coalesce", preset.hybrid);
export const overwark = makeOver(wark, "Overwark");
export const affiliator = makeBattle(wark, "Affiliator", preset.hybrid);
export const converger = makeCap(wark, "Converger", preset.hybrid);
export const commix = makeFore(wark, "Commix", preset.makeFore.hybrid);
export const warkdrive = makeDrive(coalesce, "Warkdrive").output;
coalesce.UPGRADES_TIER_4 = ["overwark", "affiliator", "converger", "warkdrive", "commix"];

export const falcon = makeBird(tanks.assassin, "Falcon");
export const sparrow = makeBird(tanks.assassin, "Sparrow", { fighter: true });
export const merlin = makeBird(tanks.assassin, "Merlin", { super: true });
export const kite = makeBird(tanks.assassin, "Kite", { bomber: true });
export const caracara = makeBird(tanks.assassin, "Caracara", { surfer: true });
export const eagle = makeBird(tanks.pounder, "Eagle");
export const griffin = makeBird(tanks.pounder, "Griffin", { fighter: true });
export const raptor = makeBird(tanks.pounder, "Raptor", { super: true });
export const bateleur = makeBird(tanks.pounder, "Bateleur", { bomber: true });
export const condor = makeBird(tanks.pounder, "Condor", { surfer: true });
export const cockatiel = makeBird(pen, "Cockatiel");
export const cockatoo = makeBird(pen, "Cockatoo", { fighter: true });
export const galah = makeBird(pen, "Galah", { super: true });
export const katala = makeBird(pen, "Katala", { bomber: true });
export const parrot = makeBird(pen, "Parrot", { surfer: true });
export const defect = makeBird(tanks.tripleShot, "Defect");
export const mangle = makeBird(tanks.tripleShot, "Mangle", { fighter: true });
export const loon = makeBird(tanks.tripleShot, "Loon", { super: true });
export const lapse = makeBird(tanks.tripleShot, "Lapse", { bomber: true });
export const klutz = makeBird(tanks.tripleShot, "Klutz", { surfer: true });
export const phoenix = makeBird(tanks.sprayer, "Phoenix");
export const garuda = makeBird(tanks.sprayer, "Garuda", { fighter: true });
export const vermilion = makeBird(tanks.sprayer, "Vermilion", { super: true });
export const yatagarasu = makeBird(tanks.sprayer, "Yatagarasu", { bomber: true });
export const valravn = makeBird(tanks.sprayer, "Valravn", { surfer: true });
export const vulture = makeBird(minigunAspected, "Vulture");
export const himalayan = makeBird(minigunAspected, "Himalayan", { fighter: true });
export const ruppel = makeBird(minigunAspected, "Ruppel", { super: true });
export const marabou = makeBird(minigunAspected, "Marabou", { bomber: true });
export const shikra = makeBird(minigunAspected, "Shikra", { surfer: true });
autoAuto3.UPGRADES_TIER_4.push(...["Auto5", "Mega3", "Auto4", "Banshee", "Sniper3", "Crowbar", "Combo"].map((x) => `auto${x}`));
export const autoDirectordrive = makeAuto(directordrive, "Auto-Directordrive", makeAutoPresets.drive);
autoDirectordrive.UPGRADES_TIER_4 = [...["mega", "triple"].map((x) => `${x}AutoDirectordrive`), ...["Directorstorm", "Overdrive", "Cruiserdrive", "Underdrive", "Spawnerdrive", "Honchodrive", "Doperdrive"].map((x) => `auto${x}`)];
autoDoper.UPGRADES_TIER_4.push(...["Brisker", "Dopeseer", "Mosey", "Overdose", "Issuer", "Junkie", "Doperdrive"].map((x) => `auto${x}`));
autoHexaTank.UPGRADES_TIER_4.push(...["OctoTank", "Cyclone", "DeathStar", "Mingler", "Combo"].map((x) => `auto${x}`));
autoSprayer.UPGRADES_TIER_4.push(...["Redistributor", "Phoenix", "Atomizer", "Focal"/*, "Frother", "Foamer"*/, "Shower"].map((x) => `auto${x}`));
export const baltimore = {
    PARENT: "genericTank",
    LABEL: "Baltimore",
    DANGER: 7,
    STAT_NAMES: statnames.swarm,
    BODY: tanks.cruiser.BODY,
    GUNS: weaponMirror({
        POSITION: {
            LENGTH: 12,
            WIDTH: 8.7,
            ASPECT: 0.75,
            X: 3,
            Y: 4.6
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.swarm, g.honcho]),
            TYPE: "swarm",
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "swarm"
        }
    }, { delayIncrement: 0.5 }),
    UPGRADES_TIER_4: ["autoBaltimore"]
};
export const bentGunner = {
    PARENT: "genericTank",
    LABEL: "Bent Gunner",
    DANGER: 7,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 10,
                WIDTH: 3.5,
                Y: 8.25,
                ANGLE: 18,
                DELAY: 2 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 3.5,
                Y: 4.75,
                ANGLE: 18,
                DELAY: 1 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 3.5,
                Y: 3.75
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        }
    ], { delayIncrement: 1 / 6 })
};
export const bentMinigun = {
    PARENT: "genericTank",
    LABEL: "Bent Minigun",
    DANGER: 7,
    BODY: tanks.minigun.BODY,
    GUNS: [
        ...weaponMirror(weaponStack({
            POSITION: {
                LENGTH: 19,
                WIDTH: 8,
                X: -2,
                Y: 2,
                ANGLE: 16,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minigun, g.tripleShot]),
                TYPE: "bullet"
            }
        }, 2, { lengthOffset: 2, delayIncrement: 0.5 })),
        ...weaponStack({
            POSITION: {
                LENGTH: 21,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minigun, g.tripleShot]),
                TYPE: "bullet"
            }
        }, 3, { lengthOffset: 2, delayIncrement: 1 / 3 })
    ]
};
export const brisker = {
    PARENT: "genericTank",
    LABEL: "Brisker",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: doper.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 11,
                ASPECT: 1.3,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.doper, g.doper]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 6,
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 0.5,
                ASPECT: -5,
                X: 8
            }
        }
    ],
    UPGRADES_TIER_4: ["adderall", "briskseer", "sailor", "adrenaline", "circulator", "briskerdrive", "addict", "autoBrisker"]
};
export const captain = {
    PARENT: "genericTank",
    LABEL: "Captain",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.spawner.BODY,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 4.5,
                WIDTH: 10,
                X: 10.5,
                ANGLE: 90
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 12,
                X: 15,
                ANGLE: 90
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
                TYPE: "minion",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 4
            }
        },
        {
            POSITION: {
                LENGTH: 11.5,
                WIDTH: 12,
                ANGLE: 90
            }
        }
    ]),
    UPGRADES_TIER_4: ["autoCaptain"]
};
export const cog = {
    PARENT: "genericTank",
    LABEL: "Cog",
    STAT_NAMES: statnames.trap,
    DANGER: 7,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 8,
                Y: 4.45,
                ANGLE: 10
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 11,
                Y: 4.45,
                ANGLE: 10
            }
        },
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 15,
                Y: 4.45,
                ANGLE: 10
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.twin]),
                TYPE: "autoTrap",
                STAT_CALCULATOR: "trap"
            }
        }
    ], { delayIncrement: 0.5 })
};
export const combo = {
    PARENT: "genericTank",
    LABEL: "Combo",
    DANGER: 7,
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 18,
            WIDTH: 8
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard]),
            TYPE: "bullet"
        }
    }, 3),
    TURRETS: weaponArray({
        TYPE: ["autoTankGun", { INDEPENDENT: true }],
        POSITION: {
            SIZE: 11,
            X: 8,
            ANGLE: 180,
            ARC: 190
        }
    }, 3),
    UPGRADES_TIER_4: ["consolidation", "sequence", "trove", "alloy", "autoCombo"]
};
export const corvette = {
    PARENT: "genericTank",
    LABEL: "Corvette",
    DANGER: 7,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 4,
                WIDTH: 8.2,
                ASPECT: 0.5,
                X: 12,
                Y: -4.5,
                ANGLE: 45,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }),
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 12,
                    WIDTH: 3.5,
                    Y: 7.25,
                    DELAY: 0.5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: {
                    LENGTH: 16,
                    WIDTH: 3.5,
                    Y: 3.75
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                    TYPE: "bullet"
                }
            }
        ], { delayIncrement: 0.25 })
    ],
    UPGRADES_TIER_4: ["autoCorvette", "bracer", "doubleCorvette"]
};
export const courser = {
    PARENT: "genericTank",
    LABEL: "Courser",
    DANGER: 7,
    BODY: tanks.assassin.BODY,
    CONTROLLERS: tanks.hunter.CONTROLLERS,
    GUNS: [
        {
            POSITION: {
                LENGTH: 27,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.assassin, g.hunter, g.hunterSecondary]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 24,
                WIDTH: 11,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.assassin, g.hunter]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 11,
                ASPECT: -1.7
            }
        }
    ]
    //UPGRADES_TIER_4: ["sifter", "hunter3", "autoCourser", "immolater", "scrutiner", "acquirer", "cassowary", "garroter", "lyncher", "dyadic", "megaCourser", "flicher"]
};
export const crowbar = {
    PARENT: "genericTank",
    LABEL: "Crowbar",
    DANGER: 7,
    BODY: {
        FOV: 1.25 * base.FOV
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 40,
                WIDTH: 7
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 9,
                ASPECT: -2
            }
        }
    ],
    TURRETS: [
        {
            TYPE: "crowbarTurretTank",
            POSITION: {
                SIZE: 6,
                X: 19.5,
                ARC: 180,
                LAYER: 1
            }
        },
        {
            TYPE: "crowbarTurretTank",
            POSITION: {
                SIZE: 6,
                X: 29.75,
                ARC: 180,
                LAYER: 1
            }
        },
        {
            TYPE: "crowbarTurretTank",
            POSITION: {
                SIZE: 6,
                X: 40,
                ARC: 180,
                LAYER: 1
            }
        }
    ],
    UPGRADES_TIER_4: [/*"pryer", "crank", "chisel", "lever", */"spindle", "autoCrowbar", "dualbar"/*, "spanner"*/, "wrench"]
};
cruiserdrive.UPGRADES_TIER_4 = ["carrierdrive", "battledrive", "fortdrive", "autoCruiserdrive", "prescriber", "productiondrive", "helipad", "baltimoredrive", "moseydrive"];
deviation.UPGRADES_TIER_4 = ["autoDeviation", "anomaly", "sire", "deviationdrive", "overmach", "contradictor"];
export const { output: directorstorm, makeStormProjectile: stormAutoDrone } = makeStorm(tanks.director);
directorstorm.UPGRADES_TIER_4 = ["vortex_AR", "overstorm", "spawnerstorm", "autoDirectorstorm", "honchostorm"/*, "downpourer"*/, "doperstorm"];
doperdrive.UPGRADES_TIER_4 = ["briskerdrive", "doperstorm", "dopeseerdrive", "moseydrive", "dosedrive", "issuerdrive", "junkiedrive", "autoDoperdrive"];
export const dopeseer = {
    PARENT: "genericTank",
    LABEL: "Dopeseer",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.overseer.BODY,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8,
                ANGLE: 90
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.doper]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 4
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 9,
                ANGLE: 90
            }
        }
    ]),
    UPGRADES_TIER_4: ["briskseer", /*"dopelord", "shade", */"autoDopeseer", "dopeseerdrive"/*, "adjurer", "mogul", "ganger"*/]
};
export const doubleFlankTwin = makeFlank({
    PARENT: "genericTank",
    DANGER: 6,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                ANGLE: 90,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin]),
                TYPE: "bullet"
            }
        },
        ...weaponMirror({
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                Y: 5.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 })
    ]
}, 2, "Double Flank Twin", { extraStats: [g.doubleTwin] });
doubleFlankTwin.UPGRADES_TIER_4 = ["quadTwin", "tripleFlankTwin", "hewnFlankDouble", "autoDoubleFlank", "bentFlankDouble", "doubleFlankGunner", "hipwatch", "scuffler", "warkwawawark"];
export const doubleGunner = makeFlank(tanks.gunner, 2, "Double Gunner", { extraStats: [g.doubleTwin] });
doubleGunner.UPGRADES_TIER_4 = ["tripleGunner", "hewnGunner", "autoDoubleGunner", "bentDoubleGunner", "doubleFlankGunner", "doubleNailgun", "doubleMachineGunner", "overdoubleGunner", "doubleBattery", "doubleRimfire", "doubleVolley", "doubleEqualizer", "doubleCorvette"];
export const enforcer = {
    PARENT: "genericTank",
    LABEL: "Enforcer",
    DANGER: 7,
    BODY: tanks.assassin.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 23,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 27,
                WIDTH: 7
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.assassin, g.rifle]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 7,
                ASPECT: -2.2
            }
        }
    ]
    //UPGRADES_TIER_4: ["maverick", "examiner", "pique", "slayer", "autoEnforcer", "rifle3", "duelist", "armament", "merganser", "flicher"]
};
export const equalizer = {
    PARENT: "genericTank",
    LABEL: "Equalizer",
    STAT_NAMES: statnames.trap,
    DANGER: 7,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 3.5,
                Y: 7.25
            }
        },
        {
            POSITION: {
                LENGTH: 2,
                WIDTH: 3.5,
                ASPECT: 1.77,
                X: 12,
                Y: 7.25,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 3.5,
                Y: 3.75
            }
        },
        {
            POSITION: {
                LENGTH: 2,
                WIDTH: 3.5,
                ASPECT: 1.77,
                X: 16,
                Y: 3.75
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ], { delayIncrement: 0.25 })
};
export const expeller = {
    PARENT: "genericTank",
    LABEL: "Expeller",
    STAT_NAMES: statnames.trap,
    DANGER: 7,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 8,
                ASPECT: 1.4,
                Y: 5.5,
                ANGLE: 5
            }
        },
        {
            POSITION: {
                LENGTH: 3.25,
                WIDTH: 11,
                ASPECT: 1.3,
                X: 14,
                Y: 5.5,
                ANGLE: 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trapSpray, g.machineGun, { size: 2 / 3, spray: 5 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ], { delayIncrement: 0.5 })
};
export const foamer = {
    PARENT: "genericTank",
    LABEL: "Foamer",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 25,
                WIDTH: 9
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.lowPower, g.pelleter, { recoil: 1.15 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 12,
                ASPECT: 1.6,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.diesel]),
                TYPE: "bullet"
            }
        }
    ]
};
export const foreman = {
    PARENT: "genericTank",
    LABEL: "Foreman",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: {
        FOV: 1.1 * base.FOV,
        SPEED: 14 / 15 * base.SPEED
    },
    MAX_CHILDREN: 5,
    GUNS: weaponMirror({
        POSITION: {
            LENGTH: 12,
            WIDTH: 15,
            ASPECT: 1.3,
            X: 2,
            ANGLE: 90
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.honcho, { size: 0.95 }]),
            TYPE: "drone",
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true
        }
    }),
    UPGRADES_TIER_4: ["autoForeman"]
};
export const foundry = {
    PARENT: "genericTank",
    LABEL: "Foundry",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.spawner.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 15
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 17,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner/*, g.overseer*/, g.honcho/*, {size: 1.25, health: 2}*/]),
                TYPE: "minion",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 3
            }
        },
        {
            POSITION: {
                LENGTH: 11.5,
                WIDTH: 17
            }
        }
    ],
    UPGRADES_TIER_4: ["autoFoundry"]
};
export const frother = {
    PARENT: "genericTank",
    LABEL: "Frother",
    DANGER: 7,
    STAT_NAMES: statnames.trap,
    GUNS: [
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 5,
                ASPECT: 1.4
            }
        },
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 7,
                ASPECT: 1.3,
                X: 18
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.machineGun, g.lowPower, g.pelleter, { recoil: 1.15 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 9,
                ASPECT: 1.4
            }
        },
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 13,
                ASPECT: 1.3,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.machineGun]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
};
export const hangar = {
    PARENT: "genericTank",
    LABEL: "Hangar",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.cruiser.BODY,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 8.5,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 3,
                Y: 5.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }, { delayIncrement: 0.5 }),
        {
            POSITION: {
                LENGTH: 4.5,
                WIDTH: 10,
                X: 10.5
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 12,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
                TYPE: "minion",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 4
            }
        },
        {
            POSITION: {
                LENGTH: 11.5,
                WIDTH: 12
            }
        }
    ],
    UPGRADES_TIER_4: ["autoHangar", "airfield", "helipad"]
};
honchodrive.UPGRADES_TIER_4 = ["honchostorm", "foredrive", "baltimoredrive", "foundrydrive", "bigCheesedrive", "autoHonchodrive", "junkiedrive"];
export const hutch = {
    PARENT: "genericTank",
    LABEL: "Hutch",
    STAT_NAMES: statnames.trap,
    DANGER: 6,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 20.25,
                WIDTH: 8,
                Y: 5.5,
                ANGLE: 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pen]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 3.25,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 14,
                Y: 5.5,
                ANGLE: 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.twin]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ], { delayIncrement: 0.5 })
};
export const issuer = {
    PARENT: "genericTank",
    LABEL: "Issuer",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.spawner.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 4.5,
                WIDTH: 10,
                X: 10.5
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 12,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner, g.doper]),
                TYPE: "minion",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 4
            }
        },
        {
            POSITION: {
                LENGTH: 11.5,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8
            }
        }
    ],
    UPGRADES_TIER_4: ["circulator", "autoIssuer", "issuerdrive"]
};
export const jalopy = {
    PARENT: "genericTank",
    LABEL: "Jalopy",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 12,
                ASPECT: 1.8,
                X: 6
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.diesel, g.jalopy]),
                TYPE: "bullet"
            }
        }
    ],
    UPGRADES_TIER_4: [/*"lorry", */"contaminator"/*, "jalopyTrapper"*/, "autoJalopy"/*, "clunker"*/]
};
export const junkie = {
    PARENT: "genericTank",
    LABEL: "Junkie",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: honcho.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 11,
                WIDTH: 14,
                ASPECT: 1.3,
                X: 2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.honcho, g.doper]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 3,
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8
            }
        }
    ],
    UPGRADES_TIER_4: ["addict", "junkiedrive", "autoJunkie"]
};
export const laborer = {
    PARENT: "genericTank",
    LABEL: "Laborer",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.spawner.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 4.5,
                WIDTH: 10,
                ASPECT: 1.2,
                X: 10.5
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 12,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
                TYPE: ["minion", { INVISIBLE: [0.06, 0.03] }],
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 4
            }
        },
        {
            POSITION: {
                LENGTH: 5.5,
                WIDTH: 11,
                ASPECT: -1.3,
                X: 6
            }
        }
    ],
    UPGRADES_TIER_4: ["autoLaborer"]
};
export const megaSpawner = {
    PARENT: "genericTank",
    LABEL: "Mega Spawner",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.spawner.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 13
            }
        },
        {
            POSITION: {
                LENGTH: 11.5,
                WIDTH: 15
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 15,
                X: 15
            },
            PROPERTIES: {
                MAX_CHILDREN: 4,
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner, { size: 0.8 }]),
                TYPE: "megaMinion",
                STAT_CALCULATOR: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true
            }
        }
    ],
    UPGRADES_TIER_4: ["autoMegaSpawner"]
};
export const megaTrapper = {
    PARENT: "genericTank",
    LABEL: "Mega Trapper",
    DANGER: 7,
    STAT_NAMES: statnames.trap,
    GUNS: [
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 12,
                ASPECT: 1.7,
                X: 13
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.megaTrap]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
};
export const mingler = {
    PARENT: "genericTank",
    LABEL: "Mingler",
    DANGER: 7,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5,
                ANGLE: 30,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard]),
                TYPE: "bullet"
            }
        }
    ], 6, { delayIncrement: 0.5 }),
    UPGRADES_TIER_4: ["unity", "alloy", "gale", "cozen", "autoMingler"]
};
export const mosey = {
    PARENT: "genericTank",
    LABEL: "Mosey",
    DANGER: 7,
    FACING_TYPE: "locksFacing",
    STAT_NAMES: statnames.swarm,
    BODY: tanks.cruiser.BODY,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 9,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 5,
                Y: 4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.doper]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 1,
                ASPECT: -2.5,
                X: 8,
                Y: 4
            }
        }
    ], { delayIncrement: 0.5 }),
    UPGRADES_TIER_4: ["sailor", "autoMosey", "moseydrive"]
};
export const overdose = {
    PARENT: "genericTank",
    LABEL: "Overdose",
    DANGER: 7,
    NECRO: [4],
    SIZE: 11.5,
    STAT_NAMES: statnames.drone,
    SHAPE: 4,
    MAX_CHILDREN: 15,
    BODY: tanks.underseer.BODY,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 7.4,
                ANGLE: 90
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.8 }, g.doper]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8,
                ANGLE: 90
            }
        }
    ], 2),
    UPGRADES_TIER_4: ["autoOverdose", "dosedrive", "adrenaline", "parasite", "virtuoso", "darkmatter", "ethereal", "hastener"]
};
export const peashooter = makeGuard({
    PARENT: "genericTank",
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 7.5,
                WIDTH: 7.5,
                ASPECT: 0.6,
                X: 7,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }
    ]
}, "Peashooter");
export const pentaseer = {
    PARENT: "genericTank",
    LABEL: "Pentaseer",
    DANGER: 7,
    NECRO: [5],
    SHAPE: 5,
    SIZE: 11.5,
    STAT_NAMES: statnames.drone,
    BODY: tanks.underseer.BODY,
    GUNS: weaponMirror({
        POSITION: {
            LENGTH: 6,
            WIDTH: 11,
            ASPECT: 1.2,
            X: 7.4,
            ANGLE: 36
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.8, size: 1.5, health: 2 }]),
            TYPE: "pentachip",
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "necro",
            WAIT_TO_CYCLE: true,
            DELAY_SPAWN: false,
            MAX_CHILDREN: 5
        }
    }, { delayIncrement: 0.5 }),
    UPGRADES_TIER_4: ["autoPentaseer"]
};
export const prober = {
    PARENT: "genericTank",
    LABEL: "Prober",
    DANGER: 7,
    BODY: tanks.hunter.BODY,
    CONTROLLERS: tanks.hunter.CONTROLLERS,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 26,
                WIDTH: 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle, g.hunter, g.hunterSecondary]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 24,
                WIDTH: 7,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.rifle, g.hunter]),
                TYPE: "bullet"
            }
        }
    ]
    //UPGRADES_TIER_4: ["presage", "bifold", "pilfer", "autoProber", "carnage", "megaProber", "flicher"]
};
export const prodigy = {
    PARENT: "genericTank",
    LABEL: "Prodigy",
    DANGER: 7,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 6,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponArray({
            POSITION: {
                LENGTH: 14,
                WIDTH: 7,
                ASPECT: 1.6,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 2
            }
        }, 3, { delayIncrement: 1 / 3 }),
        ...weaponArray([{
            POSITION: {
                LENGTH: 14,
                WIDTH: 9
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 9,
                ASPECT: 1.5,
                X: 14
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }], 3)
    ]
};
export const productionist = {
    PARENT: "genericTank",
    LABEL: "Productionist",
    DANGER: 7,
    STAT_NAMES: statnames.swarm,
    BODY: {
        SPEED: base.SPEED * 12 / 15,
        FOV: base.FOV * 1.1
    },
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 14.5,
                WIDTH: 6,
                Y: 5.2
            }
        },
        {
            POSITION: {
                LENGTH: 11,
                WIDTH: 8,
                ASPECT: -1.2,
                Y: 5.2
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 8,
                X: 14.5,
                Y: 5.2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.minion, g.productionist]),
                TYPE: "tinyMinion",
                STAT_CALCULATOR: "drone",
                SYNCS_SKILLS: true
            }
        }
    ], { delayIncrement: 0.5 }),
    UPGRADES_TIER_4: ["autoProductionist"]
};
export const quadAngle = {
    PARENT: "genericTank",
    LABEL: "Quad-Angle",
    DANGER: 7,
    BODY: tanks.triAngle.BODY,
    TURRETS: [
        {
            POSITION: {
                SIZE: 9,
                X: 8,
                ANGLE: 45,
                ARC: 190
            },
            TYPE: "autoTankGun"
        },
        {
            POSITION: {
                SIZE: 9,
                X: 8,
                ANGLE: -45,
                ARC: 190
            },
            TYPE: "autoTankGun"
        }
    ],
    GUNS: weaponMirror({
        POSITION: {
            LENGTH: 16,
            WIDTH: 8,
            ANGLE: 150,
            DELAY: 0.1
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster]),
            TYPE: "bullet",
            LABEL: "thruster"
        }
    }),
    UPGRADES_TIER_4: ["scrimmer", /*"aspirer", "fleeter", */"autoQuadAngle"/*, "glider", "conformer", "spoiler", "mandible", "waster"*/]
};
export const queller = {
    PARENT: "genericTank",
    LABEL: "Queller",
    DANGER: 7,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 17,
                WIDTH: 5,
                Y: -6,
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
                WIDTH: 14
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer, g.artillery]),
                TYPE: "bullet",
                LABEL: "Heavy"
            }
        }
    ]
};
export const railgun = {
    PARENT: "genericTank",
    LABEL: "Railgun",
    DANGER: 7,
    BODY: {
        SPEED: base.SPEED * 12 / 15,
        FOV: base.FOV * 1.2625
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 7.95
            }
        },
        {
            POSITION: {
                LENGTH: 24,
                WIDTH: 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.railgun]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 5.5,
                WIDTH: 8,
                ASPECT: -1.8,
                X: 6.5
            }
        }
    ],
    UPGRADES_TIER_4: []
};
export const rimfire = {
    PARENT: "genericTank",
    LABEL: "Rimfire",
    DANGER: 7,
    BODY: {
        FOV: base.FOV * 1.1
    },
    GUNS: [
        ...weaponMirror([{
            POSITION: {
                LENGTH: 12,
                WIDTH: 7,
                Y: 5,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2, size: 2 / 3 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 2,
                X: 2,
                Y: -2.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.twin, { speed: 0.7, maxSpeed: 0.7 }, g.flankGuard, { recoil: 1.8 }]),
                TYPE: "bullet"
            }
        }], { delayIncrement: 0.5 }),
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 10,
                X: 2
            }
        }
    ]
};
export const rocketeer = {
    PARENT: "genericTank",
    LABEL: "Rocketeer",
    DANGER: 7,
    BODY: tanks.launcher.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 19,
                WIDTH: 7.73,
                ASPECT: 1.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.launcher, g.rocketeer]),
                TYPE: "rocketeerMissile",
                STAT_CALCULATOR: "sustained"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 11,
                ASPECT: -1.5
            }
        }
    ]
};
shower.UPGRADES_TIER_4.push("humidifier", "saturater", "mizzler", "suds", "douser", "autoShower");
export const sniper3 = makeRadialAuto(turrets.sniper3gun, {
    isTurret: true,
    danger: 7,
    size: 13,
    label: "Sniper-3",
    body: {
        SPEED: 11 / 15 * base.SPEED,
        FOV: 1.25 * base.FOV
    }
});
sniper3.UPGRADES_TIER_4 = [/*"assassin3", "creeper", "sniper5", "phantom", "lever", */"autoSniper3", "alloy"/*, "rifle3", "hunter3"*/];
spawnerdrive.UPGRADES_TIER_4 = ["spawnerstorm", "factorydrive", "autoSpawnerdrive", "megaSpawnerdrive", "productiondrive", "captaindrive", "airfield", "labordrive", "foundrydrive", "issuerdrive"];
export const splitShot = {
    PARENT: "genericTank",
    LABEL: "Split Shot",
    DANGER: 7,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 19,
                WIDTH: 8,
                Y: 2,
                ANGLE: 18,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot]),
                TYPE: "bullet"
            }
        }),
        ...weaponMirror({
            POSITION: {
                LENGTH: 20,
                WIDTH: 3.5,
                Y: 0.5,
                ANGLE: 15,
                DELAY: 1 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot, { size: 4 / 3 }]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 1 / 3 }),
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot]),
                TYPE: "bullet"
            }
        }
    ]
};
export const triHealer = makeFlank(tanks.healer, 3, "Tri-Healer", { extraStats: [g.flankGuard] });
triHealer.UPGRADES_TIER_4 = ["hexaHealer"];
export const triMachine = makeFlank(machineTrapper, 3, "Tri-Machine", { extraStats: [g.flankGuard] });
underdrive.UPGRADES_TIER_4 = ["necrodrive", "hexer", "autoUnderdrive", "infestordrive", "pentadrive"];
export const volley = {
    PARENT: "genericTank",
    LABEL: "Volley",
    DANGER: 7,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 5,
                Y: 7.25,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 5,
                Y: 3.75
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        }
    ], { delayIncrement: 0.25 })
};
export const waarrk = {
    PARENT: "genericTank",
    LABEL: "Waarrk",
    DANGER: 6,
    STAT_NAMES: statnames.trap,
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 16,
                    WIDTH: 8,
                    Y: 2,
                    ANGLE: 18
                }
            },
            {
                POSITION: {
                    LENGTH: 3.25,
                    WIDTH: 8,
                    ASPECT: 1.7,
                    X: 15,
                    Y: 2,
                    ANGLE: 18,
                    DELAY: 0.5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.twin, g.tripleShot]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ]),
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8
            }
        },
        {
            POSITION: {
                LENGTH: 3.25,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 17
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.twin, g.tripleShot]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
};
export const warkwark = makeFlank(wark, 2, "Warkwark", { extraStats: [g.doubleTwin] });
warkwark.UPGRADES_TIER_4 = ["warkwarkwark", "warkwawarkrk", "autoWarkwark", "waarrkwaarrk", "warkwawawark", "doubleEqualizer", "guardrail", "sealer", "setup"];
export const zipper = {
    PARENT: "genericTank",
    LABEL: "Zipper",
    DANGER: 7,
    BODY: tanks.minigun.BODY,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 9,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 5,
                Y: 1.5,
                ANGLE: 22.5,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }, { delayIncrement: 0.5 }),
        ...weaponStack({
            POSITION: {
                LENGTH: 21,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.minigun]),
                TYPE: "bullet"
            }
        }, 3, { lengthOffset: 2, delayIncrement: 1 / 3 })
    ],
    UPGRADES_TIER_4: ["autoZipper"]
};

export const integrator = makeDope(tanks.triAngle, "Integrator", { ...preset.hybrid, renderBehind: true });


// Tier 4 (Level 60)
export const autoAtomizer = makeAuto(tanks.atomizer);
export const autoAuto4 = makeAuto(tanks.auto4);
export const autoAuto5 = makeAuto(tanks.auto5);
export const autoBanshee = makeAuto(tanks.banshee);
export const autoBaltimore = makeAuto(tanks.baltimore);
export const autoBattleship = makeAuto(tanks.battleship);
export const autoBentDouble = makeAuto(tanks.bentDouble);
export const autoBentHybrid = makeAuto(tanks.bentHybrid);
export const autoBigCheese = makeAuto(tanks.bigCheese);
export const autoBrisker = makeAuto(tanks.brisker);
export const autoBulwark = makeAuto(tanks.bulwark);
export const autoBushwhacker = makeAuto(tanks.bushwhacker);
export const autoButtbuttin = makeAuto(retrograde.buttbuttin);
export const autoCaptain = makeAuto(tanks.captain);
export const autoCarrier = makeAuto(tanks.carrier);
export const autoCombo = makeAuto(tanks.combo);
export const autoCommander = makeAuto(tanks.commander);
export const autoCorvette = makeAuto(tanks.corvette);
export const autoCrowbar = makeAuto(tanks.crowbar);
export const autoCyclone = makeAuto(tanks.cyclone);
export const autoDeathStar = makeAuto(tanks.deathStar);
export const autoDeviation = makeAuto(tanks.deviation);
export const autoDoubleGunner = makeAuto(tanks.doubleGunner);
export const autoDopeseer = makeAuto(tanks.dopeseer);
export const autoDual = makeAuto(tanks.dual);
export const autoFactory = makeAuto(tanks.factory);
export const autoFalcon = makeAuto(tanks.falcon);
export const autoFocal = makeAuto(tanks.focal);
export const autoForeman = makeAuto(tanks.foreman);
export const autoFortress = makeAuto(tanks.fortress);
export const autoFoundry = makeAuto(tanks.foundry);
export const autoFighter = makeAuto(tanks.fighter);
export const autoHangar = makeAuto(tanks.hangar);
export const autoHewnDouble = makeAuto(tanks.hewnDouble);
export const autoInfestor = makeAuto(tanks.infestor);
export const autoIntegrator = makeAuto(tanks.integrator);
export const autoIssuer = makeAuto(tanks.issuer);
export const autoLaborer = makeAuto(tanks.laborer);
export const autoMaleficitor = makeAuto(tanks.maleficitor);
export const autoManager = makeAuto(tanks.manager);
export const autoMega3 = makeAuto(tanks.mega3);
export const autoMegaSpawner = makeAuto(tanks.megaSpawner);
export const autoMingler = makeAuto(tanks.mingler);
export const autoMosey = makeAuto(tanks.mosey);
export const autoMusket = makeAuto(tanks.musket);
export const autoNailgun = makeAuto(tanks.nailgun);
export const autoNecromancer = makeAuto(tanks.necromancer);
export const autoOctoTank = makeAuto(tanks.octoTank);
export const autoOverdose = makeAuto(tanks.overdose);
export const autoOvergunner = makeAuto(tanks.overgunner);
export const autoOverlord = makeAuto(tanks.overlord);
export const autoOvertrapper = makeAuto(tanks.overtrapper);
export const autoPentaseer = makeAuto(tanks.pentaseer);
export const autoPhoenix = makeAuto(tanks.phoenix);
export const autoProductionist = makeAuto(tanks.productionist);
export const autoQuadAngle = makeAuto(tanks.quadAngle);
export const autoRedistributor = makeAuto(tanks.redistributor);
export const autoShower = makeAuto(tanks.shower);
export const autoSingle = makeAuto(tanks.single);
export const autoSniper3 = makeAuto(tanks.sniper3);
export const autoStalker = makeAuto(tanks.stalker);
export const autoStreamliner = makeAuto(tanks.streamliner);
export const autoWarkwark = makeAuto(tanks.warkwark);
export const autoZipper = makeAuto(tanks.zipper);

export const doubleBattery = makeFlank(retrograde.battery, 2, "Double Battery", { extraStats: [g.doubleTwin] });
export const doubleDual = makeFlank(tanks.dual, 2, "Double Dual", { extraStats: [g.doubleTwin] });
export const doubleEqualizer = makeFlank(equalizer, 2, "Double Equalizer", { extraStats: [g.doubleTwin] });
export const doubleMachineGunner = makeFlank(tanks.machineGunner, 2, "Double Machine Gunner", { extraStats: [g.doubleTwin] });
export const doubleMusket = makeFlank(tanks.musket, 2, "Double Musket", { extraStats: [g.doubleTwin] });
export const doubleNailgun = makeFlank(tanks.nailgun, 2, "Double Nailgun", { extraStats: [g.doubleTwin] });
export const doubleRimfire = makeFlank(rimfire, 2, "Double Rimfire", { extraStats: [g.doubleTwin] });
export const doubleTriplet = makeFlank(tanks.triplet, 2, "Double Triplet", { extraStats: [g.doubleTwin] });
export const doubleVolley = makeFlank(volley, 2, "Double Volley", { extraStats: [g.doubleTwin] });

export const baltimoredrive = makeDrive(baltimore, "Baltimoredrive", generics.swarm).output;
export const bansheedrive = makeDrive(tanks.banshee, "Bansheedrive").output;
export const battledrive = makeDrive(tanks.battleship, "Battledrive", generics.swarm).output;
export const bigCheesedrive = makeDrive(tanks.bigCheese, "Big Cheesedrive").output;
export const briskerdrive = makeDrive(brisker, "Briskerdrive").output;
export const captaindrive = makeDrive(captain, "Captaindrive", projectiles.minion).output;
export const carrierdrive = makeDrive(tanks.carrier, "Carrierdrive", generics.swarm).output;
export const instructor = makeDrive(tanks.commander, "Instructor").output;
export const prescriber = makeDrive(tanks.commander, "Prescriber", generics.swarm).output;
export const dopeseerdrive = makeDrive(dopeseer, "Dopeseerdrive").output;
export const factorydrive = makeDrive(tanks.factory, "Factorydrive", projectiles.minion).output;
export const foredrive = makeDrive(foreman, "Foredrive").output;
export const fortdrive = makeDrive(tanks.fortress, "Fortdrive", generics.swarm).output;
export const foundrydrive = makeDrive(foundry, "Foundrydrive", projectiles.minion).output;
export const airfield = makeDrive(hangar, "Airfield", projectiles.minion).output;
export const helipad = makeDrive(hangar, "Helipad", generics.swarm).output;
export const { output: infestordrive, makeDriveProjectile: autoEggchip } = makeDrive(tanks.infestor, "Infestordrive", projectiles.eggchip);
export const issuerdrive = makeDrive(issuer, "Issuerdrive", projectiles.minion).output;
export const junkiedrive = makeDrive(junkie, "Junkiedrive").output;
export const labordrive = makeDrive(laborer, "Labordrive", projectiles.minion).output;
export const hexer = makeDrive(tanks.maleficitor, "Hexer", projectiles.sunchip).output;
export const managerdrive = makeDrive(tanks.manager, "Managerdrive").output;
export const { output: megaSpawnerdrive, makeDriveProjectile: autoMegaMinion } = makeDrive(megaSpawner, "Mega Spawnerdrive", projectiles.megaMinion);
export const moseydrive = makeDrive(mosey, "Moseydrive", generics.swarm).output;
export const necrodrive = makeDrive(tanks.necromancer, "Necrodrive", projectiles.sunchip).output;
export const dosedrive = makeDrive(overdose, "Dosedrive", projectiles.sunchip).output;
export const overgunnerdrive = makeDrive(tanks.overgunner, "Overgunnerdrive").output;
export const tyrant = makeDrive(tanks.overlord, "Tyrant", generics.drone).output;
export const overtrapperdrive = makeDrive(tanks.overtrapper, "Overtrapperdrive").output;
export const { output: pentadrive, makeDriveProjectile: autoPentachip } = makeDrive(pentaseer, "Pentadrive", projectiles.pentachip);
export const polymath = makeDrive(prodigy, "Polymath", projectiles.sunchip).output;
export const { output: productiondrive, makeDriveProjectile: autoTinyMinion } = makeDrive(productionist, "Productiondrive", projectiles.tinyMinion);
export const colonizer = makeDrive(zipper, "Colonizer", generics.swarm).output;

export const saturater = makeOver(tanks.atomizer, "Saturater", preset.hybrid);
export const mercenary = makeOver(retrograde.buttbuttin, "Mercenary", preset.hybrid);
export const spindle = makeOver(crowbar, "Spindle", preset.hybrid);
export const ravisher = makeOver(tanks.dual, "Ravisher", preset.hybrid);
export const douser = makeOver(foamer, "Douser", preset.hybrid);
export const mizzler = makeOver(tanks.focal, "Mizzler", preset.hybrid);
export const suds = makeOver(frother, "Suds", preset.hybrid);
export const contaminator = makeOver(jalopy, "Contaminator", preset.hybrid);
export const matchlock = makeOver(tanks.musket, "Matchlock", preset.hybrid);
export const flexedHybrid = makeOver(tanks.pentaShot, "Flexed Hybrid", preset.hybrid);
export const humidifier = makeOver(tanks.redistributor, "Humidifier", preset.hybrid);
export const assistant = makeOver(tanks.single, "Assistant", preset.hybrid);
export const smearer = makeOver(tanks.spreadshot, "Smearer", preset.hybrid);
export const triprid = makeOver(tanks.triplet, "Triprid", preset.hybrid);

export const actuary = {
    PARENT: "genericHealer",
    LABEL: "Actuary",
    BODY: tanks.minigun.BODY,
    GUNS: weaponStack([
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 7,
                ASPECT: -0.4,
                X: 9.5
            }
        },
        {
            POSITION: {
                LENGTH: 21,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.healer, g.minigun]),
                TYPE: "healerBullet"
            }
        }
    ], 3, { lengthOffset: 2, delayIncrement: 1 / 3 })
};
export const adderall = {
    PARENT: "genericTank",
    LABEL: "Adderall",
    DANGER: 8,
    STAT_NAMES: statnames.drone,
    BODY: tanks.brisker.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 11,
                ASPECT: 1.3,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.doper, g.doper, g.doper]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 6,
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: {
                LENGTH: 8,
                WIDTH: 0.25,
                ASPECT: -5,
                X: 8
            }
        }
    ]
};
export const addict = {
    PARENT: "genericTank",
    LABEL: "Addict",
    DANGER: 8,
    STAT_NAMES: statnames.drone,
    BODY: tanks.junkie.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 11,
                WIDTH: 14,
                ASPECT: 1.3,
                X: 2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.honcho, g.doper, g.doper]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 3,
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 0.5,
                ASPECT: -5,
                X: 8
            }
        }
    ]
};
export const adrenaline = {
    PARENT: "genericTank",
    LABEL: "Adrenaline",
    DANGER: 8,
    NECRO: [4],
    SIZE: 11.5,
    STAT_NAMES: statnames.drone,
    SHAPE: 4,
    MAX_CHILDREN: 15,
    BODY: tanks.overdose.BODY,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 7.4,
                ANGLE: 90
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.8 }, g.doper, g.doper]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 0.5,
                ASPECT: -5,
                X: 8,
                ANGLE: 90
            }
        }
    ], 2)
};
export const alloy = {
    PARENT: "genericTank",
    LABEL: "Alloy",
    DANGER: 8,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 3.5,
                X: 8,
                ANGLE: 25,
                DELAY: 1 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 3.5,
                X: 8,
                ANGLE: -25,
                DELAY: 2 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard]),
                TYPE: "bullet"
            }
        }
    ], 3),
    TURRETS: weaponArray({
        TYPE: ["sniper3gun", { INDEPENDENT: true }],
        POSITION: {
            SIZE: 13,
            X: 8,
            ANGLE: 180,
            ARC: 190
        }
    }, 3)
};
export const autoCruiserdrive = makeAuto(cruiserdrive, "Auto-Cruiserdrive", makeAutoPresets.swarmdrive);
export const autoDirectorstorm = makeAuto(directorstorm, "Auto-Directorstorm", makeAutoPresets.storm);
export const autoDoperdrive = makeAuto(doperdrive, "Auto-Doperdrive", makeAutoPresets.drive);
export const autoDoubleFlank = makeAuto(doubleFlankTwin, "Auto-Double Flank");
export const autoHonchodrive = makeAuto(honchodrive, "Auto-Honchodrive", makeAutoPresets.drive);
export const autoOverdrive = makeAuto(tanks.overdrive, "Auto-Overdrive", makeAutoPresets.drive);
export const autoSpawnerdrive = makeAuto(spawnerdrive, "Auto-Spawnerdrive", makeAutoPresets.drive);
export const autoTriple = makeAuto(tanks.tripleTwin, "Auto-Triple");
export const autoUnderdrive = makeAuto(underdrive, "Auto-Underdrive", makeAutoPresets.drive);
export const avian = makeBird(tanks.single, "Avian");
export const battletrapper = makeBattle({
    PARENT: "genericTank",
    LABEL: "Trapper",
    DANGER: 6,
    STAT_NAMES: statnames.mixed,
    BODY: {
        FOV: base.FOV * 1.2,
        SPEED: base.SPEED * 14 / 15
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 8
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 8,
                ASPECT: 1.5,
                X: 14
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
});
export const bentDoubleGunner = makeFlank({
    PARENT: "genericTank",
    DANGER: 7,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 3.5,
                Y: 8.25,
                ANGLE: 18,
                DELAY: 2 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 3.5,
                Y: 4.75,
                ANGLE: 18,
                DELAY: 1 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 3.5,
                Y: 3.75
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                TYPE: "bullet"
            }
        }
    ], { delayIncrement: 1 / 6 })
}, 2, "Bent Double Gunner", { extraStats: [g.doubleTwin] });
export const bentDoubleMinigun = makeFlank(bentMinigun, 2, "Bent Double Minigun", { extraStats: [g.doubleTwin] });
bentDoubleMinigun.BODY = { ...bentMinigun.BODY, SPEED: base.SPEED * 14 / 15 };
export const bentFlankDouble = makeFlank({
    PARENT: "genericTank",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                ANGLE: 90,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot]),
                TYPE: "bullet"
            }
        },
        ...tanks.tripleShot.GUNS
    ]
}, 2, "Bent Flank Double", { extraStats: [g.doubleTwin] });
export const bentTriple = makeFlank(tanks.tripleShot, 3, "Bent Triple", { extraStats: [g.spam, g.doubleTwin, g.tripleTwin], danger: 8 });
export const bracer = {
    PARENT: "genericTank",
    LABEL: "Bracer",
    DANGER: 8,
    BODY: tanks.nailgun.BODY,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 9,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 4,
                Y: 1.5,
                ANGLE: 22.5,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }, { delayIncrement: 0.5 }),
        ...weaponMirror({
            POSITION: {
                LENGTH: 19,
                WIDTH: 3,
                Y: -2,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.twin, g.nailgun, { size: 2 / 3 }]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 }),
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.twin, g.nailgun]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 5.5,
                WIDTH: 7,
                ASPECT: -1.8,
                X: 6.5
            }
        }
    ]
};
export const briskseer = {
    PARENT: "genericTank",
    LABEL: "Briskseer",
    DANGER: 8,
    STAT_NAMES: statnames.drone,
    BODY: tanks.dopeseer.BODY,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8,
                ANGLE: 90
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, g.doper, g.doper]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 4
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 0.5,
                ASPECT: -5,
                X: 9,
                ANGLE: 90
            }
        }
    ])
};
export const bruiser = {
    PARENT: "genericTank",
    LABEL: "Bruiser",
    DANGER: 8,
    GUNS: [
        {
            POSITION: {
                LENGTH: 21.5,
                WIDTH: 12
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.single]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 12,
                ASPECT: -1.6
            }
        }
    ]
};
export const canvasser = makeFlank(makeFlank(tanks.hunter, 3), 2, "Canvasser", { delayIncrement: 0.5 });
export const captrapper = makeCap({
    PARENT: "genericTank",
    LABEL: "Trapper",
    DANGER: 6,
    STAT_NAMES: statnames.mixed,
    BODY: {
        FOV: base.FOV * 1.2,
        SPEED: base.SPEED * 14 / 15
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 8
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 8,
                ASPECT: 1.5,
                X: 14
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
});
export const central = {
    PARENT: "genericTank",
    LABEL: "Central",
    DANGER: 8,
    BODY: {
        FOV: base.FOV * 1.2
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 25,
                WIDTH: 7
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.lowPower, g.machineGun, { recoil: 1.15 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 9.5,
                ASPECT: 1.25,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.gatlingGun, g.central]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 10.25,
                ASPECT: -1.8
            }
        }
    ]
};
export const circulator = {
    PARENT: "genericTank",
    LABEL: "Circulator",
    DANGER: 8,
    STAT_NAMES: statnames.drone,
    BODY: tanks.issuer.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 4.5,
                WIDTH: 10,
                X: 10.5
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 12,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner, g.doper, g.doper]),
                TYPE: "minion",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 4
            }
        },
        {
            POSITION: {
                LENGTH: 11.5,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 0.5,
                ASPECT: -5,
                X: 8
            }
        }
    ]
};
export const cleft = makeFlank({
    PARENT: "genericTank",
    DANGER: 7,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 19,
                WIDTH: 8,
                Y: -5.5,
                ANGLE: -25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.twin, g.doubleTwin, g.hewnDouble, { recoil: 1.15 }]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                Y: 5.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.doubleTwin, g.hewnDouble]),
                TYPE: "bullet"
            }
        }
    ], { delayIncrement: 0.5 })
}, 2, "Cleft", { extraStats: [g.doubleTwin] });
export const cleft_old = {
    PARENT: "genericTank",
    LABEL: "Cleft",
    DANGER: 8,
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 19,
                    WIDTH: 8,
                    Y: -5.5,
                    ANGLE: 155
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.twin, g.tripleShot, g.doubleTwin, g.hewnDouble, { recoil: 1.15 }]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: {
                    LENGTH: 20,
                    WIDTH: 8,
                    Y: 5.5,
                    ANGLE: 180
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot, g.doubleTwin, g.hewnDouble]),
                    TYPE: "bullet"
                }
            }
        ], { delayIncrement: 0.5 }),
        ...weaponMirror({
            POSITION: {
                LENGTH: 19,
                WIDTH: 8,
                Y: 2,
                ANGLE: 18,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot, g.doubleTwin, g.hewnDouble]),
                TYPE: "bullet"
            }
        }),
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.tripleShot, g.doubleTwin, g.hewnDouble]),
                TYPE: "bullet"
            }
        }
    ]
};
export const coordinator = {
    PARENT: "genericTank",
    LABEL: "Coordinator",
    STAT_NAMES: statnames.drone,
    BODY: tanks.director.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.single]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 6,
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 13.5,
                ASPECT: -1.45
            }
        }
    ]
};
export const conductor = {
    PARENT: "genericTank",
    LABEL: "Conductor",
    DANGER: 8,
    NECRO: [4],
    SIZE: 11.5,
    STAT_NAMES: statnames.drone,
    SHAPE: 4,
    MAX_CHILDREN: 15,
    BODY: tanks.underseer.BODY,
    INVISIBLE: tanks.manager.INVISIBLE,
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 5,
            WIDTH: 11,
            ASPECT: 1.2,
            X: 7.4,
            ANGLE: 90
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.8 }]),
            TYPE: "sunchip",
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "necro",
            WAIT_TO_CYCLE: true,
            DELAY_SPAWN: false
        }
    }, 2)
};
export const conjurer = {
    PARENT: "genericTank",
    LABEL: "Conjurer",
    DANGER: 8,
    NECRO: [4],
    SIZE: 11.5,
    STAT_NAMES: statnames.necro,
    SHAPE: 6,
    MAX_CHILDREN: 15,
    BODY: tanks.underseer.BODY,
    ...preset.placeholder,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 9,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 4.4,
                ANGLE: 60
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 8,
                ASPECT: 1.5,
                X: 7.4
            }
        }
    ], 3)
};
export const consolidation = {
    PARENT: "genericTank",
    LABEL: "Consolidation",
    DANGER: 8,
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 18,
            WIDTH: 8
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.spam]),
            TYPE: "bullet"
        }
    }, 4),
    TURRETS: weaponArray({
        TYPE: ["autoTankGun", { INDEPENDENT: true }],
        POSITION: {
            SIZE: 11,
            X: 8,
            ANGLE: 45,
            ARC: 190
        }
    }, 4)
};
export const integratordrive = makeDrive(integrator).output;
export const overangle = makeDope(tanks.triAngle, "Overangle", { angle: 90 });
export const pug = makeDope(tanks.fighter, "Pug", { ...preset.hybrid, renderBehind: true });
export const skater = makeDope(tanks.surfer, "Skater", { ...preset.hybrid, renderBehind: true });
export const conformer = makeDope(quadAngle, "Conformer", { ...preset.hybrid, renderBehind: true });
export const assimilator = {
    PARENT: "genericTank",
    LABEL: "Assimilator",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.triAngle.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 4.5,
                WIDTH: 10,
                X: 10.5,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 12,
                X: 15,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner, g.doper]),
                TYPE: ["minion", { INDEPENDENT: true }],
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 3
            }
        },
        {
            POSITION: {
                LENGTH: 11.5,
                WIDTH: 12,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8,
                ANGLE: 180
            }
        },
        ...tanks.triAngle.GUNS
    ]
};
export const consolidator = {
    PARENT: "genericTank",
    LABEL: "Consolidator",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.triAngle.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 11,
                WIDTH: 14,
                ASPECT: 1.3,
                X: 2,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.honcho, g.doper]),
                TYPE: ["drone", { INDEPENDENT: true }],
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 2,
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8,
                ANGLE: 180
            }
        },
        ...tanks.triAngle.GUNS
    ]
};
export const hightailer = {
    PARENT: "genericTank",
    LABEL: "Hightailer",
    DANGER: 7,
    STAT_NAMES: statnames.drone,
    BODY: tanks.booster.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 11,
                ASPECT: 1.3,
                X: 8,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.doper, g.doper]),
                TYPE: ["drone", { INDEPENDENT: true }],
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 2,
                WAIT_TO_CYCLE: true
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 0.5,
                ASPECT: -5,
                X: 8,
                ANGLE: 180
            }
        },

        ...tanks.booster.GUNS
    ]
};
export const controller = {
    PARENT: "genericTank",
    LABEL: "Controller",
    DANGER: 8,
    STAT_NAMES: statnames.drone,
    BODY: tanks.manager.BODY,
    INVISIBLE: tanks.manager.INVISIBLE,
    TOOLTIP: preset.tooltip.invisible,
    GUNS: [
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, { reload: 0.5 }, g.doper]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 8
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 10
            }
        }
    ]
};
export const coop = makeAuto({
    PARENT: "genericTank",
    LABEL: "Pen",
    DANGER: 7,
    STAT_NAMES: statnames.trap,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 8,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 13,
                ANGLE: 180,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.hexaTrapper]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 13
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.hexaTrapper]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ], 3)
}, "Coop");
export const cozen = makeAuto(makeFlank({
    PARENT: "genericTank",
    STAT_NAMES: statnames.mixed,
    GUNS: [
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 5,
                X: 8,
                ANGLE: 30
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone, { size: 0.65 }]),
                TYPE: "bullet"
            }
        },
        ...tanks.trapper.GUNS
    ]
}, 6, "", { extraStats: [g.hexaTrapper], delayIncrement: 0.5, danger: 7 }), "Cozen");
export const custodian = makeGuard(tanks.single, "Custodian");
export const cyclic = makeAuto("cyclone", "Cyclic", makeAutoPresets.hybrid);
export const dam = {
    PARENT: "genericTank",
    LABEL: "Dam",
    STAT_NAMES: statnames.mixed,
    DANGER: 8,
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 12,
                    WIDTH: 3.5,
                    Y: 7.25,
                    DELAY: 0.5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.twin, g.gunner, { speed: 1.2 }]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: {
                    LENGTH: 16,
                    WIDTH: 3.5,
                    Y: 3.75
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.twin, g.gunner, { speed: 1.2 }]),
                    TYPE: "bullet"
                }
            }
        ], { delayIncrement: 0.25 }),
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 8,
                    Y: 5.5,
                    ANGLE: 185
                }
            },
            {
                POSITION: {
                    LENGTH: 3.25,
                    WIDTH: 8,
                    ASPECT: 1.7,
                    X: 14,
                    Y: 5.5,
                    ANGLE: 185
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.twin]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], { delayIncrement: 0.5 })
    ]
};
export const darkmatter = {
    PARENT: "genericTank",
    LABEL: "Darkmatter",
    DANGER: 8,
    NECRO: [4],
    SIZE: 11.5,
    STAT_NAMES: statnames.necro,
    SHAPE: 4,
    MAX_CHILDREN: 14,
    BODY: tanks.necromancer.BODY,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 7.4,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, g.doper]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8
            }
        }
    ], 4, { delayIncrement: 0.75 })
};
export const decaTank = {
    PARENT: "genericTank",
    LABEL: "Deca Tank",
    DANGER: 8,
    GUNS: weaponArray([
        // Must be kept like this to preserve visual layering
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8,
                ANGLE: 36,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.spam]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.spam]),
                TYPE: "bullet"
            }
        }
    ], 5)
};
export const demise = {
    PARENT: "genericTank",
    LABEL: "Demise",
    DANGER: 8,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 12,
                ANGLE: 45,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.flankGuard, g.flankGuard, g.spam]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 12
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.flankGuard, g.flankGuard, g.spam]),
                TYPE: "bullet"
            }
        }
    ], 4)
};
export const designer = makeAuto({
    // Must be defined manually to preserve visual layering
    PARENT: "genericTank",
    DANGER: 8,
    FACING_TYPE: ["spin", { speed: 0.02 }],
    BODY: {
        FOV: base.FOV * 1.15,
        SPEED: base.SPEED * 1.125 // 4.7X
    },
    TURRETS: weaponArray([
        {
            TYPE: "architectGun",
            POSITION: {
                SIZE: 12,
                X: 8,
                ANGLE: 180,
                ARC: 190
            }
        },
        {
            TYPE: "architectGun",
            POSITION: {
                SIZE: 12,
                X: 8,
                ARC: 190
            }
        }
    ], 3)
}, "Designer");
export const doctor = {
    PARENT: "genericHealer",
    LABEL: "Doctor",
    STAT_NAMES: statnames.drone,
    ...preset.placeholder,
    GUNS: [
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 14,
                ASPECT: 1.3,
                X: 2
            }
        }
    ]
};
export const doperstorm = makeStorm(doper).output;
export const doubleCorvette = makeFlank({
    PARENT: "genericTank",
    LABEL: "Corvette",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 9,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 5,
                ANGLE: 90,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        },
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 12,
                    WIDTH: 3.5,
                    Y: 7.25,
                    DELAY: 0.5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: {
                    LENGTH: 16,
                    WIDTH: 3.5,
                    Y: 3.75
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }]),
                    TYPE: "bullet"
                }
            }
        ], { delayIncrement: 0.25 })
    ],
    UPGRADES_TIER_4: ["autoCorvette", "bracer", "doubleCorvette"]
}, 2, "Double Corvette", { extraStats: [g.doubleTwin] });
export const doubleFlankGunner = {
    PARENT: "genericTank",
    LABEL: "Double Flank Gunner",
    DANGER: 8,
    GUNS: [
        ...weaponArray([
            ...weaponMirror({
                POSITION: {
                    LENGTH: 19,
                    WIDTH: 2,
                    Y: -2.5,
                    ANGLE: 90
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.twin, { speed: 0.7, maxSpeed: 0.7 }, g.flankGuard, { recoil: 1.8 }]),
                    TYPE: "bullet"
                }
            }, { delayIncrement: 0.5 }),
            {
                POSITION: {
                    LENGTH: 12,
                    WIDTH: 11,
                    ANGLE: 90
                }
            }
        ], 2),
        ...tanks.doubleGunner.GUNS
    ]
};
export const doubleSpreadshot = makeFlank({
    PARENT: "genericTank",
    DANGER: 7,
    GUNS: [
        ...weaponMirror([{
            POSITION: {
                LENGTH: 14.5,
                WIDTH: 4,
                Y: 1,
                ANGLE: 56.5,
                DELAY: 4 / 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.artillery, g.twin, g.spreadshot]),
                TYPE: "bullet",
                LABEL: "Spread"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 4,
                Y: 1.2,
                ANGLE: 41.5,
                DELAY: 3 / 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.artillery, g.twin, g.spreadshot]),
                TYPE: "bullet",
                LABEL: "Spread"
            }
        },
        {
            POSITION: {
                LENGTH: 17.5,
                WIDTH: 4,
                Y: 1.4,
                ANGLE: 26.5,
                DELAY: 2 / 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.artillery, g.twin, g.spreadshot]),
                TYPE: "bullet",
                LABEL: "Spread"
            }
        },
        {
            POSITION: {
                LENGTH: 19,
                WIDTH: 4,
                Y: 1,
                ANGLE: 15,
                DELAY: 1 / 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.artillery, g.twin, g.spreadshot]),
                TYPE: "bullet",
                LABEL: "Spread"
            }
        }]),
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.spreadshotMain, g.spreadshot]),
                TYPE: "bullet"
            }
        }
    ]
}, 2, "Double Spreadshot", { extraStats: [g.doubleTwin] });
export const dualbar = {
    PARENT: "genericTank",
    LABEL: "Dualbar",
    DANGER: 8,
    BODY: {
        FOV: 1.25 * base.FOV
    },
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 40,
                WIDTH: 7,
                ANGLE: 90
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 9,
                ASPECT: -2,
                ANGLE: 90
            }
        }
    ], 2),
    TURRETS: weaponArray([
        {
            TYPE: "crowbarTurretTank",
            POSITION: {
                SIZE: 6,
                X: 19.5,
                ANGLE: 90,
                ARC: 180,
                LAYER: 1
            }
        },
        {
            TYPE: "crowbarTurretTank",
            POSITION: {
                SIZE: 6,
                X: 29.75,
                ANGLE: 90,
                ARC: 180,
                LAYER: 1
            }
        },
        {
            TYPE: "crowbarTurretTank",
            POSITION: {
                SIZE: 6,
                X: 40,
                ANGLE: 90,
                ARC: 180,
                LAYER: 1
            }
        }
    ], 2)
};
export const duo = {
    PARENT: "genericTank",
    LABEL: "Duo",
    DANGER: 8,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 21,
                WIDTH: 8,
                Y: 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.single]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 }),
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 18,
                ASPECT: -1.1
            }
        }
    ]
};
export const dustStorm = {
    PARENT: "genericTank",
    LABEL: "Dust Storm",
    DANGER: 8,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 9,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 5,
                ANGLE: 30
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.battleship, g.carrier, g.dustStorm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5,
                DELAY: 0.5,
                ANGLE: 60
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 9,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 5,
                ANGLE: 90,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.battleship, g.carrier, g.dustStorm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }
    ], 3, { delayIncrement: 0.5 })
};
export const ethereal = {
    PARENT: "genericTank",
    LABEL: "Ethereal",
    DANGER: 8,
    NECRO: [4],
    SIZE: 11.5,
    TOOLTIP: `Press ${key("override")} and wait to turn your drones invisible.`,
    STAT_NAMES: statnames.necro,
    SHAPE: 4,
    MAX_CHILDREN: 20,
    BODY: tanks.maleficitor.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 12,
                ASPECT: 1.2,
                X: 7.4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, g.maleficitor, g.doper]),
                TYPE: ["sunchip", { INVISIBLE: [0.06, 0.03] }],
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8
            }
        }
    ]
};
export const fenghuang = makeBird(tanks.focal, "Fenghuang");
export const flexedDouble = makeFlank(tanks.pentaShot, 2, "Flexed Double", { extraStats: [g.doubleTwin] });
export const foretrapper = makeFore({
    PARENT: "genericTank",
    LABEL: "Trapper",
    DANGER: 6,
    STAT_NAMES: statnames.mixed,
    BODY: {
        FOV: base.FOV * 1.2,
        SPEED: base.SPEED * 14 / 15
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 8
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 8,
                ASPECT: 1.5,
                X: 14
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
});
export const gadgetGun = {
    PARENT: "genericTank",
    LABEL: "Gadget Gun",
    DANGER: 8,
    GUNS: [
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 10,
                ASPECT: 1.4,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.single]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 11.3,
                ASPECT: -1.6
            }
        }
    ]
};
export const gale = {
    PARENT: "genericTank",
    LABEL: "Gale",
    DANGER: 8,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8,
                ANGLE: 45,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.spam]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.flankGuard, g.spam]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5,
                ANGLE: 30,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 3.5,
                ANGLE: 60
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        }
    ], 4)
};
export const guardrail = makeFlank(hutch, 2, "Guardrail", { extraStats: [g.doubleTwin] });
export const handler = {
    PARENT: "genericTank",
    LABEL: "Handler",
    DANGER: 8,
    STAT_NAMES: statnames.drone,
    BODY: tanks.spawner.BODY,
    INVISIBLE: tanks.manager.INVISIBLE,
    GUNS: [
        {
            POSITION: {
                LENGTH: 4.5,
                WIDTH: 10,
                ASPECT: -1.1,
                X: 10.5
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 12,
                ASPECT: -1.1,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
                TYPE: "minion",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 4
            }
        },
        {
            POSITION: {
                LENGTH: 3.5,
                WIDTH: 12,
                ASPECT: -1.1,
                X: 8
            }
        }
    ]
};
export const harpy = makeGunner(falcon, "Harpy", { gunLength: 20, noDeco: true, renderBehind: true });
export const hastener = {
    PARENT: "genericTank",
    LABEL: "Hastener",
    DANGER: 8,
    NECRO: [5],
    SHAPE: 5,
    SIZE: 11.5,
    STAT_NAMES: statnames.drone,
    BODY: tanks.pentaseer.BODY,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 11,
                ASPECT: 1.2,
                X: 7.4,
                ANGLE: 36
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.8, size: 1.5, health: 2 }, g.doper]),
                TYPE: "pentachip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 5
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8,
                ANGLE: 36
            }
        }
    ], { delayIncrement: 0.5 })
};
export const hewnFlankDouble = {
    PARENT: "genericTank",
    LABEL: "Hewn Flank Double",
    DANGER: 8,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                ANGLE: 90,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.doubleTwin, g.hewnDouble]),
                TYPE: "bullet"
            }
        }),
        ...weaponMirror({
            POSITION: {
                LENGTH: 19,
                WIDTH: 8,
                Y: -5.5,
                ANGLE: 155
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.twin, g.doubleTwin, g.hewnDouble, { recoil: 1.15 }]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 }),
        ...weaponArray(weaponMirror({
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                Y: 5.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.doubleTwin, g.hewnDouble]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 }), 2)
    ]
};
export const hewnGunner = {
    PARENT: "genericTank",
    LABEL: "Hewn Gunner",
    DANGER: 8,
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 10,
                    WIDTH: 3.5,
                    Y: -8.25,
                    ANGLE: -205,
                    DELAY: 0.75
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }, g.doubleTwin, g.hewnDouble, { recoil: 1.15 }]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 3.5,
                    Y: -4.75,
                    ANGLE: -205,
                    DELAY: 0.25
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }, g.doubleTwin, g.hewnDouble, { recoil: 1.15 }]),
                    TYPE: "bullet"
                }
            }
        ]),
        ...weaponArray(weaponMirror([
            {
                POSITION: {
                    LENGTH: 12,
                    WIDTH: 3.5,
                    Y: 7.25,
                    DELAY: 0.5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }, g.doubleTwin, g.hewnDouble]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: {
                    LENGTH: 16,
                    WIDTH: 3.5,
                    Y: 3.75
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, { speed: 1.2 }, g.doubleTwin, g.hewnDouble]),
                    TYPE: "bullet"
                }
            }
        ], { delayIncrement: 0.25 }), 2)
    ]
};
export const hewnTriple = {
    PARENT: "genericTank",
    LABEL: "Hewn Triple",
    DANGER: 8,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 19,
                WIDTH: 8,
                Y: -0.2,
                ANGLE: -160
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.twin, g.spam, g.doubleTwin, g.tripleTwin, g.hewnDouble, { recoil: 1.15 }]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 }),
        ...weaponMirror({
            POSITION: {
                LENGTH: 19,
                WIDTH: 8,
                Y: -5.5,
                ANGLE: -265
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.twin, g.spam, g.doubleTwin, g.tripleTwin, g.hewnDouble, { recoil: 1.15 }]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 }),
        ...weaponArray(weaponMirror({
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                Y: 5.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.spam, g.doubleTwin, g.tripleTwin, g.hewnDouble]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 }), 3),
        // TODO: Figure out what these two are supposed to be.
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 1,
                X: 8,
                ANGLE: 150
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 1,
                X: 8,
                ANGLE: -15
            }
        }
    ]
};
export const hexaHealer = makeFlank(tanks.healer, 6, "Hexa-Healer", { extraStats: [g.flankGuard] });
export const hexaMachine = makeAuto(makeFlank({
    PARENT: "genericTank",
    STAT_NAMES: statnames.trap,
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 7,
                ASPECT: 1.4
            }
        },
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 10,
                ASPECT: 1.3,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trapSpray, g.machineGun, { spray: 5 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
}, 6, "", { extraStats: [g.hexaTrapper], delayIncrement: 0.5, danger: 7 }), "Hexa-Machine");
export const hexaMech = makeAuto(makeFlank({
    PARENT: "genericTank",
    STAT_NAMES: statnames.trap,
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 8,
                ANGLE: 180,
                DELAY: 0.5
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 11,
                ANGLE: 180,
                DELAY: 0.5
            }
        },
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 7,
                ASPECT: 1.7,
                X: 15,
                ANGLE: 180,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "autoTrap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 8
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 11
            }
        },
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 7,
                ASPECT: 1.7,
                X: 15
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "autoTrap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
}, 3, "", { extraStats: [g.hexaTrapper], danger: 7 }), "Hexa-Mech");
export const hexaTrapGuard = makeAuto({
    PARENT: "genericTank",
    DANGER: 7,
    STAT_NAMES: statnames.mixed,
    HAS_NO_RECOIL: true,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic]),
                TYPE: "bullet"
            }
        },
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 7,
                    ANGLE: 360 / 7,
                    DELAY: 1 / 3
                }
            },
            {
                POSITION: {
                    LENGTH: 3,
                    WIDTH: 7,
                    ASPECT: 1.7,
                    X: 15,
                    ANGLE: 360 / 7,
                    DELAY: 1 / 3
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.hexaTrapper]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            },
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 7,
                    ANGLE: 360 / 7 * 2,
                    DELAY: 2 / 3
                }
            },
            {
                POSITION: {
                    LENGTH: 3,
                    WIDTH: 7,
                    ASPECT: 1.7,
                    X: 15,
                    ANGLE: 360 / 7 * 2,
                    DELAY: 2 / 3
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.hexaTrapper]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            },
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 7,
                    ANGLE: 360 / 7 * 3,
                    DELAY: 1
                }
            },
            {
                POSITION: {
                    LENGTH: 3,
                    WIDTH: 7,
                    ASPECT: 1.7,
                    X: 15,
                    ANGLE: 360 / 7 * 3,
                    DELAY: 1
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.hexaTrapper]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], { delayOverflow: true })
    ]
}, "Hexa-Trap Guard");
export const hipwatch = {
    PARENT: "genericTank",
    LABEL: "Hipwatch",
    DANGER: 8,
    GUNS: tanks.doubleTwin.GUNS,
    TURRETS: weaponArray({
        TYPE: ["autoTankGun", { INDEPENDENT: true }],
        POSITION: {
            SIZE: 11,
            X: 8,
            ANGLE: 90,
            ARC: 190
        }
    }, 2)
};
export const honchostorm = makeStorm(honcho).output;
export const injection = {
    PARENT: "genericHealer",
    LABEL: "Injection",
    BODY: tanks.hunter.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 6,
                ASPECT: -0.4,
                X: 14
            }
        },
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 7,
                ASPECT: -0.4,
                X: 14
            }
        },
        {
            POSITION: {
                LENGTH: 24,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.healer, g.sniper, g.hunter, g.hunterSecondary]),
                TYPE: "healerBullet"
            }
        },
        {
            POSITION: {
                LENGTH: 21,
                WIDTH: 11,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.healer, g.sniper, g.hunter]),
                TYPE: "healerBullet"
            }
        }
    ]
};
export const inspector = {
    PARENT: "genericTank",
    LABEL: "Inspector",
    DANGER: 8,
    STAT_NAMES: statnames.drone,
    BODY: tanks.overseer.BODY,
    INVISIBLE: tanks.manager.INVISIBLE,
    GUNS: weaponMirror({
        POSITION: {
            LENGTH: 5,
            WIDTH: 11,
            ASPECT: 1.3,
            X: 8,
            ANGLE: 90
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.overseer, { size: 1 / 0.85 }]),
            TYPE: "drone",
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "drone",
            WAIT_TO_CYCLE: true,
            MAX_CHILDREN: 4
        }
    })
};
export const intern = {
    PARENT: "genericHealer",
    LABEL: "Intern",
    BODY: tanks.assassin.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 9,
                ASPECT: -0.4,
                X: 14
            }
        },
        {
            POSITION: {
                LENGTH: 25,
                WIDTH: 10
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.healer, g.sniper, g.assassin]),
                TYPE: "healerBullet"
            }
        }
    ]
};
export const leader = {
    PARENT: "genericTank",
    LABEL: "Leader",
    DANGER: 8,
    STAT_NAMES: statnames.drone,
    BODY: tanks.manager.BODY,
    INVISIBLE: [0, 1],
    TOOLTIP: preset.tooltip.fullInvisible,
    GUNS: [
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 13,
                ASPECT: 1.3,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.overseer, { reload: 0.5 }]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                WAIT_TO_CYCLE: true,
                MAX_CHILDREN: 8
            }
        }
    ]
};
export const marine = makeGunner(tanks.ranger, "Marine");
export const megaAutoDirectordrive = makeAuto(directordrive, "Mega Auto-Directordrive", makeAutoPresets.driveMega);
export const megaAutoDouble = makeAuto(tanks.doubleTwin, "Mega Auto-Double", makeAutoPresets.mega);
export const megaHexaTrapper = makeAuto(makeFlank(tanks.trapper, 6, "", { extraStats: [g.hexaTrapper], delayIncrement: 0.5, danger: 7 }), "Mega Auto-Hexa-Trapper", makeAutoPresets.mega);
export const minister = {
    PARENT: "genericTank",
    LABEL: "Minister",
    DANGER: 8,
    STAT_NAMES: statnames.drone,
    BODY: honcho.BODY,
    INVISIBLE: tanks.manager.INVISIBLE,
    GUNS: [
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 15,
                ASPECT: 1.3,
                X: 2
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.honcho]),
                TYPE: "drone",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "drone",
                MAX_CHILDREN: 3,
                WAIT_TO_CYCLE: true
            }
        }
    ]
};
export const mono = {
    PARENT: "genericTank",
    LABEL: "Mono",
    DANGER: 8,
    GUNS: [
        {
            POSITION: {
                LENGTH: 21,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.single, g.single]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 13.5,
                WIDTH: 12
            }
        },
        {
            POSITION: {
                LENGTH: 3.5,
                WIDTH: 8,
                ASPECT: -1.5,
                X: 13.5
            }
        }
    ]
};
export const octoTrapper = makeAuto(makeFlank(tanks.trapper, 8, "", { extraStats: [g.hexaTrapper], delayIncrement: 0.5, danger: 7 }), "Octo-Trapper");
export const ointment = {
    PARENT: "genericHealer",
    LABEL: "Ointment",
    BODY: tanks.rifle.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 13
            }
        },
        {
            POSITION: {
                LENGTH: 11,
                WIDTH: 7,
                ASPECT: -0.4,
                X: 14
            }
        },
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.healer, g.sniper, g.rifle]),
                TYPE: "healerBullet"
            }
        }
    ]
};
export const orbitalStrike = {
    PARENT: "genericTank",
    LABEL: "Orbital Strike",
    DANGER: 8,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 14,
                ANGLE: 180,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer, g.flankGuard, g.flankGuard]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 20.5,
                WIDTH: 14
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.destroyer, g.flankGuard, g.flankGuard]),
                TYPE: "bullet"
            }
        }
    ], 3)
};
export const overdoubleGunner = makeOver({
    PARENT: "genericTank",
    DANGER: 7,
    BODY: tanks.overgunner.BODY,
    GUNS: weaponArray([
        ...weaponMirror({
            POSITION: {
                LENGTH: 19,
                WIDTH: 2,
                Y: -2.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.twin, { speed: 0.7, maxSpeed: 0.7 }, g.flankGuard, { recoil: 1.8 }, g.doubleTwin]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 }),
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 11
            }
        }
    ], 2)
}, "Overdouble Gunner", { angle: 90, renderBehind: true });
export const overdoubleTwin = makeOver(tanks.doubleTwin, "Overdouble Twin", { angle: 90, renderBehind: true });
export const overnailer = makeOver(tanks.nailgun, "Overnailer");
export const overstorm = makeStorm(tanks.overseer, "Overstorm").output;
export const parasite = {
    PARENT: "genericTank",
    LABEL: "Parasite",
    DANGER: 8,
    NECRO: [0],
    SIZE: 11.5,
    STAT_NAMES: statnames.necro,
    BODY: tanks.infestor.BODY,
    GUNS: weaponArray(weaponMirror([
        {
            POSITION: {
                LENGTH: 10,
                WIDTH: 6,
                ASPECT: 1.2,
                X: 3,
                Y: 5,
                ANGLE: 90
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5 }, g.doper]),
                TYPE: "eggchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 10
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 1,
                ASPECT: -5,
                X: 8,
                Y: 5,
                ANGLE: 90
            }
        }
    ]), 2)
};
export const physician = {
    PARENT: "genericSmasher",
    LABEL: "Physician",
    HEALING_TANK: true,
    FACING_TYPE: ["spin", { speed: 0.02 }],
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 0,
            WIDTH: 0
        }
    }, 12),
    TURRETS: [
        ...weaponArray({
            TYPE: ["pentagonHat_spin", { COLOR: "black" }],
            POSITION: { SIZE: 20 }
        }, 4),
        {
            TYPE: "healerHat",
            POSITION: {
                SIZE: 13,
                LAYER: 1
            }
        }
    ]
};
export const protector = {
    PARENT: "genericTank",
    LABEL: "Protector",
    DANGER: 8,
    BODY: {
        FOV: 1.25 * base.FOV
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 18,
                WIDTH: 12
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.pounder]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 17,
                WIDTH: 13
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.setTrap]),
                TYPE: "setTrap",
                STAT_CALCULATOR: "block"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 13,
                ASPECT: -1.3,
                X: 6
            }
        }
    ]
};
export const quadTwin = makeFlank(tanks.twin, 4, "Quad Twin", { extraStats: [g.spam, g.doubleTwin, g.tripleTwin], danger: 8 });
export const quintuplet = {
    PARENT: "genericTank",
    LABEL: "Quintuplet",
    DANGER: 8,
    GUNS: [
        ...weaponMirror([{
            POSITION: {
                LENGTH: 16,
                WIDTH: 10,
                Y: 5,
                DELAY: 2 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, g.quintuplet]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 19,
                WIDTH: 10,
                Y: 3,
                DELAY: 1 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, g.quintuplet]),
                TYPE: "bullet"
            }
        }]),
        {
            POSITION: {
                LENGTH: 22,
                WIDTH: 10
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.triplet, g.quintuplet]),
                TYPE: "bullet"
            }
        }
    ]
};
export const ransacker = makeGuard(tanks.rifle, "Ransacker");
export const refuge = makeAuto({
    PARENT: "genericTank",
    DANGER: 7,
    STAT_NAMES: statnames.mixed,
    BODY: tanks.cruiser.BODY,
    GUNS: [
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 9
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 9,
                    ASPECT: 1.5,
                    X: 14
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.hexaTrapper, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], 6, { delayIncrement: 0.5 }),
        ...weaponArray({
            POSITION: {
                LENGTH: 7.75,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 5,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }, 3, { delayIncrement: 1 / 3 })
    ]
}, "Refuge");
export const ruination = {
    PARENT: "genericTank",
    LABEL: "Ruination",
    DANGER: 8,
    GUNS: weaponArray([
        ...weaponArray([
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
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.launcher]),
                    TYPE: "launcherMissile",
                    STAT_CALCULATOR: "sustained"
                }
            }
        ], 2, { delayIncrement: 0.5 })
    ], 3)
};
export const sailor = {
    PARENT: "genericTank",
    LABEL: "Sailor",
    DANGER: 8,
    FACING_TYPE: "locksFacing",
    STAT_NAMES: statnames.swarm,
    BODY: tanks.mosey.BODY,
    GUNS: weaponMirror([
        {
            POSITION: {
                LENGTH: 9,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 5,
                Y: 4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm, g.doper, g.doper]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        },
        {
            POSITION: {
                LENGTH: 8,
                WIDTH: 0.5,
                ASPECT: -2.5,
                X: 8,
                Y: 4
            }
        }
    ], { delayIncrement: 0.5 })
};
export const scatterer = {
    PARENT: "genericTank",
    LABEL: "Scatterer",
    DANGER: 8,
    GUNS: [
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 10,
                ASPECT: 1.4,
                X: 11
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 10,
                ASPECT: 1.4,
                X: 8,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun]),
                TYPE: "bullet"
            }
        }
    ]
};
export const scrimmer = {
    PARENT: "genericTank",
    LABEL: "Scrimmer",
    DANGER: 8,
    BODY: tanks.triAngle.BODY,
    TURRETS: [
        {
            POSITION: {
                SIZE: 9,
                X: 8,
                Y: -1,
                ANGLE: 90,
                ARC: 170
            },
            TYPE: "autoTankGun"
        },
        {
            POSITION: {
                SIZE: 9,
                X: 8,
                Y: 1,
                ANGLE: -90,
                ARC: 170
            },
            TYPE: "autoTankGun"
        }
    ],
    GUNS: tanks.triAngle.GUNS
};
export const scuffler = makeFlank({
    PARENT: "genericTank",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 11,
                ANGLE: 90
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.twin]),
                TYPE: "bullet"
            }
        },
        ...weaponMirror({
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                Y: 5.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 })
    ]
}, 2, "Scuffler", { extraStats: [g.doubleTwin] });
export const sealer = makeFlank(cog, 2, "Sealer", { extraStats: [g.doubleTwin] });
export const sequence = {
    PARENT: "genericTank",
    LABEL: "Sequence",
    DANGER: 8,
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 20.5,
            WIDTH: 12
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.flankGuard, g.flankGuard]),
            TYPE: "bullet"
        }
    }, 3),
    TURRETS: weaponArray({
        TYPE: ["megaAutoTankGun", { INDEPENDENT: true }],
        POSITION: {
            SIZE: 14,
            X: 8,
            ANGLE: 180,
            ARC: 190
        }
    }, 3)
};
export const setup = makeFlank(expeller, 2, "Setup", { extraStats: [g.doubleTwin] });
export const sharpshooter = {
    PARENT: "genericTank",
    LABEL: "Sharpshooter",
    DANGER: 8,
    BODY: tanks.sniper.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 25,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.sniper, g.single]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 5.5,
                WIDTH: 8,
                ASPECT: -1.8,
                X: 6.5
            }
        }
    ]
};
export const skewnDouble = {
    PARENT: "genericTank",
    LABEL: "Skewn Double",
    DANGER: 8,
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 16,
                    WIDTH: 8,
                    Y: 5.5,
                    ANGLE: 225
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.twin, g.doubleTwin, g.hewnDouble, { recoil: 1.15 }]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: {
                    LENGTH: 19,
                    WIDTH: 8,
                    Y: -5.5,
                    ANGLE: 155
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.twin, g.doubleTwin, g.hewnDouble, { recoil: 1.15 }]),
                    TYPE: "bullet"
                }
            }
        ], { delayIncrement: 0.5 }),
        ...weaponArray(weaponMirror({
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                Y: 5.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.doubleTwin, g.hewnDouble]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 }), 2)
    ]
};
export const { output: spawnerstorm, makeStormProjectile: stormAutoMinion } = makeStorm(tanks.spawner, "Spawnerstorm", projectiles.minion);
export const splitDouble = makeFlank(splitShot, 2, "Split Double", { extraStats: [g.doubleTwin] });
export const superintendent = {
    PARENT: "genericTank",
    LABEL: "Superintendent",
    DANGER: 8,
    FACING_TYPE: "locksFacing",
    STAT_NAMES: statnames.swarm,
    BODY: tanks.cruiser.BODY,
    INVISIBLE: tanks.manager.INVISIBLE,
    GUNS: weaponMirror({
        POSITION: {
            LENGTH: 9,
            WIDTH: 8.2,
            ASPECT: 0.6,
            X: 4,
            Y: 4
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.swarm]),
            TYPE: "swarm",
            STAT_CALCULATOR: "swarm"
        }
    }, { delayIncrement: 0.5 })
};
export const tailer = makeGunner(tanks.stalker, "Tailer");
export const tempest_AR = {
    PARENT: "genericTank",
    LABEL: "Tempest",
    DANGER: 8,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 2.5,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 2.5,
                X: 8,
                ANGLE: 20,
                DELAY: 2 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 6,
                WIDTH: 2.5,
                X: 8,
                ANGLE: 40,
                DELAY: 1 / 3
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        }
    ], 6)
};
export const ternion = makeFlank(tanks.single, 3, "Ternion", { extraStats: [g.flankGuard] });
ternion.BODY = tanks.flankGuard.BODY;
export const tornado_AR = {
    PARENT: "genericTank",
    LABEL: "Tornado",
    DANGER: 8,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 5.5,
                ANGLE: 90,
                DELAY: 0.75
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 5.5,
                ANGLE: 30,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 5.5,
                ANGLE: 60,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 5.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        }
    ], 3)
};
export const tricker = {
    PARENT: "genericTank",
    LABEL: "Tricker",
    STAT_NAMES: statnames.trap,
    DANGER: 8,
    GUNS: [
        {
            POSITION: {
                LENGTH: 16,
                WIDTH: 7
            }
        },
        {
            POSITION: {
                LENGTH: 3,
                WIDTH: 7,
                ASPECT: 1.7,
                X: 16
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.single]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: {
                LENGTH: 5.5,
                WIDTH: 7,
                ASPECT: -1.8,
                X: 6.5
            }
        }
    ]
};
export const tripleAutoDirectordrive = makeAuto(tanks.directordrive, "Triple Auto-Directordrive", makeAutoPresets.driveTriple);
export const tripleAutoDouble = makeAuto(tanks.doubleTwin, "Triple Auto-Double", makeAutoPresets.triple);
export const tripleFlankTwin = makeFlank({
    PARENT: "genericTank",
    DANGER: 7,
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                ANGLE: 60,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.doubleTwin]),
                TYPE: "bullet"
            }
        },
        ...weaponMirror({
            POSITION: {
                LENGTH: 20,
                WIDTH: 8,
                Y: 5.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.doubleTwin]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 })
    ]
}, 3, "Triple Flank Twin", { extraStats: [g.spam, g.doubleTwin, g.tripleTwin] });
export const tripleGunner = makeFlank(tanks.gunner, 3, "Triple Gunner", { extraStats: [g.spam, g.doubleTwin, g.tripleTwin], danger: 8 });
export const tripleHexaTrapper = makeAuto(makeFlank(tanks.trapper, 6, "", { extraStats: [g.hexaTrapper], delayIncrement: 0.5, danger: 7 }), "Triple Auto-Hexa-Trapper", makeAutoPresets.triple);
export const trove = {
    PARENT: "genericTank",
    LABEL: "Trove",
    DANGER: 8,
    GUNS: [
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 3.5,
                X: 8,
                Y: 1,
                ANGLE: 10,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 3.5,
                X: 8,
                Y: -1,
                ANGLE: 80,
                DELAY: 0.75
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 3.5,
                X: 8,
                Y: 1,
                ANGLE: 100
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 3.5,
                X: 8,
                Y: -1,
                ANGLE: 170,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 3.5,
                X: 8,
                Y: 1,
                ANGLE: -170,
                DELAY: 0.75
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 3.5,
                X: 8,
                Y: -1,
                ANGLE: -100,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 3.5,
                X: 8,
                Y: 1,
                ANGLE: -80,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        },
        {
            POSITION: {
                LENGTH: 7,
                WIDTH: 3.5,
                X: 8,
                Y: -1,
                ANGLE: -10
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        }
    ],
    TURRETS: weaponArray({
        TYPE: ["auto4gun", { INDEPENDENT: true }],
        POSITION: {
            SIZE: 13,
            X: 6,
            ANGLE: 45,
            ARC: 190
        }
    }, 4)
};
export const unity = {
    PARENT: "genericTank",
    LABEL: "Unity",
    DANGER: 8,
    GUNS: [
        ...weaponArray({
            POSITION: {
                LENGTH: 17,
                WIDTH: 3.5,
                ANGLE: 30,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.twin, g.gunner, g.cyclone]),
                TYPE: "bullet"
            }
        }, 6, { delayIncrement: 0.5 }),
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 20.5,
                    WIDTH: 12,
                    ANGLE: 180,
                    DELAY: 0.5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.flankGuard, g.flankGuard]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: {
                    LENGTH: 20.5,
                    WIDTH: 12
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.pounder, g.flankGuard, g.flankGuard]),
                    TYPE: "bullet"
                }
            }
        ], 3)
    ]
};
export const { output: vortex_AR, makeVortexProjectile: vortexDrone } = makeVortex(tanks.director, "Vortex");
export const vulcan = {
    PARENT: "genericTank",
    LABEL: "Vulcan",
    DANGER: 8,
    BODY: {
        FOV: base.FOV * 1.1
    },
    ...preset.placeholder,
    GUNS: [
        {
            POSITION: {
                LENGTH: 30,
                WIDTH: 1.5,
                Y: -4.45
            }
        },
        {
            POSITION: {
                LENGTH: 30,
                WIDTH: 1.5,
                Y: 4.45
            }
        },
        {
            POSITION: {
                LENGTH: 30,
                WIDTH: 1.5,
                Y: 2.5
            }
        },
        {
            POSITION: {
                LENGTH: 30,
                WIDTH: 1.5,
                Y: -2.5
            }
        },
        {
            POSITION: {
                LENGTH: 30,
                WIDTH: 1.5
            }
        },
        {
            POSITION: {
                LENGTH: 12,
                WIDTH: 14
            }
        },
        {
            POSITION: {
                LENGTH: 5,
                WIDTH: 14,
                X: 20
            }
        }
    ]
};
export const waarrkwaarrk = makeFlank(waarrk, 2, "Waarrkwaarrk", { extraStats: [g.doubleTwin] });
export const warkwarkwark = makeFlank(wark, 3, "Warkwarkwark", { extraStats: [g.spam, g.doubleTwin, g.tripleTwin], danger: 8 });
export const warkwawarkrk = {
    PARENT: "genericTank",
    LABEL: "Warkwawarkrk",
    STAT_NAMES: statnames.trap,
    DANGER: 8,
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 8,
                    Y: -5.5,
                    ANGLE: 155
                }
            },
            {
                POSITION: {
                    LENGTH: 3.25,
                    WIDTH: 8,
                    ASPECT: 1.7,
                    X: 14,
                    Y: -5.5,
                    ANGLE: 155
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.twin]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], { delayIncrement: 0.5 }),
        ...weaponArray(weaponMirror([
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 8,
                    Y: 5.5,
                    ANGLE: 5
                }
            },
            {
                POSITION: {
                    LENGTH: 3.25,
                    WIDTH: 8,
                    ASPECT: 1.7,
                    X: 14,
                    Y: 5.5,
                    ANGLE: 5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.twin]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], { delayIncrement: 0.5 }), 2)
    ]
};
export const warkwawawark = {
    PARENT: "genericTank",
    LABEL: "Warkwawawark",
    DANGER: 8,
    STAT_NAMES: statnames.trap,
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 8,
                    ANGLE: 90
                }
            },
            {
                POSITION: {
                    LENGTH: 3.25,
                    WIDTH: 8,
                    ASPECT: 1.7,
                    X: 14,
                    ANGLE: 90
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.twin, g.doubleTwin]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ]),
        ...tanks.warkwark.GUNS
    ]
};
export const whirlwind_AR = /*makeAuto(*/{
    PARENT: "genericTank",
    LABEL: "Whirlwind",
    DANGER: 8, //7,
    GUNS: weaponArray([
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 3.5
            }
        },
        {
            POSITION: {
                LENGTH: 2.2,
                WIDTH: 3.5,
                ASPECT: 1.7,
                X: 14
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.flankGuard, g.flankGuard, g.cyclone, { size: 1.25 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 3.5,
                ANGLE: 30
            }
        },
        {
            POSITION: {
                LENGTH: 2.2,
                WIDTH: 3.5,
                ASPECT: 1.7,
                X: 14,
                ANGLE: 30,
                DELAY: 0.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.flankGuard, g.flankGuard, g.cyclone, { size: 1.25 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 3.5,
                ANGLE: 60
            }
        },
        {
            POSITION: {
                LENGTH: 2.2,
                WIDTH: 3.5,
                ASPECT: 1.7,
                X: 14,
                ANGLE: 60,
                DELAY: 0.25
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.flankGuard, g.flankGuard, g.cyclone, { size: 1.25 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 3.5,
                ANGLE: 90
            }
        },
        {
            POSITION: {
                LENGTH: 2.2,
                WIDTH: 3.5,
                ASPECT: 1.7,
                X: 14,
                ANGLE: 90,
                DELAY: 0.75
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, g.flankGuard, g.flankGuard, g.cyclone, { size: 1.25 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ], 3)
};//, "Whirlwind");
export const wrench = {
    PARENT: "genericTank",
    LABEL: "Wrench",
    DANGER: 8,
    BODY: {
        FOV: 1.25 * base.FOV
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 75,
                WIDTH: 7
            }
        },
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 9,
                ASPECT: -2
            }
        }
    ],
    TURRETS: [
        {
            TYPE: "crowbarTurretTank",
            POSITION: {
                SIZE: 6,
                X: 54.5,
                ARC: 180,
                LAYER: 1
            }
        },
        {
            TYPE: "crowbarTurretTank",
            POSITION: {
                SIZE: 6,
                X: 64.75,
                ARC: 180,
                LAYER: 1
            }
        },
        {
            TYPE: "crowbarTurretTank",
            POSITION: {
                SIZE: 6,
                X: 75,
                ARC: 180,
                LAYER: 1
            }
        }
    ]
};

export const blockbuster = makeBomber(tanks.builder, "Blockbuster", { reverse: true, addFront: true, renderBehind: true });
export const nuker = makeBomber(pen, "Nuker", { reverse: true, addFront: true, renderBehind: true });
export const bolter = makeBomber(mech, "Bolter", { reverse: true, addFront: true });
export const shiver = makeBomber(machineTrapper, "Shiver", { reverse: true, addFront: true, renderBehind: true });
export const raider = makeBomber(tanks.bushwhacker, "Raider", { renderBehind: true });
export const dh98 = makeBomber(tanks.gunnerTrapper, "DH.98");
export const whizzer = makeBomber(peashooter, "Whizzer");

// B 17 is tri trap guard bomber
// Fleeter is quad angle bomber
// Underminer is doper hybrid bomber
export const assaulter = {
    PARENT: "genericTank",
    LABEL: "Assaulter",
    DANGER: 8,
    BODY: {
        HEALTH: base.HEALTH * 0.4,
        SHIELD: base.SHIELD * 0.4,
        DENSITY: base.DENSITY * 0.3
    },
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 8,
                    ANGLE: 115,
                    DELAY: 0.6
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle]),
                    TYPE: "bullet",
                    LABEL: "Wing"
                }
            }
        ]),
        ...tanks.bomber.GUNS
    ]
};
export const blitz = {
    PARENT: "genericTank",
    LABEL: "Blitz",
    DANGER: 8,
    BODY: {
        DENSITY: base.DENSITY * 0.6
    },
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 16,
                    WIDTH: 8,
                    Y: -1,
                    ANGLE: 90
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.triAngleFront]),
                    TYPE: "bullet",
                    LABEL: "Side"
                }
            }
        ]),
        ...tanks.bomber.GUNS
    ]
};
export const rider = {
    PARENT: "genericTank",
    LABEL: "Rider",
    DANGER: 8,
    BODY: {
        DENSITY: base.DENSITY * 0.6
    },
    GUNS: [
        ...weaponMirror([{
            POSITION: {
                LENGTH: 7,
                WIDTH: 7.5,
                ASPECT: 0.6,
                X: 7,
                Y: 1,
                ANGLE: -90
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: "autoswarm",
                STAT_CALCULATOR: "swarm"
            }
        }]),
        ...tanks.bomber.GUNS
    ]
};

export const b17 = {
    PARENT: "genericTank",
    LABEL: "B-17",
    DANGER: 7,
    BODY: {
        DENSITY: base.DENSITY * 0.6
    },
    GUNS: [
        {
            POSITION: {
                LENGTH: 20,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.triAngleFront]),
                TYPE: "bullet",
                LABEL: "Front"
            }
        },
        ...weaponMirror([{
            POSITION: {
                LENGTH: 18,
                WIDTH: 8,
                ANGLE: 130,
                DELAY: 0.1
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle]),
                TYPE: "bullet",
                LABEL: "Wing"
            }
        },
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 8,
                ANGLE: 130
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 11,
                ANGLE: 130
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }]),
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 8,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 13,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
};
export const fleeter = {
    PARENT: "genericTank",
    LABEL: "Fleeter",
    DANGER: 7,
    BODY: {
        DENSITY: base.DENSITY * 0.6
    },
    TURRETS: [
        {
            POSITION: {
                SIZE: 9,
                X: 8,
                ANGLE: 45,
                ARC: 190
            },
            TYPE: "autoTankGun"
        },
        {
            POSITION: {
                SIZE: 9,
                X: 8,
                ANGLE: -45,
                ARC: 190
            },
            TYPE: "autoTankGun"
        }
    ],
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 18,
                WIDTH: 8,
                ANGLE: 130,
                DELAY: 0.1
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle]),
                TYPE: "bullet",
                LABEL: "Wing"
            }
        }),
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 8,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 8,
                ASPECT: 1.7,
                X: 13,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        }
    ]
};
export const underminer = makeDope(tanks.bomber, "Underminer", preset.hybrid);

export const autoBomber = makeAuto(tanks.bomber);
export const striker = {
    PARENT: "genericTank",
    LABEL: "Striker",
    STAT_NAMES: statnames.mixed,
    DANGER: 7,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                Y: 4,
                ANGLE: -140
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle]),
                TYPE: "bullet",
                LABEL: "Wing"
            }
        }),
        ...tanks.bulwark.GUNS
    ]
};



export const wizard = {
    PARENT: "genericTank",
    LABEL: "Wizard",
    DANGER: 8,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 6,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 7,
                    ASPECT: 1.6,
                    X: 5,
                    ANGLE: 60,
                    DELAY: 1 / 5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                    TYPE: "sunchip",
                    AUTOFIRE: true,
                    SYNCS_SKILLS: true,
                    STAT_CALCULATOR: "necro",
                    WAIT_TO_CYCLE: true,
                    DELAY_SPAWN: false,
                    MAX_CHILDREN: 2
                }
            },
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 7,
                    ASPECT: 1.6,
                    ANGLE: 60,
                    DELAY: 2 / 5
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                    TYPE: "sunchip",
                    AUTOFIRE: true,
                    SYNCS_SKILLS: true,
                    STAT_CALCULATOR: "necro",
                    WAIT_TO_CYCLE: true,
                    DELAY_SPAWN: false,
                    MAX_CHILDREN: 2
                }
            }
        ], { delayIncrement: 2 / 5 }),
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 7,
                ASPECT: 1.6,
                ANGLE: 180,
                DELAY: 1
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 2
            }
        },
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 9
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 9,
                    ASPECT: 1.5,
                    X: 14
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], 3)
    ]
};

export const enigma = {
    PARENT: "genericTank",
    LABEL: "Enigma",
    DANGER: 8,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 6,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 14,
                WIDTH: 9,
                ASPECT: 1.2,
                ANGLE: 60
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, g.maleficitor, { reload: 0.5, size: 14 / 9, damage: 0.95 }]),
                TYPE: ["sunchip", { INVISIBLE: [0.06, 0.03] }],
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 2
            }
        }, { delayIncrement: 0.5 }),
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 9
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 9,
                    ASPECT: 1.5,
                    X: 14
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], 3)
    ]
};

export const virtuoso = {
    PARENT: "genericTank",
    LABEL: "Virtuoso",
    DANGER: 8,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 6,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 7,
                    ASPECT: 1.6,
                    ANGLE: 180
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }, g.doper]),
                    TYPE: "sunchip",
                    AUTOFIRE: true,
                    SYNCS_SKILLS: true,
                    STAT_CALCULATOR: "necro",
                    WAIT_TO_CYCLE: true,
                    DELAY_SPAWN: false,
                    MAX_CHILDREN: 2
                }
            },
            {
                POSITION: {
                    LENGTH: 6,
                    WIDTH: 1,
                    ASPECT: -5,
                    X: 8,
                    ANGLE: 60
                }
            }
        ], 3, { delayIncrement: 1 / 3 }),
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 9
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 9,
                    ASPECT: 1.5,
                    X: 14
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], 3)
    ]
};

export const brainiac = {
    PARENT: "genericTank",
    LABEL: "Brainiac",
    DANGER: 8,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 6,
    BODY: tanks.underseer.BODY,
    GUNS: weaponArray({
        POSITION: {
            LENGTH: 14,
            WIDTH: 7,
            ASPECT: 1.6,
            ANGLE: 180
        },
        PROPERTIES: {
            SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
            TYPE: "sunchip",
            AUTOFIRE: true,
            SYNCS_SKILLS: true,
            STAT_CALCULATOR: "necro",
            WAIT_TO_CYCLE: true,
            DELAY_SPAWN: false,
            MAX_CHILDREN: 2
        }
    }, 3, { delayIncrement: 1 / 3 }),
    TURRETS: tanks.architect.TURRETS
};

export const einstein = {
    PARENT: "genericTank",
    LABEL: "Einstein",
    DANGER: 8,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 6,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponArray({
            POSITION: {
                LENGTH: 14,
                WIDTH: 7,
                ASPECT: 1.6,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 2
            }
        }, 3, { delayIncrement: 1 / 3 }),
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 15
                }
            },
            {
                POSITION: {
                    LENGTH: 12,
                    WIDTH: 11
                }
            },
            {
                POSITION: {
                    LENGTH: 3,
                    ASPECT: 1.7,
                    X: 15
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, g.flankGuard]),
                    TYPE: "autoTrap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], 3)
    ]
};

export const maestro = {
    PARENT: "genericTank",
    LABEL: "Maestro",
    DANGER: 8,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 6,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponArray({
            POSITION: {
                LENGTH: 14,
                WIDTH: 7,
                ASPECT: 1.6,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 2
            }
        }, 3, { delayIncrement: 1 / 3 }),
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 15,
                    WIDTH: 9,
                    ASPECT: 1.4
                }
            },
            {
                POSITION: {
                    LENGTH: 3,
                    WIDTH: 13,
                    ASPECT: 1.3,
                    X: 15
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trapSpray, g.machineGun, { size: 2 / 3, spray: 5 }]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], 3)
    ]
};

export const oasis = makeAuto({
    PARENT: "genericTank",
    DANGER: 7,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 6,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 9
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 9,
                    ASPECT: 1.5,
                    X: 14
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], 6, { delayIncrement: 0.5 }),
        ...weaponArray({
            POSITION: {
                LENGTH: 14,
                WIDTH: 7,
                ASPECT: 1.6,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 2
            }
        }, 3, { delayIncrement: 1 / 3 })
    ]
}, "Oasis");

export const scholar = {
    PARENT: "genericTank",
    LABEL: "Scholar",
    DANGER: 8,
    NECRO: [5],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 7.5,
    BODY: tanks.underseer.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 9
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 9,
                ASPECT: 1.5,
                X: 14
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 9,
                    ANGLE: 360 / (7 / 2)
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 9,
                    ASPECT: 1.5,
                    X: 14,
                    ANGLE: 360 / (7 / 2)
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ]),
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 7,
                    ASPECT: 1.6,
                    ANGLE: 360 / 7,
                    DELAY: 1 / 7
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.8, size: 2, health: 2 }]),
                    TYPE: "pentachip",
                    AUTOFIRE: true,
                    SYNCS_SKILLS: true,
                    STAT_CALCULATOR: "necro",
                    WAIT_TO_CYCLE: true,
                    DELAY_SPAWN: false,
                    MAX_CHILDREN: 2
                }
            },
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 7,
                    ASPECT: 1.6,
                    ANGLE: 360 / (7 / 3),
                    DELAY: 3 / 7
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.8, size: 2, health: 2 }]),
                    TYPE: "pentachip",
                    AUTOFIRE: true,
                    SYNCS_SKILLS: true,
                    STAT_CALCULATOR: "necro",
                    WAIT_TO_CYCLE: true,
                    DELAY_SPAWN: false,
                    MAX_CHILDREN: 2
                }
            }
        ], { delayIncrement: 1 / 7 })
    ]
};

export const exemplar = {
    PARENT: "genericTank",
    LABEL: "Exemplar",
    DANGER: 8,
    NECRO: [0],
    SIZE: 11.5,
    STAT_NAMES: statnames.necro,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 9
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 9,
                    ASPECT: 1.5,
                    X: 14
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], 3),
        ...weaponArray(
            weaponArray({
                POSITION: {
                    LENGTH: 10,
                    WIDTH: 6,
                    ASPECT: 1.2,
                    X: 3
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5 }]),
                    TYPE: "eggchip",
                    AUTOFIRE: true,
                    SYNCS_SKILLS: true,
                    STAT_CALCULATOR: "necro",
                    WAIT_TO_CYCLE: true,
                    DELAY_SPAWN: false,
                    MAX_CHILDREN: 8
                }
            }, 3, { delayIncrement: 1 / 3 }),
            2, { delayIncrement: 1 / 2 }
        )
    ]
};

export const maven = {
    PARENT: "genericTank",
    LABEL: "Maven",
    DANGER: 8,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 6,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponArray({
            POSITION: {
                LENGTH: 14,
                WIDTH: 7,
                ASPECT: 1.6,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 2
            }
        }, 3, { delayIncrement: 1 / 3 }),
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 20,
                    WIDTH: 8
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.pen]),
                    TYPE: "bullet"
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 8,
                    ASPECT: 1.7,
                    X: 13
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], 3)
    ]
};

export const flakturme = {
    PARENT: "genericTank",
    LABEL: "Flakturme",
    DANGER: 8,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 6,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...tanks.prodigy.GUNS,
        ...weaponArray({
            POSITION: {
                LENGTH: 9,
                WIDTH: 8.2,
                ASPECT: 0.6,
                X: 5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.swarm]),
                TYPE: "swarm",
                STAT_CALCULATOR: "swarm"
            }
        }, 3, { delayIncrement: 1 / 3 })
    ]
};

export const prodigyGuard = {
    PARENT: "genericTank",
    LABEL: "Prodigy Guard",
    DANGER: 7,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 8,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponArray({
            POSITION: {
                LENGTH: 14,
                WIDTH: 7,
                ASPECT: 1.6,
                ANGLE: 45
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 2
            }
        }, 4, { delayIncrement: 1 / 4 }),
        ...weaponMirror([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 9,
                    ANGLE: 90
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 9,
                    ASPECT: 1.5,
                    X: 14,
                    ANGLE: 90
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ]),
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 9,
                ANGLE: 180
            }
        },
        {
            POSITION: {
                LENGTH: 4,
                WIDTH: 9,
                ASPECT: 1.5,
                X: 14,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                TYPE: "trap",
                STAT_CALCULATOR: "trap"
            }
        },
        {
            POSITION: {
                LENGTH: 20
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic]),
                TYPE: "bullet"
            }
        }
    ]
};

export const septaProdigy = {
    PARENT: "genericTank",
    LABEL: "Septa-Prodigy",
    DANGER: 7,
    NECRO: [4],
    SIZE: 10.5,
    STAT_NAMES: statnames.mixed,
    SHAPE: 7.5,
    BODY: tanks.underseer.BODY,
    GUNS: [
        ...weaponArray([
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 9
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 9,
                    ASPECT: 1.5,
                    X: 14
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.trap, { range: 0.5, speed: 0.7, maxSpeed: 0.7 }]),
                    TYPE: "trap",
                    STAT_CALCULATOR: "trap"
                }
            }
        ], 7),
        ...weaponMirror({
            POSITION: {
                LENGTH: 14,
                WIDTH: 7,
                ASPECT: 1.6,
                ANGLE: 360 / 3.5
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 2
            }
        }),
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 7,
                ASPECT: 1.6
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.drone, g.sunchip, { reload: 0.5, size: 2, damage: 0.95 }]),
                TYPE: "sunchip",
                AUTOFIRE: true,
                SYNCS_SKILLS: true,
                STAT_CALCULATOR: "necro",
                WAIT_TO_CYCLE: true,
                DELAY_SPAWN: false,
                MAX_CHILDREN: 2
            }
        }
    ]
};
// Existing Upgrade Management
removeUpgrades(tanks.twin, 3, ["bulwark"]);
removeUpgrades(tanks.director, 3, ["bigCheese"]);
removeUpgrades(tanks.healer, 3, ["ambulance", "surgeon", "paramedic"]);

tanks.director.UPGRADES_TIER_2.push("directordrive", "honcho", "doper");
tanks.machineGun.UPGRADES_TIER_2.push("diesel", "machineTrapper");
tanks.trapper.UPGRADES_TIER_2.push("pen", "mech", "machineTrapper", "wark");
tanks.twin.UPGRADES_TIER_2.push("wark");

tanks.artillery.UPGRADES_TIER_3.push("queller"/*, "forger"*/, "force", "autoArtillery"/*, "foctillery", "discharger"*/);
tanks.assassin.UPGRADES_TIER_3.push("hitman", "sniper3", "enforcer", "courser");
tanks.auto3.UPGRADES_TIER_3.push("sniper3", "crowbar", "autoAuto3", "combo");
tanks.builder.UPGRADES_TIER_3.push(/*"forger", "stall", */"fashioner"/*, "charger"*/);
tanks.cruiser.UPGRADES_TIER_3.push("productionist", "cruiserdrive", "hangar", "zipper", "baltimore", "mosey");
tanks.destroyer.UPGRADES_TIER_3.push("megaTrapper", "queller", "autoDestroyer"/*, "hurler", "slinker"*/);
tanks.doubleTwin.UPGRADES_TIER_3.push("doubleFlankTwin", "doubleGunner", "warkwark");
tanks.gunner.UPGRADES_TIER_3.push("buttbuttin", "blower", "rimfire", "volley", "doubleGunner", "bentGunner", "equalizer", "corvette");
tanks.healer.UPGRADES_TIER_3.push(/*"scientist", "nurse", */"triHealer"/*, "analyzer", "psychiatrist", "soother"*/);
tanks.hexaTank.UPGRADES_TIER_3.push("autoHexaTank", "mingler", "combo");
tanks.hunter.UPGRADES_TIER_3.push("autoHunter"/*, "megaHunter"*/, "prober", "courser");
tanks.launcher.UPGRADES_TIER_3.push("rocketeer"/*, "pitcher", "cluster", "projector"*/, "heaver", "autoLauncher"/*, "hurler", "inception"*/);
tanks.minigun.UPGRADES_TIER_3.push(/*"taser", "zipper", */"bentMinigun", "autoMinigun"/*, "widget"*/);
tanks.overseer.UPGRADES_TIER_3.push("captain", "foreman", "dopeseer");
tanks.pounder.UPGRADES_TIER_3.push("subverter", "deathStar");
tanks.rifle.UPGRADES_TIER_3.push("autoRifle", "enforcer", "prober");
tanks.smasher.UPGRADES_TIER_3.push(/*"banger", "drifter"*/);
tanks.sniper.UPGRADES_TIER_3.push("railgun");
tanks.spawner.UPGRADES_TIER_3.push("megaSpawner", "productionist", "spawnerdrive", "captain", "hangar", "laborer", "foundry", "issuer");
tanks.sprayer.UPGRADES_TIER_3.push("frother", "foamer", "shower", "autoSprayer");
tanks.trapGuard.UPGRADES_TIER_3.push("peashooter"/*, "incarcerator", "mechGuard"*/, "autoTrapGuard"/*, "machineGuard", "triTrapGuard"*/);
tanks.triAngle.UPGRADES_TIER_3.push(/*"cockatiel",*/"integrator", "defect", "quadAngle");
tanks.triTrapper.UPGRADES_TIER_3.push(/*"triPen", "triMech", "triMachine", "triTrapGuard"*/);
tanks.tripleShot.UPGRADES_TIER_3.push("splitShot", "autoTripleShot", "bentGunner", "bentMinigun", "defect", "waarrk");
tanks.underseer.UPGRADES_TIER_3.push("autoUnderseer", "underdrive", "pentaseer", "prodigy", "overdose");

tanks.artillery.UPGRADES_TIER_4 = [/*"blare", "erne"*/];
tanks.assassin.UPGRADES_TIER_4 = [/*"executor", "finger"*/];
tanks.auto4.UPGRADES_TIER_4 = [/*"auto6", "batter4", */"autoAuto4"/*, "wraith", "volley4", "chisel"*/, "trove"];
tanks.auto5.UPGRADES_TIER_4 = [/*"auto7", "mega5", "auto6", "spectre", "sniper5", "pryer", */"autoAuto5"];
tanks.autoDouble.UPGRADES_TIER_4 = ["megaAutoDouble", "tripleAutoDouble", "autoTriple", "autoHewnDouble", "autoBentDouble", "autoDoubleFlank", "autoDoubleGunner", "autoWarkwark"];
tanks.banshee.UPGRADES_TIER_4 = [/*"spectre", "spirit", "wraith", "phantom", */"autoBanshee"/*, "revenant"*/, "bansheedrive"/*, "shade"*/];
tanks.battleship.UPGRADES_TIER_4 = ["autoBattleship"];
tanks.bentDouble.UPGRADES_TIER_4 = ["bentTriple", "flexedDouble", "autoBentDouble", "doubleTriplet", "cleft", "doubleSpreadshot", "bentFlankDouble", "bentDoubleGunner", "bentDoubleMinigun", "splitDouble", "waarrkwaarrk"];
tanks.bentHybrid.UPGRADES_TIER_4 = ["flexedHybrid", "smearer"/*, "splitHybrid"*/, "autoBentHybrid"/*, "spambrid", "junker"*/, "triprid"/*, "bentCatcher"*/];
tanks.bigCheese.UPGRADES_TIER_4 = ["autoBigCheese"];
tanks.bomber.UPGRADES_TIER_4 = ["blockbuster", "shiver", "striker", "dh98", "raider", "blitz", "assaulter", "autoBomber", "rider", "whizzer", "nuker", "bolter", "b17", "fleeter", "underminer", "kite", "bateleur", "marabou", "katala", "lapse", "yatagarasu"];
tanks.builder.UPGRADES_TIER_4 = [/*"blockade"*/];
tanks.bushwhacker.UPGRADES_TIER_4 = ["autoBushwhacker"];
retrograde.buttbuttin.UPGRADES_TIER_4 = [/*"baton", */"marine", "harpy", "tailer"/*, "fang", "barber"*/, "mercenary", "autoButtbuttin"/*, "armament", "sifter"*/];
tanks.bulwark.UPGRADES_TIER_4 = ["autoBulwark"];
tanks.carrier.UPGRADES_TIER_4 = ["autoCarrier"];
tanks.commander.UPGRADES_TIER_4 = ["autoCommander"];
tanks.cruiser.UPGRADES_TIER_4 = ["superintendent"];
tanks.cyclone.UPGRADES_TIER_4 = ["tornado_AR", "dustStorm", "autoCyclone", "tempest_AR", "gale", "whirlwind_AR", "trove"];
tanks.deadeye.UPGRADES_TIER_4 = [];
tanks.deathStar.UPGRADES_TIER_4 = ["demise", "designer", "orbitalStrike", "autoDeathStar", "unity", "ruination", "tornado_AR", "sequence"];
tanks.destroyer.UPGRADES_TIER_4 = [/*"harrier", "toppler"*/];
tanks.director.UPGRADES_TIER_4 = ["coordinator"];
tanks.doubleTwin.UPGRADES_TIER_4 = ["doubleDual", "doubleMusket", "overdoubleTwin"];
tanks.dual.UPGRADES_TIER_4 = [/*"threefold", */"doubleDual", /*"heat",*/ "canvasser", "ravisher"/*, "megaDual", "shark", "nimrod_AR"*/, "autoDual"/*, "bifold", "dyadic", "arrogater"*/];
tanks.factory.UPGRADES_TIER_4 = ["autoFactory"];
tanks.falcon.UPGRADES_TIER_4 = ["autoFalcon"];
tanks.fighter.UPGRADES_TIER_4 = [/*"boxer", "brawler", "sparrow", "blitz", */"autoFighter", /*"strider", "griffin", "shocker", "cockatoo", "pug", "mangle", */"scrimmer"];
tanks.flankGuard.UPGRADES_TIER_4 = ["ternion"];
tanks.focal.UPGRADES_TIER_4 = ["central", "mizzler", "fenghuang", "autoFocal"];
tanks.fortress.UPGRADES_TIER_4 = ["autoFortress"];
tanks.fork.UPGRADES_TIER_4 = [];
tanks.gunner.UPGRADES_TIER_4 = ["dam"];
tanks.healer.UPGRADES_TIER_4 = [/*"renovater", */"physician"];
tanks.hewnDouble.UPGRADES_TIER_4 = ["hewnTriple", "autoHewnDouble", "cleft", "skewnDouble", "hewnFlankDouble", "hewnGunner", "warkwawarkrk", "striker"];
tanks.hexaTank.UPGRADES_TIER_4 = ["tripleFlankTwin", "canvasser"];
tanks.hexaTrapper.UPGRADES_TIER_4 = ["megaHexaTrapper", "tripleHexaTrapper", "hexaMachine", "octoTrapper", "designer", "cozen", "refuge", "coop", "hexaMech", "hexaTrapGuard", "oasis"];
tanks.hunter.UPGRADES_TIER_4 = [/*"butcher", "reverberator"*/];
tanks.infestor.UPGRADES_TIER_4 = ["autoInfestor"];
tanks.integrator.UPGRADES_TIER_4 = ["overangle", "assimilator", "integratordrive", "consolidator", "pug", "hightailer", "autoIntegrator", "skater", "conformer", "underminer"];
tanks.launcher.UPGRADES_TIER_4 = [/*"seriemas", "supplant", "pumper"*/];
tanks.machineGun.UPGRADES_TIER_4 = ["gadgetGun"];
tanks.maleficitor.UPGRADES_TIER_4 = ["autoMaleficitor"];
tanks.manager.UPGRADES_TIER_4 = ["leader", "inspector", "superintendent", "conductor", "handler", "minister", "managerdrive", "autoManager", "controller"];
tanks.medic.UPGRADES_TIER_4 = ["intern", "ointment", "injection", "actuary"];
tanks.mega3.UPGRADES_TIER_4 = [/*"ultra3", "queller3", "hurler3", "slinker3", "mega5", "volley4", "spirit", "crank", */"autoMega3", "sequence"];
tanks.minigun.UPGRADES_TIER_4 = [/*"tommy", "machgun"*/];
tanks.musket.UPGRADES_TIER_4 = ["doubleMusket"/*, "flintlock", "arbalest"*/, "matchlock", "autoMusket"/*, "duelist", "bifold"*/];
tanks.nailgun.UPGRADES_TIER_4 = ["overnailer", "autoNailgun"];
tanks.necromancer.UPGRADES_TIER_4 = ["autoNecromancer"];
tanks.nimrod.UPGRADES_TIER_4 = [];
tanks.octoTank.UPGRADES_TIER_4 = ["decaTank", "tempest_AR", "gale", "octoTrapper", "demise", "autoOctoTank", "consolidation"];
tanks.overdrive.UPGRADES_TIER_4 = ["tyrant", "overtrapperdrive", "overgunnerdrive", "bansheedrive", "autoOverdrive", "instructor", "overstorm", "foredrive", "dopeseerdrive"];
tanks.overlord.UPGRADES_TIER_4 = ["autoOverlord"];
tanks.overseer.UPGRADES_TIER_4 = ["inspector"];
tanks.overtrapper.UPGRADES_TIER_4 = ["battletrapper", "captrapper", "foretrapper"];
tanks.pounder.UPGRADES_TIER_4 = ["bruiser"];
tanks.prodigy.UPGRADES_TIER_4 = ["wizard", "enigma", "virtuoso", "brainiac", "polymath", "einstein", "maestro", "oasis", "scholar", "exemplar", "maven", "flakturme"];
tanks.revolver.UPGRADES_TIER_4 = [];
tanks.rifle.UPGRADES_TIER_4 = ["ransacker"/*, "thunderclap"*/];
tanks.single.UPGRADES_TIER_4 = ["duo", "sharpshooter", "gadgetGun", "ternion", "coordinator", "bruiser", "tricker", "mono", "avian", "custodian", "assistant", "autoSingle"];
tanks.sniper.UPGRADES_TIER_4 = ["sharpshooter"];
tanks.spawner.UPGRADES_TIER_4 = ["handler"];
tanks.sprayer.UPGRADES_TIER_4 = [/*"stauncher"*/];
tanks.stalker.UPGRADES_TIER_4 = ["autoStalker"];
tanks.streamliner.UPGRADES_TIER_4 = ["autoStreamliner"];
tanks.trapGuard.UPGRADES_TIER_4 = [/*"garrison", "maw", "overtrapGuard", */"custodian"];
tanks.trapper.UPGRADES_TIER_4 = ["megaTrapper"/*, "sawedOff"*/, "tricker"];
tanks.triAngle.UPGRADES_TIER_4 = ["avian"/*, "raven"*/, "phoenix"/*, "shoebill"*/];
tanks.triTrapper.UPGRADES_TIER_4 = [/*"triBarricade", "triMegaTrapper", "warkwarkwark"*/];
tanks.tripleTwin.UPGRADES_TIER_4 = ["quadTwin", "autoTriple", "bentTriple", "hewnTriple", "tripleFlankTwin", "tripleGunner", "warkwarkwark"];
tanks.twin.UPGRADES_TIER_4 = ["duo"];
tanks.underseer.UPGRADES_TIER_4 = ["conductor", "conjurer"];

if (Config.retrograde) {
    try {
        await import("../../entityAddons/armsRaceRetrograde/tanks.js");
    } catch (error) {
        if (error.code !== "MODULE_NOT_FOUND") {
            throw error;
        }
    }
};

export default enable_missing_tanks;
if (!enable_missing_tanks) {
    removeUpgrades(tanks.basic, 1, ["whirlwind"]);

    //removeUpgrades(tanks.sniper, 2, ["marksman"]);

    removeUpgrades(tanks.assassin, 3, ["single"/*, "deadeye"*/]);
    tanks.basic.UPGRADES_TIER_3 = ["single"];
    //removeUpgrades(tanks.builder, 3, ["assembler"]);
    //removeUpgrades(tanks.hunter, 3, ["xHunter", "nimrod"]);
    //removeUpgrades(tanks.minigun, 3, ["vulture"]);
    removeUpgrades(tanks.overseer, 3, ["overtrapper", "overgunner"]);
    //removeUpgrades(tanks.rifle, 3, ["revolver"]);
    //removeUpgrades(tanks.triAngle, 3, ["phoenix", "vulture"]);
} else {
    removeUpgrades(tanks.trapper, 3, ["barricade"]);
    removeUpgrades(tanks.twin, 3, ["bulwark"]);

    removeUpgrades(tanks.single, 4, ["custodian"]);

    try {
        await import("../../entityAddons/betterArmsRace/tanks.js");
    } catch (error) {
        if (error.code !== "MODULE_NOT_FOUND") {
            throw error;
        }
    }
};

if (fix_upgrades) {
    deviation.UPGRADES_TIER_4 = ["overmach", "anomaly", "sire", "deviationdrive", "contradictor", "autoDeviation"];
    prodigy.UPGRADES_TIER_4 = ["wizard", "enigma", "virtuoso", "brainiac", "polymath", "einstein", "maestro", "oasis", "scholar", "exemplar", "maven", "flakturme", "septaProdigy", "prodigyGuard"];
}
if (!fix_names) {
    tripleHexaTrapper.LABEL = "Triple Hexa-Trapper";
    megaHexaTrapper.LABEL = "Mega Hexa-Trapper";
    cobblerdrive.LABEL = "cobblerdrive";
};
