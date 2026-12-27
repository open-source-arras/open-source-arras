import { util } from "./util.js";
import { global } from "./global.js";

const canvas = document.getElementById("mainMenuCanvas");
const ctx = canvas.getContext("2d");
const input = document.getElementById("optName");
const wrapper = document.getElementById("startMenuWrapper");

const images = {};
for (const name of ["discord", "stoat", "youtube", "source"]) {
    const image = new Image();
    image.src = "/img/" + name + ".svg";
    images[name] = image;
}

const COLORS = {
    panel: "#dde6eb",
    green: "#8abc3f",
    play: "#a9d86d",
    white: "#ffffff",
    text: "#343434",
    hoverText: "#5f5f5f",
    server: "#777777",
    featured: "#e8ae00",
    border: "#cccccc",
    changelog: "#000000",
    link: "#484848",
    linkHover: "#909090"
};

const TYPE_MAP = {
    "Announcement": "announcement",
    "Balance": "balance",
    "Balance Update": "balance-update",
    "Balance Update Details": "balance",
    "Event": "event",
    "Event Poll": "poll",
    "Gamemode": "event",
    "Gamemode Poll": "poll",
    "Patch": "patch",
    "Poll": "poll",
    "Update": "update"
};

const HIDDEN_TYPES = {
    default: ["balance", "patch"],
    updates: ["announcement", "poll", "event", "balance", "patch"],
    balance: ["update", "announcement", "poll", "event", "patch"],
    changelog: []
};

const TABS = [
    { type: "default", label: "Bulletin Board", title: "Updates, events, polls, and announcements" },
    { type: "updates", label: "Updates", title: "All major updates" },
    { type: "balance", label: "Balance", title: "Every balance update, major or minor" },
    { type: "changelog", label: "Changelog", title: "Every single update" }
];

const BOTTOM_LINKS = [
    { id: "discord", x: 22, width: 40, image: "discord", color: "#7289da", text: "", href: "https://discord.gg/arras", title: "Join the official Open Source Arras community Discord server!" },
    { id: "stoat", x: 69, width: 40, image: "stoat", color: "#282038", text: "", href: "https://stt.gg/S4tqfeAK", title: "Join the official Open Source Arras community Stoat server!" },
    { id: "youtube", x: 116, width: 40, image: "youtube", color: "#f71701", text: "", href: "https://www.youtube.com/@OpenSourceArras", title: "" },
    { id: "source", x: 163, width: 205, image: "source", color: "#00b0e0", text: "Source Code", href: "https://github.com/open-source-arras/open-source-arras", title: "" }
];

const SERVER_ROW_HEIGHT = 14;

const entries = [];
let changelogActive = "default";
let changelogScroll = 0;
let changelogCache = {};
let started = false;
let pressedKey = null;
let pointer = { x: -100000, y: -100000, mx: -100000, my: -100000, inside: false };
let drag = null;
let optionsPointerDown = false;
let lastInputStyle = "";
let currentHits = [];
const PANEL_HEIGHT = 390;
const PANEL_TOP = 75;
const BODY_LINE_HEIGHT = 16.8;
const CHANGELOG_FIRST_Y = 127;

const serverState = {
    filters: [],
    rows: [],
    emptyText: "",
    startEnabled: false
};
let serverScroll = 0;

const tooltip = {
    alpha: util.Smoothbar(0, 2, 3, 0.06, 0.025, true),
    row: null,
    text: "",
    x: 0,
    y: 0
};

const charWidthCache = new Map();

function measureDesignText(text, size, bold = false) {
    ctx.font = (bold ? "bold " : "") + size + "px Ubuntu";
    return ctx.measureText(text).width;
}

function measureButtonLabel(text) {
    ctx.font = "bold 16px Ubuntu";
    return ctx.measureText(text).width * 0.75 + 16;
}

function charWidth(ch, bold) {
    const key = (bold ? "1:" : "0:") + ch;
    let width = charWidthCache.get(key);
    if (width === undefined) {
        width = measureDesignText(ch, 14, bold);
        charWidthCache.set(key, width);
    }
    return width;
}

function measureCharItems(chars) {
    let width = 0;
    let start = 0;
    while (start < chars.length) {
        const style = chars[start].style;
        let end = start + 1;
        let text = chars[start].ch;
        while (end < chars.length && chars[end].style === style) {
            text += chars[end].ch;
            end++;
        }
        width += measureDesignText(text, 14, style.bold);
        start = end;
    }
    return width;
}

function darkenColor(color, factor = 0.8) {
    const match = /^#([0-9a-f]{6})$/i.exec(color || "");
    if (!match) return "rgba(0, 0, 0, 0.2)";
    const value = parseInt(match[1], 16);
    const r = Math.floor(((value >> 16) & 255) * factor);
    const g = Math.floor(((value >> 8) & 255) * factor);
    const b = Math.floor((value & 255) * factor);
    return "rgb(" + r + "," + g + "," + b + ")";
}

