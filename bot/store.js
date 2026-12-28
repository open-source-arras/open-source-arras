// Bot-local save code store. Same conventions as control (TEXT keys, INTEGER
// timestamps, WAL), but its own file: OSA has no game-side saves yet, so the
// bot owns claims until a player.restore command exists to apply them.
import { mkdirSync } from "fs";
import { join } from "path";
import Database from "better-sqlite3";

export class Saves {
    constructor(dataDir) {
        mkdirSync(dataDir, { recursive: true });
        this.db = new Database(join(dataDir, "saves.db"));
        this.db.pragma("journal_mode = WAL");
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS save_codes (
                code_hash TEXT PRIMARY KEY,
                code TEXT,
                discord_id TEXT,
                used INTEGER DEFAULT 0,
                discarded INTEGER DEFAULT 0,
                claimed_at INTEGER,
                used_at INTEGER
            );
            CREATE INDEX IF NOT EXISTS idx_save_codes_user ON save_codes (discord_id, claimed_at);
        `);

        this.getStmt = this.db.prepare("SELECT * FROM save_codes WHERE code_hash = ?");
        this.listStmt = this.db.prepare("SELECT * FROM save_codes WHERE discord_id = ? ORDER BY claimed_at ASC");
        this.claimStmt = this.db.prepare("INSERT INTO save_codes (code_hash, code, discord_id, used, discarded, claimed_at, used_at) VALUES (?, ?, ?, 0, 0, ?, NULL)");
        this.usedStmt = this.db.prepare("UPDATE save_codes SET used = 1, used_at = ? WHERE code_hash = ?");
        this.unusedStmt = this.db.prepare("UPDATE save_codes SET used = 0, used_at = NULL WHERE code_hash = ?");
        this.discardStmt = this.db.prepare("UPDATE save_codes SET discarded = 1 WHERE code_hash = ?");
    }

    get(hash) {
        return this.getStmt.get(hash) || null;
    }

    listByUser(discordId) {
        return this.listStmt.all(discordId);
    }

    claim(hash, code, discordId, now) {
        return this.claimStmt.run(hash, code, discordId, now);
    }

    markUsed(hash, now) {
        return this.usedStmt.run(hash, now);
    }

    markUnused(hash) {
        return this.unusedStmt.run(hash);
    }

    discard(hash) {
        return this.discardStmt.run(hash);
    }

    close() {
        return this.db.close();
    }
}

// Every node id control ever reported, so $all keeps listing dropped
// servers as offline instead of forgetting them on restart.
// Every node id control ever reported, so $all keeps listing dropped
// servers as offline instead of forgetting them on restart.
export class Seen {
    constructor(dataDir) {
        mkdirSync(dataDir, { recursive: true });
        this.db = new Database(join(dataDir, "seen.db"));
        this.db.pragma("journal_mode = WAL");
        this.db.exec("CREATE TABLE IF NOT EXISTS seen_nodes (node_id TEXT PRIMARY KEY, last_seen INTEGER)");
        this.allStmt = this.db.prepare("SELECT node_id FROM seen_nodes");
        this.touchStmt = this.db.prepare("INSERT INTO seen_nodes (node_id, last_seen) VALUES (?, ?) ON CONFLICT(node_id) DO UPDATE SET last_seen = ?");
    }

    ids() {
        return new Set(this.allStmt.all().map((row) => row.node_id));
    }

    touch(ids, now) {
        const batch = this.db.transaction((list) => {
            for (const id of list) {
                this.touchStmt.run(id, now, now);
            }
        });
        batch([...ids]);
    }

    close() {
        this.db.close();
    }
}
