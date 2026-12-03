let crypto = require("crypto");

const PREFIXES = { automod: "B", moderator: "M", connection: "C", user: "U" };

function newBanId(kind) {
    let prefix = PREFIXES[kind] || PREFIXES.automod;
    return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

module.exports = { newBanId };
