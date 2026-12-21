import { global } from "./global.js";
import { translateServerMessage } from "./keybinds.js";

const controlHost = location.hostname === "localhost" ? "127.0.0.1" : location.hostname;
const config = {
    controlUrl: `${location.protocol}//${controlHost}:4000`,
    graphical: {
        borderChunk: 6,
        barChunk: 5,
        mininumBorderChunk: 0.5,
        deathBlurAmount: 3,
        slowerFOV: false,
        sharpEdges: false,
        curvyTraps: false,
        darkBorders: false,
        fancyAnimations: true,
        interpolation: false,
        lerpAnimations: true,
        smoothcamera: true,
        lowResolution: false,
        force169AspectRatio: false,
        oldUIStyle: false,
        renderSkins: true,
        renderOldNest: false,
        colors: "normal",
        pointy: true,
        showGrid: true,
        hexaGrid: true,
        gridDrawSize: 1,
        fontSizeBoost: 1.4,
        fontStrokeRatio: 4.75,
        neon: false,
        threeDimensional: false,
        wireframes: false,
        alphaLarge: false,
        debugHitboxes: false,
        backgroundImage: false,
        backgroundImageUrl: "",
        coloredHealthbars: false,
        separatedHealthbars: false,
        shakeProperties: {
            CameraShake: {
                shakeStartTime: -1,
                shakeDuration: -1,
                shakeAmount: -1,
                keepShake: false,
            },
            UIShake: {
                shakeStartTime: -1,
                shakeDuration: -1,
                shakeAmount: -1,
                keepShake: false,
            }
        }
    },
    animationSettings: { value: 1, scale: 1, ScaleBar: 20 },
    lag: {
        unresponsive: false,
        memory: 500,
        offset: +location.hash.match(/^(?:#debug_lag_offset=(\d+))?/)[1] || -50,
    },
    game: {
        autoLevelUp: false,
        autoReconnectDelay: 20_000,
        centeredMinimap: false,
        incognitoMode: false,
        rainbowTeamColors: false,
        dmcaMode: false,
        keyboardDisplay: false,
        healthPercentages: false,
        displayOverview: false,
    }
};
function controlUrl(path) {
    return config.controlUrl + path;
}
export { config, controlUrl }

// globals.
function createMessage(con, dur = 10_000) {
    let lines = ("" + con).split(/\r\n|\r|\n/);
    if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
    if (lines.length > 1) {
        global.messages.push({
            text: "Nah that aint the text",
            faded: 0,
            textJSON: lines.map(line => translateServerMessage(line)),
            time: Date.now(),
            duration: dur,
        });
    } else {
        global.messages.push({
            text: translateServerMessage(con),
            faded: 0,
            time: Date.now(),
            duration: dur,
        });
    }
};
function resetTarget() {
    global.player.target.x = 0;
    global.player.target.y = 0;
}
global.tips = [
    [
        "Tip: You can view and edit your keybinds in the options menu.",
        `Tip: You can play on mobile by just going to ${window.location.host} on your phone!`,
        "Tip: You can have the shield and health bar be separated by going to the options menu.",
        `Tip: If ${window.location.host} is having a low frame rate, you can try reducing your graphics level in the options menu.`,
        "Tip: You can edit or create your own theme in the options menu.",
        `Tip: If you're new to the game, you can press T to see all of ${window.location.host}'s 100+ classes in the class tree.`,
        "Tip: Tired of being targeted constantly when you're the leader? Try enabling incognito mode in the options menu.",
        "You can sometimes see sneak peeks of content before it's released in our Discord and Reddit community!",
        "Want to connect with other members of the community? Join our public Discord server!"
    ]
];
global.createMessage = (content, duration) => createMessage(content, duration);
global.resetTarget = () => resetTarget();