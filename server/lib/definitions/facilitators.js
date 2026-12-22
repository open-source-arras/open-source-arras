import { Entity } from "../../game/entities/entity.js";
import { getRealSizeLazy } from "../../game/entities/subFunctions.js";
import { Config } from "../../loaders/global.js";
import { statnames, basePolygonDamage, basePolygonHealth, dfltskl } from "./constants.js";
import * as g from "./gunvals.js";
import * as generics from "./groups/generics.js";
import * as projectiles from "./groups/projectiles.js";

/** structuredClone wrapper that removes upgrade tiers and fixes some references to other types */
export function dereference(type) {
    const output = structuredClone(type);
    if (type.GUNS) {
        for (let i = 0; i < type.GUNS.length; i++) {
            if (output.GUNS[i].PROPERTIES) {
                output.GUNS[i].PROPERTIES.TYPE = type.GUNS[i].PROPERTIES.TYPE;
            }
        }
    }
    if (type.TURRETS) {
        for (let i = 0; i < type.TURRETS.length; i++) {
            output.TURRETS[i].TYPE = type.TURRETS[i].TYPE;
        }
    }
    if (type.PROPS) {
        for (let i = 0; i < type.PROPS.length; i++) {
            output.PROPS[i].TYPE = type.PROPS[i].TYPE;
        }
    }
    for (const key in output) {
        if (key.startsWith("UPGRADES_TIER_")) {
            delete output[key];
        }
    }
    return output;
}
export function getStatFrom(stat = [], types = []) {
    const totalStats = {};
    for (let i = 0; i < types.length; i++) {
        totalStats[types[i]] = combineStats(stat)[types[i]];
    }
    return totalStats;
}
function rotatePoint(px, py, cx, cy, degrees) {
    const radians = degrees * (Math.PI / 180);

    const x = px - cx;
    const y = py - cy;

    let rotatedX = x * Math.cos(radians) - y * Math.sin(radians);
    let rotatedY = x * Math.sin(radians) + y * Math.cos(radians);
    if (Math.abs(rotatedX) < 0.01) {
        rotatedX = 0;
    }
    if (Math.abs(rotatedY) < 0.01) {
        rotatedY = 0;
    }
    return {
        x: rotatedX + cx,
        y: rotatedY + cy
    };
};
// Stat Modifiers
export function combineStats(stats) {
    try {
        // Build a blank array of the appropiate length
        const data = {
            reload: 1,
            recoil: 1,
            shudder: 1,
            size: 1,
            health: 1,
            damage: 1,
            pen: 1,
            speed: 1,
            maxSpeed: 1,
            range: 1,
            density: 1,
            spray: 1,
            resist: 1
        };

        for (let object = 0; object < stats.length; object++) {
            let gStat = stats[object];
            if (Array.isArray(gStat)) {
                gStat = {
                    reload: gStat[0], recoil: gStat[1], shudder: gStat[2],
                    size: gStat[3], health: gStat[4], damage: gStat[5],
                    pen: gStat[6], speed: gStat[7], maxSpeed: gStat[8],
                    range: gStat[9], density: gStat[10], spray: gStat[11],
                    resist: gStat[12]
                };
            }
            data.reload *= gStat.reload ?? 1;
            data.recoil *= gStat.recoil ?? 1;
            data.shudder *= gStat.shudder ?? 1;
            data.size *= gStat.size ?? 1;
            data.health *= gStat.health ?? 1;
            data.damage *= gStat.damage ?? 1;
            data.pen *= gStat.pen ?? 1;
            data.speed *= gStat.speed ?? 1;
            data.maxSpeed *= gStat.maxSpeed ?? 1;
            data.range *= gStat.range ?? 1;
            data.density *= gStat.density ?? 1;
            data.spray *= gStat.spray ?? 1;
            data.resist *= gStat.resist ?? 1;
        }
        return data;
    } catch (err) {
        console.log(err);
        throw JSON.stringify(stats);
    }
}
export function setBuild(build) {
    const skills = build.split(build.includes("/") ? "/" : "").map((r) => parseInt(r));
    if (skills.length !== 10) {
        throw new RangeError("Your build cannot be longer than 10 entries!");
    }
    return [6, 4, 3, 5, 2, 9, 0, 1, 8, 7].map((r) => skills[r]);
}
export function skillSet(args) {
    const skcnv = {
        rld: 0,
        pen: 1,
        str: 2,
        dam: 3,
        spd: 4,
        shi: 5,
        atk: 6,
        hlt: 7,
        rgn: 8,
        mob: 9
    };
    const skills = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const s in args) {
        const i = skcnv[s];
        if (i === undefined) {
            continue;
        }
        skills[skcnv[s]] = Math.round(Config.skill_cap * args[s]);
    }
    return skills;
}

// Upgrade Modifiers
export function addUpgrades(type, tier, upgrades = [], options = {}) {
    const upgradeList = upgrades.map((x) => x + (options.suffix ?? ""));
    const index = options.index ?? -1;

    if (type[`UPGRADES_TIER_${tier}`] == undefined) {
        type[`UPGRADES_TIER_${tier}`] = upgradeList;
        return;
    };

    if (index !== -1) {
        type[`UPGRADES_TIER_${tier}`].splice(index, 0, ...upgradeList);
        return;
    };

    type[`UPGRADES_TIER_${tier}`].push(...upgradeList);
}
export function removeUpgrades(type, tier, upgrades = []) {
    const typeUpgrades = type[`UPGRADES_TIER_${tier}`];
    if (typeUpgrades == undefined) {
        return;
    }
    for (let i = typeUpgrades.length - 1; i >= 0; i--) {
        const string = typeUpgrades[i];
        for (const upgrade of upgrades) {
            if (string === upgrade) {
                typeUpgrades.splice(i, 1);
            }
        }
    }
}

// Projectile Generators
export function makePresent(body, wrap) {
    return {
        PARENT: "food",
        LABEL: "Present",
        VALUE: 6e3,
        SHAPE: 4,
        SIZE: 25,
        COLOR: body,
        BODY: {
            DAMAGE: basePolygonDamage,
            DENSITY: 50,
            HEALTH: 10 * basePolygonHealth,
            RESIST: 3,
            PENETRATION: 1.1,
            ACCELERATION: 0.02
        },
        DRAW_HEALTH: true,
        PROPS: [
            {
                TYPE: ["healerHat", { COLOR: wrap }],
                POSITION: {
                    SIZE: 19.5,
                    LAYER: 1
                }
            }
        ]
    };
}

// Weapon Modifiers
export function weaponArray(weapons, count, options = {}) {
    // delayIncrement: how much each side's delay increases by
    // delayOverflow: false to constrain the delay value between [0, 1)
    if (!Array.isArray(weapons)) {
        weapons = [weapons];
    }
    const isTurret = weapons[0].TYPE != undefined;
    let angleKey = isTurret ? 3 : 5;
    let delayKey = 6;
    const angleIncrement = options.startAngle ?? 0;
    const delayIncrement = options.delayIncrement ?? 0;

    const output = [];
    for (const weapon of weapons) {
        for (let i = 0; i < count; i++) {
            const angle = 360 / count * i + angleIncrement;
            const delay = delayIncrement * i;
            const newWeapon = dereference(weapon);

            if (!Array.isArray(newWeapon.POSITION)) {
                angleKey = "ANGLE";
                delayKey = "DELAY";
            }

            newWeapon.POSITION[angleKey] = (newWeapon.POSITION[angleKey] ?? 0) + angle;
            if (!isTurret) {
                newWeapon.POSITION[delayKey] = (newWeapon.POSITION[delayKey] ?? 0) + delay;
                if (!options.delayOverflow) {
                    newWeapon.POSITION[delayKey] %= 1;
                }
            }
            output.push(newWeapon);
        }
    }
    return output;
}
export function weaponMirror(weapons, options = {}) {

    /*
    - weapons: what guns to mirror

    Available options:
    - delayIncrement: delay increment for mirrored guns
    - delayOverflow: whether the gun delay can exceed 1 or not, default false
    */

    if (!Array.isArray(weapons)) {
        weapons = [weapons];
    }
    const isTurret = weapons[0].TYPE != undefined;
    let yKey = isTurret ? 2 : 4;
    let angleKey = isTurret ? 3 : 5;
    let delayKey = 6;

    options.delayIncrement ??= 0;
    options.delayOverflow ??= false;

    const output = [];
    for (const weapon of weapons) {
        const newWeapon = dereference(weapon);

        if (!Array.isArray(newWeapon.POSITION)) {
            yKey = "Y";
            angleKey = "ANGLE";
            delayKey = "DELAY";
        }

        newWeapon.POSITION[yKey] = (newWeapon.POSITION[yKey] ?? 0) * -1;
        newWeapon.POSITION[angleKey] = (newWeapon.POSITION[angleKey] ?? 0) * -1;
        newWeapon.POSITION[delayKey] = (newWeapon.POSITION[delayKey] ?? 0) + options.delayIncrement;
        if (!options.delayOverflow) {
            newWeapon.POSITION[delayKey] %= 1;
        }
        output.push(weapon, newWeapon);

    }
    return output;
}
export function weaponStack(weapons, count, options = {}) {

    /*
    - weapons: what guns to stack

    Available options:
    - count: number of guns in the stack
    - lengthOffset: distance between stack gun lengths
    - xPosOffset: distance between stack gun x positions
    - delayIncrement: delay increment between stack guns
    - delayOverflow: whether the gun delay can exceed 1 or not, default false
    */

    if (!Array.isArray(weapons)) {
        weapons = [weapons];
    }
    const isTurret = weapons[0].TYPE != undefined;
    let lengthKey = 0;
    let xPosKey = isTurret ? 1 : 3;
    let delayKey = 6;

    options.lengthOffset ??= 0;
    options.xPosOffset ??= 0;
    options.delayIncrement ??= 0;
    options.delayOverflow ??= false;

    const output = [];
    for (const weapon of weapons) {
        for (let i = 0; i < count; i++) {
            const delay = options.delayIncrement * i;
            const newWeapon = dereference(weapon);

            if (!Array.isArray(newWeapon.POSITION)) {
                lengthKey = "LENGTH";
                xPosKey = "X";
                delayKey = "DELAY";
            }

            newWeapon.POSITION[lengthKey] = (newWeapon.POSITION[lengthKey] ?? 0) - (i * options.lengthOffset);
            newWeapon.POSITION[xPosKey] = (newWeapon.POSITION[xPosKey] ?? 0) - (i * options.xPosOffset);
            newWeapon.POSITION[delayKey] = (newWeapon.POSITION[delayKey] ?? 0) + delay;
            if (!options.delayOverflow) {
                newWeapon.POSITION[delayKey] %= 1;
            }
            output.push(newWeapon);
        }
    }
    return output;
}

