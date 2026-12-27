// $auth codes become per-user secrets. Secrets are HMACs with a
// control-side pepper. Nothing here is logged.
import { createHmac, randomInt } from "crypto";
import { mintToken, decodeToken } from "./token.js";

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;
const MAX_CODE_ATTEMPTS = 10;

export class Auth {
    constructor(secret, pepper, options) {
        if (!pepper) {
            throw new Error("auth needs a pepper");
        }

        if (!options.perms) {
            throw new Error("auth needs permissions for identity lookups");
        }

        this.secret = secret;
        this.pepper = pepper;
        this.perms = options.perms;
        this.now = options.now || (() => Date.now());
        this.codeTtlMs = options.codeTtlMs || 3 * 60_000;
        this.lastUsed = new Map();
        this.lastUsedThrottleMs = options.lastUsedThrottleMs || 10 * 60_000;
    }

    hmacSecret(secret) {
        return createHmac("sha256", this.pepper).update(secret).digest("hex");
    }

    randomCode() {
        let out = "";
        for (let i = 0; i < CODE_LENGTH; i++) {
            out += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
        }
        return out;
    }

    async pruneCodes(discordId = null) {
        if (discordId) {
            this.store.run("DELETE FROM auth_codes WHERE discord_id = ? AND expires_at <= ?", [discordId, this.now()]);
        } else {
            this.store.run("DELETE FROM auth_codes WHERE expires_at <= ?", [this.now()]);
        }
    }

    async mintCode(discordId) {
        discordId = discordId.toString();
        await this.pruneCodes(discordId);
        const code = this.randomCode();
        const expiresAt = this.now() + this.codeTtlMs;
        this.store.run("INSERT INTO auth_codes (code_hash, discord_id, expires_at, attempts) VALUES (?, ?, ?, 0)", [this.hmacSecret(code), discordId, expiresAt]);
        return { ok: true, code, expiresAt };
    }

    async redeem(code) {
        if (typeof code !== "string") {
            return { ok: false, error: "bad_code" };
        }
        const row = this.store.get("SELECT * FROM auth_codes WHERE code_hash = ?", [this.hmacSecret(code.trim().toUpperCase())]);
        if (!row) {
            return { ok: false, error: "bad_code" };
        }
        const attempts = row.attempts + 1;
        this.store.run("UPDATE auth_codes SET attempts = ? WHERE code_hash = ?", [attempts, row.code_hash]);
        if (row.expires_at <= this.now() || attempts > MAX_CODE_ATTEMPTS) {
            this.store.run("DELETE FROM auth_codes WHERE code_hash = ?", [row.code_hash]);
            return { ok: false, error: "bad_code" };
        }
        this.store.run("DELETE FROM auth_codes WHERE code_hash = ?", [row.code_hash]);
        const secret = mintToken(row.discord_id);
        this.store.run("INSERT INTO secrets (hash, discord_id, created_at, last_used_at) VALUES (?, ?, ?, ?)", [this.hmacSecret(secret), row.discord_id, this.now(), this.now()]);
        return { ok: true, secret, discordId: row.discord_id };
    }

    // Hash the raw secret from the node link. We store only the hash.
    async resolveSecret(secret) {
        if (typeof secret !== "string" || secret.length === 0) {
            return null;
        }
        const row = this.store.get("SELECT * FROM secrets WHERE hash = ?", [this.hmacSecret(secret)]);
        if (!row) {
            return null;
        }
        // The token names its owner too; distrust a row it disagrees with.
        try {
            if (decodeToken(secret).userId !== row.discord_id) {
                return null;
            }
        } catch {
            return null;
        }
        const identity = await this.perms.identityFor(row.discord_id);
        if (!identity) {
            return null;
        }
        const last = this.lastUsed.get(row.hash) || 0;
        if (this.now() - last > this.lastUsedThrottleMs) {
            this.lastUsed.set(row.hash, this.now());
            this.store.run("UPDATE secrets SET last_used_at = ? WHERE hash = ?", [this.now(), row.hash]);
        }
        return identity;
    }

    // Revoking forgets the secret outright, the row is deleted.
    async revokeSecret(secret) {
        if (typeof secret !== "string") {
            return false;
        }
        return this.revokeHash(this.hmacSecret(secret));
    }

    async revokeHash(hash) {
        const result = this.store.run("DELETE FROM secrets WHERE hash = ?", [hash]);
        return result.changes > 0;
    }

    async secretsFor(discordId) {
        return this.store.all("SELECT hash, discord_id, created_at, last_used_at FROM secrets WHERE discord_id = ? ORDER BY created_at DESC", [discordId]);
    }

    async allSecrets() {
        return this.store.all("SELECT hash, discord_id, created_at, last_used_at FROM secrets ORDER BY created_at DESC LIMIT 500");
    }
}
