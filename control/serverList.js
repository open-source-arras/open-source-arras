// Public server list from a registry snapshot, shape expected by the
// client menu (getInfo in server/game.js). Hidden kept, the client filters.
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
            gameMode: row.displayName || "Unknown"
        }));
}

export function totalPlayers(snapshot) {
    const nodes = (snapshot && snapshot.nodes) || [];
    return nodes.reduce((sum, row) => sum + ((row && row.players) || 0), 0);
}
