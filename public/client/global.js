import { util } from "./util.js";
import { missingTextureSrc } from "./missingTexture.js";
import { PACKETS } from "./protocol.js";

const missingno = {
    index: -1,
    name: "MissingNo.",
    x: 0,
    y: 0,
    color: "mirror 0 1 0 true",
    strokeWidth: 1,
    upgradeColor: null,
    glow: {
        radius: null,
        color: null,
        alpha: 1,
        recursion: 1
    },
    borderless: false,
    drawFill: true,
    shape: `image=${missingTextureSrc}`,
    imageInterpolation: "bilinear",
    size: 12,
    realSize: 12,
    facing: 0,
    position: {
        axis: 2,
        middle: {
            x: 0,
            y: 0
        }
    },
    statnames: {
        body_damage: "???",
        max_health: "???",
        bullet_speed: "???",
        bullet_health: "???",
        bullet_pen: "???",
        bullet_damage: "???",
        reload: "???",
        move_speed: "???",
        shield_regen: "???",
        shield_cap: "???"
    },
    rerootUpgradeTree: "basic", // todo: find a way to make this automatically change to Config.spawn_class without bricking everything
    className: "MissingNo.",
    upgrades: [],
    guns: [],
    turrets: [],
    props: []
};
function Clickable() {
    const region = {
        x: 0,
        y: 0,
        w: 0,
        h: 0
    };
    let active = false;
    return {
        set: (x, y, w, h) => {
            region.x = x * global.ratio;
            region.y = y * global.ratio;
            region.w = w * global.ratio;
            region.h = h * global.ratio;
            active = true;
        },
        check: (target) => {
            const dx = Math.round(target.x - region.x);
            const dy = Math.round(target.y - region.y);
            return active && dx >= 0 && dy >= 0 && dx <= region.w && dy <= region.h;
        },
        hide: () => {
            active = false;
        }
    };
}
const Region = (size) => {
    // Define the region
    const data = [];
    for (let i = 0; i < size; i++) {
        data.push(Clickable());
    }
    // Return the region methods
    return {
        place: (index, ...a) => {
            if (index >= data.length) {
                console.log(index);
                console.log(data);
                throw new Error("Trying to reference a clickable outside a region!");
            }
            data[index].set(...a);
        },
        hide: () => {
            for (const region of data) {
                region.hide();
            }
        },
        check: (x) => data.findIndex((r) => r.check(x))
    };
};

let gameDraw;

// runs whatever a tapped sandbox key buttons key is supposed to do
// this is the touch version of what canvas.js doing for a keyboard
// also the need to hold anything down; a prefix key (A or S) itself
// then whichever key gets tapped next is sent together with it in one packet
// and also dont remove socket.talk op thing it breaks
function handleOperatorKeyDown(key) {
    const prefix = global.operatorKeyboard.prefix;
    if (key.prefix) {
        // tapping the same prefix twice just cancels it otherwise arm it
        global.operatorKeyboard.prefix = prefix === key.prefix ? null : key.prefix;
        return false;
    }
    if (prefix) {
        const prefixCode = prefix === "attribute" ? "KEY_SPECIAL_ATTRIBUTE" : "KEY_SPECIAL_SKILL";
        const comboCode = key[prefix];
        if (comboCode) {
            global.canvas.socket.talk(PACKETS.SPECIAL_KEY, prefixCode, comboCode);
        }
        global.operatorKeyboard.prefix = null; // one shoting it is like tapping shift once
        return false;
    }
    if (key.code) {
        global.canvas.socket.talk(PACKETS.SPECIAL_KEY, key.code);
        return true;
    }
    return false;
}

function handleOperatorKeyUp(key) {
    if (key.code) {
        global.canvas.socket.talk(PACKETS.SPECIAL_KEY, `-${key.code}`);
    }
}

