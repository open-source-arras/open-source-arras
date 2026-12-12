let crypto = require("crypto");

const TTL = 24 * 60 * 60_000;

function createSaves(store, pepper, options = {}) {
    let now = options.now || (() => Date.now());
    let ttl = options.codeTtlMs || TTL;

    function mac(text) {
        return crypto.createHmac("sha256", pepper).update(text).digest();
    }

    function digest(code) {
        return crypto.createHash("sha256").update(code).digest("hex");
    }

    function parse(value) {
        if (typeof value !== "string") return null;
        let text = value.trim();
        if (text.startsWith("`") && text.endsWith("`")) {
            text = text.slice(1, -1).trim();
        }
        if (text.startsWith("(") && text.endsWith(")")) {
            text = text.slice(1, -1).trim();
        }
        let parts = text.split(":");
        if (parts.length !== 14) return null;
        let expected = mac(parts.slice(0, 13).join(":")).subarray(0, 12).toString("base64");
        return expected === parts[13] ? { code: text } : null;
    }

    function insert(data) {
        let score = Math.floor(Number(data.score));
        let server = String(data.serverId || "").slice(0, 32);
        let mode = String(data.mode || "").slice(0, 96);
        let tank = String(data.tank || "Basic").replace(/:/g, "").slice(0, 64);
        let build = (Array.isArray(data.build) ? data.build : []).map((n) => Math.max(0, Math.floor(Number(n) || 0))).slice(0, 10);
        if (!server || !mode || build.length !== 10) return { ok: false, error: "bad_args" };
        if (!Number.isFinite(score) || score < 750_000) return { ok: false, error: "bad_args" };

        let payload = [server, mode, tank, build.join("/"), score, 0, 0, 0, 0, 0, 0, Math.floor(now() / 1000)].join(":");
        let checksum = mac(crypto.randomBytes(8).toString("hex") + payload).subarray(0, 8).toString("hex");
        let body = checksum + ":" + payload;
        let code = body + ":" + mac(body).subarray(0, 12).toString("base64");

        let createdAt = now();
        let expiresAt = createdAt + ttl;
        store.run(
            "INSERT INTO save_codes (code_hash, code, score, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
            [digest(code), code, score, createdAt, expiresAt]
        );
        return { ok: true, code, expiresAt };
    }

    function read(value) {
        let parsed = parse(value);
        if (!parsed) return { ok: false, error: "unknown" };
        let row = store.get("SELECT * FROM save_codes WHERE code_hash = ?", [digest(parsed.code)]);
        if (!row) return { ok: false, error: "unknown" };
        // Claimed codes are registered and stop ageing out.
        if (!row.expired && !row.discord_id && row.expires_at <= now()) {
            store.run("UPDATE save_codes SET expired = 1 WHERE code_hash = ?", [row.code_hash]);
            row.expired = 1;
        }
        return { ok: true, save: row };
    }

    function claim(value, discordId) {
        if (!discordId) return { ok: false, error: "bad_args" };
        let found = read(value);
        if (!found.ok) return found;
        let row = found.save;
        if (row.expired) return { ok: false, error: "expired" };
        if (row.discarded) return { ok: false, error: "discarded" };
        if (row.used_at) return { ok: false, error: "used" };
        if (row.discord_id && row.discord_id !== discordId) return { ok: false, error: "taken", discordId: row.discord_id };
        if (!row.discord_id) {
            store.run("UPDATE save_codes SET discord_id = ?, claimed_at = ? WHERE code_hash = ?", [discordId, now(), row.code_hash]);
        }
        return { ok: true };
    }

    function list(discordId) {
        if (!discordId) return { ok: true, saves: [] };
        return { ok: true, saves: store.all("SELECT * FROM save_codes WHERE discord_id = ? AND used_at IS NULL ORDER BY claimed_at ASC", [discordId]) };
    }

    function discard(value, discordId) {
        let found = read(value);
        if (!found.ok) return found;
        let row = found.save;
        if (row.expired) return { ok: false, error: "expired" };
        if (!row.discord_id || row.discord_id !== discordId) return { ok: false, error: "not_owner" };
        store.run("DELETE FROM save_codes WHERE code_hash = ?", [row.code_hash]);
        return { ok: true };
    }

    function reinstate(value, discordId) {
        let found = read(value);
        if (!found.ok) return found;
        let row = found.save;
        if (row.expired) return { ok: false, error: "expired" };
        if (!row.discord_id || row.discord_id !== discordId) return { ok: false, error: "forbidden" };
        if (!row.used_at) return { ok: false, error: "not_used" };
        store.run("UPDATE save_codes SET used_at = NULL WHERE code_hash = ?", [row.code_hash]);
        return { ok: true };
    }

    function markUsed(codeHash) {
        store.run("UPDATE save_codes SET used_at = ? WHERE code_hash = ?", [now(), codeHash]);
    }

    function expireDue() {
        store.run("UPDATE save_codes SET expired = 1 WHERE expired = 0 AND discord_id IS NULL AND expires_at <= ?", [now()]);
    }

    return { insert, read, claim, list, discard, reinstate, markUsed, expireDue };
}

module.exports = { createSaves };
