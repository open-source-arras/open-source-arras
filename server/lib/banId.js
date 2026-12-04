let crypto = require("crypto");

function newBanId(type) {
    const prefixes = {
        automod: "B",
        moderator: "M",
        connection: "C",
        user: "U"
    };
    let prefix = prefixes[type] || prefixes.automod;
    return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

// Message shown to the banned player
function banMessage(banId) {
    switch ((banId || "").charAt(0)) {
        case "B":
            return `You have been temporarily banned from the game.\nYou will be able to rejoin after a server restart.\nBan ID: ${banId}`;
        case "C":
            return `Your network has been flagged and is currently restricted.\nIf you are using a VPN or proxy, please turn it off.\nIf you are not using a VPN or proxy of any kind, please contact support at discord.gg/arras.\nConnection ID: ${banId}`;
        case "M":
            return `You have been temporarily banned by a game moderator.\nYou will be able to rejoin after a server restart.\nBan ID: ${banId}`;
        case "U":
            return `You have been permanently banned from the game.\nReason: PLACEHOLDER\nBan ID: ${banId}`;
        default:
            return `Invalid or unknown Ban ID format detected.\nPlease contact the server owner for more details regarding your punishment.\nBan ID: ${banId}`;
    }
}

module.exports = { newBanId, banMessage };
