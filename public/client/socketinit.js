import { global } from "./global.js";
import { util } from "./util.js";
import { config } from "./config.js";
import { censorText } from "./dmca.js";
import { protocol } from "./protocol.js";
// Common "u" colors sent as palette ids instead of full strings. Must match the server table.
const U_COLOR_TABLE = [
    "grey 0 1 0 false", "16 0 1 0 false", "black 0 1 0 false", "blue 0 1 0 false",
    "red 0 1 0 false", "green 0 1 0 false", "gold 0 1 0 false", "orange 0 1 0 false",
    "purple 0 1 0 false", "aqua 0 1 0 false", "pink 0 1 0 false", "white 0 1 0 false",
    "veryLightGrey 0 1 0 false", "lightGrey 0 1 0 false", "darkGrey 0 1 0 false",
    "lavender 0 1 0 false", "yellow 0 1 0 false", "teal 0 1 0 false", "pureBlack 0 1 0 false",
    "magenta 0 1 0 false", "mirror 0 1 0 false", "-1 0 1 0 false", "10 0 1 0 false",
    "11 0 1 0 false", "12 0 1 0 false", "0 0 1 0 false", "13 0 1 0 false",
    "rainbow 0 1 0 false", "mustard 0 1 0 false", "tangerine 0 1 0 false", "brown 0 1 0 false",
    "cyan 0 1 0 false", "dgrey 0 1 0 false", "vlgrey 0 1 0 false", "lgrey 0 1 0 false", "lgreen 0 1 0 false",
    "lime 0 1 0 false", "pureWhite 0 1 0 false",
    "trans 0 1 0 false", "1 0 1 0 false", "2 0 1 0 false", "3 0 1 0 false",
    "4 0 1 0 false", "5 0 1 0 false", "6 0 1 0 false", "7 0 1 0 false",
    "8 0 1 0 false", "9 0 1 0 false", "14 0 1 0 false", "15 0 1 0 false",
    "18 0 1 0 false", "19 0 1 0 false", "#000000 0 1 0 false",
    "#96794E 0 1 0 false", "#226ef6 0 1 0 false", "#1c3766 0 1 0 false", "#ff1000 0 1 0 false",
    "#FFFFFF 0 1 0 false", "#5C533F 0 1 0 false", "#ff9000 0 1 0 false", "#f6c6a2 0 1 0 false",
    "#F49EFF 0 1 0 false", "#fff 0 1 0 false", "#FF0000 0 1 0 false"
];
const FALLBACK_COLOR = U_COLOR_TABLE[1];
const decodeColor = (value) => typeof value === "number" ? (U_COLOR_TABLE[value] ?? FALLBACK_COLOR) : value;
// Key table; must match the server.
const MOCKUP_KEYS = ["index", "name", "x", "y", "color", "strokeWidth", "glow", "radius", "alpha", "recursion", "borderless", "drawFill", "shape", "imageInterpolation", "size", "realSize", "mirrorMasterAngle", "sendAllMockups", "position", "axis", "middle", "rerootUpgradeTree", "className", "upgrades", "tier", "guns", "offset", "direction", "length", "width", "aspect", "angle", "drawAbove", "layer", "turrets", "props", "statnames", "body_damage", "max_health", "bullet_speed", "bullet_health", "bullet_pen", "bullet_damage", "reload", "move_speed", "shield_regen", "shield_cap", "sizeFactor", "isProp", "forceAngle", "visibleOnBlackout", "censor"];
const decodeMockupVal = (v) => {
    if (!Array.isArray(v)) {
        return v;
    }
    if (v[0] === "o") {
        const o = {};
        for (let i = 1; i < v.length;) {
            let k = v[i++];
            k = k === -1 ? v[i++] : MOCKUP_KEYS[k];
            const val = decodeMockupVal(v[i++]);
            o[k] = k === "color" && typeof val === "number" ? (U_COLOR_TABLE[val] ?? val) : val;
        }
        return o;
    }
    return v.slice(1).map(decodeMockupVal);
};
// Room grids arrive as [cols, forms, runs].
const expandRoom = ([cols, forms, runs], blackout) => {
    const grid = [];
    let row = [];
    for (let r = 0; r < runs.length; r += 2) {
        const f = forms[runs[r]];
        for (let k = 0; k < runs[r + 1]; k++) {
            row.push(blackout ? { color: f[0], visibleOnBlackout: f[1], image: f[2] } : { color: f[0], image: f[1] });
            if (row.length === cols) {
                grid.push(row); row = [];
            }
        }
    }
    if (row.length) {
        grid.push(row);
    }
    return grid;
};
window.fakeLagMS = 0;
var sync = [];
var clockDiff = 0;
var serverStart = 0;
let levelscore = 0;
let deduction = 0;
let level = 1;
let kills = [0, 0, 0];
let sscore = util.AdvancedSmoothBar(0, 2);
const getNow = () => {
    return Date.now() - clockDiff - serverStart;
};
const startSettings = {
    allowtostartgame: true,
    neededtoresync: false
};
const gui = {
    getStatNames: (data) => {
        return [
            data?.body_damage ?? "Body Damage",
            data?.max_health ?? "Max Health",
            data?.bullet_speed ?? "Bullet Speed",
            data?.bullet_health ?? "Bullet Health",
            data?.bullet_pen ?? "Bullet Penetration",
            data?.bullet_damage ?? "Bullet Damage",
            data?.reload ?? "Reload",
            data?.move_speed ?? "Movement Speed",
            data?.shield_regen ?? "Shield Regeneration",
            data?.shield_cap ?? "Shield Capacity"
        ];
    },
    skills: [
        { amount: 0, color: "purple", cap: 1, softcap: 1 },
        { amount: 0, color: "pink", cap: 1, softcap: 1 },
        { amount: 0, color: "blue", cap: 1, softcap: 1 },
        { amount: 0, color: "lgreen", cap: 1, softcap: 1 },
        { amount: 0, color: "red", cap: 1, softcap: 1 },
        { amount: 0, color: "yellow", cap: 1, softcap: 1 },
        { amount: 0, color: "green", cap: 1, softcap: 1 },
        { amount: 0, color: "teal", cap: 1, softcap: 1 },
        { amount: 0, color: "gold", cap: 1, softcap: 1 },
        { amount: 0, color: "orange", cap: 1, softcap: 1 }
    ],
    points: 0,
    upgrades: [],
    playerid: -1,
    __s: {
        setScore: (d) => {
            d ? (sscore.set(d), deduction > sscore.get() && (deduction = level = 0)) : (levelscore = 3, deduction = level = 0, sscore = util.AdvancedSmoothBar(0, 2));
        },
        setKills: (solo, assists, bosses) => {
            kills = [solo, assists, bosses];
        },
        update: () => {
            levelscore = Math.ceil(Math.pow(level, 3) * 0.3083);
            levelscore = levelscore - deduction;
            if (sscore.get() >= deduction + levelscore) {
                deduction += levelscore, level++;
            } else if (sscore.get() < deduction) {
                var d = level - 1;
                deduction = Math.ceil(Math.pow(level, 3) * 0.3083);
                deduction -= levelscore - deduction * d;
                level--;
            }
        },
        getProgress: () => levelscore ? Math.min(1, Math.max(0, (sscore.get() - deduction) / levelscore)) : 0,
        getScore: () => sscore.get(),
        getLevel: () => level,
        getKills: () => kills
    },
    type: 0,
    root: "",
    class: "",
    visibleEntities: false,
    dailyTank: {tank: null, ads: false},
    fps: 0,
    color: 0,
    accel: 0,
    topspeed: 1
};
let xx = 0;
let yy = 0;
let _vx = 0;
let _vy = 0;
var moveCompensation = {
    reset: () => {
        xx = 0;
        yy = 0;
    },
    get: () => {
        if (config.lag.unresponsive) {
            return {
                x: 0,
                y: 0
            };
        }
        return {
            x: xx,
            y: yy
        };
    },
    iterate: (g) => {
        if (global.died || global.gameStart) {
            return 0;
        }
        // Add motion
        const damp = gui.accel / gui.topSpeed;
        const len = Math.sqrt(g.x * g.x + g.y * g.y);
        _vx += gui.accel * g.x / len;
        _vy += gui.accel * g.y / len;
        // Dampen motion
        const motion = Math.sqrt(_vx * _vx + _vy * _vy);
        if (motion > 0 && damp) {
            const finalvelocity = motion / (damp / config.roomSpeed + 1);
            _vx = finalvelocity * _vx / motion;
            _vy = finalvelocity * _vy / motion;
        }
        xx += _vx;
        yy += _vy;
    }
};
const Integrate = class {
    constructor(dataLength) {
        this.dataLength = dataLength;
        this.elements = {};
    }
    reset() {
        this.elements = {};
    }
    update(delta, index = 0) {
        const deletedLength = delta[index++];
        for (let i = 0; i < deletedLength; i++) {
            delete this.elements[delta[index++]];
        }
        const updatedLength = delta[index++];
        for (let i = 0; i < updatedLength; i++) {
            const id = delta[index++];
            const data = delta.slice(index, index + this.dataLength);
            index += this.dataLength;
            this.elements[id] = data;
        }
        return index;
    }
    entries() {
        return Object.entries(this.elements).map(([id, data]) => ({
            id: +id,
            data
        }));
    }
};
const Minimap = class {
    constructor(speed = 250) {
        this.speed = speed;
        this.map = {};
        this.lastUpdate = Date.now();
    }
    update(elements) {
        this.lastUpdate = Date.now();
        for (const [key, value] of Object.entries(this.map)) {
            if (value.now) {
                value.old = value.now;
                value.now = null;
            } else {
                delete this.map[key];
            }
        }
        for (const element of elements) {
            if (this.map[element.id]) {
                this.map[element.id].now = element;
            } else {
                this.map[element.id] = {
                    old: null,
                    now: element
                };
            }
        }
    }
    get() {
        const state = Math.min(1, (Date.now() - this.lastUpdate) / this.speed);
        const stateOld = 1 - state;
        return Object.values(this.map).map(({ old, now }) => {
            if (!now) {
                return {
                    type: old.type,
                    id: old.id,
                    x: old.x,
                    y: old.y,
                    color: old.color,
                    size: old.size,
                    alpha: stateOld,
                    width: old.width,
                    height: old.height
                };
            }
            if (!old) {
                return {
                    type: now.type,
                    id: now.id,
                    x: now.x,
                    y: now.y,
                    color: now.color,
                    size: now.size,
                    alpha: state,
                    width: now.width,
                    height: now.height
                };
            }
            return {
                type: now.type,
                id: now.id,
                x: state * now.x + stateOld * old.x,
                y: state * now.y + stateOld * old.y,
                color: now.color,
                size: state * now.size + stateOld * old.size,
                alpha: 1,
                width: state * now.width + stateOld * old.width,
                height: state * now.height + stateOld * old.height
            };
        });
    }
};
// Build the leaderboard object
const Entry = class {
    constructor(to) {
        this.score = util.Smoothbar(0, 10, 3, .03);
        this.isNew = true;
        this.update(to);
    }
    update(to) {
        this.name = to.name;
        this.bar = to.bar;
        if (typeof to.bar === "string" && to.bar.includes(", ")) {
            this.bar = +to.bar.split(", ")[0];
        }
        this.color = to.color;
        this.index = to.index;
        if (this.isNew) {
            this.isNew = false;
            this.score.force(to.score);
        } else {
            this.score.set(to.score);
        }
        this.old = false;
        this.nameColor = to.nameColor;
        this.id = to.id;
        this.label = to.label;
        this.renderEntity = to.renderEntity;
        this.published = null;
    }
    publish() {
        if (!this.published) {
            const indexes = this.index.split("-");
            let ref = global.mockups[parseInt(indexes[0])];
            if (!ref) {
                ref = global.missingno[0];
            }

            const label = config.game.dmcaMode && (ref.censor & 1) ? censorText(this.label) : this.label;
            this.published = {
                id: this.id,
                color: this.color,
                image: util.requestEntityImage(this.index, this.color),
                position: ref.position,
                barColor: this.bar,
                label: this.name ? `${this.name} - ${label}` : label,
                nameColor: this.nameColor,
                renderEntity: this.renderEntity
            };
        }
        this.published.score = this.score.get();
        return this.published;
    }
};
const Leaderboard = class {
    constructor() {
        this.entries = {};
    }
    get() {
        const out = [];
        let max = 1;
        for (const value of Object.values(this.entries)) {
            const data = value.publish();
            out.push(data);
            if (data.score > max) {
                max = data.score;
            }
        }
        out.sort((a, b) => b.score - a.score);
        return {
            data: out,
            max
        };
    }
    update(elements) {
        elements.sort((a, b) => b.score - a.score);
        for (const value of Object.values(this.entries)) {
            value.old = true;
        }
        for (const element of elements) {
            if (this.entries[element.id]) {
                this.entries[element.id].update(element);
            } else {
                this.entries[element.id] = new Entry(element);
            }
        }
        for (const [id, value] of Object.entries(this.entries)) {
            if (value.old) {
                delete this.entries[id];
            }
        }
    }
};
const minimapAllInt = new Integrate(5);
const minimapTeamInt = new Integrate(3);
const leaderboardInt = new Integrate(8);
const leaderboard = new Leaderboard();
const minimap = new Minimap(200);
const lags = [];
var lag = {
    get: () => lags.length ? lags.reduce((a, b) => a + b) / lags.length : 0,
    add: (l) => {
        lags.push(l);
        if (lags.length > config.lag.memory) {
            lags.splice(0, 1);
        }
    }
};
// Inital setup stuff
window.WebSocket = window.WebSocket || window.MozWebSocket;
// Make a data crawler
let crawlIndex = 0;
let crawlData = [];
const get = {
    next: () => {
        if (crawlIndex >= crawlData.length) {
            console.log(crawlData);
            throw new Error("Trying to crawl past the end of the provided data!");
        } else {
            return crawlData[crawlIndex++];
        }
    },
    set: (data) => {
        crawlData = data;
        crawlIndex = 0;
    },
    all: () => crawlData.slice(crawlIndex),
    take: (amount) => {
        crawlIndex += amount;
        if (crawlIndex > crawlData.length) {
            console.error(crawlData);
            throw new Error("Trying to crawl past the end of the provided data!");
        }
    }
};
function physics(g) {
    g.isUpdated = true;
    if (g.motion || g.position) {
        const targetFrameTime = 33.33;
        const actualFrameTime = global.metrics.rendergap || targetFrameTime;
        const dt = actualFrameTime / targetFrameTime;
        const baseDecay = 0.2;
        g.motion -= (baseDecay * g.position) * dt;
        g.position += g.motion * dt;
        if (g.position < 0) {
            g.position = 0;
            g.motion = -g.motion;
        }
        if (g.motion > 0) {
            g.motion *= Math.pow(0.5, dt);
        }
    }
}
// Some status manager constructors
const GunContainer = (n) => {
    const a = [];
    for (let i = 0; i < n; i++) {
        a.push({
            motion: 0,
            position: 0,
            isUpdated: true,
            configLoaded: false,
            color: "",
            borderless: false,
            drawFill: true,
            drawAbove: false,
            length: 0,
            width: 0,
            aspect: 0,
            angle: 0,
            direction: 0,
            offset: 0,
            layer: 0
        });
    }
    return {
        getPositions: () => a.map((g) => {
            return g.position;
        }),
        getConfig: () => a.map((g) => {
            return {
                color: g.color,
                borderless: g.borderless,
                alpha: g.alpha,
                strokeWidth: g.strokeWidth,
                drawFill: g.drawFill,
                drawAbove: g.drawAbove,
                length: g.length,
                width: g.width,
                aspect: g.aspect,
                angle: g.angle,
                direction: g.direction,
                offset: g.offset
            };
        }),
        setConfig: (ind, c) => {
            const g = a[ind];
            if (!g.configLoaded) {
                g.configLoaded = true;
                g.color = c.color;
                g.borderless = c.borderless;
                g.alpha = c.alpha;
                g.strokeWidth = c.strokeWidth;
                g.drawFill = c.drawFill;
                g.drawAbove = c.drawAbove;
                g.length = c.length;
                g.width = c.width;
                g.aspect = c.aspect;
                g.angle = c.angle;
                g.direction = c.direction;
                g.offset = c.offset;
                g.layer = c.layer;

                // Sort the gun layers by changing the array itself
                a.sort((a, b) => a.layer - b.layer);
            }
        },
        update: () => {
            for (const instance of a) {
                physics(instance);
            }
        },
        fire: (i, power) => {
            if (a[i].isUpdated) {
                a[i].motion += Math.sqrt(power) / 20;
            }
            a[i].isUpdated = false;
        },
        length: a.length
    };
};
function Status() {
    let statState = "normal";
    let statTime = getNow();
    return {
        set: (val) => {
            if (val !== statState || statState === "injured") {
                if (statState !== "dying") {
                    statTime = getNow();
                }
                statState = val;
            }
        },
        getState: () => statState,
        getFade: () => {
            return (statState === "dying" || statState === "killed") ? 1 - Math.min(1, (getNow() - statTime) / 300) : 1;
        },
        getColor: () => {
            return "#FFFFFF";
        },
        getBlend: () => {
            const o = (statState === "normal" || statState === "dying") ? 0 : 1 - Math.min(1, (getNow() - statTime) / 80);
            if (getNow() - statTime > 500 && statState === "injured") {
                statState = "normal";
            }
            return o;
        }
    };
}
// Make a converter
const process = (z = {}) => {
    let isNew = z.facing == null; // For whatever reason arguments.length is uglified poorly...
    // Figure out what kind of data we're looking at
    const type = get.next();
    // Handle it appropiately
    if (type & 0x01) { // issa turret
        z.facing = get.next();
        z.layer = get.next();
        z.index = String(get.next());
        z.color = decodeColor(get.next());
        z.size = get.next();
        z.realSize = get.next();
        z.sizeFactor = get.next();
        z.angle = get.next();
        z.direction = get.next();
        z.offset = get.next();
        z.mirrorMasterAngle = get.next();
    } else { // issa something real
        z.interval = global.metrics.rendergap;
        z.id = get.next();
        // Determine if this is an new entity or if we already know about it
        const i = global.entities.findIndex((x) => x.id === z.id);
        if (i !== -1) {
            // remove it if needed (this way we'll only be left with the dead/unused entities)
            z = global.entities.splice(i, 1)[0];
        }
        // Change the use of the variable
        isNew = i === -1;
        // If it's not new, save the memory data
        if (!isNew) {
            z.render.lastx = z.x;
            z.render.lasty = z.y;
            z.render.lastvx = z.vx;
            z.render.lastvy = z.vy;
            z.render.lastf = z.facing;
            z.render.lastRender = global.player.time;
        }
        // Either way, keep pulling information
        // For limited entities only by only pulling their limited information.
        if (type & 0x10) {
            z.index = String(get.next());
            z.x = get.next();
            z.y = get.next();
            z.vx = get.next();
            z.vy = get.next();
            z.size = get.next();
            const oldFacing = z.facing;
            z.facing = get.next();
            z.vfacing = isNew ? z.facing : z.facing - oldFacing;
            z.vfacing = get.next();
            z.layer = get.next();
            z.color = decodeColor(get.next());
        } else { // Else pull all information.
            z.index = String(get.next());
            z.x = get.next();
            z.y = get.next();
            z.vx = get.next();
            z.vy = get.next();
            z.size = get.next();
            const oldFacing = z.facing;
            z.facing = get.next();
            z.vfacing = isNew ? z.facing : z.facing - oldFacing;
            z.vfacing = get.next();
            z.twiggle = get.next();
            z.layer = get.next();
            z.color = decodeColor(get.next());
            z.borderless = get.next();
            z.drawFill = get.next();
        }
        const invuln = type & 0x10 ? 0 : get.next();
        z.invuln = invuln ? z.invuln || Date.now() : 0;
        // Update health, flagging as injured if needed
        if (isNew) {
            z.health = get.next() / 65535;
            z.shield = get.next() / 65535;
        } else {
            const hh = z.health;
            const ss = z.shield;
            z.health = get.next() / 65535;
            z.shield = get.next() / 65535;
            // Update stuff
            if (z.health < hh || z.shield < ss) {
                z.render.status.set("injured");
            } else if (z.render.status.getFade() !== 1) {
                // If it turns out that we thought it was dead and it wasn't
                z.render.status.set("normal");
            }
        }
        z.alpha = get.next() / 255;
        const hit = get.next();
        z.drawsHealth = Boolean(type & 0x02); // force to boolean
        // Nameplates
        if (type & 0x04) { // has a nameplate
            z.name = get.next();
            z.score = get.next();
        }
        z.nameplate = type & 0x04;
        // If it's new, give it rendering information
        if (isNew) {
            z.render = {
                draws: true,
                expandsWithDeath: z.drawsHealth,
                lastRender: global.player.time,
                x: z.x,
                y: z.y,
                lastx: z.x - global.metrics.rendergap * config.roomSpeed * (1000 / 40) * z.vx,
                lasty: z.y - global.metrics.rendergap * config.roomSpeed * (1000 / 40) * z.vy,
                lastvx: z.vx,
                lastvy: z.vy,
                lastf: z.facing,
                f: z.facing,
                h: z.health,
                s: z.shield,
                interval: global.metrics.rendergap,
                slip: 0,
                status: Status(),
                size: new util.animBar(),
                health: util.AdvancedSmoothBar(z.health, 0.06, 1),
                shield: util.AdvancedSmoothBar(z.shield, 0.06, 1),
                xAnim: new util.animBar(),
                yAnim: new util.animBar(),
                faceAnim: new util.animBar(true)
            };
        }
        if (invuln) {
            z.render.status.set("invuln");
        } else if (z.render.status.getState() === "invuln") {
            z.render.status.set("normal");
        }
        // Update the rendering healthbars and size
        z.render.health.set(z.health);
        z.render.shield.set(z.shield);
        z.render.size.add(z.size);
        z.render.xAnim.add(z.x);
        z.render.yAnim.add(z.y);
        z.render.faceAnim.add(z.facing);
        if (hit) {
            z.render.status.set("injured");
        }
        // Figure out if the class changed (and if so, refresh the guns and turrets)
        if (!isNew && z.oldIndex !== z.index) {
            isNew = true;
        }
        z.oldIndex = z.index;
    }
    // If it needs to have a gun container made, make one
    const gunnumb = get.next();
    if (isNew || gunnumb !== z.guns.length) {
        z.guns = GunContainer(gunnumb);
    }
    // Decide if guns need to be fired one by one
    for (let i = 0; i < gunnumb; i++) {
        const time = get.next();
        const power = get.next();
        const color = decodeColor(get.next());
        const alpha = get.next();
        const strokeWidth = get.next();
        const borderless = get.next();
        const drawFill = get.next();
        const drawAbove = get.next();
        const length = get.next();
        const width = get.next();
        const aspect = get.next();
        const angle = get.next();
        const direction = get.next();
        const offset = get.next();
        const layer = get.next();
        z.guns.setConfig(i, {color, alpha, strokeWidth, borderless, drawFill, drawAbove, length, width, aspect, angle, direction, offset, layer}); // Load gun config into container
        if (time > global.player.lastUpdate - global.metrics.rendergap) {
            z.guns.fire(i, power);
        } // Shoot it
    }
    // Update turrets
    const turnumb = get.next();
    if (isNew || z.turrets.length !== turnumb) {
        z.turrets = [];
        for (let i = 0; i < turnumb; i++) {
            z.turrets.push(process());
        }
    } else {
        if (z.turrets.length !== turnumb) {
            throw new Error("Mismatch between data turret number and remembered turret number!");
        }
        for (let tur of z.turrets) {
            tur = process(tur);
        }
    }
    // Return our monsterous creation
    return z;
};
const killEntity = (e, output) => {
    e.render.status.set(e.health === 1 ? "dying" : "killed");
    if (e.render.status.getFade() !== 0 && util.isInView(e.render.x - global.player.renderx, e.render.y - global.player.rendery, e.size, true)) {
        output.push(e);
    } else {
        if (global.chats[e.id]) {
            for (const o of global.chats[e.id]) {
                util.remove(global.chats[e.id], global.chats[e.id].indexOf(o));
            };
            delete global.chats[e.id];
        };
        if (e.render.textobjs != null) {
            for (const o of e.render.textobjs) {
                o.remove();
            }
        }
    }
};
const patch = (z, mask) => {
    if (z) {
        z.interval = global.metrics.rendergap;
        z.render.lastRender = global.player.time;
    }
    if (mask & 0x0001) {
        if (z) {
            z.render.lastx = z.x;
            z.render.lasty = z.y;
        }
        const x = get.next();
        const y = get.next();
        if (z) {
            z.x = x;
            z.y = y;
        }
    }
    if (mask & 0x0002) {
        if (z) {
            z.render.lastvx = z.vx;
            z.render.lastvy = z.vy;
        }
        const vx = get.next();
        const vy = get.next();
        if (z) {
            z.vx = vx;
            z.vy = vy;
        }
    }
    if (mask & 0x0004) {
        const size = get.next();
        if (z) {
            z.size = size;
            z.render.size.add(z.size);
        }
    }
    if (mask & 0x0008) {
        if (z) {
            z.render.lastf = z.facing;
        }
        const facing = get.next();
        const vfacing = get.next();
        if (z) {
            z.facing = facing;
            z.vfacing = vfacing;
        }
    }
    if (mask & 0x0010) {
        const health = get.next() / 65535;
        const shield = get.next() / 65535;
        if (z) {
            const hh = z.health;
            const ss = z.shield;
            z.health = health;
            z.shield = shield;
            z.render.health.set(z.health);
            z.render.shield.set(z.shield);
            if (z.health < hh || z.shield < ss) {
                z.render.status.set("injured");
            } else if (z.render.status.getFade() !== 1) {
                z.render.status.set("normal");
            }
        }
    }
    if (mask & 0x0020) {
        const alpha = get.next() / 255;
        if (z) {
            z.alpha = alpha;
        }
    }
    if (mask & 0x0040) {
        // bit0 twiggle, bit1 invuln, bit2 borderless, bit3 drawFill
        const flags = get.next();
        if (z) {
            z.twiggle = Boolean(flags & 1);
            z.invuln = (flags & 2) ? (z.invuln || Date.now()) : 0;
            z.borderless = Boolean(flags & 4);
            z.drawFill = Boolean(flags & 8);
            if (flags & 2) {
                z.render.status.set("invuln");
            } else if (z.render.status.getState() === "invuln") {
                z.render.status.set("normal");
            }
        }
    }
    if (mask & 0x0080) {
        const color = decodeColor(get.next());
        if (z) {
            z.color = color;
        }
    }
    if (mask & 0x0100) {
        const name = get.next();
        if (z) {
            z.name = name;
        }
    }
    if (mask & 0x0200) {
        const score = get.next();
        if (z) {
            z.score = score;
        }
    }
    if (mask & 0x0400) {
        const layer = get.next();
        if (z) {
            z.layer = layer;
        }
    }
    if (mask & 0x0800) {
        const gunnumb = get.next();
        if (z && gunnumb !== z.guns.length) {
            z.guns = GunContainer(gunnumb);
        }
        for (let i = 0; i < gunnumb; i++) {
            const gunMask = get.next();
            const time = gunMask & 0x0001 ? get.next() : 0;
            const power = gunMask & 0x0002 ? get.next() : 0;
            const color = gunMask & 0x0004 ? decodeColor(get.next()) : "";
            const alpha = gunMask & 0x0008 ? get.next() : 1;
            const strokeWidth = gunMask & 0x0010 ? get.next() : 1;
            const borderless = gunMask & 0x0020 ? get.next() : false;
            const drawFill = gunMask & 0x0040 ? get.next() : true;
            const drawAbove = gunMask & 0x0080 ? get.next() : false;
            const length = gunMask & 0x0100 ? get.next() : 0;
            const width = gunMask & 0x0200 ? get.next() : 0;
            const aspect = gunMask & 0x0400 ? get.next() : 0;
            const angle = gunMask & 0x0800 ? get.next() : 0;
            const direction = gunMask & 0x1000 ? get.next() : 0;
            const offset = gunMask & 0x2000 ? get.next() : 0;
            const layer = gunMask & 0x4000 ? get.next() : 0;
            if (z) {
                z.guns.setConfig(i, {color, alpha, strokeWidth, borderless, drawFill, drawAbove, length, width, aspect, angle, direction, offset, layer});
                if (time > global.player.lastUpdate - global.metrics.rendergap) {
                    z.guns.fire(i, power);
                }
            }
        }
    }
    if (mask & 0x1000) {
        const turnumb = get.next();
        const rebuild = !z || z.turrets.length !== turnumb;
        if (z && rebuild) {
            z.turrets = [];
        }
        for (let i = 0; i < turnumb; i++) {
            const tflag = get.next();
            if (tflag === 1) {
                const facing = get.next();
                if (z && !rebuild) {
                    z.turrets[i].facing = facing;
                }
            } else if (tflag === 2) {
                if (!z) {
                    process();
                } else if (rebuild) {
                    z.turrets.push(process());
                } else {
                    z.turrets[i] = process(z.turrets[i]);
                }
            }
        }
    }
    if (mask & 0x2000) {
        const hit = get.next();
        if (z && hit) {
            z.render.status.set("injured");
        }
    }
    if (z) {
        z.render.xAnim.add(z.x);
        z.render.yAnim.add(z.y);
        z.render.faceAnim.add(z.facing);
    }
};
// This is what we use to figure out what the hell the server is telling us to look at
const convert = {
    begin: (data) => get.set(data),
    // Make a data convertor
    data: () => {
        const output = [];
        for (let i = 0, len = get.next(); i < len; i++) {
            output.push(process());
        }
        for (let i = 0, len = get.next(); i < len; i++) {
            const id = get.next();
            const mask = get.next();
            const index = global.entities.findIndex((x) => x.id === id);
            const z = index !== -1 ? global.entities.splice(index, 1)[0] : null;
            patch(z, mask);
            if (z) {
                output.push(z);
            }
        }
        for (let i = 0, len = get.next(); i < len; i++) {
            const id = get.next();
            const index = global.entities.findIndex((x) => x.id === id);
            if (index !== -1) {
                killEntity(global.entities.splice(index, 1)[0], output);
            }
        }
        for (const e of global.entities) {
            if (e.render.status.getFade() !== 0) {
                output.push(e);
            }
        }
        // Save the new entities list
        global.entities = output;
        global.entities.sort((a, b) => {
            let sort = a.layer - b.layer;
            if (!sort) {
                sort = b.id - a.id;
            }
            if (!sort) {
                throw new Error("tha fuq is up now");
            }
            return sort;
        });
    },
    // Define our gui convertor
    gui: () => {
        const index = get.next();
        // Translate the encoded index
        const indices = {
            dailyTank: index & 0x1000,
            visibleName: index & 0x0800,
            class: index & 0x0400,
            root: index & 0x0200,
            topspeed: index & 0x0100,
            accel: index & 0x0080,
            skills: index & 0x0040,
            statsdata: index & 0x0020,
            upgrades: index & 0x0010,
            points: index & 0x0008,
            score: index & 0x0004,
            label: index & 0x0002,
            fps: index & 0x0001
        };
        // Operate only on the values provided
        if (indices.fps) {
            gui.fps = get.next();
        }
        if (indices.label) {
            gui.type = get.next();
            gui.color = decodeColor(get.next());
            gui.playerid = get.next();
        }
        if (indices.score) {
            const score = JSON.parse(get.next());
            gui.__s.setScore(score[0]);
            gui.__s.setKills(score[1], score[2], score[3]);
        }
        if (indices.points) {
            gui.points = get.next();
        }
        if (indices.upgrades) {
            gui.upgrades = [];
            for (let i = 0, len = get.next(); i < len; i++) {
                gui.upgrades.push(get.next().split("_"));
                gui.upgrades[i][2] = util.requestEntityImage(gui.upgrades[i][2], gui.color);
            }
        }
        if (indices.statsdata) {
            for (let i = 9; i >= 0; i--) {
                gui.skills[i].name = get.next();
                gui.skills[i].cap = get.next();
                gui.skills[i].softcap = get.next();
            }
        }
        if (indices.skills) {
            const skk = get.next();
            gui.skills[0].amount = parseInt(skk.slice(0,  2), 16);
            gui.skills[1].amount = parseInt(skk.slice(2,  4), 16);
            gui.skills[2].amount = parseInt(skk.slice(4,  6), 16);
            gui.skills[3].amount = parseInt(skk.slice(6,  8), 16);
            gui.skills[4].amount = parseInt(skk.slice(8, 10), 16);
            gui.skills[5].amount = parseInt(skk.slice(10, 12), 16);
            gui.skills[6].amount = parseInt(skk.slice(12, 14), 16);
            gui.skills[7].amount = parseInt(skk.slice(14, 16), 16);
            gui.skills[8].amount = parseInt(skk.slice(16, 18), 16);
            gui.skills[9].amount = parseInt(skk.slice(18, 20), 16);
        }
        if (indices.accel) {
            gui.accel = get.next();
        }
        if (indices.topspeed) {
            gui.topspeed = get.next();
        }
        if (indices.root) {
            gui.root = get.next();
        }
        if (indices.class) {
            gui.class = get.next();
        }
        if (indices.visibleName) {
            gui.visibleEntities = get.next();
        }
        if (indices.dailyTank) {
            const dailyTank = JSON.parse(get.next());
            if (!dailyTank[0]) {
                gui.dailyTank = {tank: null, ads: false};
            } else {
                gui.dailyTank.tank = dailyTank[0];
                gui.dailyTank.ads = dailyTank[1];
            }
        }
    },
    broadcast: () => {
        const all = get.all();
        let by = minimapAllInt.update(all);
        by = minimapTeamInt.update(all, by);
        by = leaderboardInt.update(all, by);
        get.take(by);
        const map = [];
        for (const {
            id,
            data
        } of minimapAllInt.entries()) {
            map.push({
                id,
                type: data[0],
                x: (data[1] * global.gameWidth) / 255,
                y: (data[2] * global.gameHeight) / 255,
                color: decodeColor(data[3]),
                size: data[4]
            });
        }
        for (const {
            id,
            data
        } of minimapTeamInt.entries()) {
            map.push({
                id,
                type: 0,
                x: (data[0] * global.gameWidth) / 255,
                y: (data[1] * global.gameHeight) / 255,
                color: decodeColor(data[2]),
                size: 0
            });
        }
        minimap.update(map);
        const entries = [];
        for (const {
            id,
            data
        } of leaderboardInt.entries()) {
            entries.push({
                id,
                score: data[0],
                index: String(data[1]),
                name: data[2],
                color: decodeColor(data[3]),
                bar: decodeColor(data[4]),
                nameColor: decodeColor(data[5]),
                label: data[6],
                renderEntity: data[7]
            });
        }
        leaderboard.update(entries);
    }
};

