import {
    clamp,
    error,
    log,
    remove,
    serverStartTime,
    time,
    warn
} from "../../lib/util.js";

import * as crypto from "crypto";
import * as net from "net";
import * as fs from "fs";
import { minimap, network } from "../debug/logs.js";
import { choose, randomAngle } from "../../lib/random.js";
import { ioTypes } from "../../miscFiles/controllers.js";
import { Entity } from "../entities/entity.js";
import { Color } from "../../miscFiles/color.js";
import { buildMockup } from "../../miscFiles/mockups.js";
import { runKeyCommand } from "../addons/keyCommands.js";
import { handleChatCommand } from "../chatCommands.js";
import {
    gameManager,
    Config,
    entities,
    mockupData,
    ensureIsClass,
    servers,
    protocol,
    Class,
    getTeamColor,
    teamNames,
    chats,
    Events,
    key,
    setPermissionLevel,
    getSpawnableArea,
    getWeakestTeam,
    getRandomTeam,
    TEAM_RED,
    classMap,
    mockupMap,
    becomeBulletChildren
} from "../../game.js";
import { travellingPlayers, viewGrid } from "../../loaders/global.js";
import { defeatedTeams } from "../gamemodes/scripts/mothership.js";
import { speedcheckloop } from "../debug/speedLoop.js";
const PERMABAN_FILE = "./server/permanentBans.json";
export const bans = [];
export let permBans = [];
const GUN_PHOTO_FIELDS = 15;
const numIndex = (index) =>
    typeof index === "string" && /^\d+$/.test(index) && index.length < 10
        ? parseInt(index, 10)
        : index;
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
const U_COLOR_ID = new Map(U_COLOR_TABLE.map((color, id) => [color, id]));
// Quantize floats to small ints for the wire; the client divides them back.
const qnum = (v, k) => (Number.isFinite(v) ? Math.round(v * k) : 0);
const qfrac = (v) => qnum(v || 0, 255);
// Key table; must match the client.
const MOCKUP_KEYS = [
    "index",
    "name",
    "x",
    "y",
    "color",
    "strokeWidth",
    "glow",
    "radius",
    "alpha",
    "recursion",
    "borderless",
    "drawFill",
    "shape",
    "imageInterpolation",
    "size",
    "realSize",
    "mirrorMasterAngle",
    "sendAllMockups",
    "position",
    "axis",
    "middle",
    "rerootUpgradeTree",
    "className",
    "upgrades",
    "tier",
    "guns",
    "offset",
    "direction",
    "length",
    "width",
    "aspect",
    "angle",
    "drawAbove",
    "layer",
    "turrets",
    "props",
    "statnames",
    "body_damage",
    "max_health",
    "bullet_speed",
    "bullet_health",
    "bullet_pen",
    "bullet_damage",
    "reload",
    "move_speed",
    "shield_regen",
    "shield_cap",
    "sizeFactor",
    "isProp",
    "forceAngle",
    "visibleOnBlackout",
    "censor"
];
const MOCKUP_KEY_ID = new Map(MOCKUP_KEYS.map((k, i) => [k, i]));
const encodeMockupVal = (v, colorOk) => {
    if (Array.isArray(v)) {
        return ["l", ...v.map((x) => encodeMockupVal(x, false))];
    }
    if (v && typeof v === "object") {
        const o = ["o"];
        for (const k in v) {
            // Drop what JSON.stringify drops.
            if (
                typeof v[k] === "function" ||
                typeof v[k] === "undefined" ||
                typeof v[k] === "symbol"
            ) {
                continue;
            }
            const id = MOCKUP_KEY_ID.get(k);
            o.push(id ?? -1);
            if (id === undefined) {
                o.push(k);
            }
            o.push(encodeMockupVal(v[k], k === "color"));
        }
        return o;
    }
    if (colorOk && typeof v === "string") {
        const id = U_COLOR_ID.get(v);
        if (id !== undefined) {
            return id;
        }
    }
    return typeof v === "number" && !Number.isInteger(v)
        ? Math.round(v * 1e4) / 1e4
        : v;
};
const encodeMockup = (o) => JSON.stringify(encodeMockupVal(o, false));
// Room grids go as run lengths over distinct cell forms.
const encodeRoom = (grid, blackout) => {
    const forms = [];
    const ids = new Map();
    const runs = [];
    let cols = 0;
    for (const row of grid) {
        cols = row.length;
        for (const t of row) {
            const f = blackout
                ? [t.color, t.visibleOnBlackout ?? false, t.image ?? false]
                : [t.color, t.image ?? false];
            const k = f.join("\x00");
            let id = ids.get(k);
            if (id === undefined) {
                id = forms.length;
                forms.push(f);
                ids.set(k, id);
            }
            if (runs.length && runs[runs.length - 2] === id) {
                runs[runs.length - 1]++;
            } else {
                runs.push(id, 1);
            }
        }
    }
    return JSON.stringify([cols, forms, runs]);
};

const Delta = class {
    /**
   *
   * @param {number} dataLength
   * @param {(any[]) => any[]} finder
   */
    constructor(dataLength, finder) {
        this.dataLength = dataLength;
        this.finder = finder;
        this.data = [];
    }
    update(id = 0, ...args) {
        if (!this.data[id]) {
            this.data[id] = this.finder([]);
        }
        const old = this.data[id];
        const now = this.finder(args);
        this.data[id] = now;
        this.now = now;
        let oldIndex = 0;
        let nowIndex = 0;
        const updates = [];
        let updatesLength = 0;
        const deletes = [];
        let deletesLength = 0;
        while (oldIndex < old.length && nowIndex < now.length) {
            const oldElement = old[oldIndex];
            const nowElement = now[nowIndex];
            if (oldElement.id === nowElement.id) {
                // update
                nowIndex++;
                oldIndex++;
                let updated = false;
                for (let i = 0; i < this.dataLength; i++) {
                    if (oldElement.data[i] !== nowElement.data[i]) {
                        updated = true;
                        break;
                    }
                }
                if (updated) {
                    updates.push(nowElement.id, ...nowElement.data);
                    updatesLength++;
                }
            } else if (oldElement.id < nowElement.id) {
                // delete
                deletes.push(oldElement.id);
                deletesLength++;
                oldIndex++;
            } else {
                // create
                updates.push(nowElement.id, ...nowElement.data);
                updatesLength++;
                nowIndex++;
            }
        }
        for (let i = oldIndex; i < old.length; i++) {
            deletes.push(old[i].id);
            deletesLength++;
        }
        for (let i = nowIndex; i < now.length; i++) {
            updates.push(now[i].id, ...now[i].data);
            updatesLength++;
        }
        const reset = [0, now.length];
        const update = [deletesLength, ...deletes, updatesLength, ...updates];
        for (const element of now) {
            reset.push(element.id, ...element.data);
        }
        return { update, reset };
    }
};
const makeLeaderboardList = (list) => {
    const topTen = [];
    for (let i = 0; i < 10 && list.length; i++) {
        let top;
        let is = 0;
        for (let j = 0; j < list.length; j++) {
            const val = list[j].skill.score;
            if (val > is) {
                is = val;
                top = j;
            }
        }
        if (is === 0) {
            break;
        }
        const entry = list[top];
        const color = entry.leaderboardColor
            ? `${entry.leaderboardColor} 0 1 0 false`
            : Config.groups || (Config.mode == "ffa" && !Config.tag)
                ? "11 0 1 0 false"
                : entry.color.compiled;
        topTen.push({
            id: entry.id,
            data: [
                Math.round(entry.skill.score),
                entry.index,
                entry.name,
                entry.leaderboardColor
                    ? color
                    : Config.mode == "ffa" && !Config.tag
                        ? "12 0 1 0 false"
                        : color,
                color,
                entry.nameColor || "#FFFFFF",
                entry.label,
                entry.settings.renderOnLeaderboard ?? true
            ]
        });
        list.splice(top, 1);
    }
    gameManager.room.topPlayerID = topTen.length ? topTen[0].id : -1;
    return topTen.sort((a, b) => a.id - b.id);
};
const makeLeaderboardHPList = (list) => {
    const topTen = [];
    for (let i = 0; i < 10 && list.length; i++) {
        let top;
        let is = 0;
        for (let j = 0; j < list.length; j++) {
            const val = list[j].skill.score;
            if (val > is) {
                is = val;
                top = j;
            }
        }
        if (is === 0) {
            break;
        }
        const entry = list[top];
        topTen.push({
            id: entry.id + 100, // Make independent id
            data: [
                Math.round((entry.health.amount / entry.health.max) * 100),
                entry.index.toString(),
                entry.name === "" ? entry.label : entry.name,
                entry.color.compiled,
                entry.color.compiled,
                "#FFFFFF",
                Class.hp.LABEL,
                false
            ]
        });
        list.splice(top, 1);
    }
    gameManager.room.topPlayerID = topTen.length ? topTen[0].id : -1;
    return topTen.sort((a, b) => a.id - b.id);
};
    // Deltas
