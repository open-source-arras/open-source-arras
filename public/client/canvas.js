import { global } from "./global.js";
import { config } from "./config.js";
import * as socketStuff from "./socketinit.js";
import { PACKETS } from "./protocol.js";
import { AdvancedRecorder } from "./recorder.js";
const { gui } = socketStuff;

const skillSavesKey = "skill_upgrade_saves";
function getSkillSaves() {
    try {
        return JSON.parse(localStorage.getItem(skillSavesKey)) || [];
    } catch {
        return [];
    }
}
function parseSkillSave(save) {
    const values = typeof save === "string" ? save.split("/").map(Number) : [];
    return values.length === 10 && values.every(Number.isInteger) ? values : null;
}
function pointsNeeded(saved) {
    let points = 0;
    for (let i = 0; i < 10; i++) {
        const stat = gui.skills[9 - i]; const target = Math.min(saved[i], stat.softcap); const
            missing = (target - stat.amount) & 255;
        if (missing <= target) {
            points += missing;
        }
    }
    return points;
}

class Canvas {
    constructor() {
        this.directionLock = false;
        this.target = global.target;
        this.socket = global.socket;
        this.directions = [];
        this.chatListener = function(id, event) { // i changed 14 to 31
            if (!["Enter", "Escape", "Send"].includes(event.code)) {
                return;
            }
            this[id].blur();
            this.cv.focus();
            global.showChat = false;
            setTimeout(() => {
                if (!this.chatBox.loadedProperly) {
                    this.chatBox.remove(), this.chatInput.remove(), this.chatBox = false;
                }
            }, 50);
            if (!this[id].value) {
                return;
            }
            if (event.code === "Enter") {
                this.socket.talk(PACKETS.PLAYER_CHAT, this[id].value);
            }
            this[id].value = "";
        };
        this.cv = document.getElementById("gameCanvas");
        this.cvb = document.getElementById("gameCanvas-background");
        this.cvg = document.getElementById("gameCanvas-gameplay");
        this.cvu = document.getElementById("gameCanvas-gui");
        this.cv.resize = (width, height) => {
            this.cv.width = this.cvb.width = this.cvg.width = this.cvu.width = this.width = width;
            this.cv.height = this.cvb.height = this.cvg.height = this.cvu.height = this.height = height;
        };
        this.cv.resize(innerWidth, innerHeight);
        this.reverseDirection = false;
        this.reverseSpam = [];
        this.alternateControls = false;
        this.spinLock = false;
        this.mouseMoved = false;
        this.treeScrollSpeed = 0.5;
        this.treeScrollSpeedMultiplier = 1;
        this.initalized = false;
        this.tankTreeProps = {
            searchQuery: "",
            enabled: false
        };
        this.screenshotPending = false;
        global.canvas = this;
    }

