import { gameManager } from "../../../game.js";
import { Config, ensureIsClass } from "../../../loaders/global.js";
import { ioTypes } from "../../../miscFiles/controllers.js";
import { Entity } from "../../entities/entity.js";

export class Outbreak {
    constructor() {
        this.gameActive = false;
        Config.outbreak_functions = {
            zombify: (o) => {
                this.zombify(o);
            }
        };
    }
    zombify(liveEntity) {
        if (!liveEntity.defs) {
            liveEntity.destroy();
            return;
        }
        if (liveEntity.defs[0].BODY || liveEntity.defs[0].DANGER || !liveEntity.defs[0].DANGER === 0) {
            liveEntity.destroy();
            return;
        }
        if (liveEntity.defs[0] == "bot") {
            liveEntity.defs = liveEntity.defs[1];
        }
        const zombieColor = "green"; //"#267524";
        const zombieEntity = new Entity({ x: liveEntity.x, y: liveEntity.y });
        zombieEntity.define(liveEntity.defs);
        zombieEntity.define({ AI: { CHASE: true }, FACING_TYPE: ["manual", { angle: liveEntity.facing }] });
        zombieEntity.color.base = "grey";
        zombieEntity.skill = liveEntity.skill;
        zombieEntity.name = liveEntity.name;
        zombieEntity.invuln = true;
        zombieEntity.godmode = true;
        zombieEntity.refreshBodyAttributes();
        zombieEntity.refreshSkills();
        zombieEntity.team = -45;
        zombieEntity.minimapColor = zombieColor;
        zombieEntity.zombified = true;
        setTimeout(() => {
            const definition = ensureIsClass(liveEntity.defs[0]);
            zombieEntity.controllers.push(new ioTypes.nearestDifferentMaster(zombieEntity, {}, gameManager), new ioTypes.mapTargetToGoal(zombieEntity, {}, gameManager));
            zombieEntity.godmode = false;
            zombieEntity.invuln = false;
            zombieEntity.color.base = zombieColor;
            zombieEntity.define({ FACING_TYPE: definition.FACING_TYPE != null ? definition.FACING_TYPE : "looseToTarget" });
        }, 1000);
    }
    start() {
        this.gameActive = true;
    };
}
