// Postgres driver over node-postgres. Lazy required. Same method shape
// as the sqlite driver.
import { SCHEMA } from "./schema.js";
import { Pool } from "pg";

// Rewrite ? placeholders to $1..$n, skipping ? inside string literals.
function rewritePlaceholders(sql) {
    let out = "";
    let index = 0;
    let quote = null;
    for (let i = 0; i < sql.length; i++) {
        const char = sql[i];
        if (quote) {
            out += char;
            if (char === quote && sql[i - 1] !== "\\") {
                quote = null;
            }
        } else if (char === "'" || char === "\"") {
            quote = char;
            out += char;
        } else if (char === "?") {
            index++;
            out += `$${index}`;
        } else {
            out += char;
        }
    }
    return out;
}

export class PostgresStore {
    constructor(databaseUrl) {
        this.pool = new Pool({ connectionString: databaseUrl });

        // Schema is created once, before first use.
        this.ready = (async () => {
            const client = await this.pool.connect();
            try {
                await client.query(SCHEMA);
            } finally {
                client.release();
            }
        })();

        this.kind = "postgres";
    }
    async query(sql, params = []) {
        await this.ready;
        return this.pool.query(rewritePlaceholders(sql), params);
    }
    async get(sql, params = []) {
        const result = await this.query(sql, params);
        return result.rows[0] || null;
    }
    async all(sql, params = []) {
        const result = await this.query(sql, params);
        return result.rows;
    }
    async run(sql, params = []) {
        const result = await this.query(sql, params);
        return { changes: result.rowCount };
    }
    async exec(sql) {
        await this.query(sql);
    }
    async close() {
        await this.pool.end();
    }
}
