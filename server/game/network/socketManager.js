import * as fs from "fs";
import { choose, randomAngle } from "#lib/random.js";
import { ioTypes } from "#misc/controllers.js";
import { Entity } from "#entities/entity.js";
import { Color } from "#misc/color.js";
import { buildMockup } from "#misc/mockups.js";
import { runKeyCommand } from "#game/addons/keyCommands.js";
import { handleChatCommand } from "#game/chatCommands.js";
import {
    entityMap,
    ensureIsClass,
    gameServers,
    getTeamColor,
    chats,
    Events,
    setPermissionLevel,
    getSpawnableArea,
    getWeakestTeam,
    getRandomTeam,
    TEAM_RED,
    definitionIndexMap,
    mockupData, definitionMap,
    randomBodyColors
} from "#globals";
import { defeatedTeams } from "#gamemodes/scripts/mothership.js";
import { gameManager } from "#server/game.js";
import { decode, PACKETS } from "#lib/fasttalk.js";
import { banMessage, newBanId } from "#lib/banId.js";
import {
    key,
    log,
    remove,
    serverStartTime,
    time,
    warn
} from "#utils";
import { Speedcheckloop } from "#debug/speedLoop.js";
import { Config } from "#config";
import { Gui } from "#network/gui.js";
import { Socket } from "#network/socket.js";
import { DeltaHandler } from "#game/network/delta.js";
import { permissions } from "#game/permissions.js";
const PERMABAN_FILE = "./server/permanentBans.json";
export const bans = [];
export let permBans = [];

// Room grids go as run lengths over distinct cell forms.
function encodeRoom(grid, blackout) {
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
}

function takeControl(player, body, target, label, dominated = false) {
    target.controllers = [];
    target.underControl = true;
    player.body = target;
    target.become(player, dominated);
    if (dominated) {
        body.dontSendDeathMessage = true;
    }
    body.kill();
    if (!target.dontIncreaseFov) {
        target.FOV += 0.5;
    }
    target.dontIncreaseFov = true;
    target.skill.points = 0;
    target.refreshBodyAttributes();
    target.name = body.name;
    target.sendMessage(`You are now controlling the ${label}.`);
    target.sendMessage(`Press ${key("ability")} to relinquish control of the ${label}.`);
}

export class SocketManager {
    constructor(parent) {
        this.permissionsDict = {};
        this.clients = parent.clients;
        this.gamemode = parent.gamemode;
        this.players = [];
        this.disconnections = [];
        this.playersReceived = [];
        this.bans = [];
        this.deltaHandler = new DeltaHandler(this);
        // Import permissions
        for (const entry of permissions) {
            this.permissionsDict[entry.key] = entry;
        }
    }

    broadcast(message) {
        for (let i = 0; i < this.clients.length; i++) {
            this.clients[i].talk(PACKETS.SERVER_MESSAGE, Config.popup_message_duration, message);
        }
    }

    broadcastRoom() {
        const data = encodeRoom(gameManager.room.setup, false);
        for (let i = 0; i < this.clients.length; i++) {
            this.clients[i].talk(
                PACKETS.ROOM_UPDATE,
                gameManager.room.width,
                gameManager.room.height,
                data
            );
        }
    }

    broadcastRoomUpdate(gridX, gridY, color, image) {
        for (let i = 0; i < this.clients.length; i++) {
            this.clients[i].talk(
                PACKETS.ROOM_TILE_UPDATE,
                gridX,
                gridY,
                color,
                image ?? false
            );
        }
    }

