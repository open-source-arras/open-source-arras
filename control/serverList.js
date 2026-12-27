function formatUptime(ms) {
    const seconds = Math.floor(ms / 1000);
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return [d > 0 && `${d}d`, (h > 0 || d > 0) && `${h}h`, (m > 0 || h > 0 || d > 0) && `${m}m`, `${s}s`].filter(Boolean).join(" ");
}

function connectIp(row) {
    const host = (row.host || "").toString();
    if (!host) {
        return "";
    }
    if (host === "localhost" && row.port) {
        return `${host}:${row.port}`;
    }
    return host;
}

export function snapshotToList(snapshot) {
    const nodes = (snapshot && snapshot.nodes) || [];
    return nodes
        .filter((row) => row)
        .map((row) => ({
            ip: connectIp(row),
            port: row.port || 0,
            players: row.players || 0,
            maxPlayers: row.maxPlayers || 0,
            id: row.nodeId,
            featured: Boolean(row.featured),
            hidden: Boolean(row.hidden),
            unlisted: Boolean(row.unlisted),
            private: Boolean(row.private),
            region: row.region || "",
            serverhost: row.serverhost || "",
            location: row.location || "",
            gameMode: row.displayName || "Unknown",
            uptime: typeof row.uptimeMs === "number" ? formatUptime(row.uptimeMs) : null,
            uptimeMs: typeof row.uptimeMs === "number" ? row.uptimeMs : null
        }));
}

export function totalPlayers(snapshot) {
    const nodes = (snapshot && snapshot.nodes) || [];
    return nodes.reduce((sum, row) => sum + ((row && row.players) || 0), 0);
}
