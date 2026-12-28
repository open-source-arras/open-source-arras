import { gameManager } from "#server/game.js";
import { log, time, warn } from "#utils";
import { randomUUID } from "crypto";
import EventEmitter from "events";
import { Traffic } from "#network/traffic.js";
import { Eyes } from "#network/eyes.js";
import { encode, PACKETS } from "#lib/fasttalk.js";
import { isIP, isIPv6 } from "net";

const U_COLOR_TABLE = [
    "grey 0 1 0 false",
    "16 0 1 0 false",
    "black 0 1 0 false",
    "blue 0 1 0 false",
    "red 0 1 0 false",
    "green 0 1 0 false",
    "gold 0 1 0 false",
    "orange 0 1 0 false",
    "purple 0 1 0 false",
    "aqua 0 1 0 false",
    "pink 0 1 0 false",
    "white 0 1 0 false",
    "veryLightGrey 0 1 0 false",
    "lightGrey 0 1 0 false",
    "darkGrey 0 1 0 false",
    "lavender 0 1 0 false",
    "yellow 0 1 0 false",
    "teal 0 1 0 false",
    "pureBlack 0 1 0 false",
    "magenta 0 1 0 false",
    "mirror 0 1 0 false",
    "-1 0 1 0 false",
    "10 0 1 0 false",
    "11 0 1 0 false",
    "12 0 1 0 false",
    "0 0 1 0 false",
    "13 0 1 0 false",
    "rainbow 0 1 0 false",
    "mustard 0 1 0 false",
    "tangerine 0 1 0 false",
    "brown 0 1 0 false",
    "cyan 0 1 0 false",
    "dgrey 0 1 0 false",
    "vlgrey 0 1 0 false",
    "lgrey 0 1 0 false",
    "lgreen 0 1 0 false",
    "lime 0 1 0 false",
    "pureWhite 0 1 0 false",
    "trans 0 1 0 false",
    "1 0 1 0 false",
    "2 0 1 0 false",
    "3 0 1 0 false",
    "4 0 1 0 false",
    "5 0 1 0 false",
    "6 0 1 0 false",
    "7 0 1 0 false",
    "8 0 1 0 false",
    "9 0 1 0 false",
    "14 0 1 0 false",
    "15 0 1 0 false",
    "18 0 1 0 false",
    "19 0 1 0 false",
    "#000000 0 1 0 false",
    "#96794E 0 1 0 false",
    "#226ef6 0 1 0 false",
    "#1c3766 0 1 0 false",
    "#ff1000 0 1 0 false",
    "#FFFFFF 0 1 0 false",
    "#5C533F 0 1 0 false",
    "#ff9000 0 1 0 false",
    "#f6c6a2 0 1 0 false",
    "#F49EFF 0 1 0 false",
    "#fff 0 1 0 false",
    "#FF0000 0 1 0 false"
];

export const U_COLOR_ID = new Map(Object.entries(U_COLOR_TABLE));

class SocketLoops {
    constructor(socket, socketManager) {
        this.nextUpdateCall = null;
        this.socket = socket;
        this.traffic = new Traffic(this);
        this.trafficMonitoring = setInterval(() => {
            this.traffic.update();;
        }, 1500);
        this.socketManager = socketManager;
        this.socketManager.deltaHandler.subscribe(socket);
    }

    setUpdate(timeout) {
        this.nextUpdateCall = timeout;
    }

    cancelUpdate() {
        clearTimeout(this.nextUpdateCall);
    }

    terminate() {
        clearTimeout(this.nextUpdateCall);
        clearTimeout(this.trafficMonitoring);
        this.socketManager.deltaHandler.unsubscribe(this.socket);
    }
}

export class Socket extends EventEmitter {
    constructor(ws, req, socketManager) {
        super();
        ws.binaryType = "arraybuffer";
        ws.on("message", (message) => {
            socketManager.incoming(message, this);
        });
        ws.on("error", () => {
            this.emit("error");
        });
        ws.on("close", () => {
            this.loops.terminate();
            this.close(ws);
        });
        this.ws = ws;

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
        this.socketManager = socketManager;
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
            lastHeartbeat: time()
        };
        this.loops = new SocketLoops(this, this.socketManager);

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

    spawn(name) {
        this.socketManager.spawn(this, name);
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
            for (let i = 0; i < message.length; i++) {
                if (typeof message[i] === "string") {
                    const id = U_COLOR_ID.get(message[i]);
                    if (id !== undefined) {
                        message[i] = id;
                    }
                }
            }
            this.ws.send(encode(message), { binary: true });
        }
    }

    talkArr(message) {
        if (this.ws.readyState === this.ws.OPEN) {
            for (let i = 0; i < message.length; i++) {
                if (typeof message[i] === "string") {
                    const id = U_COLOR_ID.get(message[i]);
                    if (id !== undefined) {
                        message[i] = id;
                    }
                }
            }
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
            receivedIndexes: [],
            receivedMockups: [],
            receivedUpgradePackIndexes: [],
            receivedUpgradePackMockups: [],
            requestMockups: []
        };
    }

    makeView() {
        this.view = new Eyes(this, this.socketManager);
    }
}
