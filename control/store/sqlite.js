// SQLite driver over better-sqlite3, synchronous.
import { SCHEMA } from "./schema.js";
import Database from "better-sqlite3";

export class SqliteStore {
    constructor(filename) {
        this.db = new Database(filename || ":memory:");
        this.db.pragma("busy_timeout = 5000");
        this.db.pragma("journal_mode = WAL");
        this.db.exec(SCHEMA);
        this.kind = "sqlite";
    }
    get(sql, params = []) {
        return this.db.prepare(sql).get(...params) || null;
    }
    all(sql, params = []) {
        return this.db.prepare(sql).all(...params);
    }
    run(sql, params = []) {
        return { changes: this.db.prepare(sql).run(...params).changes };
    }
    exec(sql) {
        this.db.exec(sql);
    }
    close() {
        this.db.close();
    }
}
