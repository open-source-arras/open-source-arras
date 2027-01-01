import { Floppy } from "#network/floppy.js";
import { SkillContainer } from "#network/skillContainer.js";

export class Gui {
    constructor(player, socketManager) {
        this.master = player;
        this.socketManager = socketManager;
        this.fps = new Floppy();
        this.label = new Floppy();
        this.score = new Floppy();
        this.points = new Floppy();
        this.upgrades = new Floppy();
        this.color = new Floppy();
        this.skills = new Floppy();
        this.topspeed = new Floppy();
        this.accel = new Floppy();
        this.stats = new SkillContainer(player);
        this.bodyid = -1;
        this.root = new Floppy();
        this.class = new Floppy();
        this.visibleName = new Floppy();
        this.dailyTank = new Floppy();
    }

    update() {
        this.socketManager.update(this);
    }

    publish() {
        return this.socketManager.publish(this);
    }
}