// Tank Modifiers
export function attachTank(baseType, attachType, name, options = {}) {
    const angle = options.angle ??= 0;

    const baseProperties = { ...baseType };
    for (const key of Object.keys(baseProperties)) {
        if (/^UPGRADES_TIER_\d+$/.test(key)) {
            delete baseProperties[key];
        }
    };

    return {
        ...baseProperties,
        LABEL: name,
        GUNS: [
            ...(baseType.GUNS || []).map((gun) => ({
                ...gun,
                POSITION: {
                    ...gun.POSITION,
                    ANGLE: ((gun.POSITION.ANGLE || 0) + angle) % 360
                }
            })),
            ...(attachType.GUNS || []).map((gun) => ({
                ...gun,
                POSITION: {
                    ...gun.POSITION,
                    ANGLE: ((gun.POSITION.ANGLE || 0) + angle + 180) % 360
                }
            }))
        ]
    };
}
export function makeAuto(type, name = -1, options = {}) {

    /*
    Available options:
    - type: what turret (or regular Class) to use as the mounted turret
    - color: turret body color
    - size: turret size
    - x: turret X position
    - y: turret Y position
    - angle: turret offset angle
    - arc: turret FOV arc
    - layer: turret layer
    - total: number of turrets
    - independent: whether the turret ignores parent tank inputs
    - clearProps: whether to clear the parent tank's existing props or not (recommended for -drive tanks)
    - clearTurrets: whether to clear the parent tank's existing turrets or not
    */

    const output = dereference(type);
    const autogun = weaponArray({
        POSITION: {
            SIZE: options.size ?? 10,
            ANGLE: options.angle ?? 180,
            X: options.x ?? 0,
            Y: options.y ?? 0,
            ARC: options.arc ?? 360,
            LAYER: options.layer ?? 1
        },
        TYPE: [
            options.type ?? "autoTurret",
            {
                CONTROLLERS: ["nearestDifferentMaster"],
                INDEPENDENT: options.independent ?? true,
                COLOR: options.color ??= "grey"
            }
        ]
    }, options.total ??= 1);
    if (type.GUNS) {
        output.GUNS = type.GUNS;
    }
    if (!type.TURRETS || options.clearTurrets) {
        output.TURRETS = [...autogun];
    } else {
        output.TURRETS = [...type.TURRETS, ...autogun];
    }
    if (!type.PROPS || options.clearProps) {
        output.PROPS = [];
    } else {
        output.PROPS = [...type.PROPS];
    }
    if (name == -1) {
        output.LABEL = `Auto-${type.LABEL}`;
        if (type.UPGRADE_LABEL !== undefined) {
            output.UPGRADE_LABEL = `Auto-${type.LABEL}`;
        }
    } else {
        output.LABEL = name;
        if (type.UPGRADE_LABEL !== undefined) {
            output.UPGRADE_LABEL = name;
        }
    }
    output.DANGER = type.DANGER + 1;
    return output;
}
export function makeBattle(type, name = -1, options = {}) {
    const output = dereference(type);

    const widthOffset = options.widthOffset ?? 0;
    const angle = 180 - (options.angle ?? 125);

    const count = options.count ?? 2;
    const independent = options.independent ?? false;
    // const maxChildren = options.maxDrones ?? 3;
    const stats = options.extraStats ?? [];

    options.renderBehind ??= false;

    const spawners = [];
    const guidedSpawnerProperties = {
        SHOOT_SETTINGS: combineStats([g.swarm, g.battleship, ...stats]),
        TYPE: ["swarm", { INDEPENDENT: independent }],
        STAT_CALCULATOR: "swarm",
        LABEL: "Guided"
    };
    const autoSpawnerProperties = {
        SHOOT_SETTINGS: combineStats([g.swarm, ...stats]),
        TYPE: ["swarm", { AI: { FARMER: true }, INDEPENDENT: true }],
        STAT_CALCULATOR: "swarm",
        LABEL: "Autonomous"
    };
    if (count % 2 == 1) {
        spawners.push(...weaponMirror({
            POSITION: {
                LENGTH: 9,
                WIDTH: 7.2 + widthOffset,
                ASPECT: 0.6,
                X: 5,
                Y: 4,
                ANGLE: 180
            },
            PROPERTIES: autoSpawnerProperties
        }, { delayIncrement: 0.5 }));
    }
    for (let i = 2; i <= (count - count % 2); i += 2) {
        spawners.push(
            ...weaponMirror({
                POSITION: {
                    LENGTH: 9,
                    WIDTH: 7.2 + widthOffset,
                    ASPECT: 0.6,
                    X: 5,
                    Y: 4,
                    ANGLE: 180 - angle * i / 2
                },
                PROPERTIES: guidedSpawnerProperties
            }, { delayIncrement: 0.5 }),
            ...weaponMirror({
                POSITION: {
                    LENGTH: 9,
                    WIDTH: 7.2 + widthOffset,
                    ASPECT: 0.6,
                    X: 5,
                    Y: 4,
                    ANGLE: 180 + angle * i / 2
                },
                PROPERTIES: autoSpawnerProperties
            }, { delayIncrement: 0.5 })
        );
    }
    if (options.renderBehind) {
        output.GUNS = type.GUNS == null ? spawners : spawners.concat(type.GUNS);
    } else {
        output.GUNS = type.GUNS == null ? spawners : type.GUNS.concat(spawners);
    }
    output.LABEL = name == -1 ? `Battle${type.LABEL.toLowerCase()}` : name;
    if (type.UPGRADE_LABEL !== undefined) {
        output.UPGRADE_LABEL = output.LABEL;
    }
    return output;
}
export function makeBird(type, name = -1, options = {}) {
    const output = dereference(type);
    const frontRecoilFactor = options.frontRecoil ?? 1;
    const backRecoilFactor = options.frontRecoil ?? 1;
    const color = options.frontRecoil;
    const dangerIncrement = options.danger ?? 1;

    // Thrusters
    const backRecoil = 0.5 * backRecoilFactor;
    const shootyBois = [
        ...weaponMirror({
            POSITION: {
                LENGTH: 16,
                WIDTH: 8,
                ANGLE: 153,
                DELAY: 0.1
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster, { recoil: backRecoil }]),
                TYPE: "bullet",
                LABEL: "thruster"
            }
        }),


        ...(options.bomber ? [
            {
                POSITION: {
                    LENGTH: 14,
                    WIDTH: 8,
                    ANGLE: 180
                }
            },
            {
                POSITION: {
                    LENGTH: 4,
                    WIDTH: 8,
                    ASPECT: 1.7,
                    X: 14,
                    ANGLE: 180
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster, g.trap, { recoil: backRecoil }]),
                    TYPE: "trap",
                    LABEL: "thruster"
                }
            }
        ] : [
            {
                POSITION: {
                    LENGTH: 18,
                    WIDTH: 8,
                    ANGLE: 180,
                    DELAY: 0.6
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster, { recoil: backRecoil }]),
                    TYPE: "bullet",
                    LABEL: "thruster"
                }
            }
        ])
    ];
    if (options.super) {
        shootyBois.splice(0, 0, ...weaponMirror({
            POSITION: {
                LENGTH: 14,
                WIDTH: 8,
                ANGLE: 130,
                DELAY: 0.6
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.thruster, { recoil: backRecoil }/*, g.bitsmall*/]), // leaked jimmy (bird crowbar) code has "g.bitsmall" (whatever that does) on the side birds
                TYPE: "bullet",
                LABEL: "thruster"
            }
        }));
    }
    if (options.surfer) {
        shootyBois.push(...weaponMirror({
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
                TYPE: ["swarm", { AI: { FARMER: true }, INDEPENDENT: true }],
                STAT_CALCULATOR: "swarm"
            }
        }));
    }
    if (options.fighter) {
        shootyBois.push(...weaponMirror({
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
        }));
    }
    // Assign thruster color
    if (color) {
        for (const gun of shootyBois) {
            gun.PROPERTIES.TYPE = [gun.PROPERTIES.TYPE, { COLOR: color }];
        }
    }

    // Modify front barrels
    for (const gun of output.GUNS) {
        if (gun.PROPERTIES) {
            gun.PROPERTIES.ALT_FIRE = true;
            // Nerf front barrels
            if (gun.PROPERTIES.SHOOT_SETTINGS) {
                gun.PROPERTIES.SHOOT_SETTINGS = combineStats([gun.PROPERTIES.SHOOT_SETTINGS, g.flankGuard, g.triAngle, g.triAngleFront, { recoil: frontRecoilFactor }]);
            }
        }
    }
    // Assign misc settings
    if (output.FACING_TYPE == "locksFacing") {
        output.FACING_TYPE = "toTarget";
    }
    output.GUNS = type.GUNS == null ? [...shootyBois] : [...output.GUNS, ...shootyBois];
    output.LABEL = name == -1 ? `Bird ${type.LABEL}` : name;
    output.DANGER = type.DANGER + (dangerIncrement ?? 7);
    if (type.UPGRADE_LABEL !== undefined) {
        output.UPGRADE_LABEL = output.LABEL;
    }
    return output;
}
export function makeCap(type, name = -1, options = {}) {
    const output = dereference(type);

    const widthOffset = options.widthOffset ?? 0;
    const angle = 180 - (options.angle ?? 125);

    const count = options.count ?? 2;
    const independent = options.independent ?? false;
    // const cycle = options.cycle ?? true;
    const maxChildren = options.maxDrones ?? 3;
    // const stats = options.extraStats ?? [];

    options.renderBehind ??= false;

    const spawners = [];
    const spawnerProperties = {
        SHOOT_SETTINGS: combineStats([g.minion, g.spawner]),
        TYPE: ["minion", { INDEPENDENT: independent }],
        STAT_CALCULATOR: "drone",
        AUTOFIRE: true,
        SYNCS_SKILLS: true,
        MAX_CHILDREN: maxChildren
    };
    if (count % 2 == 1) {
        spawners.push({
            POSITION: {
                LENGTH: 4.5,
                WIDTH: 9 + widthOffset,
                X: 10.5,
                ANGLE: 180
            }
        }, {
            POSITION: {
                LENGTH: 1,
                WIDTH: 11 + widthOffset,
                X: 15,
                ANGLE: 180
            },
            PROPERTIES: spawnerProperties
        }, {
            POSITION: {
                LENGTH: 11.5,
                WIDTH: 11 + widthOffset,
                ANGLE: 180
            }
        });
    }
    for (let i = 2; i <= (count - count % 2); i += 2) {
        spawners.push(...weaponMirror([{
            POSITION: {
                LENGTH: 4.5,
                WIDTH: 9 + widthOffset,
                X: 10.5,
                ANGLE: 180 - angle * i / 2
            }
        },
        {
            POSITION: {
                LENGTH: 1,
                WIDTH: 11 + widthOffset,
                X: 15,
                ANGLE: 180 - angle * i / 2
            },
            PROPERTIES: spawnerProperties
        },
        {
            POSITION: {
                LENGTH: 11.5,
                WIDTH: 11 + widthOffset,
                ANGLE: 180 - angle * i / 2
            }
        }]));
    };
    if (options.renderBehind) {
        output.GUNS = type.GUNS == null ? spawners : spawners.concat(type.GUNS);
    } else {
        output.GUNS = type.GUNS == null ? spawners : type.GUNS.concat(spawners);
    }
    output.LABEL = name == -1 ? `Cap${type.LABEL.toLowerCase()}` : name;
    if (type.UPGRADE_LABEL !== undefined) {
        output.UPGRADE_LABEL = output.LABEL;
    }
    return output;
}
export function makeDrive(type, name = -1, projectile = generics.drone, options = {}) {
    if (!("REFERENCE_KEY" in projectile)) {
        throw new Error(`makeDrive: Projectile "${projectile.LABEL}" is missing the property "REFERENCE_KEY"!`);
    }

    const output = dereference(type);

    const hat = projectile === generics.swarm || projectile === projectiles.tinyMinion || options.forceTriangleHat ? {
        TYPE: ["triangleHat", { COLOR: "grey" }],
        POSITION: {
            SIZE: 8,
            ANGLE: 180,
            LAYER: 1
        }
    } : {
        TYPE: ["squareHat", { COLOR: "grey" }],
        POSITION: {
            SIZE: 9,
            LAYER: 1
        }
    };

    const GUNS = output.GUNS.map((gun) => ({
        ...gun,
        PROPERTIES: gun.PROPERTIES && {
            ...gun.PROPERTIES,
            TYPE: Array.isArray(gun.PROPERTIES.TYPE) ? [...gun.PROPERTIES.TYPE] : gun.PROPERTIES.TYPE
        }
    }));

    const autoProjectile = `makeDrive_${projectile.REFERENCE_KEY}`;
    const makeDriveProjectile = makeAuto(projectile, `Auto-${projectile.LABEL}`, { type: "droneAutoTurret", size: 9 });;
    makeDriveProjectile.REFERENCE_KEY = autoProjectile;

    for (const gun of GUNS) {
        if (!gun.PROPERTIES?.TYPE) {
            continue;
        }

        if (Array.isArray(gun.PROPERTIES.TYPE)) {
            gun.PROPERTIES.TYPE = [gun.PROPERTIES.TYPE];
        }

        if (gun.PROPERTIES.TYPE[0] === projectile) {
            gun.PROPERTIES.TYPE[0] = autoProjectile;
        }
    }

    if (type.GUNS != null) {
        output.GUNS = GUNS;
    }
    if (type.TURRETS == null) {
        output.TURRETS = [hat];
    } else {
        output.TURRETS = [...type.TURRETS, hat];
    }

    output.LABEL = name == -1 ? `${type.LABEL}drive` : output.LABEL = name;
    output.UPGRADE_LABEL = undefined;
    output.DANGER = type.DANGER ? type.DANGER + 1 : undefined;

    return { output, makeDriveProjectile };
}
export function makeFlank(type, count, name = -1, options = {}) {
    const output = dereference(type);
    const extraStats = options.extraStats ??= [];
    for (const gun of output.GUNS) {
        if (gun.PROPERTIES) {
            if (gun.PROPERTIES.SHOOT_SETTINGS) {
                gun.PROPERTIES.SHOOT_SETTINGS = combineStats([gun.PROPERTIES.SHOOT_SETTINGS, ...extraStats]);
            }
        }
    }
    output.GUNS = weaponArray(output.GUNS, count ?? 3, { delayIncrement: options.delayIncrement ?? 0, delayOverflow: options.delayOverflow ?? false, startAngle: options.startAngle ?? 0 });
    output.LABEL = name == -1 ? type.LABEL : name;
    output.DANGER = options.danger ??= 6;
    output.HAS_NO_RECOIL = options.noRecoil ??= false;
    return output;
}
export function makeFore(type, name = -1, options = {}) {
    const output = dereference(type);

    const heightOffset = options.heightOffset ?? 0;
    const widthOffset = options.widthOffset ?? 0;
    const angle = 180 - (options.angle ?? 125);

    const count = options.count ?? 2;
    const independent = options.independent ?? false;
    const cycle = options.cycle ?? true;
    const maxChildren = options.maxDrones ?? 1;
    const stats = options.extraStats ?? [];
    const droneType = options.drive == true ? "autoDrone" : "drone";

    options.renderBehind ??= false;

    const driveHat = [
        {
            TYPE: ["squareHat", { COLOR: "grey" }],
            POSITION: {
                SIZE: 9,
                LAYER: 1
            }
        }
    ];
    const spawners = [];
    const spawnerProperties = {
        SHOOT_SETTINGS: combineStats([g.drone, g.honcho, ...stats]),
        TYPE: [droneType, { INDEPENDENT: independent }],
        AUTOFIRE: true,
        SYNCS_SKILLS: true,
        STAT_CALCULATOR: "drone",
        WAIT_TO_CYCLE: cycle,
        MAX_CHILDREN: maxChildren
    };
    if (count % 2 == 1) {
        spawners.push({
            POSITION: {
                LENGTH: 12 + heightOffset,
                WIDTH: 14 + widthOffset,
                ASPECT: 1.3,
                X: 2,
                ANGLE: 180
            },
            PROPERTIES: spawnerProperties
        });
    }
    for (let i = 2; i <= (count - count % 2); i += 2) {
        spawners.push({
            POSITION: {
                LENGTH: 12 + heightOffset,
                WIDTH: 14 + widthOffset,
                ASPECT: 1.3,
                X: 2,
                ANGLE: 180 - angle * i / 2
            },
            PROPERTIES: {
                ...spawnerProperties,
                MAX_CHILDREN: maxChildren + 1
            }
        }, {
            POSITION: {
                LENGTH: 12 + heightOffset,
                WIDTH: 14 + widthOffset,
                ASPECT: 1.3,
                X: 2,
                ANGLE: 180 + angle * i / 2
            },
            PROPERTIES: spawnerProperties
        });
    }
    if (options.renderBehind) {
        output.GUNS = type.GUNS == null ? spawners : spawners.concat(type.GUNS);
    } else {
        output.GUNS = type.GUNS == null ? spawners : type.GUNS.concat(spawners);
    }
    if (options.drive) {
        output.TURRETS = type.TURRETS == null ? driveHat : type.TURRETS.concat(driveHat);
    }
    output.LABEL = name == -1 ? `Fore${type.LABEL.toLowerCase()}${options.drive ? "drive" : ""}` : name;
    if (type.UPGRADE_LABEL !== undefined) {
        output.UPGRADE_LABEL = output.LABEL;
    }
    return output;
}
export function makeGuard(type, name = -1, options = {}) {
    const output = dereference(type);
    const dangerIncrement = options.danger ?? 2;

    // Rear Trap Launcher
    let trapper = {
        GUNS: [
            {
                POSITION: {
                    LENGTH: 13,
                    WIDTH: 8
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
        ]
    };
    if (options.type) {
        trapper = dereference(options.type);
    }

    // Rotate 180 degrees
    for (const gun of trapper.GUNS) {
        if (gun.POSITION) {
            if (gun.POSITION.ANGLE) {
                gun.POSITION.ANGLE = gun.POSITION.ANGLE + 180;
            } else {
                gun.POSITION.ANGLE = 180;
            }
        }
    }

    // Add two more if we're making a Tri-Guard
    if (options.triple) {
        trapper.GUNS.push(
            ...weaponArray(trapper.GUNS, 2, { startAngle: 90 })
        );
    }

    // Nerf existing barrels
    if (output.GUNS) {
        for (const gun of output.GUNS) {
            if (gun.PROPERTIES) {
                if (gun.PROPERTIES.SHOOT_SETTINGS) {
                    gun.PROPERTIES.SHOOT_SETTINGS = combineStats([gun.PROPERTIES.SHOOT_SETTINGS, g.flankGuard, g.flankGuard]);
                }
            }
        }
    }

    // Assign misc settings
    output.GUNS = type.GUNS == null ? trapper.GUNS : [...output.GUNS, ...trapper.GUNS];
    output.DANGER = type.DANGER + dangerIncrement;
    output.LABEL = name == -1 ? `${type.LABEL} Guard` : name;
    if (type.UPGRADE_LABEL !== undefined) {
        output.UPGRADE_LABEL = output.LABEL;
    }
    output.STAT_NAMES = statnames.mixed;
    return output;
}
export function makeGunner(type, name = -1, options = {}) {
    const output = dereference(type);

    // Rear Gunner
    const gunner = [
        ...weaponMirror({
            POSITION: {
                LENGTH: options.gunLength ?? 19,
                WIDTH: 2,
                Y: -2.5,
                ANGLE: 180
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.pelleter, g.power, g.twin, { recoil: 4 }, { recoil: 1.8 }]),
                TYPE: "bullet"
            }
        }, { delayIncrement: 0.5 })
    ];
    if (!options.noDeco) {
        gunner.push({
            POSITION: {
                LENGTH: 12,
                WIDTH: 11,
                ANGLE: 180
            }
        }
        );
    }

    // Assign misc settings
    if (options.renderBehind) {
        output.GUNS = type.GUNS == null ? gunner : gunner.concat(output.GUNS);
    } else {
        output.GUNS = type.GUNS == null ? gunner : output.GUNS.concat(gunner);
    }
    output.DANGER = type.DANGER + 1;
    output.LABEL = name == -1 ? `Gunner ${type.LABEL}` : name;
    if (type.UPGRADE_LABEL !== undefined) {
        output.UPGRADE_LABEL = output.LABEL;
    }
    return output;
}
export function makeOver(type, name = -1, options = {}) {
    const output = dereference(type);

    const widthOffset = options.widthOffset ?? 0;
    const angle = 180 - (options.angle ?? 125);

    const count = options.count ?? 2;
    const independent = options.independent ?? false;
    const cycle = options.cycle ?? true;
    const maxChildren = options.maxDrones ?? 3;
    const stats = options.extraStats ?? [];

    options.renderBehind ??= false;

    const spawners = [];
    const spawnerProperties = {
        SHOOT_SETTINGS: combineStats([g.drone, g.overseer, ...stats]),
        TYPE: ["drone", { INDEPENDENT: independent }],
        AUTOFIRE: true,
        SYNCS_SKILLS: true,
        STAT_CALCULATOR: "drone",
        WAIT_TO_CYCLE: cycle,
        MAX_CHILDREN: maxChildren
    };
    if (count % 2 == 1) {
        spawners.push({
            POSITION: {
                LENGTH: 6,
                WIDTH: 11 + widthOffset,
                ASPECT: 1.2,
                X: 8,
                ANGLE: 180
            },
            PROPERTIES: spawnerProperties
        });
    }
    for (let i = 2; i <= (count - count % 2); i += 2) {
        spawners.push(...weaponMirror({
            POSITION: {
                LENGTH: 6,
                WIDTH: 11 + widthOffset,
                ASPECT: 1.2,
                X: 8,
                ANGLE: 180 - angle * i / 2
            },
            PROPERTIES: spawnerProperties
        }));
    }
    if (options.renderBehind) {
        output.GUNS = type.GUNS == null ? spawners : spawners.concat(type.GUNS);
    } else {
        output.GUNS = type.GUNS == null ? spawners : type.GUNS.concat(spawners);
    }
    output.LABEL = name == -1 ? `Over${type.LABEL.toLowerCase()}` : name;
    if (type.UPGRADE_LABEL !== undefined) {
        output.UPGRADE_LABEL = output.LABEL;
    }
    return output;
}
export function makeSnake(type, count = 2, name = -1, options = {}) {
    const segment = dereference(type);
    segment.CAN_BE_ON_LEADERBOARD = false;
    segment.CLEAR_ON_MASTER_UPGRADE = true;
    segment.DISPLAY_NAME = false;
    segment.GUNS = options.segmentGuns ??= segment.GUNS;
    segment.PROPS = options.segmentProps ??= segment.PROPS;
    segment.TURRETS = options.segmentTurrets ??= segment.TURRETS;

    const output = dereference(type);
    output.LABEL = name == -1 ? `Snake ${type.LABEL}` : name;
    output.DANGER = options.danger ??= output.DANGER + 1;
    output.ON = [
        {
            event: "tick",
            handler: ({ body }) => {
                const numOfSegments = count;
                const segmentClass = segment;

                body.store.snakeSegments ??= [];
                body.tick ??= 0;
                body.tick++;

                if (body.store.snakeSegments.length < numOfSegments) {
                    if (body.tick % 30 == 0) {
                        const seg = new Entity(body, body);
                        seg.master = body;
                        seg.source = body;
                        seg.color = body.color;
                        seg.skill.score = body.skill.score;
                        seg.define(segmentClass);
                        body.store.snakeSegments.push(seg);
                    }
                }
                body.store.snakeSegments = body.store.snakeSegments.filter((x) => !x.isDead());

                let previous = body;
                const children = body.store.snakeSegments;

                for (const child of children) {
                    const dx = child.x - previous.x;
                    const dy = child.y - previous.y;
                    const distance = Math.hypot(dx, dy) || 1; // /0 possible ig
                    const factor = (child.size + previous.size) * 1 / distance;

                    child.x = previous.x + dx * factor;
                    child.y = previous.y + dy * factor;
                    child.velocity.x = 0; // No natural move!
                    child.velocity.y = 0; // No natural move!
                    child.life();
                    previous = child;
                }
            }
        }
    ];
    return output;
}
export function makeStorm(type, name = -1, projectile = generics.drone) {
    if (!("REFERENCE_KEY" in projectile)) {
        throw new Error(`makeStorm: Projectile "${projectile.LABEL}" is missing the property "REFERENCE_KEY"!`);
    }

    const output = dereference(type);

    const hat = projectile === projectiles.swarm || projectile === projectiles.tinyMinion ? {
        TYPE: ["triangleHat", { COLOR: "grey" }], // use base triangleHat as placeholder for now
        POSITION: {
            SIZE: 8,
            ANGLE: 180,
            LAYER: 1
        }
    } : {
        TYPE: "stormHat",
        POSITION: {
            SIZE: 9,
            LAYER: 1
        }
    };

    const GUNS = output.GUNS.map((gun) => ({
        ...gun,
        PROPERTIES: gun.PROPERTIES && {
            ...gun.PROPERTIES,
            TYPE: Array.isArray(gun.PROPERTIES.TYPE) ? [...gun.PROPERTIES.TYPE] : gun.PROPERTIES.TYPE
        }
    }));

    const stormAutoProjectile = `makeStorm_${projectile.REFERENCE_KEY}`;
    const makeStormProjectile = makeAuto(projectile, `Storm-${projectile.LABEL}`, { type: "stormAutoTurret", size: 9 });;
    makeStormProjectile.REFERENCE_KEY = stormAutoProjectile;

    for (const gun of GUNS) {
        if (!gun.PROPERTIES?.TYPE) {
            continue;
        }

        if (Array.isArray(gun.PROPERTIES.TYPE)) {
            gun.PROPERTIES.TYPE = [gun.PROPERTIES.TYPE];
        }

        if (gun.PROPERTIES.TYPE[0] === projectile) {
            gun.PROPERTIES.TYPE[0] = stormAutoProjectile;
        }
    }

    if (type.GUNS != null) {
        output.GUNS = GUNS;
    }
    if (type.TURRETS == null) {
        output.TURRETS = [hat];
    } else {
        output.TURRETS = [...type.TURRETS, hat];
    };
    output.LABEL = name == -1 ? `${type.LABEL}storm` : output.LABEL = name;
    output.UPGRADE_LABEL = undefined;
    output.DANGER = type.DANGER ? type.DANGER + 2 : undefined;

    return { output, makeStormProjectile };
}
export function makeVortex(type, name = -1, projectile = generics.drone) {
    if (!("REFERENCE_KEY" in projectile)) {
        throw new Error(`makeVortex: Projectile "${projectile.LABEL}" is missing the property "REFERENCE_KEY"!`);
    }

    const output = dereference(type);

    const hat = {
        TYPE: "vortexHat",
        POSITION: {
            SIZE: 9,
            LAYER: 1
        }
    };

    const GUNS = output.GUNS.map((gun) => ({
        ...gun,
        PROPERTIES: gun.PROPERTIES && {
            ...gun.PROPERTIES,
            TYPE: Array.isArray(gun.PROPERTIES.TYPE) ? [...gun.PROPERTIES.TYPE] : gun.PROPERTIES.TYPE
        }
    }));

    const vortexProjectile = `makeStorm_${projectile.REFERENCE_KEY}`;
    const makeVortexProjectile = makeAuto(projectile, `Storm-${projectile.LABEL}`, { type: "vortexTurret", size: 9 });;
    makeVortexProjectile.REFERENCE_KEY = vortexProjectile;

    for (const gun of GUNS) {
        if (!gun.PROPERTIES?.TYPE) {
            continue;
        }

        if (Array.isArray(gun.PROPERTIES.TYPE)) {
            gun.PROPERTIES.TYPE = [gun.PROPERTIES.TYPE];
        }

        if (gun.PROPERTIES.TYPE[0] === projectile) {
            gun.PROPERTIES.TYPE[0] = vortexProjectile;
        }
    }

    if (type.GUNS != null) {
        output.GUNS = GUNS;
    }
    if (type.TURRETS == null) {
        output.TURRETS = [hat];
    } else {
        output.TURRETS = [...type.TURRETS, hat];
    };
    output.LABEL = name == -1 ? `${type.LABEL}` : output.LABEL = name;
    output.UPGRADE_LABEL = undefined;
    output.DANGER = type.DANGER ? type.DANGER + 3 : undefined;

    return { output, makeVortexProjectile };
}
export function makeWhirlwind(type, options = {}) {
    const output = dereference(type);
    options.satellites ??= 4;
    const hat = [
        {
            POSITION: { SIZE: options.hatSize ??= 7.5, LAYER: options.hatLayer ??= 1 },
            TYPE: [options.hat ??= "squareHat_spin", { COLOR: options.hatColor ??= "grey" }]
        }
    ];
    if (options.dualLayer || options.enableHat2) {
        hat.push(
            {
                POSITION: { SIZE: options.hat2Size ??= 5.5, ANGLE: 180, LAYER: options.hat2Layer ??= 2 },
                TYPE: [options.hat2 ??= "squareHat_spin", { COLOR: options.hat2Color ??= "grey" }]
            }
        );
    }
    const satellites = [];
    for (let i = 0; i < options.satellites; i++) {
        satellites.push({
            POSITION: { WIDTH: options.satelliteSize ??= 6, LENGTH: 1 },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.satellite, ...options.extraStats ?? [], { recoil: 0 }]),
                TYPE: [options.satelliteType ??= "satellite", { ANGLE: i * (360 / options.satellites) }],
                MAX_CHILDREN: 1,
                AUTOFIRE: true,
                SYNCS_SKILLS: false,
                WAIT_TO_CYCLE: true
            }
        });
    }
    if (options.dualLayer) {
        for (let i = 0; i < options.satellites; i++) {
            satellites.push({
                POSITION: { WIDTH: options.satelliteSize ??= 6, LENGTH: 1 },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.satellite, ...options.extraStats ?? [], { recoil: 0 }]),
                    TYPE: [options.satelliteType ??= "satellite", { ANGLE: i * (360 / options.satellites), CONTROLLERS: [["orbit", { invert: true }]] }],
                    MAX_CHILDREN: 1,
                    AUTOFIRE: true,
                    SYNCS_SKILLS: false,
                    WAIT_TO_CYCLE: true
                }
            });
        }
    }
    if (type.GUNS == null) {
        output.GUNS = [...satellites];
    } else {
        output.GUNS = [...type.GUNS, ...satellites];
    }
    if (type.TURRETS == null) {
        output.TURRETS = [...hat];
    } else {
        output.TURRETS = [...type.TURRETS, ...hat];
    }
    output.AI = { SPEED: options.satelliteSpeed ??= 2 };
    output.ANGLE = (360 / options.satellites);
    if (type.CONTROLLERS == null) {
        output.CONTROLLERS = ["whirlwind"];
    } else {
        output.CONTROLLERS = [...type.CONTROLLERS, "whirlwind"];
    }
    output.DANGER = options.danger ??= type.DANGER + 1;
    if (options.label == -1) {
        output.LABEL = `Whirl ${type.LABEL}`;
        if (type.UPGRADE_LABEL !== undefined) {
            output.UPGRADE_LABEL = `Whirl ${type.LABEL}`;
        }
    } else {
        output.LABEL = options.label;
        if (type.UPGRADE_LABEL !== undefined) {
            output.UPGRADE_LABEL = options.label;
        }
    }
    return output;
}

