import { Config } from "#config";
import { minimap } from "#game/debug/logs.js";
import { definitionMap, entities, getTeamColor, teamNames } from "#globals";
import { PACKETS } from "#lib/fasttalk.js";
import { gameManager } from "#server/game.js";
import { clamp, remove } from "#utils";

class Delta {
    constructor(dataLength, finder) {
        this.dataLength = dataLength;
        this.finder = finder;
        this.data = [];
    }
    compute(...args) {
        return this.finder(args);
    }
    update(id = 0, ...args) {
        return this.updateFrom(id, this.finder(args));
    }
    updateFrom(id = 0, now) {
        if (!this.data[id]) {
            this.data[id] = [];
        }
        const old = this.data[id];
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

const makeLeaderboardList = (list, _) => {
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
        const color = entry.leaderboardColor ? `${entry.leaderboardColor} 0 1 0 false`
            : Config.groups || (Config.mode == "ffa" && !Config.tag) ? "green 0 1 0 false"
                : entry.color.compiled;
        topTen.push({
            id: entry.id,
            data: [
                Math.round(entry.skill.score),
                entry.index,
                entry.name,
                entry.leaderboardColor ? color : Config.mode == "ffa" && !Config.tag ? "red 0 1 0 false" : color,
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
    const hpDefinition = definitionMap.get("hp");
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
                hpDefinition.LABEL,
                false
            ]
        });
        list.splice(top, 1);
    }
    gameManager.room.topPlayerID = topTen.length ? topTen[0].id : -1;
    return topTen.sort((a, b) => a.id - b.id);
};

const minimapAll = new Delta(5, (_) => {
    const all = [];
    for (const my of entities.values()) {
        if (my.allowedOnMinimap && (
            my.alwaysShowOnMinimap ||
            (my.type === "wall" && my.alpha > 0.2) ||
            my.type === "miniboss" || my.type == "portal" ||
            my.isMothership
        )) {
            const x = Config.blackout ? Math.floor(Math.random() * gameManager.room.width - gameManager.room.width / 2) : my.x;
            const y = Config.blackout ? Math.floor(Math.random() * gameManager.room.height - gameManager.room.height / 2) : my.y;
            all.push({
                id: my.id,
                data: [
                    Config.blackout ? 0 : my.type === "wall" || my.isMothership ? my.shape === 4 ? 2 : 1 : 0,
                    clamp(Math.floor((256 * x) / gameManager.room.width), -128, 127),
                    clamp(Math.floor((256 * y) / gameManager.room.height), -128, 127),
                    Config.blackout ? `${Config.blackout_minimap_color} 0 1 0 false` : my.minimapColor ? `${my.minimapColor} 0 1 0 false` : my.color.compiled,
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
        if (my.type === "tank" && my.team === args[0] && my.master === my && my.allowedOnMinimap && !my.settings.fullyInvisible) {
            all.push({
                id: my.id,
                data: [
                    clamp(Math.floor((256 * my.x) / gameManager.room.width), -128, 127),
                    clamp(Math.floor((256 * my.y) / gameManager.room.height), -128, 127),
                    my.minimapColor ? `${my.minimapColor} 0 1 0 false` : Config.groups || (Config.mode == "ffa" || Config.mode == "clan" && !Config.tag) ? "blue 0 1 0 false" : my.color.compiled
                ]
            });
        }
    }
    return all;
});

const minimapAllTeams = new Delta(3, (_) => {
    const all = [];
    for (const my of entities.values()) {
        if (my.type === "tank" && my.master === my && my.allowedOnMinimap && !my.lifetime && !my.settings.fullyInvisible) {
            all.push({
                id: my.id,
                data: [
                    clamp(Math.floor((256 * my.x) / gameManager.room.width), -128, 127),
                    clamp(Math.floor((256 * my.y) / gameManager.room.height), -128, 127),
                    my.minimapColor ? `${my.minimapColor} 0 1 0 false` : Config.groups || (Config.mode == "ffa" || Config.mode == "clan" && !Config.tag) ? "red 0 1 0 false" : my.color.compiled
                ]
            });
        }
    }
    return all;
});

const globalLeaderboard = new Delta(7, (args) => {
    const list = [];
    if (Config.tag) {
        const teams = Config.tag_data.getData();
        const tagModeDefinition = definitionMap.get("tagMode");
        for (let i = 0; i < teams.length; i++) {
            list.push({
                id: i,
                data: [
                    teams[i],
                    tagModeDefinition.index.toString(),
                    teamNames[i],
                    getTeamColor(-i - 1, true),
                    getTeamColor(-i - 1, true),
                    "#FFFFFF",
                    tagModeDefinition.LABEL,
                    false
                ]
            });
        }
        return list;
    }
    if (Config.mothership) {
        const teams = Config.mothership_data.getData();
        const hpEntity = definitionMap.get("hp");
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
                        hpEntity.LABEL,
                        false
                    ]
                });
            }
        }
        return list;
    }
    for (const instance of entities.values()) {
        if (instance.settings.leaderboardable &&
            instance.settings.drawShape &&
            !instance.incognito &&
            (instance.type === "tank" ||
                instance.killCount.solo ||
                instance.killCount.assists
            )
        ) {
            list.push(instance);
        }
    }
    return makeLeaderboardList(list, args);
});

