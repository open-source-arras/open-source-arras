import { combineStats, weaponMirror, attachTank, makeAuto, makeRadialAuto, makeBattle, makeCap, makeDrive, makeFlank, makeFore, makeGunner, makeOver } from "../../facilitators.js";
import * as g from "../../gunvals.js";
import * as preset from "../../presets.js";
import { label_correction } from "../../groups/tanks/retrograde.js";
import "./turrets.js";
import { Class, Config } from "../../../../loaders/global.js";

// Tier 3 (Level 45)
const autoTanksT3 = [
    "blaster",
    "gatlingGun",
    "machineFlank"
];
for (const type of autoTanksT3) {
    const alreadyDefined = Class[`auto${type.charAt(0).toUpperCase() + type.slice(1)}`] ? true : false;

    if (!alreadyDefined) {
        Class[`auto${type.charAt(0).toUpperCase() + type.slice(1)}`] = makeAuto(type);
    }
    Class[`megaAuto${type.charAt(0).toUpperCase() + type.slice(1)}`] = makeAuto(type, `Mega Auto-${Class[type].LABEL}`, preset.makeAuto.mega);
    Class[`tripleAuto${type.charAt(0).toUpperCase() + type.slice(1)}`] = makeAuto(type, `Triple Auto-${Class[type].LABEL}`, preset.makeAuto.triple);

    if (Config.arms_race || !alreadyDefined) {
        Class[`auto${type.charAt(0).toUpperCase() + type.slice(1)}`].UPGRADES_TIER_4 = ["mega", "triple"].map((x) => `${x}Auto${type.charAt(0).toUpperCase() + type.slice(1)}`);
    } else {
        Class[`auto${type.charAt(0).toUpperCase() + type.slice(1)}`].UPGRADES_TIER_4 = [];
    };
};

const doubleTanksT3 = [
    "artillery",
    "blaster",
    "diesel",
    "gatlingGun",
    "minigun",
    "sprayer"
];
for (const type of doubleTanksT3) {
    const truncatedType = type.replace(/Gun$/, "");
    const truncatedLabel = Class[type].LABEL.replace(/\s+Gun$/, "");

    Class[`double${truncatedType.charAt(0).toUpperCase() + truncatedType.slice(1)}`] = makeFlank(type, 2, `Double ${truncatedLabel}`, { extraStats: [g.doubleTwin] });
    Class[`triple${truncatedType.charAt(0).toUpperCase() + truncatedType.slice(1)}`] = makeFlank(type, 3, `Triple ${truncatedLabel}`, { extraStats: [g.doubleTwin, g.tripleTwin], danger: Class[type].DANGER + 2 });

    Class[`double${truncatedType.charAt(0).toUpperCase() + truncatedType.slice(1)}`].UPGRADES_TIER_4 = ["triple"].map((x) => `${x}${truncatedType.charAt(0).toUpperCase() + truncatedType.slice(1)}`);
};

