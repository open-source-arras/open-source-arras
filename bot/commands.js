// Command dispatch. Thin Discord adapter over control: live queries and
// admin actions go through the hub (which enforces perms), arras-specific
// presentation (embeds, rollups, pagination, save codes) lives here.
import { parseQuery, lex } from "../server/control/pipeline/parser.js";
import embeds, { errorEmbed, helpEmbed, modesEmbed, base, loginEmbed } from "./embeds.js";
import { controlErrorToReason, fmtDuration, normalizeCode, validCode, paginate, parseRestoreTarget, parseDuration, buildAllRollup, fmtDurationDays, discordTimestamp, pingLine, offlineLine, playerLine, chunkLines } from "./text.js";

const KNOWN = ["help", "modes", "uptime", "servers", "s", "ping", "p", "all", "a",
    "players", "l", "verbose", "v", "view", "claim", "discard", "saves", "%",
    "login", "restore", "reinstate", "reset", "kill", "kick", "ban", "unban", "restart", "broadcast",
    "restore-ban"];
const PLAYER_ACTIONS = ["reset", "kill", "kick", "ban"];
const ACTION_VERBS = {
    reset: "Reset score on player",
    kill: "Killed player",
    kick: "Kicked player",
    ban: "Banned player"
};

function single(embed) {
    return { embeds: [embed], pager: null };
}

function unreachable(requestedBy, command) {
    return single(errorEmbed(requestedBy, "Control unreachable", command));
}

// The word for the for command "x" footer: the terminal the user ran.
function commandName(tokens) {
    for (let i = tokens.length - 1; i >= 0; i--) {
        const lower = tokens[i].toLowerCase();
        if (KNOWN.includes(lower)) {
            return lower;
        }
    }
    return (tokens[0] || "command").toLowerCase();
}

async function controlQuery(control, body, authorId) {
    try {
        return { ok: true, data: await control.query(body, authorId) };
    } catch (err) {
        return { ok: false, error: err.message, detail: err.data && err.data.detail };
    }
}

function queryFailed(requestedBy, command, result) {
    if (result.error === "control unreachable" || result.error === "control timeout") {
        return unreachable(requestedBy, command);
    }
    return single(errorEmbed(requestedBy, controlErrorToReason(result.error, result.detail), command));
}

async function saveOp(control, op, data) {
    try {
        return await control.saveOp(op, data);
    } catch (err) {
        return { ok: false, error: err.message, detail: err.data && err.data.detail };
    }
}

function saveFailed(requestedBy, command, result) {
    if (result.error === "taken") {
        return single(embeds.errorEmbed(requestedBy, `This code has already been claimed by <@${result.discordId}>`, command));
    }
    return queryFailed(requestedBy, command, result);
}

// Resolve the player rows a pipeline points at, so actions can name ids.
// Appends a player terminal when the text does not end in one already.
async function resolvePlayers(control, leftText, authorId) {
    let probe = leftText;
    if (!/\b(players|l|verbose|v)\s*$/i.test(probe)) {
        probe = `${probe} l`;
    }
    const result = await controlQuery(control, probe, authorId);
    if (!result.ok || (result.data.kind !== "players" && result.data.kind !== "verbose")) {
        return result;
    }
    return { ok: true, rows: result.data.rows || [] };
}

function actionSuccessLine(action, row) {
    if (action === "restart") {
        return `Restarted server #${row.nodeId} successfully!`;
    }
    const verb = ACTION_VERBS[action] || action;
    return `${verb} \`#${row.playerId}\` named \`${row.name}\` successfully!`;
}

function serverLineRows(rows) {
    return rows.map((row) => {
        const players = (row.players || 0) + ((row.players || 0) === 1 ? " player" : " players");
        const mode = ((row.gameMode || []).join(",") || "unknown").toLowerCase();
        return `Server #${row.nodeId} - mode ${mode} - ${players} - ${fmtDuration(row.uptimeMs)}`;
    });
}

