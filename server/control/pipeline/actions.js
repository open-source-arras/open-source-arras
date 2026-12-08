// Validates action terminal args into command params. Pure, no I/O.
// Duration tokens look like 30s, 10m, 2h, 7d, or perm for permanent.
function parseDuration(token) {
    if (token === null || token === undefined) {
        return { ok: true, ms: null };
    }
    const lower = token.toString().toLowerCase();
    if (lower === "perm" || lower === "permanent" || lower === "forever" || lower === "0") {
        return { ok: true, ms: null };
    }
    const match = lower.match(/^(\d+)(s|m|h|d)$/);
    if (!match) {
        return { ok: false };
    }
    const multipliers = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
    return { ok: true, ms: Number(match[1]) * multipliers[match[2]] };
}

function splitReasonDuration(args) {
    const rest = [...args];
    let durationMs = null;
    if (rest.length > 0) {
        const parsed = parseDuration(rest[rest.length - 1]);
        if (parsed.ok) {
            durationMs = parsed.ms;
            rest.pop();
        }
    }
    return { reason: rest.join(" ").slice(0, 200), durationMs };
}

export function parseActionArgs(action, args, context = {}) {
    args = args || [];
    switch (action) {
        case "reset":
        case "kill":
        case "restart": {
            if (args.length > 0) {
                return { ok: false, error: "bad_args", detail: `${action} takes no arguments` };
            }
            return { ok: true, params: {} };
        }
        case "unban": {
            if (args.length !== 1) {
                return { ok: false, error: "bad_args", detail: "unban needs one ban id" };
            }
            return { ok: true, params: { banId: args[0] } };
        }
        case "kick": {
            return { ok: true, params: { reason: args.join(" ").slice(0, 200) } };
        }
        case "broadcast": {
            const message = args.join(" ").slice(0, 200);
            if (!message) {
                return { ok: false, error: "bad_args", detail: "broadcast needs a message" };
            }
            return { ok: true, params: { message } };
        }
        case "ban": {
            if (context.hasTargets) {
                const { reason, durationMs } = splitReasonDuration(args);
                return { ok: true, params: { reason, durationMs } };
            }
            if (args.length === 0) {
                return { ok: false, error: "bad_args", detail: "ban needs an ip or a player list" };
            }
            if (!context.validIp || !context.validIp(args[0])) {
                return { ok: false, error: "bad_args", detail: `not an ip: ${args[0]}` };
            }
            const { reason, durationMs } = splitReasonDuration(args.slice(1));
            return { ok: true, params: { ip: args[0], reason, durationMs } };
        }
        default: return { ok: false, error: "unknown_action", detail: action };
    }
}
