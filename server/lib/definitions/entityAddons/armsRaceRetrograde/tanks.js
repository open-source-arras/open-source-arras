import { combineStats, weaponMirror, attachTank, makeAuto, makeRadialAuto, makeBattle, makeCap, makeDrive, makeFlank, makeFore, makeGunner, makeOver } from "../../facilitators.js";
import * as g from "../../gunvals.js";
import * as preset from "../../presets.js";
import { label_correction } from "../../groups/tanks/retrograde.js";
import "./turrets.js";
import { Config } from "../../../../loaders/global.js";
import * as tanks from "../../groups/tanks/main.js";
import * as armsRace from "../../groups/tanks/armsRace.js";
import * as retrograde from "../../groups/tanks/retrograde.js";

// Tier 3 (Level 45)
export const autoBlaster = makeAuto("blaster");
export const megaAutoBlaster = makeAuto("blaster", `Mega Auto-${retrograde.blaster.LABEL}`, preset.makeAuto.mega);
export const tripleAutoBlaster = makeAuto("blaster", `Triple Auto-${retrograde.blaster.LABEL}`, preset.makeAuto.triple);
export const autoGatlingGun = makeAuto("gatlingGun");
export const megaAutoGatlingGun = makeAuto("gatlingGun", `Mega Auto-${retrograde.gatlingGun.LABEL}`, preset.makeAuto.mega);
export const tripleAutoGatlingGun = makeAuto("gatlingGun", `Triple Auto-${retrograde.gatlingGun.LABEL}`, preset.makeAuto.triple);
export const autoMachineFlank = makeAuto("machineFlank");
export const megaAutoMachineFlank = makeAuto("machineFlank", `Mega Auto-${retrograde.machineFlank.LABEL}`, preset.makeAuto.mega);
export const tripleAutoMachineFlank = makeAuto("machineFlank", `Triple Auto-${retrograde.machineFlank.LABEL}`, preset.makeAuto.triple);

autoBlaster.UPGRADES_TIER_4 = ["mega", "triple"].map((x) => `${x}AutoBlaster`);
autoGatlingGun.UPGRADES_TIER_4 = ["mega", "triple"].map((x) => `${x}AutoGatlingGun`);
autoMachineFlank.UPGRADES_TIER_4 = ["mega", "triple"].map((x) => `${x}AutoMachineFlank`);

export const doubleArtillery = makeFlank("artillery", 2, `Double ${tanks.artillery.LABEL}`, { extraStats: [g.doubleTwin] });
export const tripleArtillery = makeFlank("artillery", 3, `Triple ${tanks.artillery.LABEL}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: tanks.artillery.DANGER + 2 });
doubleArtillery.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Artillery`);
export const doubleBlaster = makeFlank("blaster", 2, `Double ${retrograde.blaster.LABEL}`, { extraStats: [g.doubleTwin] });
export const tripleBlaster = makeFlank("blaster", 3, `Triple ${retrograde.blaster.LABEL}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: retrograde.blaster.DANGER + 2 });
doubleBlaster.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Blaster`);
export const doubleDiesel = makeFlank("diesel", 2, `Double ${armsRace.diesel.LABEL}`, { extraStats: [g.doubleTwin] });
export const tripleDiesel = makeFlank("diesel", 3, `Triple ${armsRace.diesel.LABEL}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: armsRace.diesel.DANGER + 2 });
doubleDiesel.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Diesel`);
export const doubleGatling = makeFlank("gatlingGun", 2, `Double ${retrograde.gatlingGun.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const tripleGatling = makeFlank("gatlingGun", 3, `Triple ${retrograde.gatlingGun.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: retrograde.gatlingGun.DANGER + 2 });
doubleGatling.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Gatling`);
export const doubleMinigun = makeFlank("minigun", 2, `Double ${tanks.minigun.LABEL}`, { extraStats: [g.doubleTwin] });
export const tripleMinigun = makeFlank("minigun", 3, `Triple ${tanks.minigun.LABEL}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: tanks.minigun.DANGER + 2 });
doubleMinigun.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Minigun`);
export const doubleSprayer = makeFlank("sprayer", 2, `Double ${tanks.sprayer.LABEL}`, { extraStats: [g.doubleTwin] });
export const tripleSprayer = makeFlank("sprayer", 3, `Triple ${tanks.sprayer.LABEL}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: tanks.sprayer.DANGER + 2 });
doubleSprayer.UPGRADES_TIER_4 = ["triple"].map((x) => `${x}Sprayer`);

