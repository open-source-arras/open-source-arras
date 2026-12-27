// Route action frames to nodes, collect acks, retry once. Record-first
// dedupe lives on the node; timers here are tracked for clean shutdown.
import { Hub } from "#control/hub.js";
import { wrap, newId } from "./protocol.js";

export class CommandBus {
    constructor(hub, options) {
        if (!(hub instanceof Hub)) {
            throw new Error("command bus needs a send function");
        }
        this.hub = hub;
        this.now = options.now || (() => Date.now());
        this.timeoutMs = options.timeoutMs || 5000;
        this.retries = options.retries ?? 1;
        this.dedupeMs = options.dedupeMs || 10 * 60_000;
        this.pending = new Map();
        this.results = new Map();
        this.timers = new Set();
    }

    later(ms, fn) {
        const timer = setTimeout(() => {
            this.timers.delete(timer);
            fn();
        }, ms);
        this.timers.add(timer);
        return timer;
    }

    pruneResults() {
        for (const [id, entry] of this.results) {
            if (this.now() - entry.ts > this.dedupeMs) {
                this.results.delete(id);
            }
        }
        if (this.results.size > 1000) {
            const oldest = [...this.results.keys()].slice(0, this.results.size - 1000);
            for (const id of oldest) {
                this.results.delete(id);
            }
        }
    }

    // targets: { nodeId: [playerIds] }. Nodes with no live socket fail fast.
    dispatch({ id = null, type, targets = {}, args = {}, actor = {} }) {
        this.pruneResults();
        id = id || newId();
        if (this.results.has(id)) {
            return Promise.resolve(this.results.get(id).summary);
        }
        const nodeIds = Object.keys(targets);
        if (nodeIds.length === 0) {
            const summary = { id, ok: true, results: [] };
            this.results.set(id, { ts: this.now(), summary });
            return Promise.resolve(summary);
        }
        return new Promise((resolve) => {
            const entry = { id, type, targets, args, actor, resolve, collected: [], tries: 0, timer: null };
            this.pending.set(id, entry);
            entry.collected = nodeIds.map(() => null);
            nodeIds.forEach((nodeId, index) => this.sendOne(entry, index, nodeId));
            this.armTimer(entry);
        });
    }

    frameFor(entry, nodeId) {
        return {
            type: entry.type,
            target: { playerIds: entry.targets[nodeId] || [] },
            args: entry.args,
            actor: entry.actor,
            issuedAt: this.now(),
            expiresAt: this.now() + this.timeoutMs * (this.retries + 1) + 1000
        };
    }

    sendOne(entry, index, nodeId) {
        let sent;
        try {
            const wrapped = wrap("command", this.frameFor(entry, nodeId), entry.id);
            sent = this.hub.sendToNode(nodeId, wrapped) !== false;
        } catch {
            sent = false;
        }
        if (!sent) {
            entry.collected[index] = { nodeId, ok: false, error: "node_unreachable" };
            this.checkDone(entry);
        }
    }

    armTimer(entry) {
        entry.timer = this.later(this.timeoutMs, () => this.onTimeout(entry));
    }

    onTimeout(entry) {
        if (!this.pending.has(entry.id)) {
            return;
        }
        entry.tries++;
        const waiting = entry.collected.some((result) => result === null);
        if (entry.tries <= this.retries && waiting) {
            Object.keys(entry.targets).forEach((nodeId, index) => {
                if (entry.collected[index] === null) {
                    this.sendOne(entry, index, nodeId);
                }
            });
            if (entry.collected.some((result) => result === null)) {
                this.armTimer(entry);
            } else {
                this.finish(entry);
            }
            return;
        }
        Object.keys(entry.targets).forEach((nodeId, index) => {
            if (entry.collected[index] === null) {
                entry.collected[index] = { nodeId, ok: false, error: "node_unreachable" };
            }
        });
        this.finish(entry);
    }

    onAck(commandId, nodeId, ack) {
        const entry = this.pending.get(commandId);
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
        this.checkDone(entry);
        return true;
    }

    checkDone(entry) {
        if (entry.collected.every((result) => result !== null)) {
            this.finish(entry);
        }
    }

    finish(entry) {
        if (!this.pending.has(entry.id)) {
            return;
        }
        this.pending.delete(entry.id);
        if (entry.timer) {
            clearTimeout(entry.timer);
            this.timers.delete(entry.timer);
        }
        const summary = { id: entry.id, ok: entry.collected.every((r) => r.ok), results: entry.collected };
        this.results.set(entry.id, { ts: this.now(), summary });
        entry.resolve(summary);
    }

    close() {
        for (const timer of this.timers) {
            clearTimeout(timer);
        }
        this.timers.clear();
        for (const entry of this.pending.values()) {
            entry.collected = entry.collected.map((result, index) => {
                return result || { nodeId: Object.keys(entry.targets)[index], ok: false, error: "shutting_down" };
            });
            this.finish(entry);
        }
    }
}
