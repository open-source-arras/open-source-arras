// Local operator panel: static files plus the permission api. Caller
// binds this to loopback only.
import { readFile } from "fs";
import { join, sep } from "path";
import { keyOk } from "./protocol.js";

const MAX_BODY_BYTES = 1024 * 1024;
const MIME = {
    html: "text/html",
    js: "application/javascript",
    css: "text/css",
    json: "application/json",
    png: "image/png",
    svg: "image/svg+xml",
    ico: "image/x-icon"
};

// Bad input becomes a 400 downstream instead of a hung 500.
function safeDecode(text) {
    try {
        return { ok: true, value: decodeURIComponent(text) };
    } catch {
        return { ok: false, value: text };
    }
}

function json(res, code, body, extraHeaders = {}) {
    res.writeHead(code, { "Content-Type": "application/json", ...extraHeaders });
    res.end(JSON.stringify(body));
}

function readBody(req) {
    return new Promise((resolve) => {
        let bytes = 0;
        const chunks = [];
        req.on("data", (chunk) => {
            bytes += chunk.length;
            if (bytes <= MAX_BODY_BYTES) {
                chunks.push(chunk);
            }
        });
        req.on("end", () => {
            if (bytes > MAX_BODY_BYTES) {
                resolve({ ok: false, error: "body_too_large" });
                return;
            }
            const text = Buffer.concat(chunks).toString();
            if (!text) {
                resolve({ ok: true, body: {} });
                return;
            }
            try {
                resolve({ ok: true, body: JSON.parse(text) });
            } catch {
                resolve({ ok: false, error: "bad_json" });
            }
        });
        req.on("error", () => resolve({ ok: false, error: "bad_body" }));
    });
}

function serveStatic(req, res, staticDir, pathname) {
    const file = pathname === "/" ? "index.html" : pathname.slice(1);
    const filePath = join(staticDir, file);
    if (!filePath.startsWith(staticDir + sep)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
    }
    readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404);
            res.end("Not found");
            return;
        }
        const extension = file.split(".").pop();
        res.writeHead(200, { "Content-Type": MIME[extension] || "application/octet-stream" });
        res.end(data);
    });
}

function bearer(req) {
    const header = req.headers.authorization || "";
    return header.startsWith("Bearer ") ? header.slice(7) : "";
}

function clientIp(req) {
    return (req.socket && req.socket.remoteAddress) || "unknown";
}

function camelSecrets(rows) {
    return rows.map((row) => ({
        hash: row.hash,
        discordId: row.discord_id,
        createdAt: row.created_at,
        lastUsedAt: row.last_used_at
    }));
}
export class Panel {
    constructor({ registry, perms, auth, hub, staticDir, panelKey }) {
        this.registry = registry;
        this.perms = perms;
        this.auth = auth;
        this.hub = hub;
        this.staticDir = staticDir;
        this.panelKey = panelKey;
        this.strikes = new Map();
    }

    isBlocked(req) {
        const entry = this.strikes.get(clientIp(req));
        if (!entry) {
            return false;
        }
        if (Date.now() > entry.until) {
            this.strikes.delete(clientIp(req));
            return false;
        }
        return true;
    }

    strike(req) {
        const ip = clientIp(req);
        const entry = this.strikes.get(ip) || { count: 0, until: 0 };
        entry.count++;
        if (entry.count >= 5) {
            entry.until = Date.now() + 60_000;
            entry.count = 0;
        }
        this.strikes.set(ip, entry);
    }