const hybridTanksT3 = [
    // Base Tank    //Director  //Cruiser   //Spawner       //Honcho       //Overseer      //Directordrive
    ["blaster", "Ripoff", "Pirate", "Sweatshop", "Bootleg"],
    ["gatlingGun", "Gator", "Alagarto", "Caiman", "Crocodile", "Overgatling"]
    // The last two are optional and will be filled out automatically so long as the Base Tank and Director are defined.
];
for (let i = 0; i < hybridTanksT3.length; i++) {
    const type = hybridTanksT3[i][0];
    function typeify(x) {
        return x.charAt(0).toLowerCase() + x.slice(1).replace(/[\s-]+/g, "");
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

    const alreadyDefined = Class[typeDirector] ? true : false;

    if (!alreadyDefined) {
        Class[typeDirector] = makeOver(type, director, preset.hybrid);
    }
    Class[typeOverseer] = makeOver(type, overseer);
    Class[typeCruiser] = makeBattle(type, cruiser, preset.hybrid);
    Class[typeSpawner] = makeCap(type, spawner, preset.hybrid);
    Class[typeHoncho] = makeFore(type, honcho, preset.makeFore.hybrid);
    Class[typeDirectordrive] = makeDrive(typeDirector, directordrive);

    if (Config.arms_race || !alreadyDefined) {
        Class[typeDirector].UPGRADES_TIER_4 = [typeOverseer, typeCruiser, typeSpawner, typeDirectordrive, typeHoncho];
    } else {
        Class[typeDirector].UPGRADES_TIER_4 = [];
    };
};

export const chainGun = {
    PARENT: "genericTank",
    LABEL: "Chain Gun",
    DANGER: 7,
    BODY: Class.assassin.BODY,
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
Class.flamethrower_RG.LABEL = "Wildfire";
export const spudger = {
    PARENT: "genericTank",
    LABEL: "Spudger",
    DANGER: 7,
    BODY: Class.gatlingGun.BODY,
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
const autoTanksT4 = [
    "accurator",
    "chainGun",
    "doubleArtillery",
    "doubleBlaster",
    "doubleDiesel",
    "doubleGatling",
    "doubleMinigun",
    "doubleSprayer",
    "flamethrower_RG",
    "gator",
    "halfNHalf",
    "machineTriple",
    "spudger"
];
for (const type of autoTanksT4) {
    Class[`auto${type.charAt(0).toUpperCase() + type.slice(1)}`] = makeAuto(type);
};

const doubleTanksT4 = [
    "accurator",
    "atomizer",
    "chainGun",
    "foamer",
    "focal",
    "redistributor",
    "splasher",
    "spudger"
];
for (const type of doubleTanksT4) {
    const truncatedType = type.replace(/Gun$/, "");
    Class[`double${truncatedType.charAt(0).toUpperCase() + truncatedType.slice(1)}`] = makeFlank(type, 2, `Double ${Class[type].LABEL.replace(/\s+Gun$/, "")}`, { extraStats: [g.doubleTwin] });
};

const hybridTanksT4 = [
    // Base Tank    //Director
    ["accurator", "Accugator"]
];
for (let i = 0; i < hybridTanksT4.length; i++) {
    const type = hybridTanksT4[i][0];
    const director = hybridTanksT4[i][1];

    function typeify(x) {
        return x.charAt(0).toLowerCase() + x.slice(1).replace(/[\s-]+/g, "");
    };
    const typeDirector = typeify(director);

    Class[typeDirector] = makeOver(type, director, preset.hybrid);
};

//export const ak47 = attachTank("rimfire", "blaster", "AK-47");
export const assassinator = attachTank("chainGun", "blaster", "Assassinator");

export const bentHalve = attachTank("gatlingGun", "triBlaster", "Bent Halve");
export const waterslide = attachTank("gatlingGun", "splasher", "Waterslide");
export const eviscerator = attachTank("gatlingGun", "flamethrower_RG", "Eviscerator");
export const sacrificer = attachTank("gatlingGun", "subverter", "Sacrificer");
export const throwgun = attachTank("gatlingGun", "queller", "Throwgun");
export const trench = attachTank("gatlingGun", "volley", "Trench");

Class.autoMachineFlank.UPGRADES_TIER_4.push(...["Artillery", "Minigun", "Gunner", "Sprayer", "Blaster", "Gatling", "Diesel"].map((x) => `autoDouble${x}`)/*, "hexaMachine*/);
Class.doubleArtillery.UPGRADES_TIER_4.push("autoDoubleArtillery");
Class.doubleBlaster.UPGRADES_TIER_4.push("autoDoubleBlaster", "thirdNTwoThirds");
Class.doubleDiesel.UPGRADES_TIER_4.push("autoDoubleDiesel");
Class.doubleGatling.UPGRADES_TIER_4.push("doubleFocal", "doubleAccurator", "doubleNailgun", "doubleChain", "autoDoubleGatling", "twoThirdsNThird");
Class.doubleGunner.UPGRADES_TIER_4.push("autoDoubleGunner");
Class.doubleMinigun.UPGRADES_TIER_4.push("autoDoubleMinigun");
Class.doubleSprayer.UPGRADES_TIER_4.push("doubleRedistributor", "doubleAtomizer", "doubleFocal", "doubleSplasher"/*, "triFrother"*/, "doubleFoamer", "autoDoubleSprayer");

export const lawnmower = attachTank("focal", "blaster", "Lawnmower");
export const gatling3 = makeRadialAuto("gatlingAutoTankGun", { isTurret: true, danger: 8, size: 13, label: "Gatling-3", body: Class.sniper3.BODY });

Class.gator.UPGRADES_TIER_4.push("mizzler", "accugator", "overnailer");

export const machineQuadruple = makeFlank("machineGun", 4, "Machine Quadruple", { extraStats: [g.doubleTwin, g.tripleTwin], danger: 8 });
export const pneumonicGun = attachTank("nailgun", "blaster", "Pneumonic Gun");
export const slicer = attachTank("accurator", "blaster", "Slicer");


export const thirdNTwoThirds = {
    PARENT: "genericTank",
    LABEL: "Third 'n Two Thirds",
    DANGER: 7,
    HAS_NO_RECOIL: true,
    BODY: Class.gatlingGun.BODY,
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
    BODY: Class.gatlingGun.BODY,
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
Class.sniper3.UPGRADES_TIER_4.push("gatling3");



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
    Class.machineQuadruple.LABEL = "Quad Machine";
    Class.overmachineFlank.LABEL = "Overdouble Machine";
};

if (Config.retrograde && Config.arms_race) {
    Class.artillery.UPGRADES_TIER_3.push("doubleArtillery");
    Class.assassin.UPGRADES_TIER_3.push("chainGun");
    Class.blaster.UPGRADES_TIER_3.push("queller", "volley", "spudger", "doubleBlaster", "ripoff", "autoBlaster");
    Class.diesel.UPGRADES_TIER_3.push("doubleDiesel");
    Class.gatlingGun.UPGRADES_TIER_3.push("chainGun", "spudger", "doubleGatling", "gator", "autoGatlingGun" /* widget */);
    Class.machineFlank.UPGRADES_TIER_3.push("doubleArtillery", "doubleMinigun", "doubleGunner", "doubleSprayer", "doubleBlaster", "doubleGatling", "doubleDiesel", "triMachine", "autoMachineFlank");
    Class.machineFlank.UPGRADES_TIER_4 = ["overmachineFlank"];
    Class.minigun.UPGRADES_TIER_3.push("doubleMinigun");
    Class.sprayer.UPGRADES_TIER_3.push("doubleSprayer");

    Class.accurator.UPGRADES_TIER_4 = ["winder", "accugator", "autoAccurator", "slicer"];
    Class.chainGun.UPGRADES_TIER_4.push("assassinator");
    //Class.rimfire.UPGRADES_TIER_4 = ["assassinator"];
    Class.triBlaster.UPGRADES_TIER_4 = ["bentHalve"];
    Class.splasher.UPGRADES_TIER_4 = ["waterslide"];
    Class.subverter.UPGRADES_TIER_4 = ["sacrificer"];
    Class.queller.UPGRADES_TIER_4 = ["throwgun"];
    Class.volley.UPGRADES_TIER_4 = ["trench"];
    Class.focal.UPGRADES_TIER_4.push("winder", "lawnmower");
    Class.flamethrower_RG.UPGRADES_TIER_4 = ["autoFlamethrower_RG", "waterslide"];
    Class.halfNHalf.UPGRADES_TIER_4 = ["thirdNTwoThirds", "twoThirdsNThird", "lawnmower", "slicer", "pneumonicGun", "assassinator", "doubleSpudger", "bentHalve", "waterslide", "eviscerator", "sacrificer", "throwgun", "trench", "autoHalfNHalf"];
    Class.machineTriple.UPGRADES_TIER_4 = ["machineQuadruple", "tripleArtillery", "tripleMinigun", "tripleGunner", "tripleSprayer", "tripleBlaster", "tripleGatling", "tripleDiesel"/*, "hexaMachine"*/, "autoMachineTriple"];
    Class.nailgun.UPGRADES_TIER_4.push("pneumonicGun");


    for (const type of Class.focal.UPGRADES_TIER_4) {
        if (type == "central") {
            Class[type].BODY = Class.assassin.BODY;
        } else {
            Class[type].BODY = Class.focal.BODY;
        }
        Class[type].CONTROLLERS = ["zoom"];
    };
};
