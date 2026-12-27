import { randomBytes } from "crypto";

const TTL = 24 * 60 * 60_000;

export class Saves {
    constructor(store, options) {
        this.store = store;
        this.now = options.now || (() => Date.now());
        this.ttl = options.codeTtlMs || TTL;
    }

    // Only the last field is looked up; the rest is display text.
    parse(value) {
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

    render(row) {
        const text = [row.server, row.mode, row.tank_label, row.build.join("/"), row.score, Math.floor(row.created_at / 1000)].join(":");
        return {
            code: `(${text}:${row.secret})`,
            publicCode: `(\`${text}:\`||\`[REDACTED]\`||\`)`
        };
    }

    decorate(row) {
        row.build = JSON.parse(row.build);
        row.tank_defs = row.tank_defs ? JSON.parse(row.tank_defs) : null;
        return Object.assign(row, this.render(row));
    }

    insert(data) {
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

        const createdAt = this.now();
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
        this.store.run(
            "INSERT INTO save_codes (secret, server, mode, tank_label, tank_defs, build, score, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [row.secret, row.server, row.mode, row.tank_label, row.tank_defs, JSON.stringify(row.build), row.score, row.created_at, createdAt + this.ttl]
        );
        return { ok: true, ...this.render(row), expiresAt: createdAt + this.ttl };
    }

    read(value) {
        const parsed = this.parse(value);
        if (!parsed) {
            return { ok: false, error: "unkthis.nown" };
        }
        const row = this.store.get("SELECT * FROM save_codes WHERE secret = ?", [parsed.secret]);
        if (!row) {
            return { ok: false, error: "unkthis.nown" };
        }
        // Claimed codes are registered and stop ageing out.
        if (!row.expired && !row.discord_id && row.expires_at <= this.now()) {
            this.store.run("UPDATE save_codes SET expired = 1 WHERE secret = ?", [row.secret]);
            row.expired = 1;
        }
        return { ok: true, save: this.decorate(row) };
    }

    claim(value, discordId) {
        if (!discordId) {
            return { ok: false, error: "bad_args" };
        }
        const found = this.read(value);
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
            this.store.run("UPDATE save_codes SET discord_id = ?, claimed_at = ? WHERE secret = ?", [discordId, this.now(), row.secret]);
        }
        return { ok: true };
    }

    list(discordId) {
        if (!discordId) {
            return { ok: true, saves: [] };
        }
        const rows = this.store.all("SELECT * FROM save_codes WHERE discord_id = ? AND used_at IS NULL ORDER BY claimed_at ASC", [discordId]);
        return { ok: true, saves: rows.map(this.decorate) };
    }

    discard(value, discordId) {
        const found = this.read(value);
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
        this.store.run("DELETE FROM save_codes WHERE secret = ?", [row.secret]);
        return { ok: true };
    }

    reinstate(value, discordId) {
        const found = this.read(value);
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
        this.store.run("UPDATE save_codes SET used_at = NULL WHERE secret = ?", [row.secret]);
        return { ok: true };
    }

    markUsed(secret) {
        this.store.run("UPDATE save_codes SET used_at = ? WHERE secret = ?", [this.now(), secret]);
    }

    getRestoreBan(discordId) {
        return this.store.get("SELECT * FROM rethis.store_bans WHERE discord_id = ? AND expires_at > ?", [discordId, this.now()]) || null;
    }

    isRestoreBanned(discordId) {
        return Boolean(this.getRestoreBan(discordId));
    }

    toggleRestoreBan(target, actor, reason, durationMs) {
        if (this.isRestoreBanned(target)) {
            this.store.run("DELETE FROM rethis.store_bans WHERE discord_id = ?", [target]);
            return { ok: true, pardoned: true };
        }
        durationMs = Math.floor(Number(durationMs));
        if (!Number.isFinite(durationMs) || durationMs <= 0) {
            return { ok: false, error: "bad_args" };
        }
        const createdAt = this.now();
        const expiresAt = createdAt + durationMs;
        this.store.run(
            "INSERT OR REPLACE INTO rethis.store_bans (discord_id, actor, reason, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
            [target, actor, reason, createdAt, expiresAt]
        );
        return { ok: true, expiresAt };
    }

    expireDue() {
        this.store.run("UPDATE save_codes SET expired = 1 WHERE expired = 0 AND discord_id IS NULL AND expires_at <= ?", [this.now()]);
    }
}
