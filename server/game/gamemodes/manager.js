import { Siege } from "#gamemodes/scripts/siege.js";
import { Assault } from "#gamemodes/scripts/assault.js";
import { Tag } from "#gamemodes/scripts/tag.js";
import { Domination } from "#gamemodes/scripts/dominator.js";
import { Mothership } from "#gamemodes/scripts/mothership.js";
import { Sandbox } from "#gamemodes/scripts/sandbox.js";
import { Train } from "#gamemodes/scripts/trainwars.js";
import { Maze } from "#gamemodes/scripts/maze.js";
import { Labyrinth } from "#gamemodes/scripts/labyrinth.js";
import { Outbreak } from "#gamemodes/scripts/outbreak.js";
import { ClanWars } from "#gamemodes/scripts/clan_wars.js";
import { GroupHandler } from "#gamemodes/scripts/groups.js";
import { Config } from "#config";
import { gameManager } from "#server/game.js";

export class GamemodeManager {
    constructor() {
        this.gameSiege = new Siege(gameManager);
        this.gameAssault = new Assault(gameManager);
        this.gameTag = new Tag(gameManager);
        this.gameDomination = new Domination(gameManager);
        this.gameMothership = new Mothership(gameManager);
        this.gameSandbox = new Sandbox(gameManager);
        this.gameMaze = new Maze(gameManager, null);
        this.gameLabyrinth = new Labyrinth(gameManager, null);
        this.gameTrain = new Train();
        this.gameOutbreak = new Outbreak(gameManager);
        this.gameClanwars = new ClanWars(gameManager);
        this.gameGroups = new GroupHandler(gameManager);
    }

    request(type) {
        if (type == "start") {
            if (Config.siege) {
                this.gameSiege.start(Config.maze_type ?? false);
            }
            if (Config.assault) {
                this.gameAssault.start();
            }
            if (Config.tag) {
                Config.tag_data.initAndStart();
            }
            if (Config.domination) {
                this.gameDomination.start();
            }
            if (Config.mothership) {
                this.gameMothership.start();
            }
            if (Config.maze && Config.maze_type !== undefined && !Config.siege) {
                this.gameMaze.generate();
            }
            if (Config.labyrinth) {
                this.gameLabyrinth.generate();
            }
            if (Config.outbreak) {
                this.gameOutbreak.start();
            }
        }
        if (type == "loop") {
            gameManager.lagLogger.set();
            if (Config.siege) {
                this.gameSiege.loop();
            }
            if (Config.mothership) {
                this.gameMothership.loop();
            }
            gameManager.lagLogger.mark();
            if (gameManager.lagLogger.totalTime > 100) {
                console.log("Gamemode loop is taking a long time!");
                console.log(`Gamemode loop took ${gameManager.lagLogger.totalTime}ms to complete!`);
                console.log(`Gamemode loop log history: (Last ${gameManager.lagLogger.sum.length} entries)`);
                console.log(gameManager.lagLogger.sum.map((entry) => `Run at: ${entry.at}. Time: ${entry.time}.`).join("\n"));
            }
        }
        if (type == "quickloop") { // Mainly for sandbox and trainwars only, but you can also put your own gamemode loop here incase the regular loop doesnt fit.
            if (Config.sandbox) {
                this.gameSandbox.update();
            }
            if (Config.train) {
                this.gameTrain.loop();
            }
        }
    }

    terminate() {
        if (Config.siege) {
            this.gameSiege.reset();
        }
        if (Config.assault) {
            this.gameAssault.reset();
        }
        if (Config.tag) {
            Config.tag_data.resetAndStop();
        }
        if (Config.domination) {
            this.gameDomination.reset();
        }
        if (Config.mothership) {
            this.gameMothership.reset();
        }
        if (Config.clan_wars) {
            this.gameClanwars.reset();
        }
    }

    redefine(theshit) {
        this.gameSiege.redefine(theshit);
        this.gameAssault.redefine(theshit);
        this.gameTag.redefine(theshit);
        this.gameSandbox.redefine(theshit);
        this.gameMaze.redefine(Config.maze_type);
        this.gameLabyrinth.redefine(4);
        this.gameClanwars.redefine(theshit);
        this.gameGroups.redefine(theshit);
    }
}