function drawDesignText(scale, text, x, y, size, color, options = {}) {
    if (text === undefined || text === null || text === "") return;
    text = String(text);
    const bold = !!options.bold;
    const fontSize = Math.ceil(size * scale * 10 - 1e-9) / 10;
    const alignH = options.align === "center" ? 1 : 0;
    const alignV = options.valign === "middle" ? 1 : 0;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = (bold ? "bold " : "") + fontSize + "px Ubuntu";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const textWidth = ctx.measureText(text).width;
    const quadX = Math.floor(x * scale - 1 - alignH * 0.5 * textWidth);
    const quadY = Math.ceil(y * scale - 1 - alignV * 0.5 * fontSize);
    const glyphHeight = Math.ceil(fontSize) + 2;
    ctx.fillStyle = color;
    ctx.fillText(text, quadX + 1, quadY + glyphHeight / 2);
    ctx.restore();
}

function roundedRectPath(context, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + w - r, y);
    context.quadraticCurveTo(x + w, y, x + w, y + r);
    context.lineTo(x + w, y + h - r);
    context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    context.lineTo(x + r, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
}

function fillRoundedRect(x, y, w, h, r, fill) {
    roundedRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
}

function parseColorFromStyle(style) {
    const match = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(style || "");
    return match ? match[1].trim() : null;
}

function parseRuns(html, options = {}) {
    const parsed = new DOMParser().parseFromString("<body>" + (html || "") + "</body>", "text/html");
    const runs = [];
    const walk = (node, style) => {
        if (node.nodeType === 3) {
            const text = node.nodeValue.replace(/\s+/g, " ");
            if (text) runs.push({ text, style });
            return;
        }
        if (node.nodeType !== 1) return;
        const tag = node.tagName.toLowerCase();
        if (tag === "br") {
            runs.push({ break: true });
            return;
        }
        if (tag === "script" || tag === "style") return;
        const next = {
            bold: style.bold,
            color: style.color,
            underline: style.underline,
            link: style.link
        };
        if (tag === "b" || tag === "strong") next.bold = true;
        if (tag === "u" || tag === "ins") next.underline = true;
        if (tag === "font") {
            const color = node.getAttribute("color");
            if (color) next.color = color.startsWith("#") ? color : "#" + color;
        }
        if (tag === "span") {
            const color = parseColorFromStyle(node.getAttribute("style"));
            if (color) next.color = color.startsWith("#") || color.startsWith("rgb") || color.startsWith("hsl") ? color : "#" + color;
        }
        if (tag === "a") {
            const href = node.getAttribute("href") || "";
            if (href) {
                const link = { href };
                if (href.trim() === "javascript:;" && options.javascriptAction) link.action = options.javascriptAction;
                next.link = link;
                next.underline = true;
                if (!next.color) next.color = COLORS.link;
            }
        }
        for (const child of node.childNodes) walk(child, next);
    };
    const rootStyle = {
        bold: !!options.bold,
        color: null,
        underline: false,
        link: null
    };
    for (const child of parsed.body.childNodes) walk(child, rootStyle);
    return runs;
}

function tokenizeRuns(runs) {
    const tokens = [];
    let word = null;
    const pushWord = () => {
        if (!word) return;
        tokens.push({ word: true, chars: word, width: measureCharItems(word) });
        word = null;
    };
    for (const run of runs) {
        if (run.break) {
            pushWord();
            tokens.push({ break: true });
            continue;
        }
        let i = 0;
        const text = run.text;
        while (i < text.length) {
            const ch = text[i];
            if (/\s/.test(ch)) {
                pushWord();
                let chars = [];
                while (i < text.length && /\s/.test(text[i])) {
                    chars.push({ ch: " ", style: run.style });
                    i++;
                }
                if (chars.length) {
                    const last = tokens[tokens.length - 1];
                    if (!last || !last.space) {
                        tokens.push({ space: true, chars, width: measureCharItems(chars) });
                    }
                }
            } else {
                if (!word) word = [];
                word.push({ ch, style: run.style });
                i++;
            }
        }
    }
    pushWord();
    return tokens;
}

function wrapRuns(runs, maxWidth) {
    const tokens = tokenizeRuns(runs);
    const lines = [];
    let line = [];
    let width = 0;
    let hasWord = false;
    const flush = () => {
        while (line.length && line[line.length - 1].ch === " ") line.pop();
        if (line.length) lines.push(line);
        line = [];
        width = 0;
        hasWord = false;
    };
    for (const token of tokens) {
        if (token.break) {
            flush();
            continue;
        }
        if (token.space) {
            if (!line.length) continue;
            for (const item of token.chars) {
                line.push(item);
                width += measureDesignText(" ", 14, item.style.bold);
            }
            continue;
        }
        if (token.width <= maxWidth) {
            if (hasWord && width + token.width > maxWidth) flush();
            for (const item of token.chars) line.push(item);
            width += token.width;
            hasWord = true;
            continue;
        }
        if (hasWord) flush();
        let chunk = [];
        let chunkWidth = 0;
        for (const item of token.chars) {
            const w = charWidth(item.ch, item.style.bold);
            if (chunk.length && chunkWidth + w > maxWidth) {
                line = chunk;
                chunk = [];
                chunkWidth = 0;
                lines.push(line);
                line = [];
            }
            chunk.push(item);
            chunkWidth += w;
        }
        if (chunk.length) {
            line = chunk;
            width = chunkWidth;
            hasWord = true;
        }
    }
    flush();
    return lines;
}

