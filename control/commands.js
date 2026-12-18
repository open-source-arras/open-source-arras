// Route action frames to nodes, collect acks, retry once. Record-first
// dedupe lives on the node; timers here are tracked for clean shutdown.
import { wrap, newId } from "./protocol.js";

export function createCommandBus(options) {
    if (!options || typeof options.send !== "function") {
        throw new Error("command bus needs a send function");
    }
    const send = options.send;
    const now = options.now || (() => Date.now());
    const timeoutMs = options.commandTimeoutMs || 5000;
    const retries = options.commandRetries ?? 1;
    const dedupeMs = options.dedupeMs || 10 * 60_000;

    const pending = new Map();
    const results = new Map();
    const timers = new Set();

    function later(ms, fn) {
        const timer = setTimeout(() => {
            timers.delete(timer);
            fn();
        }, ms);
        timers.add(timer);
        return timer;
    }

    function pruneResults() {
        for (const [id, entry] of results) {
            if (now() - entry.ts > dedupeMs) {
                results.delete(id);
            }
        }
        if (results.size > 1000) {
            const oldest = [...results.keys()].slice(0, results.size - 1000);
            for (const id of oldest) {
                results.delete(id);
            }
        }
    }

    // targets: { nodeId: [playerIds] }. Nodes with no live socket fail fast.
    function dispatch({ id = null, type, targets = {}, args = {}, actor = {} }) {
        pruneResults();
        id = id || newId();
        if (results.has(id)) {
            return Promise.resolve(results.get(id).summary);
        }
        const nodeIds = Object.keys(targets);
        if (nodeIds.length === 0) {
            const summary = { id, ok: true, results: [] };
            results.set(id, { ts: now(), summary });
            return Promise.resolve(summary);
        }
        return new Promise((resolve) => {
            const entry = { id, type, targets, args, actor, resolve, collected: [], tries: 0, timer: null };
            pending.set(id, entry);
            entry.collected = nodeIds.map(() => null);
            nodeIds.forEach((nodeId, index) => sendOne(entry, index, nodeId));
            armTimer(entry);
        });
    }

    function frameFor(entry, nodeId) {
        return {
            type: entry.type,
            target: { playerIds: entry.targets[nodeId] || [] },
            args: entry.args,
            actor: entry.actor,
            issuedAt: now(),
            expiresAt: now() + timeoutMs * (retries + 1) + 1000
        };
    }

    function sendOne(entry, index, nodeId) {
        let sent;
        try {
            sent = send(nodeId, wrap("command", frameFor(entry, nodeId), entry.id)) !== false;
        } catch {
            sent = false;
        }
        if (!sent) {
            entry.collected[index] = { nodeId, ok: false, error: "node_unreachable" };
            checkDone(entry);
        }
    }

    function armTimer(entry) {
        entry.timer = later(timeoutMs, () => onTimeout(entry));
    }

    function onTimeout(entry) {
        if (!pending.has(entry.id)) {
            return;
        }
        entry.tries++;
        const waiting = entry.collected.some((result) => result === null);
        if (entry.tries <= retries && waiting) {
            Object.keys(entry.targets).forEach((nodeId, index) => {
                if (entry.collected[index] === null) {
                    sendOne(entry, index, nodeId);
                }
            });
            if (entry.collected.some((result) => result === null)) {
                armTimer(entry);
            } else {
                finish(entry);
            }
            return;
        }
        Object.keys(entry.targets).forEach((nodeId, index) => {
            if (entry.collected[index] === null) {
                entry.collected[index] = { nodeId, ok: false, error: "node_unreachable" };
            }
        });
        finish(entry);
    }

    function onAck(commandId, nodeId, ack) {
        const entry = pending.get(commandId);
        if (!entry) {
            return false;
        }
        const index = Object.keys(entry.targets).indexOf(nodeId);
        if (index === -1 || entry.collected[index] !== null) {
            return false;
        }
        entry.collected[index] = {
            nodeId,
            ok: Boolean(ack.ok),
            result: ack.result,
            error: ack.ok ? undefined : (ack.error || "failed")
        };
        checkDone(entry);
        return true;
    }

    function checkDone(entry) {
        if (entry.collected.every((result) => result !== null)) {
            finish(entry);
        }
    }

    function finish(entry) {
        if (!pending.has(entry.id)) {
            return;
        }
        pending.delete(entry.id);
        if (entry.timer) {
            clearTimeout(entry.timer);
            timers.delete(entry.timer);
        }
        const summary = { id: entry.id, ok: entry.collected.every((r) => r.ok), results: entry.collected };
        results.set(entry.id, { ts: now(), summary });
        entry.resolve(summary);
    }

    function close() {
        for (const timer of timers) {
            clearTimeout(timer);
        }
        timers.clear();
        for (const entry of pending.values()) {
            entry.collected = entry.collected.map((result, index) => {
                return result || { nodeId: Object.keys(entry.targets)[index], ok: false, error: "shutting_down" };
            });
            finish(entry);
        }
    }

    return { dispatch, onAck, close, pendingCount: () => pending.size };
}