const defaultLeaderboard = new Delta(7, (args) => {
    const list = [];
    for (const instance of entities.values()) {
        if (instance.settings.leaderboardable &&
            instance.settings.drawShape &&
            !instance.incognito &&
            instance.type !== "food" &&
            (instance.type === "tank" ||
                instance.killCount.solo ||
                instance.killCount.assists
            )
        ) {
            list.push(instance);
        }
    }
    return makeLeaderboardList(list, args);
});

const playerLeaderboard = new Delta(7, (args) => {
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
    return makeLeaderboardList(list, args);
});

const bossLeaderboard = new Delta(7, (_) => {
    const list = [];
    for (const instance of entities.values()) {
        if (
            (instance.isBoss ||
                instance.type == "miniboss"
            ) &&
            instance.settings.leaderboardable &&
            instance.settings.drawShape
        ) {
            list.push(instance);
        }
    }
    return makeLeaderboardHPList(list);
});

const leaderboards = new Map([
    ["global", globalLeaderboard],
    ["default", defaultLeaderboard],
    ["players", playerLeaderboard],
    ["bosses", bossLeaderboard]
]);

export class DeltaHandler {
    constructor(socketManager) {
        this.subscribers = [];
        this.socketManager = socketManager;
        setInterval(() => this.updateSubscribers(), 250);
    }
    updateSubscribers() {
        minimap.set();
        const minimapUpdate = minimapAll.update();
        const minimapAllTeamsUpdate = minimapAllTeams.update();
        const leaderboardsNow = new Map();
        let leaderboardUpdate;
        let minimapTeamUpdates;
        for (const socket of this.subscribers) {
            minimapTeamUpdates = minimapTeams.update(socket.id, socket.player.body ? socket.player.body.team : socket.player.team);
            if (!socket.status.selectedLeaderboard) {
                socket.status.selectedLeaderboard = "global";
            }
            if (!socket.status.hasSpawned || socket.status.selectedLeaderboard == "stop") {
                continue;
            }
            const sl = socket.status.selectedLeaderboard;
            const getLeaderboard = leaderboards.get(sl) ?? globalLeaderboard;
            let leaderboardNow = leaderboardsNow.get(getLeaderboard);
            if (leaderboardNow === undefined) {
                leaderboardNow = getLeaderboard.compute(
                    (Config.groups || (Config.mode == "ffa" && !Config.tag)) && socket.player.body ? socket.player.body.id : null
                );
                leaderboardsNow.set(getLeaderboard, leaderboardNow);
            }
            leaderboardUpdate = getLeaderboard.updateFrom(socket.id, leaderboardNow);
            const seesAllTeams = socket.status.seesAllTeams || Boolean(socket.player.body?.settings.canSeeInvisible);
            if (seesAllTeams !== socket.status.seesAllTeamsOnMinimap) {
                socket.status.seesAllTeamsOnMinimap = seesAllTeams;
                socket.status.needsNewBroadcast = true;
            }
            const team = seesAllTeams ? minimapAllTeamsUpdate : minimapTeamUpdates;

            if (gameManager.gameHandler.active) {
                for (const e of leaderboardNow) {
                    this.socketManager.sendMockup(e.data[1], socket);
                }
            }

            if (socket.status.needsNewBroadcast) {
                socket.talk(PACKETS.RESET_MINIMAP);
                socket.talk(PACKETS.RESET_LEADERBOARD);
                socket.talk(
                    PACKETS.BROADCAST,
                    ...minimapUpdate.reset,
                    ...(team ? team.reset : [0, 0]),
                    ...(socket.anon ? [0, 0] : leaderboardUpdate.reset)
                );
                socket.status.needsNewBroadcast = false;
            } else {
                socket.talk(
                    PACKETS.BROADCAST,
                    ...minimapUpdate.update,
                    ...(team ? team.update : [0, 0]),
                    ...(socket.anon ? [0, 0] : leaderboardUpdate.update)
                );
            }
            if (socket.status.forceNewBroadcast) {
                socket.talk(PACKETS.RESET_MINIMAP);
                socket.talk(PACKETS.RESET_LEADERBOARD);
                socket.status.needsNewBroadcast = true;
            }
        }
        minimap.mark();
        const time = performance.now();
        for (const socket of this.socketManager.clients) {
            if (socket.status.deathTime && Config.death_screen_timeout >= 0 && time - socket.status.deathTime > Config.death_screen_timeout) {
                socket.status.deathTime = 0;
                socket.kick("Socket closed due to AFK timeout.", "Socket closed due to AFK timeout.");
            }
            if (time - socket.status.lastHeartbeat > Config.max_heartbeat_interval) {
                socket.kick("Lost heartbeat.");
            }
        }
    }
    subscribe(socket) {
        this.subscribers.push(socket);
    }
    unsubscribe(socket) {
        const i = this.subscribers.indexOf(socket);
        if (i !== -1) {
            remove(this.subscribers, i);
        }
    }
};