const hybridTanksT3 = [
    // Base Tank    //Director  //Cruiser   //Spawner       //Honcho       //Overseer      //Directordrive
    ["blaster", "Ripoff", "Pirate", "Sweatshop", "Bootleg"],
    ["gatlingGun", "Gator", "Alagarto", "Caiman", "Crocodile", "Overgatling"]
    // The last two are optional and will be filled out automatically so long as the Base Tank and Director are defined.
];
for (let i = 0; i < hybridTanksT3.length; i++) {
    const type = hybridTanksT3[i][0];
    function typeify(x) {
        return x.charAt(0).toLowerCase() + x.slice(1);
    };

    const director = hybridTanksT3[i][1];
    const cruiser = hybridTanksT3[i][2];
    const spawner = hybridTanksT3[i][3];
    const honcho = hybridTanksT3[i][4];
    const overseer = hybridTanksT3[i][5] ??= `Over${Class[type].LABEL.charAt(0).toLowerCase() + Class[type].LABEL.slice(1)}`;
    const directordrive = hybridTanksT3[i][6] ??= `${director}drive`;

    const typeDirector = typeify(director);
    const typeOverseer = typeify(overseer);
    const typeCruiser = typeify(cruiser);
    const typeSpawner = typeify(spawner);
    const typeHoncho = typeify(honcho);
    const typeDirectordrive = typeify(directordrive);

    Class[typeDirector] = makeOver(type, director, preset.hybrid);
    Class[typeOverseer] = makeOver(type, overseer);
    Class[typeCruiser] = makeBattle(type, cruiser, preset.hybrid);
    Class[typeSpawner] = makeCap(type, spawner, preset.hybrid);
    Class[typeHoncho] = makeFore(type, honcho, preset.makeFore.hybrid);
    Class[typeDirectordrive] = makeDrive(typeDirector, directordrive);

    Class[typeDirector].UPGRADES_TIER_4 = [typeOverseer, typeCruiser, typeSpawner, typeDirectordrive, typeHoncho];
};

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
export const autoAccurator = makeAuto("accurator");
export const autoChainGun = makeAuto("chainGun");
export const autoDoubleArtillery = makeAuto("doubleArtillery");
export const autoDoubleBlaster = makeAuto("doubleBlaster");
export const autoDoubleDiesel = makeAuto("doubleDiesel");
export const autoDoubleGatling = makeAuto("doubleGatling");
export const autoDoubleMinigun = makeAuto("doubleMinigun");
export const autoDoubleSprayer = makeAuto("doubleSprayer");
export const autoFlamethrower_RG = makeAuto("flamethrower_RG");
export const autoGator = makeAuto("gator");
export const autoHalfNHalf = makeAuto("halfNHalf");
export const autoMachineTriple = makeAuto("machineTriple");
export const autoSpudger = makeAuto("spudger");

export const doubleAccurator = makeFlank("accurator", 2, `Double ${retrograde.accurator.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleAtomizer = makeFlank("atomizer", 2, `Double ${tanks.atomizer.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleChain = makeFlank("chainGun", 2, `Double ${chainGun.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleFoamer = makeFlank("foamer", 2, `Double ${armsRace.foamer.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleFocal = makeFlank("focal", 2, `Double ${tanks.focal.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleRedistributor = makeFlank("redistributor", 2, `Double ${tanks.redistributor.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleSplasher = makeFlank("splasher", 2, `Double ${retrograde.splasher.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const doubleSpudger = makeFlank("spudger", 2, `Double ${spudger.LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
export const accugator = makeOver("accurator", "Accugator", preset.hybrid);

export const ak47 = attachTank("rimfire", "blaster", "AK-47");
export const assassinator = attachTank("chainGun", "blaster", "Assassinator");
export const bentHalve = attachTank("gatlingGun", "triBlaster", "Bent Halve");
export const waterslide = attachTank("gatlingGun", "splasher", "Waterslide");
export const eviscerator = attachTank("gatlingGun", "flamethrower_RG", "Eviscerator");
export const sacrificer = attachTank("gatlingGun", "subverter", "Sacrificer");
export const throwgun = attachTank("gatlingGun", "queller", "Throwgun");
export const trench = attachTank("gatlingGun", "volley", "Trench");

autoMachineFlank.UPGRADES_TIER_4.push(...["Artillery", "Minigun", "Gunner", "Sprayer", "Blaster", "Gatling", "Diesel"].map((x) => `autoDouble${x}`)/*, "hexaMachine*/);
retrograde.doubleArtillery.UPGRADES_TIER_4.push("autoDoubleArtillery");
retrograde.doubleBlaster.UPGRADES_TIER_4.push("autoDoubleBlaster", "thirdNTwoThirds");
retrograde.doubleDiesel.UPGRADES_TIER_4.push("autoDoubleDiesel");
retrograde.doubleGatling.UPGRADES_TIER_4.push("doubleFocal", "doubleAccurator", "doubleNailgun", "doubleChain", "autoDoubleGatling", "twoThirdsNThird");
retrograde.doubleGunner.UPGRADES_TIER_4.push("autoDoubleGunner");
retrograde.doubleMinigun.UPGRADES_TIER_4.push("autoDoubleMinigun");
retrograde.doubleSprayer.UPGRADES_TIER_4.push("doubleRedistributor", "doubleAtomizer", "doubleFocal", "doubleSplasher"/*, "triFrother"*/, "doubleFoamer", "autoDoubleSprayer");

export const lawnmower = attachTank("focal", "blaster", "Lawnmower");
export const gatling3 = makeRadialAuto("gatlingAutoTankGun", { isTurret: true, danger: 8, size: 13, label: "Gatling-3", body: armsRace.sniper3.BODY });
gator.UPGRADES_TIER_4.push("mizzler", "accugator", "overnailer");

export const machineQuadruple = makeFlank("machineGun", 4, "Machine Quadruple", { extraStats: [g.doubleTwin, g.tripleTwin], danger: 8 });
export const pneumonicGun = attachTank("nailgun", "blaster", "Pneumonic Gun");
export const slicer = attachTank("accurator", "blaster", "Slicer");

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
export const overmachineFlank = makeOver("machineFlank", "Overmachine Flank", { angle: 90 });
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
export const coaxialGun = makeGunner("chainGun", "Coaxial Gun");

// Existing Upgrade Management
if (label_correction) {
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
