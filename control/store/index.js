import { SqliteStore } from "./sqlite.js";

export function createStore(options = {}) {
    return new SqliteStore(options.filename || ":memory:");
}
