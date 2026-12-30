import { gameManager } from "#server/game.js";
import { nearest, timeOfImpact, Vector } from "#entities/vector.js";
import { chance, choose, gauss, irandom, random, randomRange } from "#lib/random.js";
import { angleDifference, clamp, getDirection, getDistance, getDistanceSquared, lerp } from "#utils";
import { entityMap, targetableEntities, TEAM_ROOM, walls } from "#globals";
import { Config } from "#config";

const compressMovementOffsets = [
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
    { x: -1, y: 1 },
    { x: -1, y: 0 },
    { x: -1, y: -1 },
    { x: 0, y: -1 },
    { x: 1, y: -1 }
];

function compressMovement(current, goal) {
    const offset = compressMovementOffsets[Math.round((Math.atan2(current.y - goal.y, current.x - goal.x) / (Math.PI * 2)) * 8 + 4) % 8];
    return {
        x: current.x + offset.x,
        y: current.y + offset.y
    };
};

function CLLonSegment(p0, p1, q0, q1, r0, r1) {
    return q0 <= Math.max(p0, r0) && q0 >= Math.min(p0, r0) && q1 <= Math.max(p1, r1) && q1 >= Math.min(p1, r1);
};

function CLLorientation(p0, p1, q0, q1, r0, r1) {
    const v = (q1 - p1) * (r0 - q0) - (q0 - p0) * (r1 - q1);
    return !v ? 0 : v > 0 ? 1 : 2; // clock or counterclock wise
};

function collisionLineLine(p10, p11, q10, q11, p20, p21, q20, q21) {
    // Find the four orientations needed for general and special cases
    const o1 = CLLorientation(p10, p11, q10, q11, p20, p21);
    const o2 = CLLorientation(p10, p11, q10, q11, q20, q21);
    const o3 = CLLorientation(p20, p21, q20, q21, p10, p11);
    const o4 = CLLorientation(p20, p21, q20, q21, q10, q11);

    return (
        (o1 == 0 && CLLonSegment(p10, p11, p20, p21, q10, q11)) ||
        (o2 == 0 && CLLonSegment(p10, p11, q20, q21, q10, q11)) ||
        (o3 == 0 && CLLonSegment(p20, p21, p10, p11, q20, q21)) ||
        (o4 == 0 && CLLonSegment(p20, p21, q10, q11, q20, q21)) ||
        (o1 != o2 && o3 != o4)
    );
};

// me: { ...Vector }
// enemy: data to calculte where it is gonna be soon
// walls: Array<{ ...Vector, hitboxRadius, hitbox: Array<[Vector, Vector]> }>
function wouldHitWall(me, enemy, directWallCheck = false) {
    if (directWallCheck) {
        if (!me.justHittedAWallTimeout) {
            me.justHittedAWallTimeout = "ready";
        }
        if (me.justHittedAWall && me.justHittedAWallTimeout === "ready") {
            me.justHittedAWall = false;
            me.justHittedAWallTimeout = "null";
            setTimeout(() => {
                me.justHittedAWallTimeout = "ready";
                me.justHittedAWall = false;
            }, 300);
            return true;
        }
        return false;
    }
    // thing for culling off walls where theres no point of checking
    const inclusionCircle = {
        x: (me.x + enemy.x) / 2,
        y: (me.y + enemy.y) / 2,
        radius: getDistance(me, enemy) / 2
    };

    for (let i = 0; i < walls.length; i++) {
        const crate = walls[i];

        //avoid calculating collisions if it would just be a waste
        if (getDistanceSquared(inclusionCircle, crate) > (inclusionCircle.radius + crate.hitboxRadius) ** 2) {
            continue;
        }

        //if the crate intersects with the line, add them to the list of walls that have been hit
        //works by checking if the line from the gun end to the enemy position collides with any line from the crate hitbox
        for (let j = 0; j < crate.hitbox.length; j++) {
            const hitboxLine = crate.hitbox[j];
            if (collisionLineLine(
                me.x, me.y,
                enemy.x, enemy.y,
                crate.x + hitboxLine[0].x, crate.y + hitboxLine[0].y,
                crate.x + hitboxLine[1].x, crate.y + hitboxLine[1].y
            )) {
                return true;
            }
        }
    }
    return false;
};

export class IO {
    constructor(body) {
        this.body = body;
        this.acceptsFromTop = true;
    }

    think() {
        return {
            target: null,
            goal: null,
            fire: null,
            main: null,
            alt: null,
            power: null
        };
    }
}
class io_siegeAI extends IO {
    constructor(body, _) {
        super(body);
        this.enabled = true;
        this.goalDefault = gameManager.room.center;
    }

    think(_) {
        const tile = gameManager.room.getAt(this.body);
        if (tile && tile.name == "stopAI") {
            this.enabled = false;
        }
        if (this.enabled) {
            return {
                goal: this.goalDefault
            };
        }

        return null;
    }
}
class io_doNothing extends IO {
    constructor(body) {
        super(body);
        this.acceptsFromTop = false;
    }

    think() {
        return {
            goal: {
                x: this.body.x,
                y: this.body.y
            },
            main: false,
            alt: false,
            fire: false
        };
    }
}
class io_moveInCircles extends IO {
    constructor(body, _) {
        super(body);
        this.acceptsFromTop = false;
        this.timer = irandom(5) + 3;
        this.pathAngle = random(2 * Math.PI);
        this.goal = {
            x: this.body.x + 10 * Math.cos(this.pathAngle),
            y: this.body.y + 10 * Math.sin(this.pathAngle)
        };
    }

    think() {
        if (!this.timer--) {
            this.timer = 5;
            this.goal = {
                x: this.body.x + 10 * Math.cos(this.pathAngle),
                y: this.body.y + 10 * Math.sin(this.pathAngle)
            };
            // turnWithSpeed turn speed (but condensed over 5 ticks)
            this.pathAngle -= ((this.body.velocity.length / 90) * Math.PI) / gameManager.runSpeed * 5;
        }
        return {
            goal: this.goal,
            power: this.body.ACCELERATION > 0.1 ? 0.2 : 1
        };
    }
}
class io_listenToPlayer extends IO {
    constructor(b, opts = { static: false }) {
        super(b);
        if ("object" != typeof opts.player) {
            throw new Error("Required IO Option 'player' is not an object");
        }
        this.player = opts.player;
        this.static = opts.static;
        this.acceptsFromTop = false;
    }

