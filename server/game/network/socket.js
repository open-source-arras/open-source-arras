import { gameManager } from "#server/game.js";
import { log, time, warn } from "#utils";
import { randomUUID } from "crypto";
import EventEmitter from "events";
import { Traffic } from "#network/traffic.js";
import { Eyes } from "#network/eyes.js";
import { encode, PACKETS } from "#lib/fasttalk.js";
import { isIP, isIPv6 } from "net";

class SocketLoops {
    constructor(socket) {
        this.socket = socket;
        this.traffic = new Traffic(this.socket);
        this.trafficMonitoring = setInterval(() => {
            this.traffic.update();
        }, 1500);
        this.socket.socketManager.deltaHandler.subscribe(socket);
    }

    terminate() {
        clearTimeout(this.trafficMonitoring);
        this.socket.socketManager.deltaHandler.unsubscribe(this.socket);
    }
}

export class Socket extends EventEmitter {
    constructor(ws, req, socketManager) {
        super();
        this.socketManager = socketManager;
        this.ws = ws;
        this.ws.binaryType = "arraybuffer";
        this.ws.on("message", (message) => {
            this.socketManager.incoming(message, this);
        });
        this.ws.on("error", () => {
            this.emit("error");
        });
        this.ws.on("close", () => {
            this.loops.terminate();
            this.socketManager.close(this);
        });

        // Based on the forwarded-for npm package
        const store =
            req.headers["fastly-client-ip"] ||
            req.headers["cf-connecting-ip"] ||
            req.headers["x-forwarded-for"] ||
            req.headers["z-forwarded-for"] ||
            req.headers["forwarded"] ||
            req.headers["x-real-ip"] ||
            req.connection.remoteAddress;
        const ips = store.split(",");

        if (!ips) {
            this.kick(`Missing IP: ${store}`);
            return;
        }

        for (let i = 0; i < ips.length; i++) {
            if (isIPv6(ips[i])) {
                ips[i] = ips[i].trim();
            } else {
                ips[i] = ips[i].split(":")[0].trim();
            }
            if (!isIP(ips[i])) {
                this.kick(`Invalid IP(s): ${store}`);
                return;
            }
        }

        this.ip = ips[0];
        this.player = { camera: {} };
        this.nearby = [];
        this.spectateEntity = null;
        this.id = randomUUID();
        this.traveling = false;
        this.travelRecord = null;
        this.connectedTo = gameManager.name;
        this.status = {
            verified: false,
            receiving: 0,
            spawning: false,
            deceased: true,
            deathTime: 0,
            requests: 0,
            hasSpawned: false,
            needsFullMap: true,
            needsNewBroadcast: true,
            forceNewBroadcast: false,
            selectedLeaderboard: false,
            selectedChannel: "global",
            seesAllTeams: false,
            seesAllTeamsOnMinimap: false,
            daily_tank_watched_ad: false,
            readyToSpawn: true,
            hasOperator: false,
            permissionLevel: 0,
            readyToBroadcast: false,
            saveCode: null,
            savingScore: false,
            mockupData: this.initMockupList(),
            visibleIDs: [],
            lastHeartbeat: time()
        };
        this.loops = new SocketLoops(this);

        // TODO: Investigation, why is this separate from Eyes?
        this.camera = {
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            lastUpdate: performance.now(),
            lastDowndate: undefined,
            scoping: false,
            fov: 2000
        };

        this.makeView();
    }

    kick(reason, message) {
        warn(`${reason} Kicking.`);
        if (message) {
            log(message);
            this.talk(PACKETS.KICK, message);
        }
        this.ws.close();
    }

    talk(...message) {
        if (this.ws.readyState === this.ws.OPEN) {
            this.ws.send(encode(message), { binary: true });
        }
    }

    ban(reason, banId) {
        this.socketManager.ban(this, reason, banId);
    }

    permaban(reason, banId) {
        this.socketManager.permaban(this, reason, banId);
    }

    lastWords(...message) {
        if (this.ws.readyState === this.ws.OPEN) {
            this.ws.send(encode(message), { binary: true });
            this.ws.terminate();
        }
    }

    initMockupList() {
        return {
            receivedIndexes: new Set(), // The only reason why this exist is because to prevent lags from the socket gazeUpon, You can find it out by removing this.
            receivedUpgradePackIndexes: new Set(),
            requestMockups: []
        };
    }

    makeView() {
        this.view = new Eyes(this);
    }
}
