import { SqliteStore } from "./sqlite.js";

// SQLite in the data dir. One driver, one file, shared by standalone and
// embedded control.
export function openStore(options = {}) {
    return new SqliteStore(options.filename || ":memory:");
}