    // THE PLAYER MUST HAVE A VALID COMMAND AND TARGET OBJECT
    think() {
        const fire = this.player.command.autofire || this.player.command.lmb || (this.body.settings.middleFire && this.player.command.mmb);
        const alt = this.player.command.autoalt || this.player.command.rmb;
        let target = {
            x: this.player.target.x,
            y: this.player.target.y
        };
        if (this.body.reverseTargetWithTank) {
            target.x *= this.body.reverseTank;
            target.y *= this.body.reverseTank;
        }
        this.body.facingLocked = this.player.command.spinlock;
        if (this.player.command.autospin && !this.player.body.settings.braindamagemode) {
            let kk = Math.atan2(this.body.control.target.y, this.body.control.target.x) + 0.04;
            if (this.body.autospinBoost) {
                let thing = 0.05 * this.body.autospinBoost;
                if (this.player.command.lmb) {
                    thing = thing * 1.5;
                }
                if (this.player.command.rmb) {
                    thing = thing * -1;
                }
                kk += thing;
            }
            target = {
                x: 100 * Math.cos(kk),
                y: 100 * Math.sin(kk)
            };
        }
        if (this.body.invuln) {
            if (this.player.command.right || this.player.command.left || this.player.command.up || this.player.command.down || this.player.command.lmb) {
                this.body.invuln = false;
            }
        }
        this.body.autoOverride = this.player.command.override;
        return {
            target,
            fire,
            alt,
            goal: this.static ? null : {
                x: this.body.x + this.player.command.right - this.player.command.left,
                y: this.body.y + this.player.command.down - this.player.command.up
            },
            main: fire || this.player.command.autospin
        };
    }
}
class io_mapTargetToGoal extends IO {
    constructor(b) {
        super(b);
    }

    think(input) {
        if (input.main || input.alt) {
            return {
                goal: {
                    x: input.target.x + this.body.x,
                    y: input.target.y + this.body.y
                },
                power: 1
            };
        }

        return null;
    }
}
class io_boomerang extends IO {
    constructor(b) {
        super(b);
        this.r = 0;
        this.b = b;
        this.m = b.master;
        this.turnover = false;
        this.myGoal = {
            x: 3 * b.master.control.target.x + b.master.x,
            y: 3 * b.master.control.target.y + b.master.y
        };
    }

    think(_) {
        if (this.b.range > this.r) {
            this.r = this.b.range;
        }
        const t = 1; //1 - Math.sin(2 * Math.PI * this.b.range / this.r) || 1
        if (!this.turnover) {
            if (this.r && this.b.range < this.r * 0.5) {
                this.turnover = true;
            }
            return {
                goal: this.myGoal,
                power: t
            };
        } else {
            return {
                goal: {
                    x: this.m.x,
                    y: this.m.y
                },
                power: t
            };
        }
    }
}
class io_goToMasterTarget extends IO {
    constructor(body) {
        super(body);

        const master = body.master;

        // Start with the raw mouse/input offset
        let offsetX = master.control.target.x;
        let offsetY = master.control.target.y;

        // Match how facing/turrets handle reverse:
        // reverse = 1 if reverseTargetWithTank is true,
        // otherwise use reverseTank (usually 1 or -1)
        const reverseTank = master.reverseTank != null ? master.reverseTank : 1;
        const reverseTargetWithTank = Boolean(master.reverseTargetWithTank);
        const reverse = reverseTargetWithTank ? 1 : reverseTank;

        // If reverseTank is -1 (and reverseTargetWithTank is false),
        // this flips the offset across the tank
        offsetX *= reverse;
        offsetY *= reverse;

        this.myGoal = {
            x: master.x + offsetX,
            y: master.y + offsetY
        };
        this.countdown = 5;
    }

    think() {
        if (this.countdown) {
            if (getDistance(this.body, this.myGoal) < 5) {
                this.countdown--;
            }
            return {
                goal: {
                    x: this.myGoal.x,
                    y: this.myGoal.y
                }
            };
        }

        return null;
    }
}
class io_canRepel extends IO {
    constructor(b) {
        super(b);
    }

    think(input) {
        if (input.alt && input.target) {
            // const x = this.body.master.master.x - this.body.x;
            // const y = this.body.master.master.y - this.body.y;
            // if (x * x + y * y < 2250000) // (50 * 30) ^ 2
            return {
                target: {
                    x: -input.target.x,
                    y: -input.target.y
                },
                main: true
            };
        }

        return null;
    }
}
class io_alwaysFire extends IO {
    constructor(body) {
        super(body);
    }

    think() {
        return {
            fire: true
        };
    }
}
class io_targetSelf extends IO {
    constructor(body) {
        super(body);
    }

    think() {
        return {
            main: true,
            target: {
                x: 0,
                y: 0
            }
        };
    }
}
class io_mapAltToFire extends IO {
    constructor(body) {
        super(body);
    }

    think(input) {
        if (input.alt) {
            return {
                fire: true
            };
        }

        return null;
    }
}
class io_mapFireToAlt extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.onlyIfHasAltFireGun = opts.onlyIfHasAltFireGun;
    }

    think(input) {
        if (!input.fire || !this.body.gunsArrayed) {
            return null;
        }

        for (let i = 0; i < this.body.gunsArrayed.length; i++) {
            if (!this.onlyIfHasAltFireGun || this.body.gunsArrayed[i].altFire) {
                return { alt: true };
            }
        }

        return null;
    }
}
class io_onlyAcceptInArc extends IO {
    constructor(body) {
        super(body);
    }

    think(input) {
        if (input.target && this.body.firingArc != null
            && Math.abs(angleDifference(Math.atan2(input.target.y, input.target.x), this.body.firingArc[0])) >= this.body.firingArc[1]
        ) {
            return {
                fire: false,
                alt: false,
                main: false
            };
        }

        return null;
    }
}
class io_stackGuns extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.timeUntilFire = opts.timeUntilFire || 0;
    }

    think({ target }) {

        //why even bother?
        if (!target) {
            return null;
        }

        //find gun that is about to shoot
        let lowestReadiness = Infinity;
        let readiestGun;
        for (let i = 0; i < this.body.guns.length; i++) {
            const gun = this.body.guns[i];
            if (!gun.canShoot || !gun.stack) {
                continue;
            }
            const reloadStat = (gun.calculator == "necro" || gun.calculator == "fixed reload") ? 1 : (gun.bulletStats === "master" ? this.body.skill : gun.bulletStats).rld;
            const readiness = (1 - gun.cycle) / (gun.settings.reload * reloadStat);
            if (lowestReadiness > readiness) {
                lowestReadiness = readiness;
                readiestGun = gun;
            }
        }

        //if we aren't ready, don't spin yet
        if (!readiestGun || (this.timeUntilFire && this.timeUntilFire > lowestReadiness)) {
            return null;
        }

        //rotate the target vector based on the gun
        const targetAngle = Math.atan2(target.y, target.x) - readiestGun.angle;
        const targetLength = Math.sqrt(target.x ** 2 + target.y ** 2);
        return {
            target: {
                x: targetLength * Math.cos(targetAngle),
                y: targetLength * Math.sin(targetAngle)
            }
        };
    }
}
class io_nearestDifferentMaster extends IO {
    static validEntityTypes = new Set(["tank", "miniboss", "crasher"]);
    constructor(body, opts = {}) {
        super(body);
        this.targetLock = undefined;
        this.tick = irandom(30);
        this.lead = 0;
        this.timeout = opts.timeout || 90;
        this.lockThroughWalls = opts.lockThroughWalls;
        this.mapGoal = opts.mapGoal;
        this.validTargets = [];
    }