const minimapAll = new Delta(5, (_) => {
    const all = [];
    for (const my of entities.values()) {
        if (
            my.allowedOnMinimap &&
            (my.alwaysShowOnMinimap ||
                (my.type === "wall" && my.alpha > 0.2) ||
                my.type === "miniboss" ||
                my.type == "portal" ||
                my.isMothership)
        ) {
            const x = Config.blackout
                ? Math.floor(
                    Math.random() * gameManager.room.width - gameManager.room.width / 2
                )
                : my.x;
            const y = Config.blackout
                ? Math.floor(
                    Math.random() * gameManager.room.height -
                    gameManager.room.height / 2
                )
                : my.y;
            all.push({
                id: my.id,
                data: [
                    Config.blackout
                        ? 0
                        : my.type === "wall" || my.isMothership
                            ? my.shape === 4
                                ? 2
                                : 1
                            : 0,
                    clamp(Math.floor((256 * x) / gameManager.room.width), -128, 127),
                    clamp(Math.floor((256 * y) / gameManager.room.height), -128, 127),
                    Config.blackout
                        ? `${Config.blackout_minimap_color} 0 1 0 false`
                        : my.minimapColor
                            ? `${my.minimapColor} 0 1 0 false`
                            : my.color.compiled,
                    Math.round(my.SIZE)
                ]
            });
        }
    }
    return all;
});
const minimapTeams = new Delta(3, (args) => {
    const all = [];
    for (const my of entities.values()) {
        if (
            my.type === "tank" &&
            my.team === args[0] &&
            my.master === my &&
            my.allowedOnMinimap &&
            !my.settings.fullyInvisible
        ) {
            all.push({
                id: my.id,
                data: [
                    clamp(Math.floor((256 * my.x) / gameManager.room.width), -128, 127),
                    clamp(Math.floor((256 * my.y) / gameManager.room.height), -128, 127),
                    my.minimapColor
                        ? `${my.minimapColor} 0 1 0 false`
                        : Config.groups ||
                            Config.mode == "ffa" ||
                            (Config.mode == "clan" && !Config.tag)
                            ? "10 0 1 0 false"
                            : my.color.compiled
                ]
            });
        }
    }
    return all;
});
const minimapAllTeams = new Delta(3, (_) => {
    const all = [];
    for (const my of entities.values()) {
        if (
            my.type === "tank" &&
            my.master === my &&
            my.allowedOnMinimap &&
            !my.lifetime &&
            !my.settings.fullyInvisible
        ) {
            all.push({
                id: my.id,
                data: [
                    clamp(Math.floor((256 * my.x) / gameManager.room.width), -128, 127),
                    clamp(Math.floor((256 * my.y) / gameManager.room.height), -128, 127),
                    my.minimapColor
                        ? `${my.minimapColor} 0 1 0 false`
                        : Config.groups ||
                            Config.mode == "ffa" ||
                            (Config.mode == "clan" && !Config.tag)
                            ? "12 0 1 0 false"
                            : my.color.compiled
                ]
            });
        }
    }
    return all;
});
const globalLeaderboard = new Delta(7, (_) => {
    const list = [];
    if (Config.tag) {
        const teams = Config.tag_data.getData();
        for (let i = 0; i < teams.length; i++) {
            list.push({
                id: i,
                data: [
                    teams[i],
                    Class.tagMode.index.toString(),
                    teamNames[i],
                    getTeamColor(-i - 1, true),
                    getTeamColor(-i - 1, true),
                    "#FFFFFF",
                    Class.tagMode.LABEL,
                    false
                ]
            });
        }
        return list;
    }
    if (Config.mothership) {
        const teams = Config.mothership_data.getData();
        for (let i = 0; i < teams.length; i++) {
            const m = teams[i];
            if (!m.isDead()) {
                list.push({
                    id: m.id,
                    data: [
                        Math.round((m.health.amount / m.health.max) * 100),
                        m.index.toString(),
                        teamNames[i],
                        getTeamColor(-i - 1, true),
                        getTeamColor(-i - 1, true),
                        "#FFFFFF",
                        Class.hp.LABEL,
                        false
                    ]
                });
            }
        }
        return list;
    }
    for (const instance of entities.values()) {
        if (
            instance.settings.leaderboardable &&
            instance.settings.drawShape &&
            !instance.incognito &&
            (instance.type === "tank" ||
                instance.killCount.solo ||
                instance.killCount.assists)
        ) {
            list.push(instance);
        }
    }
    return makeLeaderboardList(list);
});
const defaultLeaderboard = new Delta(7, (_) => {
    const list = [];
    for (const instance of entities.values()) {
        if (
            instance.settings.leaderboardable &&
            instance.settings.drawShape &&
            !instance.incognito &&
            instance.type !== "food" &&
            (instance.type === "tank" ||
                instance.killCount.solo ||
                instance.killCount.assists)
        ) {
            list.push(instance);
        }
    }
    return makeLeaderboardList(list);
});
const playerLeaderboard = new Delta(7, (_) => {
    const list = [];
    for (const instance of entities.values()) {
        if (
            instance.isPlayer &&
            !instance.incognito &&
            instance.settings.leaderboardable &&
            instance.settings.drawShape
        ) {
            list.push(instance);
        }
    }
    return makeLeaderboardList(list);
});
const bossLeaderboard = new Delta(7, (_) => {
    const list = [];
    for (const instance of entities.values()) {
        if (
            (instance.isBoss || instance.type == "miniboss") &&
            instance.settings.leaderboardable &&
            instance.settings.drawShape
        ) {
            list.push(instance);
        }
    }
    return makeLeaderboardHPList(list);
});
const subscribers = [];
setInterval(() => {
    minimap.set();
    let leaderboardUpdate;
    let minimapTeamUpdates;
    const minimapUpdate = minimapAll.update();
    const minimapAllTeamsUpdate = minimapAllTeams.update();
    for (const socket of subscribers) {
        minimapTeamUpdates = minimapTeams.update(
            socket.id,
            socket.player.body ? socket.player.body.team : socket.player.team
        );
        if (!socket.status.selectedLeaderboard) {
            socket.status.selectedLeaderboard = "global";
        }
        if (
            !socket.status.hasSpawned ||
            socket.status.selectedLeaderboard == "stop"
        ) {
            continue;
        }
        const sl = socket.status.selectedLeaderboard;
        const getLeaderboard =
            sl == "global"
                ? globalLeaderboard
                : sl == "default"
                    ? defaultLeaderboard
                    : sl == "players"
                        ? playerLeaderboard
                        : sl == "bosses"
                            ? bossLeaderboard
                            : globalLeaderboard;

        leaderboardUpdate = getLeaderboard.update(
            socket.id,
            (Config.groups || (Config.mode == "ffa" && !Config.tag)) &&
            socket.player.body
                ? socket.player.body.id
                : null
        );
        const seesAllTeams =
            socket.status.seesAllTeams ||
            Boolean(socket.player.body?.settings.canSeeInvisible);
        if (seesAllTeams !== socket.status.seesAllTeamsOnMinimap) {
            socket.status.seesAllTeamsOnMinimap = seesAllTeams;
            socket.status.needsNewBroadcast = true;
        }
        const team = seesAllTeams ? minimapAllTeamsUpdate : minimapTeamUpdates;

        // Send the leaderboard tanks' mockups
        if (gameManager.gameHandler.active) {
            for (const e of getLeaderboard.now) {
                this.sendMockup(e.data[1], socket);
            }
        }

        if (socket.status.needsNewBroadcast) {
            socket.talk("RM");
            socket.talk("RL");
            socket.talk(
                "b",
                ...minimapUpdate.reset,
                ...(team ? team.reset : [0, 0]),
                ...(socket.anon ? [0, 0] : leaderboardUpdate.reset)
            );
            socket.status.needsNewBroadcast = false;
        } else {
            socket.talk(
                "b",
                ...minimapUpdate.update,
                ...(team ? team.update : [0, 0]),
                ...(socket.anon ? [0, 0] : leaderboardUpdate.update)
            );
        }
        if (socket.status.forceNewBroadcast) {
            socket.talk("RM");
            socket.talk("RL");
            socket.status.needsNewBroadcast = true;
        }
    }
    minimap.mark();
    const time = performance.now();
    for (const socket of this.clients) {
        if (socket.timeout.check(time)) {
            socket.lastWords("K");
        }
        if (time - socket.status.lastHeartbeat > Config.max_heartbeat_interval) {
            socket.kick("Lost heartbeat.");
        }
    }
}, 250);
const broadcast = {
    add: (socket) => subscribers.push(socket),
    remove: (socket) => {
        const i = subscribers.indexOf(socket);
        if (i !== -1) {
            remove(subscribers, i);
        }
    }
};