// Keys and other mathematical constants.
const global = {
    // Main Controls
    KEY_PRIMARY: "Space",
    KEY_SECONDARY: "ShiftLeft",
    KEY_TERTIARY: "KeyX",
    KEY_SCOPE: "KeyV",

    KEY_PRIMARY_MOUSE: -1,
    KEY_SECONDARY_MOUSE: -1,
    KEY_TERTIARY_MOUSE: -1,
    KEY_SCOPE_MOUSE: -1,

    KEY_UP: "KeyW",
    KEY_LEFT: "KeyA",
    KEY_DOWN: "KeyS",
    KEY_RIGHT: "KeyD",

    KEY_UP_ARROW: "ArrowUp",
    KEY_LEFT_ARROW: "ArrowLeft",
    KEY_DOWN_ARROW: "ArrowDown",
    KEY_RIGHT_ARROW: "ArrowRight",

    // Additional Keybinds
    KEY_AUTO_FIRE: "KeyE",
    KEY_AUTO_ALT: "KeyH",
    KEY_AUTO_SPIN: "KeyC",
    KEY_SPIN_LOCK: "KeyJ",
    KEY_OVERRIDE: "KeyR",
    KEY_REVERSE_TANK: "KeyN",
    KEY_ALT_CONTROLS: "KeyB",
    KEY_SPECIAL: "Backquote",
    KEY_ABILITY: "KeyF",
    KEY_LEVEL_UP: -1,
    KEY_PAUSE: "KeyP",
    KEY_SELF_DESTRUCT: "KeyO",
    KEY_MAP_OVERVIEW: "KeyG",
    KEY_HOLD_INPUT: "KeyH",

    KEY_UPGRADE_1: "Digit1",
    KEY_UPGRADE_2: "Digit2",
    KEY_UPGRADE_3: "Digit3",
    KEY_UPGRADE_4: "Digit4",
    KEY_UPGRADE_5: "Digit5",
    KEY_UPGRADE_6: "Digit6",
    KEY_UPGRADE_7: "Digit7",
    KEY_UPGRADE_8: "Digit8",
    KEY_UPGRADE_9: "Digit9",
    KEY_UPGRADE_10: "Digit0",
    KEY_UPGRADE_CLASS: "KeyY",
    KEY_SKILL_MAX: "KeyM",
    KEY_SKILL_LOAD: "KeyQ",
    KEY_SKILL_SAVE: "KeyI",

    KEY_PING: "KeyL",
    KEY_CLASS_TREE: "KeyT",
    KEY_SCREENSHOT: "F2",
    KEY_RECORD: "F3",

    // Alternate Controls
    KEY_PRIMARY_ALT: "ShiftLeft",
    KEY_SECONDARY_ALT: "Space",
    KEY_TERTIARY_ALT: "KeyX",
    KEY_SCOPE_ALT: "KeyV",

    KEY_PRIMARY_MOUSE_ALT: -1,
    KEY_SECONDARY_MOUSE_ALT: -1,
    KEY_TERTIARY_MOUSE_ALT: -1,
    KEY_SCOPE_MOUSE_ALT: -1,

    KEY_UP_ALT: "KeyW",
    KEY_LEFT_ALT: "KeyA",
    KEY_DOWN_ALT: "KeyS",
    KEY_RIGHT_ALT: "KeyD",

    KEY_UP_ARROW_ALT: "ArrowUp",
    KEY_LEFT_ARROW_ALT: "ArrowLeft",
    KEY_DOWN_ARROW_ALT: "ArrowDown",
    KEY_RIGHT_ARROW_ALT: "ArrowRight",

    // Sandbox Keybinds
    KEY_SPECIAL_HELP: "Slash",
    KEY_SPECIAL_HELP_ALT: "F1",

    KEY_SPECIAL_PRESET_1: "Digit1",
    KEY_SPECIAL_PRESET_2: "Digit2",
    KEY_SPECIAL_PRESET_3: "Digit3",
    KEY_SPECIAL_PRESET_4: "Digit4",
    KEY_SPECIAL_BASIC: "KeyQ",

    KEY_SPECIAL_TELEPORT: "KeyE",
    KEY_SPECIAL_KILL: "KeyK",
    KEY_SPECIAL_WHIRLPOOL: "KeyW",
    KEY_SPECIAL_DRAG: "KeyD",
    KEY_SPECIAL_COLOR: "KeyC",

    KEY_SPECIAL_WALL: "KeyX",
    KEY_SPECIAL_WALL_TYPE: "KeyZ",

    KEY_SPECIAL_VANISH: "KeyV",
    KEY_SPECIAL_INVINCIBLE: "KeyI",

    KEY_SPECIAL_TEAM: "KeyT",
    KEY_SPECIAL_TEAM_INVITE: "KeyY",

    KEY_SPECIAL_HEAL: "KeyH",

    KEY_SPECIAL_SKILL: "KeyS",
    KEY_SPECIAL_SKILL_RESET: "KeyR",
    KEY_SPECIAL_SKILL_CLEAR: "KeyC",
    KEY_SPECIAL_SKILL_MAX: "KeyM",
    KEY_SPECIAL_SKILL_REMOVE: "KeyD",
    KEY_SPECIAL_SKILL_ADD: "KeyF",
    KEY_SPECIAL_SKILL_CAP_REMOVE: "KeyG",
    KEY_SPECIAL_SKILL_CAP_ADD: "KeyH",

    KEY_SPECIAL_DATA: "KeyG",
    KEY_SPECIAL_LEVEL_UP: "KeyN",
    KEY_SPECIAL_POLICE: "KeyP",
    KEY_SPECIAL_BLAST: "KeyB",
    KEY_SPECIAL_POLYGON: "KeyF",

    KEY_SPECIAL_ATTRIBUTE: "KeyA",
    KEY_SPECIAL_ATTRIBUTE_MINIMAP_TEAM: "KeyT",
    KEY_SPECIAL_ATTRIBUTE_MINIMAP_HIDE: "KeyM",
    KEY_SPECIAL_ATTRIBUTE_LEADERBOARD: "KeyL",
    KEY_SPECIAL_ATTRIBUTE_RELOAD: "KeyC",
    KEY_SPECIAL_ATTRIBUTE_RECOIL: "KeyR",
    KEY_SPECIAL_ATTRIBUTE_ARENA_EDGE: "KeyO",
    KEY_SPECIAL_ATTRIBUTE_WALL: "KeyW",
    KEY_SPECIAL_ATTRIBUTE_SCORE: "KeyS",

    KEY_SPECIAL_BAN: "KeyO",

    KEY_SPECIAL_ZOOM_OUT: "Minus",
    KEY_SPECIAL_ZOOM_IN: "Equal",
    KEY_SPECIAL_ZOOM_CLEAR: "Digit0",

    KEY_SPECIAL_SMALLER: "Comma",
    KEY_SPECIAL_BIGGER: "Period",

    KEY_SPECIAL_PROMOTE: "Semicolon",
    KEY_SPECIAL_DEMOTE: "Quote",

    KEY_ABILITIES: ["KEY_SPECIAL_ATTRIBUTE", "KEY_SPECIAL_SKILL"],

    // THIS layout of the mobile sandbox cmd keys, i tried to out like a real keyboard so it
    // lines up with the "`" + key" operator commands from server/keyCommands.js
    // "attribute" and "skill" are the code sent alongside KEY_SPECIAL_ATTRIBUTE or
    // KEY_SPECIAL_SKILL once that prefix key has been armed idk also see the handleOperatorKey below

    // note from tgs - why isnt this just defined automatically
    operatorKeyboardRows: [
        [
            { label: "1", code: "KEY_SPECIAL_PRESET_1" },
            { label: "2", code: "KEY_SPECIAL_PRESET_2" },
            { label: "3", code: "KEY_SPECIAL_PRESET_3" },
            { label: "4", code: "KEY_SPECIAL_PRESET_4" },
            { label: "5" },
            { label: "6" },
            { label: "7" },
            { label: "8" },
            { label: "9" },
            { label: "0", code: "KEY_SPECIAL_ZOOM_CLEAR" },
            { label: "-", code: "KEY_SPECIAL_ZOOM_OUT" },
            { label: "+", code: "KEY_SPECIAL_ZOOM_IN" }
        ],
        [
            { label: "Q", code: "KEY_SPECIAL_BASIC" },
            { label: "W", code: "KEY_SPECIAL_WHIRLPOOL", attribute: "KEY_SPECIAL_ATTRIBUTE_WALL" },
            { label: "E", code: "KEY_SPECIAL_TELEPORT" },
            { label: "R", attribute: "KEY_SPECIAL_ATTRIBUTE_RECOIL", skill: "KEY_SPECIAL_SKILL_RESET" },
            { label: "T", code: "KEY_SPECIAL_TEAM", attribute: "KEY_SPECIAL_ATTRIBUTE_MINIMAP_TEAM" },
            { label: "Y", code: "KEY_SPECIAL_TEAM_INVITE" },
            { label: "U" },
            { label: "I", code: "KEY_SPECIAL_INVINCIBLE" },
            { label: "O", code: "KEY_SPECIAL_BAN", attribute: "KEY_SPECIAL_ATTRIBUTE_ARENA_EDGE" },
            { label: "P" }
        ],
        [
            { label: "A", code: "KEY_SPECIAL_ATTRIBUTE", prefix: "attribute" },
            { label: "S", code: "KEY_SPECIAL_SKILL", prefix: "skill", attribute: "KEY_SPECIAL_ATTRIBUTE_SCORE" },
            { label: "D", code: "KEY_SPECIAL_DRAG", skill: "KEY_SPECIAL_SKILL_REMOVE" },
            { label: "F", skill: "KEY_SPECIAL_SKILL_ADD" },
            { label: "G", code: "KEY_SPECIAL_DATA", skill: "KEY_SPECIAL_SKILL_CAP_REMOVE" },
            { label: "H", code: "KEY_SPECIAL_HEAL", skill: "KEY_SPECIAL_SKILL_CAP_ADD" },
            { label: "J" },
            { label: "K", code: "KEY_SPECIAL_KILL" },
            { label: "L", attribute: "KEY_SPECIAL_ATTRIBUTE_LEADERBOARD" },
            { label: ";", code: "KEY_SPECIAL_PROMOTE" },
            { label: "'", code: "KEY_SPECIAL_DEMOTE" }
        ],
        [
            { label: "Z", code: "KEY_SPECIAL_WALL_TYPE" },
            { label: "X", code: "KEY_SPECIAL_WALL" },
            { label: "C", code: "KEY_SPECIAL_COLOR", attribute: "KEY_SPECIAL_ATTRIBUTE_RELOAD", skill: "KEY_SPECIAL_SKILL_CLEAR" },
            { label: "V", code: "KEY_SPECIAL_VANISH" },
            { label: "B", code: "KEY_SPECIAL_BLAST" },
            { label: "N", code: "KEY_SPECIAL_LEVEL_UP" },
            { label: "M", attribute: "KEY_SPECIAL_ATTRIBUTE_MINIMAP_HIDE", skill: "KEY_SPECIAL_SKILL_MAX" },
            { label: ",", code: "KEY_SPECIAL_SMALLER" },
            { label: ".", code: "KEY_SPECIAL_BIGGER" },
            { label: "?", code: "KEY_SPECIAL_HELP", attribute: "KEY_SPECIAL_HELP", skill: "KEY_SPECIAL_HELP" }
        ]
    ],

    // runs whatever a tapped sandbox key buttons key is supposed to do
    // this is the touch version of what canvas.js doing for a keyboard
    // also the need to hold anything down; a prefix key (A or S) itself
    // then whichever key gets tapped next is sent together with it in one packet
    // and also dont remove socket.talk op thing it breaks
    handleOperatorKeyDown,
    handleOperatorKeyUp,
    showTree: false,
    scrollX: 0,
    realScrollX: 0,

    // Canvas
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
    gameWidth: 0,
    gameHeight: 0,
    xoffset: -0,
    yoffset: -0,
    gameLoading: false,
    gameStart: false,
    gameConnecting: false,
    gameUpdate: false,
    disconnected: false,
    deathTimestamp: 0,
    disconnectTimestamp: 0,
    autoSpin: false,
    syncingWithTank: false,
    respawnTimeout: false,
    readyToRespawn: false,
    showDebug: false,
    showLagGraph: true,
    showOverview: false,
    died: false,
    kicked: false,
    continuity: false,
    glCanvas: null,
    showChat: 0,
    generateTankTree: false,
    specialPressed: false,
    specialKeysPressed: [],
    backgroundColor: "#F2FBFF",
    lineColor: "#000000",
    nameColor: "#FFFFFF",
    message: "",
    player: {},
    messages: [],
    mockups: [],
    missingno: [missingno],
    roomSetup: [],
    entities: [],
    cached: {},
    updateTimes: 0,
    pullUpgradeMenu: false,
    pullSkillBar: false,
    clickables: {
        stat: Region(10),
        upgrade: Region(100),
        clicked: false,
        hover: Region(1),
        skipUpgrades: Region(1),
        mobileButtons: Region(20),
        operatorKeys: Region(50), // the "`" toggle button and every key in the sandbox keyboard
        exitGame: Region(1),
        deathRespawn: Region(1),
        copySaveCode: Region(1),
        closeSaveCode: Region(1),
        reconnect: Region(1),
        classTreeZoomOut: Region(2),
        classTreeZoomIn: Region(2),
        classTreeClose: Region(1),
        // Daily tanks buttons
        dailyTankUpgrade: Clickable(),
        dailyTankAd: Clickable(),
        dailyTankCloseAd: Clickable(),
        optionsMenu: {
            switchButton: Region(2),
            toggleBoxes: Region(100),
            HoverBoxes: Region(100),
            optionBoxes: Region(50),
            mainMenuIdle: Clickable()
        }
    },
    dailyTankAd: {
        render: undefined,
        closeable: false,
        renderUI: false,
        readyToRender: false,
        isVideo: false,
        width: 1204,
        height: 670,
        exit: () => {
            try {
                global.dailyTankAd.render.pause();
            } catch { /* empty */ }
            global.dailyTankAd.renderUI = false;
            global.dailyTankAd.readyToRender = false;
            global.dailyTankAd.closeable = false;
            global.dailyTankAd.videoBar = undefined;
            global.dailyTankAd.closebtnAnim = undefined;
            global.dailyTankAd.width = global.dailyTankAd.orginWidth;
            global.dailyTankAd.height = global.dailyTankAd.orginHeight;
            global.dailyTankAd.render = undefined;
        }
    },
    statHover: false,
    skillClickLevel: 0,
    upgradeHover: false,
    statMaxing: false,
    skillSavePressed: false,
    skillLoadPressed: false,
    metrics: {
        latency: [],
        lag: 0,
        rendertime: 0,
        rendertimes: 1,
        rendertime_color: "not found",
        updatetime: 0,
        lastlag: 0,
        lastrender: 0,
        rendergap: 0,
        lastuplink: 0,
        lastPacketTime: 0,
        mspt: 0,
        fpsCalcTime: 0
    },
    advanced: {
        arenaShape: "rect",
        roundArena: false,
        blackout: {
            active: false,
            color: "#000000"
        }
    },
    bandwidth: {
        currentHa: 0,
        currentFa: 0,
        finalHa: 0,
        finalFa: 0,
        totalHa: 0,
        totalFa: 0
    },
    mobileStatus: {
        enableCrosshair: false,
        showCrosshair: false,
        useBigJoysticks: false,
        showJoysticks: false
    },
    hasOperator: false, // operator telling
    // State for the mobile sandbox buttonss
    operatorKeyboard: {
        open: false,
        prefix: null
    },
    GUIStatus: {
        renderLeaderboard: false,
        renderUpgrades: false,
        renderMinimap: false,
        renderhealth: false,
        renderPlayerNames: false,
        renderPlayerScores: false,
        renderChatMessages: true,
        renderPlayerBars: false,
        renderPlayerKillbar: true,
        minimapReducedInfo: false,
        fullHDMode: false
    },
    serverStats: {
        players: "?",
        mspt: "?",
        mspt_color: "not found",
        lag_color: "not found",
        serverGamemodeName: "Unknown"
    },
    renderingInfo: {
        entities: 0,
        turretEntities: 0,
        entitiesWithName: 0
    },
    lerp: (v, z, x) => {
        v = (x - v) / (z - v);
        return 0 >= v ? 0 : 1 <= v ? 1 : v * v * (3 - 2 * v);
    },
    refreshMonitorColoring: (e) => {
        gameDraw = e;
        global.serverStats.mspt_color = gameDraw.color.white;
        global.serverStats.lag_color = gameDraw.color.white;
        global.metrics.rendertime_color = gameDraw.color.white;
    },
    mouse: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    reverseTank: 1,
    fps: 60,
    serverStart: 0,
    screenSize: Math.min(1920, Math.max(window.innerWidth, 1280)),
    vscreenSize: 1920,
    vscreenSizey: 1080,
    timezoneLocation: new Date().getTimezoneOffset() / -60,
    ratio: window.devicePixelRatio,
    mockupLoading: { then: (cb) => cb() },
    treeScale: 1,
    chats: {},
    initPlayer: () => {
        if (!global.optionsMenu_Anim) {
            global.optionsMenu_Anim = {
                switchMenu_button: util.Smoothbar(0, 2, 3, 0.08, 0.025, true),
                optionsButtonProgress: util.Smoothbar(0, 2, 0.1, 0.08, 0.025, true),
                mainMenu: util.Smoothbar(-500, 2, 3, 0.08, 0.025, true),
                mainMenuHeight: util.Smoothbar(770, 2, 3, 0.08, 0.025, true),
                isOpened: false,
                tabClickables: Region(10),  // Pre-initialize for up to 10 tabs
                themeClickables: Region(100),
                activeTab: 0, // 0=Options, 1=Theme, 2=Keybinds, 3=Secret
                storageName: ["optionsCheckboxes", "?", "?", "optionsSecretCheckboxes"],
                tabs: [["Options", 770], ["Theme", 608], ["Keybinds", 838], ["Secrets", 730]],
                tabSlideAnim: util.Smoothbar(0, 0.3, 1.5, 0.03, 0.025, true),
                sliderMoving: false,
                currentOptionMenu: false
            };
        }
        const list = {
            // Set up the player
            id: -1,
            x: global.screenWidth / 2,
            y: global.screenHeight / 2,
            vx: 0,
            vy: 0,
            lastvx: 0,
            lastvy: 0,
            cx: {
                x: 0,
                animX: 0
            },
            cy: {
                y: 0,
                animY: 0
            },
            renderx: 0,
            rendery: 0,
            lastx: global.player.x,
            lasty: global.player.y,
            isScoping: false,
            isAiming: false,
            scopeSettle: 0,
            camX: 0,
            camY: 0,
            screenx: 0,
            screeny: 0,
            renderv: 2000,
            animv: new util.animBar(),
            slip: 0,
            view: 1,
            target: global.canvas.target,
            animX: new util.animBar(),
            animY: new util.animBar(),
            roomAnim: {
                x: new util.animBar(),
                y: new util.animBar()
            },
            name: "",
            lastUpdate: 0,
            time: 0,
            screenWidth: global.screenWidth,
            screenHeight: global.screenHeight,
            nameColor: "#FFFFFF"
        };
        list.animv.add(list.renderv);
        return list;
    },
    tankTree: (type) => {
        if (type === "open") {
            global.showTree = true;
            global.pullUpgradeMenu = true;
            global.pullSkillBar = true;
            global.socket.talk(PACKETS.TANK_TREE);
        } else if (type === "exit") {
            global.showTree = false;
            global.renderTankTree = false;
            global.pullUpgradeMenu = false;
            global.pullSkillBar = false;
            global.targetTreeScale = global.treeScale = 1;
            global.scrollVelocityY = global.scrollVelocityX = 0;
            global.classTreeDrag.isDragging = false;
            global.classTreeDrag.momentum = { x: 0, y: 0 };
            global.searchQuery = "";
            global.searchBarActive = false;
        }
    },
    exit: () => { // When exiting and going back to the menu, reset things.
        document.getElementById("startMenuWrapper").style.display = "block";
        clearInterval(global.socket.commandCycle);
        clearInterval(global.socketMotionCycle);
        global.socket.open = false;
        global.socket && global.socket.close();
        global.gameLoading = false;
        global.gameStart = false;
        global.gameUpdate = false;
        global.died = false;
        global.disconnected = false;
        global.readyToRespawn = false;
        if (global.respawnReadyTimeout) {
            clearTimeout(global.respawnReadyTimeout);
        }
        global.entities = [];
        global.roomSetup = [];
        global.messages = [];
        global.metrics.latency = [];
        global.chats = {};
        global.metrics.lastPacketTime = 0;
        global.time = 0;
        global.metrics.lag = 0;
        global.secondaryLoop = false;
        global.gameWidth = 0;
        global.gameHeight = 0;
        global.showOverview = false;
        global.canvas.mouseMoved = false;
        global.mockups = [];
        global.mobile && document.exitFullscreen();
        global.resetTarget();
        global.resetSocket();
        global.clearUpgrades(true);
        global.player = global.initPlayer();
        setTimeout(() => {
            document.getElementById("startMenuWrapper").style.top = "0px";
        }, 10);
    },
    reconnect: () => {
        global.player = global.initPlayer();
        global.gameLoading = false;
        global.gameStart = false;
        global.gameUpdate = false;
        global.died = false;
        global.disconnected = false;
        global.readyToRespawn = false;
        if (global.respawnReadyTimeout) {
            clearTimeout(global.respawnReadyTimeout);
        }
        global.gameConnecting = true;
        global.message = "";
        global.showOverview = false;
        global.entities = [];
        global.roomSetup = [];
        global.messages = [];
        global.metrics.latency = [];
        global.chats = {};
        global.metrics.lastPacketTime = 0;
        global.time = 0;
        global.metrics.lag = 0;
        global.secondaryLoop = false;
        global.mockups = [];
        global.canvas.mouseMoved = false;
        clearInterval(global.socketMotionCycle);
        global.resetTarget();
        global.clearUpgrades(true);
        global.resetSocket();
        global.startGame();
    }
};
export { global };