function buildSegments(chars, baseX) {
    const segments = [];
    let current = null;
    let x = baseX;
    for (const item of chars) {
        if (!current || current.style !== item.style) {
            if (current) {
                current.width = measureDesignText(current.text, 14, current.style.bold);
                segments.push(current);
                x += current.width;
            }
            current = { text: item.ch, style: item.style, x };
        } else {
            current.text += item.ch;
        }
    }
    if (current) {
        current.width = measureDesignText(current.text, 14, current.style.bold);
        segments.push(current);
    }
    return segments;
}

function buildChangelogEntry(block, cutoff = null, options = {}) {
    if (!block || !block[0]) return null;
    const rawTitle = block[0];
    const match = rawTitle.match(/^([A-Za-z ]+[A-Za-z])\s*\[([0-9-]+)\]\s*(.+)?$/) || [rawTitle, rawTitle, null];
    const typeName = match[1];
    const type = TYPE_MAP[typeName] || null;
    const titleParts = [typeName];
    let skip = 0;
    if (match[2]) {
        const timestamp = +new Date(match[2] + "T00:00:00Z") + 252e5;
        if (cutoff != null && timestamp + cutoff < Date.now()) return null;
        titleParts.push(new Date(timestamp).toLocaleDateString("default", {
            year: "numeric",
            month: "long",
            day: "numeric",
            timeZone: "UTC"
        }));
    }
    if (typeName) skip = 1;
    if (match[3]) titleParts.push(match[3]);
    const titleRuns = parseRuns(titleParts.join(" - "), { bold: true });
    const items = block.slice(skip).map(item => parseRuns(item, options));
    return {
        types: type ? [type] : [],
        titleRuns,
        items
    };
}

function addChangelog(block, cutoff = null) {
    const entry = buildChangelogEntry(block, cutoff);
    if (!entry) return false;
    entries.push(entry);
    changelogCache = {};
    return true;
}

function addOlderChangelogs(blocks) {
    let entry = null;
    const loadOlder = () => {
        const index = entries.indexOf(entry);
        if (index !== -1) entries.splice(index, 1);
        for (const block of blocks) addChangelog(block);
        changelogCache = {};
    };
    entry = buildChangelogEntry([
        "Older Changelogs",
        "<a class=\"view-older-changelogs\" href=\"javascript:;\">Click here to load changelogs more than 6 months old.</a>"
    ], null, { javascriptAction: loadOlder });
    if (entry) {
        entries.push(entry);
        changelogCache = {};
    }
}

async function loadChangelog() {
    const response = await fetch("CHANGELOG.md", { cache: "no-cache" }).then(res => res.text());
    const blocks = [];
    let block = null;
    for (const line of response.split("\n")) {
        if (!line.length) continue;
        if (line[0] === "#") {
            if (block) blocks.push(block);
            block = [line.slice(1).trim()];
        } else if (line[0] === "-") {
            if (block) block.push(line.slice(1).trim());
        } else if (block && block.length) {
            block[block.length - 1] += " " + line.trim();
        }
    }
    if (block) blocks.push(block);
    let index = 0;
    while (index < blocks.length && addChangelog(blocks[index], 157248e5)) index++;
    if (index < blocks.length) addOlderChangelogs(blocks.slice(index));
}

function buildChangelogLayout(tab) {
    const hidden = new Set(HIDDEN_TYPES[tab] || []);
    const visibleEntries = entries.filter(entry => !entry.types.some(type => hidden.has(type)));
    const lines = [];
    let cursor = CHANGELOG_FIRST_Y;
    for (let entryIndex = 0; entryIndex < visibleEntries.length; entryIndex++) {
        const entry = visibleEntries[entryIndex];
        const titleLines = wrapRuns(entry.titleRuns, 330);
        for (let i = 0; i < titleLines.length; i++) {
            const chars = titleLines[i];
            lines.push({ kind: "heading", y: cursor, height: BODY_LINE_HEIGHT, x: 0, chars });
            cursor += i === titleLines.length - 1 ? 31.0 : BODY_LINE_HEIGHT;
        }
        if (!titleLines.length) cursor += 31.0;
        if (entry.items.length) {
            for (const runs of entry.items) {
                let itemLines = wrapRuns(runs, 280);
                if (!itemLines.length) itemLines = [[]];
                let first = true;
                for (const chars of itemLines) {
                    lines.push({ kind: "item", y: cursor, height: BODY_LINE_HEIGHT, x: 25, chars, bullet: first });
                    first = false;
                    cursor += BODY_LINE_HEIGHT;
                }
            }
        }
        cursor += 20.0;
        if (entryIndex < visibleEntries.length - 1) {
            lines.push({ kind: "divider", y: cursor });
            cursor += 17.0;
        }
    }
    for (const line of lines) {
        if (line.kind === "divider") continue;
        line.segments = buildSegments(line.chars, line.x);
    }
    return { lines, height: cursor - CHANGELOG_FIRST_Y };
}