export class SocketManager {
    constructor(parent) {
        this.permissionsDict = Object.create(null);
        this.clients = parent.clients;
        this.gamemode = parent.gamemode;
        this.players = [];
        this.disconnections = [];
        this.playersReceived = [];
        this.bans = [];
        // Import permissions
        import("../../permissions.js").then((entries) => {
            for (const entry of entries) {
                if (entry.key != null) {
                    this.permissionsDict[entry.key] = entry;
                }
            }
        });
    }
    broadcast(message) {
        for (let i = 0; i < this.clients.length; i++) {
            this.clients[i].talk("m", Config.popup_message_duration, message);
        }
    }
    broadcastRoom() {
        const data = encodeRoom(gameManager.room.setup, false);
        for (let i = 0; i < this.clients.length; i++) {
            this.clients[i].talk(
                "r",
                gameManager.room.width,
                gameManager.room.height,
                data
            );
        }
    }
    broadcastRoomUpdate(gridX, gridY, color, image) {
        for (let i = 0; i < this.clients.length; i++) {
            this.clients[i].talk("ru", gridX, gridY, color, image ?? false);
        }
    }
    ban(socket, reason) {
        const time = Date.now();
        warn(`${reason || "No reason given."} Temporarily banning.`);

        const s = this.clients.filter((c) => c.ip === socket.ip);

        for (let i = 0; i < s.length; i++) {
            s[i].lastWords("K");
            if (s[i].player && s[i].player.body) {
                s[i].player.body.kill();
                s[i].player.body.destroy();
            }
            if (s[i].readyState === s[i].OPEN) {
                setTimeout(() => {
                    s[i].terminate();
                }, 100);
            }
        }
        bans.push({
            id: Math.random().toString(36).substr(2, 9),
            ip: socket.ip,
            time: time,
            name:
        (socket.player && socket.player.body && socket.player.body.name) ||
        "Unnamed",
            reason: reason
        });
    }
    permaban(socket, reason) {
        const time = Date.now();
        warn(`${reason || "No reason given."} Permanently banning.`);

        const s = this.clients.filter((c) => c.ip === socket.ip);
        for (let i = 0; i < s.length; i++) {
            s[i].lastWords("K");
            if (s[i].player && s[i].player.body) {
                s[i].player.body.kill();
                s[i].player.body.destroy();
            }
            if (s[i].readyState === s[i].OPEN) {
                setTimeout(() => {
                    s[i].terminate();
                }, 100);
            }
        }

        permBans.push({
            ip: socket.ip,
            time: time,
            name:
        (socket.player && socket.player.body && socket.player.body.name) ||
        "Unnamed",
            reason: reason
        });

        fs.writeFileSync(PERMABAN_FILE, JSON.stringify(permBans, null, 2));
    }
    chatLoop() {
    // clean up expired messages
        const now = Date.now();
        for (const i in chats) {
            chats[i].messages = chats[i].messages.filter(
                (chat) => chat.expires > now
            );
        }

        // Send chat messages to everyone
        for (const view of gameManager.views) {
            const nearby = view.getNearby();
            const array = [];
            const viewerChannel = view.socket.status.selectedChannel ?? "global";
            const viewerTeam = view.socket.player?.body?.team;

            for (const entity of nearby.values()) {
                if (
                    entity.settings.fullyInvisible &&
                    entity.alpha <= 0 &&
                    !(
                        view.socket.player.body &&
                        view.socket.player.body.settings.canSeeInvisible
                    )
                ) {
                    continue;
                }
                const id = entity.id;
                if (chats[id]) {
                    array.push({ id: id, messages: [] });
                    const index = array.length - 1;
                    for (const chat of chats[id].messages) {
                        const chatChannel = chat.channel ?? "global";
                        if (chatChannel !== viewerChannel) {
                            continue;
                        }
                        if (chatChannel === "team" && chat.team !== viewerTeam) {
                            continue;
                        }
                        array[index].messages.push({
                            text: chat.message,
                            id: chat.id
                        });
                    }
                }
            }
            if (view.socket.status.disablechat) {
                view.socket.talk(
                    "CHAT_MESSAGE_ENTITY",
                    JSON.stringify(
                        array.map((o) => {
                            return { id: o.id, messages: [] };
                        })
                    )
                );
            } else {
                view.socket.talk("CHAT_MESSAGE_ENTITY", JSON.stringify(array));
            }
        }
    }
    close(socket) {
        socket.closed = true;
        // Figure out who the player was
        const player = socket.player;
        const index = this.players.indexOf(player);
        // Remove it from any group if there was one...
        if (socket.group) {
            gameManager.removeMember(socket);
        }
        // Remove the player if one was created
        if (index != -1) {
            // Kill the body if it exists
            if (player.body != null) {
                if (player.body.underControl) {
                    player.body.giveUp(player);
                }
                if (socket.status.transferred) {
                    player.body.invuln = false;
                    player.body.destroy();
                } else if (player.body.invuln || gameManager.arenaClosed) {
                    // Leave the clan party if clan wars is active
                    if (Config.clan_wars) {
                        Config.clan_wars_ft.remove(player.body);
                    }
                    player.body.invuln = false;
                    player.body.kill();
                    player.body.destroy();
                } else if (!gameManager.arenaClosed) {
                    const timeout = setTimeout(() => {
                        if (player.body != null) {
                            player.body.kill();
                        }
                        remove(
                            this.disconnections,
                            this.disconnections.indexOf(disconnection)
                        );
                    }, 60000);
                    const disconnection = {
                        body: player.body,
                        ip: socket.ip,
                        timeout: timeout
                    };
                    this.disconnections.push(disconnection);
                    player.command.autospin = false;
                    player.body.life();
                }
            }
            // Disconnect everything
            log(
                `[INFO]: ${player.body ? `User ${player.body.name == "" ? "A unnamed player" : player.body.name}` : "A user without an entity"} disconnected!`
            );
            remove(this.players, index);
        } else {
            log("[INFO]: A player disconnected before entering the game!");
        }
        // Free the view
        remove(
            gameManager.views,
            gameManager.views.indexOf(socket.view)
        );
        // Remove the socket
        remove(this.clients, this.clients.indexOf(socket));
        if (
            Config.sandbox &&
            this.clients.length &&
            !this.clients.some((c) => c.status.permissionLevel >= 3)
        ) {
            setPermissionLevel(this.clients[0], 3);
            this.clients[0].talk(
                "m",
                8_000,
                `You have inherited the sandbox. Press ${key("sandbox")} + ¹ or ${key("sandbox")} + ${key("help")} for help.`
            );
        }
        if (!gameManager.parentPort) {
            for (let i = 0; i < servers.length; i++) {
                const server = servers[i];
                if (server.gameManager) {
                    server.players--;
                }
            }
        } else {
            gameManager.parentPort.postMessage([true, this.clients.length]);
        }
        log(
            `[INFO]: The connection has closed. Views: ${gameManager.views.length}. Clients: ${this.clients.length}.`
        );
    }
    incoming(message, socket) {
        socket.status.requests++;
        // Decode it
        const m = protocol.decode(message);
        // Remember who we are
        const player = socket.player;
        // Make sure it looks legit
        if (m === null) {
            socket.kick("Malformed packet.");
            return;
        }
        const packetType = m.shift();
        switch (packetType) {
            case "k":
                {
                    // key verification
                    if (m.length > 2) {
                        socket.kick("Ill-sized key request.");
                        return;
                    }
                    if (socket.status.verified) {
                        socket.kick("Duplicate player spawn attempt.");
                        return;
                    }
                    socket.talk("w", true);
                    if (m.length >= 1) {
                        const key = m[0].toString().trim();
                        socket.permissions = Object.prototype.hasOwnProperty.call(
                            this.permissionsDict,
                            key
                        )
                            ? this.permissionsDict[key]
                            : undefined;
                        if (socket.permissions) {
                            log(`[INFO]: A socket was verified with the token: ${key}`);
                            if (socket.permissions.level >= 1) {
                                socket.status.hasOperator = true;
                            }
                        } else {
                            log(
                                `[WARNING]: A socket failed to verify with the token: ${key}`
                            );
                        }
                        socket.key = key;
                        setPermissionLevel(
                            socket,
                            socket.permissions?.permissionLevel ?? 0
                        );
                    }
                    socket.status.verified = true;
                    if (this.clients.length == 1) {
                        log(`[INFO]: ${this.clients.length} client connected`);
                    } else {
                        log(`[INFO]: ${this.clients.length} clients connected`);
                    }
                }
                break;
            case "s":
                {
                    // spawn request
                    if (socket.status.spawning || !socket.status.deceased) {
                        socket.kick("Trying to spawn while already alive.");
                        return;
                    }
                    socket.status.spawning = true;
                    if (gameManager.private && !socket.permissions) {
                        socket.talk("message", "This server seems to be private."),
                        socket.kick("Tried to join private server without valid token.");
                        return;
                    }
                    if (
                        !gameManager.webProperties.maxPlayers < 1 &&
                        this.clients.length > gameManager.webProperties.maxPlayers
                    ) {
                        socket.talk("message", "This server is full, please rejoin later.");
                        socket.kick("Server full.");
                        return;
                    }
                    const b = bans.find((ban) => ban.ip === socket.ip);
                    if (b) {
                        socket.talk(
                            b.reason === "Ban Hammer" ? "tempModBan" : "temporaryBan"
                        );
                        socket.kick("Temporarily banned player detected!");
                        return;
                    }
                    const permB = permBans.find((bannedIP) => bannedIP.ip === socket.ip);
                    if (permB) {
                        socket.talk("permanentBan");
                        socket.permaban("Permanently banned player detected!");
                        return;
                    }
                    // Get data
                    if (m.length < 4) {
                        socket.kick("Ill-sized spawn request.");
                        return;
                    }
                    let name = m[0];
                    const needsRoom = m[1];
                    const autoLVLup = m[2];
                    let transferbodyID = m[3];
                    const incognitoMode = m[4];
                    if (incognitoMode) {
                        socket.status.incognito = true;
                    } else {
                        socket.status.incognito = false;
                    }
                    if (gameManager.arenaClosed) {
                        if (needsRoom) {
                            socket.talk(
                                "message",
                                "Arena closed. Wait a minute or try another server."
                            );
                            socket.terminate("Bad spawn while arena closed.");
                        } else {
                            socket.talk("m", 5_000, "Arena Closed.");
                        }
                        return;
                    }
                    // Verify it
                    if (typeof name != "string") {
                        socket.kick("Bad spawn request. (name)");
                        return;
                    }
                    if (encodeURI(name).split(/%..|./).length > 48) {
                        socket.kick("Shorten your name!");
                        return;
                    }
                    if (typeof m[1] !== "number") {
                        socket.kick("Bad spawn request. (needsRoom)");
                        return;
                    }
                    if (typeof autoLVLup !== "number") {
                        socket.kick("Bad spawn request. (autoLVLup)");
                        return;
                    }
                    if (typeof incognitoMode !== "number") {
                        socket.kick("Bad spawn request. (incognito)");
                        return;
                    }
                    if (transferbodyID && typeof transferbodyID != "string") {
                        socket.kick("Bad body transfer. (transferbodyID)");
                        return;
                    }
                    if (transferbodyID) {
                        transferbodyID = transferbodyID.replace(name, "");
                    }

                    // Get rid of the banned characters
                    name = name.replace(Config.banned_characters, "");

                    // Give it the room state and move the camera.
                    if (needsRoom) {
                        socket.status.spawning = false;
                        if (Config.hidden) {
                            socket.close();
                            return;
                        } // If the server is hidden then just kick the client.
                        this.newPlayer(socket);
                        socket.talk(
                            "R",
                            gameManager.room.width,
                            gameManager.room.height,
                            encodeRoom(gameManager.room.setup, true),
                            JSON.stringify(serverStartTime),
                            gameManager.roomSpeed,
                            JSON.stringify({
                                active: Config.blackout,
                                color: Config.blackout_fog
                            }),
                            (Config.round_arena ??= false),
                            Config.instant_respawn
                        );
                        return;
                    }
                    const loop = setInterval(() => {
                        // You can put your code here to prevent players from spawning.
                        if (
                            !gameManager.cannotRespawn &&
                            !gameManager.arenaClosed &&
                            socket.status.readyToSpawn &&
                            !socket.closed
                        ) {
                            clearInterval(loop);
                            const epackage = {};
                            epackage.name = name;
                            epackage.autoLVLup = autoLVLup;
                            epackage.transferbodyID = transferbodyID;
                            // Easter eggs
                            epackage.braindamagemode = false;
                            if (
                                Config.brain_damage &&
                                name.toLowerCase().includes("brain damage")
                            ) {
                                epackage.braindamagemode = true;
                            }
                            this.initalizePlayer(epackage, socket);
                            socket.status.spawning = false;
                        }
                    }, 20);
                }
                break;
            case "S":
                {
                    // clock syncing
                    if (m.length !== 1) {
                        socket.kick("Ill-sized sync packet.");
                        return;
                    }
                    // Get data
                    const synctick = m[0];
                    // Verify it
                    if (typeof synctick !== "number") {
                        socket.kick("Weird sync packet.");
                        return;
                    }
                    // Bounce it back
                    socket.talk("S", synctick, time());
                }
                break;
            case "p":
                {
                    // ping
                    if (m.length !== 1) {
                        socket.kick("Ill-sized ping.");
                        return;
                    }
                    // Get data
                    const ping = m[0];
                    // Verify it
                    if (typeof ping !== "number") {
                        socket.kick("Weird ping.");
                        return;
                    }
                    // Pong
                    socket.talk("p", ping.toFixed(1)); // Just pong it right back
                    socket.status.lastHeartbeat = time();
                }
                break;
            case "d":
                {
                    // downlink
                    if (m.length !== 1) {
                        socket.kick("Ill-sized downlink.");
                        return;
                    }
                    // Get data
                    const time = m[0];
                    // Verify data
                    if (typeof time !== "number") {
                        socket.kick("Bad downlink.");
                        return;
                    }
                    // The downlink indicates that the client has received an update and is now ready to receive more.
                    socket.status.receiving = 0;
                    socket.camera.ping = time() - time;
                    socket.camera.lastDowndate = time();
                }
                break;
            case "C":
                {
                    // command packet
                    if (m.length !== 4) {
                        socket.kick("Ill-sized command packet.");
                        return;
                    }
                    // Get data
                    let reverseTank = m[2];
                    const target = {
                        x: m[0],
                        y: m[1]
                    };
                    const commands = m[3];
                    // Verify data
                    if (
                        typeof target.x !== "number" ||
                        typeof target.y !== "number" ||
                        typeof commands !== "number"
                    ) {
                        socket.kick("Weird downlink.");
                        return;
                    }
                    if (commands > 255) {
                        socket.kick("Malformed command packet.");
                        return;
                    }
                    if (player.body == null) {
                        return;
                    }
                    // Put the new target in
                    if (!socket.player.body.eastereggs.braindamage) {
                        player.target = target;
                    }
                    // Reverse the tank's facing if we want.
                    if (
                        Config.reverse_tank_cooldown &&
                        reverseTank !== player.body.reverseTank &&
                        reverseTank !== socket.status.lastReverseTank
                    ) {
                        socket.status.reverseSpam = (socket.status.reverseSpam || 0) + 1;
                        setTimeout(() => socket.status.reverseSpam--, 10_000);
                        if (socket.status.reverseSpam >= 7) {
                            player.body.sendMessage("Please slow down!");
                            reverseTank = player.body.reverseTank;
                        }
                    }
                    socket.status.lastReverseTank = m[2];
                    player.body.reverseTank = reverseTank;
                    // Process the commands
                    if (player.command != null) {
                        player.command.up = commands & 1;
                        player.command.down = (commands & 2) >> 1;
                        player.command.left = (commands & 4) >> 2;
                        player.command.right = (commands & 8) >> 3;
                        player.command.lmb = (commands & 16) >> 4;
                        player.command.mmb = (commands & 32) >> 5;
                        player.command.rmb = (commands & 64) >> 6;
                        if (socket.status.isAFK) {
                            // AFK players may rotate but cannot move or shoot themselves.
                            player.command.up =
                                player.command.down =
                                    player.command.left =
                                        player.command.right =
                                            0;
                            player.command.lmb = player.command.mmb = player.command.rmb = 0;
                        }
                    }
                }
                break;
            case "#":
                {
                    // AFK players cannot use operator actions
                    if (
                        !Config.afk_key_commands &&
                        socket.status.isAFK &&
                        player.body != null
                    ) {
                        player.body.sendMessage(
                            "Exit AFK mode before using operator actions."
                        );
                        return;
                    }
                    try {
                        runKeyCommand(socket, m);
                    } catch (e) {
                        console.error(e);
                    }
                }
                break;
            case "t":
                {
                    // player toggle
                    if (m.length !== 2) {
                        socket.kick("Ill-sized toggle.");
                        return;
                    }
                    // Get data
                    const tog = m[0];
                    // Verify request
                    if (typeof tog !== "number") {
                        socket.kick("Weird toggle.");
                        return;
                    }
                    const sendMessage = m[1];
                    // ...what are we supposed to do?
                    const given = ["autospin", "autofire", "override", "autoalt"][tog];

                    // Kick if it sent us shit.
                    if (!given) {
                        socket.kick("Bad toggle.");
                        return;
                    }
                    // AFK players may only toggle autospin.
                    if (socket.status.isAFK && given !== "autospin") {
                        return;
                    }
                    // Apply a good request.
                    if (player.command != null && player.body != null) {
                        player.command[given] = !player.command[given];
                        // Send a message.
                        if (sendMessage) {
                            player.body.sendMessage(
                                given.charAt(0).toUpperCase() +
                                given.slice(1) +
                                (player.command[given] ? " enabled." : " disabled.")
                            );
                        }
                    }
                }
                break;
            case "U":
                {
                    // upgrade request
                    if (m.length !== 2) {
                        socket.kick("Ill-sized upgrade request.");
                        return;
                    }
                    // Get data
                    const upgrade = m[0];
                    const branchId = m[1];
                    if (player.body == null) {
                        return;
                    }
                    if (upgrade === 0 && branchId === -1) {
                        // If client sends an daily tank request then we execute that
                        if (!Config.daily_tank) {
                            socket.kick("Bad daily tank upgrade request (there is no daily tanks set up)");
                            return;
                        }
                        player.body.upgrade(upgrade, branchId, false, true); // Ask to upgrade (daily tank request)
                        return;
                    }
                    // Verify the request
                    if (
                        typeof upgrade != "number" ||
                        !isFinite(upgrade) ||
                        upgrade < 0 ||
                        typeof branchId != "number" ||
                        !isFinite(branchId) ||
                        branchId < 0
                    ) {
                        socket.kick("Bad upgrade request.");
                        return;
                    }
                    if (upgrade >= player.body.upgrades.length) {
                        return;
                    }
                    // Upgrade it
                    if (player.body != null) {
                        player.body.upgrade(upgrade, branchId); // Ask to upgrade
                    }
                }
                break;
            case "x":
                {
                    // skill upgrade request
                    if (m.length !== 2) {
                        socket.kick("Ill-sized skill request.");
                        return;
                    }
                    const number = m[0];
                    const max = m[1];
                    const stat = [
                        "atk",
                        "hlt",
                        "spd",
                        "str",
                        "pen",
                        "dam",
                        "rld",
                        "mob",
                        "rgn",
                        "shi"
                    ][number];

                    if (typeof number != "number") {
                        socket.kick("Weird stat upgrade request number.");
                        return;
                    }
                    if (typeof max != "number") {
                        socket.kick("Weird stat upgrade request max boolean.");
                        return;
                    }
                    if (max !== 0 && 1 !== max) {
                        socket.kick("invalid upgrade request max boolean.");
                        return;
                    }

                    if (!stat) {
                        socket.kick("Unknown stat upgrade request.");
                        return;
                    }

                    if (player.body != null) {
                        let limit = 256;
                        do {
                            player.body.skillUp(stat);
                        } while (
                            limit-- &&
                            max &&
                            player.body.skill.points &&
                            player.body.skill.amount(stat) < player.body.skill.cap(stat)
                        );
                    }
                }
                break;
            case "L":
                {
                    // level up cheat
                    if (m.length !== 0) {
                        socket.kick("Ill-sized level-up request.");
                        return;
                    }
                    // cheatingbois
                    if (player.body == null || player.body.underControl) {
                        return;
                    }
                    if (
                        player.body.skill.level < Config.level_cap_cheat ||
                        (socket.permissions && socket.permissions.infiniteLevelUp)
                    ) {
                        player.body.skill.score += player.body.skill.levelScore;
                        player.body.skill.maintain();
                        player.body.refreshBodyAttributes();
                    }
                }
                break;
            case "1":
                {
                    //suicide squad
                    if (
                        player.body != null &&
                        !player.body.underControl &&
                        player.body.invuln
                    ) {
                        for (const instance of entities.values()) {
                            if (
                                instance.settings.clearOnMasterUpgrade &&
                                instance.master.id === player.body.id
                            ) {
                                instance.kill();
                            }
                        }
                        player.body.sendMessage("You have self-destructed.");
                        player.body.destroy();
                        if (Config.tag) {
                            Config.tag_data.removeFromTeam(-player.body.team);
                        }
                    }
                }
                break;
            case "H":
                {
                    if (player.body == null) {
                        return;
                    }
                    const ent = [];
                    const body = player.body;
                    for (const e of entities.values()) {
                        if (e.isDominator || e.isMothership || e.isBoss) {
                            ent.push(e);
                        }
                    }
                    body.emit("control", { body });
                    if (body.underControl) {
                        let relinquishedControlMessage = "special tank";
                        if (body.isDominator) {
                            relinquishedControlMessage = "dominator";
                        }
                        if (body.isMothership) {
                            relinquishedControlMessage = "mothership";
                        }
                        if (body.isBoss) {
                            relinquishedControlMessage = "visitor";
                        }
                        player.body.sendMessage(
                            `You have relinquished control of the ${relinquishedControlMessage}.`
                        );
                        body.giveUp(player);
                        return;
                    }
                    if (Config.mothership) {
                        const motherships = ent
                            .map((entry) => {
                                if (
                                    entry.isMothership &&
                                    entry.team === player.body.team &&
                                    !entry.underControl
                                ) {
                                    return entry;
                                }

                                return null;
                            })
                            .filter((instance) => instance);
                        if (!motherships.length) {
                            player.body.sendMessage(
                                "There are no motherships available that are on your team or not already controlled by a player."
                            );
                            return;
                        }
                        const mothership = motherships.shift();
                        mothership.controllers = [];
                        mothership.underControl = true;
                        player.body = mothership;
                        player.body.become(player);
                        body.kill();
                        if (!player.body.dontIncreaseFov) {
                            player.body.FOV += 0.5;
                        }
                        player.body.dontIncreaseFov = true;
                        player.body.skill.points = 0;
                        player.body.refreshBodyAttributes();
                        player.body.name = body.name;
                        player.body.sendMessage("You are now controlling the mothership.");
                        player.body.sendMessage(
                            `Press ${key("ability")} to relinquish control of the mothership.`
                        );
                        if (Config.mothership_time_limit != 0) {
                            if (Config.mothership_time_limit <= 10_000) {
                                if (player.body == null) {
                                    return;
                                }
                                player.body.sendMessage(
                                    `You only have ${Math.floor(Config.mothership_time_limit / 1000)} second${Math.floor(Config.mothership_time_limit / 1000) == 1 ? "" : "s"} in control of the mothership!`
                                );
                                setTimeout(function() {
                                    if (player.body == null) {
                                        return;
                                    }
                                    player.body.sendMessage(
                                        "You have lost control of the mothership."
                                    );
                                    body.giveUp(player, body.isDominator ? "" : undefined);
                                }, Config.mothership_time_limit);
                            } else {
                                setTimeout(function() {
                                    if (player.body == null) {
                                        return;
                                    }
                                    player.body.sendMessage(
                                        "You only have 10 seconds left in control of the mothership!"
                                    );
                                    setTimeout(function() {
                                        if (player.body == null) {
                                            return;
                                        }
                                        player.body.sendMessage(
                                            "You have lost control of the mothership."
                                        );
                                        body.giveUp(player, body.isDominator ? "" : undefined);
                                    }, 10_000);
                                }, Config.mothership_time_limit - 10_000);
                            }
                        }
                    } else if (Config.domination) {
                        const dominators = ent
                            .map((entry) => {
                                if (
                                    entry.isDominator &&
                                    entry.team === player.body.team &&
                                    !entry.underControl
                                ) {
                                    return entry;
                                }

                                return null;
                            })
                            .filter((x) => x);
                        if (!dominators.length) {
                            player.body.sendMessage(
                                "There are no dominators available that are on your team or not already controlled by a player."
                            );
                            return;
                        }
                        const dominator = dominators.shift();
                        dominator.controllers = [];
                        dominator.underControl = true;
                        player.body = dominator;
                        player.body.become(player, true);
                        body.dontSendDeathMessage = true;
                        body.kill();
                        if (!player.body.dontIncreaseFov) {
                            player.body.FOV += 0.5;
                        }
                        player.body.dontIncreaseFov = true;
                        player.body.skill.points = 0;
                        player.body.refreshBodyAttributes();
                        player.body.name = body.name;
                        player.body.sendMessage("You are now controlling the dominator.");
                        player.body.sendMessage(
                            `Press ${key("ability")} to relinquish control of the dominator.`
                        );
                    } else if (Config.boss_control) {
                        const bosses = ent
                            .map((entry) => {
                                if (entry.isBoss && !entry.underControl) {
                                    return entry;
                                }

                                return null;
                            })
                            .filter((instance) => instance);
                        if (!bosses.length) {
                            player.body.sendMessage(
                                "There are no visitors available that are not already controlled by a player."
                            );
                            return;
                        }
                        const boss = bosses.shift();
                        boss.controllers = [];
                        boss.underControl = true;
                        player.body = boss;
                        player.body.become(player);
                        body.kill();
                        if (!player.body.dontIncreaseFov) {
                            player.body.FOV += 0.5;
                        }
                        player.body.dontIncreaseFov = true;
                        player.body.skill.points = 0;
                        player.body.refreshBodyAttributes();
                        player.body.name = body.name;
                        player.body.sendMessage("You are now controlling the visitor.");
                        player.body.sendMessage(
                            `Press ${key("ability")} to relinquish control of the visitor.`
                        );
                    } /* else {
                    player.body.sendMessage("There are no special tanks in this mode that you can control.");
                }*/
                }
                break;
            case "M":
                {
                    if (player.body == null) {
                        return;
                    }
                    let abort;
                    let message = m[0];
                    let original = m[0];

                    if ("string" !== typeof message) {
                        socket.kick("Non-string chat message.");
                        return;
                    }

                    log(`${player.body.name}: ${original}`);

                    if (Config.sanitize_chat_input) {
                        // I thought it should be "§§" but it only works if you do "§§§§"?
                        message = message.replace(/§/g, "§§§§");
                        original = original.replace(/§/g, "§§§§");
                    }

                    if (handleChatCommand(socket, message)) {
                        break;
                    }

                    Events.emit("chatMessage", {
                        gameManager: gameManager,
                        message: original,
                        socket,
                        preventDefault: () => (abort = true),
                        setMessage: (str) => (message = str)
                    });

                    // we are not anti-choice here.
                    if (abort) {
                        break;
                    }

                    if (message !== original) {
                        log(`Filtered message "${original}" changed to "${message}"`);
                    }

                    const id = player.body.id;
                    if (!chats[id]) {
                        chats[id] = {};
                        chats[id].messages = [];
                    }

                    chats[id].messages.unshift({
                        message,
                        channel: socket.status.selectedChannel ?? "global",
                        team: player.body.team,
                        expires: Date.now() + Config.chat_message_duration,
                        id: Entity.chatId++
                    });

                    // do one tick of the chat loop so they don't need to wait 100ms to receive it.
                    this.chatLoop();
                }
                break;
            case "T":
                {
                    // Send the class tree mockups
                    if (player.body && socket.status.lastTank != player.body.index) {
                        socket.status.lastTank = player.body.index;
                        this.sendMockup(player.body.index, socket);
                        const allRoots = [];
                        const rerootUpgradeTree = [];
                        for (const i of player.body.index.split("-")) {
                            const mockup = mockupData.find((o) => o.index === `${i}`);
                            if (mockup.rerootUpgradeTree) {
                                allRoots.push(...mockup.rerootUpgradeTree.split("\\/"));
                            }
                        }
                        for (const root of allRoots) {
                            if (!rerootUpgradeTree.includes(root)) {
                                rerootUpgradeTree.push(root);
                            }
                        }
                        for (const i of rerootUpgradeTree) {
                            const ind = Class[i].index;
                            this.sendMockupUpgrades(ind, socket);
                        }
                    }
                    socket.talk("T");
                }
                break;
            case "DTA":
                {
                    if (!Config.daily_tank) {
                        socket.kick("Bad daily tank ad request");
                        return;
                    }
                    if (
                        player.body &&
                        player.body.skill.level >=
                        Config.tier_multiplier * Config.daily_tank.tier &&
                        Config.daily_tank.ads &&
                        !socket.status.daily_tank_watched_ad
                    ) {
                        const chosenAd = choose(Config.daily_tank.ad_sources);
                        const isImage =
                            chosenAd.file.endsWith(".png") ||
                            chosenAd.file.endsWith(".jpg") ||
                            chosenAd.file.endsWith(".jpeg");
                        socket.talk(
                            "DTA",
                            JSON.stringify({
                                src: chosenAd.file,
                                normalAdSize: chosenAd.use_regular_ad_size ?? true,
                                waitTime: isImage ? chosenAd.image_wait_time : "isVideo"
                            })
                        );
                        if (isImage) {
                            setTimeout(() => {
                                setTimeout(
                                    () => {
                                        socket.status.daily_tank_watched_ad_client = true;
                                    },
                                    `${chosenAd.image_wait_time ?? "3"}000`
                                );
                            }, socket.camera.ping); // make the counter accurate sycned as possible with the client.
                        }
                    }
                }
                break;
            case "DTAD":
                {
                    if (!Config.daily_tank) {
                        socket.kick("Bad daily tank ad request");
                        return;
                    }
                    if (socket.status.daily_tank_watched_ad_client) {
                        socket.status.daily_tank_watched_ad = true;
                        socket.talk("DTAD");
                    }
                }
                break;
            case "DTAST":
                {
                    if (!Config.daily_tank) {
                        socket.kick("Bad daily tank ad request");
                        return;
                    }
                    const time = String(m[0]).split(".")[0];
                    socket.talk("DTAST");
                    setTimeout(() => {
                        setTimeout(() => {
                            socket.status.daily_tank_watched_ad_client = true;
                        }, `${time}000`);
                    }, socket.camera.ping);
                    socket.status.forceNewBroadcast = true;
                }
                break;
            case "NWB":
                {
                    socket.status.forceNewBroadcast = true;
                }
                break;
            case "G":
                {
                    // TODO: Actually make this do something
                    socket.talk(
                        "m",
                        Config.popup_message_duration,
                        "Score saving is WIP."
                    );
                }
                break;
            default:
                {
                    console.log(`Unknown packet type: ${packetType}`);
                }
                break;
        }
    }
    spectateEntity(possible, socket) {
        const entries = [];
        for (const entry of entities.values()) {
            if (possible.includes("arenaCloser") && entry.isArenaCloser) {
                entries.push(entry);
            }
            if (possible.includes("players") && entry.isPlayer) {
                entries.push(entry);
            }
            if (possible.includes("bots") && entry.isBot) {
                entries.push(entry);
            }
        }
        if (!entries.length) {
            return;
        }
        let entity;
        do {
            entity = choose(entries);
        } while (entity === socket.spectateEntity && entries.length > 1);
        socket.spectateEntity = entity;
    }
    traffic(socket) {
        let strikes = 0;
        // This function wiSl be called in the slow loop
        return () => {
            // Kick if it's d/c'd
            if (
                time() - socket.status.lastHeartbeat >
                Config.max_heartbeat_interval
            ) {
                socket.kick("Heartbeat lost.");
                return;
            }
            // Add a strike if there's more than 50 requests in a second
            if (socket.status.requests > 50) {
                strikes++;
            } else {
                strikes = 0;
            }
            // Kick if we've had 3 violations in a row
            if (strikes > 3) {
                socket.kick("Socket traffic volume violation!");
                return;
            }
            // Reset the requests
            socket.status.requests = 0;
        };
    }
    floppy(value = null) {
        let flagged = true;
        return {
            // The update method
            update: (newValue) => {
                let eh = false;
                if (value == null) {
                    eh = true;
                } else {
                    if (typeof newValue != typeof value) {
                        eh = true;
                    }
                    // Decide what to do based on what type it is
                    switch (typeof newValue) {
                        case "number":
                        case "string":
                            if (newValue !== value) {
                                eh = true;
                            }
                            break;
                        case "object":
                            if (!Array.isArray(newValue)) {
                                error(newValue);
                                throw new Error("Unsupported type for a floppyvar!");
                            }
                            if (newValue.length !== value.length) {
                                eh = true;
                            } else {
                                for (let i = 0, len = newValue.length; i < len; i++) {
                                    if (newValue[i] !== value[i]) {
                                        eh = true;
                                    }
                                }
                            }
                            break;
                        default:
                            error(newValue);
                            throw new Error("Unsupported type for a floppyvar!");
                    }
                }
                // Update if neeeded
                if (eh) {
                    flagged = true;
                    value = newValue;
                }
            },
            // The return method
            publish: () => {
                if (flagged && value != null) {
                    flagged = false;
                    return value;
                }

                return null;
            }
        };
    }
    container(player) {
        let out = [];
        const vars = [];
        const skills = player.body.skill;
        const statnames = [
            "atk",
            "hlt",
            "spd",
            "str",
            "pen",
            "dam",
            "rld",
            "mob",
            "rgn",
            "shi"
        ];
        // Load everything (b/c I'm too lazy to do it manually)
        for (let i = 0; i < statnames.length; i++) {
            vars.push(this.floppy());
            vars.push(this.floppy());
            vars.push(this.floppy());
        }
        return {
            update: () => {
                let needsupdate = false;
                let i = 0;
                // Update the things
                for (let j = 0; j < statnames.length; j++) {
                    const a = statnames[j];
                    vars[i++].update(skills.title(a));
                    vars[i++].update(skills.cap(a));
                    vars[i++].update(skills.cap(a, true));
                }
                /* This is a for and not a find because we need
                * each floppy cyles or if there's multiple changes
                * (there will be), we'll end up pushing a bunch of
                * excessive updates long after the first and only
                * needed one as it slowly hits each updated value
                */
                for (let j = 0; j < vars.length; j++) {
                    if (vars[j].publish() != null) {
                        needsupdate = true;
                    }
                }
                if (needsupdate) {
                    // Update everything
                    for (let j = 0; j < statnames.length; j++) {
                        const a = statnames[j];
                        out.push(skills.title(a));
                        out.push(skills.cap(a));
                        out.push(skills.cap(a, true));
                    }
                }
            },
            /* The reason these are separate is that if we
             * can only update when the body exists, we might have
             * a situation where we update, and it's non-trivial
             * so we need to publish but then the body dies and so
             * we're forever sending repeated data when we don't
             * need to. This way we can flag it as already sent
             * regardless of if we had an update cycle.
             */
            publish: () => {
                if (out.length) {
                    const o = out;
                    out = [];
                    return o;
                }

                return null;
            }
        };
    }
    getstuff(s) {
        let val = "";
        //these have to be in reverse order
        val += s.amount("shi").toString(16).padStart(2, "0");
        val += s.amount("rgn").toString(16).padStart(2, "0");
        val += s.amount("mob").toString(16).padStart(2, "0");
        val += s.amount("rld").toString(16).padStart(2, "0");
        val += s.amount("dam").toString(16).padStart(2, "0");
        val += s.amount("pen").toString(16).padStart(2, "0");
        val += s.amount("str").toString(16).padStart(2, "0");
        val += s.amount("spd").toString(16).padStart(2, "0");
        val += s.amount("hlt").toString(16).padStart(2, "0");
        val += s.amount("atk").toString(16).padStart(2, "0");
        return val;
    }
    update(gui) {
        const b = gui.master.body;
        // We can't run if we don't have a body to look at
        if (!b) {
            return;
        }
        gui.bodyid = b.id;
        let dailyTank = null;
        // Update most things
        gui.fps.update(
            Math.min(1, (speedcheckloop.fps / gameManager.roomSpeed / 1000) * 30)
        );
        gui.color.update(gui.master.teamColor);
        gui.label.update(b.index);
        gui.score.update(
            JSON.stringify([
                b.skill.score,
                b.killCount.solo,
                b.killCount.assists,
                b.killCount.bosses
            ])
        );
        gui.points.update(b.skill.points);
        // Update the upgrades
        if (!b.upgradePending) {
            const upgrades = [];
            const skippedUpgrades = [0];
            for (let i = 0; i < b.upgrades.length; i++) {
                const upgrade = b.upgrades[i];
                if (b.skill.level >= b.upgrades[i].level) {
                    upgrades.push(
                        `${upgrade.branch.toString()}_${upgrade.branchLabel}_${upgrade.index}`
                    );
                } else {
                    if (upgrade.branch >= skippedUpgrades.length) {
                        skippedUpgrades[upgrade.branch] = 1;
                    } else {
                        skippedUpgrades[skippedUpgrades.length - 1]++;
                    }
                }
            }
            b.skippedUpgrades = skippedUpgrades;
            gui.upgrades.update(upgrades);
        } else {
            gui.upgrades.update([]);
        }
        // Update daily tank
        if (Config.daily_tank) {
            if (
                b.skill.level >= Config.tier_multiplier * Config.daily_tank.tier &&
                b.defs.includes(Config.spawn_class)
            ) {
                dailyTank = Config.daily_tank_INDEX;
            }
            gui.dailyTank.update(
                JSON.stringify([
                    dailyTank,
                    Config.daily_tank.ads && !b.socket.status.daily_tank_watched_ad
                        ? true
                        : false
                ])
            );
        } else {
            gui.dailyTank.update(JSON.stringify([false]));
        }
        // Update the stats and skills
        gui.stats.update();
        gui.skills.update(this.getstuff(b.skill));
        // Update physics
        gui.accel.update(b.acceleration);
        gui.topspeed.update(b.topSpeed);
        // Update other
        gui.root.update(b.rerootUpgradeTree);
        gui.class.update(b.label);
        gui.visibleName.update(b.settings.canSeeInvisible ? 1 : 0);
    }
    publish(gui) {
        const o = {
            fps: gui.fps.publish(),
            label: gui.label.publish(),
            score: gui.score.publish(),
            points: gui.points.publish(),
            upgrades: gui.upgrades.publish(),
            color: gui.color.publish(),
            statsdata: gui.stats.publish(),
            skills: gui.skills.publish(),
            accel: gui.accel.publish(),
            top: gui.topspeed.publish(),
            root: gui.root.publish(),
            class: gui.class.publish(),
            visibleName: gui.visibleName.publish(),
            dailyTank: gui.dailyTank.publish()
        };
            // Encode which we'll be updating and capture those values only
        const oo = [0];
        if (o.fps != null) {
            oo[0] += 0x0001;
            oo.push(o.fps || 1);
        }
        if (o.label != null) {
            oo[0] += 0x0002;
            oo.push(o.label);
            oo.push(o.color || gui.master.teamColor);
            oo.push(gui.bodyid);
        }
        if (o.score != null) {
            oo[0] += 0x0004;
            oo.push(o.score);
        }
        if (o.points != null) {
            oo[0] += 0x0008;
            oo.push(o.points);
        }
        if (o.upgrades != null) {
            oo[0] += 0x0010;
            oo.push(o.upgrades.length, ...o.upgrades);
        }
        if (o.statsdata != null) {
            oo[0] += 0x0020;
            oo.push(...o.statsdata);
        }
        if (o.skills != null) {
            oo[0] += 0x0040;
            oo.push(o.skills);
        }
        if (o.accel != null) {
            oo[0] += 0x0080;
            oo.push(o.accel);
        }
        if (o.top != null) {
            oo[0] += 0x0100;
            oo.push(o.top);
        }
        if (o.root != null) {
            oo[0] += 0x0200;
            oo.push(o.root);
        }
        if (o.class != null) {
            oo[0] += 0x0400;
            oo.push(o.class);
        }
        if (o.visibleName != null) {
            oo[0] += 0x0800;
            oo.push(o.visibleName);
        }
        if (o.dailyTank != null) {
            oo[0] += 0x1000;
            oo.push(o.dailyTank);
        }
        // Output it
        return oo;
    }

