import { Config } from "#config";
import { time } from "#utils";

export class Traffic {
    constructor(socket) {
        this.socket = socket;
        this.strikes = 0;
    }

    update() {
        if (
            time() - this.socket.status.lastHeartbeat >
            Config.max_heartbeat_interval
        ) {
            this.socket.kick("Heartbeat lost.");
            return;
        }

        if (this.socket.status.requests > 50) {
            this.strikes++;
        } else {
            this.strikes = 0;
        }

        if (this.strikes > 3) {
            this.socket.kick("Socket traffic volume violation!");
            return;
        }

        this.socket.status.requests = 0;
    }
}