function setServerState(state) {
    serverState.filters = state.filters || [];
    serverState.rows = state.rows || [];
    serverState.emptyText = state.emptyText || "";
    serverState.startEnabled = !!state.startEnabled;
    serverScroll = 0;
    tooltip.row = null;
    tooltip.text = "";
    tooltip.alpha.force(0);
}

function createLayout() {
    const scale = Math.max(canvas.width / 1920, canvas.height / 1080);
    const designWidth = canvas.width / scale;
    const panelW = Math.max(0, Math.min(1130, designWidth - 10));
    const panelX = (designWidth - panelW) / 2;
    const panelY = PANEL_TOP;
    const mainX = panelX + 392;
    const mainY = panelY + 20;
    const mainW = 346;
    const logX = panelX + 760;
    const logW = Math.max(0, panelW - 780);
    const patchRect = { x: logX, y: panelY + 45, w: logW, h: 325 };
    const serverClip = { x: panelX + 390, y: panelY + 144, w: 350, h: 128 };
    const logo = { x: panelX + 482, y: panelY + 54, radius: 30 };
    return {
        scale,
        panel: { x: panelX, y: panelY, w: panelW, h: PANEL_HEIGHT },
        mainX,
        mainY,
        mainCenter: panelX + 565,
        logX,
        logY: panelY + 20,
        logW,
        patchRect,
        serverClip,
        baseRowY: panelY + 150,
        logo,
        logoRect: { x: logo.x - logo.radius, y: logo.y - logo.radius, w: logo.radius * 2, h: logo.radius * 2 },
        inputRect: { x: mainX, y: mainY + 257, w: mainW, h: 40 },
        playRect: { x: mainX, y: mainY + 305, w: mainW, h: 40 },
        links: BOTTOM_LINKS.map(link => ({
            link,
            rect: { x: panelX + link.x, y: mainY + 305, w: link.width, h: 40 }
        }))
    };
}

function buttonState(key, hoverHit) {
    if (pressedKey === key) return "active";
    if (hoverHit && hoverHit.key === key) return "hover";
    return "normal";
}

function drawButtonBase(rect, state, color) {
    const offset = state === "hover" ? 2 : state === "active" ? 4 : 0;
    const actual = { x: rect.x, y: rect.y + offset, w: rect.w, h: rect.h - offset };
    const shadow = darkenColor(color, 0.8);
    if (state === "active") {
        fillRoundedRect(actual.x, actual.y, actual.w, actual.h, 5, shadow);
        return actual;
    }
    fillRoundedRect(actual.x, actual.y, actual.w, actual.h, 5, color);
    const shadowHeight = state === "hover" ? 2 : 4;
    ctx.save();
    roundedRectPath(ctx, actual.x, actual.y, actual.w, actual.h, 5);
    ctx.clip();
    ctx.fillStyle = shadow;
    ctx.fillRect(actual.x, actual.y + actual.h - shadowHeight, actual.w, shadowHeight);
    ctx.restore();
    return actual;
}

function drawImageOrFallback(name, x, y, width, height, fallback) {
    const image = images[name];
    if (image && image.complete && image.naturalWidth) {
        const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
        const drawWidth = image.naturalWidth * scale;
        const drawHeight = image.naturalHeight * scale;
        ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
    } else if (fallback) {
        fallback(x, y, width, height);
    }
}

function drawLogo(cx, cy) {
    ctx.fillStyle = COLORS.green;
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = COLORS.white;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + 10.125, cy - 19.875);
    ctx.lineTo(cx + 1.125, cy - 10.875);
    ctx.lineTo(cx + 10.875, cy - 1.125);
    ctx.lineTo(cx + 19.875, cy - 10.125);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COLORS.white;
    ctx.beginPath();
    ctx.arc(cx - 3.75, cy + 3.75, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.green;
    ctx.beginPath();
    ctx.arc(cx - 3.75, cy + 3.75, 13.5, 0, Math.PI * 2);
    ctx.fill();
}

function drawIconFallback(x, y, width, height) {
    ctx.fillStyle = COLORS.white;
    ctx.fillRect(x + width * 0.25, y + height * 0.25, width * 0.5, height * 0.5);
}

function findHit(hits, x, y) {
    for (let i = hits.length - 1; i >= 0; i--) {
        const hit = hits[i];
        const clip = hit.clip;
        if (clip && (x < clip.x || y < clip.y || x > clip.x + clip.w || y > clip.y + clip.h)) continue;
        const rect = hit.rect;
        if (x >= rect.x && y >= rect.y && x <= rect.x + rect.w && y <= rect.y + rect.h) return hit;
    }
    return null;
}