    newgui = (player) => {
    // This is the protected gui data
        const gui = {
            master: player,
            fps: this.floppy(),
            label: this.floppy(),
            score: this.floppy(),
            points: this.floppy(),
            upgrades: this.floppy(),
            color: this.floppy(),
            skills: this.floppy(),
            topspeed: this.floppy(),
            accel: this.floppy(),
            stats: this.container(player),
            bodyid: -1,
            root: this.floppy(),
            class: this.floppy(),
            visibleName: this.floppy(),
            dailyTank: this.floppy()
        };
        // This is the gui itself
        return {
            update: () => this.update(gui),
            publish: () => this.publish(gui)
        };
    };

    initalizePlayer(epackage, socket) {
        const name = epackage.name;
        const autoLVLup = epackage.autoLVLup;
        const transferbodyID = epackage.transferbodyID;
        const eastereggs = {
            braindamage: epackage.braindamagemode
        };
        // Bring to life
        socket.status.deceased = false;
        if (Config.sandbox && !socket.status.hasSpawned) {
            if (!this.players.length) {
                if (socket.status.permissionLevel < 3) {
                    setPermissionLevel(socket, 3);
                }
                socket.talk(
                    "m",
                    8_000,
                    `You have created a new sandbox. Press ${key("sandbox")} + ¹ or ${key("sandbox")} + ${key("help")} for help.`
                );
            } else {
                socket.talk("m", 8_000, "You have joined a sandbox.");
            }
        }
        // Define the player.
        if (this.players.indexOf(socket.player) != -1) {
            remove(this.players, this.players.indexOf(socket.player));
        }
        // Free the old view
        if (gameManager.views.indexOf(socket.view) != -1) {
            remove(
                gameManager.views,
                gameManager.views.indexOf(socket.view)
            );
            socket.makeView();
        }

        let spawn = true;

        if (transferbodyID) {
            const bodyInfo = travellingPlayers.find(
                (i) => i.id === transferbodyID
            );
            if (bodyInfo) {
                spawn = false;
                socket.player = socket.spawn(name);
                socket.player.body.importBody(bodyInfo);
                remove(
                    travellingPlayers,
                    travellingPlayers.indexOf(bodyInfo)
                );
            }
        }
        if (spawn) {
            socket.player = socket.spawn(name);
            setTimeout(() => {
                // Give the entity a small time to prepare.
                // Trigger easter eggs if needed.
                if (!socket.player) {
                    return;
                }
                if (eastereggs.braindamage) {
                    socket.player.body.orginFov = socket.player.body.FOV;
                    socket.player.body.eastereggs.braindamage = true;
                    const braindamageloop = setInterval(() => {
                        if (socket.player.body == null) {
                            clearInterval(braindamageloop);
                            return;
                        }
                        socket.player.body.facing = randomAngle();
                        const stressFov = 0.5 + Math.floor(Math.random() * 2);
                        socket.player.body.FOV = stressFov * socket.player.body.orginFov;
                    }, 20);
                }
            }, 100);
            if (autoLVLup) {
                if (!socket.player.body) {
                    return;
                }
                while (socket.player.body.skill.level < Config.level_cap_cheat) {
                    socket.player.body.skill.score += socket.player.body.skill.levelScore;
                    socket.player.body.skill.maintain();
                    socket.player.body.refreshBodyAttributes();
                }
            } else {
                socket.talk(
                    "m",
                    5_000,
                    "You have auto-level up disabled. Enable auto-level up in the options menu to get level 45."
                );
            }
        }
        // Log it
        log(
            `[INFO]: ${name == "" ? "An unnamed player" : name} has spawned into the game on team ${socket.player.body.team}! Players: ${this.players.length}`
        );
        // Stop the timeout
        socket.timeout.stop();
    }
    newPlayer(socket) {
        const { player, loc } = this.getSpawnLocation(socket.rememberedTeam);
        // Save the the player (temporaily as we are still connecting.)
        player.socket = socket;
        // Focus on the new location
        socket.camera.x = loc.x;
        socket.camera.y = loc.y;
        socket.camera.fov = 2000;
        socket.view.gazeUpon(true); // Do one tick so the camera can update.
        socket.rememberedTeam = player.team; // Save team
        socket.player.loc = loc;
    }
    getSpawnLocation(rememberedTeam, name) {
        const player = {};
        let loc = gameManager.spawnPoint;
        player.team = rememberedTeam;
        if (Config.clan_wars && name) {
            Config.clan_wars_ft.add(name);
            return {
                player: Config.clan_wars_ft.getPlayerInfo(name),
                loc: Config.clan_wars_ft.getSpawn(name)
            };
        }
        if (Config.mode == "tdm" || Config.tag) {
            const team = getWeakestTeam(gameManager);
            // Choose from one of the least ones
            if (
                player.team == null ||
                (player.team !== team && defeatedTeams.includes(player.team))
            ) {
                player.team = team;
            }
        }
        if (!gameManager.spawnPoint) {
            loc = getSpawnableArea(player.team, gameManager);
        }
        return { player, loc };
    }
    spawn = (socket, name) => {
        const spawnLocation = this.getSpawnLocation(socket.rememberedTeam, name);
        const player = spawnLocation.player;
        let loc = spawnLocation.loc;
        if (socket.player.loc && !gameManager.spawnPoint && !Config.clan_wars) {
            loc = socket.player.loc;
        }
        // Create and bind a body for the player host
        let body;
        const filter = this.disconnections.filter(
            (r) => r.ip === socket.ip && r.body && !r.body.isDead()
        );
        if (filter.length) {
            const recover = filter[0];
            remove(this.disconnections, this.disconnections.indexOf(recover));
            clearTimeout(recover.timeout);
            body = recover.body;
            remove(
                body.controllers,
                body.controllers.indexOf(
                    body.controllers.find((rer) => rer instanceof ioTypes.listenToPlayer)
                )
            );
            body.become(player);
            player.team = body.team;
            socket.rememberedTeam = body.team;
        } else {
            body = new Entity(loc);
            body.protect();
            body.isPlayer = true;
            body.define(socket.permissions?.spawnAs || Config.spawn_class);
            body.name = name;
            body.incognito = socket.status.incognito ?? false;
            if (socket.permissions && socket.permissions.nameColor) {
                body.nameColor = socket.permissions.nameColor;
                socket.talk("z", body.nameColor);
            }
            body.become(player); // become it so it can speak and listen.
            socket.spectateEntity = null; // Dont break the camera.
            body.invuln = true;
        }
        player.body = body;
        body.socket = socket;
        body.hasOperator = socket.status.hasOperator;
        // socket talk thing lets client know to show the mobile sandbox cmd board
        socket.talk("Op", body.hasOperator);
        socket.status.daily_tank_watched_ad = false;
        socket.status.daily_tank_watched_ad_client = false;
        // Decide how to color and team the body
        if (!filter.length) {
            switch (Config.mode) {
                case "tdm":
                    {
                        body.team = player.team;
                        body.color.base = getTeamColor(player.body.team);
                        socket.rememberedTeam = body.team;
                    }
                    break;
                case "tag":
                    {
                        body.team = player.team;
                        body.color.base = getTeamColor(player.body.team);
                        socket.rememberedTeam = body.team;
                        Config.tag_data.addPlayer(body);
                    }
                    break;
                case "clan":
                    {
                        body.team = player.team;
                        body.originalName = body.name;
                        body.clan = player.clan;
                        body.color.base = getTeamColor(TEAM_RED);
                        socket.rememberedTeam = body.team;
                        Config.clan_wars_ft.add(name, body);
                        if (!body.clan) {
                            const loop = setInterval(() => {
                                for (const e of Config.clan_wars_ft.getClans()) {
                                    if (
                                        body.team !== e.team ||
                                        body.team !== -101 ||
                                        body.team !== -1 ||
                                        body.team !== -2 ||
                                        body.team !== -3 ||
                                        body.team !== -4
                                    ) {
                                        clearInterval(loop);
                                    } else {
                                        body.team = getRandomTeam();
                                    }
                                }
                            });
                        }
                    }
                    break;
                default: {
                    const team = filter.length ? player.team : getRandomTeam();
                    body.team = team;
                    body.color.base = Config.random_body_colors
                        ? choose([
                            0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17
                        ])
                        : getTeamColor(TEAM_RED);
                    const loop = setInterval(() => {
                        for (const e of entities.values()) {
                            if (
                                body.team !== e.team ||
                                body.team !== -101 ||
                                body.team !== -1 ||
                                body.team !== -2 ||
                                body.team !== -3 ||
                                body.team !== -4
                            ) {
                                clearInterval(loop);
                            } else {
                                body.team = team;
                            }
                        }
                    });
                }
            }
        }
        this.preparePlayer(socket, player, body);
        return player;
    };

