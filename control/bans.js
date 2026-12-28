// IP bans on net.BlockList. Version bumps are one atomic UPDATE.
import { isIP, BlockList } from "net";
import { newId } from "./protocol.js";

export class Bans {
    constructor(store, options) {
        this.store = store;
        this.now = options.now ?? (() => Date.now());
    }

    validIp(ip) {
        if (typeof ip !== "string") {
            return false;
        }
        if (ip.includes("/")) {
            const [base, mask] = ip.split("/");
            if (!isIP(base)) {
                return false;
            }
            const bits = Number(mask);
            const max = base.includes(":") ? 128 : 32;
            return Number.isInteger(bits) && bits >= 0 && bits <= max;
        }
        return isIP(ip) !== 0;
    }

    async bumpVersion() {
        this.store.run(
            "INSERT INTO kv (key, value) VALUES ('ban_version', '1') " +
            "ON CONFLICT(key) DO UPDATE SET value = CAST(kv.value AS INTEGER) + 1"
        );
        const row = this.store.get("SELECT value FROM kv WHERE key = 'ban_version'");
        return Number(row.value);
    }

    async version() {
        const row = this.store.get("SELECT value FROM kv WHERE key = 'ban_version'");
        return row ? Number(row.value) : 0;
    }

    async addBan({ ip, reason = "", actor = "", expiresAt = null }) {
        if (!this.validIp(ip)) {
            return { ok: false, error: "bad_ip" };
        }
        const entry = {
            id: newId(),
            ip,
            reason: reason.toString().slice(0, 300),
            actor: actor.toString().slice(0, 100),
            createdAt: this.now(),
            expiresAt
        };
        this.store.run(
            "INSERT INTO bans (id, ip, reason, actor, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)",
            [entry.id, entry.ip, entry.reason, entry.actor, entry.createdAt, entry.expiresAt]
        );
        entry.version = await this.bumpVersion();
        return { ok: true, ban: entry };
    }

    async removeBan(id) {
        const result = this.store.run("DELETE FROM bans WHERE id = ?", [id]);
        if (result.changes === 0) {
            return { ok: false, error: "unknown_ban" };
        }
        return { ok: true, version: await this.bumpVersion() };
    }

    async prune() {
        this.store.run("DELETE FROM bans WHERE expires_at IS NOT NULL AND expires_at <= ?", [this.now()]);
    }

    async listBans() {
        await this.prune();
        return this.store.all("SELECT * FROM bans ORDER BY created_at DESC");
    }

    async checkIp(ip) {
        if (typeof ip !== "string" || ip.length === 0) {
            return null;
        }
        await this.prune();
        const bans = this.store.all("SELECT * FROM bans");
        for (const ban of bans) {
            try {
                const rules = new BlockList();
                if (ban.ip.includes("/")) {
                    const [base, mask] = ban.ip.split("/");
                    rules.addSubnet(base, Number(mask));
                } else {
                    rules.addAddress(ban.ip);
                }
                if (rules.check(ip)) {
                    return ban;
                }
            } catch {
                continue;
            }
        }
        return null;
    }
}