function cursorForHit(hit) {
    if (!hit) return "default";
    if (hit.type === "play") return serverState.startEnabled ? "pointer" : "default";
    if (hit.type === "server") return hit.row.selected ? "default" : "pointer";
    if (hit.type === "filter") {
        const group = serverState.filters[hit.groupIndex];
        return group && group.options[hit.optionIndex] && group.options[hit.optionIndex].active ? "default" : "pointer";
    }
    if (hit.type === "tab") return hit.tab.type === changelogActive ? "default" : "pointer";
    return "pointer";
}

function titleForHit(hit) {
    if (!hit) return "";
    if (hit.type === "bottomLink") return hit.link.title;
    if (hit.type === "tab") return hit.tab.title;
    return "";
}

function activateHit(hit) {
    if (!hit) return;
    if (hit.type === "play") {
        if (serverState.startEnabled) global.startGame();
        return;
    }
    if (hit.type === "logo") {
        window.location.href = "/";
        return;
    }
    if (hit.type === "bottomLink") {
        window.location.href = hit.link.href;
        return;
    }
    if (hit.type === "filter") {
        const group = serverState.filters[hit.groupIndex];
        if (!group.options[hit.optionIndex].active) group.onSelect(hit.optionIndex);
        return;
    }
    if (hit.type === "tab") {
        if (hit.tab.type === changelogActive) return;
        changelogActive = hit.tab.type;
        changelogScroll = 0;
        return;
    }
    if (hit.type === "server") {
        hit.row.onclick();
        return;
    }
    if (hit.type === "changelogLink") {
        const link = hit.link;
        if (link.action) {
            link.action();
            return;
        }
        const href = link.href || "";
        const hashIndex = href.lastIndexOf("#");
        if (hashIndex !== -1) {
            const hash = href.slice(hashIndex + 1);
            if (hash === "options-menu") {
                if (global.openOptionsMenu) global.openOptionsMenu();
                return;
            }
            if (TABS.some(tab => tab.type === hash)) {
                if (changelogActive !== hash) {
                    changelogActive = hash;
                    changelogScroll = 0;
                }
                return;
            }
        }
        if (/^javascript:/i.test(href)) return;
        if (href) window.location.href = href;
    }
}

function getPointer(event) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: -100000, y: -100000 };
    const scale = canvas.width / rect.width;
    return {
        x: (event.clientX - rect.left) * scale,
        y: (event.clientY - rect.top) * scale
    };
}

function drawChangelogLine(drawText, line, baseX, topY, hoverHit, contentWidth) {
    if (line.kind === "divider") {
        ctx.fillStyle = "#bcc3c8";
        ctx.fillRect(baseX, topY, contentWidth, 2);
        return;
    }
    if (line.bullet) {
        ctx.fillStyle = COLORS.changelog;
        ctx.beginPath();
        ctx.arc(baseX + 13, topY + 7, 2, 0, Math.PI * 2);
        ctx.fill();
    }
    for (let index = 0; index < line.segments.length; index++) {
        const segment = line.segments[index];
        const style = segment.style;
        const hovered = hoverHit && hoverHit.type === "changelogLink" && hoverHit.link === style.link;
        const color = hovered && style.link ? COLORS.linkHover : style.color || COLORS.changelog;
        const x = baseX + segment.x;
        drawText(segment.text, x, topY, 14, color, {
            bold: style.bold,
            align: "left",
            valign: "top"
        });
        if (style.underline || style.link) {
            ctx.fillStyle = color;
            ctx.fillRect(x, topY + 14.6, segment.width, 1);
        }
    }
}

function drawTooltip(drawText) {
    tooltip.alpha.set(tooltip.row ? 1 : 0);
    const alpha = tooltip.alpha.get();
    if (alpha <= 0.001 || !tooltip.text) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const text = tooltip.text;
    const boxW = measureDesignText(text, 13.5, true) + 18;
    const boxH = 31;
    fillRoundedRect(tooltip.x, tooltip.y, boxW, boxH, 8, "rgba(30, 30, 30, 0.40)");
    drawText(text, tooltip.x + 9, tooltip.y + boxH / 2 + 1, 13.5, COLORS.white, {
        bold: true,
        align: "left",
        valign: "middle"
    });
    ctx.restore();
}