// Tank Generators
export function makeMenu(name = -1, options = {}) {
    options.color ??= "mirror";

    return {
        PARENT: "genericTank",
        LABEL: name == -1 ? undefined : name,
        COLOR: options.color == "mirror" ? null : options.color,
        REROOT_UPGRADE_TREE: options.rerootTree,
        UPGRADE_COLOR: options.boxColor,
        UPGRADE_LABEL: options.boxLabel,
        UPGRADE_TOOLTIP: options.tooltip,
        SHAPE: options.shape ?? 0,
        IGNORED_BY_AI: true,
        SKILL_CAP: Array(10).fill(dfltskl),
        RESET_CHILDREN: true,
        GUNS: options.guns ?? [
            {
                POSITION: {
                    LENGTH: 18,
                    WIDTH: 10,
                    ASPECT: -1.4
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.basic]),
                    TYPE: "bullet"
                }
            }
        ],
        PROPS: options.props ?? [],
        TURRETS: options.turrets ?? [],
        UPGRADES_TIER_0: options.upgrades ?? []
    };
}
export function makeRadialAuto(type, options = {}) {

    /*
    - type: what turret (or regular Class) to use as the radial auto

    Available options:
    - count: number of turrets
    - isTurret: whether or not the `type` is a turret already
                (if this option is `false`, the `type` is assumed to not be a turret and the faciliator will create a new turret modeled after the `type`)
    - extraStats: extra stats to append to all turret barrels, on top of g.autoTurret
    - turret: the turret of which the guns to use instead of type
    - size: turret size
    - x: turret X
    - arc: turret FOV arc
    - angle: turret ring offset angle
    - label: label of the final tank
    - rotation: rotation speed of the final tank
    - danger: danger value of the final tank
    - body: body stats of the final tank
    - referenceKey: REFERENCE_KEY
    */

    const count = options.count ?? 3;
    const isTurret = options.isTurret ?? false;
    let turretIdentifier = type.REFERENCE_KEY;
    if (!isTurret) {
        turretIdentifier = `makeRadialAuto_${type.REFERENCE_KEY}`;
    }
    if (options.turret) {
        if (!("REFERENCE_KEY" in type)) {
            throw new Error(`makeRadialAuto: Turret "${options.turret.LABEL}" is missing the property "REFERENCE_KEY"!`);
        }
        turretIdentifier = `makeRadialAuto_${options.turret.REFERENCE_KEY}`;
    } else if (!("REFERENCE_KEY" in type)) {
        throw new Error(`makeRadialAuto: Definition "${type.LABEL}" is missing the property "REFERENCE_KEY"!`);
    }

    const definitions = {
        output: {
            PARENT: "genericTank",
            LABEL: options.label ?? (`${type.LABEL}-${count}`),
            HAS_NO_RECOIL: options.noRecoil ?? false,
            FACING_TYPE: ["spin", { speed: options.rotation ?? 0.02 }],
            DANGER: options.danger ?? (type.DANGER + 2),
            BODY: options.body ?? undefined,
            GUNS: [],
            TURRETS: weaponArray({
                TYPE: turretIdentifier,
                POSITION: {
                    SIZE: options.size ?? 11,
                    X: options.x ?? 8,
                    ANGLE: options.angle ?? 0,
                    ARC: options.arc ?? 190,
                    LAYER: options.layer ?? 0
                }
            }, count)
        }
    };

    if (options.referenceKey) {
        definitions.output.REFERENCE_KEY = options.referenceKey;
    }

    if (!isTurret) {
        type = dereference(type);

        let extraStats = options.extraStats ?? [];
        if (!Array.isArray(extraStats)) {
            extraStats = [extraStats];
        }

        definitions.autoGun = {
            PARENT: "genericTank",
            LABEL: "",
            REFERENCE_KEY: turretIdentifier,
            BODY: {
                FOV: 2
            },
            CONTROLLERS: ["canRepel", "onlyAcceptInArc", "mapAltToFire", "nearestDifferentMaster"],
            COLOR: "grey",
            GUNS: type.GUNS,
            TURRETS: type.TURRETS,
            PROPS: type.PROPS
        };

        for (const gun of options.turret) {
            if (!gun.PROPERTIES || !gun.PROPERTIES.SHOOT_SETTINGS) {
                continue;
            }

            gun.PROPERTIES.SHOOT_SETTINGS = combineStats([gun.PROPERTIES.SHOOT_SETTINGS, g.autoTurret, ...extraStats]);
        }
    }

    return definitions;
}

