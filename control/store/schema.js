// Shared schema. One dialect: TEXT primary keys (no autoincrement),
// TEXT/INTEGER columns only, JSON in TEXT, ms timestamps, ? placeholders.
const SAVE_CODES = `
CREATE TABLE IF NOT EXISTS save_codes (
    secret TEXT PRIMARY KEY,
    server TEXT NOT NULL,
    mode TEXT NOT NULL,
    tank_label TEXT NOT NULL,
    tank_defs TEXT,
    build TEXT NOT NULL,
    score INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    discord_id TEXT,
    claimed_at INTEGER,
    used_at INTEGER,
    expired INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_save_codes_user ON save_codes (discord_id, claimed_at);
`;

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
    discord_id TEXT PRIMARY KEY,
    type TEXT DEFAULT 'player',
    flags TEXT,
    class TEXT,
    name_color TEXT,
    spawn_as TEXT,
    allow_editor INTEGER DEFAULT 0,
    revoked INTEGER DEFAULT 0,
    username TEXT,
    created_at INTEGER,
    updated_at INTEGER
);
CREATE TABLE IF NOT EXISTS secrets (
    hash TEXT PRIMARY KEY,
    discord_id TEXT,
    created_at INTEGER,
    last_used_at INTEGER
);
CREATE TABLE IF NOT EXISTS auth_codes (
    code_hash TEXT PRIMARY KEY,
    discord_id TEXT,
    expires_at INTEGER,
    attempts INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS bans (
    id TEXT PRIMARY KEY,
    ip TEXT,
    reason TEXT,
    actor TEXT,
    created_at INTEGER,
    expires_at INTEGER
);
${SAVE_CODES}
CREATE TABLE IF NOT EXISTS restore_bans (
    discord_id TEXT PRIMARY KEY,
    actor TEXT,
    reason TEXT,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS kv (
    key TEXT PRIMARY KEY,
    value TEXT
);
`;

export async function migrateStore(store) {
    const versionRow = store.get("SELECT value FROM kv WHERE key = 'schema_version'");
    let version = versionRow ? parseInt(versionRow.value) : 0;
    if (version < 1) {
        // Display names are no longer stored, drop the column where it exists.
        try {
            store.run("ALTER TABLE users DROP COLUMN name");
        } catch {
            // Already gone, or an old sqlite without DROP COLUMN. Either way
            // the column stays unread and unwritten from here on.
        }
        store.run("INSERT INTO kv (key, value) VALUES ('schema_version', '1') ON CONFLICT(key) DO UPDATE SET value = '1'");
        version = 1;
    }
    if (version < 2) {
        // Permission levels became named types, backfill from the old ranks.
        try {
            store.run("ALTER TABLE users ADD COLUMN type TEXT DEFAULT 'player'");
            store.run("UPDATE users SET type = CASE level WHEN 2 THEN 'arena-supervisor' WHEN 3 THEN 'arena-operator' WHEN 4 THEN 'beta-tester' WHEN 5 THEN 'game-mod' WHEN 6 THEN 'game-admin' WHEN 7 THEN 'developer' ELSE 'player' END");
            store.run("ALTER TABLE users DROP COLUMN level");
        } catch {
            // Fresh databases already have the column without the old one.
        }
        store.run("INSERT INTO kv (key, value) VALUES ('schema_version', '2') ON CONFLICT(key) DO UPDATE SET value = '2'");
        version = 2;
    }
    if (version < 3) {
        // The audit log is gone, take its table with it.
        store.run("DROP TABLE IF EXISTS audit");
        store.run("INSERT INTO kv (key, value) VALUES ('schema_version', '3') ON CONFLICT(key) DO UPDATE SET value = '3'");
        version = 3;
    }
    if (version < 4) {
        // Revocation deletes rows outright now, the flag column goes too.
        try {
            store.run("ALTER TABLE secrets DROP COLUMN revoked");
        } catch {
            // Already gone, or an old sqlite without DROP COLUMN.
        }
        store.run("INSERT INTO kv (key, value) VALUES ('schema_version', '4') ON CONFLICT(key) DO UPDATE SET value = '4'");
        version = 4;
    }
    if (version < 5) {
        // Permission types moved to types.json, the table is gone.
        store.run("DROP TABLE IF EXISTS types");
        store.run("INSERT INTO kv (key, value) VALUES ('schema_version', '5') ON CONFLICT(key) DO UPDATE SET value = '5'");
    }
    if (version < 6) {
        // Editor access became a per-user grant.
        try {
            store.run("ALTER TABLE users ADD COLUMN allow_editor INTEGER DEFAULT 0");
        } catch {
            // Fresh databases already have the column.
        }
        store.run("INSERT INTO kv (key, value) VALUES ('schema_version', '6') ON CONFLICT(key) DO UPDATE SET value = '6'");
    }
    if (version < 7) {
        // Discord username is stored from $login so the in-game $identity
        // card can show it. Users who never ran $login stay <unknown>.
        try {
            store.run("ALTER TABLE users ADD COLUMN username TEXT");
        } catch {
            // Fresh databases already have the column.
        }
        store.run("INSERT INTO kv (key, value) VALUES ('schema_version', '7') ON CONFLICT(key) DO UPDATE SET value = '7'");
        version = 7;
    }
    if (version < 8) {
        // Save codes moved from the bot's local file to control so expiry
        // survives bot restarts and a node can keep saving while it is down.
        store.run("INSERT INTO kv (key, value) VALUES ('schema_version', '8') ON CONFLICT(key) DO UPDATE SET value = '8'");
    }
    if (version < 9) {
        // Codes keep their fields apart now. Reuse the old signature as the
        // secret so codes already handed out keep working.
        const hasCodeHash = store.all("PRAGMA table_info(save_codes)").some((column) => column.name === "code_hash");
        if (hasCodeHash) {
            const rows = store.all("SELECT * FROM save_codes WHERE discarded = 0");
            store.run("DROP TABLE save_codes");
            store.exec(SAVE_CODES);
            for (const row of rows) {
                const parts = String(row.code || "").split(":");
                const secret = parts[parts.length - 1];
                if (!secret) {
                    continue;
                }
                const build = String(parts[4] || "").split("/").map(Number).filter(Number.isFinite);
                store.run(
                    "INSERT INTO save_codes (secret, server, mode, tank_label, tank_defs, build, score, created_at, expires_at, discord_id, claimed_at, used_at, expired) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    [secret, parts[1] || "", parts[2] || "", parts[3] || "", null, JSON.stringify(build), row.score, row.created_at, row.expires_at, row.discord_id, row.claimed_at, row.used_at, row.expired || 0]
                );
            }
        }
        store.run("INSERT INTO kv (key, value) VALUES ('schema_version', '9') ON CONFLICT(key) DO UPDATE SET value = '9'");
    }
}
