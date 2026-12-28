import { randomAngle } from "#lib/random.js";
import { remove } from "#utils";
import { entityMap, makeHitbox, walls } from "#globals";
import { Entity } from "#entities/entity.js";
import { getRealSizeLazy } from "#entities/subFunctions.js";
import { MazeGenerator } from "#misc/mazeGenerator.js";
import { Config } from "#config";

export class Labyrinth {
    constructor(gameManager) {
        this.gameManager = gameManager;
        this.type = 4;
    }

    generate() {
        // Spawn maze
        for (const o of entityMap.values()) {
            if (o.type === "wall") {
                o.destroy();
            }
        }
        const mazeGenerator = new MazeGenerator(this.type);
        const { squares, width, height } = mazeGenerator.placeMinimal();
        for (const instance of entityMap) {
            if (instance.type == "wall") {
                instance.kill();
            }
        }
        squares.forEach((element) => {
            const wall = new Entity({
                x: this.gameManager.room.width / width * element.x - this.gameManager.room.width / 2 + this.gameManager.room.width / width / 2 * element.size,
                y: this.gameManager.room.height / height * element.y - this.gameManager.room.height / 2 + this.gameManager.room.height / height / 2 * element.size
            });
            wall.define("labyrinthWall");
            wall.SIZE = this.gameManager.room.width / width / 2 * element.size / getRealSizeLazy(4) * Math.SQRT2 - 2;
            wall.protect();
            wall.life();
            makeHitbox(wall);
            walls.push(wall);
            wall.on("dead", () => {
                remove(walls, walls.indexOf(wall));
            });
            if ((Config.seasonal_events && new Date().getMonth() === 9) || Config.force_spooky_theme) {
                const eyeSize = 12 * (Math.random() + 0.45);
                const spookyEye = new Entity({ x: wall.x + (wall.size - eyeSize * 2) * Math.random() - wall.size / 2, y: wall.y + (wall.size - eyeSize * 2) * Math.random() - wall.size / 2 });
                spookyEye.define("hwEye");
                setTimeout(() => {
                    spookyEye.define({ FACING_TYPE: ["manual", { angle: randomAngle() }] });
                }, 1000);
                spookyEye.SIZE = eyeSize;
                spookyEye.minimapColor = "white";
            }
        });
    }

    redefine(type) {
        this.type = type;
    }
}
