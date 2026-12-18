// Pure text helpers for the bot: durations, save code handling, pagination,
// error phrasing. No discord.js, no network, so node --test covers it.

// The green bar from the live arras embeds: hsla(84, 49.8%, 49.2%, 1).
const GREEN = 0x8ABC3F;
// Error embeds are red: hsla(0, 100%, 50%, 1).
const RED = 0xFF0000;

function fmtDuration(ms) {
    if (ms == null || ms < 0) {
        return "unknown";
    }
    const totalSeconds = ms / 1000;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = (totalSeconds % 60).toFixed(1);
    const parts = [];
    if (hours > 0) {
        parts.push(`${hours}h`);
    }
    if (minutes > 0 || hours > 0) {
        parts.push(`${minutes}m`);
    }
    parts.push(`${seconds}s`);
    return parts.join(" ");
}

const DURATION_UNITS = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };

// "1h" -> 3600000, the duration shape $restore-ban takes.
function parseDuration(raw) {
    const match = (raw || "").toLowerCase().match(/^(\d+)([smhdw])$/);
    return match ? Number(match[1]) * DURATION_UNITS[match[2]] : null;
}

// "21 September 2026 at 09:58", the $all oldest restart shape.
function formatRestartDate(ts) {
    const date = new Date(ts);
    const day = new Intl.DateTimeFormat("en-GB", { day: "numeric" }).format(date);
    const month = new Intl.DateTimeFormat("en-GB", { month: "long" }).format(date);
    const year = new Intl.DateTimeFormat("en-GB", { year: "numeric" }).format(date);
    const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
    return `${day} ${month} ${year} at ${time}`;
}

// Strip backticks and one surrounding paren pair, the way $restore and
// $reinstate inputs arrive. Returns the inner code or null when empty.
function normalizeCode(raw) {
    if (typeof raw !== "string") {
        return null;
    }
    let text = raw.trim();
    if (text.startsWith("`") && text.endsWith("`")) {
        text = text.slice(1, -1).trim();
    }
    if (text.startsWith("(") && text.endsWith(")") && text.length >= 2) {
        text = text.slice(1, -1).trim();
    }
    return text || null;
}

// Shape check only; control looks up the last field.
function validCode(inner) {
    if (typeof inner !== "string" || inner.length > 1024) {
        return false;
    }
    const segments = inner.split(":");
    if (segments.length < 7 || !segments[segments.length - 1]) {
        return false;
    }
    return segments.every((seg) => !/[()\r\n]/.test(seg));
}

// 1-based pages for display, clamped so buttons can never fall off.
function paginate(rows, page, perPage) {
    const pageCount = Math.max(1, Math.ceil(rows.length / perPage));
    const current = Math.min(Math.max(1, page || 1), pageCount);
    return {
        rows: rows.slice((current - 1) * perPage, current * perPage),
        page: current,
        pageCount
    };
}

// Split long line lists into description-sized chunks (4096 max, stay low).
function chunkLines(lines, maxChars = 3500) {
    const chunks = [];
    let current = [];
    let length = 0;
    for (const line of lines) {
        if (length + line.length + 1 > maxChars && current.length > 0) {
            chunks.push(current);
            current = [];
            length = 0;
        }
        current.push(line);
        length += line.length + 1;
    }
    if (current.length > 0) {
        chunks.push(current);
    }
    return chunks.length > 0 ? chunks : [[]];
}

// Every error is two lines: a ### header, then for command "name".
function errorText(reason, command) {
    return `### ${reason}\nfor command "${command}"`;
}

// Control error enum to arras phrasing. Command is the terminal word so the
// footer names what the user actually ran (reset, claim, % and the like).
function controlErrorToReason(error, detail) {
    switch (error) {
        case "forbidden":
            return "Permission denied";
        case "not_owner":
            return "You are not the owner of this code";
        case "not_used":
            return "Code is not used";
        case "restore_banned":
            return "This user is restore banned";
        case "rate_limited":
            return "Rate limited, slow down";
        case "no_last_result":
            return "No saved result yet";
        case "too_many_targets":
            return detail || "Too many targets, narrow it down";
        case "bad_args":
            return detail || "Invalid command format";
        case "node_unreachable":
            return "Server is offline";
        case "unsupported":
            return "Unsupported command";
        case "expired":
            return "Expired code";
        case "unknown":
            return "Unknown save code";
        case "used":
            return "This code has already been used";
        case "not_found":
            return "Player not found";
        case "bad_query":
        case "empty_query":
        case "unterminated_quote":
        case "bad_scope":
        case "after_terminal":
        case "unknown_token":
        case "unknown_key":
        case "ambiguous_key":
        case "bad_filter":
        case "unknown_terminal":
        case "unknown_action":
            return "Invalid command format";
        default:
            return detail || "Command failed";
    }
}

