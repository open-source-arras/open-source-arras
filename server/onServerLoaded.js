import { Config } from "#config";
import { gameServers } from "#globals";
import { log, rounder, saveToLog } from "#utils";

let loadedServers = 0;
export const webPort = parseInt(Config.host.split(":")[1]);
export function onServerLoaded() {
    loadedServers++;
    if (loadedServers < gameServers.length) {
        return;
    }

    saveToLog("Servers up", "All servers booted up.", 0x37F554);
    if (Config.verbose_logs) {
        log("Dumping endpoint -> gamemode/region routing table");
        for (const game of gameServers) {
            console.log(`> ${Config.host}/#${game.id} -> ${game.region} | ${game.location} - ${game.gameMode}`);
        }
        console.log("\n");
    }
    const serverStartEndTime = performance.now();
    console.log(`Server loaded in ${rounder(serverStartEndTime, 4)} milliseconds.`);
    console.log(`[WS] Listening on port ${webPort}`);
    if (Config.default_dev_token) {
        console.log(`\nDeveloper auth code: $auth ${process.env.DEVELOPER_AUTH_TOKEN}\n`);
    }
};