    validate(e, m, mm, sqrRange, sqrRangeMaster) {
        const myMaster = this.body.master.master;
        const aiSettings = this.body.aiSettings;
        const theirMaster = e.master.master;
        if (e.health.amount <= 0) {
            return false;
        }
        if (theirMaster.team === myMaster.team || theirMaster.team === TEAM_ROOM) {
            return false;
        }
        if (theirMaster.ignoredByAi) {
            return false;
        }
        if (e.bond) {
            return false;
        }
        if (e.invuln || e.godmode || theirMaster.godmode || theirMaster.passive || myMaster.passive) {
            return false;
        }
        if (isNaN(e.dangerValue)) {
            return false;
        }
        if (!(aiSettings.seeInvisible || this.body.isArenaCloser || e.alpha > 0.5)) {
            return false;
        }
        if (!io_nearestDifferentMaster.validEntityTypes.has(e.type)) {
            if ((aiSettings.IGNORE_SHAPES || myMaster.aiSettings.IGNORE_SHAPES) && e.type === "food") {
                return false;
            }
        }
        if (!aiSettings.BLIND) {
            if ((e.x - m.x) * (e.x - m.x) >= sqrRange) {
                return false;
            }
            if ((e.y - m.y) * (e.y - m.y) >= sqrRange) {
                return false;
            }
        }
        if (!aiSettings.SKYNET) {
            if ((e.x - mm.x) * (e.x - mm.x) >= sqrRangeMaster) {
                return false;
            }
            if ((e.y - mm.y) * (e.y - mm.y) >= sqrRangeMaster) {
                return false;
            }
        }
        return true;
    }

    wouldHitWall(entity) {
        if (!this.lockThroughWalls) {
            return wouldHitWall(this.body, entity);
        } else {
            return false;
        }
    }

    buildList(range) {
        const sqrRange = range * range;
        const sqrRangeMaster = sqrRange * 4 / 3;
        const validCandidates = [];
        for (const e of targetableEntities.values()) {
            if (this.validate(e, this.body, this.body.master.master, sqrRange, sqrRangeMaster) && !this.wouldHitWall(e)) {
                if (this.body.aiSettings.view360 || Math.abs(angleDifference(getDirection(this.body, e), this.body.firingArc[0])) < this.body.firingArc[1]) {
                    validCandidates.push(e);
                }
            }
        }
        if (!validCandidates.length) {
            this.targetLock = undefined;
            return [];
        }
        let mostDangerous = 0;
        for (const e of validCandidates) {
            mostDangerous = Math.max(e.dangerValue, mostDangerous);
        }
        let keepTarget = false;
        const finalTargets = validCandidates.filter((e) => {
            // Even more expensive
            return !this.wouldHitWall(e);
        }).filter((e) => {
            if (this.body.aiSettings.farm || e.dangerValue === mostDangerous) {
                if (this.targetLock && e.id === this.targetLock.id) {
                    keepTarget = true;
                }
                return true;
            }
            return false;
        });
        // Reset target if it's not in there
        if (!keepTarget) {
            this.targetLock = undefined;
        }
        return finalTargets;
    }

    think(input) {
        if (input.main || input.alt || this.body.master.autoOverride) {
            this.targetLock = undefined;
            return null;
        }

        let tracking = this.body.topSpeed;
        let range = this.body.fov;
        // Use whether we have functional guns to decide
        for (let i = 0; i < this.body.guns.length; i++) {
            if (this.body.guns[i].canShoot && !this.body.aiSettings.SKYNET) {
                const v = this.body.guns[i].getTracking();
                if (v.speed == 0 || v.range == 0) {
                    continue;
                }
                tracking = v.speed;
                range = Math.min(range, (v.speed || 1.5) * (v.range < (this.body.size * 2) ? this.body.fov : v.range));
                break;
            }
        }
        if (!Number.isFinite(tracking)) {
            tracking = this.body.topSpeed + .01;
        }
        if (!Number.isFinite(range)) {
            range = 640 * this.body.FOV;
        }
        // Lets see if the entity still lives
        if (this.targetLock && (
            !this.validate(this.targetLock, this.body, this.body.master.master, range * range, range * range * 4 / 3) ||
            this.wouldHitWall(this.body, this.targetLock) // Very expensive
        )) {
            this.targetLock = undefined;
            this.tick = 100;
        }
        // OK, now let's try reprocessing the targets!
        this.tick++;
        if (this.tick > 2) {
            this.tick = 0;
            this.validTargets = this.buildList(range);
            if (this.targetLock && this.validTargets.indexOf(this.targetLock) === -1) {
                this.targetLock = undefined;
            }
            if (this.targetLock == null && this.validTargets.length) {
                this.targetLock = (this.validTargets.length === 1) ? this.validTargets[0] : nearest(this.validTargets, {
                    x: this.body.x,
                    y: this.body.y
                });
                this.tick = -5;
            }
        }
        if (this.targetLock != null) {
            const radial = this.targetLock.velocity;
            const diff = {
                x: this.targetLock.x - this.body.x,
                y: this.targetLock.y - this.body.y
            };
            if (this.tick % 2 === 0) {
                this.lead = 0;
                if (!this.body.aiSettings.CHASE) {
                    const toi = timeOfImpact(diff, radial, tracking);
                    this.lead = toi;
                }
            }
            if (!Number.isFinite(this.lead)) {
                this.lead = 0;
            }
            return {
                target: {
                    x: diff.x + this.lead * radial.x,
                    y: diff.y + this.lead * radial.y
                },
                goal: this.mapGoal ? {
                    x: this.targetLock.x,
                    y: this.targetLock.y
                } : undefined,
                fire: true,
                main: true
            };
        }

        return null;
    }
}
class io_healTeamMasters extends IO {
    constructor(body) {
        super(body);
        this.targetLock = undefined;
        this.tick = irandom(30);
        this.lead = 0;
        this.validTargets = [];
    }

    validate(e) {
        const myMaster = this.body.master.master;
        const theirMaster = e.master.master;
        const fear = e.fear ?? 0.7;
        if (e.health.amount <= 0) {
            return false;
        }
        if (theirMaster.team !== myMaster.team) {
            return false;
        }
        if (theirMaster.ignoredByAi) {
            return false;
        }
        if (e.bond) {
            return false;
        }
        if (e.type !== "tank") {
            return false;
        }
        if (e.isDominator) {
            return false;
        }
        if (e.health.amount > e.health.max * fear) {
            return false;
        }
        if (e.invuln || e.godmode || theirMaster.godmode || theirMaster.passive || myMaster.passive) {
            return false;
        }
        if (isNaN(e.dangerValue)) {
            return false;
        }
        return true;
    }

