let crypto = require("crypto");

const prefixes = {
    automod: "B",
    moderator: "M",
    connection: "C",
    user: "U"
};

function newBanId(type) {
    let prefix = prefixes[type] || prefixes.automod;
    return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

function normalizeBanId(input) {
    let raw = (input || "").toString().trim().toUpperCase();
    if (!raw) return null;
    let ids = Object.values(prefixes);
    let match = raw.match(/^([A-Z])-([0-9A-F]{8})$/);
    if (match) return ids.includes(match[1]) ? `${match[1]}-${match[2].toLowerCase()}` : null;
    if (/^[0-9A-F]{8}$/.test(raw)) return `M-${raw.toLowerCase()}`;
    return null;
}

// Message shown to the banned player
function banMessage(banId, reason = "No reason specified") {
    switch ((banId || "").charAt(0)) {
        case "B":
            return `You have been temporarily banned from the game.\nYou will be able to rejoin after a server restart.\nBan ID: ${banId}`;
        case "C":
            return `Your network has been flagged and is currently restricted.\nIf you are using a VPN or proxy, please turn it off.\nIf you are not using a VPN or proxy of any kind, please contact support at discord.gg/arras.\nConnection ID: ${banId}`;
        case "M":
            return `You have been temporarily banned by a game moderator.\nYou will be able to rejoin after a server restart.\nBan ID: ${banId}`;
        case "U":
            return `You have been banned from the game.\nReason: ${reason}\nBan ID: ${banId}`; // TODO: Check if "permanently" still exists in the ban msg since it used the same ID as this ("U-{banId}"), and find a new way to check for this case if so
        default:
            return `Invalid or unknown Ban ID format detected.\nPlease contact the server owner for more details regarding your punishment.\nBan ID: ${banId}`;
    }
}

module.exports = { newBanId, normalizeBanId, banMessage };
