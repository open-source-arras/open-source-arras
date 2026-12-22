import { join } from "path";
import { readFileSync } from "fs";

import dotenv from "./lib/dotenv.js";
try {
    const environment = dotenv(readFileSync(join(fileURLToPath(import.meta.url), "./.env")).toString());
    for (const key in environment) {
        if (process.env[key] === undefined) {
            process.env[key] = environment[key];
        }
    }
} catch {
    console.warn("Missing server/.env; using defaults.");
}

import GLOBAL from "./loaders/loader.js";
import { GameServer } from "./game.js";
import { Config } from "./loaders/global.js";
import { fileURLToPath } from "url";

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

new GameServer(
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
    false,
    GLOBAL,
    { standalone: true }
);
