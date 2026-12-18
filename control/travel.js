import { randomBytes } from "crypto";

const TTL = 30_000;
const MAX_RECORD = 32 * 1024;
const MAX_TOKENS = 500;

export function createTravel(options = {}) {
    const now = options.now || (() => Date.now());
    const ttl = options.travelTtlMs || TTL;
    const tokens = new Map();

    function mint(destNodeId, record) {
        if (!record || typeof record !== "object") {
            return { ok: false, error: "bad_record" };
        }
        const raw = JSON.stringify(record);
        if (raw.length > MAX_RECORD) {
            return { ok: false, error: "record_too_large" };
        }
        const token = randomBytes(24).toString("base64url");
        tokens.set(token, { destNodeId, record: raw, expiresAt: now() + ttl });
        if (tokens.size > MAX_TOKENS) {
            tokens.delete(tokens.keys().next().value);
        }
        return { ok: true, token };
    }

    function redeem(destNodeId, token) {
        const entry = tokens.get(token);
        if (!entry) {
            return { ok: false, error: "unknown_token" };
        }
        if (entry.destNodeId !== destNodeId) {
            return { ok: false, error: "wrong_destination" };
        }
        tokens.delete(token);
        if (entry.expiresAt <= now()) {
            return { ok: false, error: "expired" };
        }
        return { ok: true, record: JSON.parse(entry.record) };
    }

    function expireDue() {
        for (const [token, entry] of tokens) {
            if (entry.expiresAt <= now()) {
                tokens.delete(token);
            }
        }
    }

    return { mint, redeem, expireDue };
}