async function handleCommand(input) {
    const { raw, authorId, authorName, isDM, control, seen, config, bootTime } = input;
    const lexed = lex(raw);
    if (!lexed.ok) {
        return single(errorEmbed(authorName, "Invalid command format", "command"));
    }
    const tokens = lexed.tokens;
    if (tokens.length === 0) {
        return null;
    }
    const first = tokens[0].toLowerCase();
    const now = Date.now;

    if (first === "help") {
        return single(helpEmbed(authorName, config.inviteUrl, config.guildUrl));
    }
    if (first === "modes") {
        return single(modesEmbed(authorName));
    }
    if (first === "uptime") {
        const embed = base(authorName)
            .setDescription(`The Discord bot has been up for ${fmtDuration(now() - bootTime)}.`);
        return single(embed);
    }
    if (first === "login") {
        if (!isDM) {
            return single(errorEmbed(authorName, "For security reasons, the login code can only be received in a direct message channel", "login"));
        }
        let minted;
        try {
            minted = await control.mintCode(authorId, authorName);
        } catch (err) {
            if (err.message === "control unreachable" || err.message === "control timeout") {
                return unreachable(authorName, "login");
            }
            if (err.message === "too_many_codes") {
                return single(errorEmbed(authorName, "Too many active codes, redeem one first", "login"));
            }
            return single(errorEmbed(authorName, controlErrorToReason(err.message, err.data && err.data.detail), "login"));
        }
        return single(loginEmbed(authorName, minted.code, config.serverBase));
    }
    if (first === "claim") {
        const inner = normalizeCode(tokens.slice(1).join(" "));
        if (!inner || !validCode(inner)) {
            return single(errorEmbed(authorName, "Invalid code format", "claim"));
        }
        const result = await saveOp(control, "claim", { code: inner, discordId: authorId });
        if (!result.ok) {
            return saveFailed(authorName, "claim", result);
        }
        const embed = embeds.base(authorName).setDescription("Code claimed successfully!");
        return single(embed);
    }
    if (first === "saves") {
        const list = await saveOp(control, "list", { discordId: authorId });
        if (!list.ok) {
            return saveFailed(authorName, "saves", list);
        }
        const rows = list.saves || [];
        const n = rows.length;
        const header = n === 1 ? "You have 1 claimed code:" : `You have ${n} claimed codes:`;
        if (n === 0) {
            return single(embeds.base(authorName).setDescription("You have 0 claimed codes."));
        }
        const wanted = tokens[1] ? Number(tokens[1]) : 1;
        const page = paginate(rows, Number.isInteger(wanted) ? wanted : 1, config.savesPerPage);
        const lines = [header];
        for (const row of page.rows) {
            lines.push(`- ${isDM ? `\`${row.code}\`` : row.publicCode}`);
        }
        if (!isDM) {
            lines.push("(run the command in a direct message channel to view the full code)");
        }
        if (page.pageCount > 1) {
            lines.push(`(page ${page.page} of ${page.pageCount})`);
        }
        const pages = [];
        if (page.pageCount > 1) {
            for (let p = 1; p <= page.pageCount; p++) {
                const slice = paginate(rows, p, config.savesPerPage);
                const desc = [header];
                for (const row of slice.rows) {
                    desc.push(`- ${isDM ? `\`${row.code}\`` : row.publicCode}`);
                }
                if (!isDM) {
                    desc.push("(run the command in a direct message channel to view the full code)");
                }
                desc.push(`(page ${p} of ${page.pageCount})`);
                pages.push([base(authorName).setDescription(desc.join("\n"))]);
            }
            return { embeds: pages[page.page - 1], pager: { pages } };
        }
        return single(base(authorName).setDescription(lines.join("\n")));
    }
    if (first === "view") {
        const inner = normalizeCode(tokens.slice(1).join(" "));
        if (!inner || !validCode(inner)) {
            return single(errorEmbed(authorName, "Invalid code format", "view"));
        }
        const found = await saveOp(control, "get", { code: inner });
        if (!found.ok) {
            return saveFailed(authorName, "view", found);
        }
        const row = found.save;
        const registered = `<t:${Math.floor(row.created_at / 1000)}>`;
        let detail;
        if (row.used_at) {
            detail = row.discord_id
                ? `It cannot be used because it was used by <@${row.discord_id}>.`
                : "It cannot be used because it was used.";
        } else {
            detail = row.discord_id
                ? `It has not been used and is claimed by <@${row.discord_id}>.`
                : "It has not been used and is not claimed.";
        }
        const embed = embeds.base(authorName).setDescription(`This code was registered at ${registered}.\n${detail}`);
        return single(embed);
    }
    if (first === "discard") {
        const inner = normalizeCode(tokens.slice(1).join(" "));
        if (!inner || !validCode(inner)) {
            return single(embeds.errorEmbed(authorName, "Invalid code format", "discard"));
        }
        const result = await saveOp(control, "discard", { code: inner, discordId: authorId });
        if (!result.ok) {
            return saveFailed(authorName, "discard", result);
        }
        return single(embeds.base(authorName).setDescription("Code discarded successfully!"));
    }
    if (first === "reinstate") {
        const inner = normalizeCode(tokens.slice(1).join(" "));
        if (!inner || !validCode(inner)) {
            return single(embeds.errorEmbed(authorName, "Invalid code format", "reinstate"));
        }
        const result = await saveOp(control, "reinstate", { code: inner, discordId: authorId });
        if (!result.ok) {
            return saveFailed(authorName, "reinstate", result);
        }
        return single(embeds.base(authorName).setDescription("Code reinstated successfully!"));
    }
    if (first === "restore-ban") {
        if (tokens.length < 2) {
            return single(embeds.errorEmbed(authorName, "At least 1 argument required", "restore-ban"));
        }
        const targetId = parseRestoreTarget([tokens[1]]).id;
        if (!targetId) {
            return single(embeds.errorEmbed(authorName, "Invalid command format", "restore-ban"));
        }
        const durationMs = parseDuration(tokens[2]);
        const reason = tokens.slice(3).join(" ");
        const result = await saveOp(control, "restoreBan", {
            discordId: authorId,
            targetDiscordId: targetId,
            durationMs,
            reason
        });
        if (!result.ok) {
            return saveFailed(authorName, "restore-ban", result);
        }
        if (result.pardoned) {
            return single(embeds.base(authorName).setDescription(`Pardoned the restore ban for <@${targetId}>.`));
        }
        return single(embeds.base(authorName)
            .setDescription(`<@${targetId}> is restore-banned by <@${authorId}> for ${fmtDuration(durationMs)} with the following reason: ${reason}`));
    }
    const restoreIndex = tokens.findIndex((token) => token.toLowerCase() === "restore");
    if (restoreIndex !== -1) {
        const left = tokens.slice(0, restoreIndex);
        const right = tokens.slice(restoreIndex + 1);
        if (left.length === 0) {
            return single(errorEmbed(authorName, "Invalid command format", "restore"));
        }
        // Same gate as ban/reset: you list with l, then pick one.
        if (!/\b(players|l)\b/i.test(left.join(" "))) {
            return single(errorEmbed(authorName, "List players first with l", "restore"));
        }
        const target = parseRestoreTarget(right);
        const targetId = target.id || authorId;
        const codeTokens = target.index === -1 ? right : right.filter((_, i) => i !== target.index);
        const inner = normalizeCode(codeTokens.join(" "));
        if (!inner || !validCode(inner)) {
            return single(errorEmbed(authorName, "Invalid code format", "restore"));
        }
        const resolved = await resolvePlayers(control, left.join(" "), authorId);
        if (!resolved.ok) {
            return queryFailed(authorName, "restore", resolved);
        }
        if (resolved.rows.length === 0) {
            return single(errorEmbed(authorName, "No players in scope", "restore"));
        }
        if (resolved.rows.length > 1) {
            return single(embeds.errorEmbed(authorName, "Input element must be a single player", "restore"));
        }
        const player = resolved.rows[0];
        if ((player.score || 0) >= 750000) {
            return single(embeds.errorEmbed(authorName, "The player's current score is too high", "restore"));
        }
        const result = await saveOp(control, "restore", {
            code: inner,
            discordId: authorId,
            targetDiscordId: targetId,
            nodeId: player.nodeId,
            playerId: player.playerId
        });
        if (!result.ok) {
            if (result.error === "forbidden") {
                return single(embeds.errorEmbed(authorName, `Code is not claimed by <@${targetId}>`, "restore"));
            }
            if (result.error === "restore_banned") {
                return single(embeds.errorEmbed(authorName, `<@${targetId}> is restore-banned for ${text.fmtDurationDays(result.remainingMs)} with the following reason: ${result.reason}`, "restore"));
            }
            return saveFailed(authorName, "restore", result);
        }
        const embed = embeds.base(authorName)
            .setDescription(`Restored score to ${result.score} on player \`#${player.playerId}\` named \`${player.name}\` successfully!`);
        return single(embed);
    }

    // Everything else runs through control: views, pipelines, actions, %.
    const parsed = parseQuery(raw);
    if (!parsed.ok) {
        return single(errorEmbed(authorName, "Invalid command format", commandName(tokens)));
    }
    const terminal = parsed.ast.terminal;
    const name = commandName(tokens);

    if (terminal.kind === "action") {
        return handleAction(input, tokens, terminal, name);
    }
    if (terminal.kind === "help") {
        return single(helpEmbed(authorName, config.inviteUrl, config.guildUrl));
    }
    if (terminal.kind === "modes") {
        return single(modesEmbed(authorName));
    }
    if (terminal.kind === "uptime") {
        const embed = base(authorName)
            .setDescription(`The Discord bot has been up for ${fmtDuration(now() - bootTime)}.`);
        return single(embed);
    }
    if (terminal.kind === "all" || terminal.kind === "a") {
        const count = await controlQuery(control, raw, authorId);
        if (!count.ok) {
            return queryFailed(authorName, name, count);
        }
        let pingText = /\b(all|a)\s*$/i.test(raw) ? raw.replace(/\b(all|a)\s*$/i, "ping") : `${raw} ping`;
        if (!/\bping\b/i.test(pingText)) {
            pingText = "servers ping";
        }
        const pinged = await controlQuery(control, pingText, authorId);
        const rows = pinged.ok ? (pinged.data.rows || []) : [];
        touchSeen(seen, rows);
        const rollup = buildAllRollup(rows, seen.ids(), now());
        // Prefer live counts from the count terminal when it answered.
        if (count.data.kind === "count") {
            rollup.players = count.data.players;
            rollup.total = Math.max(rollup.total, count.data.servers + rollup.offline.length);
        }
        const embed = base(authorName).setTitle(`${rollup.total} servers`);
        embed.addFields(
            { name: "Total Player Count", value: `${rollup.players}`, inline: true },
            { name: "Server Status", value: `${rollup.online}/${rollup.total} online`, inline: true }
        );
        if (rollup.offline.length > 0) {
            embed.addFields({
                name: "Offline Servers",
                value: rollup.offline.map((id) => `\`${id}\``).join(", "),
                inline: true
            });
        }
        if (rollup.oldestMs != null) {
            embed.addFields({
                name: "Oldest Server Uptime",
                value: fmtDurationDays(rollup.oldestMs),
                inline: true
            });
        }
        if (rollup.oldestStartedAt != null) {
            embed.addFields({
                name: "Oldest Server Last Restart",
                value: discordTimestamp(rollup.oldestStartedAt),
                inline: true
            });
        }
        return single(embed);
    }
    const result = await controlQuery(control, raw, authorId);
    if (!result.ok) {
        return queryFailed(authorName, name, result);
    }
    return renderView(input, result.data, parsed.ast.scope || null);
}

