let crypto = require("crypto");

const PREFIXES = { automod: "B", moderator: "M", connection: "C", user: "U" };

function newBanId(kind) {
    let prefix = PREFIXES[kind] || PREFIXES.automod;
    return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

// Message shown to the banned player
function banMessage(banId) {
    switch ((banId || "").charAt(0)) {
        case "C":
            return `Your network has been flagged and is currently restricted.\nIf you are using a VPN or proxy, please turn it off.\nIf you are not using a VPN or proxy of any kind, please contact support at discord.gg/arras.\nConnection ID: ${banId}`;
        case "U":
            return `You have been permanently banned from the game.\nReason: \nBan ID: ${banId}`;
        case "M":
            return `You have been temporarily banned by a game moderator.\nYou will be able to rejoin after a server restart.\nBan ID: ${banId}`;
        default:
            return `You have been temporarily banned from the game.\nYou will be able to rejoin after a server restart.\nBan ID: ${banId}`;
    }
}

module.exports = { newBanId, banMessage };
