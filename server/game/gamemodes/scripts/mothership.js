import { gameManager } from "../../../game.js";
import { choose } from "../../../lib/random.js";
import { getTeamColor, Config, getTeamName, getWeakestTeam, entities } from "../../../loaders/global.js";
import { ioTypes } from "../../../miscFiles/controllers.js";
import { Entity } from "../../entities/entity.js";

const today = new Date();
const thanksgiving = (today.getMonth() === 10 && today.getDay() === 4 && today.getDate() >= 22 && today.getDate() <= 28) || Config.force_thanksgiving;

export let defeatedTeams = [];

export class Mothership {
    constructor() {
        if (thanksgiving) {
            this.choices = ["turkey"];
        } else if (Config.arms_race) {
            this.choices = ["flagship"];
        } else {
            this.choices = ["mothership"];
        }
        this.defineProperties();
        Config.mothership_data = {
            getData: () => this.globalMotherships
        };
    };
    defineProperties() {
        this.motherships = [];
        this.globalMotherships = [];
        this.teamWon = false;
        defeatedTeams = [];
    };
    start() {
        this.spawn();
    }
    spawn() {
        const locs = [{
            x: gameManager.room.width * 0.1 - gameManager.room.width / 2,
            y: gameManager.room.height * 0.1 - gameManager.room.height / 2
        }, {
            x: gameManager.room.width * 0.9 - gameManager.room.width / 2,
            y: gameManager.room.height * 0.9 - gameManager.room.height / 2
        }, {
            x: gameManager.room.width * 0.9 - gameManager.room.width / 2,
            y: gameManager.room.height * 0.1 - gameManager.room.height / 2
        }, {
            x: gameManager.room.width * 0.1 - gameManager.room.width / 2,
            y: gameManager.room.height * 0.9 - gameManager.room.height / 2
        }, {
            x: gameManager.room.width * 0.9 - gameManager.room.width / 2,
            y: gameManager.room.height * 0.5 - gameManager.room.height / 2
        }, {
            x: gameManager.room.width * 0.1 - gameManager.room.width / 2,
            y: gameManager.room.height * 0.5 - gameManager.room.height / 2
        }, {
            x: gameManager.room.width * 0.5 - gameManager.room.width / 2,
            y: gameManager.room.height * 0.9 - gameManager.room.height / 2
        }, {
            x: gameManager.room.width * 0.5 - gameManager.room.width / 2,
            y: gameManager.room.height * 0.1 - gameManager.room.height / 2
        }].sort(() => 0.5 - Math.random());
        for (let i = 0; i < Config.teams; i++) {
            const o = new Entity(locs[i]);
            const team = -i - 1;
            o.define(choose(this.choices));
            o.define({ ACCEPTS_SCORE: false, VALUE: 643890 });
            o.color.base = getTeamColor(team);
            o.team = team;
            if (thanksgiving) {
                o.name = "Turkey";
            } else if (Config.arms_race) {
                o.name = "Flagship";
            } else {
                o.name = "Mothership";
            }
            o.isMothership = true;
            o.controllers.push(new ioTypes.nearestDifferentMaster(o, {}, gameManager), new ioTypes.mapTargetToGoal(o));
            o.refreshBodyAttributes();
            this.motherships.push([o.id, team]);
            this.globalMotherships.push(o);
            o.on("dead", () => {
                this.death(o, team);
            });
        }
    };
    death(entity, team) {
        gameManager.socketManager.broadcast(`${getTeamName(team)}'s mothership has been killed!`);
        if (gameManager.arenaClosed) {
            return;
        }
        defeatedTeams.push(team);
        const newTeam = getWeakestTeam(gameManager);
        for (const e of entities.values()) {
            if (e.team == team && e.isPlayer) {
                e.sendMessage("Your team has been eliminated.");
                e.socket.rememberedTeam = newTeam;
            }
            if (e.team == team) {
                e.godmode = false;
                e.kill();
            }
        }
    };
    winner(teamId) {
        gameManager.socketManager.broadcast(`${getTeamName(teamId)} has won the game!`);
        setTimeout(() => {
            gameManager.closeArena();
        }, 3000);
    };
    loop() {
        if (this.teamWon) {
            return;
        }
        let aliveNow = this.motherships.map(([id, data]) => {
            const entity = entities.get(id);
            return [id, data, entity];
        });
        aliveNow = aliveNow.filter((entry) => {
            if (!entry[2] || entry[2].isDead()) {
                return false;
            }
            return true;
        });
        if (aliveNow.length === 1) {
            this.teamWon = true;
            setTimeout(() => {
                this.winner(aliveNow[0][1]);
            }, 2500);
        }
        this.motherships = aliveNow;
    };
    reset() {
        this.defineProperties();
    };
}