    wouldHitWall(entity) {
        if (!this.lockThroughWalls) {
            return wouldHitWall(this.body, entity);
        } else {
            return false;
        }
    }

    buildList(range) {
        const sqrRange = range * range;
        const sqrRangeMaster = sqrRange * 4 / 3;
        const validCandidates = [];
        for (const e of targetableEntities.values()) {
            if (this.validate(e, this.body, this.body.master.master, sqrRange, sqrRangeMaster) && !this.wouldHitWall(e)) {
                if (this.body.aiSettings.view360 || Math.abs(angleDifference(getDirection(this.body, e), this.body.firingArc[0])) < this.body.firingArc[1]) {
                    validCandidates.push(e);
                }
            }
        }
        if (!validCandidates.length) {
            this.targetLock = undefined;
            return [];
        }
        let mostDangerous = 0;
        for (const e of validCandidates) {
            mostDangerous = Math.max(e.dangerValue, mostDangerous);
        }
        let keepTarget = false;
        const finalTargets = validCandidates.filter((e) => {
            // Even more expensive
            return !this.wouldHitWall(e);
        }).filter((e) => {
            if (this.body.aiSettings.farm || e.dangerValue === mostDangerous) {
                if (this.targetLock && e.id === this.targetLock.id) {
                    keepTarget = true;
                }
                return true;
            }
            return false;
        });
        // Reset target if it's not in there
        if (!keepTarget) {
            this.targetLock = undefined;
        }
        return finalTargets;
    }

    think(input) {
        if (input.main || input.alt || this.body.master.autoOverride) {
            this.targetLock = undefined;
            return null;
        }

        // let tracking = this.body.topSpeed;
        let range = this.body.fov;
        // Use whether we have functional guns to decide
        for (let i = 0; i < this.body.guns.length; i++) {
            if (this.body.guns[i].canShoot && !this.body.aiSettings.SKYNET) {
                const v = this.body.guns[i].getTracking();
                if (v.speed == 0 || v.range == 0) {
                    continue;
                }
                // tracking = v.speed;
                range = Math.min(range, (v.speed || 1.5) * (v.range < (this.body.size * 2) ? this.body.fov : v.range));
                break;
            }
        }
        // if (!Number.isFinite(tracking)) {
        //     tracking = this.body.topSpeed + .01;
        // }
        if (!Number.isFinite(range)) {
            range = 340 * this.body.FOV;
        }
        // Lets see if the entity still lives
        if (this.targetLock && (
            !this.validate(this.targetLock, this.body, this.body.master.master, range * range, range * range * 4 / 3) ||
            this.wouldHitWall(this.body, this.targetLock) // Very expensive
        )) {
            this.targetLock = undefined;
            this.tick = 100;
        }
        // OK, now let's try reprocessing the targets!
        this.tick++;
        if (this.tick > 2) {
            this.tick = 0;
            this.validTargets = this.buildList(range);
            if (this.targetLock && this.validTargets.indexOf(this.targetLock) === -1) {
                this.targetLock = undefined;
            }
            if (this.targetLock == null && this.validTargets.length) {
                this.targetLock = (this.validTargets.length === 1) ? this.validTargets[0] : nearest(this.validTargets, {
                    x: this.body.x,
                    y: this.body.y
                });
                this.tick = -5;
            }
        }
        if (this.targetLock != null) {
            const radial = this.targetLock.velocity;
            const diff = {
                x: this.targetLock.x - this.body.x,
                y: this.targetLock.y - this.body.y
            };
            if (this.tick % 2 === 0) {
                this.lead = 0;
            }
            if (!Number.isFinite(this.lead)) {
                this.lead = 0;
            }
            return {
                target: {
                    x: diff.x + this.lead * radial.x,
                    y: diff.y + this.lead * radial.y
                },
                goal: undefined,
                fire: true,
                main: true
            };
        }

        return null;
    }
}
class io_avoid extends IO {
    constructor(body) {
        super(body);
    }

    think(input) {
        const masterId = this.body.master.id;
        const range = this.body.size * this.body.size * 100;
        this.avoid = nearest(entityMap, {
            x: this.body.x,
            y: this.body.y
        }, (test, sqrdst) => {
            return (test.master.id !== masterId && (test.type === "bullet" || test.type === "drone" || test.type === "swarm" || test.type === "trap" || test.type === "block") && sqrdst < range);
        });
        if (this.avoid != null) {
            const delt = new Vector(this.body.velocity.x - this.avoid.velocity.x, this.body.velocity.y - this.avoid.velocity.y);
            const diff = new Vector(this.avoid.x - this.body.x, this.avoid.y - this.body.y);
            const comp = (delt.x * diff.x + delt.y * diff.y) / delt.length / diff.length;
            if (comp > 0) {
                let goal = {
                    x: -diff.x * comp,
                    y: -diff.y * comp
                };
                if (input.goal) {
                    const goalDist = Math.sqrt(range / (input.goal.x * input.goal.x + input.goal.y * input.goal.y));
                    goal = {
                        x: input.goal.x * goalDist - diff.x * comp,
                        y: input.goal.y * goalDist - diff.y * comp
                    };
                }
                return goal;
            }
        }

        return null;
    }
}
class io_minion extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.turnwise = 1;
        this.opts = opts;
    }

    think(input) {
        if (this.body.aiSettings.reverseDirection) {
            this.turnwise = -1 * this.turnwise;
        }

        if (input.target != null && (input.alt || input.main)) {
            const sizeFactor = Math.sqrt(this.body.master.size / this.body.master.SIZE);
            const leash = 82 * sizeFactor;
            const orbit = this.opts.turnwiserange ?? 140 * sizeFactor;
            const repel = 142 * sizeFactor;
            let goal;
            let power = 1;
            const target = new Vector(input.target.x, input.target.y);
            if (input.alt) {
                // Leash
                if (target.length < leash) {
                    goal = {
                        x: this.body.x + target.x,
                        y: this.body.y + target.y
                    };
                    // Spiral repel
                } else if (target.length < repel) {
                    const dir = -this.turnwise * target.direction + Math.PI / 5;
                    goal = {
                        x: this.body.x + Math.cos(dir),
                        y: this.body.y + Math.sin(dir)
                    };
                    // Free repel
                } else {
                    goal = {
                        x: this.body.x - target.x,
                        y: this.body.y - target.y
                    };
                }
            } else if (input.main) {
                // Orbit point
                const dir = this.turnwise * target.direction + 0.01;
                goal = {
                    x: this.body.x + target.x - orbit * Math.cos(dir),
                    y: this.body.y + target.y - orbit * Math.sin(dir)
                };
                if (Math.abs(target.length - orbit) < this.body.size * 2) {
                    power = 0.7;
                }
            }
            return {
                goal: goal,
                power: power
            };
        }

        return null;
    }
}
class io_hangOutNearMaster extends IO {
    constructor(body) {
        super(body);
        this.acceptsFromTop = false;
        this.orbit = 30;
        this.currentGoal = {
            x: this.body.source.x,
            y: this.body.source.y
        };
        this.timer = 0;
    }