// Turret Modifiers
export function setTurretProjectileRecoil(type, recoilFactor) {
    type = dereference(type);

    if (type.GUNS) {
        // Sets the recoil of each of the turret's guns to the desired value.
        for (const gun of type.GUNS) {
            if (!gun.PROPERTIES) {
                continue;
            }

            // Set gun type to account for recoil factor
            let finalType = gun.PROPERTIES.TYPE;
            if (!Array.isArray(finalType)) {
                finalType = [finalType, {}];
            }
            if (typeof finalType[1] != "object") {
                finalType[1] = {};
            }
            // Set via BODY.RECOIL_FACTOR
            if (!finalType[1].BODY) {
                finalType[1].BODY = {};
            }
            finalType[1].BODY.RECOIL_MULTIPLIER = recoilFactor;

            // Save changes
            gun.PROPERTIES.TYPE = finalType;
        }
    }

    return type;
}

// Turret Generators
export function makeAura(damageFactor = 1, sizeFactor = 1, opacity = 0.3, auraColor) {
    const isHeal = damageFactor < 0;
    const auraType = isHeal ? "healAura" : "aura";
    const symbolType = isHeal ? "healerHat" : "auraSymbol";
    auraColor = auraColor ?? (isHeal ? "red" : "teal");
    return {
        PARENT: "genericTank",
        INDEPENDENT: true,
        LABEL: "",
        COLOR: "darkGrey",
        GUNS: [
            {
                POSITION: {
                    LENGTH: 0,
                    WIDTH: 20
                },
                PROPERTIES: {
                    SHOOT_SETTINGS: combineStats([g.aura, { size: sizeFactor, damage: damageFactor }]),
                    TYPE: [auraType, { COLOR: auraColor, ALPHA: opacity }],
                    MAX_CHILDREN: 1,
                    AUTOFIRE: true,
                    SYNCS_SKILLS: true
                }
            }
        ],
        TURRETS: [
            {
                TYPE: [symbolType, { COLOR: auraColor, INDEPENDENT: true }],
                POSITION: {
                    SIZE: 20 - 7.5 * isHeal,
                    ARC: 360,
                    LAYER: 1
                }
            }
        ]
    };
}
export function makeHat(shape = 0, options = {}) {
    options.rotationSpeed ??= 0;
    let spinProperties = ["toTarget"];
    if (!options.rotationSpeed == 0) {
        spinProperties = ["spin", { speed: options.rotationSpeed }];
    }
    return {
        LABEL: "",
        FACING_TYPE: spinProperties,
        SHAPE: shape,
        COLOR: options.color ?? "mirror",
        INDEPENDENT: true,
        MIRROR_MASTER_ANGLE: options.mirror_angle ?? false
    };
}
export function makeTurret(type, options = {}) {

    /*
    - type: what Class to turn into an auto turret

    Available options:
    - canRepel: whether or not the auto turret can fire backwards with secondary fire
    - limitFov: whether or not the auto turret should bother to try to limit its FOV arc
    - hasAI: whether or not the auto turret can think and shoot on its own
    - extraStats: array of stats to append onto the shoot settings of all of the turret's guns
    - label: turret label
    - shape: turret body shape
    - color: turret color
    - fov: turret FOV
    - independent: turret independence
    - referenceKey: REFERENCE_KEY
    */

    type = dereference(type);

    const CONTROLLERS = [];
    if (options.canRepel) { // default false
        CONTROLLERS.push("canRepel", "mapAltToFire");
    }
    if (options.limitFov) { // default false
        CONTROLLERS.push("onlyAcceptInArc");
    }
    if (options.hasAI ?? true) { // default true
        if (options.forceOverride) {
            CONTROLLERS.push("doNothing");
        } else if (options.ignoreFoods) {
            CONTROLLERS.push(["nearestDifferentMaster", { ignoreFood: true }]);
        } else {
            CONTROLLERS.push("nearestDifferentMaster");
        }
    }

    const GUNS = type.GUNS;
    let extraStats = options.extraStats ?? [g.autoTurret];
    if (!Array.isArray(extraStats)) {
        extraStats = [extraStats];
    }
    for (const gun of GUNS) {
        if (!gun.PROPERTIES) {
            continue;
        }
        if (!gun.PROPERTIES.SHOOT_SETTINGS) {
            continue;
        }

        gun.PROPERTIES.SHOOT_SETTINGS = combineStats([gun.PROPERTIES.SHOOT_SETTINGS, ...extraStats]);
    }

    const output = {
        PARENT: "genericTank",
        LABEL: options.label ?? "",
        SHAPE: options.shape ?? 0,
        COLOR: options.color ?? "grey",
        BODY: { FOV: options.fov ?? 2 },
        INDEPENDENT: options.independent ?? false,
        CONTROLLERS,
        GUNS,
        AI: options.aiSettings,
        FACING_TYPE: options.facingType ?? null,
        TURRETS: type.TURRETS
    };

    if (options.referenceKey) {
        output.REFERENCE_KEY = options.referenceKey;
    }

    return output;
}

