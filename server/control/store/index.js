import { PostgresStore } from "./postgres.js";
import { SqliteStore } from "./sqlite.js";

// Pick a driver from the database URL. Empty means SQLite in the data dir,
// a postgres:// URL means Postgres (npm install pg first).
export function openStore(options = {}) {
    const databaseUrl = options.databaseUrl || "";
    if (databaseUrl.startsWith("postgres")) {
        return new PostgresStore(databaseUrl);
    }
    return new SqliteStore(options.filename || ":memory:");
}