// Roll up ping rows into the $all shape. seenIds is the bot's memory of
// every node id ever reported, so servers that dropped out still list as
// offline instead of vanishing silently.
function buildAllRollup(rows, seenIds, now) {
    const live = new Set(rows.map((row) => row.nodeId));
    const known = new Set([...seenIds, ...live]);
    const players = rows.reduce((sum, row) => sum + (row.players || 0), 0);
    const online = rows.filter((row) => row.status !== "stale").length;
    const offline = [...known].filter((id) => !live.has(id) || rows.some((row) => row.nodeId === id && row.status === "stale"));
    let oldest = null;
    for (const row of rows) {
        if (row.uptimeMs != null && (!oldest || row.uptimeMs > oldest.uptimeMs)) {
            oldest = row;
        }
    }
    return {
        total: known.size,
        players,
        online,
        offline: offline.sort(),
        oldestMs: oldest ? oldest.uptimeMs : null,
        oldestStartedAt: oldest && oldest.startedAt ? oldest.startedAt : null,
        at: now
    };
}

function allRollupText(rollup) {
    const lines = [];
    lines.push(`${rollup.total} server${rollup.total === 1 ? "" : "s"}`);
    lines.push("Total Player Count");
    lines.push(`${rollup.players}`);
    lines.push("Server Status");
    lines.push(`${rollup.online}/${rollup.total} online`);
    if (rollup.offline.length > 0) {
        lines.push("Offline Servers");
        lines.push(rollup.offline.join(", "));
    }
    if (rollup.oldestMs != null) {
        lines.push("Oldest Server Uptime");
        lines.push(fmtDuration(rollup.oldestMs));
    }
    if (rollup.oldestStartedAt != null) {
        lines.push("Oldest Server Last Restart");
        lines.push(formatRestartDate(rollup.oldestStartedAt));
    }
    return lines.join("\n");
}

// $all uptimes count days: 1d 1h 2m 5.0s. Below a day it reads like the
// short form.
function fmtDurationDays(ms) {
    if (ms == null || ms < 0) {
        return "unknown";
    }
    const days = Math.floor(ms / 86_400_000);
    if (days === 0) {
        return fmtDuration(ms);
    }
    const rest = fmtDuration(ms - days * 86_400_000);
    return `${days}d ${rest}`;
}

// Discord timestamp for the oldest restart line: <t:1790082118>.
function discordTimestamp(ts) {
    return `<t:${Math.floor(ts / 1000)}>`;
}

// Right align a mode id in a 20 wide field, tabs counting 4. Verified
// against every line of the live $p output, including modes that carry
// their own trailing space ("m2 ", "f ").
function padMode(mode) {
    mode = (mode || "").toString();
    const fill = 20 - mode.length;
    if (fill <= 0) {
        return mode;
    }
    const tabs = Math.floor(fill / 4);
    return "\t".repeat(tabs) + " ".repeat(fill - tabs * 4) + mode;
}

// Link text pads short ids to 4 chars: `#wa `, `#eux`.
function serverLink(nodeId, base) {
    const label = (`#${nodeId}`).padEnd(4, " ");
    return `[${`\`${label}\``}](${base}/#${nodeId})`;
}

function pingLine(row, base) {
    const mode = ((row.gameMode || []).join(",") || "unknown").toLowerCase();
    const players = (row.players || 0) + ((row.players || 0) === 1 ? " player" : " players");
    return `Server ${serverLink(row.nodeId, base)} - mode \`${padMode(mode)}\` - ${players} - ${fmtDuration(row.uptimeMs)}`;
}

function offlineLine(nodeId, base) {
    // Arras distinguishes timeouts from 502/521 by probing each server.
    // Control only knows live vs gone, so every dropped server reads timed
    // out, the most common shape in the sample.
    return `Server ${serverLink(nodeId, base)} - Connection timed out`;
}

function playerLine(row) {
    const name = row.name || "";
    const tank = row.tank || "-";
    return `\`#${row.playerId}\`  - ${name}  - Level ${row.level || 0} ${tank}, ${row.score || 0} points`;
}
function parseRestoreTarget(tokens) {
    for (let i = tokens.length - 1; i >= 0; i--) {
        const mention = tokens[i].match(/^<@!?(\d+)>$/);
        if (mention) {
            return { id: mention[1], index: i };
        }
        if (/^\d{15,25}$/.test(tokens[i])) {
            return { id: tokens[i], index: i };
        }
    }
    return { id: null, index: -1 };
}

export default {
    GREEN,
    RED,
    fmtDuration,
    fmtDurationDays,
    parseDuration,
    discordTimestamp,
    padMode,
    serverLink,
    pingLine,
    offlineLine,
    playerLine,
    formatRestartDate,
    normalizeCode,
    validCode,
    paginate,
    chunkLines,
    errorText,
    controlErrorToReason,
    buildAllRollup,
    allRollupText,
    parseRestoreTarget
};