// Polygon Modifiers
export function makeCrasher(type) {
    return ({
        PARENT: type,
        COLOR: "pink",
        TYPE: "crasher",
        LABEL: `Crasher ${type.LABEL}`,
        CONTROLLERS: ["nearestDifferentMaster", "mapTargetToGoal"],
        MOTION_TYPE: "motor",
        FACING_TYPE: "smoothWithMotion",
        HITS_OWN_TYPE: "hard",
        HAS_NO_MASTER: true,
        BODY: {
            SPEED: 1 + 5 / Math.max(2, (type.PROPS.length ?? 0) + type.SHAPE),
            HEALTH: Math.pow(type.BODY.HEALTH, 2 / 3),
            DAMAGE: Math.pow(type.BODY.HEALTH, 1 / 3) * type.BODY.DAMAGE,
            ACCELERATION: 5,
            PUSHABILITY: 0.5,
            DENSITY: 10
        },
        AI: {
            NO_LEAD: true
        }
    });
}
export function makeLaby(type, tier, rarity, level, baseScale = 1) {
    const usableSHAPE = Math.max(type.SHAPE, 3);
    const downscale = Math.cos(Math.PI / usableSHAPE);
    const healthMultiplier = Math.pow(5, level) - (level > 2 ? Math.pow(5, level) / Math.pow(5, level - 2) : 0);

    let value = type.VALUE;
    if (level > 0) {
        value = type.VALUE * (level > 2 ? 8 : 5);
    };

    const labyTierToHealth = {
        0: 0.25,
        1: 10,
        2: 20,
        3: 150,
        4: 300
    };
    const labyRarityToHealth = {
        1: 2,
        2: 4,
        3: 6,
        4: 8,
        5: 10
    };

    // TODO: simplify jackpot math, but why does it exist in the first place?
    const valueCapped = Math.min(5e6, value);
    const reversedJackpot = valueCapped > 39450 ? Math.pow(valueCapped - 26300, 1.15) + 26300 : valueCapped * 1.5;

    return {
        PARENT: "food",
        LABEL: ["", "Beta ", "Alpha ", "Omega "][level] + type.LABEL,
        VALUE: reversedJackpot,
        SHAPE: type.SHAPE,
        SIZE: (type.SIZE * baseScale) / downscale ** level,
        COLOR: type.COLOR,
        ALPHA: type.ALPHA ?? 1,
        BODY: {
            DAMAGE: type.BODY.DAMAGE,
            DENSITY: type.BODY.DENSITY,
            HEALTH:
                (labyTierToHealth[tier] || 1) *
                healthMultiplier *
                (labyRarityToHealth[rarity] || 1),
            PENETRATION: type.BODY.PENETRATION,
            PUSHABILITY: type.BODY.PUSHABILITY / (level + 1) || 0,
            ACCELERATION: type.BODY.ACCELERATION,
            SHIELD: 0,
            REGEN: 0
        },
        INTANGIBLE: type.INTANGIBLE,
        VARIES_IN_SIZE: false,
        DRAW_HEALTH: type.DRAW_HEALTH && tier != 0,
        GIVE_KILL_MESSAGE: type.GIVE_KILL_MESSAGE || level > 1,
        GUNS: type.GUNS ?? [],
        TURRETS: type.TURRETS ?? [],
        PROPS: Array(level).fill().map((_, i) => ({
            TYPE: [type, { COLOR: "mirror" }],
            POSITION: {
                SIZE: 20 * downscale ** (i + 1),
                ANGLE: !(i & 1) ? 180 / usableSHAPE : 0,
                LAYER: 1
            }
        }))
    };
}
export function makeRare(type, level) {
    return {
        PARENT: "food",
        LABEL: `${["Shiny", "Legendary", "Shadow", "Rainbow", "Trans"][level]} ${type.LABEL}`,
        VALUE: [100, 500, 2000, 4000, 5000][level] * type.VALUE,
        SHAPE: type.SHAPE,
        SIZE: type.SIZE,
        GLOW: {
            RADIUS: 2,
            STRENGTH: 25,
            COLOR: ["lime", "teal", "darkGrey", "rainbow", "trans"][level],
            ALPHA: 0.6
        },
        COLOR: ["lime", "teal", "darkGrey", "rainbow", "trans"][level],
        ALPHA: level == 2 ? 0.25 : 1,
        BODY: {
            DAMAGE: [1, 1, 2, 2.5, 2.5][level] * type.BODY.DAMAGE,
            DENSITY: [1, 1, 2, 2.5, 2.5][level] * type.BODY.DENSITY,
            HEALTH: [2, 4, 4, 6, 8][level] * type.BODY.HEALTH,
            PENETRATION: [1.5, 1.5, 2, 2.5, 2.5][level] * type.BODY.PENETRATION,
            ACCELERATION: type.BODY.ACCELERATION
        },
        DRAW_HEALTH: true,
        INTANGIBLE: type.INTANGIBLE,
        GIVE_KILL_MESSAGE: true
    };
}
export function makeRelic(type, scale = 1, gem, SIZE, yBase = 8.25) {
    // Code by Damocles (albeit heavily modified because the math in the original didn't work LOL)
    const relicCasing = {
        PARENT: "genericEntity",
        LABEL: "Relic Casing",
        LEVEL_CAP: 45,
        COLOR: type.COLOR,
        MIRROR_MASTER_ANGLE: true,
        SHAPE: [[-0.4, -1], [0.4, -0.25], [0.4, 0.25], [-0.4, 1]].map((r) => r.map((s) => s * scale))
    };
    const relicBody = {
        PARENT: "genericEntity",
        LABEL: "Relic Mantle",
        LEVEL_CAP: 45,
        COLOR: type.COLOR,
        MIRROR_MASTER_ANGLE: true,
        SHAPE: type.SHAPE
    };
    const width = 6 * scale;
    const y = yBase + ((scale % 1) * 5);
    const isEgg = type.SHAPE == 0;
    const casings = isEgg ? 8 : type.SHAPE;
    const fraction = 360 / casings;
    const GUNS = [];
    const TURRETS = [
        {
            TYPE: relicBody,
            POSITION: {
                SIZE: 32.5
            }
        }
    ];
    const PARENT = type;
    const additionalAngle = type.SHAPE % 2 === 0 ? 0 : fraction / 2;

    for (let i = 0; i < casings; i++) {
        const angle = i * fraction;
        const gunAngle = angle + additionalAngle;
        if (isEgg) {
            GUNS.push({
                POSITION: {
                    LENGTH: 4,
                    WIDTH: width,
                    ASPECT: 2.5,
                    X: 12,
                    ANGLE: gunAngle
                }
            });
            TURRETS.push({
                TYPE: relicCasing,
                POSITION: {
                    SIZE: 8,
                    X: -15,
                    ANGLE: angle,
                    LAYER: 1
                }
            });
        } else {
            GUNS.push({
                POSITION: {
                    LENGTH: 4,
                    WIDTH: width,
                    ASPECT: 2.5,
                    X: 12,
                    Y: y,
                    ANGLE: gunAngle
                }
            });
            GUNS.push({
                POSITION: {
                    LENGTH: 4,
                    WIDTH: width,
                    ASPECT: 2.5,
                    X: 12,
                    Y: -y,
                    ANGLE: gunAngle
                }
            });
            TURRETS.push({
                TYPE: relicCasing,
                POSITION: {
                    SIZE: 8,
                    X: -15,
                    Y: y,
                    ANGLE: angle,
                    LAYER: 1
                }
            });
            TURRETS.push({
                TYPE: relicCasing,
                POSITION: {
                    SIZE: 8,
                    X: -15,
                    Y: -y,
                    ANGLE: angle,
                    LAYER: 1
                }
            });
        }
    }

    if (gem) {
        TURRETS.push({
            TYPE: [gem, { MIRROR_MASTER_ANGLE: true }],
            POSITION: {
                SIZE: 8,
                LAYER: 1
            }
        });
    }

    const out = {
        PARENT,
        LABEL: `${type.LABEL} Relic`,
        COLOR: "white", // This is the color of the floor, this makes it look hollow.
        BODY: {
            ACCELERATION: 0.001
        },
        CONTROLLERS: [],
        VALUE: type.VALUE * 100_000,
        GUNS,
        TURRETS
    };

    if (SIZE) {
        out.SIZE = SIZE;
    }

    return out;
}