    preparePlayer(socket, player, body, doNotTakeAction = {}) {
    // Decide what to do about colors when sending updates and stuff
        player.teamColor = new Color(
            !Config.random_body_colors &&
            (Config.groups ||
                Config.mode == "ffa" ||
                (Config.mode == "clan" && !Config.tag))
                ? 10
                : getTeamColor(body.team)
        ).compiled; // blue
        // Set up the targeting structure
        player.target = { x: 0, y: 0 };
        // Set up the command structure
        player.command = {
            up: false,
            down: false,
            left: false,
            right: false,
            lmb: false,
            mmb: false,
            rmb: false,
            autofire: false,
            autospin: false,
            override: false,
            autoalt: false,
            spinlock: false
        };
        // Set up the recording commands
        if (!doNotTakeAction.dontOverrideRecords) {
            const begin = time();
            player.records = () => [
                player.body.skill.score,
                Math.floor((time() - begin) / 1000),
                Config.respawn_delay,
                player.body.killCount.solo,
                player.body.killCount.assists,
                player.body.killCount.bosses,
                player.body.killCount.polygons,
                player.body.killCount.killers.length,
                ...player.body.killCount.killers
            ];
        }
        // Set up the player's gui
        player.gui = this.newgui(player);
        // Save the the player
        player.socket = socket;
        this.players.push(player);
        // Focus on the new player
        socket.camera.x = body.x;
        socket.camera.y = body.y;
        socket.camera.fov = 2000;
        // Mark it as spawned
        socket.status.hasSpawned = true;

        //send the welcome message
        if (Config.spawn_message) {
            if (Config.tartarus) {
                body.sendMessage(
                    "You have been warped to Tartarus.\nYou will receive your divine punishment soon!"
                );
            } else {
                body.sendMessage("You have spawned! Welcome to the game.");
                body.sendMessage("You will be invulnerable until you move or shoot.");
            }
            if (Config.dev_build) {
                socket.talk(
                    "m",
                    60_000,
                    "This server is running a development build of Open Source Arras. Please report any bugs you encounter!"
                );
            }
        }
        // Move the client camera
        socket.talk("c", socket.camera.x, socket.camera.y, socket.camera.fov);
        // Mark it so the server gives broadcast.
        socket.status.readyToBroadcast = true;
    }
    flatten(data) {
        for (const k of [
            "x",
            "y",
            "vx",
            "vy",
            "size",
            "realSize",
            "facing",
            "vfacing"
        ]) {
            if (typeof data[k] === "number") {
                data[k] = Math.fround(data[k]);
            }
        }
        const output = [data.type]; // We will remove the first entry in the persepective method
        if (data.type & 0x01) {
            output.push(
                /*  1 */ data.facing,
                /*  2 */ data.layer,
                /*  3 */ numIndex(data.index),
                /*  4 */ data.color,
                /*  5 */ data.size,
                /*  6 */ data.realSize,
                /*  7 */ data.sizeFactor,
                /*  8 */ data.angle,
                /*  9 */ data.direction,
                /* 10 */ data.offset,
                /* 11 */ data.mirrorMasterAngle
            );
        } else if (data.type & 0x10) {
            output.push(
                /*  1 */ data.id,
                /*  2 */ numIndex(data.index),
                /*  3 */ data.x,
                /*  4 */ data.y,
                /*  5 */ data.vx,
                /*  6 */ data.vy,
                /*  7 */ data.size,
                /*  8 */ data.facing,
                /*  9 */ data.vfacing,
                /* 11 */ data.layer,
                /* 12 */ data.color,
                /* 14 */ Math.ceil(65535 * data.health),
                /* 15 */ Math.round(65535 * data.shield),
                /* 16 */ Math.round(255 * data.alpha),
                /* 17 */ data.hit
            );
        } else {
            output.push(
                /*  1 */ data.id,
                /*  2 */ numIndex(data.index),
                /*  3 */ data.x,
                /*  4 */ data.y,
                /*  5 */ data.vx,
                /*  6 */ data.vy,
                /*  7 */ data.size,
                /*  8 */ data.facing,
                /*  9 */ data.vfacing,
                /* 10 */ data.twiggle,
                /* 11 */ data.layer,
                /* 12 */ data.color,
                /* 14 */ data.borderless,
                /* 15 */ data.drawFill,
                /* 16 */ data.invuln,
                /* 17 */ Math.ceil(65535 * data.health),
                /* 18 */ Math.round(65535 * data.shield),
                /* 19 */ Math.round(255 * data.alpha),
                /* 20 */ data.hit
            );
            if (data.type & 0x04) {
                output.push(/* 17 */ data.name, /* 18 */ data.score);
            }
        }
        // Add the gun data to the array
        output.push(data.guns.length);
        for (let i = 0; i < data.guns.length; i++) {
            for (const k in data.guns[i]) {
                output.push(data.guns[i][k]);
            }
        }
        // For each turret, add their own output
        output.push(data.turrets.length);
        for (let i = 0; i < data.turrets.length; i++) {
            output.push(...this.flatten(data.turrets[i]));
        }
        // Return it
        return output;
    }
    // Builds the created/changed/removed sections of a "u" packet for a view.
    // `sent` holds the last flattened record sent for each entity id.
    buildEntityDelta(msg, visible, sent) {
        const created = this.dCreated || (this.dCreated = []);
        const changed = this.dChanged || (this.dChanged = []);
        const removed = this.dRemoved || (this.dRemoved = []);
        const seen = this.dSeen || (this.dSeen = new Set());
        created.length = 0;
        changed.length = 0;
        removed.length = 0;
        seen.clear();
        let changedCount = 0;

        for (let i = 0; i < visible.length; i++) {
            const data = visible[i];
            // Top level turrets/props carry no id, always send them in full.
            if (data[0] & 0x01) {
                created.push(data);
                continue;
            }
            const id = data[1];
            seen.add(id);
            const prev = sent.get(id);
            if (prev === undefined || prev[0] !== data[0] || prev[2] !== data[2]) {
                // New entity, or its class changed: send it whole.
                created.push(data);
                sent.set(id, data.slice());
            } else if (this.diffEntity(prev, data, changed)) {
                changedCount++;
                sent.set(id, data.slice());
            }
        }
        // Anything we sent before and no longer see is gone from this view.
        for (const id of sent.keys()) {
            if (!seen.has(id)) {
                removed.push(id);
            }
        }
        for (let i = 0; i < removed.length; i++) {
            sent.delete(removed[i]);
        }

        msg.push(created.length);
        for (let i = 0; i < created.length; i++) {
            const data = created[i];
            for (let j = 0; j < data.length; j++) {
                msg.push(data[j]);
            }
        }
        msg.push(changedCount);
        for (let i = 0; i < changed.length; i++) {
            msg.push(changed[i]);
        }
        msg.push(removed.length);
        for (let i = 0; i < removed.length; i++) {
            msg.push(removed[i]);
        }
    }
    // Compares two flattened records and appends `id, mask, values` to `out`
    // when anything tracked changed. Returns whether a record was appended.
    diffEntity(prev, now, out) {
        const type = now[0];
        const limited = (type & 0x10) !== 0;
        let mask = 0;
        if (prev[3] !== now[3] || prev[4] !== now[4]) {
            mask |= 0x0001;
        }
        if (prev[5] !== now[5] || prev[6] !== now[6]) {
            mask |= 0x0002;
        }
        if (prev[7] !== now[7]) {
            mask |= 0x0004;
        }
        const stopped = Math.abs(now[5]) + Math.abs(now[6]) <= 1;
        if (prev[8] !== now[8] || (!stopped && prev[9] !== now[9])) {
            mask |= 0x0008;
        }
        if (limited) {
            if (prev[12] !== now[12] || prev[13] !== now[13]) {
                mask |= 0x0010;
            }
            if (prev[14] !== now[14]) {
                mask |= 0x0020;
            }
            if (prev[11] !== now[11]) {
                mask |= 0x0080;
            }
            if (prev[10] !== now[10]) {
                mask |= 0x0400;
            }
            if (prev[15] !== now[15]) {
                mask |= 0x2000;
            }
        } else {
            if (prev[16] !== now[16] || prev[17] !== now[17]) {
                mask |= 0x0010;
            }
            if (prev[18] !== now[18]) {
                mask |= 0x0020;
            }
            if (
                prev[10] !== now[10] ||
                prev[13] !== now[13] ||
                prev[14] !== now[14] ||
                prev[15] !== now[15]
            ) {
                mask |= 0x0040;
            }
            if (prev[12] !== now[12]) {
                mask |= 0x0080;
            }
            if (prev[11] !== now[11]) {
                mask |= 0x0400;
            }
            if (prev[19] !== now[19]) {
                mask |= 0x2000;
            }
            if (type & 0x04) {
                if (prev[20] !== now[20]) {
                    mask |= 0x0100;
                }
                if (prev[21] !== now[21]) {
                    mask |= 0x0200;
                }
            }
        }
        // Guns come next. Only send the fields that actually changed per gun.
        const gunStart = limited ? 16 : type & 0x04 ? 22 : 20;
        const gunLen = now[gunStart];
        const countChanged = prev[gunStart] !== gunLen;
        let anyGunChanged = countChanged;
        if (!anyGunChanged) {
            for (let g = 0; g < gunLen; g++) {
                const off = gunStart + 1 + g * GUN_PHOTO_FIELDS;
                for (let f = 0; f < GUN_PHOTO_FIELDS; f++) {
                    if (prev[off + f] !== now[off + f]) {
                        anyGunChanged = true;
                        break;
                    }
                }
                if (anyGunChanged) {
                    break;
                }
            }
        }
        if (anyGunChanged) {
            mask |= 0x0800;
        }
        // Turret records are inlined into the tail, so the whole tail is the block.
        const turretStart = gunStart + 1 + gunLen * GUN_PHOTO_FIELDS;
        const turretsChanged =
            prev.length !== now.length ||
            prev[turretStart] !== now[turretStart] ||
            !this.sameRange(prev, now, turretStart + 1, now.length);
        if (turretsChanged) {
            mask |= 0x1000;
        }
        if (mask === 0) {
            return false;
        }

        out.push(now[1], mask);
        if (mask & 0x0001) {
            out.push(now[3], now[4]);
        }
        if (mask & 0x0002) {
            out.push(now[5], now[6]);
        }
        if (mask & 0x0004) {
            out.push(now[7]);
        }
        if (mask & 0x0008) {
            out.push(now[8], now[9]);
        }
        if (mask & 0x0010) {
            out.push(limited ? now[12] : now[16], limited ? now[13] : now[17]);
        }
        if (mask & 0x0020) {
            out.push(limited ? now[14] : now[18]);
        }
        if (mask & 0x0040) {
            out.push(
                (now[10] ? 1 : 0) |
                (now[15] ? 2 : 0) |
                (now[13] ? 4 : 0) |
                (now[14] ? 8 : 0)
            );
        }
        if (mask & 0x0080) {
            out.push(limited ? now[11] : now[12]);
        }
        if (mask & 0x0100) {
            out.push(now[20]);
        }
        if (mask & 0x0200) {
            out.push(now[21]);
        }
        if (mask & 0x0400) {
            out.push(limited ? now[10] : now[11]);
        }
        if (mask & 0x0800) {
            out.push(gunLen);
            for (let g = 0; g < gunLen; g++) {
                const off = gunStart + 1 + g * GUN_PHOTO_FIELDS;
                let gunMask = 0;
                if (countChanged || g >= prev[gunStart]) {
                    gunMask = (1 << GUN_PHOTO_FIELDS) - 1;
                } else {
                    for (let f = 0; f < GUN_PHOTO_FIELDS; f++) {
                        if (prev[off + f] !== now[off + f]) {
                            gunMask |= 1 << f;
                        }
                    }
                    if (gunMask & 1) {
                        gunMask |= 1 << 1;
                    }
                }
                out.push(gunMask);
                for (let f = 0; f < GUN_PHOTO_FIELDS; f++) {
                    if (gunMask & (1 << f)) {
                        out.push(now[off + f]);
                    }
                }
            }
        }
        if (mask & 0x1000) {
            const count = now[turretStart];
            out.push(count);
            if (prev[turretStart] !== count) {
                // Turret layout changed: resend every turret in full.
                for (let k = 0, q = turretStart + 1; k < count; k++) {
                    const end = this.recordEnd(now, q);
                    out.push(2);
                    for (let j = q; j < end; j++) {
                        out.push(now[j]);
                    }
                    q = end;
                }
            } else {
                // Same layout: skip identical turrets, send only a new facing
                // for turrets that merely rotated, full records for the rest.
                const prevTurretStart =
                    gunStart + 1 + prev[gunStart] * GUN_PHOTO_FIELDS;
                let p = prevTurretStart + 1;
                let q = turretStart + 1;
                for (let k = 0; k < count; k++) {
                    const pe = this.recordEnd(prev, p);
                    const qe = this.recordEnd(now, q);
                    if (qe - q === pe - p && this.spansEqual(prev, p, now, q, qe - q)) {
                        out.push(0);
                    } else if (
                        now[q] & 0x01 &&
                        qe - q === pe - p &&
                        prev[p] === now[q] &&
                        this.spansEqual(prev, p + 2, now, q + 2, qe - q - 2)
                    ) {
                        out.push(1, now[q + 1]);
                    } else {
                        out.push(2);
                        for (let j = q; j < qe; j++) {
                            out.push(now[j]);
                        }
                    }
                    p = pe;
                    q = qe;
                }
            }
        }
        if (mask & 0x2000) {
            out.push(limited ? now[15] : now[19]);
        }
        return true;
    }
    // True when every value in `[from, to)` is identical between the two records.
    sameRange(a, b, from, to) {
        for (let i = from; i < to; i++) {
            if (a[i] !== b[i]) {
                return false;
            }
        }
        return true;
    }
    // End offset (exclusive) of one flattened record starting at `from`:
    // type + fields + guns + nested turrets, mirroring flatten().
    recordEnd(a, from) {
        let i = from + 1;
        const type = a[from];
        i += type & 0x01 ? 11 : type & 0x10 ? 15 : 19 + (type & 0x04 ? 2 : 0);
        i += 1 + a[i] * GUN_PHOTO_FIELDS;
        const turrets = a[i++];
        for (let k = 0; k < turrets; k++) {
            i = this.recordEnd(a, i);
        }
        return i;
    }
    // True when prev[p..p+len) and now[q..q+len) hold identical values.
    spansEqual(prev, p, now, q, len) {
        for (let j = 0; j < len; j++) {
            if (prev[p + j] !== now[q + j]) {
                return false;
            }
        }
        return true;
    }
    getInvisEntityAlpha(player, other, canSeeInvisible = false) {
        let alpha;
        if (player.body.id === other.master.id) {
            alpha = other.alpha ? other.alpha * 0.75 + 0.25 : 0.25;
        } else {
            if (canSeeInvisible) {
                alpha = other.alpha ? other.alpha * 0.55 + 0.45 : 0.45;
            } else if (!other.settings.fullyInvisible) {
                const range = 300;
                const dist = Math.sqrt(
                    (player.body.x - other.x) ** 2 + (player.body.y - other.y) ** 2
                );
                if (dist >= range) {
                    alpha = other.alpha;
                } else {
                    const rangeAlpha = 1 - dist / range;
                    alpha = other.alpha
                        ? other.alpha + rangeAlpha * 0.45
                        : rangeAlpha * 0.45;
                }
            } else {
                alpha = other.alpha;
            }
        }
        return alpha;
    }
    perspective(e, player, data) {
        if (player.body != null) {
            if (e.alpha < 1 && !e.limited && !player.body.settings.canSeeInvisible) {
                data[18] = qfrac(this.getInvisEntityAlpha(player, e));
            }
            if (player.body.id === e.master.id) {
                data = data.slice(); // So we don't mess up references to the original
                // Set the proper color if it's on our team and decide what to do about colors when sending updates and stuff
                player.teamColor = new Color(
                    !Config.random_body_colors &&
                    (Config.groups ||
                        Config.mode == "ffa" ||
                        (Config.mode == "clan" && !Config.tag))
                        ? 10
                        : getTeamColor(player.body.team)
                ).compiled; // blue
                // And make it force to our mouse if it ought to
                if (player.command.autospin) {
                    data[10] = 1;
                }
            }
            if (player.body.settings.canSeeInvisible) {
                data = data.slice();
                const alpha = this.getInvisEntityAlpha(
                    player,
                    e,
                    player.body.settings.canSeeInvisible
                );
                if (e.limited) {
                    data[14] = qfrac(alpha);
                } else {
                    data[18] = qfrac(alpha);
                }
            }
            if (e.master?.socket?.status?.isAFK && player.body.id !== e.master.id) {
                data = data.slice();
                const dist = Math.sqrt(
                    (player.body.x - e.x) ** 2 + (player.body.y - e.y) ** 2
                );
                const fade = Math.max(0, (200 - dist) / 160);
                const alpha = Math.max(0.5, 1 - 0.625 * fade ** 2.25);
                const i = e.limited ? 14 : 18;
                data[i] = qfrac(Math.min(data[i] / 255, alpha));
            }
            if (
                player.body.team === e.source.team &&
                (Config.groups ||
                    Config.mode == "ffa" ||
                    (Config.mode == "clan" && !Config.tag))
            ) {
                // groups
                data = data.slice();
                if (e.limited) {
                    data[11] = player.teamColor;
                } else {
                    data[12] = player.teamColor;
                }
            }
        }
        return data;
    }
    generateMockup(index) {
        index = parseInt(index);
        let mock;
        // let find = Object.keys(Class).find(o => Class[o] && Class[o].index === index); // Class(index)
        const find = classMap.get(index);
        if (find) {
            // This function generates the mockup.
            buildMockup(find, gameManager);
            // Okay now we are able to find it without any problems.
            mock = mockupData.get(mockupMap.get(index));
        } else {
            mock = null;
        }

        return mock;
    }
    sendMockup(index, socket) {
        for (const splittedIndex of index.toString().split("-")) {
            if (socket.status.mockupData.receivedIndexes.includes(splittedIndex)) {
                continue;
            } // Do NOT continue if we have the mockup already.

            const index = parseInt(splittedIndex); // Parse it, without this wont work for some reason.
            // Now we need to find the mockup.
            let mockup = mockupData.get(mockupMap.get(index));
            if (!mockup) {
                // If not, then make one.
                mockup = this.generateMockup(index);
            }
            // Send the mockup to the client.
            socket.talk("M", index, encodeMockup(mockup));
            // Also push it to the socket's status so we know it.
            socket.status.mockupData.receivedMockups.push(mockup);
            // Push the index so the function doesnt run a thousens of times.
            socket.status.mockupData.receivedIndexes.push(splittedIndex);
            // Now we need the turret mockups.
            for (const turrets of mockup.turrets) {
                // Run the same function but it targets the turret mockups.
                this.sendMockup(turrets.index, socket);
            }
            if (mockup.sendAllMockups) {
                // Send all of its upgrades if needed to prevent bugs.
                // Target the upgrades
                for (const upgrades of mockup.upgrades) {
                    for (const i of upgrades.index.split("-")) {
                        // Split the indexes.
                        this.sendMockupUpgrades(i, socket);
                    }
                }
            }
        }
    }
    sendMockupUpgrades(index, socket) {
        for (const splittedIndex of index.toString().split("-")) {
            if (
                socket.status.mockupData.receivedUpgradePackIndexes.includes(
                    splittedIndex
                )
            ) {
                continue;
            } // Do NOT continue if we have the mockup already.
            this.sendMockup(index, socket);
            const parsedindex = parseInt(splittedIndex);
            let mockup = mockupData.find((o) => o.index === `${parsedindex}`);
            if (!mockup) {
                const e = this.generateMockup(parsedindex);
                mockup = mockupData.find((o) => o.index === `${e.index}`);
            }
            socket.status.mockupData.receivedUpgradePackMockups.push(mockup);
            socket.status.mockupData.receivedUpgradePackIndexes.push(splittedIndex);
            for (const { index } of mockup.upgrades) {
                for (const i of index.toString().split("-")) {
                    this.sendMockupUpgrades(i, socket);
                }
            }
        }
    }
    eyes(socket) {
        const check = (camera, obj) => {
            const fov =
                Math.min(camera.fov, Config.max_fov) *
                (gameManager.arenaClosed ? 1.6 : 1);
            return (
                Math.abs(obj.x - camera.x) <
                    fov / 2 + Config.view_extra_margin + 1.5 * obj.size &&
                    Math.abs(obj.y - camera.y) <
                        (fov * 9) / 32 + Config.view_extra_margin + 1.5 * obj.size
            );
        };
        let lastVisibleUpdate = 0;
        let lastNearX = socket.camera.x;
        let lastNearY = socket.camera.y;
        const nearby = new Map();
        const visible = [];
        const msg = [];
        const sent =
            socket.status.entitySent || (socket.status.entitySent = new Map());
        const o = {
            socket,
            getNearby: () => nearby,
            add: (e) => {
                if (check(socket.camera, e)) {
                    nearby.set(e.id, e);
                }
            },
            remove: (e) => {
                nearby.delete(e.id);
            },
            check: (e) => {
                return check(socket.camera, e);
            },
            gazeUpon: (updateCam = false) => {
                network.set();
                // If nothing has changed since the last update, wait (approximately) until then to update
                const lastCycle = gameManager.room.lastCycle;
                // else update it.
                socket.camera.lastUpdate = lastCycle;
                // Receive it!
                socket.status.receiving++;
                // Prepare to emit data to send to the client to render.
                const player = socket.player; // Quick Define player
                const camera = socket.camera; // Quick Define camera
                let fovNow = camera.fov;
                // If we are alive, update the camera.
                if (player.body != null) {
                    // If we are dead, then let the client know.
                    if (player.body.isDead()) {
                        const purge = () => (player.body = null); // Remove our bonded body.
                        if (player.body.store && player.body.store.dragInterval) {
                            // If we are still dragging a entity, clear it and delete it.
                            clearInterval(player.body.store.dragInterval);
                            delete player.body.store.dragInterval;
                        }
                        const die = () => {
                            // The only reason this exist is because of bacteria's abilities.
                            socket.status.deceased = true;
                            socket.status.isAFK = false;
                            const delay =
                                (Config.instant_respawn ? 0 : 3000) +
                                Config.respawn_delay * 1000;
                            if (delay > 0) {
                                socket.status.readyToSpawn = false;
                                setTimeout(() => (socket.status.readyToSpawn = true), delay);
                            }
                            // Leave the clan party if clan wars is active
                            if (Config.clan_wars) {
                                Config.clan_wars_ft.remove(player.body);
                            }
                            // Let the client know it died
                            socket.talk("F", ...player.records());
                            purge(); // Call the function so it can remove the body.
                            // Start the timeout
                            socket.timeout.start();
                            if (Config.tartarus) {
                                socket.talk("permanentBan");
                                socket.permaban("Player died in Tartarus.");
                            }
                        };
                        if (player.body.master.label == "Bacteria") {
                            // Why not trigger bacteria's abilities :) // (WHY IS THIS A LABEL CHECK)
                            const exit = () => die();
                            const newgui = (player) => this.newgui(player);
                            becomeBulletChildren(socket, player, exit, newgui);
                        } else {
                            die();
                        }
                    } else if (player.body.photo) {
                        // If we are alive, update camera's position.
                        // Define X and Y and update the camera's X and Y.
                        const x =
                            player.body.cameraOverrideX === null
                                ? player.body.photo.x
                                : player.body.cameraOverrideX;
                        const y =
                            player.body.cameraOverrideY === null
                                ? player.body.photo.y
                                : player.body.cameraOverrideY;

                        camera.x = x;
                        camera.y = y;
                        camera.vx = player.body.photo.vx;
                        camera.vy = player.body.photo.vy;
                        camera.scoping = player.body.cameraOverrideX !== null; // For scoping.
                        // Get what we should be able to see
                        fovNow = player.body.fov;
                        // Get our body id
                        player.viewId = player.body.id;
                    }
                }
                if (player.body == null) {
                    // if we have no body, then u dead bro.
                    fovNow = 2000;
                    camera.scoping = false; // No scoping bugs!
                    if (socket.spectateEntity != null) {
                        // If we want to spectate someone, we spectate it.
                        if (socket.spectateEntity) {
                            camera.x = socket.spectateEntity.x;
                            camera.y = socket.spectateEntity.y;
                        }
                    }
                }
                if (fovNow > Config.max_fov) {
                    fovNow = Config.max_fov;
                }
                // The only reason this exists is because the client is smoothing to its updated fov, and so server does it the same.
                camera.fov += Math.max((fovNow - camera.fov) / 30, fovNow - camera.fov);
                if (camera.fov > Config.max_fov) {
                    camera.fov = Config.max_fov;
                }

                // Grab entities that we can see
                // Re-query when due or the camera jumped.
                const dx = camera.x - lastNearX;
                const dy = camera.y - lastNearY;
                if (
                    camera.lastUpdate - lastVisibleUpdate >
                    Config.visible_list_interval ||
                    dx * dx + dy * dy > 250 * 250
                ) {
                    lastVisibleUpdate = camera.lastUpdate;
                    lastNearX = camera.x;
                    lastNearY = camera.y;
                    nearby.clear();
                    const camFovBroad =
                        Math.min(camera.fov, Config.max_fov) *
                        (gameManager.arenaClosed ? 1.6 : 1);
                    const camXBound = camFovBroad / 2 + Config.view_extra_margin + 250;
                    const camYBound =
                        (camFovBroad * 9) / 32 + Config.view_extra_margin + 250;
                    for (const entity of viewGrid.query(
                        camera.x - camXBound,
                        camera.y - camYBound,
                        camera.x + camXBound,
                        camera.y + camYBound
                    )) {
                        nearby.set(entity.id, entity);
                    }
                }

                visible.length = 0;

                const camX = camera.x;
                const camY = camera.y;
                const camFov = Math.min(camera.fov, Config.max_fov);
                const fovDiv = camFov / 2 + Config.view_extra_margin;
                const fovDivY = (camFov * 9) / 32 + Config.view_extra_margin;
                const mockupsToSend = new Set();

                for (const entity of nearby.values()) {
                    // Never broadcast the dead: a destroyed body can linger in the
                    // per-socket nearby cache until its refresh, and re-sending it
                    // as created resurrects it client-side as a ghost.
                    // Removals still flow, so the death fade still plays once.
                    if (
                        entity.isGhost ||
                        (typeof entity.isDead === "function" && entity.isDead())
                    ) {
                        continue;
                    }
                    if (
                        entity.settings.fullyInvisible &&
                        entity.alpha <= 0 &&
                        !(player.body && player.body.settings.canSeeInvisible)
                    ) {
                        continue;
                    }
                    if (
                        entity.photo &&
                        Math.abs(entity.x - camX) < fovDiv + 1.5 * entity.size &&
                        Math.abs(entity.y - camY) < fovDivY + 1.5 * entity.size
                    ) {
                        if (!Config.load_all_mockups && entity.index) {
                            mockupsToSend.add(entity.index);
                        }
                        if (!entity.flattenedPhoto) {
                            entity.flattenedPhoto = this.flatten(entity.photo);
                        }
                        visible.push(
                            this.perspective(entity, player, entity.flattenedPhoto)
                        );
                    }
                }
                if (!Config.load_all_mockups && mockupsToSend.size > 0) {
                    for (const index of mockupsToSend) {
                        this.sendMockup(index, socket);
                    }
                }
                if (!Config.load_all_mockups) {
                    for (const upgrade of player.body?.upgrades || []) {
                        if (player.body.skill.level >= upgrade.level) {
                            this.sendMockup(upgrade.index, socket);
                        }
                    }
                }
                if (updateCam) {
                    socket.talk("u", true, camera.x, camera.y);
                } else {
                    // Update the gui
                    player.gui.update();
                    msg.length = 0;
                    msg.push(
                        "u",
                        lastCycle,
                        camera.x,
                        camera.y,
                        fovNow,
                        camera.vx,
                        camera.vy,
                        camera.scoping
                    );
                    const gui = player.gui.publish();
                    if (gui) {
                        for (let i = 0; i < gui.length; i++) {
                            msg.push(gui[i]);
                        }
                    }
                    this.buildEntityDelta(msg, visible, sent);
                    socket.talkArr(msg);
                }
                network.mark();
            }
        };
        gameManager.views.push(o);
        return o;
    }