    think(_) {
        if (this.body.invisible[1]) {
            return null;
        }

        if (this.body.source !== this.body) {
            const bound1 = this.orbit * 0.8 + this.body.source.size + this.body.size;
            const bound2 = this.orbit * 1.5 + this.body.source.size + this.body.size;
            const dist = getDistance(this.body, this.body.source) + Math.PI / 8;
            const output = {
                target: {
                    x: this.body.velocity.x,
                    y: this.body.velocity.y
                },
                goal: this.currentGoal,
                power: undefined
            };
            // Set a goal
            if (dist > bound2 || this.timer > 30) {
                this.timer = 0;
                const dir = getDirection(this.body, this.body.source) + Math.PI * random(0.5);
                const len = randomRange(bound1, bound2);
                const x = this.body.source.x - len * Math.cos(dir);
                const y = this.body.source.y - len * Math.sin(dir);
                this.currentGoal = { x: x, y: y };
            }
            if (dist < bound2) {
                output.power = 0.15;
                if (chance(0.3)) {
                    this.timer++;
                }
            }
            return output;
        }

        return null;
    }
}
class io_spin extends IO {
    constructor(b, opts = {}) {
        super(b);
        this.a = opts.startAngle || 0;
        this.speed = opts.speed ?? 0.04;
        this.onlyWhenIdle = opts.onlyWhenIdle;
        this.independent = opts.independent;
    }

    think(input) {
        if (this.onlyWhenIdle && input.target) {
            this.a = Math.atan2(input.target.y, input.target.x);
            return input;
        }
        this.a += this.speed;
        const offset = (this.independent && this.body.bond != null) ? this.body.bound.angle : 0;
        return {
            target: {
                x: Math.cos(this.a + offset),
                y: Math.sin(this.a + offset)
            },
            main: true
        };
    }
}
class io_spin2 extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.speed = opts.speed ?? 0.04;
        this.reverseOnAlt = opts.reverseOnAlt ?? true;
        this.lastAlt = -1;
        this.reverseOnTheFly = opts.reverseOnTheFly ?? false;

        // On spawn logic
        const alt = this.body.master.control.alt;
        const reverse = (this.reverseOnAlt && alt) ? -1 : 1;
        this.body.facingType = "spin";
        this.body.facingTypeArgs = { speed: this.speed * reverse };
    }

    think(_) {
        if (!this.reverseOnTheFly || !this.reverseOnAlt) {
            return;
        }

        // Live logic
        const alt = this.body.master.control.alt;
        if (this.lastAlt != alt) {
            const reverse = alt ? -1 : 1;
            this.body.facingType = "spin";
            this.body.facingTypeArgs = { speed: this.speed * reverse };
            this.lastAlt = alt;
        }
    }
}
class io_fleeAtLowHealth extends IO {
    constructor(b) {
        super(b);
        this.fear = clamp(gauss(0.7, 0.15), 0.1, 0.9);
        b.fear = this.fear;
    }

    think(input) {
        if (input.fire && input.target != null && this.body.health.amount < this.body.health.max * this.fear) {
            return {
                goal: {
                    x: this.body.x - input.target.x,
                    y: this.body.y - input.target.y
                }
            };
        }

        return null;
    }
}

class io_zoom extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.distance = opts.distance || 275;
        this.dynamic = opts.dynamic;
        this.permanent = opts.permanent;
    }

    think(input) {
        if (this.permanent || (input.alt && input.target)) {
            if (this.dynamic || this.body.cameraOverrideX === null) {
                const direction = Math.atan2(input.target.y, input.target.x);
                this.body.cameraOverrideX = this.body.x + this.distance * Math.cos(direction);
                this.body.cameraOverrideY = this.body.y + this.distance * Math.sin(direction);
            }
        } else {
            this.body.cameraOverrideX = null;
            this.body.cameraOverrideY = null;
        }
    }
}
class io_wanderAroundMap extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.lookAtGoal = opts.lookAtGoal;
        this.replicatePlayerMovement = opts.replicatePlayerMovement;
        this.spot = choose(gameManager.room.spawnableDefault).randomInside();

        this.bossWander = opts.diepBossWander;
        this.howFarAwayFromEdgeOfMap = 15;
        this.tick = 0;
        this.currentGoal = { x: 0, y: 0 };
        this.i = 0;
        this.enabled = true;
        this.botMoveEnabled = true;
    }

    think(input) {
        if (Config.bot_move && this.botMoveEnabled) {
            this.enabled = false;
            for (const e of Config.bot_move) {
                if (!e.MOVEMENT || input.fire || !(
                    e.TEAM === "any" ||
                    this.body.team == e.TEAM
                )) {
                    continue;
                }

                if (!this.moveArray) {
                    this.botMove_active = true;
                    this.moveArray = 0;
                    this.arrayLength = e.MOVEMENT.length - 1;
                }

                const i = e.MOVEMENT[this.moveArray];
                const [locX, locY] = i;
                const distanceToLoc = new Vector(this.body.x - locX * 30, this.body.y - locY * 30);
                if (distanceToLoc.isShorterThan(e.RANGE ?? 50)) {
                    if (this.moveArray == this.arrayLength) {
                        this.botMoveEnabled = false;
                        this.enabled = true;
                    }
                    this.moveArray++;
                }

                if (input.goal == null && !this.body.autoOverride) {
                    const loc = compressMovement(this.body, { x: locX * 30, y: locY * 30 });
                    return {
                        target: (this.lookAtGoal && input.target == null) ? {
                            x: locX * 30 - this.body.x,
                            y: locY * 30 - this.body.y
                        } : null,
                        goal: loc
                    };
                }
            }
            if (!this.botMove_active) {
                this.botMoveEnabled = false;
                this.enabled = true;
            }
        }
        if (this.enabled) {
            if (this.bossWander) {
                const points = [{
                    x: gameManager.room.width / this.howFarAwayFromEdgeOfMap, // top left
                    y: gameManager.room.height / this.howFarAwayFromEdgeOfMap
                }, {
                    x: gameManager.room.width - (gameManager.room.width / this.howFarAwayFromEdgeOfMap), // top right
                    y: gameManager.room.height / this.howFarAwayFromEdgeOfMap
                }, {
                    x: gameManager.room.width - (gameManager.room.width / this.howFarAwayFromEdgeOfMap), // bottom right
                    y: gameManager.room.height - (gameManager.room.height / this.howFarAwayFromEdgeOfMap)
                }, {
                    x: gameManager.room.width / this.howFarAwayFromEdgeOfMap, // bottom left
                    y: gameManager.room.height - (gameManager.room.height / this.howFarAwayFromEdgeOfMap)
                }];
                this.tick++;
                this.currentGoal = points[this.i];
                const distanceFromPoint = getDistance(this.body, this.currentGoal);
                if (this.tick >= 100 + distanceFromPoint + (this.body.SPEED < 5 ? 1000 : 0)) {
                    this.tick = 0;
                    if (this.i >= points.length - 1) {
                        this.i = 0;
                    } else {
                        this.i++;
                    }
                    this.currentGoal = points[this.i];
                }
                return {
                    goal: {
                        x: this.currentGoal.x,
                        y: this.currentGoal.y
                    },
                    target: this.lookAtGoal ? {
                        x: this.currentGoal.x,
                        y: this.currentGoal.y
                    } : null
                };
            }
            if (new Vector(this.body.x - this.spot.x, this.body.y - this.spot.y).isShorterThan(50) || wouldHitWall(this.body, this.spot, true)) {
                this.spot = choose(gameManager.room.spawnableDefault).randomInside();
            }
            if (input.goal == null && !this.body.autoOverride) {
                let goal = this.spot;
                if (this.replicatePlayerMovement) {
                    goal = compressMovement(this.body, goal);
                }
                return {
                    target: (this.lookAtGoal && input.target == null) ? {
                        x: this.spot.x - this.body.x,
                        y: this.spot.y - this.body.y
                    } : null,
                    goal
                };
            }
        }

        return null;
    }
}