    ban(socket, reason, banId = newBanId("moderator")) {
        const time = Date.now();
        warn(`${reason || "No reason given."} Temporarily banning.`);
        const message = banMessage(banId);
        log(message);

        const s = this.clients.filter((c) => c.ip === socket.ip);

        for (let i = 0; i < s.length; i++) {
            s[i].lastWords(PACKETS.KICK, message);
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
            banId: banId,
            ip: socket.ip,
            time: time,
            name:
                (socket.player && socket.player.body && socket.player.body.name) ||
                "Unnamed",
            reason: reason
        });
    }

    permaban(socket, reason, banId = newBanId("user")) {
        const time = Date.now();
        warn(`${reason || "No reason given."} Permanently banning.`);
        const message = banMessage(banId);
        log(message);

        const s = this.clients.filter((c) => c.ip === socket.ip);
        for (let i = 0; i < s.length; i++) {
            s[i].lastWords(PACKETS.KICK, message);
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
            banId: banId,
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
        const now = Date.now();
        for (const i in chats) {
            chats[i].messages = chats[i].messages.filter(
                (chat) => chat.expires > now
            );
        }

        for (const view of gameManager.views) {
            const nearby = view.getNearby();
            const array = [];
            const viewerChannel = view.socket.status.selectedChannel ?? "global";
            const viewerTeam = view.socket.player?.body?.team;

            for (const entity of nearby.values()) {
                if (
                    entity.settings.fullyInvisible &&
                    entity.alpha <= 0 && !(
                        view.socket.player.body &&
                        view.socket.player.body.settings.canSeeInvisible
                    )
                ) {
                    continue;
                }
                const id = entity.id;
                if (!chats[id]) {
                    return;
                }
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
            if (view.socket.status.disablechat) {
                view.socket.talk(PACKETS.ENTITY_CHAT, JSON.stringify(array.map((o) => {
                    return { id: o.id, messages: [] };
                })));
            } else {
                view.socket.talk(PACKETS.ENTITY_CHAT, JSON.stringify(array));
            }
        }
    }

    close(socket) {
        socket.closed = true;
        const player = socket.player;
        const index = this.players.indexOf(player);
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
        if (socket.status.announced) {
            socket.status.announced = false;
        }
        // Free the view
        remove(
            gameManager.views,
            gameManager.views.indexOf(socket.view)
        );
        // Remove the socket
        remove(this.clients, this.clients.indexOf(socket));
        if (Config.sandbox && this.clients.length && !this.clients.some((c) => c.status.permissionLevel >= 3)) {
            if (this.clients[0].status.permissionLevel < 3) {
                setPermissionLevel(this.clients[0], 3);
            }
            this.clients[0].sandboxOwner = true;
            this.clients[0].talk(PACKETS.SERVER_MESSAGE, 8_000, `You have inherited the sandbox. Press ${key("sandbox")}+F1 or ${key("sandbox")}+${key("help")} for help.`);
        }
        if (!gameManager.parentPort) {
            for (let i = 0; i < gameServers.length; i++) {
                const server = gameServers[i];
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
        const m = decode(message);
        const player = socket.player;
        if (m === null) {
            socket.kick("Malformed packet.");
            return;
        }

        if (socket.status.awaitingHandshake && m[0] !== PACKETS.KEY_VERIFICATION) {
            socket.status.handshakeQueue.push(message);
            if (socket.status.handshakeQueue.length > 50) {
                socket.kick("Key flood.");
            }
            return;
        }

        const packetType = m.shift();
        switch (packetType) {
            case PACKETS.KEY_VERIFICATION: {
                if (m.length > 2) {
                    socket.kick("Ill-sized key request.");
                    return;
                }
                if (socket.status.verified) {
                    socket.kick("Duplicate player spawn attempt.");
                    return;
                }
                socket.talk(PACKETS.WELCOME, true);
                if (m.length === 1) {
                    const key = m[0].toString().trim();
                    socket.permissions = this.permissionsDict[key];
                    if (socket.permissions) {
                        log(`[INFO]: A socket was verified with the token: ${key}`);
                    } else {
                        log(`[WARNING]: A socket failed to verify with the token: ${key}`);
                    }
                    socket.key = key;
                }
                socket.status.verified = true;
                if (this.clients.length == 1) {
                    log(`[INFO]: ${this.clients.length} client connected`);
                } else {
                    log(`[INFO]: ${this.clients.length} clients connected`);
                }
            } break;
            case PACKETS.SPAWN_REQUEST: {
                if (socket.status.spawning || !socket.status.deceased) {
                    socket.kick("Trying to spawn while already alive.");
                    return;
                }
                socket.status.spawning = true;
                if (gameManager.private && !socket.permissions && !socket.traveling) {
                    socket.talk(PACKETS.STATUS_MESSAGE, "This server seems to be private.");
                    socket.kick("Tried to join private server without valid token.");
                    return;
                }
                if (!gameManager.webProperties.maxPlayers < 1 && this.clients.length > gameManager.webProperties.maxPlayers) {
                    socket.talk(PACKETS.STATUS_MESSAGE, "This server is full, please rejoin later.");
                    socket.kick("Server full.");
                    return;
                }
                if (!gameManager.webProperties.maxPlayers < 1 && this.clients.length > gameManager.webProperties.maxPlayers) {
                    socket.talk("message", "This server is full, please rejoin later.");
                    socket.kick("Server full.");
                    return;
                }
                const b = bans.find((ban) => ban.ip === socket.ip);
                if (b) {
                    socket.kick("Temporarily banned player detected!", banMessage(b.banId));
                    return;
                }
                const permB = permBans.find(
                    (bannedIP) => bannedIP.ip === socket.ip
                );
                if (permB) {
                    const banId = permB.banId || newBanId("user");
                    socket.permaban("Permanently banned player detected!", banId);
                    return;
                }
                if (m.length < 4) {
                    socket.kick("Ill-sized spawn request.");
                    return;
                }
                let name = m[0];
                const needsRoom = m[1];
                const autoLVLup = m[2];
                const incognitoMode = m[3];
                if (incognitoMode) {
                    socket.status.incognito = true;
                } else {
                    socket.status.incognito = false;
                }
                if (gameManager.arenaClosed) {
                    if (needsRoom) {
                        socket.talk(PACKETS.STATUS_MESSAGE, "Arena closed. Wait a minute or try another server.");
                        socket.terminate("Bad spawn while arena closed.");
                    } else {
                        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "Arena Closed.");
                    }
                    return;
                }
                if (typeof name != "string" || !name.isWellFormed()) {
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
                name = name.replace(Config.banned_characters, "");
                if (needsRoom) {
                    socket.status.spawning = false;
                    if (Config.hidden) {
                        socket.close();
                        return;
                    }

                    this.newPlayer(socket);
                    socket.talk(
                        PACKETS.ROOM_SETUP,
                        gameManager.room.width,
                        gameManager.room.height,
                        encodeRoom(gameManager.room.setup, true),
                        JSON.stringify(serverStartTime),
                        gameManager.roomSpeed,
                        JSON.stringify({
                            active: Config.blackout,
                            color: Config.blackout_fog
                        }),
                        Config.round_arena,
                        Config.instant_respawn
                    );
                    return;
                }

                const loop = setInterval(() => {
                    if (!gameManager.cannotRespawn &&
                        !gameManager.arenaClosed &&
                        socket.status.readyToSpawn &&
                        !socket.closed
                    ) {
                        clearInterval(loop);
                        this.initializePlayer({
                            name,
                            autoLVLup
                        }, socket);
                        socket.status.spawning = false;
                    }
                }, 20);
            } break;
            case PACKETS.CLOCK_SYNC: {
                if (m.length !== 1) {
                    socket.kick("Ill-sized sync packet.");
                    return;
                }

                const synctick = m[0];
                if (typeof synctick !== "number") {
                    socket.kick("Weird sync packet.");
                    return;
                }

                socket.talk(PACKETS.CLOCK_SYNC, synctick, time());
            } break;
            case PACKETS.PING: {
                if (m.length !== 1) {
                    socket.kick("Ill-sized ping.");
                    return;
                }

                const ping = m[0];
                if (typeof ping !== "number") {
                    socket.kick("Weird ping.");
                    return;
                }

                socket.talk(PACKETS.PING, ping.toFixed(1));
                socket.status.lastHeartbeat = time();
            } break;
            case PACKETS.DOWNLINK: {
                if (m.length !== 1) {
                    socket.kick("Ill-sized downlink.");
                    return;
                }

                const timePrev = m[0];
                if (typeof timePrev !== "number") {
                    socket.kick("Bad downlink.");
                    return;
                }

                socket.status.receiving = 0;
                socket.camera.ping = time() - timePrev;
                socket.camera.lastDowndate = time();
            } break;
            case PACKETS.COMMAND: {
                if (m.length !== 4) {
                    socket.kick("Ill-sized command packet.");
                    return;
                }

                const target = {
                    x: m[0],
                    y: m[1]
                };
                let reverseTank = m[2];
                const commands = m[3];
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

                if (!socket.player.body.eastereggs.braindamage) {
                    player.target = target;
                }

                if (Config.reverse_tank_cooldown &&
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
                if (player.command == null) {
                    break;
                }

                if (socket.status.isAFK) {
                    player.command.up = 0;
                    player.command.down = 0;
                    player.command.left = 0;
                    player.command.right = 0;
                    player.command.lmb = 0;
                    player.command.mmb = 0;
                    player.command.rmb = 0;
                } else {
                    player.command.up = commands & 1;
                    player.command.down = (commands & 2) >> 1;
                    player.command.left = (commands & 4) >> 2;
                    player.command.right = (commands & 8) >> 3;
                    player.command.lmb = (commands & 16) >> 4;
                    player.command.mmb = (commands & 32) >> 5;
                    player.command.rmb = (commands & 64) >> 6;
                }
            } break;
            case PACKETS.SPECIAL_KEY: {
                if (!Config.afk_key_commands &&
                    socket.status.isAFK &&
                    player.body != null
                ) {
                    player.body.sendMessage("Exit AFK mode before using operator actions.");
                    return;
                }
                try {
                    runKeyCommand(socket, m);
                } catch (e) {
                    console.error(e);
                }
            } break;
            case PACKETS.TOGGLE: {
                if (m.length !== 2) {
                    socket.kick("Ill-sized toggle.");
                    return;
                }

                const tog = m[0];
                if (typeof tog !== "number") {
                    socket.kick("Weird toggle.");
                    return;
                }
                const sendMessage = m[1];
                const given = [
                    "autospin",
                    "autofire",
                    "override",
                    "autoalt"
                ][tog];

                if (!given) {
                    socket.kick("Bad toggle.");
                    return;
                }

                if (socket.status.isAFK && given !== "autospin") {
                    return;
                }

                if (player.command != null && player.body != null) {
                    player.command[given] = !player.command[given];

                    if (sendMessage) {
                        player.body.sendMessage(given.charAt(0).toUpperCase() + given.slice(1) + (player.command[given] ? " enabled." : " disabled."));
                    }
                }
            } break;
            case PACKETS.UPGRADE: {
                if (m.length !== 2) {
                    socket.kick("Ill-sized upgrade request.");
                    return;
                }

                const upgrade = m[0];
                const branchId = m[1];
                if (player.body == null) {
                    return;
                }

                if (upgrade === 0 && branchId === -1) {
                    if (!Config.daily_tank) {
                        socket.kick("Bad daily tank upgrade request (there is no daily tanks set up)");
                        return;
                    }
                    player.body.upgrade(upgrade, branchId, false, true);
                    return;
                }

                if (!Number.isInteger(upgrade) || upgrade < 0 || !Number.isInteger(branchId) || branchId < 0) {
                    socket.kick("Bad upgrade request.");
                    return;
                }
                if (upgrade >= player.body.upgrades.length) {
                    return;
                }
                if (branchId >= player.body.defs.length) {
                    return;
                }

                if (player.body != null) {
                    player.body.upgrade(upgrade, branchId);
                }
            } break;
            case PACKETS.SKILL: {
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
                    } while (limit-- && max && player.body.skill.points && player.body.skill.amount(stat) < player.body.skill.cap(stat));
                }

            } break;
            case PACKETS.LEVEL_UP: {
                if (m.length !== 0) {
                    socket.kick("Ill-sized level-up request.");
                    return;
                }

                if (player.body == null || player.body.underControl) {
                    return;
                }
                if (player.body.skill.level < Config.level_cap_cheat || (socket.permissions && socket.permissions.infiniteLevelUp)) {
                    player.body.skill.score += player.body.skill.levelScore;
                    player.body.skill.maintain();
                    player.body.refreshBodyAttributes();
                }
            } break;
            case PACKETS.SELF_DESTRUCT: {
                if (player.body == null ||
                    player.body.underControl ||
                    !player.body.invuln
                ) {
                    return;
                }

                for (const instance of entityMap.values()) {
                    if (instance.settings.clearOnMasterUpgrade &&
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
            } break;
            case PACKETS.ABILITY: {
                if (player.body == null) {
                    return;
                }
                const ent = [];
                const body = player.body;
                for (const e of entityMap.values()) {
                    if (e.isDominator || e.isMothership || e.isBoss) {
                        ent.push(e);
                    }
                }
                body.emit("control", { body });
                if (body.underControl) {
                    const relinquishedControlMessage =
                        body.isDominator ? "dominator" :
                            body.isMothership ? "mothership" :
                                body.isBoss ? "visitor" :
                                    "special tank";
                    player.body.sendMessage(`You have relinquished control of the ${relinquishedControlMessage}.`);
                    body.giveUp(player, body.isDominator ? "" : undefined);
                    return;
                }

                if (Config.mothership) {
                    const mothership = ent.find((entry) => entry.isMothership && entry.team === body.team && !entry.underControl);
                    if (!mothership) {
                        body.sendMessage("There are no motherships available that are on your team or not already controlled by a player.");
                        return;
                    }

                    takeControl(player, body, mothership, "mothership");

                    if (Config.mothership_time_limit == 0) {
                        return;
                    }

                    if (Config.mothership_time_limit <= 10_000) {
                        if (player.body == null) {
                            return;
                        }
                        player.body.sendMessage(`You only have ${Math.floor(Config.mothership_time_limit / 1000)} second${Math.floor(Config.mothership_time_limit / 1000) == 1 ? "" : "s"} in control of the mothership!`);
                    } else {
                        setTimeout(() => {
                            if (player.body == null) {
                                return;
                            }
                            player.body.sendMessage("You only have 10 seconds left in control of the mothership!");
                        }, Config.mothership_time_limit - 10_000);
                    }

                    setTimeout(() => {
                        if (player.body == null) {
                            return;
                        }
                        player.body.sendMessage("You have lost control of the mothership.");
                        body.giveUp(player, body.isDominator ? "" : undefined);
                    }, Math.min(Config.mothership_time_limit, 10_000));
                    return;
                }

                if (Config.domination) {
                    const dominator = ent.find((entry) => entry.isDominator && entry.team === body.team && !entry.underControl);
                    if (!dominator) {
                        body.sendMessage("There are no dominators available that are on your team or not already controlled by a player.");
                        return;
                    }

                    takeControl(player, body, dominator, "dominator", true);
                    return;
                }

                if (Config.boss_control) {
                    const boss = ent.find((entry) => entry.isBoss && !entry.underControl);
                    if (!boss) {
                        body.sendMessage("There are no visitors available that are not already controlled by a player.");
                        return;
                    }

                    takeControl(player, body, boss, "visitor");
                    return;
                }

                player.body.sendMessage("There are no special tanks in this mode that you can control.");
            } break;
            case PACKETS.PLAYER_CHAT: {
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
                    preventDefault: () => {
                        abort = true;
                    },
                    setMessage: (str) => {
                        message = str;
                    }
                });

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

                chats[id].messages.unshift({ message, channel: socket.status.selectedChannel ?? "global", team: player.body.team, expires: Date.now() + Config.chat_message_duration, id: Entity.chatId++ });
                this.chatLoop();
            } break;
            case PACKETS.TANK_TREE: {
                if (player.body && socket.status.lastTank != player.body.index) {
                    socket.status.lastTank = player.body.index;
                    this.sendMockups(socket, [player.body.index]);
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
                        const j = definitionMap.get(i).index;
                        this.sendMockupUpgrades(socket, j);
                    }
                }
                socket.talk(PACKETS.TANK_TREE);
            } break;
            case PACKETS.DAILY_TANK_AD: {
                if (!Config.daily_tank) {
                    socket.kick("Bad daily tank ad request");
                    return;
                }

                if (!player.body ||
                    player.body.skill.level < Config.tier_multiplier * Config.daily_tank.tier ||
                    !Config.daily_tank.ads ||
                    socket.status.daily_tank_watched_ad
                ) {
                    return;
                }

                const chosenAd = choose(Config.daily_tank.ads);
                const isImage = chosenAd.file.endsWith(".png") ||
                    chosenAd.file.endsWith(".jpg") ||
                    chosenAd.file.endsWith(".jpeg");

                socket.talk(PACKETS.DAILY_TANK_AD, JSON.stringify({
                    src: chosenAd.file,
                    normalAdSize: chosenAd.use_regular_ad_size ?? true,
                    waitTime: isImage ? chosenAd.image_wait_time : "isVideo"
                }));

                if (isImage) {
                    const imageWaitSecs = chosenAd.image_wait_time ?? 3;
                    setTimeout(() => {
                        socket.status.daily_tank_watched_ad_client = true;
                        // make the counter accurate sycned as possible with the client.
                    }, imageWaitSecs * 1_000 + socket.camera.ping);
                }
            } break;
            case PACKETS.DAILY_TANK_AD_DONE: {
                if (!Config.daily_tank) {
                    socket.kick("Bad daily tank ad request");
                    return;
                }

                if (socket.status.daily_tank_watched_ad_client) {
                    socket.status.daily_tank_watched_ad = true;
                    socket.talk(PACKETS.DAILY_TANK_AD_DONE);
                }
            } break;
            case PACKETS.DAILY_TANK_AD_START: {
                if (!Config.daily_tank) {
                    socket.kick("Bad daily tank ad request");
                    return;
                }

                socket.talk(PACKETS.DAILY_TANK_AD_START);
                setTimeout(() => {
                    socket.status.daily_tank_watched_ad_client = true;
                }, socket.camera.ping + m[0]);
            } break;
            case PACKETS.NEW_BROADCAST_REQUEST: {
                socket.status.forceNewBroadcast = true;
            } break;
            default: {
                socket.kick(`Unknown packet type: ${packetType}`);
            } break;
        }
    }

    spectateEntity(possible, socket) {
        const entries = [];
        for (const entry of entityMap.values()) {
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
        if (!b) {
            return;
        }

        gui.bodyid = b.id;
        gui.fps.update(Math.min(1, 30 * Speedcheckloop.fps / gameManager.roomSpeed / 1000));
        const color = Config.groups || (Config.mode == "ffa" || Config.mode == "clan" && !Config.tag) ? gui.master.teamColor : b.color.compiled;
        const colorChanged = gui.color.update(color);
        gui.label.update(b.index, colorChanged);
        gui.score.update(JSON.stringify([b.skill.score, b.killCount.solo, b.killCount.assists, b.killCount.bosses]));
        gui.points.update(b.skill.points);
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
            gui.upgrades.update(upgrades, colorChanged);
        } else {
            gui.upgrades.update([]);
        }
        if (Config.daily_tank) {
            let dailyTank = null;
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
        gui.stats.update();
        gui.skills.update(this.getstuff(b.skill));
        gui.accel.update(b.acceleration);
        gui.topspeed.update(b.topSpeed);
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

    initializePlayer(epackage, socket) {
        const name = epackage.name;
        const autoLVLup = epackage.autoLVLup;
        const eastereggs = {
            braindamage: name.toLowerCase().includes("brain damage")
        };
        // Bring to life
        socket.status.deceased = false;
        socket.status.saveCode = null;
        socket.status.savingScore = false;
        if (Config.sandbox && !socket.status.hasSpawned) {
            if (!this.players.length) {
                if (socket.status.permissionLevel < 3) {
                    setPermissionLevel(socket, 3);
                }
                socket.sandboxOwner = true;
                socket.talk(PACKETS.SERVER_MESSAGE, 8_000, `You have created a new sandbox. Press ${key("sandbox")}+F1 or ${key("sandbox")}+${key("help")} for help.`);
            } else {
                socket.talk(PACKETS.SERVER_MESSAGE, 8_000, "You have joined a sandbox.");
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

        if (socket.travelRecord) {
            spawn = false;
            const record = socket.travelRecord;
            socket.travelRecord = null;
            socket.player = this.spawn(socket, name);
            socket.player.body.importBody(record);
        }
        if (spawn) {
            socket.player = this.spawn(socket, name);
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
                socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "You have auto-level up disabled. Enable auto-level up in the options menu to get level 45.");
            }
        }
        // Log it
        log(`[INFO]: ${name == "" ? "An unnamed player" : name} has spawned into the game on team ${socket.player.body.team}! Players: ${this.players.length}`);
        // Announce once per connection, not on respawn.
        if (!socket.status.announced && socket.player && socket.player.body) {
            socket.status.announced = true;
        }
        // Stop the timeout
        socket.status.deathTime = 0;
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

    spawn(socket, name) {
        const spawnLocation = this.getSpawnLocation(socket.rememberedTeam, name);
        const player = spawnLocation.player;
        let loc = spawnLocation.loc;
        if (socket.player.loc && !gameManager.spawnPoint && !Config.clan_wars) {
            loc = socket.player.loc;
        }
        // Create and bind a body for the player host
        let body;
        const recover = this.disconnections.find(
            (r) => r.ip === socket.ip && r.body && !r.body.isDead()
        );
        if (recover) {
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
                socket.talk(PACKETS.NAME_COLOR, body.nameColor);
            }
            body.become(player);
            socket.spectateEntity = null; // Don't break the camera.
            body.invuln = true;
            setTimeout(() => {
                body.invuln = false;
            }, 60_000);
        }
        player.body = body;
        body.socket = socket;
        body.hasOperator = socket.status.hasOperator;
        // socket talk thing lets client know to show the mobile sandbox cmd board
        socket.talk(PACKETS.OPERATOR_STATUS, body.hasOperator);
        socket.status.daily_tank_watched_ad = false;
        socket.status.daily_tank_watched_ad_client = false;
        // Decide how to color and team the body
        if (!recover) {
            switch (Config.mode) {
                case "tdm": {
                    body.team = player.team;
                    body.color.base = getTeamColor(player.body.team);
                    socket.rememberedTeam = body.team;
                } break;
                case "tag": {
                    body.team = player.team;
                    body.color.base = getTeamColor(player.body.team);
                    socket.rememberedTeam = body.team;
                    Config.tag_data.addPlayer(body);
                } break;
                case "clan": {
                    body.team = player.team;
                    body.originalName = body.name;
                    body.clan = player.clan;
                    body.color.base = getTeamColor(TEAM_RED);
                    socket.rememberedTeam = body.team;
                    Config.clan_wars_ft.add(name, body);
                    if (!body.clan) {
                        const loop = setInterval(() => {
                            for (const e of Config.clan_wars_ft.getClans()) {
                                if (body.team !== e.team || body.team !== -101 || body.team !== -1 || body.team !== -2 || body.team !== -3 || body.team !== -4) {
                                    clearInterval(loop);
                                } else {
                                    body.team = getRandomTeam();
                                }
                            }
                        });
                    }
                } break;
                default: {
                    const team = getRandomTeam();
                    body.team = team;
                    body.color.base = getTeamColor(TEAM_RED);
                    if (Config.random_body_colors) {
                        body.color.base = choose(randomBodyColors);
                    }
                    const loop = setInterval(() => {
                        for (const e of entityMap.values()) {
                            if (body.team !== e.team || body.team !== -101 || body.team !== -1 || body.team !== -2 || body.team !== -3 || body.team !== -4) {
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
    }

    preparePlayer(socket, player, body, doNotTakeAction = {}) {
        // Decide what to do about colors when sending updates and stuff
        player.teamColor = new Color(!Config.random_body_colors && (
            Config.groups || (
                Config.mode == "ffa" ||
                Config.mode == "clan" &&
                !Config.tag
            )
        ) ? "blue" : getTeamColor(body.team)).compiled; // blue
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
            player.records = () => {
                const saveCode = (player.socket && player.socket.status && player.socket.status.saveCode) || "";
                return [
                    player.body.skill.score,
                    Math.floor((time() - begin) / 1000),
                    Config.force_adblock_message && Config.respawn_delay < 5 ? 5 : Config.respawn_delay,
                    player.body.killCount.solo,
                    player.body.killCount.assists,
                    player.body.killCount.bosses,
                    player.body.killCount.polygons,
                    player.body.killCount.killers.length,
                    ...player.body.killCount.killers,
                    saveCode
                ];
            };
        }
        // Set up the player's gui
        player.gui = new Gui(player, this);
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
                socket.talk(PACKETS.SERVER_MESSAGE, 30_000, "This server is running a development build of Open Source Arras. Please report any bugs you encounter!");
            }
        }
        if (Config.force_adblock_message) {
            const adblockMsg = "You're using an ad blocker. Please consider disabling it to support the game!";
            socket.talk(PACKETS.SERVER_MESSAGE, 30_000, adblockMsg);
            const timeout = setInterval(() => {
                if (socket.status.deceased) {
                    clearInterval(timeout);
                    return;
                }
                socket.talk(PACKETS.SERVER_MESSAGE, 30_000, adblockMsg);
            }, 300_000);
        }

        // Move the client camera
        socket.talk(PACKETS.FORCE_CAMERA, socket.camera.x, socket.camera.y, socket.camera.fov);
        // Mark it so the server gives broadcast.
        socket.status.readyToBroadcast = true;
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
                const dist = Math.sqrt((player.body.x - other.x) ** 2 + (player.body.y - other.y) ** 2);
                if (dist >= range) {
                    alpha = other.alpha;
                } else {
                    const rangeAlpha = 1 - dist / range;
                    alpha = other.alpha ? other.alpha + rangeAlpha * 0.45 : rangeAlpha * 0.45;
                }
            } else {
                alpha = other.alpha;
            }
        }
        return alpha;
    }

    /******* NO LONGER IN USE AND WILL BE SOON BE REMOVED! *******/

    /*perspective(e, player, data) {
        if (player.body != null) {
            if (e.alpha < 1 && !e.limited && !player.body.settings.canSeeInvisible) {
                data[18] = qfrac(this.getInvisEntityAlpha(player, e));
            }
            if (player.body.id === e.master.id) {
                data = data.slice(); // So we don't mess up references to the original
                // Set the proper color if it's on our team and decide what to do about colors when sending updates and stuff
                player.teamColor = new Color(!Config.random_body_colors && (
                    Config.groups || (
                        Config.mode == "ffa" ||
                        Config.mode == "clan" &&
                        !Config.tag
                    )
                ) ? "blue" : getTeamColor(player.body.team)).compiled; // blue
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
    }*/

    generateMockup(index) {
        const find = definitionIndexMap.get(index);
        if (!find) {
            throw new RangeError(`Unknown definition index: ${index}`);
        }
        return buildMockup(find);
    }

    sendMockups(socket, indexes) {
        const mockups = [];
        for (let i = 0; i < indexes.length; i++) {
            for (const index of indexes[i].toString().split("-")) {
                const realIndex = parseInt(index);
                if (
                    socket.status.mockupData.receivedIndexes.has(index)
                ) {
                    continue;
                }
                let mockup = mockupData.get(realIndex);
                if (!mockup) {
                    mockup = this.generateMockup(realIndex);
                }
                mockups.push(mockup);
                socket.status.mockupData.receivedIndexes.add(index);

                if (!mockup) {
                    continue;
                }

                for (const turret of mockup.turrets) {
                    indexes.push(turret.index);
                }

                if (mockup.sendAllMockups) {
                    indexes.push(...this.getMockupUpgrades(socket, realIndex).slice(1));
                }
            }
        }
        if (mockups.length !== 0) {
            socket.talk(PACKETS.MOCKUP, JSON.stringify(mockups));
        }
    }

    getMockupUpgrades(socket, index) {
        const indexes = [index];
        for (let i = 0; i < indexes.length; i++) {
            for (const index of indexes[i].toString().split("-")) {
                if (
                    socket.status.mockupData.receivedUpgradePackIndexes.has(index)
                ) {
                    continue;
                }

                const mockup = mockupData.get(index) || this.generateMockup(index);
                socket.status.mockupData.receivedUpgradePackIndexes.add(index);

                for (const upgrade of mockup.upgrades) {
                    indexes.push(upgrade.index);
                }
            }
        }

        return indexes;
    }

    sendMockupUpgrades(socket, index) {
        this.sendMockups(socket, this.getMockupUpgrades(socket, index));
    }

    sendToServer(socket, server, destNodeId) {
        if (!socket.player?.body || socket.status.transferred) {
            return;
        }
        socket.status.transferred = true;
        const record = {
            name: socket.player.body.name,
            definition: socket.player.body.defs.map((def) => definitionMap.values().find((definition) => definition === def) || def),
            score: socket.player.body.skill.score,
            killCount: socket.player.body.killCount,
            level: socket.player.body.skill.level,
            skillcap: socket.player.body.skill.caps,
            skill: socket.player.body.skill.raw,
            points: socket.player.body.skill.points
        };
    }

    connect(ws, req) {
        log("[INFO]: A client wants to connect...");
        const socket = new Socket(ws, req, this);
        try {
            if (fs.existsSync(PERMABAN_FILE)) {
                permBans = JSON.parse(fs.readFileSync(PERMABAN_FILE));
                const permBan = permBans.find((b) => b.ip === socket.ip);
                if (permBan) {
                    socket.kick("Permanently banned player tried to connect.", banMessage(permBan.banId || newBanId("user")));
                    return;
                }
            }
        } catch (e) {
            console.error("Error checking permanent bans:", e);
        }
        log(`[INFO]: New socket opened with ip ${socket.ip}`);

        this.clients.push(socket);

        if (!gameManager.parentPort) {
            for (let i = 0; i < gameServers.length; i++) {
                const server = gameServers[i];
                if (server.gameManager) {
                    server.players++;
                }
            }
        } else {
            gameManager.parentPort.postMessage([true, this.clients.length]);
        }
        log("[INFO]: Client has been welcomed!");

        if (Config.load_all_mockups) {
            socket.talk(PACKETS.MOCKUP, JSON.stringify(Array.from(mockupData.values())));
        }

        if (Config.daily_tank && !Array.isArray(Config.daily_tank)) {
            const tank = ensureIsClass(Config.daily_tank.tank);
            if (tank) {
                Config.daily_tank_INDEX = tank.index.toString();
                if (!Config.load_all_mockups) {
                    this.sendMockups(socket, [Config.daily_tank_INDEX]);
                }
            }
        }

        socket.talk(PACKETS.KEY_REQUEST, true);
    }

    disconnect(socket) {
        const check = this.clients.find((o) => o.id === socket.id);
        if (check) {
            check.loops.terminate();
            log(`[INFO]: ${check.player.body ? check.player.body.name : "A Client"} has disconnected!`);
            remove(gameManager.views, gameManager.views.indexOf(socket.view));
            remove(this.clients, this.clients.indexOf(check));
            this.close(socket);
        }
    }
}