const protocols = {
    "http:": "ws://",
    "https:": "wss://"
};
const incoming = async function(message, socket) {
    global.metrics.lastPacketTime = Date.now();
    await new Promise((Resolve) => setTimeout(Resolve, window.fakeLagMS));
    // Make sure it looks legit.
    global.bandwidth.currentFa += message.data.byteLength;
    global.bandwidth.totalFa += message.data.byteLength;
    const m = protocol.decode(message.data);
    if (m === -1) {
        throw new Error("Malformed packet.");
    }
    // Decide how to interpret it
    switch (m.shift()) {
        case "W": {
            if (m[0]) {
                global.message = "";
                socket.talk("k", global.playerKey);
                // define a pinging function
                socket.ping = (payload) => {
                    socket.talk("p", payload);
                };
                socket.commandCycle = setInterval(() => {
                    if (socket.cmd.check()) {
                        socket.cmd.talk();
                    }
                });
            }
        }; break;


        case "w": { // welcome to the game
            socket.welcomeReceived = true;
            if (m[0]) { // Ask to get the room data first
                socket.talk("s", "", 1, 0, false, 0);
            }
        }; break;
        case "key": { // keep the linked account secret for next login
            const secret = (m[0] || "").toString().substring(0, 64);
            if (secret) {
                localStorage.setItem("playerKeyInputValue", secret);
                const input = document.getElementById("playerKeyInput");
                if (input) {
                    input.value = secret;
                }
            }
        }; break;
        case "R": { // room setup
            global.gameWidth = m[0];
            global.gameHeight = m[1];
            global.player.roomAnim.x.add(m[0]);
            global.player.roomAnim.y.add(m[1]);
            global.roomSetup = expandRoom(JSON.parse(m[2]), true);
            serverStart = JSON.parse(m[3]);
            global.serverStart = serverStart;
            config.roomSpeed = m[4];
            const blackoutData = JSON.parse(m[5]);
            global.advanced.blackout.active = blackoutData.active;
            global.advanced.blackout.color = blackoutData.color;
            global.advanced.roundArena = m[6];
            config.game.instantRespawn = m[7];
            // Start syncing
            socket.talk("S", getNow());
        } break;
        case "r": {
            global.gameWidth = m[0];
            global.gameHeight = m[1];
            global.player.roomAnim.x.add(m[0]);
            global.player.roomAnim.y.add(m[1]);
            global.roomSetup = expandRoom(JSON.parse(m[2]), false);
        } break;
        case "ru": {
            const x = m[0]; const
                y = m[1];
            if (global.roomSetup[y] && global.roomSetup[y][x]) {
                global.roomSetup[y][x].color = m[2];
                global.roomSetup[y][x].image = m[3];
            }
        } break;
            /*
                TODO:
                - Display ban ID when trying to connect under any of these circumstances (right now just a "XXXXXXXX" placeholder)
                - Ban IDs are always 8 chars long, in hex, and (seemingly) randomly generated
                - Each IP ban generates a different code, each temp/perm ban uses the same one from the ban it's referring to
                - Try to avoid duplicate ban IDs just in case of a 1 in 4 billion chance
            */
        case "ipBan": {
            global.message = `Your network has been flagged and is currently restricted.\nIf you are using a VPN or proxy, please turn it off.\nIf you are not using a VPN or proxy of any kind, please contact support at [DISCORD LINK HERE].\nConnection ID: C-${"XXXXXXXX"}`;
        } break;
        case "temporaryBan": {
            global.message = `You have been temporarily banned from the game.\nYou will be able to rejoin after a server restart.\nBan ID: B-${"XXXXXXXX"}`;
        } break;
        case "tempModBan": {
            global.message = `You have been temporarily banned by a game moderator.\nYou will be able to rejoin after a server restart.\nBan ID: M-${"XXXXXXXX"}`;
        } break;
        case "permanentBan": {
            global.message = `You have been permanently banned from the game.\nReason: \nBan ID: U-${"XXXXXXXX"}`;
        } break;
        case "svInfo": {
            // For debugging.
            global.serverStats.serverGamemodeName = m[0];
            global.serverStats.mspt = m[1];
            if (global.showDebug) {
                console.log(`mspt: ${global.serverStats.mspt} total entities on screen: ${global.entities.length} Player X: ${(global.player.renderx).toFixed(1)} Player Y: ${(global.player.rendery).toFixed(1)}`);
            }
        } break;
        case "gSvInfo": {
            global.serverStats.players = m[1];
        } break;
        case "c": { // force camera move
            global.player.renderx = global.player.cx.x = m[0];
            global.player.rendery = global.player.cy.y = m[1];
            global.player.renderv = global.player.view = m[2];
            global.player.isAiming = global.player.isScoping = false;
            global.player.scopeSettle = 0;
            global.player.animX.add(m[0]);
            global.player.animY.add(m[1]);
        } break;
        case "S": { // clock syncing
            const clientTime = m[0];
            const serverTime = m[1];
            const laten = (getNow() - clientTime) / 2;
            const delta = getNow() - laten - serverTime;
            // Add the datapoint to the syncing data
            sync.push({
                delta: delta,
                latency: laten
            });
            // Do it again a couple times
            if (sync.length < 10) {
                // Erase entities if resync is needed.
                if (startSettings.neededtoresync) {
                    global.entities = [];
                }
                // Wait a bit just to space things out
                setTimeout(() => socket.talk("S", getNow()), 10);
            } else {
                // Calculate the clock error
                sync.sort((e, f) => e.latency - f.latency);
                const median = sync[Math.floor(sync.length / 2)].latency;
                let sd = 0;
                let sum = 0;
                let valid = 0;
                for (const e of sync) {
                    sd += Math.pow(e.latency - median, 2);
                }
                sd = Math.sqrt(sd / sync.length);
                for (const e of sync) {
                    if (Math.abs(e.latency - median) < sd) {
                        sum += e.delta;
                        valid++;
                    }
                }
                clockDiff = Math.round(sum / valid);
                if (startSettings.neededtoresync) {
                    startSettings.neededtoresync = false;
                    startSettings.allowtostartgame = true;
                    global.pullSkillBar = false;
                    global.pullUpgradeMenu = false;
                    socket.talk("NWB"); // Ask for new broadcast.
                }
                global.metrics.rendertimes = 1;
                util.pullTotalPlayers();
                global.gameUpdate = true;
                // Now we can ask for spawn.
                socket.talk("s", global.playerName, 0, 1 * config.game.autoLevelUp, global.bodyID ? global.bodyID : false, 1 * config.game.incognitoMode);
                global.bodyID = undefined;
            }
        } break;
        case "m": { // message
            global.createMessage(m[1], m[0]);
        } break;
        case "Em": {
            global.createMessage(m[1], m[0], true);
        } break;
        case "RE": {
            global.mockups = [];
            global.entities = [];
        } break;
        case "CC": {
            global.cached = {};
        } break;
        case "M": {
            if (!m[1]) {
                return;
            }
            const raw = JSON.parse(m[1]);
            global.mockups[m[0]] = Array.isArray(raw) ? decodeMockupVal(raw) : raw;
        } break;
        case "u": { // uplink
            // Pull the camera info
            if (m[0] == true) { // Update camera only if we want to.
                const camx = m[1];
                const camy = m[2];
                global.player.cx.x = camx;
                global.player.cy.y = camy;
                global.player.loc = { x: camx, y: camy };
                global.player.animX.add(m[1]);
                global.player.animY.add(m[2]);
                return;
            }
            const camtime = m[0];
            const camx = m[1];
            const camy = m[2];
            const camfov = m[3];
            const camvx = m[4];
            const camvy = m[5];
            const camscoping = m[6];
            // We'll have to do protocol decoding on the remaining data
            const theshit = m.slice(7);
            // More stuff
            const defaultFov = 2000;
            if (!global.gameStart && startSettings.allowtostartgame) {
                // Start the game
                global.gameStart = true;
                global.gameConnecting = false;
            };
            // Process the data
            if (camtime > global.player.lastUpdate) { // Don't accept out-of-date information.
                if (startSettings.neededtoresync) {
                    return;
                } // Do not update anything when the client is out of sync.
                // Time shenanigans
                lag.add(getNow() - camtime);
                global.player.time = camtime + lag.get();
                global.metrics.rendergap = camtime - global.player.lastUpdate;
                if (global.metrics.rendergap <= 0) {
                    console.log("yo some bullshit is up wtf");
                }
                global.player.lastUpdate = camtime;
                // Convert the gui and entities
                convert.begin(theshit);
                convert.gui();
                convert.data();
                // Save old physics values
                global.player.lastx = global.player.cx.x;
                global.player.lasty = global.player.cy.y;
                global.player.lastvx = global.player.vx;
                global.player.lastvy = global.player.vy;
                global.player.cx.x = camx;
                global.player.cy.y = camy;
                global.player.loc = { x: camx, y: camy };
                global.player.vx = global.died ? 0 : camvx;
                global.player.vy = global.died ? 0 : camvy;
                // For centered camera
                global.player.isScoping = camscoping;
                moveCompensation.reset();
                // Animation stuff
                global.player.animX.add(m[1]);
                global.player.animY.add(m[2]);
                // Fov stuff
                global.player.view = camfov;
                global.player.animv.add(global.player.view);
                if (isNaN(global.player.renderv) || global.player.renderv === 0) {
                    global.player.renderv = defaultFov;
                }
                // Metrics
                global.metrics.lastlag = global.metrics.lag;
                global.metrics.lastuplink = getNow();
            } else {
                console.log(`Old data! Last given time: ${global.player.time}; offered packet timestamp: ${camtime}.`);
            }
            // Send the downlink and the target
            socket.talk("d", Math.max(global.player.lastUpdate, camtime));
            socket.cmd.talk();
            global.updateTimes++; // metrics
        } break;
        case "b": {
            if (startSettings.neededtoresync) {
                return;
            }
            convert.begin(m);
            convert.broadcast();
        } break;
        case "p": { // ping
            setTimeout(() => {
                try {
                    global.socket.ping(Date.now() - clockDiff - serverStart);
                } catch (e) { };
            }, 50);
            16 <= global.metrics.latency.length && global.metrics.latency.shift();
            const c = Date.now() - clockDiff - serverStart - m[0];
            0 < c && global.metrics.latency.push(c);
        } break;
        case "F": { // to pay respects
            global.deathTimestamp = Date.now();
            global.deathAnimation = util.AdvancedSmoothBar(0, 4, 1);
            global.deathAnimation.set(4);
            global.finalScore = util.AdvancedSmoothBar(0, 1.5);
            global.finalScore.set(m[0]);
            global.finalLifetime = util.AdvancedSmoothBar(0, 3);
            global.finalLifetime.set(m[1]);
            global.finalKills = [util.AdvancedSmoothBar(0, 4), util.AdvancedSmoothBar(0, 5.5), util.AdvancedSmoothBar(0, 2.5), util.AdvancedSmoothBar(0, 6)];
            global.respawnTimeout = m[2];
            global.readyToRespawn = false;
            if (global.respawnReadyTimeout) {
                clearTimeout(global.respawnReadyTimeout);
            }
            if (config.game.instantRespawn) {
                global.readyToRespawn = true;
            } else {
                global.respawnReadyTimeout = setTimeout(() => {
                    global.readyToRespawn = true;
                }, 3000);
            }
            if (global.respawnTimeout > 0) {
                global.cannotRespawn = true;
                setTimeout(() => {
                    const respawnTimeoutloop = setInterval(() => {
                        if (global.respawnTimeout <= 1) {
                            global.cannotRespawn = false;
                            global.respawnTimeout = false;
                            clearInterval(respawnTimeoutloop);
                        } else {
                            global.respawnTimeout--;
                        }
                    }, 1000); // One second.
                }, 3000);
            }
            global.finalKills[0].set(m[3]);
            global.finalKills[1].set(m[4]);
            global.finalKills[2].set(m[5]);
            global.finalKills[3].set(m[6]);
            global.finalKillers = [];
            for (let i = 0; i < m[7]; i++) {
                global.finalKillers.push(String(m[8 + i]));
            }
            global.canvas.reverseDirection = false;
            global.died = true;
            global.autoSpin = false;
            global.syncingWithTank = false;
            global.clickables.mobileButtons.active = false;
        } break;
        case "I": { // sync with the tank
            if (m[0]) {
                global.syncingWithTank = true;
            } else {
                global.syncingWithTank = false;
            }
        } break;
        case "DTA": {
            const data = JSON.parse(m[0]);
            if (data.waitTime == "isVideo") {
                const renderDoc = document.createElement("video");
                renderDoc.onloadeddata = function() {
                    renderDoc.muted = false;
                    renderDoc.volume = 1;
                    global.dailyTankAd.isVideo = true;
                    global.dailyTankAd.render = renderDoc;
                    global.dailyTankAd.orginWidth = global.dailyTankAd.width;
                    global.dailyTankAd.orginHeight = global.dailyTankAd.height;
                    if (!data.normalAdSize) {
                        global.dailyTankAd.width = this.videoWidth;
                        global.dailyTankAd.height = this.videoHeight;
                    }
                    socket.talk("DTAST", renderDoc.duration);
                };
                renderDoc.onerror = () => {
                    global.dailyTankAd.renderUI = false;
                    global.createMessage("Failed to load the ad!");
                };
                renderDoc.src = `./img/ads/${data.src}`;
            } else {
                const renderDoc = new Image();
                renderDoc.onload = () => {
                    global.dailyTankAd.render = renderDoc;
                    global.dailyTankAd.orginWidth = global.dailyTankAd.width;
                    global.dailyTankAd.orginHeight = global.dailyTankAd.height;
                    if (!data.normalAdSize) {
                        global.dailyTankAd.width = renderDoc.width;
                        global.dailyTankAd.height = renderDoc.height;
                    }
                    global.dailyTankAd.readyToRender = true;
                    setTimeout(() => {
                        global.dailyTankAd.closeable = true;
                    }, `${data.waitTime}000`);
                };
                renderDoc.onerror = () => {
                    global.dailyTankAd.renderUI = false;
                    global.createMessage("Failed to load the ad!");
                };
                renderDoc.src = `./img/ads/${data.src}`;
            }
            global.dailyTankAd.renderUI = true;
        } break;
        case "DTAD": {
            if (global.dailyTankAd.requestInterval) {
                clearInterval(global.dailyTankAd.requestInterval);
            }
            global.dailyTankAd.exit();
        } break;
        case "DTAST": {
            global.dailyTankAd.render.onended = () => {
                global.dailyTankAd.requestInterval = setInterval(() => {
                    socket.talk("DTAD");
                }, 2000);
                socket.talk("DTAD");
            };
            global.dailyTankAd.render.play();
            global.dailyTankAd.readyToRender = true;
        } break;
        case "SH": {
            const data = JSON.parse(m[0]);
            if (data.type == "camera") { // If the server wants to shake our camera...
                const set = config.graphical.shakeProperties.CameraShake; // Quick define
                if (data.push) {
                    set.shakeDuration += data.duration; // add duration
                    set.shakeAmount += data.amount; // Add amount the shake
                    setTimeout(() => {
                        set.shakeDuration -= data.duration;
                        set.shakeAmount -= data.amount;
                    }, 500);
                } else {
                    set.shakeDuration = data.duration; // Duration
                    set.shakeAmount = data.amount; // Amount the shake
                }
                set.keepShake = data.keepShake; // Keep the shake so it never ends
                // Now trigger it!
                set.shakeStartTime = Date.now();
            }
            if (data.type == "gui") { // If the server wants to shake our GUI...
                const set = config.graphical.shakeProperties.UIShake; // Quick define
                if (data.push) {
                    set.shakeDuration += data.duration; // add duration
                    set.shakeAmount += data.amount; // Add amount the shake
                    setTimeout(() => {
                        set.shakeDuration -= data.duration;
                        set.shakeAmount -= data.amount;
                    }, 500);
                } else {
                    set.shakeDuration = data.duration; // Duration
                    set.shakeAmount = data.amount; // Amount the shake
                }
                set.keepShake = data.keepShake; // Keep the shake so it never ends
                // Now trigger it!
                set.shakeStartTime = Date.now();
            }
        } break;
        case "t": {
            // Close the socket
            socket.onclose = () => { };
            socket.close();
            global.dailyTankAd.exit();
            socket.open = false;
            clearInterval(socket.commandCycle);
            global.gameStart = false;

            // Reset the player
            global.player = global.initPlayer();

            // Setup
            global.gameLoading = true;
            global.serverAdd = m[0];
            global.bodyID = m[1];
            if (global.serverMap[global.serverAdd]) {
                global.serverMap[global.serverAdd].onclick();
            }

            // Update the location hash
            const server = global.servers.find((s) => s.ip === m[0]);
            if (server) {
                location.hash = `#${server.id}`;
            }
            global.locationHash = location.hash;

            // Reconnect server
            global.reconnect();
        } break;
        case "T": {
            global.generateTankTree = true;
            global.renderTankTree = true;
        } break;

        case "K": { // kicked
            // Put your code while being kicked from the server.
        } break;
        case "z": { // name color
            global.nameColor = decodeColor(m[0]);
        } break;
        case "Op": { // operator status change telling
            global.hasOperator = m[0];
            // If lost op remove the key buttons
            if (!global.hasOperator) {
                global.operatorKeyboard.open = false;
                global.operatorKeyboard.prefix = null;
            }
        } break;
        case "RM": { // Reset minimap teams if needed
            minimapTeamInt.reset();
            minimapAllInt.elements = {};
        } break;
        case "RL": { // Reset leaderboard if needed
            leaderboardInt.reset();
        } break;
        case "message": {
            global.message = m[0];
        } break;
        case "AS": { // Activating smooth camera if needed.
            config.graphical.smoothcamera2 = config.graphical.smoothcamera;
            config.graphical.smoothcamera = true;
        } break;
        case "DS": { // Deactivate smooth camera if needed.
            if (!config.graphical.smoothcamera2) {
                config.graphical.smoothcamera = false;
            }
            delete config.graphical.smoothcamera2;
        } break;
        case "CHAT_MESSAGE_ENTITY": {
            if (!global.chats) {
                global.chats = {};
            }
            for (const data of JSON.parse(m[0])) {
                if (!global.chats[data.id]) {
                    global.chats[data.id] = [];
                }
                for (const e of data.messages) {
                    const alreadyExists = global.chats[data.id].find((msg) => msg.id === e.id);
                    if (!alreadyExists) {
                        const alpha = util.AdvancedSmoothBar(0, 0.3, 1.5);
                        global.chats[data.id].push({
                            text: e.text,
                            id: e.id,
                            alpha: alpha
                        });
                        alpha.set(1);
                    }
                }
                for (let i = 0; i < global.chats[data.id].length; i++) {
                    const e = global.chats[data.id][i];
                    const existing = data.messages.find((o) => o.id === e.id);
                    if (!existing && !e.erased) {
                        e.erased = true;
                        e.alpha.set(0);
                    };
                }
            }
        } break;
    };
};
const socketInit = () => {
    window.resizeEvent();
    const socket = new WebSocket(protocols[location.protocol] + global.serverAdd);
    // Set up our socket
    socket.binaryType = "arraybuffer";
    socket.open = false;
    // Handle commands
    let flag = false;
    const commands = [
        false, // up
        false, // down
        false, // left
        false, // right
        false, // lmb
        false, // mmb
        false, // rmb
        false
    ];
    socket.cmd = {
        set: (index, value) => {
            if (commands[index] !== value) {
                commands[index] = value;
                flag = true;
            }
        },
        talk: () => {
            flag = false;
            let o = 0;
            for (let i = 0; i < 8; i++) {
                if (commands[i]) {
                    o += Math.pow(2, i);
                }
            }
            const ratio = util.getRatio();
            socket.talk("C", Math.round(global.target.x / ratio), Math.round(global.target.y / ratio), global.reverseTank, o);
        },
        check: () => flag,
        getMotion: () => ({
            x: commands[3] - commands[2],
            y: commands[1] - commands[0]
        }),
        getInputs: () => ({
            up: commands[0],
            down: commands[1],
            left: commands[2],
            right: commands[3],
            lmb: commands[4],
            mmb: commands[5],
            rmb: commands[6]
        }),
        reactNow: () => {
            flag = true;
            return flag;
        }
    };

    socket.talk = async (...message) => {
        await new Promise((Resolve) => setTimeout(Resolve, window.fakeLagMS));
        // Make sure the socket is open before we do anything
        if (!socket.open) {
            return 1;
        }
        message = protocol.encode(message);
        socket.send(message);
        global.bandwidth.currentHa += message.byteLength;
        global.bandwidth.totalHa += message.byteLength;
    };

    socket.onopen = function socketOpen() {
        socket.open = true;
        // define a pinging function
        socket.ping = (payload) => socket.talk("p", payload);
    };

    socket.onmessage = (msg) => incoming(msg, socket);

    socket.onclose = () => {
        if (!global.gameLoading) {
            return;
        }
        clearInterval(socket.commandCycle);
        clearInterval(global.socketMotionCycle);
        if (global.dailyTankAd.render) {
            global.dailyTankAd.exit();
        }
        socket.open = false;
        global.disconnected = true;
        global.disconnectTimestamp = Date.now();
        if (socket.welcomeReceived && !global.died && localStorage.getItem("optAutoReconnectChecked") === "true") {
            setTimeout(() => {
                if (global.disconnected && !global.died) {
                    global.reconnect();
                }
            }, config.game.autoReconnectDelay);
        }
    };

    socket.onerror = (error) => {
        clearInterval(socket.commandCycle);
        clearInterval(global.socketMotionCycle);
        //global.message = "Socket timed out.";
    };

    return socket;
};