// Polygon Generators
export function makePolygon(options = {}) {
    const svgPoints = [];
    const svgPoints2 = [];
    const svgPoints3 = [];
    options.sides ??= 3;
    options.size ??= 1;
    options.fixSize ??= false;
    options.fixSize = options.fixedSize;
    options.curvy ??= false;
    options.curve ??= 1;
    options.hollow ??= false;
    options.hollowMultiplier ??= 0.5;
    options.rotation ??= 0;
    if (options.fixSize === true) {
        options.size = getRealSizeLazy(options.sides);
    }
    if (options.curvy === true) {
        for (let i = 0; i < options.sides + 1; i++) {
            svgPoints.push(rotatePoint(options.size, 0, 0, 0, options.rotation + (360 / options.sides) * i));
        }
    } else {
        for (let i = 0; i < options.sides; i++) {
            svgPoints.push(rotatePoint(options.size, 0, 0, 0, options.rotation + (360 / options.sides) * i));
        }
    }
    if (options.hollow === true) {
        if (options.curvy === true) {
            for (let i = 0; i < options.sides + 1; i++) {
                svgPoints.push(rotatePoint(options.size * options.hollowMultiplier, 0, 0, 0, options.rotation - (360 / options.sides) * i));
            }
        } else {
            for (let i = 0; i < options.sides; i++) {
                svgPoints.push(rotatePoint(options.size * options.hollowMultiplier, 0, 0, 0, options.rotation - (360 / options.sides) * i));
            }
        }
    }
    if (options.curvy === true) {
        for (let i = 0; i < options.sides + 1; i++) {
            if (i !== 0) {
                svgPoints2.push(`A ${options.curve} ${options.curve} 0 0 0`, svgPoints[i].x);
                svgPoints2.push(svgPoints[i].y);
            } else {
                svgPoints2.push("L", svgPoints[i].x);
                svgPoints2.push(svgPoints[i].y);
            }
        }
    } else {
        for (let i = 0; i < options.sides; i++) {
            svgPoints2.push("L", svgPoints[i].x);
            svgPoints2.push(svgPoints[i].y);
        }
    }
    if (options.hollow === true) {
        if (options.curvy === true) {
            for (let i = 0; i < options.sides + 1; i++) {
                if (i !== 0) {
                    svgPoints3.push(`A ${options.curve} ${options.curve} 0 0 0`, svgPoints[i].x);
                    svgPoints3.push(svgPoints[i + options.sides].y);
                } else {
                    svgPoints3.push("L", svgPoints[i].x);
                    svgPoints3.push(svgPoints[i + options.sides].y);
                }
            }
        } else {
            for (let i = 0; i < options.sides; i++) {
                svgPoints3.push("L", svgPoints[i + options.sides].x);
                svgPoints3.push(svgPoints[i + options.sides].y);
            }
        }
    }
    if (options.hollow === true) {
        return `M ${svgPoints2.toString().replaceAll(",", " ").slice(2)} Z` + ` M ${svgPoints3.toString().replaceAll(",", " ").slice(2)} Z`;
    } else {
        return `M ${svgPoints2.toString().replaceAll(",", " ").slice(2)} Z`;
    }
}
/**
 * @param {{
 *   VERTEXES?: [number, number, number][],
 *   FACES: number[] | [number, number, number][][],
 *   SCALE?: number,
 *   VERTEXES_SCALE?: number
 * }} info
 * @returns {`3d=${string}`}
 */
