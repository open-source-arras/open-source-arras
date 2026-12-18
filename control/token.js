// Player token, arras.io layout (see ../arras-research javascript/token):
// base64 of 24 bytes, Discord user id LE uint64, 8 opaque bytes, expiry
// LE int64 microseconds at byte 16. Our secrets do not expire, the DB does.
import { randomBytes } from "crypto";

const ID_OFFSET = 0;
const EXPIRY_OFFSET = 16;
export const TOKEN_BYTES = 24;
export const NEVER_EXPIRES_MICROS = 253402300799999000n; // 9999-12-31, effectively never

export function mintToken(discordId) {
    const raw = Buffer.alloc(TOKEN_BYTES);
    raw.writeBigUInt64LE(BigInt(discordId), ID_OFFSET);
    randomBytes(8).copy(raw, 8);
    raw.writeBigInt64LE(NEVER_EXPIRES_MICROS, EXPIRY_OFFSET);
    return raw.toString("base64");
}

export function decodeToken(token) {
    const raw = Buffer.from((token || "").toString().trim(), "base64");
    if (raw.length < TOKEN_BYTES) {
        throw new Error("token too short");
    }
    const expiresAt = new Date(Number(raw.readBigInt64LE(EXPIRY_OFFSET) / 1000n));
    return {
        userId: raw.readBigUInt64LE(ID_OFFSET).toString(),
        expiresAt,
        expired: expiresAt <= new Date()
    };
}