// returns deviation from origin angle in radians
function io_formulaTarget_sineDefault(frame, _) {
    return Math.sin(frame / 30);
}
class io_formulaTarget extends IO {
    /**
     *
     * @param {Entity} b
     * @param {{ masterAngle: number, formula?: (frame: number, body: Entity) => number }} opts formula returns RADIANS.
     */
    constructor(b, opts = {}) {
        super(b);
        this.masterAngle = opts.masterAngle;
        this.formula = opts.formula ?? io_formulaTarget_sineDefault;
        //this.updateOriginAngle = opts.updateOriginAngle;
        this.originAngle = this.masterAngle ? b.master.facing : b.facing;
        this.frame = 0;
    }

    think() {
        // if (this.updateOriginAngle) {
        //     this.originAngle = this.masterAngle ? b.master.facing : getTheGunThatSpawnedMe("how do i do that????").angle;
        // }

        const angle = this.originAngle + this.formula(this.frame += 1 / gameManager.runSpeed, this.body);
        return {
            goal: {
                x: this.body.x + Math.sin(angle),
                y: this.body.y + Math.cos(angle)
            }
        };
    }
}
class io_whirlwind extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.body.useOwnMaster = opts.useOwnMaster;
        this.body.angle = 0;
        this.minDistance = opts.minDistance ?? 3.5;
        this.maxDistance = opts.maxDistance ?? 10;
        this.body.dist = opts.initialDist || this.minDistance * this.body.size;
        this.body.inverseDist = this.maxDistance * this.body.size - this.body.dist + this.minDistance * this.body.size;
        this.radiusScalingSpeed = opts.radiusScalingSpeed || 10;
    }

    think(input) {
        this.body.angle += (this.body.skill.spd * 2 + this.body.aiSettings.SPEED) * Math.PI / 180;
        const trueMaxDistance = this.maxDistance * this.body.size;
        const trueMinDistance = this.minDistance * this.body.size;
        if (input.fire) {
            if (this.body.dist <= trueMaxDistance) {
                this.body.dist += this.radiusScalingSpeed;
                this.body.inverseDist -= this.radiusScalingSpeed;
            }
        } else if (input.alt) {
            if (this.body.dist >= trueMinDistance) {
                this.body.dist -= this.radiusScalingSpeed;
                this.body.inverseDist += this.radiusScalingSpeed;
            }
        }
        this.body.dist = Math.min(trueMaxDistance, Math.max(trueMinDistance, this.body.dist));
        this.body.inverseDist = Math.min(trueMaxDistance, Math.max(trueMinDistance, this.body.inverseDist));
    }
}
class io_orbit extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.realDist = 0;
        this.invert = opts.invert ?? false;
    }

    think(_) {
        const invertFactor = this.invert ? -1 : 1;
        const master = this.body.master.useOwnMaster ? this.body.master : this.body.master.master;
        const dist = this.invert ? master.inverseDist : master.dist;
        const angle = (this.body.angle * Math.PI / 180 + master.angle) * invertFactor;

        if (this.realDist > dist) {
            this.realDist -= Math.min(10, Math.abs(this.realDist - dist));
        } else if (this.realDist < dist) {
            this.realDist += Math.min(10, Math.abs(dist - this.realDist));
        }
        this.body.x = master.x + Math.cos(angle) * this.realDist * Math.sqrt(2);
        this.body.y = master.y + Math.sin(angle) * this.realDist * Math.sqrt(2);

        this.body.facing = angle;
    }
}
class io_advancedOrbit extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.realDist = 0;
        this.invertRotation = opts.invertRotation ?? false;
        this.invertDistance = opts.invertDistance ?? false;
        this.offset = opts.offset ?? 0; // you can offset the satilites with this, make some of them further out than others, or closer
        this.spinMulti = opts.spinMulti ?? 1; // you can increase or decrease spin speed with this.
        this.ovalLengthMulti = opts.ovalLengthMulti ?? 0;
        this.ovalWidthMulti = opts.ovalWidthMulti ?? 0;
        this.rotation = opts.rotation ?? 0; // this is for oval, this sets where the long side is.
        this.gradualSpin = opts.gradualSpin ?? 0; // this is for ovals, it makes the oval rotate.
        this.centerOffset = opts.centerOffset ?? 0;
        this.centerOffsetAngle = opts.centerOffsetAngle ?? 0;
        this.distanceMulti = opts.distanceMulti ?? 1; // this changes how far the satiletties go when you repel them
        this.minDistanceForFix = opts.minDistForFix ?? 3.5; // just min distance for whirlwind
        this.fixDistance = opts.fixDistance ?? 0; // this works with distance multi, it moves the bullets back to the min distance
        this.speedWithDistance = opts.speedWithDistance ?? 0; //the tempory increase of spin speed when you change the orbit distance in game
        this.changeMaster = opts.changeMaster ?? false; // make it so bullet whirlwinds work
        this.mirrorMasterVelocity = opts.mirrorVelocity ?? false; // adds the bodies velocity to the satellites
        this.mirrorMasterAcceleration = opts.mirrorAcceleration ?? false; // adds the bodies acceleration to the satellites
        this.accountForVelocity = opts.accountForVelocity ?? false; // fixes satellites that trail
    }

    think(_) {
        const invertRotationFactor = this.invertRotation ? -1 : 1;
        // invertDistance = this.invertDistance ? -1 : 1,
        const master = this.changeMaster ? this.body.source : this.body.master.master;
        const dist = this.invertDistance ? master.inverseDist : master.dist;
        const angle = (this.body.angle * Math.PI / 180 + (master.angle * (this.spinMulti)) + (this.realDist * (Math.PI / 180) * this.speedWithDistance)) * invertRotationFactor;
        const rotation = this.rotation * (Math.PI / 180);
        const finalRotation = rotation + (master.angle * (this.gradualSpin / master.aiSettings.SPEED));

        if (this.realDist > dist) {
            this.realDist -= Math.min(10, Math.abs(this.realDist - dist));
        } else if (this.realDist < dist) {
            this.realDist += Math.min(10, Math.abs(dist - this.realDist));
        }
        const fixAmount = this.minDistanceForFix * (this.distanceMulti - 1) * -1;
        const radiusSizeMulti = master.size * this.offset;
        const ovalLengthMultiplier = (this.ovalLengthMulti * master.size);
        const ovalWidthMultiplier = (this.ovalWidthMulti * master.size);
        const distanceMulti = this.realDist * this.distanceMulti;
        const fixAmountMulti = fixAmount * this.fixDistance * master.size;
        const xDistance = (Math.cos(angle) * (distanceMulti + radiusSizeMulti + ovalLengthMultiplier + fixAmountMulti));
        const yDistance = (Math.sin(angle) * (distanceMulti + radiusSizeMulti + ovalWidthMultiplier + fixAmountMulti));

        const addedX = this.accountForVelocity ? this.body.velocity.x : 0;
        const addedY = this.accountForVelocity ? this.body.velocity.y : 0;
        const centerX = master.x + ((this.centerOffset * Math.cos(this.centerOffsetAngle * (Math.PI / 180))) * master.size);
        const centerY = master.y + ((this.centerOffset * Math.sin(this.centerOffsetAngle * (Math.PI / 180))) * master.size);

        this.body.x = (centerX + addedX) + (xDistance * Math.cos(finalRotation) - yDistance * Math.sin(finalRotation));
        this.body.y = (centerY + addedY) + (xDistance * Math.sin(finalRotation) + yDistance * Math.cos(finalRotation));

        if (this.mirrorMasterVelocity) {
            this.body.velocity.x = master.velocity.x;
            this.body.velocity.y = master.velocity.y;
        }
        if (this.mirrorMasterAcceleration) {
            this.body.accel.x = master.accel.x;
            this.body.accel.y = master.accel.y;
        }
        this.body.facing = angle;
    }
}
class io_snake extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.waveInvert = opts.invert ? -1 : 1;
        this.wavePeriod = opts.period ?? 5;
        this.waveAmplitude = opts.amplitude ?? 150;
        this.yOffset = opts.yOffset ?? 0;

        this.reverseWave = this.body.master.control.alt ? -1 : 1;
        this.velocityMagnitude = 0;
        this.body.damp = 0;
        this.waveAngle = this.body.master.facing + (opts.angle ?? 0);
        this.startX = this.body.x;
        this.startY = this.body.y;
        this.body.x += Math.cos(this.body.velocity.direction) * this.body.size * Config.bullet_spawn_offset + 0;
        this.body.y += Math.sin(this.body.velocity.direction) * this.body.size * Config.bullet_spawn_offset + 0;
        // Clamp scale to [45, 75]
        // Attempts to get the bullets to intersect with the cursor
        this.waveHorizontalScale = clamp(getDistance(this.body.master.master.control.target, { x: 0, y: 0 }) / Math.PI, 45, 75);
    }

    think(_) {
        // Define a sin wave for the bullet to follow
        const waveX = this.waveHorizontalScale * (this.body.RANGE - this.body.range) / this.wavePeriod;
        const waveY = this.waveAmplitude * Math.sin(waveX / this.waveHorizontalScale) * this.waveInvert * this.reverseWave + this.yOffset;
        // Rotate the sin wave
        const trueWaveX = Math.cos(this.waveAngle) * waveX - Math.sin(this.waveAngle) * waveY;
        const trueWaveY = Math.sin(this.waveAngle) * waveX + Math.cos(this.waveAngle) * waveY;
        // Follow the sin wave
        this.body.x = lerp(this.body.x, this.startX + trueWaveX, this.velocityMagnitude);
        this.body.y = lerp(this.body.y, this.startY + trueWaveY, this.velocityMagnitude);
        // Accelerate after spawning
        this.velocityMagnitude = Math.min(0.1, this.velocityMagnitude + 0.01 / gameManager.runSpeed);
    }
}

