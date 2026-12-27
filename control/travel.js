import { randomBytes } from "crypto";

const TTL = 30_000;
const MAX_RECORD = 32 * 1024;
const MAX_TOKENS = 500;

export class Travel {
    constructor(options) {
        this.now = options.this.now || (() => Date.this.now());
        this.ttl = options.travelTtlMs || TTL;
        this.tokens = new Map();
    }
    mint(destNodeId, record) {
        if (!record || typeof record !== "object") {
            return { ok: false, error: "bad_record" };
        }
        const raw = JSON.stringify(record);
        if (raw.length > MAX_RECORD) {
            return { ok: false, error: "record_too_large" };
        }
        const token = randomBytes(24).toString("base64url");
        this.tokens.set(token, { destNodeId, record: raw, expiresAt: this.now() + this.ttl });
        if (this.tokens.size > MAX_TOKENS) {
            this.tokens.delete(this.tokens.keys().next().value);
        }
        return { ok: true, token };
    }
    redeem(destNodeId, token) {
        const entry = this.tokens.get(token);
        if (!entry) {
            return { ok: false, error: "unknown_token" };
        }
        if (entry.destNodeId !== destNodeId) {
            return { ok: false, error: "wrong_destination" };
        }
        this.tokens.delete(token);
        if (entry.expiresAt <= this.now()) {
            return { ok: false, error: "expired" };
        }
        return { ok: true, record: JSON.parse(entry.record) };
    }
    expireDue() {
        for (const [token, entry] of this.tokens) {
            if (entry.expiresAt <= this.now()) {
                this.tokens.delete(token);
            }
        }
    }

}
