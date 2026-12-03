import { gameManager } from "../../../game.js";
export class Sandbox {
    constructor() {
        this.clients = gameManager.clients;
    }
    update() {
        let changed = false;
        if (this.length < this.clients.length) {
            this.length = this.clients.length;
            this.xgrid += 20;
            this.ygrid += 20;
            changed = true;
        } else if (this.length > this.clients.length) {
            this.length = this.clients.length;
            this.xgrid -= 20;
            this.ygrid -= 20;
            changed = true;
        }
        if (changed && !gameManager.room.settings.sandbox.do_not_change_arena_size) {
            gameManager.updateBounds(this.xgrid * 30, this.ygrid * 30);
        }
    }
    redefine(theshit) {
        this.clients = theshit.clients;
        this.xgrid = theshit.room.xgrid;
        this.ygrid = theshit.room.ygrid;
        this.length = 0;
    }
}
