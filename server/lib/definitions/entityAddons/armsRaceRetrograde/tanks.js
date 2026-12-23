import { combineStats, weaponMirror, attachTank, makeAuto, makeRadialAuto, makeBattle, makeCap, makeDrive, makeFlank, makeFore, makeGunner, makeOver } from "#definitions/facilitators.js";
import * as g from "#definitions/gunvals.js";
import * as preset from "#definitions/presets.js";
import * as turretsARRG from "#definitions/groups/turrets.js";
import { Config } from "#globals";
import * as tanks from "#definitions/groups/tanks/main.js";
import * as armsRace from "#definitions/groups/tanks/armsRace.js";
import * as retrograde from "#definitions/groups/tanks/retrograde.js";

// Tier 3 (Level 45)
export const autoBlaster = makeAuto(retrograde.blaster);
export const megaAutoBlaster = makeAuto(retrograde.blaster, `Mega Auto-${retrograde.blaster.LABEL}`, preset.makeAuto.mega);
export const tripleAutoBlaster = makeAuto(retrograde.blaster, `Triple Auto-${retrograde.blaster.LABEL}`, preset.makeAuto.triple);
export const autoGatlingGun = makeAuto(retrograde.gatlingGun);
export const megaAutoGatlingGun = makeAuto(retrograde.gatlingGun, `Mega Auto-${retrograde.gatlingGun.LABEL}`, preset.makeAuto.mega);
export const tripleAutoGatlingGun = makeAuto(retrograde.gatlingGun, `Triple Auto-${retrograde.gatlingGun.LABEL}`, preset.makeAuto.triple);
export const autoMachineFlank = makeAuto(retrograde.machineFlank);
export const megaAutoMachineFlank = makeAuto(retrograde.machineFlank, `Mega Auto-${retrograde.machineFlank.LABEL}`, preset.makeAuto.mega);
export const tripleAutoMachineFlank = makeAuto(retrograde.machineFlank, `Triple Auto-${retrograde.machineFlank.LABEL}`, preset.makeAuto.triple);

autoBlaster.UPGRADES_TIER_4 = ["mega", "triple"].map((x) => `${x}AutoBlaster`);
autoGatlingGun.UPGRADES_TIER_4 = ["mega", "triple"].map((x) => `${x}AutoGatlingGun`);
autoMachineFlank.UPGRADES_TIER_4 = ["mega", "triple"].map((x) => `${x}AutoMachineFlank`);

