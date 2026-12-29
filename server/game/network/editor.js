import { inspect } from "util";
import { runInNewContext } from "vm";
import { entityMap, definitionIndexMap, mockupData, mockupMap, loadAllMockups, definitionMap, clearDefinitions } from "#globals";
import { gameManager } from "#server/game.js";
import { Config } from "#config";

function isLegalName(str) {
    return str.match(/^[$_\p{ID_Start}][$\p{ID_Continue}]*$/u);
}

const WHITESPACE_REGEX = /^\s*/d;
function functionToStringLessIndents(obj) {
    const lines = obj.toString().split("\n");
    const indentSize = lines[lines.length - 1].match(WHITESPACE_REGEX).indices[0][1];

    return lines.map((line, i) => {
        if (i === 0) {
            return line;
        }
        return line.slice(Math.min(line.match(WHITESPACE_REGEX).indices[0][1], indentSize));
    }).join("\n");
}

function stringify(obj) {
    switch (typeof obj) {
        case "undefined":
        case "string":
        case "boolean":
        case "number":
        case "bigint":
            return inspect(obj);
        case "function":
            return functionToStringLessIndents(obj);
        case "object":
            if (obj === null) {
                return "null";
            }
            if (Array.isArray(obj)) {
                return obj.length === 0 ? "[]" : `[ ${obj.map((value) => stringify(value)).join(", ")} ]`;
            }
            return `{\n${Object.entries(obj)
                .map(([key, obj]) => {
                    const value = stringify(obj);
                    if (typeof obj === "function" && value.startsWith(obj.name)) {
                        return value;
                    } else {
                        return `${isLegalName(key) ? key : `["${key}"]`}: ${value}`;
                    }
                })
                .join(",\n")
                .split("\n")
                .map((line) => " ".repeat(4) + line)
                .join("\n")}\n}`;
    }

    throw new Error(`Unreachable: 'typeof obj' is ${typeof obj}`);
}

export class Editor {
    constructor(gameServer) {
        this.gameServer = gameServer;
    }

    connect(ws, req) {
        const queryIndex = req.url.indexOf("?");
        const token = queryIndex >= 0 ? req.url.slice(queryIndex + 1) : "";

        const queued = [];
        ws.verified = false;
        const allow = () => {
            ws.verified = true;
            for (const message of queued) {
                this.incoming(ws, message);
            }
            queued.length = 0;
        };

        ws.on("message", (message) => {
            if (ws.verified === true) {
                this.incoming(ws, message);
            } else if (queued.length < 50) {
                queued.push(message);
            } else {
                ws.close();
            }
        });

        const nodeClient = this.gameServer.nodeClient;
        if (!Config.editor || !token || !nodeClient || !nodeClient.connected) {
            ws.close();
            return;
        }
        nodeClient.resolveKey(token).then((identity) => {
            if (identity && identity.allowEditor) {
                allow();
            } else {
                ws.close();
            }
        }, () => ws.close());
    }

    async incoming(ws, message) {
        let request;
        try {
            request = JSON.parse(message.toString());
        } catch {
            ws.close();
            return;
        }

        const response = {
            id: request.id,
            ok: true
        };

        if (!ws.verified) {
            response.ok = false;
            ws.send(JSON.stringify(response));
            return;
        }

        switch (request.type) {
            case "getDefinitions":
                // TODO: Port this to ES6
                response.data = `const Class = {};\n\n${definitionMap.entries()
                    .map(([key, obj]) => `Class${isLegalName(key) ? `.${key}` : `["${key}"]`} = ${stringify(obj)};`)
                    .join("\n")}\n\nexport default Class;`;
                break;
            case "setDefinitions":
                try {
                    // TODO: Rework this entire thing to conform to the new standard
                    const context = {
                        console,
                        Config,
                        ...(await import("../../lib/definitions/constants.js")),
                        ...(await import("../../lib/definitions/facilitators.js")),
                        g: (await import("../../lib/definitions/gunvals.js")),
                        preset: (await import("../../lib/definitions/presets.js"))
                    };
                    const code = `${request.data.replaceAll("export default Class", "")}\nClass;`;
                    const definitions = runInNewContext(code, context);

                    gameManager.gameHandler.stop();
                    clearDefinitions();

                    for (const [key, value] of Object.entries(definitions)) {
                        definitionMap.set(key, value);
                    }

                    let i = 0;
                    for (const [key, definition] of definitionMap.entries()) {
                        definition.index = i;
                        definitionIndexMap.set(i++, key);
                    }

                    try {
                        for (const entity of entityMap.values()) {
                            if (!["tank", "miniboss", "food"].includes(entity.type)) {
                                continue;
                            }
                            if (entity.bond) {
                                continue;
                            }

                            const entityDefs = structuredClone(entity.defs);
                            const entityColor = entity.color.compiled;

                            entity.upgrades = [];
                            entity.define(entityDefs);
                            for (const instance of entityMap.values()) {
                                if (
                                    instance.settings.clearOnMasterUpgrade &&
                                    instance.master.id === entity.id
                                ) {
                                    instance.kill();
                                }
                            }
                            entity.skill.update();
                            entity.syncTurrets();
                            entity.refreshBodyAttributes();
                            entity.color.interpret(entityColor);
                        }
                    } catch (e) {
                        console.error("Failed to update definitions:", e);
                        response.ok = false;
                    }

                    mockupData.clear();
                    mockupMap.clear();

                    if (Config.load_all_mockups) {
                        loadAllMockups(false);
                    }

                    // TODO: Investigation, why wait a second?
                    await new Promise((resolve) => setTimeout(resolve, 1000));

                    try {
                        gameManager.clients.forEach((socket) => {
                            socket.status.mockupData = socket.initMockupList();
                            socket.status.selectedLeaderboard2 = socket.status.selectedLeaderboard;
                            socket.status.selectedLeaderboard = "stop";
                            socket.status.entitySent?.clear();
                            socket.talk("RE");
                            if (Config.load_all_mockups) {
                                for (const mockup of mockupData.values()) {
                                    socket.talk("M", mockup.index, JSON.stringify(mockup));
                                }
                            }
                            socket.status.selectedLeaderboard = socket.status.selectedLeaderboard2;
                            delete socket.status.selectedLeaderboard2;
                            socket.talk("CC");
                        });
                    } catch (e) {
                        console.error("Failed to update definitions:", e);
                        response.ok = false;
                    }
                    gameManager.gameHandler.run();
                } catch (e) {
                    console.error("Definitions parsing error:", e);
                    response.ok = false;
                }
                break;
            default:
                response.ok = false;
                break;
        }

        ws.send(JSON.stringify(response));
    }
}
