// Public server list from a registry snapshot, shape expected by the
// client menu (getInfo in server/game.js). Hidden kept, the client filters.
function formatUptime(ms) {
    let seconds = Math.floor(ms / 1000);
    let d = Math.floor(seconds / 86400);
    let h = Math.floor((seconds % 86400) / 3600);
    let m = Math.floor((seconds % 3600) / 60);
    let s = seconds % 60;
    return [d > 0 && `${d}d`, (h > 0 || d > 0) && `${h}h`, (m > 0 || h > 0 || d > 0) && `${m}m`, `${s}s`].filter(Boolean).join(" ");
}

function connectIp(row) {
    let host = (row.host || "").toString();
    if (!host) {
        return "";
    }
    if (host === "localhost" && row.port) {
        return `${host}:${row.port}`;
    }
    return host;
}

function snapshotToList(snapshot) {
    let nodes = (snapshot && snapshot.nodes) || [];
    return nodes
        .filter((row) => row)
        .map((row) => ({
            ip: connectIp(row),
            port: row.port || 0,
            players: row.players || 0,
            maxPlayers: row.maxPlayers || 0,
            id: row.nodeId,
            featured: !!row.featured,
            hidden: !!row.hidden,
            unlisted: !!row.unlisted,
            private: !!row.private,
            region: row.region || "",
            serverhost: row.serverhost || "",
            location: row.location || "",
            gameMode: row.displayName || "Unknown",
            uptime: typeof row.uptimeMs === "number" ? formatUptime(row.uptimeMs) : null
        }));
}

function totalPlayers(snapshot) {
    let nodes = (snapshot && snapshot.nodes) || [];
    return nodes.reduce((sum, row) => sum + ((row && row.players) || 0), 0);
}

module.exports = { snapshotToList, totalPlayers };