class io_disableOnOverride extends IO {
    constructor(body) {
        super(body);
        this.pacify = false;
        this.lastPacify = false;
        this.savedDamage = 0;
    }

    think(_) {
        if (!this.initialAlpha) {
            this.initialAlpha = this.body.alpha;
            this.targetAlpha = this.initialAlpha;
        }

        this.pacify = (this.body.parent.master.autoOverride || this.body.parent.master.master.autoOverride);
        if (this.pacify && !this.lastPacify) {
            this.targetAlpha = 0;
            this.savedDamage = this.body.DAMAGE;
            this.body.DAMAGE = 0;
            this.body.refreshBodyAttributes();
        } else if (!this.pacify && this.lastPacify) {
            this.targetAlpha = this.initialAlpha;
            this.body.DAMAGE = this.savedDamage;
            this.body.refreshBodyAttributes();
        }
        this.lastPacify = this.pacify;

        if (this.body.alpha != this.targetAlpha) {
            this.body.alpha += clamp(this.targetAlpha - this.body.alpha, -0.05, 0.05);
            if (this.body.flattenedPhoto) {
                this.body.flattenedPhoto.alpha = this.body.alpha;
            }
        }
    }
}

class io_scaleWithMaster extends IO {
    constructor(body) {
        super(body);
        this.storedSize = 0;
        this.ratio = this.body.SIZE * 4.1;
    }

    think(_) {
        const masterSize = this.body.master.size;
        if (masterSize != this.storedSize) {
            this.storedSize = masterSize;
            this.body.SIZE = masterSize * this.ratio;
        }
    }
}

