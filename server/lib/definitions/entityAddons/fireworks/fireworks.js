import { Entity } from "#entities/entity.js";
import { TEAM_ROOM } from "#globals";
import { Config } from "#config";

const fireworkColors = [["blue", "red"], ["red", "orange"], ["blue", "cyan"], ["purple", "pink"], ["lime", "green"]];
const fireworkCountMin = 6;
const fireworkCountMax = 22;
const fireworkSpeed = 7;
const fireworkRange = 25;

export const firework = {
    PARENT: "bullet",
    LABEL: "Firework",
    SIZE: 5,
    BODY: {
        HEALTH: 10,
        DAMAGE: 10
    }
};

export const firework0 = {
    PARENT: "firework",
    SHAPE: 0
};
export const firework1 = {
    PARENT: "firework",
    SHAPE: 3
};
export const firework2 = {
    PARENT: "firework",
    SHAPE: 4
};
export const firework3 = {
    PARENT: "firework",
    SHAPE: "M 0 -1 L 0.3 -0.4 L 1 -0.4 L 0.6 0.3 L 0.8 1 L 0 0.6 L -0.8 1 L -0.6 0.2 L -1 -0.4 L -0.4 -0.4 Z"
};

const fireworkShapesClasses = ["firework0", "firework1", "firework2", "firework3"];
function spawnFireworks(position) {
    const definition = fireworkShapesClasses[Math.floor(Math.random() * fireworkShapesClasses.length)];

    const colors = fireworkColors[Math.floor(Math.random() * fireworkColors.length)];
    const count = Math.floor(fireworkCountMin / colors.length) * colors.length + Math.floor(Math.random() * ((fireworkCountMax - fireworkCountMin) / colors.length)) * colors.length;

    const facing = Math.PI * 2 / count;

    for (let i = 0; i < count; i++) {
        const e = new Entity(position);
        e.isFirework = true;
        e.define(definition);
        if (e.colorUnboxed) {
            e.colorUnboxed.base = colors[i % colors.length];
            e.compressColor();
        } else {
            e.color.interpret(colors[i % colors.length]);
        }
        e.facing = facing * i;
        e.accel.x = Math.cos(facing * i) * fireworkSpeed;
        e.accel.y = Math.sin(facing * i) * fireworkSpeed;
        e.range = fireworkRange;
        e.team = TEAM_ROOM;
    }
}

export default ({ Events }) => {
    Events.on("spawn", (body) => {
        body.on("dead", () => {
            if (!Config.seasonal_events || body.isFirework) {
                return;
            }

            const isArrasBirthday = new Date().getMonth() === 6 &&
                new Date().getDate() === 4;

            if (isArrasBirthday || Config.force_fireworks) {
                spawnFireworks({ x: body.x, y: body.y });
            }
        });
    });
};