const resync = () => {
    const socket = global.socket;
    startSettings.neededtoresync = true;
    startSettings.allowtostartgame = false;
    sync = [];
    clockDiff = 0;
    serverStart = 0;
    minimapAllInt.elements = {};
    minimapTeamInt.elements = {};
    leaderboardInt.elements = {};
    leaderboard.entries = {};
    minimap.map = {};
    socket.talk("S", Date.now() - clockDiff - serverStart);
};

global.resetSocket = () => {
    sync = [];
    clockDiff = 0;
    serverStart = 0;
    sscore.set(0);
    gui.points = 0,
    gui.playerid = -1,
    gui.class = "";
    gui.root = "";
    minimap.map = {};
    minimapAllInt.elements = {};
    minimapTeamInt.elements = {};
    leaderboard.entries = {};
    leaderboardInt.reset();
    global.socket = [];
};

global.reconnectSocket = () => {
    sync = [];
    clockDiff = 0;
    serverStart = 0;
    sscore.set(0);
    gui.points = 0,
    gui.playerid = -1,
    gui.class = "";
    gui.root = "";
    gui.upgrades = [];
    minimap.map = {};
    minimapAllInt.elements = {};
    minimapTeamInt.elements = {};
    leaderboard.entries = {};
    leaderboardInt.reset();
    global.socket = [];
    global.socket = socketInit();
};

export { socketInit, resync, gui, leaderboard, minimap, moveCompensation, lag, getNow, clockDiff, serverStart };