function render() {
    if (!canvas.width || !canvas.height) return;
    const layout = createLayout();
    const {
        scale, panel, mainY, mainX, mainCenter,
        logX, logY, logW, patchRect, serverClip, baseRowY,
        logo, logoRect, inputRect, playRect, links
    } = layout;
    const text = (value, x, y, size, color, options) => drawDesignText(scale, value, x, y, size, color, options);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true;

    if (!changelogCache[changelogActive]) changelogCache[changelogActive] = buildChangelogLayout(changelogActive);
    const changelogLayout = changelogCache[changelogActive];
    const maxChangelogScroll = Math.max(0, changelogLayout.height + 17 - patchRect.h);
    changelogScroll = Math.min(Math.max(changelogScroll, 0), maxChangelogScroll);

    const visibleRows = serverState.rows.filter(row => row.visible);
    const maxServerScroll = Math.max(0, visibleRows.length * SERVER_ROW_HEIGHT - serverClip.h);
    serverScroll = Math.min(Math.max(serverScroll, 0), maxServerScroll);

    const filterRows = serverState.filters.map((group, groupIndex) => {
        const widths = group.options.map(option => measureButtonLabel(option.name));
        const totalWidth = widths.reduce((sum, width) => sum + width, 0);
        const top = mainY + 72 + groupIndex * 25;
        let x = mainCenter - totalWidth / 2;
        const rects = widths.map(width => {
            const rect = { x, y: top, w: width, h: 21 };
            x += width;
            return rect;
        });
        return { group, rects };
    });

    const tabWidths = TABS.map(tab => measureButtonLabel(tab.label));
    const tabsTotalWidth = tabWidths.reduce((sum, width) => sum + width, 0);
    let tabX = logX + logW / 2 - tabsTotalWidth / 2;
    const tabRects = tabWidths.map(width => {
        const rect = { x: tabX, y: logY, w: width, h: 21 };
        tabX += width;
        return rect;
    });

    const hits = [];
    for (const item of links) {
        hits.push({
            key: "bottom:" + item.link.id,
            type: "bottomLink",
            rect: item.rect,
            link: item.link
        });
    }
    hits.push({ key: "logo", type: "logo", rect: logoRect });
    for (let groupIndex = 0; groupIndex < filterRows.length; groupIndex++) {
        const filterRow = filterRows[groupIndex];
        for (let optionIndex = 0; optionIndex < filterRow.rects.length; optionIndex++) {
            hits.push({
                key: "filter:" + groupIndex + ":" + optionIndex,
                type: "filter",
                rect: filterRow.rects[optionIndex],
                groupIndex,
                optionIndex
            });
        }
    }
    hits.push({ key: "play", type: "play", rect: playRect });
    for (let i = 0; i < TABS.length; i++) {
        hits.push({
            key: "tab:" + TABS[i].type,
            type: "tab",
            rect: tabRects[i],
            tab: TABS[i]
        });
    }
    for (let i = 0; i < visibleRows.length; i++) {
        const row = visibleRows[i];
        const anchorY = baseRowY + i * SERVER_ROW_HEIGHT - serverScroll;
        const top = Math.max(anchorY - 7, serverClip.y);
        const bottom = Math.min(anchorY + 7, serverClip.y + serverClip.h);
        if (bottom <= top) continue;
        hits.push({
            key: "server:" + row.server.id,
            type: "server",
            rect: { x: serverClip.x, y: top, w: serverClip.w, h: bottom - top },
            row,
            rowBottom: anchorY + 7
        });
    }
    for (let i = 0; i < changelogLayout.lines.length; i++) {
        const line = changelogLayout.lines[i];
        if (line.kind === "divider") continue;
        for (let j = 0; j < line.segments.length; j++) {
            const segment = line.segments[j];
            if (!segment.style.link) continue;
            hits.push({
                key: "changelog:" + i + ":" + j,
                type: "changelogLink",
                rect: {
                    x: logX + 10 + segment.x,
                    y: line.y - changelogScroll,
                    w: segment.width,
                    h: BODY_LINE_HEIGHT
                },
                clip: patchRect,
                link: segment.style.link
            });
        }
    }
    currentHits = hits;

    const pointerMpos = { x: pointer.x * scale, y: pointer.y * scale };
    const overOptions = pointer.inside && global.optionsMenuContainsPoint ? global.optionsMenuContainsPoint(pointerMpos) : false;
    const hoverHit = pointer.inside && !overOptions ? findHit(hits, pointer.x, pointer.y) : null;

    fillRoundedRect(panel.x, panel.y, panel.w, panel.h, 5, COLORS.panel);

    for (const item of links) {
        const state = buttonState("bottom:" + item.link.id, hoverHit);
        const actual = drawButtonBase(item.rect, state, item.link.color);
        drawImageOrFallback(item.link.image, actual.x + 8, actual.y + 7, 24, 24, drawIconFallback);
        if (item.link.text) {
            if (state !== "active") {
                text(item.link.text, actual.x + 40, actual.y + 21, 13, darkenColor(item.link.color, 0.8), {
                    bold: true,
                    align: "left",
                    valign: "middle"
                });
            }
            text(item.link.text, actual.x + 40, actual.y + 19, 13, COLORS.white, {
                bold: true,
                align: "left",
                valign: "middle"
            });
        }
    }

    drawLogo(logo.x, logo.y);
    text("arras.io", panel.x + 524, panel.y + 56, 40, "#000000", {
        bold: true,
        align: "left",
        valign: "middle"
    });

    for (let groupIndex = 0; groupIndex < filterRows.length; groupIndex++) {
        const filterRow = filterRows[groupIndex];
        for (let optionIndex = 0; optionIndex < filterRow.group.options.length; optionIndex++) {
            const option = filterRow.group.options[optionIndex];
            const rect = filterRow.rects[optionIndex];
            const hovered = hoverHit && hoverHit.type === "filter" && hoverHit.groupIndex === groupIndex && hoverHit.optionIndex === optionIndex;
            if (option.active) {
                fillRoundedRect(rect.x, rect.y, rect.w, rect.h, 5, COLORS.green);
            }
            text(option.name, rect.x + rect.w / 2, rect.y + rect.h / 2, 12, option.active ? COLORS.white : hovered ? COLORS.hoverText : COLORS.text, {
                bold: true,
                align: "center",
                valign: "middle"
            });
        }
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(serverClip.x, serverClip.y, serverClip.w, serverClip.h);
    ctx.clip();
    if (!visibleRows.length && serverState.emptyText) {
        text(serverState.emptyText, mainCenter, baseRowY, 13, "#a8a8a8", {
            bold: true,
            align: "center",
            valign: "middle"
        });
    } else {
        for (let i = 0; i < visibleRows.length; i++) {
            const row = visibleRows[i];
            const anchorY = baseRowY + i * SERVER_ROW_HEIGHT - serverScroll;
            if (anchorY + 10 < serverClip.y || anchorY - 10 > serverClip.y + serverClip.h) continue;
            const color = row.selected ? COLORS.green : row.featured ? COLORS.featured : COLORS.server;
            text(row.regionText, mainCenter - 135, anchorY, 13, color, { bold: true, align: "center", valign: "middle" });
            text(row.modeText, mainCenter + 10, anchorY, 13, color, { bold: true, align: "center", valign: "middle" });
            text(row.playersText, mainCenter + 145, anchorY, 13, color, { bold: true, align: "center", valign: "middle" });
        }
    }
    ctx.restore();

    fillRoundedRect(inputRect.x, inputRect.y, inputRect.w, inputRect.h, 5, COLORS.border);
    fillRoundedRect(inputRect.x + 2, inputRect.y + 2, inputRect.w - 4, inputRect.h - 4, 3, COLORS.white);

    const playState = serverState.startEnabled ? buttonState("play", hoverHit) : "normal";
    const playActual = drawButtonBase(playRect, playState, COLORS.play);
    const playX = playActual.x + playActual.w / 2;
    const playY = playActual.y + playActual.h / 2 - 1;
    if (playState !== "active") {
        text("Play", playX, playY + 2, 16, darkenColor(COLORS.play, 0.8), {
            bold: true,
            align: "center",
            valign: "middle"
        });
    }
    text("Play", playX, playY, 16, COLORS.white, {
        bold: true,
        align: "center",
        valign: "middle"
    });

    for (let i = 0; i < TABS.length; i++) {
        const tab = TABS[i];
        const rect = tabRects[i];
        const hovered = hoverHit && hoverHit.type === "tab" && hoverHit.tab.type === tab.type;
        const active = tab.type === changelogActive;
        if (active) fillRoundedRect(rect.x, rect.y, rect.w, rect.h, 5, COLORS.green);
        text(tab.label, rect.x + rect.w / 2, rect.y + rect.h / 2, 12, active ? COLORS.white : hovered ? COLORS.hoverText : COLORS.text, {
            bold: true,
            align: "center",
            valign: "middle"
        });
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(patchRect.x, patchRect.y, patchRect.w, patchRect.h);
    ctx.clip();
    for (const line of changelogLayout.lines) {
        const screenY = line.y - changelogScroll;
        if (line.kind === "divider") {
            if (screenY < patchRect.y - 2 || screenY > patchRect.y + patchRect.h + 2) continue;
        } else if (screenY + BODY_LINE_HEIGHT < patchRect.y || screenY > patchRect.y + patchRect.h) {
            continue;
        }
        drawChangelogLine(text, line, logX + 10, screenY, hoverHit, Math.max(0, logW - 20));
    }
    ctx.restore();

    if (hoverHit && hoverHit.type === "server") {
        const row = hoverHit.row;
        tooltip.row = row;
        tooltip.text = row.tooltip();
        tooltip.x = mainX + 6;
        tooltip.y = hoverHit.rowBottom + 10;
    } else {
        tooltip.row = null;
    }
    drawTooltip(text);

    if (!global.gameConnecting && global.renderMainMenuOptions) global.renderMainMenuOptions(ctx);

    const cssScale = scale * (canvas.clientWidth || window.innerWidth) / canvas.width;
    const inputStyleKey = [inputRect.x, inputRect.y, inputRect.w, inputRect.h, cssScale].join(":");
    if (inputStyleKey !== lastInputStyle) {
        lastInputStyle = inputStyleKey;
        input.style.left = inputRect.x * cssScale + "px";
        input.style.top = inputRect.y * cssScale + "px";
        input.style.width = inputRect.w * cssScale + "px";
        input.style.height = inputRect.h * cssScale + "px";
        input.style.fontSize = 16 * cssScale + "px";
        input.style.lineHeight = inputRect.h * cssScale + "px";
    }

    canvas.style.cursor = cursorForHit(hoverHit);
    canvas.title = titleForHit(hoverHit);
}

function loop() {
    if (!started) return;
    if (wrapper && wrapper.style.display === "none") {
        setTimeout(loop, 100);
        return;
    }
    try {
        render();
    } catch(error) {
        console.error(error);
    }
    requestAnimationFrame(loop);
}

function updatePointer(event) {
    const { scale } = createLayout();
    const point = getPointer(event);
    pointer.x = point.x / scale;
    pointer.y = point.y / scale;
    pointer.mx = point.x;
    pointer.my = point.y;
    pointer.inside = true;
    if (global.mouse) {
        global.mouse.x = point.x;
        global.mouse.y = point.y;
    }
    return point;
}

function onPointerMove(event) {
    const point = updatePointer(event);
    if (global.canvas && global.canvas.mouseMove) {
        global.canvas.mouseMove({ clientX: event.clientX, clientY: event.clientY });
    }
    if (drag) {
        const deltaY = point.y - drag.startY;
        if (Math.abs(deltaY) > 3) drag.moved = true;
        if (drag.moved) {
            if (drag.type === "server") serverScroll = Math.max(0, drag.startScroll - deltaY / drag.scale);
            if (drag.type === "changelog") changelogScroll = Math.max(0, drag.startScroll - deltaY / drag.scale);
        }
    }
}

function onPointerDown(event) {
    if (event.button !== 0) return;
    render();
    const point = updatePointer(event);
    const mpos = { x: point.x, y: point.y };
    if (global.optionsMenuContainsPoint && global.optionsMenuContainsPoint(mpos)) {
        optionsPointerDown = true;
        pressedKey = null;
        drag = null;
        if (global.canvas && global.canvas.mouseDown) {
            global.canvas.mouseDown({ clientX: event.clientX, clientY: event.clientY, button: event.button });
        }
        canvas.setPointerCapture?.(event.pointerId);
        return;
    }
    const hit = findHit(currentHits, pointer.x, pointer.y);
    if (hit && (hit.type === "server" || hit.type === "changelogLink")) {
        drag = {
            type: hit.type === "server" ? "server" : "changelog",
            startY: point.y,
            startScroll: hit.type === "server" ? serverScroll : changelogScroll,
            scale: createLayout().scale,
            moved: false
        };
    }
    pressedKey = hit ? hit.key : null;
    canvas.setPointerCapture?.(event.pointerId);
}

function onPointerUp(event) {
    const point = updatePointer(event);
    if (optionsPointerDown) {
        optionsPointerDown = false;
        if (global.canvas && global.canvas.mouseUp) {
            global.canvas.mouseUp({ clientX: event.clientX, clientY: event.clientY, button: event.button });
        }
        pressedKey = null;
        return;
    }
    if (global.clickables) global.clickables.clicked = false;
    if (drag) {
        const wasMoved = drag.moved;
        drag = null;
        if (wasMoved) {
            pressedKey = null;
            return;
        }
    }
    render();
    const hit = findHit(currentHits, pointer.x, pointer.y);
    if (hit && pressedKey === hit.key) {
        activateHit(hit);
    }
    pressedKey = null;
}

function onPointerLeave() {
    pointer.inside = false;
    pointer.x = -100000;
    pointer.y = -100000;
    pointer.mx = -100000;
    pointer.my = -100000;
    if (!drag && !optionsPointerDown) pressedKey = null;
    if (!optionsPointerDown && global.mouse) {
        global.mouse.x = -100000;
        global.mouse.y = -100000;
    }
}

function onWheelCapture(event) {
    if (!pointer.inside) return;
    const layout = createLayout();
    const { serverClip, patchRect } = layout;
    const mpos = { x: pointer.mx, y: pointer.my };
    if (global.optionsMenuContainsPoint && global.optionsMenuContainsPoint(mpos)) {
        event.preventDefault();
        return;
    }
    const inRect = (rect) => pointer.x >= rect.x && pointer.x <= rect.x + rect.w && pointer.y >= rect.y && pointer.y <= rect.y + rect.h;
    if (inRect(serverClip)) {
        event.preventDefault();
        serverScroll = Math.max(0, serverScroll + event.deltaY);
    } else if (inRect(patchRect)) {
        event.preventDefault();
        changelogScroll = Math.max(0, changelogScroll + event.deltaY);
    }
}

const mainMenu = {
    init() {
        if (started) return;
        started = true;
        canvas.addEventListener("pointermove", onPointerMove);
        canvas.addEventListener("pointerdown", onPointerDown);
        canvas.addEventListener("pointerup", onPointerUp);
        canvas.addEventListener("pointerleave", onPointerLeave);
        canvas.addEventListener("wheel", onWheelCapture, { passive: false });
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                charWidthCache.clear();
                changelogCache = {};
                lastInputStyle = "";
            });
        }
        mainMenu.resize();
        requestAnimationFrame(loop);
    },
    resize() {
        const scale = global.ratio || window.devicePixelRatio || 1;
        const width = Math.max(1, Math.round(global.screenWidth || window.innerWidth * scale));
        const height = Math.max(1, Math.round(global.screenHeight || window.innerHeight * scale));
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
            lastInputStyle = "";
        }
    },
    loadChangelog,
    setServerState
};

export { mainMenu };
