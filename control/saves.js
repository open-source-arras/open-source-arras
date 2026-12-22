import { randomBytes } from "crypto";

const TTL = 24 * 60 * 60_000;

export function createSaves(store, options = {}) {
    const now = options.now || (() => Date.now());
    const ttl = options.codeTtlMs || TTL;

    // Only the last field is looked up; the rest is display text.
    function parse(value) {
        if (typeof value !== "string") {
            return null;
        }
        let text = value.trim();
        if (text.startsWith("`") && text.endsWith("`")) {
            text = text.slice(1, -1).trim();
        }
        if (text.startsWith("(") && text.endsWith(")")) {
            text = text.slice(1, -1).trim();
        }
        const parts = text.split(":");
        if (parts.length < 2) {
            return null;
        }
        const secret = parts.pop();
        return secret ? { secret } : null;
    }

    function render(row) {
        const text = [row.server, row.mode, row.tank_label, row.build.join("/"), row.score, Math.floor(row.created_at / 1000)].join(":");
        return {
            code: `(${text}:${row.secret})`,
            publicCode: `(\`${text}:\`||\`[REDACTED]\`||\`)`
        };
    }

    function decorate(row) {
        row.build = JSON.parse(row.build);
        row.tank_defs = row.tank_defs ? JSON.parse(row.tank_defs) : null;
        return Object.assign(row, render(row));
    }

    function insert(data) {
        const score = Math.floor(Number(data.score));
        const server = String(data.serverId || "").replace(/:/g, "").slice(0, 32);
        const mode = String(data.mode || "").replace(/:/g, "").slice(0, 96);
        const label = String(data.tankLabel || data.tank || "Basic").replace(/:/g, "").slice(0, 64);
        const defs = (Array.isArray(data.tankDefs) ? data.tankDefs : [])
            .map((key) => String(key).replace(/:/g, "").slice(0, 96))
            .filter(Boolean)
            .slice(0, 8);
        const build = (Array.isArray(data.build) ? data.build : []).map((n) => Math.max(0, Math.floor(Number(n) || 0))).slice(0, 10);
        if (!server || !mode || build.length !== 10) {
            return { ok: false, error: "bad_args" };
        }
        if (!Number.isFinite(score) || score < 750_000) {
            return { ok: false, error: "bad_args" };
        }

        const createdAt = now();
        const row = {
            secret: randomBytes(16).toString("base64url"),
            server,
            mode,
            tank_label: label,
            tank_defs: defs.length ? JSON.stringify(defs) : null,
            build,
            score,
            created_at: createdAt
        };
        store.run(
            "INSERT INTO save_codes (secret, server, mode, tank_label, tank_defs, build, score, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [row.secret, row.server, row.mode, row.tank_label, row.tank_defs, JSON.stringify(row.build), row.score, row.created_at, createdAt + ttl]
        );
        return { ok: true, ...render(row), expiresAt: createdAt + ttl };
    }

    function read(value) {
        const parsed = parse(value);
        if (!parsed) {
            return { ok: false, error: "unknown" };
        }
        const row = store.get("SELECT * FROM save_codes WHERE secret = ?", [parsed.secret]);
        if (!row) {
            return { ok: false, error: "unknown" };
        }
        // Claimed codes are registered and stop ageing out.
        if (!row.expired && !row.discord_id && row.expires_at <= now()) {
            store.run("UPDATE save_codes SET expired = 1 WHERE secret = ?", [row.secret]);
            row.expired = 1;
        }
        return { ok: true, save: decorate(row) };
    }

    function claim(value, discordId) {
        if (!discordId) {
            return { ok: false, error: "bad_args" };
        }
        const found = read(value);
        if (!found.ok) {
            return found;
        }
        const row = found.save;
        if (row.expired) {
            return { ok: false, error: "expired" };
        }
        if (row.used_at) {
            return { ok: false, error: "used" };
        }
        if (row.discord_id && row.discord_id !== discordId) {
            return { ok: false, error: "taken", discordId: row.discord_id };
        }
        if (!row.discord_id) {
            store.run("UPDATE save_codes SET discord_id = ?, claimed_at = ? WHERE secret = ?", [discordId, now(), row.secret]);
        }
        return { ok: true };
    }

    function list(discordId) {
        if (!discordId) {
            return { ok: true, saves: [] };
        }
        const rows = store.all("SELECT * FROM save_codes WHERE discord_id = ? AND used_at IS NULL ORDER BY claimed_at ASC", [discordId]);
        return { ok: true, saves: rows.map(decorate) };
    }

    function discard(value, discordId) {
        const found = read(value);
        if (!found.ok) {
            return found;
        }
        const row = found.save;
        if (row.expired) {
            return { ok: false, error: "expired" };
        }
        if (!row.discord_id || row.discord_id !== discordId) {
            return { ok: false, error: "not_owner" };
        }
        store.run("DELETE FROM save_codes WHERE secret = ?", [row.secret]);
        return { ok: true };
    }

    function reinstate(value, discordId) {
        const found = read(value);
        if (!found.ok) {
            return found;
        }
        const row = found.save;
        if (row.expired) {
            return { ok: false, error: "expired" };
        }
        if (!row.discord_id || row.discord_id !== discordId) {
            return { ok: false, error: "forbidden" };
        }
        if (!row.used_at) {
            return { ok: false, error: "not_used" };
        }
        store.run("UPDATE save_codes SET used_at = NULL WHERE secret = ?", [row.secret]);
        return { ok: true };
    }

    function markUsed(secret) {
        store.run("UPDATE save_codes SET used_at = ? WHERE secret = ?", [now(), secret]);
    }

    function getRestoreBan(discordId) {
        return store.get("SELECT * FROM restore_bans WHERE discord_id = ? AND expires_at > ?", [discordId, now()]) || null;
    }

    function isRestoreBanned(discordId) {
        return Boolean(getRestoreBan(discordId));
    }

    function toggleRestoreBan(target, actor, reason, durationMs) {
        if (isRestoreBanned(target)) {
            store.run("DELETE FROM restore_bans WHERE discord_id = ?", [target]);
            return { ok: true, pardoned: true };
        }
        durationMs = Math.floor(Number(durationMs));
        if (!Number.isFinite(durationMs) || durationMs <= 0) {
            return { ok: false, error: "bad_args" };
        }
        const createdAt = now();
        const expiresAt = createdAt + durationMs;
        store.run(
            "INSERT OR REPLACE INTO restore_bans (discord_id, actor, reason, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
            [target, actor, reason, createdAt, expiresAt]
        );
        return { ok: true, expiresAt };
    }

    function expireDue() {
        store.run("UPDATE save_codes SET expired = 1 WHERE expired = 0 AND discord_id IS NULL AND expires_at <= ?", [now()]);
    }

    return { insert, read, claim, list, discard, reinstate, markUsed, expireDue, getRestoreBan, isRestoreBanned, toggleRestoreBan };
}
