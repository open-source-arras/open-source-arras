const path = require("path");
const fs = require("fs");

const dotenv = require("./lib/dotenv.js");
try {
    const environment = dotenv(fs.readFileSync(path.join(__dirname, "./.env")).toString());
    for (const key in environment) {
        if (process.env[key] === undefined) process.env[key] = environment[key];
    }
} catch {
    console.warn("Missing server/.env; using defaults.");
}

const GLOBAL = require("./loaders/loader.js");

const index = process.argv.indexOf("--server");
const id = index === -1 ? null : process.argv[index + 1];
if (!id) {
    console.error("Usage: npm run game -- --server <id>");
    process.exit(1);
}
const server = Config.servers.find((entry) => entry.id === id);
if (!server) {
    console.error(`No server with id "${id}" in Config.servers.`);
    process.exit(1);
}

new (require("./game.js").gameServer)(
    server.host,
    server.gamemode,
    server.region,
    server.location,
    { id: server.id, maxPlayers: server.player_cap },
    server.properties,
    server.featured,
    server.hidden,
    server.private,
    null,
    GLOBAL,
    { standalone: true }
);