export const doubleArtillery = makeFlank(tanks.artillery, 2, `Double ${tanks.artillery.LABEL}`, { extraStats: [g.doubleTwin] });
export const tripleArtillery = makeFlank(tanks.artillery, 3, `Triple ${tanks.artillery.LABEL}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: tanks.artillery.DANGER + 2 });
doubleArtillery.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Artillery`);
export const doubleBlaster = makeFlank(retrograde.blaster, 2, `Double ${retrograde.blaster.LABEL}`, { extraStats: [g.doubleTwin] });
export const tripleBlaster = makeFlank(retrograde.blaster, 3, `Triple ${retrograde.blaster.LABEL}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: retrograde.blaster.DANGER + 2 });
doubleBlaster.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Blaster`);
export const doubleDiesel = makeFlank(armsRace.diesel, 2, `Double ${armsRace.diesel.LABEL}`, { extraStats: [g.doubleTwin] });
export const tripleDiesel = makeFlank(armsRace.diesel, 3, `Triple ${armsRace.diesel.LABEL}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: armsRace.diesel.DANGER + 2 });
doubleDiesel.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Diesel`);
export const doubleGatling = makeFlank(retrograde.gatlingGun, 2, `Double ${retrograde.gatlingGun.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const tripleGatling = makeFlank(retrograde.gatlingGun, 3, `Triple ${retrograde.gatlingGun.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: retrograde.gatlingGun.DANGER + 2 });
doubleGatling.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Gatling`);
export const doubleMinigun = makeFlank(tanks.minigun, 2, `Double ${tanks.minigun.LABEL}`, { extraStats: [g.doubleTwin] });
export const tripleMinigun = makeFlank(tanks.minigun, 3, `Triple ${tanks.minigun.LABEL}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: tanks.minigun.DANGER + 2 });
doubleMinigun.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Minigun`);
export const doubleSprayer = makeFlank(tanks.sprayer, 2, `Double ${tanks.sprayer.LABEL}`, { extraStats: [g.doubleTwin] });
export const tripleSprayer = makeFlank(tanks.sprayer, 3, `Triple ${tanks.sprayer.LABEL}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: tanks.sprayer.DANGER + 2 });
doubleSprayer.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Sprayer`);

export const ripoff = makeOver(retrograde.blaster, "Ripoff", preset.hybrid);
export const overblaster = makeOver(retrograde.blaster, "Overblaster");
export const pirate = makeBattle(retrograde.blaster, "Pirate", preset.hybrid);
export const sweatshop = makeCap(retrograde.blaster, "Sweatshop", preset.hybrid);
export const bootleg = makeFore(retrograde.blaster, "Bootleg", preset.makeFore.hybrid);
export const ripoffdrive = makeDrive(ripoff, "Ripoffdrive").output;
ripoff.UPGRADES_TIER_4 = ["overblaster", "pirate", "sweatshop", "ripoffdrive", "bootleg"];

export const gator = makeOver(retrograde.gatlingGun, "Gator", preset.hybrid);
export const overgatling = makeOver(retrograde.gatlingGun, "Overgatling");
export const alagarto = makeBattle(retrograde.gatlingGun, "Alagarto", preset.hybrid);
export const caiman = makeCap(retrograde.gatlingGun, "Caiman", preset.hybrid);
export const crocodile = makeFore(retrograde.gatlingGun, "Crocodile", preset.makeFore.hybrid);
export const gatordrive = makeDrive(gator, "Gatordrive").output;
gator.UPGRADES_TIER_4 = ["overgatling", "alagarto", "caiman", "gatordrive", "crocodile"];

export const chainGun = {
    PARENT: "genericTank",
    LABEL: "Chain Gun",
    DANGER: 7,
    BODY: tanks.assassin.BODY,
    GUNS: [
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
    ],
    UPGRADES_TIER_4: ["coaxialGun", "gatling3", "central", "doubleChain", "autoChainGun"]
};
retrograde.flamethrower_RG.LABEL = "Wildfire";
export const spudger = {
    PARENT: "genericTank",
    LABEL: "Spudger",
    DANGER: 7,
    BODY: retrograde.gatlingGun.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 15,
                WIDTH: 7.5,
                ASPECT: 1.7,
                X: 4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.blaster, g.blasterFix, g.gatlingGun]),
                TYPE: "bullet"
            }
        }
    ],
    UPGRADES_TIER_4: ["doubleSpudger", "autoSpudger"]
};

// Tier 4 (Level 60)
export const autoAccurator = makeAuto(retrograde.accurator);
export const autoChainGun = makeAuto(chainGun);
export const autoDoubleArtillery = makeAuto(retrograde.doubleArtillery);
export const autoDoubleBlaster = makeAuto(retrograde.doubleBlaster);
export const autoDoubleDiesel = makeAuto(retrograde.doubleDiesel);
export const autoDoubleGatling = makeAuto(retrograde.doubleGatling);
export const autoDoubleMinigun = makeAuto(retrograde.doubleMinigun);
export const autoDoubleSprayer = makeAuto(retrograde.doubleSprayer);
export const autoFlamethrower_RG = makeAuto(retrograde.flamethrower_RG);
export const autoGator = makeAuto(retrograde.gator);
export const autoHalfNHalf = makeAuto(retrograde.halfNHalf);
export const autoMachineTriple = makeAuto(retrograde.machineTriple);
export const autoSpudger = makeAuto(spudger);

export const doubleAccurator = makeFlank(retrograde.accurator, 2, `Double ${retrograde.accurator.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleAtomizer = makeFlank(tanks.atomizer, 2, `Double ${tanks.atomizer.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleChain = makeFlank(chainGun, 2, `Double ${chainGun.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleFoamer = makeFlank(armsRace.foamer, 2, `Double ${armsRace.foamer.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleFocal = makeFlank(tanks.focal, 2, `Double ${tanks.focal.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleRedistributor = makeFlank(tanks.redistributor, 2, `Double ${tanks.redistributor.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleSplasher = makeFlank(retrograde.splasher, 2, `Double ${retrograde.splasher.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleSpudger = makeFlank(spudger, 2, `Double ${spudger.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const accugator = makeOver(retrograde.accurator, "Accugator", preset.hybrid);

export const ak47 = attachTank(retrograde.rimfire, retrograde.blaster, "AK-47");
export const assassinator = attachTank(retrograde.chainGun, retrograde.blaster, "Assassinator");
export const bentHalve = attachTank(retrograde.gatlingGun, retrograde.triBlaster, "Bent Halve");
export const waterslide = attachTank(retrograde.gatlingGun, retrograde.splasher, "Waterslide");
export const eviscerator = attachTank(retrograde.gatlingGun, retrograde.flamethrower_RG, "Eviscerator");
export const sacrificer = attachTank(retrograde.gatlingGun, retrograde.subverter, "Sacrificer");
export const throwgun = attachTank(retrograde.gatlingGun, retrograde.queller, "Throwgun");
export const trench = attachTank(retrograde.gatlingGun, retrograde.volley, "Trench");

autoMachineFlank.UPGRADES_TIER_4.push(...["Artillery", "Minigun", "Gunner", "Sprayer", "Blaster", "Gatling", "Diesel"].map((x) => `autoDouble${x}`)/*, "hexaMachine*/);
retrograde.doubleArtillery.UPGRADES_TIER_4.push("autoDoubleArtillery");
retrograde.doubleBlaster.UPGRADES_TIER_4.push("autoDoubleBlaster", "thirdNTwoThirds");
retrograde.doubleDiesel.UPGRADES_TIER_4.push("autoDoubleDiesel");
retrograde.doubleGatling.UPGRADES_TIER_4.push("doubleFocal", "doubleAccurator", "doubleNailgun", "doubleChain", "autoDoubleGatling", "twoThirdsNThird");
retrograde.doubleGunner.UPGRADES_TIER_4.push("autoDoubleGunner");
retrograde.doubleMinigun.UPGRADES_TIER_4.push("autoDoubleMinigun");
retrograde.doubleSprayer.UPGRADES_TIER_4.push("doubleRedistributor", "doubleAtomizer", "doubleFocal", "doubleSplasher"/*, "triFrother"*/, "doubleFoamer", "autoDoubleSprayer");

export const lawnmower = attachTank(retrograde.focal, retrograde.blaster, "Lawnmower");
export const gatling3 = makeRadialAuto(turretsARRG.gatlingAutoTankGun, { isTurret: true, danger: 8, size: 13, label: "Gatling-3", body: armsRace.sniper3.BODY });
gator.UPGRADES_TIER_4.push("mizzler", "accugator", "overnailer");

export const machineQuadruple = makeFlank(tanks.machineGun, 4, "Machine Quadruple", { extraStats: [g.doubleTwin, g.tripleTwin], danger: 8 });
export const pneumonicGun = attachTank(retrograde.nailgun, retrograde.blaster, "Pneumonic Gun");
export const slicer = attachTank(retrograde.accurator, retrograde.blaster, "Slicer");

export const thirdNTwoThirds = {
    PARENT: "genericTank",
    LABEL: "Third 'n Two Thirds",
    DANGER: 7,
    HAS_NO_RECOIL: true,
    BODY: retrograde.gatlingGun.BODY,
    GUNS: [
        ...weaponMirror({
            POSITION: {
                LENGTH: 13,
                WIDTH: 8,
                ASPECT: 1.9,
                X: 4,
                ANGLE: 120
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.blaster, g.blasterFix, g.doubleTwin]),
                TYPE: "bullet"
            }
        }),
        {
            POSITION: {
                LENGTH: 14,
                WIDTH: 9.5,
                ASPECT: 1.25,
                X: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.gatlingGun, g.doubleTwin]),
                TYPE: "bullet"
            }
        }
    ]
};
export const twoThirdsNThird = {
    PARENT: "genericTank",
    LABEL: "Two Thirds 'n Third",
    DANGER: 7,
    HAS_NO_RECOIL: true,
    BODY: retrograde.gatlingGun.BODY,
    GUNS: [
        {
            POSITION: {
                LENGTH: 13,
                WIDTH: 8,
                ASPECT: 1.9,
                X: 4
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.blaster, g.blasterFix, g.doubleTwin]),
                TYPE: "bullet"
            }
        },
        ...weaponMirror({
            POSITION: {
                LENGTH: 14,
                WIDTH: 9.5,
                ASPECT: 1.25,
                X: 8,
                ANGLE: 120
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.gatlingGun, g.doubleTwin]),
                TYPE: "bullet"
            }
        })
    ]
};
export const overmachineFlank = makeOver(retrograde.machineFlank, "Overmachine Flank", { angle: 90 });
armsRace.sniper3.UPGRADES_TIER_4.push("gatling3");

export const winder = {
    PARENT: "genericTank",
    LABEL: "Winder",
    DANGER: 8,
    GUNS: [
        {
            POSITION: {
                LENGTH: 8,
                WIDTH: 8,
                ASPECT: 0.1,
                X: 21
            }
        },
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
                SHOOT_SETTINGS: combineStats([g.basic, g.machineGun, g.gatlingGun]),
                TYPE: "speedBullet"
            }
        }
    ]
};
export const coaxialGun = makeGunner(chainGun, "Coaxial Gun");

// detecting if label_correction in retrograde.js
// TODO: use a convar instead
if (retrograde.triBlaster.LABEL === "Bent Blaster") {
    machineQuadruple.LABEL = "Quad Machine";
    overmachineFlank.LABEL = "Overdouble Machine";
};

if (Config.retrograde && Config.arms_race) {
    tanks.artillery.UPGRADES_TIER_3.push("doubleArtillery");
    tanks.assassin.UPGRADES_TIER_3.push("chainGun");
    retrograde.blaster.UPGRADES_TIER_3.push("queller", "volley", "spudger", "doubleBlaster", "ripoff", "autoBlaster");
    retrograde.diesel.UPGRADES_TIER_3.push("doubleDiesel");
    retrograde.gatlingGun.UPGRADES_TIER_3.push("chainGun", "spudger", "doubleGatling", "gator", "autoGatlingGun" /* widget */);
    retrograde.machineFlank.UPGRADES_TIER_3.push("doubleArtillery", "doubleMinigun", "doubleGunner", "doubleSprayer", "doubleBlaster", "doubleGatling", "doubleDiesel", "triMachine", "autoMachineFlank");
    retrograde.machineFlank.UPGRADES_TIER_4 = ["overmachineFlank"];
    tanks.minigun.UPGRADES_TIER_3.push("doubleMinigun");
    tanks.sprayer.UPGRADES_TIER_3.push("doubleSprayer");

    retrograde.accurator.UPGRADES_TIER_4 = ["winder", "accugator", "autoAccurator", "slicer"];
    chainGun.UPGRADES_TIER_4.push("assassinator");
    armsRace.rimfire.UPGRADES_TIER_4 = ["assassinator"];
    retrograde.triBlaster.UPGRADES_TIER_4 = ["bentHalve"];
    retrograde.splasher.UPGRADES_TIER_4 = ["waterslide"];
    retrograde.subverter.UPGRADES_TIER_4 = ["sacrificer"];
    armsRace.queller.UPGRADES_TIER_4 = ["throwgun"];
    armsRace.volley.UPGRADES_TIER_4 = ["trench"];
    tanks.focal.UPGRADES_TIER_4.push("winder", "lawnmower");
    retrograde.flamethrower_RG.UPGRADES_TIER_4 = ["autoFlamethrower_RG", "waterslide"];
    retrograde.halfNHalf.UPGRADES_TIER_4 = ["thirdNTwoThirds", "twoThirdsNThird", "lawnmower", "slicer", "pneumonicGun", "assassinator", "doubleSpudger", "bentHalve", "waterslide", "eviscerator", "sacrificer", "throwgun", "trench", "autoHalfNHalf"];
    retrograde.machineTriple.UPGRADES_TIER_4 = ["machineQuadruple", "tripleArtillery", "tripleMinigun", "tripleGunner", "tripleSprayer", "tripleBlaster", "tripleGatling", "tripleDiesel"/*, "hexaMachine"*/, "autoMachineTriple"];
    tanks.nailgun.UPGRADES_TIER_4.push("pneumonicGun");

    tanks.central.BODY = tanks.focal.BODY;
    tanks.mizzler.BODY = tanks.assassin.BODY;
    tanks.fenghuang.BODY = tanks.assassin.BODY;
    tanks.autoFocal.BODY = tanks.assassin.BODY;
    winder.BODY = tanks.assassin.BODY;
    lawnmower.BODY = tanks.assassin.BODY;

    tanks.central.CONTROLLERS = ["zoom"];
    tanks.mizzler.CONTROLLERS = ["zoom"];
    tanks.fenghuang.CONTROLLERS = ["zoom"];
    tanks.autoFocal.CONTROLLERS = ["zoom"];
    winder.CONTROLLERS = ["zoom"];
    lawnmower.CONTROLLERS = ["zoom"];
};
