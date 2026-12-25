import { workerData, parentPort } from "worker_threads";

// Load required game components
import { GameServer } from "#server/game.js";

// Create the game server
new GameServer(
    workerData.host,
    workerData.gamemode,
    workerData.region,
    workerData.location,
    workerData.webProperties,
    workerData.properties,
    workerData.isFeatured,
    workerData.isHidden,
    workerData.isPrivate,
    parentPort
);