    deltaHandler = {
        subscribe: (socket) => broadcast.add(socket),
        unsubscribe: (socket) => broadcast.remove(socket)
    };

    sendToServer(socket, server) {
        if (!socket.player?.body || socket.status.transferred) {
            return;
        }
        socket.status.transferred = true;
        const id = Math.floor(Math.random() * 0xffffffff)
            .toString(16)
            .padStart(8, "0");
        fetch(`${server}/api/sendPlayer?api_key=${process.env.API_KEY}`, {
            method: "POST",
            body: JSON.stringify({
                id: id,
                name: socket.player.body.name,
                definition: socket.player.body.defs.map(
                    (d) => Object.keys(Class).find((k) => Class[k] === d) || d
                ),
                score: socket.player.body.skill.score,
                killCount: socket.player.body.killCount,
                level: socket.player.body.skill.level,
                skillcap: socket.player.body.skill.caps,
                skill: socket.player.body.skill.raw,
                points: socket.player.body.skill.points
            })
        })
            .then(async (r) => {
                if (r.status === 200) {
                    socket.talk(
                        "t",
                        server.replace("http://", "").replace("https://", ""),
                        id
                    );
                }
            })
            .catch((e) => {
                console.log(e);
                socket.status.transferred = false;
            });
    }
    connect(socket, req) {
        log("[INFO]: A client wants to connect...");
        socket.player = { camera: {} };
        socket.nearby = [];
        socket.spectateEntity = null;
        socket.id = crypto.randomUUID();
        socket.binaryType = "arraybuffer";
        socket.onerror = () => {};
        socket.spawn = (name) => this.spawn(socket, name);
        socket.onerror = () => {};
        socket.kick = (reason) => {
            warn(`${reason} Kicking.`);
            socket.close();
        };
        socket.talk = (...message) => {
            if (socket.readyState === socket.OPEN) {
                if (message[0] === "m" && typeof message[2] === "string") {
                    const lines = message[2].split(/\r\n|\r|\n/);
                    if (lines.length > 1 && lines[lines.length - 1] === "") {
                        lines.pop();
                    }
                    message =
                        lines.length > 1
                            ? ["Em", message[1], JSON.stringify(lines)]
                            : ["m", message[1], lines[0]];
                }
                for (let i = 0; i < message.length; i++) {
                    if (typeof message[i] === "string") {
                        const id = U_COLOR_ID.get(message[i]);
                        if (id !== undefined) {
                            message[i] = id;
                        }
                    }
                }
                socket.send(protocol.encode(message), { binary: true });
            }
        };
        // Same as talk(), but takes an array. Only used for "u" packets.
        socket.talkArr = (message) => {
            if (socket.readyState === socket.OPEN) {
                for (let i = 0; i < message.length; i++) {
                    if (typeof message[i] === "string") {
                        const id = U_COLOR_ID.get(message[i]);
                        if (id !== undefined) {
                            message[i] = id;
                        }
                    }
                }
                socket.send(protocol.encode(message), { binary: true });
            }
        };
        socket.ban = (reason) => this.ban(socket, reason);
        socket.permaban = (reason) => this.permaban(socket, reason);
        socket.lastWords = (...message) => {
            if (socket.readyState === socket.OPEN) {
                socket.send(protocol.encode(message), { binary: true });
                socket.terminate();
            }
        };
        socket.on("close", () => {
            socket.loops.terminate();
            this.close(socket);
        });
        socket.initMockupList = () => {
            return {
                receivedIndexes: [], // The only reason why this exist is because to prevent lags from the socket gazeUpon, You can find it out by removing this.
                receivedMockups: [],
                receivedUpgradePackIndexes: [],
                receivedUpgradePackMockups: [],
                requestMockups: []
            };
        };
        socket.messageManager = socket.on("message", (message) =>
            this.incoming(message, socket)
        );
        socket.connectedTo = gameManager.name;
        let timer = 0;
        socket.timeout = {
            check: (time) => timer && time - timer > Config.max_heartbeat_interval,
            start: () => {
                timer = performance.now();
            },
            stop: () => {
                timer = 0;
            }
        };
        // Set up the status container
        socket.status = {
            verified: false,
            receiving: 0,
            spawning: false,
            deceased: true,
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
            mockupData: socket.initMockupList(),
            lastHeartbeat: time()
        };
        // Set up loops
        let nextUpdateCall = null; // has to be started manually
        const trafficMonitoring = setInterval(() => this.traffic(socket), 1500);
        this.deltaHandler.subscribe(socket);
        socket.loops = {
            setUpdate: (timeout) => {
                nextUpdateCall = timeout;
            },
            cancelUpdate: () => {
                clearTimeout(nextUpdateCall);
            },
            terminate: () => {
                clearTimeout(nextUpdateCall);
                clearTimeout(trafficMonitoring);
                this.deltaHandler.unsubscribe(socket);
            }
        };
        // Set up the camera
        socket.camera = {
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            lastUpdate: performance.now(),
            lastDowndate: undefined,
            scoping: false,
            fov: 2000
        };
        // Set up the viewer
        socket.makeView = () => {
            socket.view = this.eyes(socket);
        };
        socket.makeView();

        // Account for proxies
        // Very simplified reimplementation of what the forwarded-for npm package does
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
            socket.kick(`Missing IP: ${store}`);
            return;
        }