function touchSeen(seen, rows) {
    try {
        seen.touch(rows.map((row) => row.nodeId), Date.now());
    } catch {
        // Seen memory is best effort, never fail a command for it.
    }
}

function renderView(input, data, scope) {
    const { authorName, seen, config } = input;
    if (data.kind === "servers") {
        touchSeen(seen, data.rows || []);
        const rows = data.rows || [];
        const total = data.total == null ? rows.length : data.total;
        const lines = rows.map((row) => `Server #${row.nodeId}`);
        const header = `${total} server${total === 1 ? "" : "s"}`;
        return pagedList(authorName, header, "Page", lines, config.serversPerPage);
    }
    if (data.kind === "ping") {
        touchSeen(seen, data.rows || []);
        const rows = data.rows || [];
        const live = new Set(rows.map((row) => row.nodeId));
        const lines = rows.map((row) => pingLine(row, config.serverBase));
        // Bare ping lists every known server, dropped ones read timed out.
        // Filtered or scoped pings only show what matched.
        const bare = scope == null && /^\s*(servers|s|ping|p)?\s*$/i.test(barePingText(input.raw));
        if (bare) {
            for (const id of [...seen.ids()].sort()) {
                if (!live.has(id)) {
                    lines.push(offlineLine(id, config.serverBase));
                }
            }
        }
        if (lines.length === 0) {
            return single(base(authorName).setTitle("0 servers"));
        }
        const total = bare ? lines.length : rows.length;
        return pagedPing(authorName, `${total} servers`, lines);
    }
    if (data.kind === "players") {
        const rows = data.rows || [];
        const total = data.total == null ? rows.length : data.total;
        if (rows.length === 0) {
            const empty = base(authorName);
            empty.setTitle(scope ? `0 players on \`#${scope}\`` : "0 players");
            return single(empty);
        }
        const lines = rows.map((row) => playerLine(row));
        const title = scope ? `${total} players on \`#${scope}\`` : `${total} players`;
        return pagedPing(authorName, title, lines, scope ? `${config.serverBase}/#${scope}` : null);
    }
    if (data.kind === "verbose") {
        if (data.of === "players") {
            return single(base(authorName).setDescription(`\`\`\`${data.text || ""}\`\`\``));
        }
        touchSeen(seen, data.rows || []);
        const lines = (data.rows || []).map((row) => {
            return `${serverLineRows([row])[0]} [${row.status}, cap ${row.maxPlayers}]`;
        });
        if (lines.length === 0) {
            return single(base(authorName).setDescription("No servers."));
        }
        return pagedChunks(authorName, lines);
    }
    if (data.kind === "count") {
        return single(base(authorName).setDescription(data.text || ""));
    }
    if (data.kind === "message") {
        return single(base(authorName).setDescription(data.text || "Nothing to show."));
    }
    if (data.kind === "action") {
        return single(base(authorName).setDescription((data.lines || []).join("\n") || "Done."));
    }
    return single(base(authorName).setDescription("Nothing to show."));
}