    async handler(req, res) {
        // Loopback only: remoteAddress, not proxy headers.
        if (!isLoopbackIp((req.socket && req.socket.remoteAddress) || "")) {
            res.writeHead(403);
            res.end("Forbidden");
            return;
        }
        const pathname = (req.url || "").split("?")[0];
        if (pathname.startsWith("/panel/")) {
            // No key configured means open on loopback. A unique key, once
            // set, gates everything behind it.
            if (this.panelKey && (
                this.isBlocked(req) ||
                !keyOk(bearer(req), this.panelKey)
            )) {
                this.strike(req);
                json(res, 401, { ok: false, error: "unauthorized" }, { "WWW-Authenticate": "Bearer" });
                return;
            }
        }
        const query = {};
        if (req.url.includes("?")) {
            for (const part of req.url.split("?")[1].split("&")) {
                const [key, value] = part.split("=");
                const decodedKey = safeDecode(key);
                const decodedValue = safeDecode(value || "");
                if (!decodedKey.ok || !decodedValue.ok) {
                    json(res, 400, { ok: false, error: "bad_query" });
                    return;
                }
                query[decodedKey.value] = decodedValue.value;
            }
        }
        if (!pathname.startsWith("/panel/")) {
            if (req.method !== "GET") {
                res.writeHead(405);
                res.end("Method not allowed");
                return;
            }
            serveStatic(req, res, this.staticDir, pathname);
            return;
        }

        let body = {};
        if (req.method === "POST" || req.method === "PUT") {
            const contentType = req.headers["content-type"] || "";
            if (contentType && !contentType.includes("application/json")) {
                json(res, 415, { ok: false, error: "json_only" });
                return;
            }
            const parsed = await readBody(req);
            if (!parsed.ok) {
                json(res, 400, parsed);
                return;
            }
            body = parsed.body;
        }

        try {
            if (req.method === "GET" && pathname === "/panel/users") {
                json(res, 200, { ok: true, users: await this.perms.listUsers() });
            } else if (req.method === "POST" && pathname === "/panel/users") {
                const outcome = await this.perms.upsertUser(body);
                if (!outcome.ok) {
                    json(res, 400, outcome);
                    return;
                }
                json(res, 200, outcome);
            } else if (req.method === "GET" && pathname === "/panel/types") {
                json(res, 200, { ok: true, types: await this.perms.listTypes() });
            } else if (req.method === "GET" && pathname === "/panel/secrets") {
                const rows = query.discordId ?
                    await this.auth.secretsFor(query.discordId) :
                    await this.auth.allSecrets();
                json(res, 200, { ok: true, secrets: camelSecrets(rows) });
            } else if (req.method === "POST" && pathname === "/panel/auth/code") {
                if (!body.discordId) {
                    json(res, 400, { ok: false, error: "bad_args", detail: "discordId required" });
                    return;
                }
                json(res, 200, await this.auth.mintCode(body.discordId.toString()));
            } else if (req.method === "POST" && pathname === "/panel/auth/revoke") {
                if (!body.hash) {
                    json(res, 400, { ok: false, error: "bad_args", detail: "hash required" });
                    return;
                }
                const revoked = await this.auth.revokeHash(body.hash);
                if (revoked) {
                    await this.hub.pushRevocation(body.hash);
                }
                json(res, 200, { ok: revoked });
            } else if (req.method === "GET" && pathname === "/panel/nodes") {
                // Node list for the panel: counts and uptime only.
                const nodes = this.registry.snapshot().nodes.map((node) => ({
                    nodeId: node.nodeId,
                    mode: (node.gameMode || []).join(",").toLowerCase() || "unknown",
                    players: node.players,
                    maxPlayers: node.maxPlayers,
                    uptimeMs: node.uptimeMs,
                    status: node.status
                }));
                json(res, 200, { ok: true, nodes });
            } else {
                json(res, 404, { ok: false, error: "not_found" });
            }
        } catch {
            json(res, 500, { ok: false, error: "internal" });
        }
    }
}

// Loopback only: 127/8, ::1, and their mapped forms. Anything else,
// including any proxy header, is not local.
export function isLoopbackIp(ip) {
    return ip === "::1" || ip === "127.0.0.1" ||
        ip.startsWith("127.") || ip.startsWith("::ffff:127.");
}
