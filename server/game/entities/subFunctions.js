import { gameManager } from "../../game.js";
import { entitiesToAvoid } from "../../loaders/global.js";
import { Entity } from "./entity.js";

export class Activation {
    constructor(body) {
        this.body = body;
        this.active = true;
        this.timer = 15;
    }
    update() {
        if (this.body.skipLife) {
            this.active = false;
            return;
        }
        if (this.body.alwaysActive) {
            this.active = true;
            return;
        }
        if (this.body.isDead()) {
            return;
        }
        if (this.active) {
            this.body.addToGrid();
            this.timer = 15;
            this.active = this.body.isPlayer || this.body.isBot || gameManager.views.some((v) => v.check(this.body, 0.6));
            return;
        }

        this.body.removeFromGrid();
        if (this.body.settings.diesAtRange) {
            this.body.kill();
        }
        if (this.timer-- > 0) {
            this.active = true;
        }
    }
    check() {
        return this.active;
    };
}

export function dirtyCheck(p, r) {
    for (let i = 0; i < entitiesToAvoid.length; i++) {
        const e = entitiesToAvoid[i];
        if (Math.abs(p.x - e.x) < r + e.size && Math.abs(p.y - e.y) < r + e.size) {
            return true;
        }
    }
    return false;
};

export function remapTarget(i, ref, self) {
    if (i.target == null || !(i.main || i.alt)) {
        return undefined;
    }
    return {
        x: i.target.x + ref.x - self.x,
        y: i.target.y + ref.y - self.y
    };
};

export function createRadialSelector(caster, { choices, marker = "selectionOrb", timeout = 3600, startAngle = 0, currentChoice, target, onChoose, onRelease } = {}) {
    if (!caster?.body || !choices?.length) {
        return null;
    }
    const body = caster.body;
    const pivot = { x: body.x + caster.target.x, y: body.y + caster.target.y };
    const bound = typeof target === "function" ? target({ caster, body, pivot }) : target;
    const orb = new Entity(pivot);
    orb.define(marker);
    orb.team = body.team;
    orb.allowedOnMinimap = false;
    orb.takeSelfie();
    let ticks = 0;
    let closed = false;
    // Stay on the remembered choice until the cursor leaves the dot.
    const start = choices.indexOf(currentChoice);
    const current = () => {
        const dx = caster.target.x + body.x - pivot.x;
        const dy = caster.target.y + body.y - pivot.y;
        if (start !== -1 && dx * dx + dy * dy <= 1e-6) {
            return start;
        }
        const angle = Math.atan2(dy, dx) - startAngle + Math.PI / choices.length;
        return Math.floor(((angle / (Math.PI * 2) % 1 + 1) % 1) * choices.length) % choices.length;
    };
    const handle = {
        target: bound ?? null,
        close: () => {
            if (closed) {
                return;
            }
            closed = true;
            const index = current();
            orb.destroy();
            if (onRelease) {
                onRelease(choices[index], index, handle);
            }
        }
    };
    orb.on("tick", () => {
        if (closed) {
            return;
        }
        const lost = handle.target && (handle.target.isGhost || handle.target.isDead());
        if (body.isDead() || lost || ++ticks > timeout) {
            handle.close();
            return;
        }
        const index = current();
        if (onChoose) {
            onChoose(choices[index], index, handle);
        }
    });

    return handle;
}

// We say that the real size of a 0-gon, 1-gon, 2-gon is one, then add the real sizes of triangles, squares, etc...
const realSizesCache = new Map([
    [0, 1],
    [1, 1],
    [2, 1]
]);

for (let i = 3; i < 17; i++) {
    const circum = (2 * Math.PI) / i;
    realSizesCache.set(i, Math.sqrt(circum * (1 / Math.sin(circum))));
}

export function getRealSizeLazy(i) {
    let realSize = realSizesCache.get(i);

    if (realSize === undefined) {
        const circum = (2 * Math.PI) / i;
        realSize = Math.sqrt(circum * (1 / Math.sin(circum)));
        realSizesCache.set(i, realSize);
    }

    return realSize;
}