export function makePolyhedron(info) {
    let vertexes;
    let faces;

    if (info.VERTEXES) {
        vertexes = info.VERTEXES;
    }

    if (!info.FACES) {
        throw new Error("FACES are not set");
    } else if (!vertexes) {
        vertexes = [];
        faces = [];
        for (const face of info.FACES) {
            const current = [];
            for (const vertex of face) {
                let index = vertexes.findIndex(
                    (x) => x[0] == vertex[0] && x[1] == vertex[1] && x[2] == vertex[2]
                );
                if (index == -1) {
                    index = vertexes.push(vertex) - 1;
                }
                current.push(index);
            }
            faces.push(current);
        }
    } else {
        faces = info.FACES;
    }

    const vertScale = info.VERTEXES_SCALE || 1;

    if (vertScale != 1) {
        vertexes = vertexes.map((x) => [
            x[0] * vertScale,
            x[1] * vertScale,
            x[2] * vertScale
        ]);
    }

    return (
        `3d=${vertexes.flat().join(",")
        }/${faces.map((i) => i.join(",")).join(";")
        }/${info.SCALE || 1}`
    );
}
/**
 * @param {{
 *   VERTEXES?: [number, number, number, number][],
 *   FACES: number[] | [number, number, number, number][][],
 *   SCALE?: number,
 *   VERTEXES_SCALE?: number
 * }} info
 * @returns {`4d=${string}`}
 */
