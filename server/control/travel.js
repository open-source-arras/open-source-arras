let crypto = require("crypto");

const TTL = 30_000;
const MAX_RECORD = 32 * 1024;
const MAX_TOKENS = 500;

function createTravel(options = {}) {
    let now = options.now || (() => Date.now());
    let ttl = options.travelTtlMs || TTL;
    let tokens = new Map();

    function mint(destNodeId, record) {
        if (!record || typeof record !== "object") return { ok: false, error: "bad_record" };
        let raw = JSON.stringify(record);
        if (raw.length > MAX_RECORD) return { ok: false, error: "record_too_large" };
        let token = crypto.randomBytes(24).toString("base64url");
        tokens.set(token, { destNodeId, record: raw, expiresAt: now() + ttl });
        if (tokens.size > MAX_TOKENS) tokens.delete(tokens.keys().next().value);
        return { ok: true, token };
    }

    function redeem(destNodeId, token) {
        let entry = tokens.get(token);
        if (!entry) return { ok: false, error: "unknown_token" };
        if (entry.destNodeId !== destNodeId) return { ok: false, error: "wrong_destination" };
        tokens.delete(token);
        if (entry.expiresAt <= now()) return { ok: false, error: "expired" };
        return { ok: true, record: JSON.parse(entry.record) };
    }

    function expireDue() {
        for (let [token, entry] of tokens) {
            if (entry.expiresAt <= now()) tokens.delete(token);
        }
    }

    return { mint, redeem, expireDue };
}

module.exports = { createTravel };