        for (let i = 0; i < ips.length; i++) {
            if (net.isIPv6(ips[i])) {
                ips[i] = ips[i].trim();
            } else {
                ips[i] = ips[i].split(":")[0].trim();
            }
            if (!net.isIP(ips[i])) {
                socket.kick(`Invalid IP(s): ${store}`);
                return;
            }
        }

        socket.ip = ips[0];

        try {
            if (fs.existsSync(PERMABAN_FILE)) {
                permBans = JSON.parse(fs.readFileSync(PERMABAN_FILE));
                if (permBans.some((b) => b.ip === socket.ip)) {
                    socket.talk("permanentBan");
                    socket.kick("Permanently banned player tried to connect.");
                    return;
                }
            }
        } catch (e) {
            console.error("Error checking permanent bans:", e);
        }
        log(`[INFO]: New socket opened with ip ${socket.ip}`);

        this.clients.push(socket);

        if (!gameManager.parentPort) {
            for (let i = 0; i < servers.length; i++) {
                const server = servers[i];
                if (server.gameManager) {
                    server.players++;
                }
            }
        } else {
            gameManager.parentPort.postMessage([true, this.clients.length]);
        }
        log("[INFO]: Client has been welcomed!");

        if (Config.load_all_mockups) {
            for (const mockup of mockupData.values()) {
                socket.talk("M", mockup.index, encodeMockup(mockup));
            }
        }

        if (Config.daily_tank && !Array.isArray(Config.daily_tank)) {
            const tank = ensureIsClass(Config.daily_tank.tank);
            if (tank) {
                Config.daily_tank_INDEX = tank.index.toString();
                !Config.load_all_mockups &&
                this.sendMockup(Config.daily_tank_INDEX, socket);
            }
        }

        // Let the client know that we are connected.
        socket.talk("W", true);
    }
    disconnect(socket) {
        const check = this.clients.find((o) => o.id === socket.id);
        if (check) {
            check.loops.terminate();
            log(
                `[INFO]: ${check.player.body ? check.player.body.name : "A Client"} has disconnected!`
            );
            // Free the view
            remove(gameManager.views, gameManager.views.indexOf(socket.view));
            // Remove the client from the server.
            remove(this.clients, this.clients.indexOf(check));
            this.close(socket);
        }
    }
}