    init() {
        const mobileOption = localStorage.getItem("optMobileValue") || "mobile";
        if (global.mobile && mobileOption == "mobile" || mobileOption == "mobileWithBigJoysticks") { // Mobile
            this.mobilecv = this.cv;
            this.controlTouch = null;
            this.movementTouch = null;
            this.movementTouchPos = { x: 0, y: 0 };
            this.controlTouchPos = { x: 0, y: 0 };
            this.mobilecv.addEventListener("touchstart", (event) => {
                if (global.gameStart || global.disconnected) {
                    this.touchStart(event);
                }
            });
            this.mobilecv.addEventListener("touchmove", (event) => {
                if (global.gameStart) {
                    this.touchMove(event);
                }
            });
            this.mobilecv.addEventListener("touchend", (event) => {
                if (global.gameStart) {
                    this.touchEnd(event);
                }
            });
            this.mobilecv.addEventListener("touchcancel", (event) => {
                if (global.gameStart) {
                    this.touchEnd(event);
                }
            });
        } else { // PC
            this.cv.addEventListener("mousemove", (event) => this.mouseMove(event));
            this.cv.addEventListener("mousedown", (event) => this.mouseDown(event));
            this.cv.addEventListener("mouseup", (event) => this.mouseUp(event));
            this.cv.addEventListener("keypress", (event) => this.keyPress(event));
            this.cv.addEventListener("wheel", (event) => this.wheel(event));
        }
        this.cv.addEventListener("keydown", (event) => this.keyDown(event));
        this.cv.addEventListener("keyup", (event) => this.keyUp(event));
        window.addEventListener("keydown", (event) => {
            const el = global.ingameRebind;
            if (!el) {
                if (global.gameStart && event.code === global.KEY_MAP_OVERVIEW && !event.repeat && !global.showChat) {
                    const target = event.target;
                    if (!target || !["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) && !target.isContentEditable) {
                        global.showOverview = !global.showOverview;
                    }
                }
                if (global.gameStart && event.code === "F3") {
                    event.preventDefault();
                }
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            if (event.code !== "Escape") {
                const name = event.key.length === 1 ? event.key.toUpperCase() : event.key;
                el.textContent = name;
                global[el.dataset.key] = event.code;
                let kb = {};
                try {
                    kb = JSON.parse(localStorage.getItem("keybinds") || "{}");
                } catch (_) {
                    kb = {};
                }
                kb[el.dataset.key] = [name, event.code];
                localStorage.setItem("keybinds", JSON.stringify(kb));
            }
            global.ingameRebind = null;
        }, true);
        window.addEventListener("gamepadconnected", (e) => {
            global.createMessage("Controller detected! Initalizing Gamepad mode...");
            this.runGamepad();
        });
        window.addEventListener("gamepaddisconnected", (e) => {
            global.createMessage("Controller disconnected! Gamepad mode terminated.");
            this.stopGamepad();
        });
        this.initalized = true;
    }

    toggleReverse() {
        const now = Date.now();
        this.reverseSpam = this.reverseSpam.filter((t) => now - t < 10_000);
        this.reverseSpam.push(now);
        if (this.reverseSpam.length >= 7) {
            return global.createMessage("Please slow down!");
        }
        this.reverseDirection = !this.reverseDirection;
        global.createMessage(`Reverse tank ${this.reverseDirection ? "enabled." : "disabled."}`);
    }

    wheel(event) {
        if (global.showTree) {
            if (event.deltaY > 1) {
                global.targetTreeScale = Math.max(global.targetTreeScale / 1.2, 0.5);
            } else {
                global.targetTreeScale = Math.min(global.targetTreeScale * 1.2, 8);
            }
        }
    }

    keyPress(event) {
        switch (event.code) {
            case "Minus":
                if (!global.died && global.showTree) {
                    global.targetTreeScale = Math.max(global.targetTreeScale / 1.2, 0.5);
                }
                break;
            case "Equal":
                if (!global.died && global.showTree) {
                    global.targetTreeScale = Math.min(global.targetTreeScale * 1.2, 8);
                }
                break;
        }
    }

    spawnChatInput() {
        if (!this.chatBox) {
            this.chatBox = document.createElement("div");
            this.chatBox.id = "chatBox";
            this.chatBox.style.zIndex = 10;
            document.getElementById("gameAreaWrapper").appendChild(this.chatBox);
            // Input
            this.chatInput = document.createElement("input");
            this.chatInput.id = "chatInput";
            this.chatInput.style.zIndex = 11;
            if (global.mobile) {
                this.chatInput.setAttribute("enterkeyhint", "send");
                this.chatInput.setAttribute("autocomplete", "off");
            }
            this.chatInput.addEventListener("keydown", (event) => this.chatListener("chatInput", event));
            if (global.mobile) {
                this.chatInput.addEventListener("beforeinput", (event) => {
                    if (event.inputType === "insertLineBreak") {
                        this.chatListener("chatInput", {
                            code: "Enter", key: "Enter", keyCode: 13, preventDefault() {
                                event.preventDefault();
                            }
                        });
                    }
                }); // i changed
            }
            document.getElementById("gameAreaWrapper").appendChild(this.chatInput);
        }
        this.chatInput.focus();
        global.showChat = true;
    }

    respawn() {
        if (global.died && global.readyToRespawn && !global.cannotRespawn) {
            this.socket.talk(
                PACKETS.SPAWN_REQUEST,
                global.playerName,
                0,
                config.game.autoLevelUp ? 1 : 0,
                config.game.incognitoMode ? 1 : 0
            );
            global.died = false;
            if (config.game.instantRespawn) {
                global.cannotRespawn = false;
                global.respawnTimeout = false;
            }
        }
    }

    keyDown(event) {
        if (global.dailyTankAd.renderUI) {
            return;
        }
        if (global.specialPressed) {
            event.preventDefault();
            let pressed = false;
            let attributed = false;
            const attributeKey = false;
            for (let i = 0; i < global.KEY_ABILITIES.length; i++) {
                const obj = global.KEY_ABILITIES[i];
                if (global.specialKeysPressed.length && global.specialKeysPressed[0] === obj) {
                    attributed = obj;
                }
            }
            if (!event.repeat) {
                for (const obj in global) {
                    let wrongKey = false;
                    const thing = global[obj];
                    if (typeof thing === "string") {
                        if (attributed) {
                            if (!pressed && (obj === "KEY_SPECIAL_HELP" || obj === "KEY_SPECIAL_HELP_ALT" || obj.startsWith(attributed)) && thing === event.code) {
                                global.specialKeysPressed.push(obj);
                                pressed = true;
                            }
                        } else if (!pressed && obj.startsWith("KEY_SPECIAL_") && thing === event.code) {
                            for (let i = 0; i < global.KEY_ABILITIES.length; i++) {
                                const obj2 = global.KEY_ABILITIES[i];
                                if (obj.startsWith(obj2)) {
                                    if (obj !== obj2) {
                                        wrongKey = true;
                                    }
                                }
                            }
                            if (!wrongKey) {
                                global.specialKeysPressed.push(obj);
                                pressed = true; // Dont allow any other keys
                            }
                        }
                    }
                }
            }
            this.socket.talk(PACKETS.SPECIAL_KEY, ...global.specialKeysPressed);
            return;
        }

        // Handle search input when tree is open and search bar is active
        if (global.showTree && global.searchBarActive) {
            if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
                event.preventDefault();
                this.tankTreeProps.searchQuery += event.key;
                global.searchTankByName(this.tankTreeProps.searchQuery);
                return;
            } else if (event.code === "Backspace") {
                event.preventDefault();
                this.tankTreeProps.searchQuery = this.tankTreeProps.searchQuery.slice(0, -1);
                global.searchTankByName(this.tankTreeProps.searchQuery);
                return;
            } else if (event.code === "Escape") {
                event.preventDefault();
                this.tankTreeProps.searchQuery = "";
                global.searchTankByName("");
                global.searchBarActive = false;
                return;
            } else if (event.code === "Enter") {
                event.preventDefault();
                global.searchBarActive = false;
                return;
            }
        }

        switch (event.code) {
            case "ShiftLeft":
            case "ShiftRight":
                if (global.showTree) {
                    this.treeScrollSpeedMultiplier = 5;
                } else {
                    this.socket.cmd.set(6, true);
                }
                break;

            case "Enter":
                // Enter to respawn
                if (global.died && global.readyToRespawn && !global.cannotRespawn) {
                    this.respawn();
                    global.selfDestructed = false;
                    global.died = false;
                    break;
                }

                // or to talk instead
                if (global.gameStart && !global.died && !global.disconnected) {
                    this.spawnChatInput();
                    break;
                }
                break;

            case global.KEY_UP_ARROW:
            case global.KEY_UP_ARROW_ALT:
                if (!global.died && global.showTree) {
                    global.classTreeDrag.isDragging = true;
                    global.classTreeDrag.momentum.y = -this.treeScrollSpeed * this.treeScrollSpeedMultiplier;
                    return;
                }
                this.socket.cmd.set(0, true);
                break;
            case global.KEY_UP:
            case global.KEY_UP_ALT:
                this.socket.cmd.set(0, true);
                break;
            case global.KEY_DOWN_ARROW:
            case global.KEY_DOWN_ARROW_ALT:
                if (!global.died && global.showTree) {
                    global.classTreeDrag.isDragging = true;
                    global.classTreeDrag.momentum.y = this.treeScrollSpeed * this.treeScrollSpeedMultiplier;
                    return;
                }
                this.socket.cmd.set(1, true);
                break;
            case global.KEY_DOWN:
            case global.KEY_DOWN_ALT:
                this.socket.cmd.set(1, true);
                break;
            case global.KEY_LEFT_ARROW:
            case global.KEY_LEFT_ARROW_ALT:
                if (!global.died && global.showTree) {
                    global.classTreeDrag.isDragging = true;
                    global.classTreeDrag.momentum.x = -this.treeScrollSpeed * this.treeScrollSpeedMultiplier;
                    return;
                }
                this.socket.cmd.set(2, true);
                break;
            case global.KEY_LEFT:
            case global.KEY_LEFT_ALT:
                this.socket.cmd.set(2, true);
                break;
            case global.KEY_RIGHT_ARROW:
            case global.KEY_RIGHT_ARROW_ALT:
                if (!global.died && global.showTree) {
                    global.classTreeDrag.isDragging = true;
                    global.classTreeDrag.momentum.x = this.treeScrollSpeed * this.treeScrollSpeedMultiplier;
                    return;
                }
                this.socket.cmd.set(3, true);
                break;
            case global.KEY_RIGHT:
            case global.KEY_RIGHT_ALT:
                this.socket.cmd.set(3, true);
                break;
            case global.KEY_PRIMARY:
            case global.KEY_PRIMARY_ALT:
            case global.KEY_PRIMARY_MOUSE:
            case global.KEY_PRIMARY_MOUSE_ALT:
                this.socket.cmd.set(4, true);
                break;

            case global.KEY_SECONDARY:
            case global.KEY_SECONDARY_ALT:
            case global.KEY_SECONDARY_MOUSE:
            case global.KEY_SECONDARY_MOUSE_ALT:
                this.socket.cmd.set(6, true); //todo: switch 5 and 6
                break;

            case global.KEY_TERTIARY:
            case global.KEY_TERTIARY_ALT:
            case global.KEY_TERTIARY_MOUSE:
            case global.KEY_TERTIARY_MOUSE_ALT:
                this.socket.cmd.set(5, true);
                break;

            case global.KEY_SCOPE:
            case global.KEY_SCOPE_ALT:
            case global.KEY_SCOPE_MOUSE:
            case global.KEY_SCOPE_MOUSE_ALT:
                //this.socket.talk("scope");
                break;

            case global.KEY_LEVEL_UP:
                this.socket.talk(PACKETS.LEVEL_UP);
                break;
            case global.KEY_ABILITY:
                this.socket.talk(PACKETS.ABILITY);
                break;
            case global.KEY_SKILL_MAX:
                global.statMaxing = true;
                break;
            case global.KEY_SKILL_SAVE:
                global.skillSavePressed = true;
                break;
            case global.KEY_SKILL_LOAD:
                global.skillLoadPressed = true;
                break;
            case global.KEY_SELF_DESTRUCT:
                this.socket.talk(PACKETS.SELF_DESTRUCT);
                break;
        }
        if (!event.repeat) {
            switch (event.code) {
                case global.KEY_SPECIAL:
                    this.socket.talk(PACKETS.SPECIAL_KEY);
                    global.specialPressed = true;
                    global.specialKeysPressed = [];
                    break;
                case global.KEY_AUTO_SPIN:
                    global.autoSpin = !global.autoSpin;
                    this.socket.talk(PACKETS.TOGGLE, 0, true);
                    break;
                case global.KEY_AUTO_FIRE:
                    this.socket.talk(PACKETS.TOGGLE, 1, true);
                    break;
                case global.KEY_OVERRIDE:
                    this.socket.talk(PACKETS.TOGGLE, 2, true);
                    break;
                case global.KEY_AUTO_ALT:
                    this.socket.talk(PACKETS.TOGGLE, 3, true);
                    break;
                case global.KEY_SPIN_LOCK:
                    this.spinLock = !this.spinLock;
                    global.createMessage(`Spinlock ${this.spinLock ? "enabled." : "disabled."}`);
                    break;
                case global.KEY_ALT_CONTROLS:
                    this.alternateControls = !this.alternateControls;
                    global.createMessage(`Alternate controls ${this.alternateControls ? "enabled." : "disabled."}`);
                    break;
                case global.KEY_REVERSE_TANK:
                    this.toggleReverse();
                    break;
                case global.KEY_PING:
                    global.showDebug = !global.showDebug;
                    break;
                case global.KEY_CLASS_TREE:
                    this.tankTreeProps.enabled = !this.tankTreeProps.enabled;
                    global.tankTree(this.tankTreeProps.enabled ? "open" : "exit");
                    break;
                case global.KEY_RECORD:
                    this.record();
                    break;
                case global.KEY_SCREENSHOT:
                    this.screenshotPending = true;
                    break;
                case global.KEY_PAUSE:
                    this.socket.talk(PACKETS.SAVE_SCORE);
                    break;
                case global.KEY_UPGRADE_CLASS:
                    global.upgradingClass = true;
                    break;
            }
            const skill = [
                global.KEY_UPGRADE_1,
                global.KEY_UPGRADE_2,
                global.KEY_UPGRADE_3,
                global.KEY_UPGRADE_4,
                global.KEY_UPGRADE_5,
                global.KEY_UPGRADE_6,
                global.KEY_UPGRADE_7,
                global.KEY_UPGRADE_8,
                global.KEY_UPGRADE_9,
                global.KEY_UPGRADE_10
            ].indexOf(event.code);
            if (skill >= 0 && (global.skillSavePressed || global.skillLoadPressed)) {
                if (!event.repeat) {
                    const saves = getSkillSaves();
                    if (global.skillSavePressed) {
                        saves[skill] = gui.skills.map((s) => s.amount).reverse().join("/");
                        localStorage.setItem(skillSavesKey, JSON.stringify(saves));
                    } else {
                        const saved = parseSkillSave(saves[skill]);
                        if (saved && pointsNeeded(saved) <= gui.points) {
                            let applied = false;
                            for (let i = 0; i < 10; i++) {
                                const target = Math.min(saved[i], gui.skills[9 - i].softcap);
                                if (target > gui.skills[9 - i].amount) {
                                    this.socket.talk(PACKETS.SKILL, i, target);
                                    applied = true;
                                }
                            }
                            global.createMessage(applied ? "The saved skill and class upgrades have been applied." : "The saved upgrades are already applied!", 10_000_000);
                        } else if (saved) {
                            global.createMessage("No saved upgrades can be applied right now!", 10_000_000);
                        }
                    }
                }
            } else if (global.canSkill && skill >= 0 && !global.upgradingClass) {
                this.socket.talk(PACKETS.SKILL, skill, global.statMaxing ? 255 : -1); // TODO: Make the applied skill random if brain damage mode is activated
            }
            // todo: map below to require a KEY_UPGRADE_CLASS press
            const upgradeMap = {
                [global.KEY_UPGRADE_1]: 0,
                [global.KEY_UPGRADE_2]: 1,
                [global.KEY_UPGRADE_3]: 2,
                [global.KEY_UPGRADE_4]: 3,
                [global.KEY_UPGRADE_5]: 4,
                [global.KEY_UPGRADE_6]: 5,
                [global.KEY_UPGRADE_7]: 6,
                [global.KEY_UPGRADE_8]: 7,
                [global.KEY_UPGRADE_9]: 8,
                [global.KEY_UPGRADE_10]: 9
            };
            if (global.canUpgrade && !global.died && global.upgradingClass) {
                const i = upgradeMap[event.code];
                if (i !== undefined) {
                    this.socket.talk(PACKETS.UPGRADE, i, parseInt(gui.upgrades[i][0]));
                }
            }
        }
    }

    keyUp(event) {
        if (global.dailyTankAd.renderUI) {
            return;
        }
        switch (event.code) {
            case global.KEY_SPECIAL:
                global.specialPressed = false;
                global.specialKeysPressed = [];
                break;
            case "ShiftLeft":
            case "ShiftRight":
                if (global.showTree) {
                    this.treeScrollSpeedMultiplier = 1;
                } else {
                    this.socket.cmd.set(6, false);
                }
                break;
            case "ArrowUp":
                global.classTreeDrag.momentum.y = 0;
                global.classTreeDrag.isDragging = false;
                this.socket.cmd.set(0, false);
                break;
            case global.KEY_UP:
                this.socket.cmd.set(0, false);
                break;
            case "ArrowDown":
                global.classTreeDrag.momentum.y = 0;
                global.classTreeDrag.isDragging = false;
                this.socket.cmd.set(1, false);
                break;
            case global.KEY_DOWN:
                this.socket.cmd.set(1, false);
                break;
            case "ArrowLeft":
                global.classTreeDrag.momentum.x = 0;
                global.classTreeDrag.isDragging = false;
                this.socket.cmd.set(2, false);
                break;
            case global.KEY_LEFT:
                this.socket.cmd.set(2, false);
                break;
            case "ArrowRight":
                global.classTreeDrag.momentum.x = 0;
                global.classTreeDrag.isDragging = false;
                this.socket.cmd.set(3, false);
                break;
            case global.KEY_RIGHT:
                this.socket.cmd.set(3, false);
                break;
            case global.KEY_PRIMARY:
                this.socket.cmd.set(4, false);
                break;
            case global.KEY_TERTIARY:
                this.socket.cmd.set(5, false);
                break;
            case global.KEY_SECONDARY:
                this.socket.cmd.set(6, false);
                break;
            case global.KEY_SKILL_MAX:
                global.statMaxing = false;
                break;
            case global.KEY_SKILL_SAVE:
            case global.KEY_SKILL_LOAD:
                global.skillSavePressed = global.skillLoadPressed = false;
                break;
            case global.KEY_UPGRADE_CLASS:
                global.upgradingClass = false;
                break;
        }
        if (global.specialPressed) {
            const arrayCopy = global.specialKeysPressed.slice();
            let code = null;
            let pressed = false;
            let attributed = false;
            for (let i = 0; i < global.KEY_ABILITIES.length; i++) {
                const obj = global.KEY_ABILITIES[i];
                if (global.specialKeysPressed.length && global.specialKeysPressed[0] === obj) {
                    attributed = obj;
                }
            }
            for (const obj in global) {
                let wrongKey = false;
                const thing = global[obj];
                if (typeof thing === "string") {
                    if (attributed) {
                        if (!pressed && (obj === "KEY_SPECIAL_HELP" || obj === "KEY_SPECIAL_HELP_ALT" || obj.startsWith(attributed)) && thing === event.code) {
                            code = obj;
                            pressed = true;
                        }
                    } else if (!pressed && obj.startsWith("KEY_SPECIAL_") && thing === event.code) {
                        for (let i = 0; i < global.KEY_ABILITIES.length; i++) {
                            const obj2 = global.KEY_ABILITIES[i];
                            if (obj.startsWith(obj2)) {
                                wrongKey = true;
                            }
                        }
                        if (!wrongKey) {
                            code = obj;
                            pressed = true;
                        }
                    }
                }
            }
            const i = global.specialKeysPressed.indexOf(code);
            if (i >= 0) {
                global.specialKeysPressed.splice(i, 1);
                arrayCopy[i] = `-${code}`;
            } else {
                arrayCopy.push(`-${code}`);
            }
            this.socket.talk(PACKETS.SPECIAL_KEY, ...arrayCopy);
        }
    }

    mouseDown(mouse) {
        let primaryFire = 4;
        let secondaryFire = 6;
        if (this.alternateControls) {
            [primaryFire, secondaryFire] = [secondaryFire, primaryFire];
        }
        global.clickables.clicked = true;
        switch (mouse.button) {
            case 0:
                const mpos = {
                    x: mouse.clientX * global.ratio,
                    y: mouse.clientY * global.ratio
                };
                if (global.showTree) {
                    // Start dragging if not clicking UI elements
                    global.classTreeDrag.isDragging = true;
                    global.classTreeDrag.startX = global.classTreeDrag.lastX = mouse.clientX;
                    global.classTreeDrag.startY = global.classTreeDrag.lastY = mouse.clientY;
                    global.classTreeDrag.momentum = { x: 0, y: 0 };
                    break;
                }
                if (global.ingameThemeSlider && global.ingameThemeSetBlend) {
                    const s = global.ingameThemeSlider;
                    if (mpos.x >= s.x && mpos.x <= s.x + s.w && mpos.y >= s.y - 8 && mpos.y <= s.y + s.h + 8) {
                        global.ingameThemeSliderDrag = true;
                        global.ingameThemeSetBlend(mpos.x <= s.x ? 0 : (mpos.x - s.x) / s.w);
                        return;
                    }
                }
                if (global.ingameThemeNeon && global.ingameThemeToggleNeon) {
                    const c = global.ingameThemeNeon;
                    if (mpos.x >= c.x && mpos.x <= c.x + c.w && mpos.y >= c.y && mpos.y <= c.y + c.h) {
                        global.ingameThemeToggleNeon();
                        return;
                    }
                }
                const statIndex = global.clickables.stat.check(mpos);
                const upgradeCheck = global.clickables.upgrade.check(mpos);
                const optionsMenu_toggleBox = global.clickables.optionsMenu.toggleBoxes.check(mpos);
                if (optionsMenu_toggleBox !== -1) {
                    const box = global[global.optionsMenu_Anim.storageName[global.optionsMenu_Anim.activeTab]][optionsMenu_toggleBox];
                    if (box.type === "slidingBar") {
                        box.trigger?.(mpos, box);
                        global.optionsMenu_Anim.sliderMoving = box;
                    } else if (box.type === "option") {
                        if (global.optionsMenu_Anim.currentOptionMenu && global.optionsMenu_Anim.currentOptionMenu !== box) {
                            global.optionsMenu_Anim.currentOptionMenu.optionService.opened = false;
                            global.optionsMenu_Anim.currentOptionMenu.optionService.canClick = false;
                            global.optionsMenu_Anim.currentOptionMenu = false;
                        }
                        box.optionService.opened = !box.optionService.opened;
                        if (box.optionService.opened) {
                            global.optionsMenu_Anim.currentOptionMenu = box;
                            box.optionService.canClick = false;
                        }
                    }
                    break;
                }
                if (global.optionsCheckboxes) {
                    for (const box of global.optionsCheckboxes) {
                        if (box.type === "option" && box.optionService.opened && global.optionsCheckboxes[optionsMenu_toggleBox] !== box && global.clickables.optionsMenu.optionBoxes.check(mpos) === -1) {
                            box.optionService.opened = false;
                            global.optionsMenu_Anim.currentOptionMenu.optionService.canClick = false;
                            global.optionsMenu_Anim.currentOptionMenu = false;
                        }
                    }
                }
                if (statIndex !== -1) {
                    for (let i = 0; i < global.skillClickLevel; i++) {
                        this.socket.talk(PACKETS.SKILL, statIndex, -1);
                    }
                } else if (
                    !global.dailyTankAd.renderUI &&
                    global.clickables.optionsMenu.toggleBoxes.check(mpos) == -1 &&
                    global.clickables.optionsMenu.switchButton.check(mpos) == -1 &&
                    global.optionsMenu_Anim.tabClickables.check(mpos) == -1 &&
                    global.clickables.skipUpgrades.check(mpos) == -1 &&
                    global.clickables.dailyTankUpgrade.check(mpos) == false &&
                    global.clickables.dailyTankAd.check(mpos) === false &&
                    global.clickables.optionsMenu.mainMenuIdle.check(mpos) === false &&
                    upgradeCheck == -1 &&
                    !global.died
                ) {
                    this.socket.cmd.set(primaryFire, true);
                }
                break;
            case 1:
                this.socket.cmd.set(5, true);
                break;
            case 2:
                this.socket.cmd.set(secondaryFire, true);
                break;
        }
    }

    mouseUp(mouse) {
        let primaryFire = 4;
        let secondaryFire = 6;
        if (this.alternateControls) {
            [primaryFire, secondaryFire] = [secondaryFire, primaryFire];
        }
        global.clickables.clicked = false;
        switch (mouse.button) {
            case 0:
                global.optionsMenu_Anim.sliderMoving = false;
                if (global.ingameThemeSliderDrag) {
                    global.ingameThemeSliderDrag = false;
                    return;
                }
                if (global.optionsMenu_Anim.currentOptionMenu) {
                    global.optionsMenu_Anim.currentOptionMenu.optionService.canClickSwitch = true;
                }
                const mpos = {
                    x: mouse.clientX * global.ratio,
                    y: mouse.clientY * global.ratio
                };
                const upgradeIndex = global.clickables.upgrade.check(mpos);
                const dailyTankUpgrade = global.clickables.dailyTankUpgrade.check(mpos);
                const dailyTankAd = global.clickables.dailyTankAd.check(mpos);
                const dailyTankCloseAd = global.clickables.dailyTankCloseAd.check(mpos);
                const respawnCheck = global.clickables.deathRespawn.check(mpos);
                const exitGame = global.clickables.exitGame.check(mpos);
                const copySaveCode = global.clickables.copySaveCode.check(mpos);
                const closeSaveCode = global.clickables.closeSaveCode.check(mpos);
                const reconnectCheck = global.clickables.reconnect.check(mpos);
                const optionsMenu_Switch = global.clickables.optionsMenu.switchButton.check(mpos);
                const optionsMenu_toggleBox = global.clickables.optionsMenu.toggleBoxes.check(mpos);
                const optionsMenu_clickOption = global.clickables.optionsMenu.optionBoxes.check(mpos);
                const optionsMenu_tabClick = global.optionsMenu_Anim.tabClickables ? global.optionsMenu_Anim.tabClickables.check(mpos) : -1;
                // Options menu clickables
                if (optionsMenu_Switch === 0) {
                    global.optionsMenu_Anim.switchMenu_button.set(-40);
                    global.optionsMenu_Anim.mainMenu.set(25);
                    global.optionsMenu_Anim.isOpened = true;
                    if (config.graphical.oldUIStyle) {
                        document.getElementById("startMenuWrapper").style.left = "350px";
                    } else {
                        document.getElementById("startMenuWrapper").style.left = "354px";
                    }
                    break;
                }
                if (optionsMenu_Switch === 1) {
                    global.ingameRebind = null;
                    global.optionsMenu_Anim.switchMenu_button.set(0);
                    global.optionsMenu_Anim.mainMenu.set(-500);
                    global.optionsMenu_Anim.isOpened = false;
                    document.getElementById("startMenuWrapper").style.left = "0px";
                    if (global.optionsMenu_Anim.scrollTarget) {
                        global.optionsMenu_Anim.scrollTarget = 0;
                    }
                    if (global.optionsMenu_Anim._wheelHandler) {
                        window.removeEventListener("wheel", global.optionsMenu_Anim._wheelHandler);
                        global.optionsMenu_Anim._wheelHandler = undefined;
                    }
                    break;
                }
                if (global.ingameKeybindRects) {
                    for (const r of global.ingameKeybindRects) {
                        if (mpos.x >= r.x && mpos.x <= r.x + r.w && mpos.y >= r.y && mpos.y <= r.y + r.h) {
                            global.ingameRebind = r.el;
                            return;
                        }
                    }
                }
                if (optionsMenu_tabClick !== -1) {
                    global.optionsMenu_Anim.activeTab = optionsMenu_tabClick;
                    global.optionsMenu_Anim.tabOffset.set(optionsMenu_tabClick);
                    global.optionsMenu_Anim.mainMenuHeight.set(optionsMenu_tabClick === 3 ? global.secretPanelHeight() : optionsMenu_tabClick === 2 ? global.keybindsPanelHeight() : global.optionsMenu_Anim.tabs[optionsMenu_tabClick][1]);
                    if (optionsMenu_tabClick !== 2) {
                        global.ingameKeybindRects = null;
                    }
                    if (global.optionsMenu_Anim.currentOptionMenu) {
                        global.optionsMenu_Anim.currentOptionMenu.optionService.opened = false;
                        global.optionsMenu_Anim.currentOptionMenu = false;
                    }
                    global.clickables.optionsMenu.toggleBoxes.hide();
                    global.clickables.optionsMenu.HoverBoxes.hide();
                    global.clickables.optionsMenu.optionBoxes.hide();
                    if (global.optionsMenu_Anim.scrollTarget) {
                        global.optionsMenu_Anim.scrollTarget = 0;
                    }
                    break;
                }
                if (optionsMenu_toggleBox !== -1) {
                    const box = global[global.optionsMenu_Anim.storageName[global.optionsMenu_Anim.activeTab]][optionsMenu_toggleBox];
                    if (box.placeholder) {
                        break;
                    }
                    if (box.type === "reset") {
                        box.trigger();
                        break;
                    }
                    if (box.type === "checkbox") {
                        box.value = !box.value;
                        localStorage.setItem(`${box.id}Checked`, box.value ? "true" : "false");
                        if (box.trigger) {
                            box.trigger(box);
                        }
                    }
                    if (config.graphical.oldUIStyle) {
                        document.getElementById("startMenuWrapper").style.left = "350px";
                    } else {
                        document.getElementById("startMenuWrapper").style.left = "354px";
                    }
                    break;
                }
                if (optionsMenu_clickOption !== -1 && global.optionsMenu_Anim.currentOptionMenu) {
                    global.optionsMenu_Anim.currentOptionMenu.trigger?.(global.optionsMenu_Anim.currentOptionMenu, global.optionsMenu_Anim.currentOptionMenu.optionData[optionsMenu_clickOption]);
                    break;
                }
                // Stop dragging class tree
                if (global.classTreeDrag.isDragging) {
                    global.classTreeDrag.isDragging = false;
                }
                if (global.clickables.classTreeClose.check(mpos) === 0) {
                    global.tankTree("exit");
                    break;
                }

                // Check zoom buttons
                if (global.clickables.classTreeZoomIn.check(mpos) === 0) {
                    global.targetTreeScale = Math.min(global.targetTreeScale * 1.2, 8);
                    break;
                }
                if (global.clickables.classTreeZoomOut.check(mpos) === 1) {
                    global.targetTreeScale = Math.max(global.targetTreeScale / 1.2, 0.5);
                    break;
                }

                // Check search bar click
                const searchBarWidth = 300;
                const searchBarHeight = 35;
                const searchBarX = global.screenWidth / 2 / global.ratio - searchBarWidth / 2;
                const searchBarY = 30;

                if (mpos.x / global.ratio >= searchBarX &&
                    mpos.x / global.ratio <= searchBarX + searchBarWidth &&
                    mpos.y / global.ratio >= searchBarY &&
                    mpos.y / global.ratio <= searchBarY + searchBarHeight) {
                    global.searchBarActive = true;
                    break;
                } else {
                    global.searchBarActive = false;
                }
                if (closeSaveCode !== -1 && global.died && global.finalSaveCode) {
                    global.saveCodeDismissed = true;
                } else
                    if (copySaveCode !== -1 && global.died && global.finalSaveCode) {
                        if (navigator.clipboard) {
                            navigator.clipboard.writeText(`$ claim \`${global.finalSaveCode}\``).then(
                                () => {
                                    global.saveCodeCopied = true;
                                },
                                () => { }
                            );
                        }
                    } else
                        if (respawnCheck !== -1 && !global.disconnected) {
                            this.respawn();
                        } else
                            if (reconnectCheck !== -1) {
                                if (global.disconnected) {
                                    global.reconnect();
                                }
                            } else
                                if (exitGame !== -1) {
                                    if (global.disconnected || (global.died && !global.cannotRespawn)) {
                                        global.exit();
                                    }
                                } else
                                    if (upgradeIndex !== -1 && upgradeIndex < gui.upgrades.length && !global.dailyTankAd.renderUI && !global.died) {
                                        this.socket.talk(PACKETS.UPGRADE, upgradeIndex, parseInt(gui.upgrades[upgradeIndex][0]));
                                    } else if (dailyTankUpgrade == true && !global.dailyTankAd.renderUI && !global.died) {
                                        this.socket.talk(PACKETS.UPGRADE, 0, -1);
                                    } else if (dailyTankAd == true) {
                                        this.socket.talk(PACKETS.DAILY_TANK_AD); // Request to get an ad
                                    } else if (dailyTankCloseAd == true && global.dailyTankAd.renderUI) {
                                        this.socket.talk(PACKETS.DAILY_TANK_AD_DONE);
                                    } else if (global.clickables.skipUpgrades.check(mpos) !== -1) {
                                        global.clearUpgrades();
                                    } else {
                                        this.socket.cmd.set(primaryFire, false);
                                    }
                break;
            case 1:
                this.socket.cmd.set(5, false);
                break;
            case 2:
                this.socket.cmd.set(secondaryFire, false);
                break;
        }
    }

    mouseMove(mouse) {
        // Handle class tree dragging with smooth momentum
        if (global.showTree && global.classTreeDrag.isDragging) {
            const dx = (mouse.clientX - global.classTreeDrag.lastX) / global.treeScale;
            const dy = (mouse.clientY - global.classTreeDrag.lastY) / global.treeScale;

            // Smooth momentum update
            global.classTreeDrag.momentum.x = -dx * 0.01;
            global.classTreeDrag.momentum.y = -dy * 0.01;

            global.classTreeDrag.lastX = mouse.clientX;
            global.classTreeDrag.lastY = mouse.clientY;
            return;
        }
        global.statHover =
            global.clickables.hover.check({
                x: mouse.clientX * global.ratio,
                y: mouse.clientY * global.ratio
            }) === 0;
        if (this.spinLock) {
            return;
        }
        global.mouse.x = mouse.clientX * global.ratio;
        global.mouse.y = mouse.clientY * global.ratio;
        if (global.ingameThemeSliderDrag && global.ingameThemeSlider && global.ingameThemeSetBlend) {
            const s = global.ingameThemeSlider;
            global.ingameThemeSetBlend(global.mouse.x <= s.x ? 0 : (global.mouse.x - s.x) / s.w);
        } else if (global.optionsMenu_Anim.sliderMoving) {
            global.optionsMenu_Anim.sliderMoving.trigger({}, global.optionsMenu_Anim.sliderMoving);
        }
        if (global.optionsMenu_Anim.currentOptionMenu && global.optionsMenu_Anim.currentOptionMenu.optionService.canClickSwitch) {
            global.optionsMenu_Anim.currentOptionMenu.optionService.canClick = true;
            global.optionsMenu_Anim.currentOptionMenu.optionService.canClickSwitch = false;
        }
        if (global.gameStart) {
            this.mouseMoved = true;
            global.socket.cmd.reactNow();
        }
    }

    record() {
        const AdvancedCanvasCapturer = () => {
            const canvas = this.cvb.cloneNode();
            const ctx = canvas.getContext("2d");
            let toMerge = [];
            let stop = false;
            return {
                init: () => {
                    const glCanvas = global.glCanvas || null;
                    // Merge all layers, including WebGL2 if present
                    toMerge = glCanvas
                        ? [this.cvb, glCanvas, this.cvg, this.cvu]
                        : [this.cvb, this.cvg, this.cvu];
                    ctx.canvas.width = this.cv.width;
                    ctx.canvas.height = this.cv.height;
                },
                start: () => {
                    stop = false; // Reset flag
                    ctx.canvas.width = this.cv.width; // Set Width
                    ctx.canvas.height = this.cv.height; // Set Height
                    const anim = () => {
                        if (stop) {
                            return;
                        }
                        if (ctx.canvas.width !== this.cv.width || ctx.canvas.height !== this.cv.height) {
                            global.createMessage("Recorder stopped due to resize change. Saving file...", 5_000);
                            this.videoRecorder.stop();
                            this.videoRecorderCanvas.stop();
                            setTimeout(() => this.videoRecorder.download(), 200);
                        }
                        ctx.fillRect(0, 0, this.cv.width, this.cv.height);
                        toMerge.forEach((layer) => {
                            if (layer) {
                                ctx.drawImage(layer, 0, 0);
                            }
                        });
                        requestAnimationFrame(anim);
                    };
                    anim();
                },
                stop: () => {
                    stop = true;
                },
                getCanvas: () => canvas
            };
        };
        if (this.cv.captureStream && window.MediaRecorder) {
            if (this.videoRecorder) {
                switch (this.videoRecorder.state) {
                    case "inactive":
                        global.createMessage("Recorder started!", 2_000);
                        this.videoRecorderCanvas.start();
                        this.videoRecorder.start();
                        break;
                    case "recording":
                        global.createMessage("Recorder stopped! Saving file...", 5_000);
                        this.videoRecorder.stop();
                        this.videoRecorderCanvas.stop();
                        setTimeout(() => this.videoRecorder.download(), 200);
                }
            } else {
                this.videoRecorderCanvas = AdvancedCanvasCapturer();
                this.videoRecorderCanvas.init();
                this.videoRecorderCanvas.start();
                this.videoRecorder = new AdvancedRecorder(this.videoRecorderCanvas.getCanvas(), 60);
                global.createMessage("Recorder started!", 2_000);
                this.videoRecorder.start();
            }
        }
    }

    screenshot() {
        const AdvancedCanvasCapturer = () => {
            const canvas = this.cvb.cloneNode();
            const ctx = canvas.getContext("2d");
            let toMerge = [];
            return {
                init: () => {
                    const glCanvas = global.glCanvas || null;
                    // Merge all layers, including WebGL2 if present
                    toMerge = glCanvas
                        ? [this.cvb, glCanvas, this.cvg, this.cvu]
                        : [this.cvb, this.cvg, this.cvu];
                    ctx.canvas.width = this.cv.width;
                    ctx.canvas.height = this.cv.height;
                },
                capture: () => {
                    ctx.canvas.width = this.cv.width; // Set Width
                    ctx.canvas.height = this.cv.height; // Set Height
                    ctx.fillStyle = "#FFFFFF";
                    ctx.fillRect(0, 0, this.cv.width, this.cv.height);
                    toMerge.forEach((layer) => {
                        if (layer) {
                            ctx.drawImage(layer, 0, 0);
                        }
                    });

                },
                getCanvas: () => canvas
            };
        };
        if (this.screenshotCanvas) {
            this.screenshotCanvas.capture();
        } else {
            this.screenshotCanvas = AdvancedCanvasCapturer();
            this.screenshotCanvas.init();
            this.screenshotCanvas.capture();
        }
        const cv = this.screenshotCanvas.getCanvas();
        const save = () => {
            var x = cv.toDataURL();
            var k = atob(x.split(",")[1]);
            x = x.split(",")[0].split(":")[1].split(";")[0];
            const p = new Uint8Array(k.length);
            for (let a = 0; a < k.length; a++) {
                p[a] = k.charCodeAt(a);
            }
            const q = URL.createObjectURL(new Blob([p], { type: x }));
            const w = document.createElement("a");
            w.style.display = "none";
            w.setAttribute("download", "image.png");
            w.setAttribute("href", q);
            document.body.appendChild(w);
            setTimeout(() => {
                URL.revokeObjectURL(q);
                document.body.removeChild(w);
            }, 100);
            w.click();
            //global.createMessage("Saving screenshot...", 3_000);
        };
        if (localStorage.getItem("optCopyScreenshotsChecked") === "true" && navigator.clipboard && window.ClipboardItem) {
            cv.toBlob((blob) => {
                if (!blob) {
                    save();
                    return;
                }
                navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
                    .then(() => global.createMessage("Screenshot copied to clipboard!", 3_000))
                    .catch(() => save());
            }, "image/png");
            return;
        }
        save();
    }

    // Touchscreen Controls
    touchStart(e) {
        e.preventDefault();
        if (global.died && global.readyToRespawn && !global.cannotRespawn) {
            this.respawn();
            global.resetTarget();
        } else {
            for (const touch of e.changedTouches) {
                const mpos = {
                    x: touch.clientX * global.ratio,
                    y: touch.clientY * global.ratio
                };
                const id = touch.identifier;
                // Sandbox mobile keys has priority over ui while its open
                const operatorKeyIndex = global.clickables.operatorKeys.check(mpos);
                if (operatorKeyIndex !== -1) {
                    const heldKey = this.handleOperatorKeyboardTouch(operatorKeyIndex);
                    if (heldKey) {
                        if (!this.operatorKeyTouches) {
                            this.operatorKeyTouches = {};
                        }
                        this.operatorKeyTouches[id] = heldKey;
                    }
                    continue;
                }
                const buttonIndex = global.clickables.mobileButtons.check(mpos);
                if (buttonIndex !== -1) {
                    switch (buttonIndex) {
                        case 0:
                            global.clickables.mobileButtons.active = !global.clickables.mobileButtons.active;
                            break;
                        case 1:
                            if (global.clickables.mobileButtons.active) {
                                global.clickables.mobileButtons.altFire = !global.clickables.mobileButtons.altFire;
                                if (!global.clickables.mobileButtons.altFire) {
                                    this.socket.cmd.set(6, false);
                                }
                            } else if (global.isInverted) {
                                global.isInverted = false;
                                this.socket.cmd.set(6, false);
                            } else {
                                global.isInverted = true;
                                this.socket.cmd.set(6, true);
                            }
                            break;
                        case 2:
                            if (!document.fullscreenElement) {
                                var d = document.body;
                                d.requestFullscreen
                                    ? d.requestFullscreen()
                                    : d.msRequestFullscreen
                                        ? d.msRequestFullscreen()
                                        : d.mozRequestFullScreen
                                            ? d.mozRequestFullScreen()
                                            : d.webkitRequestFullscreen && d.webkitRequestFullscreen();
                            } else {
                                document.exitFullscreen();
                            }
                            break;
                        case 3:
                            this.socket.talk(PACKETS.TOGGLE, 1, true);
                            break;
                        case 4:
                            this.toggleReverse();
                            break;
                        case 5:
                            this.socket.talk(PACKETS.SELF_DESTRUCT);
                            break;
                        case 6:
                            global.autoSpin = !global.autoSpin;
                            this.socket.talk(PACKETS.TOGGLE, 0, true);
                            break;
                        case 7:
                            this.socket.talk(PACKETS.TOGGLE, 2, true);
                            break;
                        case 8:
                            this.socket.talk(PACKETS.LEVEL_UP);
                            break;
                        case 9:
                            this.socket.talk(PACKETS.ABILITY);
                            break;
                        case 10:
                            this.socket.talk(PACKETS.SPECIAL_KEY, "KEY_SPECIAL_PRESET_2");
                            break;
                        case 11:
                            if (global.gameStart && !global.died && !global.disconnected) {
                                this.spawnChatInput();
                                break;
                            }
                            break;
                        default:
                            throw new Error("Unknown button index.");
                    }
                } else {
                    const statIndex = global.clickables.stat.check(mpos);
                    const exitGame = global.clickables.exitGame.check(mpos);
                    const reconnectCheck = global.clickables.reconnect.check(mpos);
                    if (reconnectCheck !== -1) {
                        if (global.disconnected) {
                            global.reconnect();
                        }
                    } else if (exitGame !== -1) {
                        if (global.disconnected || global.died) {
                            global.exit();
                        }
                    } else if (statIndex !== -1) {
                        this.socket.talk(PACKETS.SKILL, statIndex, -1);
                    } else if (global.clickables.skipUpgrades.check(mpos) !== -1) {
                        global.clearUpgrades();
                    } else {
                        const upgradeIndex = global.clickables.upgrade.check(mpos);
                        if (upgradeIndex !== -1 && !global.died) {
                            this.socket.talk(PACKETS.UPGRADE, upgradeIndex, parseInt(gui.upgrades[upgradeIndex][0]));
                        } else {
                            const onLeft = mpos.x < this.cv.width / 2;
                            if (this.movementTouch === null && onLeft) {
                                this.movementTouch = id;
                            } else if (this.controlTouch === null && !onLeft) {
                                this.controlTouch = id;
                                this.socket.cmd.set(4, true);
                            }
                        }
                    }
                }
            }
            this.touchMove(e);
        }
    }

    touchMove(e) {
        e.preventDefault();
        for (const touch of e.changedTouches) {
            const mpos = {
                x: touch.clientX * global.ratio,
                y: touch.clientY * global.ratio
            };
            const id = touch.identifier;

            if (this.movementTouch === id) {
                const ratio = global.canvas.height / global.screenHeight / global.ratio;
                const radius = Math.min(
                    global.screenWidth * 0.6,
                    global.screenHeight * 0.12
                );
                const cx = (mpos.x - this.cv.width / 6) / ratio / 2;
                const cy = (mpos.y - (this.cv.height * 2) / 3) / ratio / 2;
                let touchX = cx;
                let touchY = cy;
                const r = Math.sqrt(cx ** 2 + cy ** 2);
                const angle = Math.atan2(cy, cx);
                if (r > radius) {
                    touchX = Math.cos(angle) * radius;
                    touchY = Math.sin(angle) * radius;
                }
                this.movementTouchPos = { x: touchX, y: touchY };
                let x = mpos.x - this.cv.width / 6;
                let y = mpos.y - (this.cv.height * 2) / 3;
                const norm = Math.sqrt(x * x + y * y);
                x /= norm;
                y /= norm;
                const amount = 0.38268323650898;
                if (y < -amount !== this.movementTop) {
                    this.socket.cmd.set(0, (this.movementTop = y < -amount));
                }
                if (y > amount !== this.movementBottom) {
                    this.socket.cmd.set(1, (this.movementBottom = y > amount));
                }
                if (x < -amount !== this.movementLeft) {
                    this.socket.cmd.set(2, (this.movementLeft = x < -amount));
                }
                if (x > amount !== this.movementRight) {
                    this.socket.cmd.set(3, (this.movementRight = x > amount));
                }
            } else if (this.controlTouch === id) {
                global.mobileStatus.showCrosshair = true;
                const ratio = global.canvas.height / global.screenHeight / global.ratio;
                let radius = Math.min(
                    global.mobileStatus.useBigJoysticks ? global.screenWidth * 0.8 : global.screenWidth * 0.6,
                    global.mobileStatus.useBigJoysticks ? global.screenHeight * 0.16 : global.screenHeight * 0.12
                );
                let cx = (mpos.x - (this.cv.width * 5) / 6) / ratio / 2;
                let cy = (mpos.y - (this.cv.height * 2) / 3) / ratio / 2;
                let touchX = cx;
                let touchY = cy;
                const r = Math.sqrt(cx ** 2 + cy ** 2);
                const angle = Math.atan2(cy, cx);
                if (r > radius) {
                    touchX = Math.cos(angle) * radius;
                    touchY = Math.sin(angle) * radius;
                }
                this.controlTouchPos = { x: touchX, y: touchY };
                radius = Math.min(
                    global.screenWidth * 0.12 / ratio,
                    global.screenHeight * 0.24 / ratio
                );
                if (!this.spinLock) {
                    if (cx < -radius) {
                        cx = -radius;
                    } else if (cx > radius) {
                        cx = radius;
                    }
                    if (cy < -radius) {
                        cy = -radius;
                    } else if (cy > radius) {
                        cy = radius;
                    }
                    this.target.x = ((cx / radius) * global.screenWidth) / 2;
                    this.target.y = ((cy / radius) * global.screenHeight) / 2;
                }
            }
        }
        global.mouse = this.target;
    }

    touchEnd(e) {
        e.preventDefault();
        for (const touch of e.changedTouches) {
            const id = touch.identifier;
            if (this.operatorKeyTouches && this.operatorKeyTouches[id]) {
                global.handleOperatorKeyUp(this.operatorKeyTouches[id]);
                delete this.operatorKeyTouches[id];
            }
            if (this.movementTouch === id) {
                this.movementTouch = null;
                this.movementTouchPos = { x: 0, y: 0 };
                if (this.movementTop) {
                    this.socket.cmd.set(0, (this.movementTop = false));
                }
                if (this.movementBottom) {
                    this.socket.cmd.set(1, (this.movementBottom = false));
                }
                if (this.movementLeft) {
                    this.socket.cmd.set(2, (this.movementLeft = false));
                }
                if (this.movementRight) {
                    this.socket.cmd.set(3, (this.movementRight = false));
                }
            } else if (this.controlTouch === id) {
                this.controlTouch = null;
                this.controlTouchPos = { x: 0, y: 0 };
                this.socket.cmd.set(4, false);
                global.mobileStatus.showCrosshair = false;
            }
        }
    }

    handleOperatorKeyboardTouch(index) {
        if (index === 0) {
            global.operatorKeyboard.open = !global.operatorKeyboard.open;
            if (!global.operatorKeyboard.open) {
                global.operatorKeyboard.prefix = null;
            }
            return null;
        }
        let flatIndex = index - 1;
        for (const row of global.operatorKeyboardRows) {
            if (flatIndex < row.length) {
                const key = row[flatIndex];
                const isHeld = global.handleOperatorKeyDown(key);
                return isHeld ? key : null;
            }
            flatIndex -= row.length;
        }
        return null;
    }

    // Controller Controls
    runGamepad() {
        const sendHelp = () => {
            const helpLines = [
                "Control help menu:",
                "Options button = Help Menu",
                "RT / R2 = Fire",
                "LT / L2 = Alt Fire",
                "Left Joystick: Move Body",
                "Right Joystick: Move Face",
                "A / X = Autofire",
                "B / O = Autospin",
                "X / ■ = Override",
                "Y / ▲ = Take Control"
            ];
            global.createMessage(helpLines.join("\n"), 15_000);
        };
        const gamepadControls = {
            A: 0,
            B: 0,
            X: 0,
            Y: 0,
            help: 0
        };
        global.gamepadMode = true;
        global.player.target = this.target;
        this.gamepadInterval = setInterval(() => {
            const gamepads = navigator.getGamepads().find((x) => x !== null);
            if (gamepads) {
                this.gamepad = gamepads;
            } else {
                this.gamepad = undefined;
            }
            if (this.gamepad) {
                let angle = (p) => (p < this.gamepad.axes.length ? this.gamepad.axes[p] : 0);
                const target = this.gamepad.axes.slice(0, 2).map((x) => Math.round(x));
                var h = angle(2);
                angle = angle(3);
                if (0.01 < h * h + angle * angle) {
                    const p = 0.6 * Math.max(global.screenWidth, global.screenHeight);
                    this.target.x = (h * p);
                    this.target.y = (angle * p);
                    global.mobileStatus.showCrosshair = true;
                } else {
                    global.mobileStatus.showCrosshair = false;
                }
                /*for (let i = 0; i < this.gamepad.buttons.length; i++) { // If you want to add a button, uncomment this and get the array number.
                    let info = this.gamepad.buttons[i];
                    if (info.pressed) {
                        let debugLine = [
                            "(DEBUG)",
                            `Array number: ${i}`,
                        ];
                        global.createMessage(debugLine.join("\n"), 5_000);
                    }
                }*/
                // Button presses
                if (this.gamepad.buttons[0].pressed) {
                    gamepadControls.A++;
                } else {
                    gamepadControls.A = 0;
                }
                if (this.gamepad.buttons[1].pressed) {
                    gamepadControls.B++;
                } else {
                    gamepadControls.B = 0;
                }
                if (this.gamepad.buttons[2].pressed) {
                    gamepadControls.X++;
                } else {
                    gamepadControls.X = 0;
                }
                if (this.gamepad.buttons[3].pressed) {
                    gamepadControls.Y++;
                } else {
                    gamepadControls.Y = 0;
                }
                if (this.gamepad.buttons[9].pressed) {
                    gamepadControls.help++;
                } else {
                    gamepadControls.help = 0;
                }
                if (gamepadControls.A === 1) {
                    this.socket.talk(PACKETS.TOGGLE, 1, true);
                }

                if (gamepadControls.B === 1) {
                    global.autoSpin = !global.autoSpin;
                    this.socket.talk(PACKETS.TOGGLE, 0, true);
                }

                if (gamepadControls.X === 1) {
                    this.socket.talk(PACKETS.TOGGLE, 2, true);
                }

                if (gamepadControls.Y === 1) {
                    this.socket.talk(PACKETS.ABILITY);
                }

                if (gamepadControls.help === 1) {
                    sendHelp();
                }
                // Shoot
                if (!this.gamepad.buttons[7].pressed) {
                    this.socket.cmd.set(4, false);
                } else if (global.died && global.readyToRespawn && !global.cannotRespawn) {
                    this.socket.talk(
                        PACKETS.SPAWN_REQUEST,
                        global.playerName,
                        0,
                        config.game.autoLevelUp ? 1 : 0
                    );
                    global.died = false;
                } else {
                    this.socket.cmd.set(4, true);
                }
                // Alt shoot
                this.socket.cmd.set(6, this.gamepad.buttons[6].pressed);
                // Move body
                const cx = 0;
                const cy = 0;
                const ex = target[0];
                const ey = target[1];
                if (ex > cx) {
                    this.socket.cmd.set(2, false);
                    this.socket.cmd.set(3, true);
                } else if (ex < cx) {
                    this.socket.cmd.set(2, true);
                    this.socket.cmd.set(3, false);
                } else {
                    this.socket.cmd.set(2, false);
                    this.socket.cmd.set(3, false);
                }

                if (ey > cy) {
                    this.socket.cmd.set(0, false);
                    this.socket.cmd.set(1, true);
                } else if (ey < cy) {
                    this.socket.cmd.set(0, true);
                    this.socket.cmd.set(1, false);
                } else {
                    this.socket.cmd.set(0, false);
                    this.socket.cmd.set(1, false);
                }
            }
        }, 10);
        global.createMessage("Gamepad mode initalized and ready to use.");
        sendHelp();
    }

    stopGamepad() {
        clearInterval(this.gamepadInterval);
        this.gamepad = undefined;
        global.gamepadMode = false;
        this.socket.cmd.set(0, false);
        this.socket.cmd.set(1, false);
        this.socket.cmd.set(2, false);
        this.socket.cmd.set(3, false);
        this.socket.cmd.set(4, false);
        this.socket.cmd.set(6, false);
    }
}
export { Canvas };