export function makePolychoron(info) {
    let vertexes;
    let faces;

    if (info.VERTEXES) {
        vertexes = info.VERTEXES;
    }

    if (!info.FACES) {
        throw new Error("FACES are not set");
    } else if (!vertexes) {
        vertexes = [];
        faces = [];
        for (const face of info.FACES) {
            const current = [];
            for (const vertex of face) {
                let index = vertexes.findIndex(
                    (x) => x[0] == vertex[0] && x[1] == vertex[1] && x[2] == vertex[2] && x[3] == vertex[3]
                );
                if (index == -1) {
                    index = vertexes.push(vertex) - 1;
                }
                current.push(index);
            }
            faces.push(current);
        }
    } else {
        faces = info.FACES;
    }

    const vertScale = info.VERTEXES_SCALE || 1;

    if (vertScale != 1) {
        vertexes = vertexes.map((x) => [
            x[0] * vertScale,
            x[1] * vertScale,
            x[2] * vertScale,
            x[3] * vertScale
        ]);
    }

    return (
        `4d=${vertexes.flat().join(",")
        }/${faces.map((i) => i.join(",")).join(";")
        }/${info.SCALE || 1}`
    );
}

// Boss Generators
export class LayeredBoss {
    constructor(NAME, PARENT = "celestial", SHAPE = 9, COLOR = "teal", trapTurretType = "baseTrapTurret", trapTurretSize = 6.5, layerScale = 5, noSizeAn = false, BODY, SIZE, VALUE) {
        const PascalCase = NAME.replaceAll(/[- ]/, "");
        this.identifier = PascalCase.charAt(0).toLowerCase() + PascalCase.slice(1);
        this.layerID = 0;
        this.definitions = {
            output: {
                PARENT,
                SHAPE,
                NAME,
                COLOR,
                BODY,
                SIZE,
                VALUE,
                UPGRADE_LABEL: NAME,
                UPGRADE_COLOR: COLOR,
                NO_SIZE_ANIMATION: noSizeAn,
                TURRETS: Array(SHAPE).fill().map((_, i) => ({
                    TYPE: trapTurretType,
                    POSITION: {
                        SIZE: trapTurretSize,
                        X: 9,
                        ANGLE: 360 / SHAPE * (i + 0.5),
                        ARC: 180
                    }
                }))
            }
        };
        this.layerScale = layerScale;
        this.shape = SHAPE;
        this.layerSize = 20;
    }
    addLayer({ gun, turret }, decreaseSides = true, layerScale, MAX_CHILDREN) {
        this.layerID++;
        this.shape -= decreaseSides ? 2 : 0;
        this.layerSize -= layerScale ?? this.layerScale;
        const layerKey = `${this.identifier}Layer${this.layerID}`;
        const layer = {
            PARENT: "genericTank",
            LABEL: "",
            REFERENCE_KEY: layerKey,
            SHAPE: this.shape,
            COLOR: "mirror",
            INDEPENDENT: true,
            FACING_TYPE: ["spin", { speed: 0.1 / 1.5 * (this.layerID % 2 ? -1 : 1) }],
            MAX_CHILDREN,
            GUNS: [],
            TURRETS: []
        };
        if (gun) {
            for (let i = 0; i < this.shape; i++) {
                layer.GUNS.push({
                    POSITION: gun.POSITION.map((n) => n ?? 360 / this.shape * (i + 0.5)),
                    PROPERTIES: gun.PROPERTIES
                });
            }
        }
        if (turret) {
            for (let i = 0; i < this.shape; i++) {
                layer.TURRETS.push({
                    POSITION: turret.POSITION.map((n) => n ?? 360 / this.shape * (i + 0.5)),
                    TYPE: turret.TYPE
                });
            }
        }

        this.definitions[layerKey] = layer;
        this.definitions.output.TURRETS.push({
            TYPE: layerKey,
            POSITION: {
                SIZE: this.layerSize,
                ARC: 360,
                LAYER: 1
            }
        });
    }
    finish() {
        return this.definitions;
    }
}

export function makeDope(type, name = -1, options = {}) {
    const output = dereference(type);

    // const widthOffset = options.widthOffset ?? 0;
    const angle = 180 - (options.angle ?? 125);

    const count = options.count ?? 2;
    const independent = options.independent ?? false;
    // const cycle = options.cycle ?? true;
    const maxChildren = options.maxDrones ?? 3;
    // const stats = options.extraStats ?? [];

    options.renderBehind ??= false;

    const spawners = [];
    const spawnerProperties = {
        SHOOT_SETTINGS: combineStats([g.drone, g.doper]),
        TYPE: ["drone", { INDEPENDENT: independent }],
        STAT_CALCULATOR: "drone",
        AUTOFIRE: true,
        SYNCS_SKILLS: true,
        MAX_CHILDREN: maxChildren,
        WAIT_TO_CYCLE: true
    };

    if (count % 2 == 1) {
        spawners.push(
            {
                POSITION: {
                    LENGTH: 5,
                    WIDTH: 11,
                    ASPECT: 1.3,
                    X: 8,
                    ANGLE: 180
                },
                PROPERTIES: spawnerProperties
            },
            {
                POSITION: {
                    LENGTH: 6,
                    WIDTH: 1,
                    ASPECT: -5,
                    X: 8,
                    ANGLE: 180
                }
            }
        );
    }

    for (let i = 2; i <= (count - count % 2); i += 2) {
        spawners.push(...weaponMirror([
            {
                POSITION: {
                    LENGTH: 5,
                    WIDTH: 11,
                    ASPECT: 1.3,
                    X: 8,
                    ANGLE: 180 - angle * i / 2
                },
                PROPERTIES: spawnerProperties
            },
            {
                POSITION: {
                    LENGTH: 6,
                    WIDTH: 1,
                    ASPECT: -5,
                    X: 8,
                    ANGLE: 180 - angle * i / 2
                }
            }
        ]));
    }

    if (options.renderBehind) {
        output.GUNS = type.GUNS == null
            ? spawners
            : spawners.concat(type.GUNS);
    } else {
        output.GUNS = type.GUNS == null
            ? spawners
            : type.GUNS.concat(spawners);
    }

    output.LABEL = name == -1
        ? `Dope${type.LABEL.toLowerCase()}`
        : name;

    if (type.UPGRADE_LABEL !== undefined) {
        output.UPGRADE_LABEL = output.LABEL;
    }

    return output;
};

export function makeBomber(baseTank, newName, options = {}) {
    const output = dereference(baseTank);

    const bomberGuns = [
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
        })
    ];

    if (options.addFront) {
        bomberGuns.push({
            POSITION: {
                LENGTH: 20,
                WIDTH: 8
            },
            PROPERTIES: {
                SHOOT_SETTINGS: combineStats([g.basic, g.flankGuard, g.triAngle, g.triAngleFront]),
                TYPE: "bullet",
                LABEL: "Front"
            }
        });
    }

    const baseGuns = options.reverse
        ? output.GUNS.map((gun) => ({
            ...gun,
            POSITION: {
                ...gun.POSITION,
                ANGLE: ((gun.POSITION.ANGLE || 0) + 180) % 360
            }
        }))
        : output.GUNS;

    output.GUNS = options.renderBehind
        ? [...bomberGuns, ...baseGuns]
        : [...baseGuns, ...bomberGuns];

    output.LABEL = newName;

    return output;
};
export function makeRogueEgg(sides = 6) {
    return {
        PARENT: "miniboss",
        LABEL: "Rogue Egg",
        DISPLAY_NAME: false,
        COLOR: "darkGrey",
        UPGRADE_COLOR: "darkGrey",
        SHAPE: sides,
        SIZE: 28,
        VALUE: 5e5,
        SKILL: [2, 6, 6, 6, 2, 0, 0, 9, 0, 0],
        BODY: {
            FOV: 1.3,
            SPEED: 5.5 * 0.1,
            HEALTH: 20 * 16,
            SHIELD: 5.75 * 3,
            REGEN: 0.01,
            DAMAGE: 3 * 3
        }
    };
};