class io_snakeTillNot extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.waveInvert = opts.invert ? -1 : 1;
        this.wavePeriod = opts.period ?? 5;
        this.waveAmplitude = opts.amplitude ?? 150;
        this.yOffset = opts.yOffset ?? 0;

        this.reverseWave = this.body.master.control.alt ? -1 : 1;
        this.velocityMagnitude = 0;
        this.body.damp = 0;
        this.waveAngle = this.body.master.facing + (opts.angle ?? 0);
        this.startX = this.body.x;
        this.startY = this.body.y;
        this.body.x += Math.cos(this.body.velocity.direction) * this.body.size * Config.bullet_spawn_offset + 0;
        this.body.y += Math.sin(this.body.velocity.direction) * this.body.size * Config.bullet_spawn_offset + 0;
        // Clamp scale to [45, 75]
        // Attempts to get the bullets to intersect with the cursor
        this.waveHorizontalScale = clamp(getDistance(this.body.master.master.control.target, { x: 0, y: 0 }) / Math.PI, 45, 75);
        this.body.dontEverDareToDoThatSnakeShitEverAgainYouPieceOfShit ??= false;
    }

    think(_) {
        if (!this.body.dontEverDareToDoThatSnakeShitEverAgainYouPieceOfShit) {
            // Define a sin wave for the bullet to follow
            const waveX = this.waveHorizontalScale * (this.body.RANGE - this.body.range) / this.wavePeriod;
            const waveY = this.waveAmplitude * Math.sin(waveX / this.waveHorizontalScale) * this.waveInvert * this.reverseWave + this.yOffset;
            // Rotate the sin wave
            const trueWaveX = Math.cos(this.waveAngle) * waveX - Math.sin(this.waveAngle) * waveY;
            const trueWaveY = Math.sin(this.waveAngle) * waveX + Math.cos(this.waveAngle) * waveY;
            // Follow the sin wave
            this.body.x = lerp(this.body.x, this.startX + trueWaveX, this.velocityMagnitude);
            this.body.y = lerp(this.body.y, this.startY + trueWaveY, this.velocityMagnitude);
            // Accelerate after spawning
            this.velocityMagnitude = Math.min(0.1, this.velocityMagnitude + 0.01 / gameManager.runSpeed);
        }
    }
}
class io_oroboros extends IO {
    constructor(body, opts = {}) {
        super(body);
        this.masterX = body.master.control.target.x; // Airstrike bullshit js ignore it
        this.masterY = body.master.control.target.y; // Airstrike bullshit js ignore it
        this.masterBodyX = body.master.x;            // Airstrike bullshit js ignore it
        this.masterBodyY = body.master.y;            // Airstrike bullshit js ignore it
        this.myGoal = {
            x: body.master.control.target.x + body.master.x,
            y: body.master.control.target.y + body.master.y
        };
        this.range = opts.range ??= 5;
        this.range = Math.max(this.range, 0);
        this.x = 0;
        this.gonnaGoInFUCKINGCircles = false;
        this.speed = opts.speed ??= Math.PI / 8;
        this.speed *= (body.skill.raw[4] / 9) + 1;
        this.lerpTimer = 0;
        body.dontEverDareToDoThatSnakeShitEverAgainYouPieceOfShit = false;
    };

    think(_) {
        this.x += this.speed;
        if (getDistance({ x: this.masterBodyX, y: this.masterBodyY }, { x: this.body.x, y: this.body.y }) > getDistance({ x: 0, y: 0 }, { x: this.masterX, y: this.masterY }) || this.gonnaGoInFUCKINGCircles) {
            this.lerpTimer = Math.min(1, this.lerpTimer + 0.02);
            this.gonnaGoInFUCKINGCircles = true;
            this.body.dontEverDareToDoThatSnakeShitEverAgainYouPieceOfShit = true;

            this.body.x = lerp(this.body.x, (this.range * Math.sin(-this.x)) + this.myGoal.x, this.lerpTimer);
            this.body.y = lerp(this.body.y, (this.range * Math.cos(-this.x)) + this.myGoal.y, this.lerpTimer);
            this.body.facing = lerp(0, -this.x, this.lerpTimer);
            if (this.body?.store?.snakeSegments?.length > 0) {
                for (let i = 0; i < this.body.store.snakeSegments.length; i++) {
                    this.body.store.snakeSegments[i].x = lerp(this.body.store.snakeSegments[i].x, (this.range * Math.sin(-this.x + ((i + 1) / (1.5 * (this.range / 50))))) + this.myGoal.x, this.lerpTimer);
                    this.body.store.snakeSegments[i].y = lerp(this.body.store.snakeSegments[i].y, (this.range * Math.cos(-this.x + ((i + 1) / (1.5 * (this.range / 50))))) + this.myGoal.y, this.lerpTimer);
                    this.body.store.snakeSegments[i].facing = lerp(0, -this.x, this.lerpTimer);
                }
            }
        } else {
            return {
                goal: {
                    x: this.myGoal.x,
                    y: this.myGoal.y
                }
            };
        }

        return null;
    }
}
class io_rcs extends IO {
    constructor(body) {
        super(body);
        this.body = body;
    }

    think(_) {
        const master = this.body.master;
        const { x: vx, y: vy } = master.velocity;
        const goal = { x: master.control.goal.x - master.x, y: master.control.goal.y - master.y };
        const target = {
            x: goal.x > 0 ? -goal.x : Math.abs(goal.x),
            y: goal.y > 0 ? -goal.y : Math.abs(goal.y)
        };
        const isMoving = () => master.control.goal && Math.hypot(master.control.goal.x - master.x, master.control.goal.y - master.y);
        let output = {};
        if (isMoving()) {
            output = {
                fire: true,
                target,
                main: true
            };
        } else if (Math.hypot(vx, vy) > 1.5 && !master.autoOverride) {
            output = {
                fire: true,
                target: { x: vx, y: vy },
                main: true
            };
        }
        return output;
    }
}

export const ioTypes = {
    //misc
    zoom: io_zoom,
    doNothing: io_doNothing,
    listenToPlayer: io_listenToPlayer,
    alwaysFire: io_alwaysFire,
    mapAltToFire: io_mapAltToFire,
    mapFireToAlt: io_mapFireToAlt,
    whirlwind: io_whirlwind,
    disableOnOverride: io_disableOnOverride,
    scaleWithMaster: io_scaleWithMaster,
    snakeTillNot: io_snakeTillNot,
    oroboros: io_oroboros,
    rcs: io_rcs,

    //aiming related
    stackGuns: io_stackGuns,
    nearestDifferentMaster: io_nearestDifferentMaster,
    healTeamMasters: io_healTeamMasters,
    targetSelf: io_targetSelf,
    onlyAcceptInArc: io_onlyAcceptInArc,
    spin: io_spin,
    spin2: io_spin2,

    //movement related
    canRepel: io_canRepel,
    mapTargetToGoal: io_mapTargetToGoal,
    siegeAI: io_siegeAI,
    moveInCircles: io_moveInCircles,
    boomerang: io_boomerang,
    formulaTarget: io_formulaTarget,
    orbit: io_orbit,
    advancedOrbit: io_advancedOrbit,
    goToMasterTarget: io_goToMasterTarget,
    avoid: io_avoid,
    minion: io_minion,
    snake: io_snake,
    hangOutNearMaster: io_hangOutNearMaster,
    fleeAtLowHealth: io_fleeAtLowHealth,
    wanderAroundMap: io_wanderAroundMap
};