function pagedList(authorName, header, pageWord, lines, perPage) {
    const page = paginate(lines, 1, perPage);
    if (page.pageCount === 1) {
        const desc = [header];
        if (lines.length > 1 || pageWord !== "Page") {
            desc.push(`${pageWord} 1`);
        }
        return single(base(authorName).setDescription(desc.concat(lines).join("\n") || header));
    }
    const pages = [];
    for (let p = 1; p <= page.pageCount; p++) {
        const slice = paginate(lines, p, perPage);
        pages.push([base(authorName).setDescription([header, `${pageWord} ${p}`].concat(slice.rows).join("\n"))]);
    }
    return { embeds: pages[0], pager: { pages } };
}

function barePingText(raw) {
    return (raw || "").replace(/^#\S+\s*/, "");
}

// Title plus Page fields, chunked to the 1024 char field cap. Buttons flip
// pages when there is more than one.
function pagedPing(authorName, title, lines, url = null) {
    const chunks = chunkLines(lines, 1000);
    const pages = chunks.map((chunk, i) => {
        const embed = base(authorName).setTitle(title);
        if (url) {
            embed.setURL(url);
        }
        embed.addFields({ name: `Page ${i + 1}`, value: chunk.join("\n"), inline: false });
        return [embed];
    });
    if (pages.length === 1) {
        return { embeds: pages[0], pager: null };
    }
    return { embeds: pages[0], pager: { pages } };
}

function pagedChunks(authorName, lines) {
    const chunks = chunkLines(lines);
    if (chunks.length === 1) {
        return single(base(authorName).setDescription(chunks[0].join("\n")));
    }
    const pages = chunks.map((chunk) => [base(authorName).setDescription(chunk.join("\n"))]);
    return { embeds: pages[0], pager: { pages } };
}

async function handleAction(input, tokens, terminal, name) {
    const { authorId, authorName, control } = input;
    const action = terminal.action;
    if (action === "ban") {
        // Bans always select a player first, raw ips are not accepted here.
        // (Direct ip bans still exist on the control bus for the panel.)
        const actionAt = tokens.findIndex((token) => token.toLowerCase() === action);
        if (actionAt <= 0) {
            return single(errorEmbed(authorName, "No players in scope", name));
        }
    }
    if (action === "restart" || action === "broadcast") {
        const result = await controlQuery(control, tokens.join(" "), authorId);
        if (!result.ok) {
            return queryFailed(authorName, name, result);
        }
        const verb = action === "restart" ? "Restarted server" : "Broadcast to server";
        const summaries = result.data.results || [];
        const lines = summaries.map((summary) => {
            if (summary.ok) {
                return `${verb} #${summary.nodeId} successfully!`;
            }
            return `${action} failed: ${summary.nodeId} (${summary.error || "failed"})`;
        });
        return single(base(authorName).setDescription(lines.join("\n") || "Done."));
    }
    if (!PLAYER_ACTIONS.includes(action)) {
        const result = await controlQuery(control, tokens.join(" "), authorId);
        if (!result.ok) {
            return queryFailed(authorName, name, result);
        }
        if (action === "unban") {
            if (result.data.ok) {
                return single(embeds.base(authorName).setDescription("Unbanned the player from the server."));
            }
            const missing = (result.data.results || []).some((summary) => summary.error === "unknown_ban");
            if (missing) {
                return single(embeds.errorEmbed(authorName, "Ban ID not found", name));
            }
        }
        return single(embeds.base(authorName).setDescription((result.data.lines || []).join("\n") || "Done."));
    }
    // Player action: resolve rows first so results can name ids arras-style.
    const actionAt = tokens.findIndex((token) => token.toLowerCase() === action);
    const leftText = tokens.slice(0, actionAt).join(" ");
    let targets = [];
    if (leftText.trim()) {
        const resolved = await resolvePlayers(control, leftText, authorId);
        if (!resolved.ok) {
            return queryFailed(authorName, name, resolved);
        }
        targets = resolved.rows;
    }
    const result = await controlQuery(control, tokens.join(" "), authorId);
    if (!result.ok) {
        return queryFailed(authorName, name, result);
    }
    if (action === "ban" && result.data.banId && result.data.ok) {
        return single(embeds.base(authorName).setDescription(
            `Temporarily banned the player from the server with ban ID \`${result.data.banId}\`.`
        ));
    }
    const summaries = result.data.results || [];
    const byNode = new Map(summaries.map((summary) => [summary.nodeId, summary]));
    const lines = [];
    // Direct ip bans keep control's own line, there is no player to name.
    for (const line of result.data.lines || []) {
        if (/^ban ok: /.test(line)) {
            lines.push(line);
        }
    }
    if (targets.length > 0) {
        for (const target of targets) {
            const summary = byNode.get(target.nodeId);
            if (summary && summary.ok) {
                lines.push(actionSuccessLine(action, { playerId: target.playerId, name: target.name }));
            } else {
                lines.push(`${action} failed: ${target.name} (${target.nodeId}, ${(summary && summary.error) || "failed"})`);
            }
        }
    } else {
        for (const line of result.data.lines || []) {
            if (!/^ban ok: /.test(line)) {
                lines.push(line);
            }
        }
    }
    return single(base(authorName).setDescription(lines.join("\n") || "Done."));
}

export default { handleCommand, commandName };
