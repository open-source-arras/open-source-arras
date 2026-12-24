import { gameManager } from "#server/game.js";
import { PACKETS } from "#lib/fasttalk.js";
import { definitionMap } from "#globals";
import { Config } from "#config";

const MIN_SCORE = 750_000;

const NORMAL_MODES = new Set([
    "ffa", "tdm", "open_tdm", "duos", "trios", "squads", "clan_wars",
    "nexus", "classic", "fast", "diep"
]);

function formatRemaining(ms) {
    let seconds = Math.max(1, Math.ceil(ms / 1000));
    const minutes = Math.floor(seconds / 60);
    seconds %= 60;
    const parts = [];
    if (minutes > 0) {
        parts.push(`${minutes} minute${minutes === 1 ? "" : "s"}`);
    }
    if (seconds > 0 || minutes === 0) {
        parts.push(`${seconds} second${seconds === 1 ? "" : "s"}`);
    }
    return parts.join(" and ");
}

export function saveScore(socket) {
    const body = socket && socket.player && socket.player.body;
    if (!body || body.isDead()) {
        return;
    }

    socket.talk(PACKETS.SERVER_MESSAGE, 15_000, [
        "Announcement:",
        "- Save code expiry is changing!",
        "- Unregistered save codes now expire after 24 hours.",
        "- Register your codes immediately using the Discord bot to prevent expiry."
    ].join("\n"));

    const game = gameManager;
    const modes = game.gamemode || [];
    if (Config.sandbox || Config.growth || Config.arms_race || modes.length === 0 || !modes.every((mode) => NORMAL_MODES.has(mode))) {
        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "You cannot save your score in this mode.");
        return;
    }

    const score = Math.floor(body.skill.score);
    if (!Number.isFinite(score) || score < MIN_SCORE) {
        socket.talk(PACKETS.SERVER_MESSAGE, 8_000, "Your score is not high enough to be saved. The minimum requirement to save your score in this mode is 750k.");
        return;
    }

    if (body.savedScore != null && Config.save_score_restore_min > 0 && score - body.savedScore < Config.save_score_restore_min) {
        socket.talk(PACKETS.SERVER_MESSAGE, 8_000, `You must earn at least ${Config.save_score_restore_min / 1000}k score after restoring before you can pause your score.`);
        return;
    }

    const idleFor = Date.now() - Math.max(body.lastMovementTime || 0, body.lastFiredTime || 0);
    if (idleFor < Config.save_score_delay) {
        socket.talk(PACKETS.SERVER_MESSAGE, 8_000, `You must stay still for another ${formatRemaining(Config.save_score_delay - idleFor)} to pause your score.`);
        return;
    }

    if (socket.status.savingScore) {
        return;
    }
    const node = game.nodeClient;
    if (!node || !node.connected) {
        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "Score saving is unavailable right now.");
        return;
    }

    socket.status.savingScore = true;
    node.saveScore({
        serverId: `#${String(game.webProperties.id).replace(/[^A-Za-z0-9_-]/g, "")}`,
        mode: modes.join(","),
        tankLabel: body.label || "Basic",
        tankDefs: (body.defs || []).map((def) => definitionMap.values().find((definition) => definition === def) || def),
        build: body.skill.raw,
        score
    }).then((result) => {
        if (!result || !result.ok || !result.code) {
            socket.status.savingScore = false;
            socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "Score saving is unavailable right now.");
            return;
        }
        if (socket.player && socket.player.body !== body) {
            return;
        }
        if (body.isDead()) {
            return;
        }
        socket.status.saveCode = result.code;
        socket.talk(PACKETS.SERVER_MESSAGE, 8_000, "You have self destructed.");
        body.dontSendDeathMessage = true;
        body.kill();
    }, () => {
        socket.status.savingScore = false;
        socket.talk(PACKETS.SERVER_MESSAGE, 5_000, "Score saving is unavailable right now.");
    });
}
