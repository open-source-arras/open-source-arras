import { util } from "./util.js";
import { global } from "./global.js";
import { config, controlUrl } from "./config.js";
import { Canvas } from "./canvas.js";
import colors from "./color.json" with { type: "json" };
import { gameDraw } from "./gameDraw.js";
import { keybinderHandler } from "./keybindsHandler.js";
import { skinShape } from "./skins.js";
import { missingTextureSrc } from "./missingTexture.js";
import { censorChat } from "./chatFilter.js";
import { censorText } from "./dmca.js";
import * as socketStuff from "./socketinit.js";

const THEME_PALETTE_KEYS = [
    "teal", "lgreen", "orange", "yellow", "aqua", "pink", "vlgrey", "lgrey",
    "guiwhite", "black", "blue", "green", "red", "gold", "purple", "magenta",
    "grey", "dgrey", "white", "guiblack",
];
const THEME_V1_MAGIC = "\x6a\xba\xda\xb3\xf0";
const WALL_SCALE = 1.2;
const BODY_SCALE = 1.015;
const SIDE_BORDER = 0.5;
const isWallMockup = m => !!m && (m.className ? /wall/i.test(m.className) : m.shape === 4 || (m.shape instanceof Array && m.shape.length === 4));

(async function (util, global, config, Canvas, color, gameDraw, socketStuff, keybinderHandler) {
    let { socketInit, resync, gui, leaderboard, minimap, moveCompensation, lag, getNow } = socketStuff;
    // Get the changelog
    fetch("CHANGELOG.md", { cache: "no-cache" }).then(response => response.text()).then(response => {
        let b = [];
        var c = [];
        for (let d of response.split("\n"))
            0 !== d.length &&
            ((response = d.charAt(0)),
            "#" === response
            ? (b.push(c), (c = [d.slice(1).trim()]))
            : "-" === response
            ? c.push(d.slice(1).trim())
            : (c[c.length - 1] += " " + d.trim()))
        b.push(c);
        for (c = 0; c < b.length; ) {
            if (addChangelog(b[c], 157248e5)) {
                c++;
                continue;
            }
            b = b.slice(c);
            let d = addChangelog([
                "Older Changelogs",
                '<a class="view-older-changelogs" href="javascript:;">Click here to load changelogs more than 6 months old.</a>',
            ]);
            [c] = d.getElementsByClassName("view-older-changelogs");
            c.addEventListener("click", () => {
                d.remove();
                for (let g of b) addChangelog(g);
            });
            break;
        }
    });

    global.clearUpgrades = (clearNow = false) => {
        if (clearNow) gui.upgrades = [];
        else {
            global.pullUpgradeMenu = true;
            let loop = setInterval(() => {
                if (upgradeMenu.get() < (-global.columnCount * 3) * 0.9999) {
                    global.pullUpgradeMenu = false;
                    gui.upgrades = [];
                    clearInterval(loop);
                }
            }, 10)
        }
    }

    global.setDmcaMode = enabled => {
        config.game.dmcaMode = enabled;
        global.cached = {};
        global.generateTankTree = true;
        for (const upgrade of gui.upgrades) upgrade[2] = util.requestEntityImage(upgrade[2], gui.color);
    };

    // Build the leaderboard object
    let leaderboardEntries = {};
    let leaderboardUpdate = 0;
    global.canUpgrade = false;
    global.canSkill = false;
    global.showTree = false;
    global.message = "";
    global.time = 0;
    global.guntime = 0;

    var upgradeSpin = 0,
        lastPing = 0,
        lasttick = 0,
        fovlasttick = 0;

    // Tips setup :D
    let tips = global.tips[Math.floor(Math.random() * global.tips.length)];
    global.tips = tips[Math.floor(Math.random() * tips.length)];

    // Window setup <3
    global.mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry/i.test(navigator.userAgent);
    global.mobile ? document.body.classList.add("mobile") : document.body.classList.add("not-mobile");

    window.onload = async () => {
        // Prepare the server selector
        global.serverMap = {};
        global.servers = [];
        // Set up the socket
        global.loadServerSelector(false, "Loading..."); // The code is at ./serverSelectorHandler.js

        fetch(controlUrl("/getServers.json")).then(response => response.json()).then(json => {
            if (localStorage.getItem("optShowLocalhostChecked") === "true") json.unshift({
                id: json.some(server => server.id === "x") ? "localhost" : "x",
                ip: "localhost:5000",
                players: 0,
                maxPlayers: 80,
                featured: false,
                hidden: false,
                private: false,
                region: "Local",
                location: "Localhost",
                gameMode: "Private"
            });
            global.servers = json;
            global.loadServerSelector(json); // The code is at ./serverSelectorHandler.js
        }).catch(error => {
            console.error(error);
        })

        // Retrieve forms
        util.retrieveFromLocalStorage("optName");
        util.retrieveFromLocalStorage("playerKeyInput");
        util.retrieveFromLocalStorage("optSharpEdges");
        util.retrieveFromLocalStorage("optTankSkins");
        util.retrieveFromLocalStorage("optSlowerFOV");
        util.retrieveFromLocalStorage("optPredictive");
        util.retrieveFromLocalStorage("optFancy");
        util.retrieveFromLocalStorage("optLowResolution");
        util.retrieveFromLocalStorage("coloredHealthbars");
        util.retrieveFromLocalStorage("smoothCamera");
        util.retrieveFromLocalStorage("optColors");
        util.retrieveFromLocalStorage("optPointy");
        util.retrieveFromLocalStorage("optCurvyTraps");
        util.retrieveFromLocalStorage("optInterpolation");
        util.retrieveFromLocalStorage("optLerpAnim");
        util.retrieveFromLocalStorage("optOptimizeMode");
        util.retrieveFromLocalStorage("optBorders");
        util.retrieveFromLocalStorage("optBackgroundGrid");
        util.retrieveFromLocalStorage("optHexaGrid");
        util.retrieveFromLocalStorage("optRenderKillbar");
        util.retrieveFromLocalStorage("separatedHealthbars");
        util.retrieveFromLocalStorage("autoLevelUp");
        util.retrieveFromLocalStorage("optMobile");
        // GUI
        util.retrieveFromLocalStorage("optRenderLeaderboard");
        util.retrieveFromLocalStorage("optRenderUpgrades");
        util.retrieveFromLocalStorage("optRenderMinimap");
        util.retrieveFromLocalStorage("optRenderNames");
        util.retrieveFromLocalStorage("optRenderHealth");
        util.retrieveFromLocalStorage("optRenderScores");
        util.retrieveFromLocalStorage("optRenderPlayerBars");
        util.retrieveFromLocalStorage("optExtraInfo");
        util.retrieveFromLocalStorage("showCrosshair");
        util.retrieveFromLocalStorage("showJoystick");
        util.retrieveFromLocalStorage("optFullHD");
        util.retrieveFromLocalStorage("optUiScale");
        util.retrieveFromLocalStorage("optNames");
        util.retrieveFromLocalStorage("optCanvas");
        util.retrieveFromLocalStorage("optOldUiStyle");
        // Game
        util.retrieveFromLocalStorage("optIncognitoMode");
        // Default to true
        if (localStorage.getItem("optRenderKillbarChecked") === null) {
            document.getElementById("optRenderKillbar").checked = true;
            util.submitToLocalStorage("optRenderKillbar");
        }
        config.game.rainbowTeamColors = localStorage.getItem("optRainbowTeamColorsChecked") === "true";
        const savedBorderChunk = parseFloat(localStorage.getItem("strokeThicknessValue"));
        if (!isNaN(savedBorderChunk)) config.graphical.borderChunk = savedBorderChunk;
        if (localStorage.getItem("optAutoReconnectChecked") === null) localStorage.setItem("optAutoReconnectChecked", "false");
        if (localStorage.getItem("optChatMessagesChecked") === null) localStorage.setItem("optChatMessagesChecked", "true");
        if (localStorage.getItem("optAnonymousModeChecked") === null) localStorage.setItem("optAnonymousModeChecked", "true");
        if (localStorage.getItem("optTankSkinsChecked") === null) document.getElementById("optTankSkins").checked = true;
        // Set default theme
        if (document.getElementById("optColors").value === "") {
            document.getElementById("optColors").value = "normal";
        }
        if (document.getElementById("optBorders").value === "") {
            document.getElementById("optBorders").value = "normal";
        }
        // Mobile Selection stuff
        if (document.getElementById("optMobile").value === "") {
            document.getElementById("optMobile").value = "mobile";
        }
        // If we are loaded for the first time then load the default options settings.
        if (!localStorage.getItem("loadedForFirstTime")) {
            [
                "optRenderLeaderboard",
                "optRenderUpgrades",
                "optRenderMinimap",
                "optRenderNames",
                "optRenderHealth",
                "optRenderScores",
                "optRenderPlayerBars",
                "optFancy",
                "optInterpolation",
                "optLerpAnim",
                "optFancy",
                "autoLevelUp",
                "optAutoReconnect",
                "optBackgroundGrid",
                "optExtraInfo"
            ].forEach(i => {
                document.getElementById(i).checked = true;
                util.submitToLocalStorage(i);
            });
            if (global.mobile) {
                ["showCrosshair", "showJoystick"].forEach(i => {
                    document.getElementById(i).checked = true;
                    util.submitToLocalStorage(i);
                });
            }
            // Dont forget to save it.
            localStorage.setItem("loadedForFirstTime", "true");
            localStorage.setItem("uiScaleSettings", null);
        }
        if (!localStorage.getItem("uiScaleSettings") || document.getElementById("optUiScale").value === "") {
            document.getElementById("optUiScale").value = global.mobile ? "mobile" : "normal";
            util.submitToLocalStorage("optUiScale");
            localStorage.setItem("uiScaleSettings", "true");
        }
        if (!document.getElementById("optNames").value) document.getElementById("optNames").value = "inappropriate";
        if (!document.getElementById("optCanvas").value) document.getElementById("optCanvas").value = "auto";
        loadSettings();
        // Keybinds stuff
        keybinderHandler.initalize("controlSettings", "resetControls", "keybinds"); // Gameplay keys
        keybinderHandler.initalize("sandboxControlSettings", "resetSandboxControls", "sandboxkeybinds"); // Sandbox command keys
        keybinderHandler.initalize("sandboxSkillControlSettings", "resetSandboxSkillControls", "sandboxskillkeybinds"); // Sandbox command keys (Skill)
        keybinderHandler.initalize("sandboxAttributeControlSettings", "resetSandboxAttributeControls", "sandboxattributekeybinds"); // Sandbox command keys (Attribute)

        // Addon info handler
        try {
            fetch(controlUrl("/version")).then(json => json.json()).then(ve => {
                global.version = ve.ver;
                (async function() {
                    let A_response = await fetch(controlUrl("/api/getAddonAuthors"));
                    let A_data = await A_response.json().catch(() => false);
                    if (A_data && Array.isArray(A_data)) initalizeAddonAuthors(A_data);
                })();
            });
        } catch { };

        // Game start stuff
        document.getElementById("startButton").onclick = () => startGame();
        document.onkeydown = (e) => {
            if (!(global.gameStart || e.shiftKey || e.ctrlKey || e.altKey)) {
                keybinderHandler.triggerKey(e);
                let key = e.code;
                if (key === "Enter") {
                    startGame();
                }
            }
        };
        window.addEventListener("resize", resizeEvent);
        // Resizing stuff
        resizeEvent();
    };

    // Tab options
    function initalizeAddonAuthors(data) {
        let mainDoc = document.getElementById("tabAddons");
        mainDoc.innerHTML = "";
        for (let doc of document.getElementById("optionMenuTabs").children) {
            if (doc.textContent.toLowerCase() === "addons") doc.style.display = "";
        }

        // OSA info
        let i_div = document.createElement("div");
        i_div.textContent = `Open Source Arras ${global.version}` + `${global.dev_build ? " (dev build)" : ""}`;
        mainDoc.appendChild(i_div);

        // Addon stuff
        for (let e of data) {
            let divDoc = document.createElement("div");
            let name = document.createElement("ul");
            let addonVer = document.createElement("ul");
            let versionValue = document.createElement("ul2");
            let author = document.createElement("ul");
            let authorValue = document.createElement("ul2");
            let targetVer = document.createElement("ul");

            name.textContent = e.name;
            addonVer.textContent = "Version: ";
            versionValue.textContent = `${e["version"]}`;
            addonVer.appendChild(versionValue);
            author.textContent = "Author(s): ";
            authorValue.textContent = "";
            for (let i = 0; i < e.authors.length; i++) {
                let auth = e.authors[i];
                authorValue.textContent += `${i !== 0 ? ", " : ""}${auth}`;
            }
            author.appendChild(authorValue);

            divDoc.appendChild(name);
            divDoc.appendChild(author);
            divDoc.appendChild(addonVer);
            divDoc.appendChild(targetVer);

            mainDoc.appendChild(divDoc);
        }
    }
    function menuSettingsHandler() {
        let menu_mainWrapperHeight = window.getComputedStyle(document.getElementsByClassName("mainWrapper")[0]).getPropertyValue("height").toString();
        let menu_mainWrapperHeight_padding = window.getComputedStyle(document.getElementsByClassName("mainWrapper")[0]).getPropertyValue("padding").toString();
        let menu_menuHeight = window.getComputedStyle(document.getElementsByClassName("startMenu")[0]).getPropertyValue("height").toString();
        let menu_addonScrollHeight = window.getComputedStyle(document.getElementById("tabAddons")).getPropertyValue("height").toString();

        // Uncap menu height
        util.retrieveFromLocalStorage("unlimitedMenuHeight");
        let menu_uncapbutton = document.getElementById("unlimitedMenuHeight");
        let menu_uncap_lessHeight = false;
        let menu_uncap_lessHeightReach = 750;

        let menu_uncapClick = () => {
            let setHeight = (doc, x) => doc.style.maxHeight = doc.style.height = x;
            if (menu_uncapbutton.checked) {
                document.getElementById("startMenuSlidingTrigger").style.display = "none";
                // Thanks to Taureon's "Arras.io - Start Menu Modifier" Greasyfork script. (Modified by AE)
                if (menu_uncap_lessHeight) {
                    document.getElementById("startMenuSlidingTrigger").style.display = "block";
                    document.getElementById("tabOptions").classList.remove("shadowScroll");
                    document.getElementById("controlSettingsScollbar").classList.remove("shadowScroll");
                    document.getElementById("tabAddons").style.height = "";
                    document.getElementById("tabAddons").style.maxHeight = "300px";
                    if (global.optionsMenuToggle) {
                        document.getElementsByClassName("sliderHolder")[0].classList.remove("slided");
                        document.getElementsByClassName("sliderHolder")[0].classList.add("slided2");
                    } else document.getElementsByClassName("slider")[2].style.opacity = 0;
                } else {
                    document.getElementById("tabOptions").classList.add("shadowScroll");
                    document.getElementById("controlSettingsScollbar").classList.add("shadowScroll");
                    document.getElementById("tabAddons").style.height = menu_addonScrollHeight;
                    document.getElementById("tabAddons").style.maxHeight = "";
                    document.getElementsByClassName("sliderHolder")[0].classList.remove("slided");
                    document.getElementsByClassName("sliderHolder")[0].classList.remove("slided2");
                    document.getElementsByClassName("slider")[2].style.opacity = 1;
                    document.getElementsByClassName("slider")[0].style.opacity = 1;
                }
                for (let docs of [".serverSelector", ".slider", ".sliderHolder", ".startMenuHolder", ".startMenuHolder.changelogHolder", ".startMenu", ".mainWrapper", "#startMenuWrapper", "#patchNotes"]) {
                    let doc;
                    if (docs.startsWith("#")) doc = document.getElementById(docs.substring(docs.length, 1));
                    if (docs.startsWith(".")) doc = document.getElementsByClassName(docs.substring(docs.length, 1))[0];
                    switch (docs) {
                        case ".mainWrapper":
                            doc.style.padding = "28px";
                            setHeight(doc, "calc(100% - 55px)");
                            break;
                        case "#startMenuWrapper":
                            setHeight(doc, "calc(100% - 20px)");
                            break;
                        case ".startMenuHolder":
                            doc = document.getElementsByClassName("startMenuHolder")[1];
                            setHeight(doc, "calc(100% - 20px)");
                            break;
                        case ".startMenu":
                            setHeight(doc, "calc(100%)");
                            break;
                        case ".slider":
                            doc = document.getElementsByClassName("slider")[0];
                            if (menu_uncap_lessHeight) {
                                setHeight(doc, "calc(100% - 30px)");
                            } else setHeight(doc, "calc(100% - 280px)");
                            break;
                        case ".sliderHolder":
                            setHeight(doc, "calc(100% - 50px)");
                            break;
                        case ".serverSelector":
                            if (menu_uncap_lessHeight) {
                                setHeight(doc, "calc(100% - 170px)");
                            } else setHeight(doc, "calc(100% - 180px)");
                            break;
                        case ".startMenuHolder.changelogHolder":
                            doc = document.getElementsByClassName("changelogHolder")[0];
                            setHeight(doc, "calc(100% - 20px)");
                            break;
                        case "#patchNotes":
                            setHeight(doc, "calc(100% - 39px)");
                            break;
                    }
                }
            } else {
                document.getElementById("startMenuSlidingTrigger").style.display = "block";
                if (menu_uncap_lessHeight) {
                    document.getElementById("tabOptions").classList.add("shadowScroll");
                    document.getElementById("controlSettingsScollbar").classList.add("shadowScroll");
                    document.getElementById("tabAddons").style.height = menu_addonScrollHeight;
                    document.getElementById("tabAddons").style.maxHeight = "";
                }
                for (let docs of [".serverSelector", ".slider", ".sliderHolder", ".startMenuHolder.changelogHolder", ".startMenu", ".mainWrapper", "#startMenuWrapper", "#patchNotes"]) {
                    let doc;
                    if (docs.startsWith("#")) doc = document.getElementById(docs.substring(docs.length, 1));
                    if (docs.startsWith(".")) doc = document.getElementsByClassName(docs.substring(docs.length, 1))[0];
                    switch (docs) {
                        case ".mainWrapper":
                            doc.style.padding = menu_mainWrapperHeight_padding;
                            doc.style.height = menu_mainWrapperHeight;
                            break;
                        case ".startMenu":
                            setHeight(doc, menu_menuHeight);
                            break;
                        case ".slider":
                            doc = document.getElementsByClassName("slider")[0];
                            doc.style = "";
                            break;
                        case ".sliderHolder":
                            doc.style = "";
                            doc.classList.remove("slided2");
                            if (global.optionsMenuToggle) {
                                doc.classList.add("slided");
                            }
                            break;
                        case ".serverSelector":
                            doc.style = "";
                            if (global.fixedServerSelectorHeight) doc.style.height = global.fixedServerSelectorHeight;
                            break;
                        case "#patchNotes":
                            doc.style = "";
                            break;
                    }
                }
            }
            util.submitToLocalStorage("unlimitedMenuHeight");
            global.uncappedMenu = menu_uncapbutton.checked;
        }

        menu_uncapbutton.onclick = () => menu_uncapClick();

        if (menu_uncapbutton.checked) menu_uncapClick();
        setInterval(() => {
            if (menu_uncapbutton.checked) {
                if (window.innerHeight < menu_uncap_lessHeightReach && !menu_uncap_lessHeight) {
                    menu_uncap_lessHeight = true;
                    menu_uncapClick();
                } else if (window.innerHeight > menu_uncap_lessHeightReach && menu_uncap_lessHeight) {
                    menu_uncap_lessHeight = false;
                    menu_uncapClick();
                }
            }
        }, 25);
    }
    // Custom theme display handler
    function customThemeDisplayHandler() {
        // Custom theme handler
        util.retrieveFromLocalStorage("optCustom");
        let themeValue = document.getElementById("optCustom");
        let customPlate;
        for (let e of document.getElementById("optColors").children) {
            if (e.value === "custom") customPlate = e;
        }
        let {name, author} = getThemeDisplayName(themeValue);
        if (name !== null && author !== null) customPlate.textContent = `Custom - ${name} ${author}`;
        themeValue.addEventListener("input", () => {
            let {name, author} = getThemeDisplayName(themeValue);
            if (name !== null && author !== null) customPlate.textContent = `Custom - ${name} ${author}`; else customPlate.textContent = "Custom - Unable to pull name or author.";
        });
    }

    function snowAndFireworkEffects() {
        let currentDate = new Date(),
        snowAmount = global.mobile
        ? 0
        : Math.max(
            0,
            1 -
                Math.abs(
                currentDate.getTime() -
                    new Date(currentDate.getFullYear() - (6 > currentDate.getMonth() ? 1 : 0), 11, 25)
                ) / 20736e5
            );
        if (snowAmount) {
            let snowCanvas = document.createElement("canvas");
            snowCanvas.style.position = "absolute";
            snowCanvas.style.top = "0";
            document.body.insertBefore(snowCanvas, document.body.firstChild);
            let b = snowCanvas.getContext("2d"),
            snows = [],
            updateSnow = () => {
                snowCanvas.width !== window.innerWidth && (snowCanvas.width = window.innerWidth);
                snowCanvas.height !== window.innerHeight && (snowCanvas.height = window.innerHeight);
                b.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
                b.fillStyle = "#FFFFFF";
                for (let snow of snows) {
                snow.x += 5 / snow.speed + Math.random();
                snow.y += 12.5 / snow.speed + Math.random();
                let fade = 2 * Math.min(0.4, 1 - snow.y / snowCanvas.height);
                0 < fade
                    ? ((b.globalAlpha = fade),
                    b.beginPath(),
                    b.arc(snow.x, snow.y, snow.speed, 0, 2 * Math.PI),
                    b.fill())
                    : (snow.vanished = true);
                }
                0.001 * snowCanvas.width * snowAmount > Math.random() &&
                snows.push({
                    x: snowCanvas.width * (1.5 * Math.random() - 0.5),
                    y: -50 - 100 * Math.random(),
                    speed: 2 + Math.random() * Math.random() * 7,
                });
                if (global.gameStart) snowCanvas.remove();
                else requestAnimationFrame(updateSnow);
            };
            setInterval(() => {
                snows = snows.filter((g) => !g.vanished);
            }, 2e3);
            updateSnow();
        }
        // Firework event for new year
            let Gd = "en-US" === navigator.language && -7 <= global.timezoneLocation && -4 >= global.timezoneLocation,
            Hd = 6 === currentDate.getMonth() && 4 === currentDate.getDate(),
            Id =
            (11 === currentDate.getMonth() && 31 === currentDate.getDate()) ||
            (0 === currentDate.getMonth() && 3 >= currentDate.getDate());
        if (!global.mobile && ((Hd && Gd) || Id)) {
            let fireworkCanvas = document.createElement("canvas");
            fireworkCanvas.style.position = "absolute";
            fireworkCanvas.style.top = "0";
            document.body.insertBefore(fireworkCanvas, document.body.firstChild);
            let b = fireworkCanvas.getContext("2d"),
            d = () => {
                let k =
                "164,14,14 230,80,0 230,119,0 47,127,51 23,78,166 123,31,163".split(
                    " "
                );
                return k[Math.floor(Math.random() * k.length)];
            },
            fireworks = [],
            updateFireworks = () => {
                if (fireworkCanvas.width !== window.innerWidth || fireworkCanvas.height !== window.innerHeight)
                (fireworkCanvas.width = window.innerWidth),
                    (fireworkCanvas.height = window.innerHeight),
                    (fireworks = []),
                    b.clearRect(0, 0, fireworkCanvas.width, fireworkCanvas.height),
                    (b.fillStyle = "rgba(255,255,255,0.01)"),
                    b.fillRect(0, 0, fireworkCanvas.width, fireworkCanvas.height),
                    (b.lineWidth = 2.5),
                    (b.lineCap = "round");
                b.globalCompositeOperation = "destination-out";
                b.fillStyle = "rgba(0,0,0,0.15)";
                b.fillRect(0, 0, fireworkCanvas.width, fireworkCanvas.height);
                b.globalCompositeOperation = "lighter";
                for (var firework of fireworks) {
                    var l = firework.x,
                        t = firework.y;
                    firework.H += 0.2;
                    firework.x += firework.M;
                    firework.y += firework.H;
                    firework.H *= 0.99;
                    firework.M *= 0.99;
                    firework.time--;
                    var f = 0 < firework.time ? (firework.Oa ? 1 : 10 <= firework.time ? 1 : firework.time / 10) : 0;
                    if (0 < f) {
                        b.strokeStyle = `rgba(${firework.color},${f})`;
                        b.beginPath();
                        b.moveTo(l, t);
                        b.lineTo(firework.x, firework.y);
                        b.stroke();
                    } else {
                        if (firework.Oa && !firework.vanished) {
                            l = Math.floor(5 * Math.random()) + 30;
                            t = 0.5 * Math.random() + 3;
                            f = 25 + 5 * Math.random();
                            for (var h = 0; 2 > h; h++) {
                                let p = d();
                                for (let r = 0; r < l; r++) {
                                let v = ((r + Math.random()) / l) * Math.PI * 2,
                                    P = t + 0.5 * Math.random();
                                fireworks.push({
                                    color: p,
                                    x: firework.x,
                                    y: firework.y,
                                    M: Math.cos(v) * P,
                                    H: -0.8 + Math.sin(v) * P,
                                    time: f + 2 * Math.random(),
                                    Oa: false,
                                    vanished: false,
                                });
                                }
                            }
                        }
                        firework.vanished = true;
                    }
                }
                3e-5 * fireworkCanvas.width > Math.random() &&
                ((firework = fireworkCanvas.width * Math.random()),
                (l = fireworkCanvas.height - 10),
                (t = 4 * Math.random() - 2),
                (f = 5 * Math.random() - 15),
                (h = 30 + 10 * Math.random()),
                fireworks.push({
                    color: d(),
                    x: firework,
                    y: l,
                    M: t,
                    H: f,
                    time: h,
                    Oa: true,
                    vanished: false,
                }));
                if (global.gameStart) a.remove();
                else requestAnimationFrame(updateFireworks);
            };
            setInterval(() => {
                fireworks = fireworks.filter((k) => !k.vanished);
            }, 2e3);
            updateFireworks();
        }
    }

    // Important functions
    customThemeDisplayHandler();
    snowAndFireworkEffects();
    menuSettingsHandler();

    // Prepare canvas
    function resizeEvent() {
        let scale = window.devicePixelRatio;
        if (config.graphical.lowResolution) {
            scale *= 0.5;
        }
        global.screenWidth = global.vscreenSize = window.innerWidth * scale;
        global.screenHeight = global.vscreenSizey = window.innerHeight * scale;
        c.resize(global.screenWidth, global.screenHeight);
        global.ratio = scale;
        global.screenSize = Math.min(1920, Math.max(window.innerWidth, 1280));
    }

    window.resizeEvent = resizeEvent;
    global.canvas = new Canvas();
    var c = global.canvas.cv;
    var fullScreenWidth = global.screenWidth, fullScreenHeight = global.screenHeight;
    var ctx = [
        document.getElementById("gameCanvas-background").getContext("2d"),
        document.getElementById("gameCanvas-gameplay").getContext("2d"),
        document.getElementById("gameCanvas-gui").getContext("2d"),
    ];
    var c2 = document.createElement("canvas");
    var ctx2 = c2.getContext("2d");
    ctx2.imageSmoothingEnabled = false;

    // Animation things
    function Smoothbar(value, speed, sharpness = 3, lerpValue = 0.025, syncWithfps = false) {
        let time = Date.now();
        let display = value;
        let oldvalue = value;
        return {
            set: (val) => {
                if (value !== val) {
                    oldvalue = display;
                    value = val;
                    time = Date.now();
                }
            },
            get: (round = false) => {
                display = util.lerp(display, value, lerpValue, syncWithfps);
                if (Math.abs(value - display) < 0.1 && round) display = value;
                return display;
            },
            force: (val) => {
                display = value = val;
            },
        };
    };
    global.Smoothbar = Smoothbar;

    function AdvancedSmoothBar(a, b, d = 3) {
        let value = a;
        let speed = b;
        let h = d;
        let time = Date.now();
        let display;
        let S = display = a;
        let set = (a) => {
            value !== a &&
                ((S = get()), (value = a), (time = Date.now()));
        };
        let get = () => {
            let a = (Date.now() - time) / 1e3;
            return (display =
                a >= speed ? value : S + (value - S) * Math.pow(a / speed, 1 / h));
        };
        return {
            set: (a) => set(a),
            get: () => get(),
            force: (val) => {
                display = value = val;
            },
        }
    };

    // Prepare the player
    global.player = global.initPlayer();
    function calculateTarget() {
        if (!global.canvas.mouseMoved) return;
        global.target.x = global.mouse.x - (global.player.screenx / global.screenWidth * global.canvas.width + global.canvas.width / 2);
        global.target.y = global.mouse.y - (global.player.screeny / global.screenHeight * global.canvas.height + global.canvas.height / 2);
        if (global.canvas.reverseDirection) global.reverseTank = -1;
        else global.reverseTank = 1;
        global.target.x *= global.screenWidth / global.canvas.width;
        global.target.y *= global.screenHeight / global.canvas.height;
        return global.target;
    };

    let CalcScreenSize = () => Math.max(global.vscreenSize, (16 / 9) * global.vscreenSizey) / global.player.renderv,
        handleScreenDistance = (alpha, instance, fade = true) => {
            let indexes = instance.index.split("-"),
            m = global.mockups[parseInt(indexes[0])] ?? global.missingno[0];
            switch (fade) {
                case true:
                    GetScreenDistance(instance.render.x - global.player.loc.x, instance.render.y - global.player.loc.y, instance.size) ||
                    (alpha *= GetScreenDistanceF(instance.render.x - global.player.loc.x, instance.size));
                    (alpha *= GetScreenDistanceV(instance.render.y - global.player.loc.y, instance.size));
                    break;
                case false:
                    let size = instance.size;
                    size *= m.position.axis;
                    let realSize = size.toFixed(0);
                    alpha *= GetScreenDistance(instance.render.x - global.player.loc.x, instance.render.y - global.player.loc.y, parseInt(realSize));
                    break;
            }
            return alpha;
        },
        GetScreenDistance = (a, b, d) => {
            d += 6;
            let e = 2 * CalcScreenSize();
            return (
                (a + d) * e > -global.vscreenSize &&
                (a - d) * e < global.vscreenSize &&
                (b + d) * e > -global.vscreenSizey &&
                (b - d) * e < global.vscreenSizey
            );
        },
        GetScreenDistanceF = (a, b) => {
            b += 6;
            let d = 2 * CalcScreenSize();
            return Math.max(
                0,
                Math.min(1, 2 + (-a + global.vscreenSize / d) / b, 2 + (a + global.vscreenSize / d) / b)
            );
        },
        GetScreenDistanceV = (a, b) => {
            b += 6;
            let d = 2 * CalcScreenSize();
            return Math.max(
                0,
                Math.min(1, 2 + (a + global.vscreenSizey / d) / b, 2 + (-a + global.vscreenSizey / d) / b)
            );
        };

    function parseThemeV1(string) {
        const data = atob(string.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/"));
        if (!data.startsWith(THEME_V1_MAGIC)) return null;
        let off = 5;
        if (data.charCodeAt(off++) !== 1) return null;
        const nameLen = data.charCodeAt(off++);
        const name = data.slice(off, off + nameLen) || "Unknown Theme";
        off += nameLen;
        const authorLen = data.charCodeAt(off++);
        const author = data.slice(off, off + authorLen);
        off += authorLen;
        const tableLen = data.charCodeAt(off++);
        const table = [];
        for (let i = 0; i < tableLen; i++) {
            table.push((data.charCodeAt(off) << 16) | (data.charCodeAt(off + 1) << 8) | data.charCodeAt(off + 2));
            off += 3;
        }
        const specialLen = data.charCodeAt(off++);
        const special = [];
        for (let i = 0; i < specialLen; i++) {
            special.push((data.charCodeAt(off) << 16) | (data.charCodeAt(off + 1) << 8) | data.charCodeAt(off + 2));
            off += 3;
        }
        const border = data.charCodeAt(off++) / 0xff;
        const neon = data.charCodeAt(off) === 1;
        if (!table.length) return null;
        const content = { paletteSize: table.length, border, neon };
        if (special.length) content.borderColor = "#" + (special[0] & 0xffffff).toString(16).padStart(6, "0");
        THEME_PALETTE_KEYS.forEach((key, i) => {
            if (i < table.length) content[key] = "#" + (table[i] & 0xffffff).toString(16).padStart(6, "0");
        });
        return { name, author, content };
    }

    function parseTheme(string, logError = true) {
        try {
            const v1 = parseThemeV1(string);
            if (v1) return v1;
        } catch { }
        // Decode from base64
        try {
            var stripped = string.replace(/\s+/g, "");
            2 == stripped.length % 4 ? (stripped += "==") : 3 == stripped.length % 4 && (stripped += "=");
            let data = atob(stripped);
            let name = "Unknown Theme",
                author = "";
            let index = data.indexOf("\x00");
            if (index === -1) return null;
            name = data.slice(0, index) || name;
            data = data.slice(index + 1);
            index = data.indexOf("\x00");
            if (index === -1) return null;
            author = data.slice(0, index) || author;
            data = data.slice(index + 1);
            let border = data.charCodeAt(0) / 0xff;
            data = data.slice(1);
            let paletteSize = Math.floor(data.length / 3);
            if (paletteSize < 2) return null;
            let colorArray = [];
            for (let i = 0; i < paletteSize; i++) {
                let red = data.charCodeAt(i * 3)
                let green = data.charCodeAt(i * 3 + 1)
                let blue = data.charCodeAt(i * 3 + 2)
                let color = (red << 16) | (green << 8) | blue
                colorArray.push("#" + color.toString(16).padStart(6, "0"))
            }
            let content = {
                teal: colorArray[0],
                lgreen: colorArray[1],
                orange: colorArray[2],
                yellow: colorArray[3],
                aqua: colorArray[4],
                pink: colorArray[5],
                vlgrey: colorArray[6],
                lgrey: colorArray[7],
                guiwhite: colorArray[8],
                black: colorArray[9],

                blue: colorArray[10],
                green: colorArray[11],
                red: colorArray[12],
                gold: colorArray[13],
                purple: colorArray[14],
                magenta: colorArray[15],
                grey: colorArray[16],
                dgrey: colorArray[17],
                white: colorArray[18],
                guiblack: colorArray[19],

                paletteSize,
                border,
            }
            return { name, author, content };
        } catch { }
        // Decode from JSON
        try {
            let output = JSON.parse(string);
            if (typeof output !== "object")
                return null;
            let { name = "Unknown Theme", author = "", content } = output;
            for (let colorHex of [
                content.teal,
                content.lgreen,
                content.orange,
                content.yellow,
                content.aqua,
                content.lavender,
                content.pink,
                content.vlgrey,
                content.lgrey,
                content.guiwhite,
                content.black,

                content.blue,
                content.green,
                content.red,
                content.gold,
                content.purple,
                content.magenta,
                content.grey,
                content.dgrey,
                content.white,
                content.guiblack,
            ]) {
                if (!/^#[0-9a-fA-F]{6}$/.test(colorHex)) {
                    // Fallbacks for themes without these colours
                    if (!content.aqua) content.aqua = content.teal;
                    if (!content.lavender) content.lavender = "#b58efd";

                    if (logError) {
                        throw new Error("Unable to read the theme");
                    } else return {
                        name: "Unknown Theme",
                        author: "?",
                        content: null,
                    }
                };
            }
            return {
                name: (typeof name === "string" && name) || "Unnamed Theme",
                author: (typeof author === "string" && author) || "",
                content,
            }
        } catch (e) { logError && alert("An error has accoured while reading your theme, it may be corrupted or outdated."); }

        return {
            name: "Unknown Theme",
            author: "?",
            content: null,
        };
    }
    function getThemeDisplayName(doc) {
        if (doc.value !== "") {
            let {name, author, content} = parseTheme(doc.value);
            if (content !== null) {
                let displayName = name;
                let displayAuthor = author === "" ? "" : author === "fan-made" || author === "Fan-made" || author === "Fan-Made" ? "(Fan-Made)" : `(by ${author})`;
                return {
                    name: displayName,
                    author: displayAuthor
                }
            }
        } else return {
            name: null,
            author: null,
        }
    }
    function addChangelog(b, a = null) { // From CX Client (Modified) + decoded;
        let triggerChangelog = ( () => {
            let a = document.getElementById("changelogTabs")
            , b = a.firstElementChild
            , d = document.getElementById("patchNotes")
            , e = {};
            for (let g = 0; g < a.children.length; g++) {
                let k = a.children[g]
                , l = k.dataset.type;
                e[l] = () => {
                    if (k !== b) {
                        var u = b.dataset.type;
                        b.classList.remove("active");
                        k.classList.add("active");
                        d.classList.remove(u);
                        d.classList.add(l);
                        b = k
                    }
                }
                ;
                k.addEventListener("click", e[l])
            }
            return e
        }
        )()
        var sa = document.getElementById("patchNotes");
        var c = b[0];
        if (c) {
            let s = 0;
            c = c.match(/^([A-Za-z ]+[A-Za-z])\s*\[([0-9\-]+)\]\s*(.+)?$/) || [
                c,
                c,
                null,
            ];
            var h = c[1] ? {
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
                    "Update": "update",
                } [c[1]] : null,
                d = document.createElement("div");
            h && d.classList.add(h);
            var y = document.createElement("b"),
                f = [c[1]];
            if (c[2]) {
                var e = +new Date(c[2] + "T00:00:00Z") + 252e5;
                if (null != a && e + a < Date.now()) return !1;
                f.push(new Date(e).toLocaleDateString("default", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    timeZone: "UTC"
                }))
            }
            if (c[1]) s = 1;
            c[3] && f.push(c[3]);
            y.innerHTML = f.join(" - ");
            d.appendChild(y);
            let g = document.createElement("ul");
            let l;
            for (let n of b.slice(s)) l = document.createElement("li"), l.innerHTML = n, g.appendChild(l);
            l = g.getElementsByTagName("a");
            for (a = 0; a < l.length; a++) {
                let u = l[a];
                if (!u.href) continue;
                let p = u.href.lastIndexOf("#");
                -1 !== p && (p = u.href.slice(p + 1),
                "options-menu" === p ? h[a].addEventListener("click", r => {
                    r.preventDefault();
                    tc()
                }
                ) : triggerChangelog[p] && h[a].addEventListener("click", r => {
                    r.preventDefault();
                    triggerChangelog[p]()
                }
                ))
            }
            d.appendChild(g)
            a && d.appendChild(document.createElement("hr"));
            sa.appendChild(d)

            return d;
        } else return true
    }

    function loadSettings() {
        config.graphical.fancyAnimations = document.getElementById("optFancy").checked;
        config.graphical.interpolation = document.getElementById("optInterpolation").checked;
        config.graphical.lerpAnimations = document.getElementById("optLerpAnim").checked;
        config.graphical.smoothcamera = document.getElementById("smoothCamera").checked;
        config.graphical.pointy = document.getElementById("optPointy").checked;
        config.graphical.curvyTraps = document.getElementById("optCurvyTraps").checked;
        config.game.autoLevelUp = document.getElementById("autoLevelUp").checked;
        config.game.centeredMinimap = localStorage.getItem("optSelfCenteredMinimapChecked") === "true";
        config.game.dmcaMode = localStorage.getItem("optDmcaModeChecked") === "true";
        config.game.keyboardDisplay = localStorage.getItem("optKeyboardDisplayChecked") === "true";
        config.game.healthPercentages = localStorage.getItem("optHealthPercentChecked") === "true";
        config.game.displayOverview = localStorage.getItem("optMapOverviewChecked") === "true";
        config.lag.unresponsive = document.getElementById("optPredictive").checked;
        config.graphical.sharpEdges = document.getElementById("optSharpEdges").checked;
        config.graphical.renderSkins = document.getElementById("optTankSkins").checked;
        config.graphical.coloredHealthbars = document.getElementById("coloredHealthbars").checked;
        config.graphical.separatedHealthbars = document.getElementById("separatedHealthbars").checked;
        config.graphical.lowResolution = document.getElementById("optLowResolution").checked;
        config.graphical.force169AspectRatio = localStorage.getItem("optForce169AspectRatioChecked") === "true";
        config.graphical.showGrid = document.getElementById("optBackgroundGrid").checked;
        config.graphical.hexaGrid = document.getElementById("optHexaGrid").checked;
        config.graphical.renderOldNest = localStorage.getItem("optRenderOldNestChecked") === "true";
        config.graphical.slowerFOV = document.getElementById("optSlowerFOV").checked;
        config.graphical.optimizeMode = document.getElementById("optOptimizeMode").checked;
        // GUI
        global.GUIStatus.renderLeaderboard = document.getElementById("optRenderLeaderboard").checked;
        global.GUIStatus.renderUpgrades = document.getElementById("optRenderUpgrades").checked;
        global.GUIStatus.renderMinimap = document.getElementById("optRenderMinimap").checked;
        global.GUIStatus.renderPlayerNames = document.getElementById("optRenderNames").checked;
        global.GUIStatus.renderPlayerScores = document.getElementById("optRenderScores").checked;
        global.GUIStatus.renderChatMessages = localStorage.getItem("optChatMessagesChecked") !== "false";
        global.GUIStatus.renderPlayerBars = document.getElementById("optRenderPlayerBars").checked;
        global.GUIStatus.renderPlayerKillbar = document.getElementById("optRenderKillbar").checked;
        global.GUIStatus.renderhealth = document.getElementById("optRenderHealth").checked;
        global.GUIStatus.minimapReducedInfo = !document.getElementById("optExtraInfo").checked;
        global.GUIStatus.fullHDMode = document.getElementById("optFullHD").checked;
        global.mobileStatus.enableCrosshair = document.getElementById("showCrosshair").checked;
        global.mobileStatus.showJoysticks = document.getElementById("showJoystick").checked;
        config.graphical.oldUIStyle = document.getElementById("optOldUiStyle").checked;
        config.graphical.threeDimensional = localStorage.getItem("opt3DModeChecked") === "true";
        config.graphical.wireframes = localStorage.getItem("optWireframesChecked") === "true";
        config.graphical.alphaLarge = localStorage.getItem("optFadeLargeEntitiesChecked") === "true";
        config.graphical.debugHitboxes = localStorage.getItem("optDebugHitboxesChecked") === "true";
        config.graphical.backgroundImage = localStorage.getItem("optBackgroundImageChecked") === "true";
        config.graphical.backgroundImageUrl = localStorage.getItem("backgroundImageUrl") || "";
        // Game
        config.game.incognitoMode = document.getElementById("optIncognitoMode").checked;
        switch (document.getElementById("optBorders").value) {
            case "normal":
                config.graphical.darkBorders = config.graphical.neon = false;
                break;
            case "dark":
                config.graphical.darkBorders = true;
                config.graphical.neon = false;
                break;
            case "glass":
                config.graphical.darkBorders = false;
                config.graphical.neon = true;
                break;
            case "neon":
                config.graphical.darkBorders = config.graphical.neon = true;
                break;
        }
        switch (document.getElementById("optMobile").value) {
            case "desktop":
                global.mobile = false;
                break;
            case "mobileWithBigJoysticks":
                global.mobileStatus.useBigJoysticks = true;
                break;
        }
        global.autoScale = false;
        switch (document.getElementById("optUiScale").value) {
            case "auto":
                global.autoScale = true;
                break;
            case "small":
                global.UIscale = 2560;
                break;
            case "normal":
                global.UIscale = 1920;
                break;
            case "large":
                global.UIscale = 1536;
                break;
            case "mobile":
                global.UIscale = 1280;
                break;
        }
        global.refreshSecretThemes();
        util.submitToLocalStorage("optColors");
        let a = document.getElementById("optColors").value;
        color = colors[a === "" ? "normal" : a];
        if (a == "custom") {
            let customTheme = document.getElementById("optCustom").value;
            color = parseTheme(customTheme).content;
            util.submitToLocalStorage("optCustom");
        }
        gameDraw.color = color;
        gameDraw.colorCache = {};
        global.refreshMonitorColoring(gameDraw);
        if (global.themeOverlay) {
            if (a === "custom") global.themeOverlay._ov.colorsSel.value = "custom";
            else selectTheme(document.getElementById("optColors").selectedOptions[0]?.textContent.replace(/ \(by .*\)$/, ""));
            syncThemeOverlay();
        }
    }

    function startGame() {
        // Set flag
        if (global.gameLoading) return;
        global.gameLoading = true;
        if (global.mobile) {
            var d = document.body;
            d.requestFullscreen ? d.requestFullscreen()
                : d.msRequestFullscreen ? d.msRequestFullscreen()
                    : d.mozRequestFullScreen ? d.mozRequestFullScreen()
                        : d.webkitRequestFullscreen && d.webkitRequestFullscreen();
        }

        // Save forms and get options
        util.submitToLocalStorage("optFancy");
        util.submitToLocalStorage("optLowResolution");
        util.submitToLocalStorage("smoothCamera");
        util.submitToLocalStorage("optBorders");
        util.submitToLocalStorage("optPointy");
        util.submitToLocalStorage("optCurvyTraps");
        util.submitToLocalStorage("optInterpolation");
        util.submitToLocalStorage("optLerpAnim");
        util.submitToLocalStorage("optOptimizeMode");
        util.submitToLocalStorage("autoLevelUp");
        util.submitToLocalStorage("optMobile");
        util.submitToLocalStorage("optPredictive");
        util.submitToLocalStorage("optSharpEdges");
        util.submitToLocalStorage("optSlowerFOV");
        util.submitToLocalStorage("optRenderKillbar");
        util.submitToLocalStorage("coloredHealthbars");
        util.submitToLocalStorage("separatedHealthbars");
        util.submitToLocalStorage("optBackgroundGrid");
        util.submitToLocalStorage("optHexaGrid");
        // GUI
        util.submitToLocalStorage("optRenderLeaderboard");
        util.submitToLocalStorage("optRenderUpgrades");
        util.submitToLocalStorage("optRenderMinimap");
        util.submitToLocalStorage("optRenderNames");
        util.submitToLocalStorage("optRenderHealth");
        util.submitToLocalStorage("optRenderScores");
        util.submitToLocalStorage("optRenderPlayerBars");
        util.submitToLocalStorage("optExtraInfo");
        util.submitToLocalStorage("showCrosshair");
        util.submitToLocalStorage("showJoystick");
        util.submitToLocalStorage("optFullHD");
        util.submitToLocalStorage("optUiScale");
        util.submitToLocalStorage("optNames");
        util.submitToLocalStorage("optCanvas");
        util.submitToLocalStorage("optOldUiStyle");
        // Game
        util.submitToLocalStorage("optIncognitoMode");
        loadSettings();
        global.optionsCheckboxes = undefined;
        // Other more important stuff
        let optName = document.getElementById("optName");
        let playerKeyInput = document.getElementById("playerKeyInput");
        let autolevelUpInput = document.getElementById("autoLevelUp").checked;
        global.autolvlUp = autolevelUpInput;
        // Name and keys
        util.submitToLocalStorage("optName");
        util.submitToLocalStorage("playerKeyInput");
        global.playerName = global.player.name = optName.value;
        global.playerKey = playerKeyInput.value.replace(/(<([^>]+)>)/gi, "").substring(0, 64);
        // Change the screen
        global.screenWidth = window.innerWidth;
        global.screenHeight = window.innerHeight;
        document.getElementById("startMenuWrapper").style.top = "-700px";
        setTimeout(() => {
            document.getElementById("startMenuWrapper").style.display = "none";
        }, 1e3);

        global.gameConnecting = true;
        // Connect to the server.
        global.socket = socketInit();
        // initialize canvas.
        global.canvas.socket = global.socket;
        global.socketMotionCycle = setInterval(() => moveCompensation.iterate(global.socket.cmd.getMotion()), 1e3 / 40);
        if (!global.playerTotalInterval) global.playerTotalInterval = setInterval(() => util.pullTotalPlayers(), 20000);
        if (!global.canvas.initalized) global.canvas.init();
        document.getElementById("gameAreaWrapper").style.display = "block";
        document.getElementById("gameCanvas").focus();
        window.onbeforeunload = () => (global.gameStart && !global.died && !global.disconnected ? true : null);
        // Start client if it didnt start yet
        !global.clientStarted && startClient();
    }
    global.startGame = () => startGame();
    function startClient() {
        animloop(); // Start the client
        global.clientStarted = true; // Set flag
    }

    // Start animation
    window.requestAnimFrame = window.requestAnimationFrame || window.webkitRequestAnimationFrame || window.mozRequestAnimationFrame || window.msRequestAnimationFrame || (callback => setTimeout(callback, 1000 / 60));
    window.cancelAnimFrame = window.cancelAnimationFrame || window.mozCancelAnimationFrame;
    // Drawing states
    const statMenu = Smoothbar(0, 2, 0.1, 0.08, 0.025, true);
    const upgradeMenu = Smoothbar(0, 2, 3, 0.08, 0.025, true);
    const mobileUpgradeGlide = Smoothbar(0, 2, 3, 0.08, 0.025, true);
    const lbGlide = AdvancedSmoothBar(0, 0.3, 1.5);
    const chatInput = Smoothbar(0, 2, 0.1, 0.07, 0.025, true);

    // Define the graph constructor
    function graph() {
        var data = [];
        return (point, x, y, w, h, col) => {
            // Add point and push off old ones
            data.push(point);
            while (data.length > w) {
                data.splice(0, 1);
            }
            // Get scale
            let min = Math.min(...data),
                max = Math.max(...data),
                range = max - min;
            // Draw zero
            if (max > 0 && min < 0) {
                drawBar(x, x + w, y + (h * max) / range, 2, color.guiwhite);
            }
            // Draw points
            ctx[2].beginPath();
            let i = -1;
            for (let p of data) {
                if (!++i) {
                    ctx[2].moveTo(x, y + (h * (max - p)) / range);
                } else {
                    ctx[2].lineTo(x + i, y + (h * (max - p)) / range);
                }
            }
            ctx[2].lineWidth = 1;
            ctx[2].strokeStyle = col;
            ctx[2].stroke();
        };
    }

    // Protected functions
    function interpolate(p1, p2, v1, v2, ts, tt) {
        let k = Math.cos((1 + tt) * Math.PI);
        return 0.5 * (((1 + tt) * v1 + p1) * (k + 1) + (-tt * v2 + p2) * (1 - k));
    }

    function extrapolate(p1, p2, v1, v2, ts, tt) {
        return p2 + (p2 - p1) * tt;
    }

    // Useful thing
    let modulo = function (a, n) {
        return ((a % n) + n) % n;
    };
    function angleDifference(sourceA, targetA) {
        let a = targetA - sourceA;
        return modulo(a + Math.PI, 2 * Math.PI) - Math.PI;
    }

    // Lag compensation functions
    const compensation = () => {
        // Protected vars
        let t = 0,
            tt = 0,
            ts = 0;
        // Methods
        return {
            set: (
                time = global.player.time,
                interval = global.metrics.rendergap
            ) => {
                t = Math.max(getNow() - time - 80, -interval);
                if (t > 150 && t < 1000) {
                    t = 150;
                }
                if (t > 1000) {
                    t = (1000 * 1000 * Math.sin(t / 1000 - 1)) / t + 1000;
                }
                tt = t / interval;
                ts = 30 * config.roomSpeed * t / 1E3;
            },
            predict: (p1, p2, v1, v2) => {
                return t >= 0
                    ? extrapolate(p1, p2, v1, v2, ts, tt)
                    : interpolate(p1, p2, v1, v2, ts, tt);
            },
            predictFacing: (f1, f2) => {
                return f1 + (1 + tt) * angleDifference(f1, f2);
            },
            getPrediction: () => {
                return t;
            },
        };
    };

    // Make graphs
    const timingGraph = graph(),
        lagGraph = graph(),
        gapGraph = graph();

    // The skill bar dividers
    let skas = [];
    for (let i = 1; i <= 256; i++) { //if you want to have more skill levels than 255, then update this
        skas.push((i - 2) * 0.01 + Math.log(4 * (i / 9) + 1) / 1.513);
    }
    const ska = (x) => skas[x];
    const skaLevel = (fraction) => Math.max(0, skas.findIndex((value) => value > fraction));

    function truncateKeybind(key) {
        if (key.startsWith("Alt")) return "⎇";
        if (key.startsWith("Control")) return "⎈";
        if (key.startsWith("Meta")) return "⌘";
        if (key.startsWith("Shift")) return "⇧";
        if (key.endsWith("Backslash")) return "\\";
        if (key.endsWith("Equal")) return "=";

        const map = {
            ArrowDown: "↓",
            ArrowLeft: "←",
            ArrowRight: "→",
            ArrowUp: "↑",
            Backquote: "`",
            Backspace: "⌫",
            BracketLeft: "[",
            BracketRight: "]",
            CapsLock: "⇪",
            Comma: ",",
            Delete: "⌦",
            End: "⇲",
            Enter: "↵",
            Escape: "⎋",
            Home: "⇱",
            Insert: "⎀",
            Minus: "-",
            NumLock: "⇭",
            NumpadAdd: "+",
            NumpadDecimal: ".",
            NumpadDivide: "/",
            NumpadEnter: "⌅",
            NumpadMultiply: "*",
            NumpadSubtract: "-",
            PageDown: "⇟",
            PageUp: "⇞",
            Pause: "⎊",
            Period: ".",
            PrintScreen: "⎙",
            Quote: "'",
            ScrollLock: "⤓",
            Semicolon: ";",
            Slash: "/",
            Space: "␣",
            Tab: "↹",
        };
        return map[key];
    };
    function getKeybind(keybind) {
        const key = global[keybind];

        // Remove undefined keys
        if (key == -1 || key == undefined || key.toLowerCase() === "undefined" || key.toLowerCase() === "unidentified") return null;

        // Truncate common keycodes
        if (key.startsWith("F") && key.length <= 3) return key;
        if (key.startsWith("Key") && key.length === 4) return config.graphical.oldUIStyle ? key[3].toLowerCase() : key[3]
        if (key.startsWith("Digit") && key.length === 6) return key[5];
        if (key.startsWith("Numpad") && key.length === 7) return key[6];

        // Return the raw keycode if it doesn't need to be truncated
        return truncateKeybind(key);
    };

    let tiles,
        branches,
        tiers = [],
        tankTree,
        measureSize = (x, y, colorIndex, { index, tier = 0 }) => {
            tiles.push({ x, y, colorIndex, index });
            if (tier) tiers[tier] = tiers[tier] === undefined ? y : Math.min(tiers[tier], y);
            let { upgrades } = global.mockups[parseInt(index)],
                xStart = x,
                cumulativeWidth = 1,
                maxHeight = 1,
                hasUpgrades = [],
                noUpgrades = [];
            for (let i = 0; i < upgrades.length; i++) {
                let upgrade = upgrades[i];
                if (global.mockups[upgrade.index].upgrades.length) {
                    hasUpgrades.push(upgrade);
                } else {
                    noUpgrades.push(upgrade);
                }
            }
            for (let i = 0; i < hasUpgrades.length; i++) {
                let upgrade = hasUpgrades[i],
                    spacing = 2 * Math.max(1, upgrade.tier - tier),
                    measure = measureSize(x, y + spacing, upgrade.upgradeColor ?? i, upgrade);
                branches.push([{ x, y: y + Math.sign(i) }, { x, y: y + spacing + 1 }]);
                if (i === hasUpgrades.length - 1 && !noUpgrades.length) {
                    branches.push([{ x: xStart, y: y + 1 }, { x, y: y + 1 }]);
                }
                x += measure.width;
                cumulativeWidth += measure.width;
                if (maxHeight < measure.height) maxHeight = measure.height;
            }
            y++;
            for (let i = 0; i < noUpgrades.length; i++) {
                let upgrade = noUpgrades[i],
                    height = 2 + upgrades.length;
                measureSize(x, y + 1 + i + Math.sign(hasUpgrades.length) * 2, upgrade.upgradeColor ?? i, upgrade);
                if (i === noUpgrades.length - 1) {
                    if (hasUpgrades.length > 1) cumulativeWidth++;
                    branches.push([{ x: xStart, y }, { x, y }]);
                    branches.push([{ x, y }, { x, y: y + noUpgrades.length + Math.sign(hasUpgrades.length) * 2 }]);
                }
                if (maxHeight < height) maxHeight = height;
            }
            return {
                width: cumulativeWidth,
                height: 2 + maxHeight,
            };
        };

    function generateTankTree(indexes) {
        tiles = [];
        branches = [];
        tiers = [];
        tankTree = { width: 0, height: 0 };
        let rightmostSoFar = 0;
        if (!Array.isArray(indexes)) indexes = [indexes];
        for (let index of indexes) {
            rightmostSoFar += 3 + measureSize(rightmostSoFar, 0, 0, { index }).width;
        }
        for (let { x, y } of tiles) {
            tankTree.width = Math.max(tankTree.width, x);
            tankTree.height = Math.max(tankTree.height, y);
        }
    };

    // Background clearing
    function clearScreen(clearColor, alpha, context) {
        context.fillStyle = clearColor;
        context.globalAlpha = alpha;
        context.fillRect(0, 0, global.screenWidth, global.screenHeight);
        context.globalAlpha = 1;
    }

    // Text functions
    const fontWidth = "bold";
    function measureText(text, fontSize, withHeight = false) {
        fontSize += config.graphical.fontSizeBoost;
        ctx[2].font = fontWidth + " " + fontSize + "px Ubuntu";
        let measurement = ctx[2].measureText(arrayifyText(text).reduce((a, b, i) => (i & 1) ? a : a + b, ""));
        return withHeight ? { width: measurement.width, height: fontSize } : measurement.width;
    }

    // Init stuff
    function arrayifyText(rawText) {
        //we want people to be able to use the section sign in writing too
        // string with double §           txt   col   txt                      txt
        // "...§text§§text§..." => [..., "text", "", "text", ...] => [..., "text§text", ...]
        // this code is balanced on tight threads, holy shit
        let textArrayRaw = rawText.split("§"),
            textArray = [];
        if (!(textArrayRaw.length & 1)) {
            textArrayRaw.unshift("");
        }
        while (textArrayRaw.length) {
            let first = textArrayRaw.shift();
            if (!textArrayRaw.length) {
                textArray.push(first);
            } else if (textArrayRaw[1]) {
                textArray.push(first, textArrayRaw.shift());
            } else {
                textArrayRaw.shift();
                textArray.push(first + "§" + textArrayRaw.shift(), textArrayRaw.shift());
            }
        }
        return textArray;
    }

    function drawText(rawText, x, y, size, defaultFillStyle, align = "left", center = false, fade = 1, stroke = true, context = ctx[2]) {
        let lines = ("" + rawText).split(/\r?\n/);
        if (lines.length > 1) {
            let s = size + config.graphical.fontSizeBoost,
                lineHeight = s + 2 * (s / 5);
            for (let l = 0; l < lines.length; l++) {
                drawText(lines[l], x, y + l * lineHeight, size, defaultFillStyle, align, center, fade, stroke, context);
            }
            return;
        }
        size += config.graphical.fontSizeBoost;
        // Get text dimensions and resize/reset the canvas
        let offset = size / 5,
            ratio = 1,
            textArray = arrayifyText(rawText),
            renderedFullText = textArray.reduce((a, b, i) => (i & 1) ? a : a + b, "");

        if (ratio !== 1) {
            size *= ratio;
        }
        context.font = "bold " + size + "px Ubuntu";

        let Xoffset = offset,
            Yoffset = (size + 2 * offset) / 2,
            alignMultiplier = 0;

        switch (align) {
            //case "left":
            //    //do nothing.
            //    break;
            case "center":
                alignMultiplier = 0.5;
                break;
            case "right":
                alignMultiplier = 1;
        }
        if (alignMultiplier) {
            Xoffset -= context.measureText(renderedFullText).width * alignMultiplier;
        }

        // Draw it
        let strokeRatio = typeof stroke === "number" ? stroke : config.graphical.fontStrokeRatio;
        context.lineWidth = (size + 1) / strokeRatio;
        context.textAlign = "left";
        context.textBaseline = "middle";
        context.strokeStyle = color.black;
        context.fillStyle = defaultFillStyle;
        context.save();
        context.lineCap = "round";
        context.lineJoin = "round";
        if (ratio !== 1) {
            context.scale(1 / ratio, 1 / ratio);
        }

        Xoffset += x * ratio - size / 4; //this extra size-dependant margin is a guess lol // apparently this guess worked out to be a hella good one
        Yoffset += y * ratio - Yoffset * (center ? 1.05 : 1.5);
        if (stroke) {
            context.strokeText(renderedFullText, Xoffset, Yoffset);
        }
        for (let i = 0; i < textArray.length; i++) {
            let str = textArray[i];

            // odd index = this is a color to set the fill style to
            if (i & 1) {

                //reset color to default
                if (str === "reset") {
                    context.fillStyle = defaultFillStyle;
                } else {
                    str = gameDraw.getColor(str) ?? str;
                }
                context.fillStyle = str;

            } else {
                // move forward a bit taking the width of the last piece of text + "kerning" between
                // the last letter of last text and the first letter of current text,
                // making it align perfectly with what we drew with strokeText earlier
                if (i) {
                    Xoffset += context.measureText(textArray[i - 2] + str).width - context.measureText(str).width;
                }
                context.fillText(str, Xoffset, Yoffset);
            }
        }
        context.restore();
    }

    // Gui drawing functions
    function scaleScreenRatio(by, unset) {
        global.screenWidth /= by;
        global.screenHeight /= by;
        ctx[0].scale(by, by);
        ctx[1].scale(by, by);
        ctx[2].scale(by, by);
        if (!unset) ratio *= by;
    };

    function drawGuiRect(x, y, length, height, stroke = false) {
        switch (stroke) {
            case true:
                ctx[2].strokeRect(x, y, length, height);
                break;
            case false:
                ctx[2].fillRect(x, y, length, height);
                break;
        }
    }

    function drawGuiCloseButton(x, y, width, height, alpha, hovered) {
        ctx[2].save();
        ctx[2].globalAlpha = alpha;
        ctx[2].fillStyle = color.red;
        if (hovered) {
            ctx[2].fillStyle = global.clickables.clicked
                ? gameDraw.mixColors(color.red, color.black, 76 / 256)
                : gameDraw.mixColors(color.red, color.guiwhite, 38 / 256);
        }
        drawGuiRect(x, y, width, height);
        ctx[2].lineWidth = width / 10;
        ctx[2].lineJoin = "round";
        gameDraw.setColor(ctx[2], color.black);
        drawGuiRect(x, y, width, height, true);
        ctx[2].strokeStyle = color.guiwhite;
        ctx[2].lineCap = "round";
        ctx[2].beginPath();
        ctx[2].moveTo(x + width * 0.25, y + height * 0.25);
        ctx[2].lineTo(x + width * 0.75, y + height * 0.75);
        ctx[2].moveTo(x + width * 0.75, y + height * 0.25);
        ctx[2].lineTo(x + width * 0.25, y + height * 0.75);
        ctx[2].stroke();
        ctx[2].restore();
    }

    function drawGuiCircle(x, y, radius, stroke = false) {
        ctx[2].beginPath();
        ctx[2].arc(x, y, radius, 0, Math.PI * 2);
        stroke ? ctx[2].stroke() : ctx[2].fill();
    }

    function drawGuiLine(x1, y1, x2, y2) {
        ctx[2].beginPath();
        ctx[2].lineTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
        ctx[2].lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
        ctx[2].closePath();
        ctx[2].stroke();
    }

    function drawBar(x1, x2, y, width, color, context = ctx[2]) {
        context.beginPath();
        context.lineCap = "round";
        context.lineWidth = width;
        if (color) context.strokeStyle = color;
        context.moveTo(x1, y);
        context.lineTo(x2, y);
        context.stroke();
    }


    function drawBarStroke(x1, y, width, color, h2) {
        ctx[2].lineWidth = 2.5;
        ctx[2].strokeStyle = color;
        ctx[2].beginPath();
        ctx[2].moveTo(x1, y);
        ctx[2].lineTo(x1 + width, y);
        ctx[2].arc(x1 + width, y + h2 / 2, h2 / 2, -Math.PI / 2, Math.PI / 2);
        ctx[2].lineTo(x1, y + h2);
        ctx[2].arc(x1, y + h2 / 2, h2 / 2, Math.PI / 2, -Math.PI / 2);
        ctx[2].stroke();
    }

    function drawBarAdvanced(x1, x2, y, width, color, h2) {
        ctx[2].beginPath();
        ctx[2].roundRect(x1 - width / 2, y - width / 2, x2 - x1 + width, h2 + width, [width / 2]);
        ctx[2].fillStyle = color;
        ctx[2].fill();
    }

    function drawButton(x, y, width, height, alpha, type = "rect", text, textSize, color1, color2, color3, clickable = false, clickType, clickableRatio, options = {}) {
        let index = options.index;        

        // If width is set to true, that means we want to calculate it on the text's length.
        if (width == true) width = measureText(text, height);
        // Set the clickable's position
        if (clickable) {
            switch (index) {
                case false:
                    global.clickables[clickType].set((x - width / 2) * clickableRatio, y * clickableRatio, width * clickableRatio, height * clickableRatio);
                    break;
                default:
                    global.clickables[clickType].place(index, (x - width / 2) * clickableRatio, y * clickableRatio, width * clickableRatio, height * clickableRatio);
                    break;
            }
        }
        let hover = false;
        if (clickable) hover = global.clickables[clickType].check({ x: global.mouse.x, y: global.mouse.y });
        if (options.close) {
            drawGuiCloseButton(x - width / 2, y, width, height, alpha, hover === true || (index !== false && hover == index));
            return;
        }
        // Draw boxes
        ctx[2].globalAlpha = /*0.5 * */alpha;
        ctx[2].fillStyle = color1 ? color1 : color.grey;
        if (type == "rect") drawGuiRect(x - width / 2, y, width, height);
        else if (type == "bar") drawBar(x - width / 2, x + width / 2, y + height / 2, height, color1 ? color1 : color.grey);
        ctx[2].globalAlpha = 0.2 * alpha;
        // Shaders
        if (clickable && (index !== false && hover == index) || hover === true) {
            if (global.clickables.clicked) {
                ctx[2].globalAlpha = 0.2 * alpha;
                ctx[2].fillStyle = color.black;
            } else {
                ctx[2].globalAlpha = 0.15 * alpha;
                ctx[2].fillStyle = color.guiwhite;
            }
            if (type == "rect") drawGuiRect(x - width / 2, y, width, height);
            else if (type == "bar") drawBar(x - width / 2, x + width / 2, y + height / 2, height, false)

        }
        ctx[2].fillStyle = color2 ? color2 : color.black;
        if (type == "rect") drawGuiRect(x - width / 2, y + height * 0.6, width, height * 0.4);
        else if (type == "bar") drawBar(x - width / 1.9, x + width / 1.9, y + height * 0.7, height * 0.6, color2 ? color2 : color.black);
        ctx[2].globalAlpha = 1 * alpha;
        ctx[2].fillStyle = color.guiwhite;
        ctx[2].strokeStyle = color.black;

        // Draw text
        if (text) drawText(text, x, y + height * 0.5, textSize ? textSize : height * 0.6, color.guiwhite, "center", true, 1, options.textOutline ??= true);

        // Draw the borders
        ctx[2].strokeStyle = color3 ? color3 : color.black;
        ctx[2].lineWidth = 3;
        if (type == "rect") drawGuiRect(x - width / 2, y, width, height, true);
        else if (type == "bar") drawBarStroke(x - width / 2, y, width, color3 ? color3 : color.black, height);
    }
    let wallRects = [], wallStrokes = [];

    function wallExposed(id, x1, y1, x2, y2, flip) {
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
        if (!len) return null;
        const nx = flip * dy / len, ny = -flip * dx / len;
        const vertical = Math.abs(nx) > 0.999;
        if (!vertical && Math.abs(ny) < 0.999) return null;
        const probe = vertical ? x1 + nx * 10 : y1 + ny * 10;
        const start = vertical ? y1 : x1;
        const end = vertical ? y2 : x2;
        const span = end - start;
        const lo = Math.min(start, end), hi = Math.max(start, end);
        const covered = [];
        for (const r of wallRects) {
            if (r.id === id) continue;
            if (vertical ? probe < r.x0 || probe > r.x1 : probe < r.y0 || probe > r.y1) continue;
            const a = Math.max(lo, vertical ? r.y0 : r.x0);
            const b = Math.min(hi, vertical ? r.y1 : r.x1);
            if (b <= a) continue;
            let t0 = (a - start) / span, t1 = (b - start) / span;
            if (t0 > t1) [t0, t1] = [t1, t0];
            covered.push([Math.max(0, t0), Math.min(1, t1)]);
        }
        if (!covered.length) return null;
        covered.sort((a, b) => a[0] - b[0]);
        const exposed = [];
        let t = 0;
        for (const [a, b] of covered) {
            if (a > t + 0.5 / len) exposed.push([t, a]);
            if (b > t) t = b;
            if (t >= 1) break;
        }
        if (t < 1 - 0.5 / len) exposed.push([t, 1]);
        return exposed;
    }

    // Entity drawing (this is a function that makes a function)
    const drawEntity = (() => {
        let drawPolyImgs = [],
        drawPoly3D = new Map(),
        drawPoly4D = new Map(),
        outlineX = new Float32Array(384),
        outlineY = new Float32Array(384),
        outlineSX = new Float32Array(384),
        outlineSY = new Float32Array(384),
        outlineVis = new Uint8Array(384),
        outlineExp = new Uint8Array(384),
        cameraFor3dProjection = { x: 0, y: 0, z: -1 },
        cameraFor4dProjection = { x: 0, y: 0, z: 0, w: -1 },
        projectPoint3d = p => {
            if (p.z == 0) return p;
            p.x /= p.z - cameraFor3dProjection.z;
            p.y /= p.z - cameraFor3dProjection.z;
            p.z = 0;
            return p;
        },
        projectPoint4d = p => {
            if (p.w == 0) return projectPoint3d(p);
            p.x /= p.w - cameraFor4dProjection.w;
            p.y /= p.w - cameraFor4dProjection.w;
            p.z /= p.w - cameraFor4dProjection.w;
            p.w = 0;
            return projectPoint3d(p);
        },
        rotatePointXY = (p, angle) => {
            let q = {
                x: 0,
                y: 0,
                z: 0
            };
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            q.x = p.x * cos + p.z * sin;
            q.z = -p.x * sin + p.z * cos;
            q.y = p.y * cos - q.z * sin;
            q.z = p.y * sin + q.z * cos;
            return q;
        },
        rotatePointXYZ = (p, angle) => {
            let q = {
                x: 0,
                y: 0,
                z: 0,
                w: 0
            };
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            q.x = p.x * cos + p.z * sin;
            q.z = -p.x * sin + p.z * cos;
            q.y = p.y * cos - q.z * sin;
            q.z = p.y * sin + q.z * cos;
            let y = q.y;
            q.y = y * cos - p.w * sin;
            q.w = y * sin + p.w * cos;
            let z = q.z;
            q.z = z * cos - p.w * sin;
            q.w = z * sin + p.w * cos;
            return q;
        },
        distanceBetweenPointsSquared3d = (a, b) => {
            let dx = b.x - a.x,
                dy = b.y - a.y,
                dz = b.z - a.z;
            return dx * dx + dy * dy + dz * dz;
        },
        distanceBetweenPointsSquared4d = (a, b) => {
            let dx = b.x - a.x,
                dy = b.y - a.y,
                dz = b.z - a.z,
                dw = b.w - a.w;
            return dx * dx + dy * dy + dz * dz + dw * dw;
        },
        sortSides3d = (arr, a, b) => {
            let aAvgZ = 0,
                bAvgZ = 0,
                aDist = 0,
                bDist = 0;
            for (let i = 0; i < a.length; ++i) {
                aAvgZ += arr[a[i]].z;
                aDist += distanceBetweenPointsSquared3d(
                    cameraFor3dProjection,
                    arr[a[i]]
                );
            }
            for (let i = 0; i < b.length; ++i) {
                bAvgZ += arr[b[i]].z;
                bDist += distanceBetweenPointsSquared3d(
                    cameraFor3dProjection,
                    arr[b[i]]
                );
            }
            aAvgZ /= a.length;
            bAvgZ /= b.length;
            aDist /= a.length * a.length;
            bDist /= b.length * b.length;
            return (bAvgZ - aAvgZ) * 1e3 + (bDist - aDist);
        },
        sortSides4d = (arr, a, b) => {
            let aAvgW = 0,
                bAvgW = 0,
                aDist = 0,
                bDist = 0;
            for (let i = 0; i < a.length; ++i) {
                aAvgW += arr[a[i]].w;
                aDist += distanceBetweenPointsSquared4d(
                    cameraFor4dProjection,
                    arr[a[i]]
                );
            }
            for (let i = 0; i < b.length; ++i) {
                bAvgW += arr[b[i]].w;
                bDist += distanceBetweenPointsSquared4d(
                    cameraFor4dProjection,
                    arr[b[i]]
                );
            }
            aAvgW /= a.length;
            bAvgW /= b.length;
            aDist /= a.length * a.length;
            bDist /= b.length * b.length;
            return (
                ((bAvgW - aAvgW) * 1e3 + (bDist - aDist)) * 1e3 +
                sortSides3d(arr, a, b)
            );
        },
        DEAIC = (assignedContext, Alpha, shape, glow, gunLength, turretsLength) => { // AKA: Draw entity as image check
            if (global.gameUpdate && config.graphical.fancyAnimations && Alpha < 1 && assignedContext != ctx2) {
                if (config.graphical.optimizeMode) {
                    if (gunLength > 0 || turretsLength > 0 || glow.radius) return true;
                    return false;
                } else if (shape !== 0 || gunLength > 0 || turretsLength > 0 || glow.radius) {
                    return true;
                }
            }
            return false;
        },
        // Draw body function, (AKA: drawPoly)
        drawBody = (context, centerX, centerY, radius, sides, angle = 0, borderless, fill, imageInterpolation, hasGlow = false) => {
            const wireframes = config.graphical.wireframes;
            fill = fill && !wireframes;
            try {
                // Start drawing
                context.beginPath();
                if (sides instanceof Array) {
                    let dx = Math.cos(angle);
                    let dy = Math.sin(angle);
                    for (let [x, y] of sides)
                        context.lineTo(
                            centerX + radius * (x * dx - y * dy),
                            centerY + radius * (y * dx + x * dy)
                        );
                } else {
                    if ("string" === typeof sides) {
                        if (sides.startsWith("image=")) {
                            let img = drawPolyImgs[sides];
                            if (!img) {
                                const defaultDirectory = sides.startsWith("image=/");
                                const clientRootDirectory = sides.startsWith("image=./");
                                const onlineDirectory = sides.startsWith("image=https");
                                img = drawPolyImgs[sides] = new Image();
                                img.src =
                                defaultDirectory ?
                                `${sides.slice(6)}` :
                                clientRootDirectory || onlineDirectory ?
                                `${onlineDirectory ? sides.slice(6) : sides.slice(7)}` :
                                missingTextureSrc;
                                img.onerror = function() {
                                    this.src = missingTextureSrc;
                                }
                            }

                            context.translate(centerX, centerY);
                            context.rotate(angle);
                            context.imageSmoothingEnabled = imageInterpolation;
                            const imageSize = radius / 0.9;
                            context.drawImage(img, -imageSize, -imageSize, imageSize * 2, imageSize * 2);
                            context.imageSmoothingEnabled = true;
                            context.rotate(-angle);
                            context.translate(-centerX, -centerY);
                            return;
                        }
                        if (sides.startsWith("3d=")) {
                            let polygon3d = drawPoly3D.get(sides);
                            if (!polygon3d) {
                                let dividedParts = sides.slice(3).split("/");
                                let vertexesRaw = dividedParts[0].split(",").map(Number);
                                if (vertexesRaw.length % 3 != 0) throw new Error(`3D Shape cannot be rendered. Vertexes count: ${vertexesRaw.length / 3}`);
                                let vertexes = Array(vertexesRaw.length / 3);
                                for (let i = 0; i < vertexesRaw.length; i += 3) {
                                    vertexes[i / 3] = {
                                        x: vertexesRaw[i],
                                        y: vertexesRaw[i + 1],
                                        z: vertexesRaw[i + 2]
                                    };
                                }
                                let indicesRaw = dividedParts[1].split(";");
                                let indices = [];
                                for (let i = 0; i < indicesRaw.length; ++i) {
                                    indices.push(indicesRaw[i].split(",").map(Number));
                                }
                                // Optional 4th "/" segment: one colour per face (e.g. "pureWhite,pureBlack,...").
                                let faceColors = null;
                                if (dividedParts[3]) {
                                    faceColors = dividedParts[3].split(",").map(tok => {
                                        tok = (tok || "").trim();
                                        if (!tok) return null;
                                        try {
                                            return gameDraw.modifyColor(tok.includes(" ") ? tok : tok + " 0 1 0 false");
                                        } catch (e) { return null; }
                                    });
                                }
                                polygon3d = {
                                    vertexes,
                                    indices,
                                    multiplier: Number(dividedParts[2]),
                                    faceColors
                                };
                                drawPoly3D.set(sides, polygon3d);
                            }
                            const rotated = polygon3d.vertexes
                                .slice()
                                .map(p => rotatePointXY(p, angle));
                            const sortedSides = polygon3d.indices
                                .slice()
                                .sort((a, b) => sortSides3d(rotated, a, b));
                            context.lineWidth /= 2;
                            const size = radius * polygon3d.multiplier;
                            const defaultFill = context.fillStyle;
                            for (const sides of sortedSides) {
                                if (polygon3d.faceColors) {
                                    const fi = polygon3d.indices.indexOf(sides);
                                    const fc = fi >= 0 ? polygon3d.faceColors[fi] : null;
                                    context.fillStyle = fc || defaultFill;
                                }
                                context.beginPath();
                                for (let i = 0; i < sides.length; ++i) {
                                    const a = projectPoint3d(rotated[sides[i]]);
                                    const b = projectPoint3d(
                                        rotated[sides[(i + 1) % sides.length]]
                                    );
                                    context.lineTo(
                                        centerX + a.x * size,
                                        centerY + a.y * size,
                                        centerX + b.x * size,
                                        centerY + b.y * size
                                    );
                                }
                                context.closePath();
                                context.fill();
                                context.stroke();
                            }
                            if (polygon3d.faceColors) context.fillStyle = defaultFill;
                            return;
                        }
                        if (sides.startsWith("4d=")) {
                            let polygon4d = drawPoly4D.get(sides);
                            if (!polygon4d) {
                                let dividedParts = sides.slice(3).split("/");
                                let vertexesRaw = dividedParts[0].split(",").map(Number);
                                if (vertexesRaw.length % 4 != 0) throw new Error(`4D Shape cannot be rendered. Vertexes count: ${vertexesRaw.length / 4}`);
                                let vertexes = Array(vertexesRaw.length / 4);
                                for (let i = 0; i < vertexesRaw.length; i += 4) {
                                    vertexes[i / 4] = {
                                        x: vertexesRaw[i],
                                        y: vertexesRaw[i + 1],
                                        z: vertexesRaw[i + 2],
                                        w: vertexesRaw[i + 3]
                                    };
                                }
                                let indicesRaw = dividedParts[1].split(";");
                                let indices = [];
                                for (let i = 0; i < indicesRaw.length; ++i) {
                                    indices.push(indicesRaw[i].split(",").map(Number));
                                }
                                let faceColors = null;
                                if (dividedParts[3]) {
                                    faceColors = dividedParts[3].split(",").map(tok => {
                                        tok = (tok || "").trim();
                                        if (!tok) return null;
                                        try {
                                            return gameDraw.modifyColor(tok.includes(" ") ? tok : tok + " 0 1 0 false");
                                        } catch (e) { return null; }
                                    });
                                }
                                polygon4d = {
                                    vertexes,
                                    indices,
                                    multiplier: Number(dividedParts[2]),
                                    faceColors
                                };
                                drawPoly4D.set(sides, polygon4d);
                            }
                            const rotated = polygon4d.vertexes
                                .slice()
                                .map(p => rotatePointXYZ(p, angle));
                            const sortedSides = polygon4d.indices
                                .slice()
                                .sort((a, b) => sortSides4d(rotated, a, b));
                            context.lineWidth /= 2;
                            const size = radius * polygon4d.multiplier;
                            const defaultFill = context.fillStyle;
                            for (const sides of sortedSides) {
                                if (polygon4d.faceColors) {
                                    const fi = polygon4d.indices.indexOf(sides);
                                    const fc = fi >= 0 ? polygon4d.faceColors[fi] : null;
                                    context.fillStyle = fc || defaultFill;
                                }
                                context.beginPath();
                                for (let i = 0; i < sides.length; ++i) {
                                    const a = projectPoint4d(rotated[sides[i]]);
                                    const b = projectPoint4d(
                                        rotated[sides[(i + 1) % sides.length]]
                                    );
                                    context.lineTo(
                                        centerX + a.x * size,
                                        centerY + a.y * size,
                                        centerX + b.x * size,
                                        centerY + b.y * size
                                    );
                                }
                                context.closePath();
                                context.fill();
                                context.stroke();
                            }
                            if (polygon4d.faceColors) context.fillStyle = defaultFill;
                            return;
                        }
                        let path = new Path2D(sides);
                        context.save();
                        context.translate(centerX, centerY);
                        context.scale(radius, radius);
                        context.lineWidth /= radius;
                        context.rotate(angle);
                        context.lineWidth *= fill ? 1 : 0.5; // Maintain constant border width
                        if (!borderless) context.stroke(path);
                        if (fill) context.fill(path);
                        context.restore();
                        return;
                    }
                    angle += sides % 2 ? 0 : Math.PI / sides;
                }
                if (!sides) {
                    // Circle
                    let fillcolor = context.fillStyle;
                    let strokecolor = context.strokeStyle;
                    let borderRadius = context.globalAlpha < 1 ? 4 : 2;
                    switch (hasGlow) {
                        case true:
                            context.arc(centerX, centerY, radius, 0, 2 * Math.PI);
                            context.fillStyle = strokecolor;
                            context.lineWidth *= fill ? 1 : 0.5; // Maintain constant border width
                            if (!borderless) context.stroke();
                            break;
                        default:
                            context.arc(centerX, centerY, radius + (wireframes ? 0 : context.lineWidth / borderRadius), 0, 2 * Math.PI);
                            context.fillStyle = strokecolor;
                            context.lineWidth /= 2; // Maintain constant border width
                            if (!borderless) {
                                if (wireframes) context.stroke();
                                else switch (context.globalAlpha) {
                                    case 1:
                                        context.fill();
                                        break;
                                    default:
                                        context.stroke();
                                        break;
                                }
                            }
                            break;
                    }
                    context.closePath();
                    context.beginPath();
                    context.fillStyle = fillcolor;
                    context.arc(centerX, centerY, radius * fill, 0, 2 * Math.PI);
                    if (fill) context.fill();
                    context.closePath();
                    return;
                } else if (0 > sides) {
                    // Star
                    if (config.graphical.pointy) context.lineJoin = "miter";
                    sides = -sides;
                    angle += (sides % 1) * Math.PI * 2;
                    sides = Math.floor(sides);
                    let dip = 1 - 6 / (sides ** 2);
                    context.moveTo(centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle));
                    context.lineWidth *= fill ? 1 : 0.5; // Maintain constant border width
                    for (let i = 0; i < sides; i++) {
                        let htheta = ((i + 0.5) / sides) * 2 * Math.PI + angle,
                            theta = ((i + 1) / sides) * 2 * Math.PI + angle,
                            cx = centerX + radius * dip * Math.cos(htheta),
                            cy = centerY + radius * dip * Math.sin(htheta),
                            px = centerX + radius * Math.cos(theta),
                            py = centerY + radius * Math.sin(theta);
                        if (config.graphical.curvyTraps) {
                            context.quadraticCurveTo(cx, cy, px, py);
                        } else {
                            context.lineTo(cx, cy);
                            context.lineTo(px, py);
                        }
                    }
                } else if (0 < sides) {
                    // Polygon
                    angle += (sides % 1) * Math.PI * 2;
                    sides = Math.floor(sides);
                    context.lineWidth *= fill ? 1 : 0.5; // Maintain constant border width
                    for (let i = 0; i < sides; i++) {
                        let theta = (i / sides) * 2 * Math.PI + angle;
                        context.lineTo(centerX + radius * Math.cos(theta), centerY + radius * Math.sin(theta));
                    }
                }
                context.closePath();
                if (!borderless) context.stroke();
                if (fill) context.fill();
                context.lineJoin = "round";
            } catch (e) { // this actually prevents to panic the client. so we will just call "resizeEvent()".
                resizeEvent();
                console.error(`CanvasRenderingContext2D error: ${e}`);
            }
        },
        outline = (x, y, radius, sides, angle) => {
            let n = 0;
            const push = (u, v) => {
                outlineX[n] = x + u * radius;
                outlineY[n] = y + v * radius;
                n++;
            };
            if (sides instanceof Array) {
                const cosA = Math.cos(angle), sinA = Math.sin(angle);
                for (const [px, py] of sides) push(px * cosA - py * sinA, py * cosA + px * sinA);
                return n;
            }
            if (!sides) { // circle: match the smooth body arc
                const steps = Math.min(128, Math.max(24, Math.ceil(radius)));
                for (let i = 0; i < steps; i++) {
                    const t = (i / steps) * Math.PI * 2;
                    push(Math.cos(t), Math.sin(t));
                }
                return n;
            }
            angle += sides % 2 ? 0 : Math.PI / sides; // same half-step as drawBody
            if (sides < 0) { // star
                sides = -sides;
                angle += (sides % 1) * Math.PI * 2;
                sides = Math.floor(sides);
                const dip = 1 - 6 / (sides ** 2);
                push(Math.cos(angle), Math.sin(angle));
                for (let i = 0; i < sides; i++) {
                    const htheta = ((i + 0.5) / sides) * 2 * Math.PI + angle;
                    const theta = ((i + 1) / sides) * 2 * Math.PI + angle;
                    push(dip * Math.cos(htheta), dip * Math.sin(htheta));
                    push(Math.cos(theta), Math.sin(theta));
                }
                return n - 1; // the closing point repeats the first
            }
            angle += (sides % 1) * Math.PI * 2;
            for (let i = 0, c = Math.floor(sides); i < c; i++) {
                const theta = (i / c) * 2 * Math.PI + angle;
                push(Math.cos(theta), Math.sin(theta));
            }
            return n;
        },
        sweepSide = (context, x, y, radius, sides, angle, px, py, scale, fill, stroke, width, alpha, borderless = false, wallId = null) => {
            if (!(scale > 1) || typeof fill !== "string") return;
            const n = outline(x, y, radius, sides, angle);
            if (n < 3) return;
            let area = 0, visible = false;
            for (let i = 0; i < n; i++) {
                outlineSX[i] = px + scale * (outlineX[i] - px);
                outlineSY[i] = py + scale * (outlineY[i] - py);
            }
            for (let i = 0, j = n - 1; i < n; j = i++) area += outlineX[j] * outlineY[i] - outlineX[i] * outlineY[j];
            const flip = area > 0 ? 1 : -1;
            for (let i = 0; i < n; i++) {
                const j = i + 1 === n ? 0 : i + 1;
                const ex = outlineX[j] - outlineX[i], ey = outlineY[j] - outlineY[i];
                const facing = flip * ey * (px - outlineX[i]) - flip * ex * (py - outlineY[i]) > 0;
                outlineVis[i] = facing ? 1 : 0;
                if (facing) visible = true;
            }
            if (!visible) return;

            context.save();
            context.globalAlpha = alpha;
            context.fillStyle = fill;
            context.strokeStyle = stroke;
            const lineWidth = Math.max(1, width * SIDE_BORDER);
            context.lineWidth = lineWidth;
            context.lineJoin = context.lineCap = config.graphical.sharpEdges ? "miter" : "round";

            context.beginPath();
            for (let i = 0; i < n; i++) {
                if (!outlineVis[i]) continue;
                const j = i + 1 === n ? 0 : i + 1;
                context.moveTo(outlineX[i], outlineY[i]);
                context.lineTo(outlineX[j], outlineY[j]);
                context.lineTo(outlineSX[j], outlineSY[j]);
                context.lineTo(outlineSX[i], outlineSY[i]);
                context.closePath();
            }
            context.fill();

            if (!borderless) {
                const path = wallId === null ? context : new Path2D();
                if (wallId === null) context.beginPath();
                else outlineExp.fill(0, 0, n);
                for (let i = 0; i < n; i++) {
                    if (!outlineVis[i]) continue;
                    const j = i + 1 === n ? 0 : i + 1;
                    const x1 = outlineX[i], y1 = outlineY[i], x2 = outlineX[j], y2 = outlineY[j];
                    const ranges = wallId === null ? null : wallExposed(wallId, x1, y1, x2, y2, flip);
                    if (!ranges) {
                        path.moveTo(x1, y1);
                        path.lineTo(x2, y2);
                        if (wallId !== null) outlineExp[i] = outlineExp[j] = 1;
                        continue;
                    }
                    const dx = x2 - x1, dy = y2 - y1;
                    for (const [a, b] of ranges) {
                        path.moveTo(x1 + dx * a, y1 + dy * a);
                        path.lineTo(x1 + dx * b, y1 + dy * b);
                        if (wallId !== null) {
                            if (a <= 0) outlineExp[i] = 1;
                            if (b >= 1) outlineExp[j] = 1;
                        }
                    }
                }
                const smooth = !sides;
                for (let i = 0; i < n; i++) {
                    const curr = outlineVis[i], prev = outlineVis[i === 0 ? n - 1 : i - 1];
                    if (!curr && !prev) continue;
                    if (smooth && curr && prev) continue;
                    if (wallId !== null && !outlineExp[i]) continue;
                    path.moveTo(outlineX[i], outlineY[i]);
                    path.lineTo(outlineSX[i], outlineSY[i]);
                }
                if (wallId === null) context.stroke();
                else wallStrokes.push({
                    context, path, color: stroke, alpha, lineWidth,
                    lineJoin: context.lineJoin, lineCap: context.lineCap
                });
            }
            context.restore();
        },
        // Draw gun function, (AKA: drawTrapezoid)
        drawGun = (context, x, y, length, height, aspect, angle, borderless, fill, alpha, strokeWidth, position, sideContext = null, projection = null) => {
            let h = [];
            h = aspect > 0 ? [height * aspect, height] : [height, -height * aspect];
            fill = fill && !config.graphical.wireframes;

            // Construct a trapezoid at angle 0
            let points = [],
                sinT = Math.sin(angle),
                cosT = Math.cos(angle);
            points.push([-position, h[1]]);
            points.push([length * 2 - position, h[0]]);
            points.push([length * 2 - position, -h[0]]);
            points.push([-position, -h[1]]);
            context.globalAlpha = alpha;
            context.lineWidth *= strokeWidth;
            context.lineWidth *= fill ? 1 : 0.5; // Maintain constant border width

            const world = points.map(([px, py]) => [px * cosT - py * sinT + x, px * sinT + py * cosT + y]);
            if (projection && fill) {
                sweepSide(sideContext || context, 0, 0, 1, world, 0, projection.x, projection.y, projection.scale,
                    context.fillStyle, context.strokeStyle, context.lineWidth, alpha, !!borderless);
            }

            context.beginPath();
            const face = projection ? world.map(([px, py]) => [
                projection.x + projection.scale * (px - projection.x),
                projection.y + projection.scale * (py - projection.y)
            ]) : world;
            for (const [px, py] of face) context.lineTo(px, py);
            context.closePath();
            if (!borderless) context.stroke();
            context.lineWidth /= fill ? 1 : 0.5; // Maintain constant border width
            if (fill) context.fill();
            context.globalAlpha = 1;
        },
        drawGunBox = (context, x, y, length, height, aspect, angle, position, pad) => {
            const h = aspect > 0 ? [height * aspect, height] : [height, -height * aspect],
                cos = Math.cos(angle),
                sin = Math.sin(angle),
                points = [[-position, h[1]], [length * 2 - position, h[0]], [length * 2 - position, -h[0]], [-position, -h[1]]]
                    .map(([a, b]) => [x + a * cos - b * sin, y + a * sin + b * cos]),
                xs = points.map(p => p[0]),
                ys = points.map(p => p[1]),
                left = Math.min(...xs) - pad,
                top = Math.min(...ys) - pad;
            context.fillRect(left, top, Math.max(...xs) - left + pad, Math.max(...ys) - top + pad);
        };
        // The actual drawEntity function
        return (baseColor, x, y, instance, ratio, alpha = 1, scale = 1, lineWidthMult = 1, rot = 0, turretsObeyRot = false, assignedContext = false, turretInfo = false, render = instance.render, smoothsize = false, flat = false, projection = null) => {
            // --- Fast early exit for invisible objects ---
            const fade = turretInfo ? 1 : render.status.getFade();
            if (fade === 0 || alpha === 0) return;

            const alphaFade = fade * alpha * (config.graphical.alphaLarge && !assignedContext ? Math.min(1, Math.max(0.2, 120 / instance.size)) : 1);
            if (!global.gameUpdate && alphaFade < 0.5) return;

            // --- Context setup with minimal state changes ---
            let context = assignedContext || ctx[1];
            const indexStr = instance.index;
            const indexes = indexStr.split("-");
            const mockupIndex = +indexes[0];
            const m = global.mockups[mockupIndex] || global.missingno[0];
            const dmcaDesign = config.game.dmcaMode && (m.censor & 2);
            const source = turretInfo === false ? instance : turretInfo;
            const hasHighLayer = (m.turrets || []).some(t => t.layer > 0) || (m.props || []).some(p => p.layer > 0);
            const skin = instance.nameplate && !hasHighLayer && skinShape(instance.name);

            // --- Size calculations with cached values ---
            const instSize = instance.size;
            let drawSize = smoothsize ? scale * ratio * smoothsize : scale * ratio * instSize;

            if (global.gameUpdate && fade !== 1) {
                drawSize *= config.graphical.fancyAnimations ?
                    (1 + 0.5 * (1 - fade)) :
                    (1 - 2 * (1 - fade));

                if (drawSize < 0) drawSize = scale * ratio * instSize;
            }

            // --- Early optimization for small or distant objects ---
            if (drawSize < 0.1) return;

            // --- Find upper turrets and props with optimized loop ---
            const turrets = instance.isImage ? source.turrets : [...source.turrets, ...m.props];
            if (m.props) turrets.sort((a, b) => a.layer - b.layer);

            // --- Gun positions with single update ---
            source.guns.update();

            // --- Fancy canvas with reduced state setup ---
            let xx = x, yy = y;
            // --- 3D mode ---
            const sizeRatio = (drawSize / m.size) * m.realSize;
            const isPlayer = instance.id === gui.playerid;
            const isWall = isWallMockup(m);
            let proj = null;
            if (config.graphical.threeDimensional && !flat && !dmcaDesign && !isPlayer && projection !== false && (typeof m.shape === "number" || m.shape instanceof Array)) {
                proj = projection && projection.scale ? projection : {
                    x: global.screenWidth / 2 + (global.player.screenx || 0),
                    y: global.screenHeight / 2 + (global.player.screeny || 0),
                    scale: isWall ? WALL_SCALE : BODY_SCALE
                };
            }
            const useFancyCanvas = !dmcaDesign && DEAIC(assignedContext, alphaFade, m.shape, m.glow, source.guns.length, turrets.length);

            if (useFancyCanvas) {
                context = ctx2;
                context.canvas.width = context.canvas.height = drawSize * m.position.axis + (ratio * 20 + (proj ? sizeRatio * proj.scale : 0)) * m.position.axis;
                xx = context.canvas.width / 2 - (drawSize * m.position.axis * m.position.middle.x * Math.cos(rot)) / 4;
                yy = context.canvas.height / 2 - (drawSize * m.position.axis * m.position.middle.x * Math.sin(rot)) / 4;
                if (proj) proj = { x: proj.x - x + xx, y: proj.y - y + yy, scale: proj.scale };
                context.translate(0.5, 0.5);
            } else if (alphaFade < 0.5 && !config.graphical.fancyAnimations) {
                return;
            }
            const faceX = proj ? proj.x + proj.scale * (xx - proj.x) : xx;
            const faceY = proj ? proj.y + proj.scale * (yy - proj.y) : yy;
            const faceRadius = proj ? sizeRatio * proj.scale : sizeRatio;

            // --- Batch context property settings ---
            const sharp = config.graphical.sharpEdges;
            const minBorder = config.graphical.mininumBorderChunk;
            const borderChunk = config.graphical.borderChunk;
            const initStrokeWidth = lineWidthMult * Math.max(minBorder, ratio * borderChunk);

            context.lineCap = sharp ? "miter" : "round";
            context.lineJoin = sharp ? "miter" : "round";
            context.lineWidth = initStrokeWidth;

            // 3D side layer
            const sideContext = useFancyCanvas || (global.advanced && global.advanced.blackout.active) ? context : ctx[0];
            const sideAlpha = !useFancyCanvas && alphaFade < 1 && config.graphical.fancyAnimations ? alphaFade : 1;

            const dmcaZoom = ratio;
            if (dmcaDesign) {
                context.fillStyle = "#000000";
                context.globalAlpha = alphaFade < 1 && config.graphical.fancyAnimations ? alphaFade : 1;
            }

            // --- Draw turrets beneath with cached values ---
            for (let i = 0; i < turrets.length; i++) {
                let t = turrets[i];
                if (t.isProp) t = util.requestEntityImage(t);
                // Cache facing calculation
                if (t.lerpedFacing === undefined) {
                    t.lerpedFacing = t.facing;
                } else {
                    t.lerpedFacing = util.lerpAngle(t.lerpedFacing, t.facing, 0.1, true);
                }
                t.invuln = instance.invuln;
                if (!t.layer) {
                    const ang = t.direction + t.angle + rot;
                    const len = t.offset * drawSize;
                    const facing = t.forceAngle === null || t.forceAngle === undefined ? (t.mirrorMasterAngle || turretsObeyRot) ? rot + t.angle : t.lerpedFacing : t.angle;
                    const cosAng = Math.cos(ang);
                    const sinAng = Math.sin(ang);

                    context.lineWidth = initStrokeWidth * t.strokeWidth;

                    drawEntity(
                        baseColor,
                        xx + len * cosAng,
                        yy + len * sinAng,
                        t,
                        ratio,
                        1,
                        (drawSize / ratio / t.size) * t.sizeFactor,
                        lineWidthMult,
                        facing,
                        turretsObeyRot,
                        context,
                        t,
                        render,
                        false,
                        flat,
                        t.offset ? proj || false : false
                    );
                }
            }

            // --- Gun positions/config with minimal property access ---
            const positions = source.guns.getPositions();
            const gunConfig = source.guns.getConfig();
            const statusColor = render.status.getColor();
            const blend = render.status.getBlend();

            const sourceGuns = source.guns;
            const gunLength = sourceGuns.length;

            for (let drawAbove = 0; drawAbove < 2; ++drawAbove) {
                // Draw guns for current layer
                for (let i = 0; i < gunLength; ++i) {
                    const g = gunConfig[i];

                    // Skip guns not in current drawing pass
                    if ((drawAbove === 0 && g.drawAbove) || (drawAbove === 1 && !g.drawAbove)) {
                        continue;
                    }

                    context.lineWidth = initStrokeWidth;

                    // Cache angle calculations
                    const gAngle = g.angle + rot;
                    const gunAngle = g.direction + gAngle;
                    const cosGunAngle = Math.cos(gunAngle);
                    const sinGunAngle = Math.sin(gunAngle);

                    const gx = g.offset * cosGunAngle;
                    const gy = g.offset * sinGunAngle;

                    if (dmcaDesign) {
                        context.fillStyle = "#000000";
                        drawGunBox(context, xx + drawSize * gx, yy + drawSize * gy, drawSize * g.length / 2, drawSize * g.width / 2, g.aspect, gAngle, drawSize * positions[i], 5 * dmcaZoom);
                        continue;
                    }

                    // Minimize color calculations
                    let gunColor = g.color == null ? color.grey : gameDraw.modifyColor(g.color, baseColor);
                    const gunAlpha = g.alpha === undefined ? 1 : g.alpha;
                    let mixedColor = gameDraw.mixColors(gunColor, statusColor, blend);
                    global.gameUpdate && instance.invuln !== 0 && 100 > (Date.now() - instance.invuln) % 200 && ((mixedColor = gameDraw.mixColors(gunColor, gameDraw.getColor("veryLightGrey"), 0.3)));
                    gameDraw.setColor(context, mixedColor);

                    // Draw gun with precalculated values
                    drawGun(
                        context,
                        xx + drawSize * gx,
                        yy + drawSize * gy,
                        drawSize * g.length / 2,
                        drawSize * g.width / 2,
                        g.aspect,
                        gAngle,
                        g.borderless,
                        g.drawFill,
                        gunAlpha,
                        g.strokeWidth,
                        drawSize * positions[i],
                        sideContext,
                        proj
                    );
                }

                // Draw body between gun layers
                if (drawAbove === 0 && dmcaDesign) {
                    const half = sizeRatio + 11 * dmcaZoom;
                    context.fillStyle = "#000000";
                    context.fillRect(xx - half, yy - half, 2 * half, 2 * half);
                } else if (drawAbove === 0) {
                    context.globalAlpha = !useFancyCanvas && alphaFade < 1 && config.graphical.fancyAnimations ? alphaFade : 1;
                    context.lineWidth = initStrokeWidth * m.strokeWidth;

                    // Precalculate body color
                    let bodyColor = gameDraw.mixColors(
                        gameDraw.modifyColor(instance.color, baseColor),
                        statusColor,
                        blend
                    );
                    global.gameUpdate && instance.invuln !== 0 && 100 > (Date.now() - instance.invuln) % 200 && ((bodyColor = gameDraw.mixColors(gameDraw.modifyColor(instance.color, baseColor), gameDraw.getColor("veryLightGrey"), 0.3)));
                    gameDraw.setColor(context, bodyColor);

                    // Optimized glow effect
                    const glow = m.glow;
                    const glowRadius = glow.radius;

                    if (glowRadius > 0) {
                        // Calculate glow color once
                        context.shadowColor = glow.color != null
                            ? gameDraw.modifyColor(glow.color)
                            : gameDraw.mixColors(
                                gameDraw.modifyColor(instance.color),
                                statusColor,
                                0
                            );

                        const glowSize = glowRadius * faceRadius;
                        context.shadowBlur = glowSize;
                        context.shadowOffsetX = 0;
                        context.shadowOffsetY = 0;
                        context.globalAlpha = glow.alpha;

                        const recursion = glow.recursion;
                        const shape = m.shape;

                        // Draw glow with minimal state changes
                        for (let i = 0; i < recursion; ++i) {
                            drawBody(context, faceX, faceY, faceRadius, shape, rot, true, m.drawFill, false, true);
                        }

                        context.globalAlpha = 1;
                    }

                    // Reset shadow properties in bulk
                    if (glowRadius > 0) {
                        context.shadowBlur = 0;
                        context.shadowOffsetX = 0;
                        context.shadowOffsetY = 0;
                    }

                    const bodyBorderless = instance.isProp ? instance.borderless : m.borderless;
                    const bodyFill = (instance.isProp ? instance.drawFill : m.drawFill) && !config.graphical.wireframes;
                    if (proj && bodyFill) {
                        // drawBody halves the width for circles and unfilled bodies
                        const width = context.lineWidth * (!m.shape ? 0.5 : m.shape instanceof Array || bodyFill ? 1 : 0.5);
                        if (global.probe) global.probe[sideContext === ctx[0] ? 0 : 1]++;
                        const wallId = isWall && sideContext === ctx[0] && wallRects.length > 1 ? instance.id : null;
                        sweepSide(sideContext, xx, yy, sizeRatio, m.shape, rot, proj.x, proj.y, proj.scale,
                            bodyColor, gameDraw.getColorDark(bodyColor), width, sideAlpha, bodyBorderless, wallId);
                    }
                    drawBody(context, faceX, faceY, faceRadius, m.shape, rot, bodyBorderless, bodyFill, m.imageInterpolation);
                    if (skin) drawBody(context, faceX, faceY, 0.9 * ((proj ? drawSize * proj.scale : drawSize) - 3 * ratio), skin, 0, instance.isProp ? instance.borderless : m.borderless, instance.isProp ? instance.drawFill : m.drawFill, true);
                }
            }

            if (dmcaDesign) {
                const textSize = 0.65 * sizeRatio;
                context.save();
                context.font = "bold " + textSize + "px Ubuntu";
                context.textAlign = "center";
                context.textBaseline = "middle";
                context.fillStyle = "#FFFFFF";
                context.fillText("DMCA'd", xx, yy - 0.35 * sizeRatio);
                context.fillText("by Diep", xx, yy + 0.35 * sizeRatio);
                context.restore();
                context.globalAlpha = 1;
            }

            // --- Draw turrets above with cached trig values ---
            for (let i = 0; i < turrets.length; i++) {
                let t = turrets[i];
                if (t.isProp) t = util.requestEntityImage(t);
                // Cache facing calculation
                if (t.lerpedFacing === undefined) {
                    t.lerpedFacing = t.facing;
                } else {
                    t.lerpedFacing = util.lerpAngle(t.lerpedFacing, t.facing, 0.1, true);
                }
                t.invuln = instance.invuln;
                if (t.layer) {
                    const ang = t.direction + t.angle + rot;
                    const len = t.offset * drawSize;
                    const facing = t.forceAngle === null || t.forceAngle === undefined ? (t.mirrorMasterAngle || turretsObeyRot) ? rot + t.angle : t.lerpedFacing : t.angle;
                    const cosAng = Math.cos(ang);
                    const sinAng = Math.sin(ang);

                    context.lineWidth = initStrokeWidth * t.strokeWidth;

                    drawEntity(
                        baseColor,
                        xx + len * cosAng,
                        yy + len * sinAng,
                        t,
                        ratio,
                        1,
                        (drawSize / ratio / t.size) * t.sizeFactor,
                        lineWidthMult,
                        facing,
                        turretsObeyRot,
                        context,
                        t,
                        render,
                        false,
                        flat,
                        t.offset ? proj || false : false
                    );
                }
            }

            // --- Optimized fancy canvas drawing ---
            if (!assignedContext && context !== ctx[1] && context.canvas.width > 0 && context.canvas.height > 0) {
                ctx[1].save();

                // Apply alpha in one operation
                ctx[1].globalAlpha = alphaFade;
                ctx[1].imageSmoothingEnabled = false;

                // Draw in one operation
                ctx[1].drawImage(context.canvas, x - xx, y - yy);
                ctx[1].restore();
            }

            if (config.graphical.debugHitboxes && !assignedContext && !turretInfo) {
                ctx[1].save();
                ctx[1].globalAlpha = alphaFade;
                ctx[1].strokeStyle = "#00ff00";
                ctx[1].lineWidth = 1;
                ctx[1].beginPath();
                ctx[1].arc(x, y, ratio * instSize, 0, Math.PI * 2);
                ctx[1].moveTo(x, y);
                ctx[1].lineTo(x + Math.cos(rot) * ratio * instSize, y + Math.sin(rot) * ratio * instSize);
                ctx[1].stroke();
                ctx[1].restore();
            }

            // --- Minimal context reset ---
            if (sharp) {
                context.lineCap = "round";
                context.lineJoin = "round";
            }
        }
    })();

    function getIconColor(index) {
        const colors = [10, 11, 12, 15, 13, 2, 14, 4, 5, 1, 0, 3];
        return colors[index % colors.length].toString();
    }
    function colorBlend(color1, color2, d = 0.5) {
      if (0 >= d) return color1;
      if (1 <= d) return color2;
      let e = 1 - d;
      color1 = parseInt(color1.slice(1, 7), 16);
      color2 = parseInt(color2.slice(1, 7), 16);
      return (
        "#" +
        (
          (((color1 & 16711680) * e + (color2 & 16711680) * d) & 16711680) |
          (((color1 & 65280) * e + (color2 & 65280) * d) & 65280) |
          (((color1 & 255) * e + (color2 & 255) * d) & 255)
        )
          .toString(16)
          .padStart(6, "0")
      );
    }
    function getOldIconColor(index) {
        let color = gameDraw.getColor((index % 9) + 10);
        9 <= index && (color = colorBlend(color, gameDraw.getColor(((index + Math.floor(index / 9)) % 9) + 10)));
        return color;
    }

    function drawEntityIcon(model, x, y, len, height, lineWidthMult, angle, alpha, colorIndex, upgradeKey, hover = false, extraScale = 1) {
        let picture = (typeof model == "object") ? model : util.getEntityImageFromMockup(model, gui.color),
            position = picture.position,
            scale = (0.6 * len * extraScale) / position.axis,
            entityX = x + 0.5 * len,
            entityY = y + 0.5 * height,
            baseColor = picture.color;

        // Find x and y shift for the entity image
        let xShift = position.middle.x * Math.cos(angle) - position.middle.y * Math.sin(angle),
            yShift = position.middle.x * Math.sin(angle) + position.middle.y * Math.cos(angle);
        entityX -= scale * xShift;
        entityY -= scale * yShift;

        // Draw box
        ctx[2].globalAlpha = alpha;
        ctx[2].fillStyle = picture.upgradeColor != null
            ? gameDraw.modifyColor(picture.upgradeColor)
            : gameDraw.getColor(config.graphical.oldUIStyle ? getOldIconColor(colorIndex) : getIconColor(colorIndex));
        drawGuiRect(x, y, len, height);
        // Shading for hover
        if (hover) {
            if (global.clickables.clicked) {
                ctx[2].globalAlpha = 0.3;
                ctx[2].fillStyle = color.black;
            } else {
                ctx[2].globalAlpha = 0.15;
                ctx[2].fillStyle = color.guiwhite;
            }
            drawGuiRect(x, y, len, global.clickables.clicked ? height * 0.6 : height);
        }
        ctx[2].globalAlpha = (config.graphical.oldUIStyle ? 0.25 : 0.2) * alpha;
        ctx[2].fillStyle = color.black;
        drawGuiRect(x, y + height * 0.6, len, height * 0.4);
        ctx[2].globalAlpha = 1;

        // Draw Tank
        drawEntity(baseColor, entityX, entityY, picture, 1, 1, scale / picture.size, lineWidthMult, angle, true, ctx[2], false, picture.render, false, true);

        // Tank name
        drawText(picture.upgradeName ?? picture.name, x + (upgradeKey ? 0.95 * len : len) / 2, y + height * 0.94, height / 10.25, color.guiwhite, "center");

        // Upgrade key
        if (upgradeKey) {
            drawText(`[${upgradeKey}]`, x + len - 4, y + height - 6, height / 8 - (config.graphical.oldUIStyle ? 3 : 5), color.guiwhite, "right");
        }
        ctx[2].strokeStyle = color.black;
        ctx[2].lineWidth = 3 * lineWidthMult;
        drawGuiRect(x, y, len, height, true); // Border
    }

    const HEXAGON = (function() {
        const SQRT3 = Math.sqrt(3);
        let output = []
        for (let i = 0; i < Math.PI * 2; i += Math.PI / 3) {
            // rotated by 90deg
            output.push([Math.sin(i) / SQRT3, Math.cos(i) / SQRT3]);
        }
        return output;
    })();
    // Draw Game functions
    function drawHexagon(x, y, size) {
        ctx[0].moveTo(x + size * HEXAGON[0][0], y + size * HEXAGON[0][1]);
        ctx[0].lineTo(x + size * HEXAGON[0][0], y + size * HEXAGON[0][1]);
        ctx[0].lineTo(x + size * HEXAGON[1][0], y + size * HEXAGON[1][1]);
        ctx[0].lineTo(x + size * HEXAGON[2][0], y + size * HEXAGON[2][1]);
        ctx[0].lineTo(x + size * HEXAGON[3][0], y + size * HEXAGON[3][1]);
        ctx[0].lineTo(x + size * HEXAGON[4][0], y + size * HEXAGON[4][1]);
        ctx[0].lineTo(x + size * HEXAGON[5][0], y + size * HEXAGON[5][1]);
    }
    const bgImage = { url: "", image: null };
    function drawBackgroundImage(x, y, w, h) {
        if (!config.graphical.backgroundImage) return;
        const url = config.graphical.backgroundImageUrl.trim();
        if (!url) return;
        if (url !== bgImage.url) {
            bgImage.url = url;
            bgImage.image = new Image();
            bgImage.image.crossOrigin = "anonymous";
            bgImage.image.src = url;
        }
        const img = bgImage.image;
        if (img.complete && img.naturalWidth && img.naturalHeight) {
            try { ctx[0].drawImage(img, x, y, w, h); } catch { /* tainted */ }
        }
    }

    function drawFloor(px, py, ratio, tick) {
        // Clear the background + draw grid
        clearScreen(color.white, 1, ctx[0]);
        clearScreen(color.guiblack, 0.1, ctx[0]);

        let gameWidth = global.gameWidth = global.player.roomAnim.x.get(tick);
        let gameHeight = global.gameHeight = global.player.roomAnim.y.get(tick);

        //loop through the entire room setup
        ctx[0].globalAlpha = 1;
        ctx[0].fillStyle = color.white;
        // Draw the room
        let roomX = -px + global.screenWidth / 2 - ratio * gameWidth / 2,
            roomY = -py + global.screenHeight / 2 - ratio * gameHeight / 2,
            roomWidth = ratio * gameWidth,
            roomHeight = ratio * gameHeight;
        if (global.advanced.roundArena) {
            ctx[0].save();
            ctx[0].beginPath();
            ctx[0].arc(
                -px + global.screenWidth / 2 - (ratio * gameWidth) * 0,
                -py + global.screenHeight / 2 - (ratio * gameHeight) * 0,
                (ratio * global.gameWidth) / 2,
                0,
                Math.PI * 2
            );
            ctx[0].clip();
        }
        ctx[0].fillRect(roomX, roomY, roomWidth, roomHeight);
        drawBackgroundImage(roomX, roomY, roomWidth, roomHeight);
        if (config.graphical.renderOldNest) {
            ctx[0].fillStyle = gameDraw.getColor("purple");
            ctx[0].globalAlpha = 0.25;
            ctx[0].fillRect(roomX + roomWidth / 3, roomY + roomHeight / 3, roomWidth / 3, roomHeight / 3);
        }
        if (global.roomSetup.length) {
            let W = global.roomSetup[0].length,
                H = global.roomSetup.length;

            for (let f = 0; f < H; f++) {
                let e = global.roomSetup[f];
                for (let h = 0; h < W; h++) {
                    let tile = e[h];
                    let top = ratio * h * gameWidth / W - px + global.screenWidth / 2 - ratio * gameWidth / 2,
                        bottom = ratio * f * gameHeight / H - py + global.screenHeight / 2 - ratio * gameHeight / 2,
                        left = ratio * (h + 1) * gameWidth / W - px + global.screenWidth / 2 - ratio * gameWidth / 2,
                        right = ratio * (f + 1) * gameHeight / H - py + global.screenHeight / 2 - ratio * gameHeight / 2;
                    if (tile.image) { // if a tile is a image, then get the image and render it.
                        ctx[0].globalAlpha = 1;
                        if (!tile.renderImage) {
                            tile.renderImage = new Image();
                            tile.renderImage.src = `img/${tile.image}`;
                            tile.renderImage.onerror = () => {
                                console.warn(`Failed to get ${tile.image}, using fallback texture.`)
                                tile.renderImage.src = missingTextureSrc;
                            }
                        };
                        ctx[0].drawImage(tile.renderImage, top, bottom, left - top, right - bottom);
                    }

                    ctx[0].globalAlpha = 0.3;
                    if (tile.color == "none") tile.color = "border";
                    let tileColor = gameDraw.getColor(tile.color, true);
                    // If not default tile color, draw that tile!
                    if (tileColor !== color.white) {
                        ctx[0].fillStyle = tileColor;
                        ctx[0].fillRect(top, bottom, left - top, right - bottom);
                    }
                }
            }
        }
        if (global.advanced.roundArena || config.graphical.hexaGrid) {
            ctx[0].restore();
        }
        let gridsize = 30 * ratio;
        if (config.graphical.showGrid && 2.5 < gridsize) { // Draw grid if the user wants to.
            ctx[0].save();
            ctx[0].lineWidth = config.graphical.gridDrawSize * ratio;
            ctx[0].strokeStyle = color.guiblack;
            ctx[0].globalAlpha = 0.04;
            ctx[0].beginPath();
            gridsize *= config.graphical.gridDrawSize;
            if (config.graphical.hexaGrid) {
                let ygridsize = 2 * gridsize / 1.1525;
                for (let x = (global.screenWidth / 2 - px) % gridsize - gridsize / 2; x < global.screenWidth; x += gridsize) {
                    for (let y = (global.screenHeight / 2 - py) % ygridsize - ygridsize; y < global.screenHeight + ygridsize; y += ygridsize) {
                        drawHexagon(x, y, gridsize);
                    }
                    for (let y = (global.screenHeight / 2 - py) % ygridsize - ygridsize / 2; y < global.screenHeight + ygridsize; y += ygridsize) {
                        drawHexagon(x + gridsize / 2, y, gridsize);
                    }
                }
                ctx[0].stroke();
                gridsize /= 2;
                ctx[0].globalAlpha = 1;
                ctx[0].restore();
            } else {
                for (let x = (global.screenWidth / 2 - px) % gridsize; x < global.screenWidth; x += gridsize) {
                    ctx[0].moveTo(x, 0);
                    ctx[0].lineTo(x, global.screenHeight);
                }
                for (let y = (global.screenHeight / 2 - py) % gridsize; y < global.screenHeight; y += gridsize) {
                    ctx[0].moveTo(0, y);
                    ctx[0].lineTo(global.screenWidth, y);
                }
                ctx[0].stroke();
                ctx[0].globalAlpha = 1;
                ctx[0].restore();
            }
        }
    }

    function drawEntities(px, py, ratio, tick) {
        if (global.advanced.blackout.active) {
            document.getElementById("gameCanvas-background").style.display = "none";
            const offsetX = (global.screenWidth - fullScreenWidth) / 2,
                offsetY = (global.screenHeight - fullScreenHeight) / 2;
            ctx[1].drawImage(ctx[0].canvas, offsetX, offsetY, fullScreenWidth, fullScreenHeight);
            if (global.glCanvas) ctx[1].drawImage(global.glCanvas, offsetX, offsetY, fullScreenWidth, fullScreenHeight);
        } else if (document.getElementById("gameCanvas-background").style.display === "none") document.getElementById("gameCanvas-background").style.display = "block";
        wallRects = [];
        wallStrokes = [];
        if (config.graphical.threeDimensional) {
            for (const instance of global.entities) {
                const em = global.mockups[+String(instance.index).split("-")[0]];
                if (!instance.render || !instance.render.draws || !isWallMockup(em)) continue;
                const radius = ratio * instance.size / em.size * em.realSize;
                const angle = instance.render.f + Math.PI / 4;
                const extent = radius * Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
                const x = ratio * instance.render.x - px + global.screenWidth / 2;
                const y = ratio * instance.render.y - py + global.screenHeight / 2;
                wallRects.push({ id: instance.id, x0: x - extent, x1: x + extent, y0: y - extent, y1: y + extent });
            }
        }
        // Draw things
        for (let instance of global.entities) {
            if (!instance.render.draws) {
                continue;
            }
            let motion = compensation();
            let rst = instance.render.status.getFade();
            if (rst === 1) {
                motion.set();
            } else {
                if (config.graphical.lerpAnimations) {
                    instance.x += instance.vx * global.metrics.updatetime / global.metrics.rendertime;
                    instance.y += instance.vy * global.metrics.updatetime / global.metrics.rendertime;
                    instance.facing += instance.vfacing * global.metrics.updatetime / global.metrics.rendertime;
                }
                motion.set(instance.render.lastRender, instance.render.interval);
            }
            let isize = instance.render.size.get(tick, 1 !== rst);
            instance.render.x = !config.graphical.interpolation ?
                motion.predict(instance.render.lastx, instance.x, instance.render.lastvx, instance.vx) :
                config.graphical.lerpAnimations ?
                util.lerp(instance.render.x, Math.round(instance.x + instance.vx), 0.1, true) :
                instance.render.xAnim.get(tick, 1 !== rst);

            instance.render.y = !config.graphical.interpolation ?
                motion.predict(instance.render.lasty, instance.y, instance.render.lastvy, instance.vy) :
                config.graphical.lerpAnimations ?
                util.lerp(instance.render.y, Math.round(instance.y + instance.vy), 0.1, true) :
                instance.render.yAnim.get(tick, 1 !== rst);

            instance.render.f = !config.graphical.interpolation ?
                motion.predictFacing(instance.render.lastf, instance.facing) :
                instance.render.faceAnim.get(tick, 1 !== rst);

            instance.id === gui.playerid &&
                !global.autoSpin &&
                !global.syncingWithTank &&
                !instance.twiggle &&
                !global.died ?
                instance.render.f = Math.atan2(global.target.y * global.reverseTank, global.target.x * global.reverseTank) : 0

            let x = ratio * instance.render.x - px,
                y = ratio * instance.render.y - py,
                baseColor = instance.color;
            if (instance.id === gui.playerid) {
                const scoped = global.player.isScoping || getNow() < global.player.scopeSettle;
                x = !config.graphical.smoothcamera && !scoped && config.graphical.shakeProperties.CameraShake.shakeStartTime == -1 && !global.died ? 0 : x;
                y = !config.graphical.smoothcamera && !scoped && config.graphical.shakeProperties.CameraShake.shakeStartTime == -1 && !global.died ? 0 : y;
                global.player.screenx = x;
                global.player.screeny = y;
                global.player.name = instance.name ?? "";
            }
            x += global.screenWidth / 2;
            y += global.screenHeight / 2;
            let alpha = instance.id === gui.playerid ? 1 : instance.alpha;
            alpha = handleScreenDistance(alpha, instance, false);
            drawEntity(baseColor, x, y, instance, ratio, instance.alpha * alpha, 1, 1, instance.render.f, false, false, false, instance.render, isize, false);
        }
        for (const item of wallStrokes) {
            const c = item.context;
            c.save();
            c.globalAlpha = item.alpha;
            c.strokeStyle = item.color;
            c.lineWidth = item.lineWidth;
            c.lineJoin = item.lineJoin;
            c.lineCap = item.lineCap;
            c.stroke(item.path);
            c.restore();
        }
        for (let instance of global.entities) {
            let alpha = instance.id === gui.playerid ? 1 : instance.alpha;
            alpha = handleScreenDistance(alpha, instance);
            let x = instance.id === gui.playerid ? global.player.screenx : ratio * instance.render.x - px,
                y = instance.id === gui.playerid ? global.player.screeny : ratio * instance.render.y - py;
            drawHealth(x, y, instance, ratio, gui.visibleEntities ? 1 : alpha, instance.size);
            drawName(x, y, instance, ratio, gui.visibleEntities ? alpha * 0.75 + 0.25 : alpha, instance.size);
            drawChatMessages(x, false, py, instance, ratio, gui.visibleEntities ? 1 : alpha, instance.size, px, py);
            drawChatInput(x, y, instance, ratio, instance.size);
        }
        if (global.advanced.blackout.active) {
            let entity = global.entities.find((u) => u.id === gui.playerid);
            if (entity) {
                ctx[1].beginPath();
                let x = global.screenWidth / 2 - px + ratio * 0,
                    y = global.screenHeight / 2 - py + ratio * 0,
                    kt = ratio * global.gameWidth,
                    ky = ratio * global.gameHeight,
                    G = global.roomSetup[0].length,
                    L = global.roomSetup.length

                for (let S = 0; S < L; S++) for (let ea = 0; ea < G; ea++) {
                    let Pc = x + ((ea + 0.5) / G) * kt - kt / 2,
                        Qc = y + ((S + 0.5) / L) * ky - ky / 2,
                        tile = global.roomSetup[S][ea];

                    if (tile.visibleOnBlackout) {
                        ctx[1].moveTo(Pc + ((0.5) / G) * kt, Qc);
                        ctx[1].arc(Pc, Qc, ((0.5) / G) * kt, 0, 2 * Math.PI);
                    }
                }
                for (let entity of global.entities) {
                    let x = ratio * entity.render.x - px,
                        y = ratio * entity.render.y - py,
                        indexes = entity.index.split("-"),
                        m = global.mockups[parseInt(indexes[0])] ?? global.missingno[0];

                    x += global.screenWidth / 2;
                    y += global.screenHeight / 2;
                    if (entity.id === gui.playerid || (m.visibleOnBlackout && entity.alpha < 0.1)) {
                        ctx[1].moveTo(x, y);
                        ctx[1].arc(x, y, entity.size * ratio * 4, 0, 2 * Math.PI);
                    }
                    if (entity.id === gui.playerid) {
                        if (!global.died) {
                            ctx[1].moveTo(x, y);
                            let na = Math.atan2(global.target.y * global.reverseTank, global.target.x * global.reverseTank);
                            ctx[1].arc(x, y, entity.size * ratio * 24, na - 0.3, na + 0.3);
                        }
                        for (let gun of m.guns) {
                            let facing = entity.render.f,
                                tx = x + gun.offset * Math.cos(gun.direction + gun.angle + facing) + (gun.length / 2) * Math.cos(gun.angle + facing),
                                ty = y + gun.offset * Math.sin(gun.direction + gun.angle + facing) + (gun.length / 2) * Math.sin(gun.angle + facing);
                            ctx[1].moveTo(tx, ty);
                            let Ia = facing + gun.angle;
                            ctx[1].arc(tx, ty, entity.size * ratio * gun.length * 6, Ia - 0.3, Ia + 0.3);
                        }
                    }
                }
                ctx[1].globalAlpha = 1;
                ctx[1].fillStyle = global.advanced.blackout.color;
                ctx[1].globalCompositeOperation = "destination-in";
                ctx[1].fill();
                ctx[1].globalCompositeOperation = "destination-over";
                ctx[1].fillRect(0, 0, global.screenWidth, global.screenHeight);
                ctx[1].globalCompositeOperation = "source-over";
            } else {
                ctx[1].globalAlpha = 1;
                ctx[1].fillStyle = global.advanced.blackout.color;
                ctx[1].fillRect(0, 0, global.screenWidth, global.screenHeight);
            }
        }
    }

    global.scrollX = global.scrollY = global.fixedScrollX = global.fixedScrollY = -1;
    global.scrollVelocityY = global.scrollVelocityX = 0;
    let lastGuiType = null;
    let classTreeDrag = {
        isDragging: false,
        startX: 0,
        startY: 0,
        lastX: 0,
        lastY: 0,
        momentum: { x: 0, y: 0 }
    };

    // Search functionality - OPTIMIZED
    let searchResults = [];
    let filteredTiles = null;
    let searchCache = new Map(); // Cache search results

    // Optimize rendering with culling
    const SHOW_NAMES_ZOOM_THRESHOLD = 1.5;
    const CULL_MARGIN = 200;

    let tankNameCache = new Map();
    global.searchQuery = "";
    function searchTankByName(query) {
        if (!query || query.trim() === "") {
            searchResults = [];
            filteredTiles = null;
            tankNameCache.clear();
            global.searchQuery = ""; // Update global
            return;
        }

        const lowerQuery = query.toLowerCase().trim();
        global.searchQuery = query; // Update global

        // Check cache first
        if (searchCache.has(lowerQuery)) {
            const cached = searchCache.get(lowerQuery);
            searchResults = cached.results;
            filteredTiles = cached.tiles;
            return;
        }

        // Build name cache if empty
        if (tankNameCache.size === 0) {
            for (let i = 0; i < global.mockups.length; i++) {
                const m = global.mockups[i];
                if (m && m.name) {
                    tankNameCache.set(i, m.name.toLowerCase());
                }
            }
        }

        // Search using cache
        searchResults = [];
        const matchingIndexes = new Set();

        for (let [index, name] of tankNameCache) {
            if (name.includes(lowerQuery)) {
                searchResults.push(global.mockups[index]);
                matchingIndexes.add(index);
            }
        }

        if (searchResults.length > 0) {
            // FIXED: Find all tiles in the upgrade path to matching tanks
            filteredTiles = [];

            // Helper function to check if a tank leads to any search result
            const leadsToSearchResult = (tankIndex, visited = new Set()) => {
                if (visited.has(tankIndex)) return false;
                visited.add(tankIndex);

                // Check if this tank is in search results
                if (matchingIndexes.has(parseInt(tankIndex))) return true;

                // Check if any of its upgrades lead to search results
                const mockup = global.mockups[parseInt(tankIndex)];
                if (mockup && mockup.upgrades) {
                    for (let upgrade of mockup.upgrades) {
                        if (leadsToSearchResult(upgrade.index, visited)) {
                            return true;
                        }
                    }
                }
                return false;
            };

            // Include all tiles that either match or lead to matching tanks
            for (let tile of tiles) {
                const tileIndex = parseInt(tile.index);
                if (matchingIndexes.has(tileIndex) || leadsToSearchResult(tile.index)) {
                    filteredTiles.push(tile);
                }
            }
        } else {
            // Show only basic if no results found
            filteredTiles = tiles.filter(tile => {
                const mockup = global.mockups[parseInt(tile.index)];
                return mockup && mockup.className === "basic";
            });
        }

        // Cache the results
        searchCache.set(lowerQuery, {
            results: searchResults,
            tiles: filteredTiles
        });
    }
    global.searchTankByName = searchTankByName;

    function drawUpgradeTree(spacing, alcoveSize) {
        if (lastGuiType != gui.type || global.generateTankTree) {
            try {
                let m = util.requestEntityImage(gui.type),
                    rootName = m.rerootUpgradeTree,
                    rootIndex = [];
                for (let name of rootName) {
                    let mockup = global.mockups.find(i => i && i.className === name);
                    let ind = name == undefined || !mockup ? -1 : mockup.index;
                    rootIndex.push(ind);
                }
                if (!rootIndex.includes(-1)) {
                    generateTankTree(rootIndex);
                }
                lastGuiType = gui.type;
                global.generateTankTree = false;
                // Clear search when tree regenerates
                global.searchQuery = ""; // Use global
                searchResults = [];
                filteredTiles = null;
                searchCache.clear();
            } catch { }
        }

        if (!tankTree) {
            console.log("No class tree rendered yet.");
            return;
        }
        // Draw semi-transparent overlay
        ctx[2].globalAlpha = 0.5;
        ctx[2].fillStyle = color.guiwhite;
        ctx[2].fillRect(0, 0, global.screenWidth, global.screenHeight);
        ctx[2].globalAlpha = 1;

        // Render the class tree if ready.
        if (global.renderTankTree) {
            let tileSize = alcoveSize / 2,
                size = tileSize - 4,
                spaceBetween = 10,
                screenDivisor = (spaceBetween + tileSize) * 2 * global.treeScale,
                padding = tileSize / screenDivisor,
                dividedWidth = global.screenWidth / screenDivisor,
                dividedHeight = global.screenHeight / screenDivisor,
                treeFactor = 1 + spaceBetween / tileSize;

            // Apply momentum decay with optimization
            if (!classTreeDrag.isDragging) {
                const friction = 0.92;
                classTreeDrag.momentum.x *= friction;
                classTreeDrag.momentum.y *= friction;

                // Stop momentum if very small
                if (Math.abs(classTreeDrag.momentum.x) < 0.1) classTreeDrag.momentum.x = 0;
                if (Math.abs(classTreeDrag.momentum.y) < 0.1) classTreeDrag.momentum.y = 0;
            }

            // Update scroll position with momentum
            global.scrollVelocityX = classTreeDrag.momentum.x;
            global.scrollVelocityY = classTreeDrag.momentum.y;

            global.fixedScrollX = Math.max(
                dividedWidth - padding - 1,
                Math.min(
                    tankTree.width * treeFactor + padding - dividedWidth,
                    global.fixedScrollX + global.scrollVelocityX
                )
            );
            global.fixedScrollY = Math.max(
                dividedHeight - padding,
                Math.min(
                    tankTree.height * treeFactor + padding - dividedHeight,
                    global.fixedScrollY + global.scrollVelocityY
                )
            );
            if (Math.abs(global.targetTreeScale - global.treeScale) > 0.001) {
                global.treeScale += (global.targetTreeScale - global.treeScale) * 0.15;
                if (Math.abs(global.targetTreeScale - global.treeScale) < 0.001) {
                    global.treeScale = global.targetTreeScale;
                }
            }
            // Smooth scroll interpolation
            global.scrollX = util.lerp(global.scrollX, global.fixedScrollX, 0.10, true);
            global.scrollY = util.lerp(global.scrollY, global.fixedScrollY, 0.10, true);

            // Determine which tiles to render based on search
            const tilesToRender = filteredTiles || tiles;

            // OPTIMIZED: Pre-calculate values
            const halfWidth = global.screenWidth / 2;
            const halfHeight = global.screenHeight / 2;
            const tileSpacing = tileSize + spaceBetween;
            const scaledSpacing = tileSpacing * global.treeScale;
            const halfSize = 0.5 * size;

            // Draw branches (optimized with culling)
            ctx[2].strokeStyle = color.black;
            ctx[2].lineWidth = 2 * global.treeScale;
            ctx[2].beginPath();

            for (let [start, end] of branches) {
                let sx = ((start.x - global.scrollX) * tileSpacing + 1 + halfSize) * global.treeScale + halfWidth,
                    sy = ((start.y - global.scrollY) * tileSpacing + 1 + halfSize) * global.treeScale + halfHeight,
                    ex = ((end.x - global.scrollX) * tileSpacing + 1 + halfSize) * global.treeScale + halfWidth,
                    ey = ((end.y - global.scrollY) * tileSpacing + 1 + halfSize) * global.treeScale + halfHeight;

                // Culling check with margin
                if (ex < -CULL_MARGIN || sx > global.screenWidth + CULL_MARGIN ||
                    ey < -CULL_MARGIN || sy > global.screenHeight + CULL_MARGIN) continue;

                ctx[2].moveTo(sx, sy);
                ctx[2].lineTo(ex, ey);
            }
            ctx[2].stroke();

            // Draw tank icons (optimized with culling)
            let angle = -Math.PI / 4;
            const scaledTileSize = tileSize * global.treeScale;

            for (let { x, y, colorIndex, index } of tilesToRender) {
                let ax = (x - global.scrollX) * scaledSpacing + halfWidth,
                    ay = (y - global.scrollY) * scaledSpacing + halfHeight;

                // Culling check with margin
                if (ax < -scaledTileSize - CULL_MARGIN || ax > global.screenWidth + CULL_MARGIN ||
                    ay < -scaledTileSize - CULL_MARGIN || ay > global.screenHeight + CULL_MARGIN) continue;

                drawEntityIcon(index.toString(), ax, ay, scaledTileSize, scaledTileSize, global.treeScale, angle, 1, colorIndex, false, false, 1);
            }

            let tierX = (-1 - global.scrollX) * scaledSpacing + halfWidth + scaledTileSize / 2,
                tierSize = 13.5 * global.treeScale;
            for (let tier in tiers) {
                let tierY = (tiers[tier] - global.scrollY) * scaledSpacing + halfHeight + scaledTileSize / 2;
                drawText("Tier " + tier, tierX, tierY, tierSize, color.guiwhite, "center", true);
                drawText("Upgrades", tierX, tierY + 18 * global.treeScale, tierSize, color.guiwhite, "center", true);
            }
        }


        // Draw UI elements
        drawClassTreeUI(spacing);

        ctx[2].globalAlpha = 1;
    }
    global.targetTreeScale = 1;
    global.classTreeDrag = classTreeDrag;
    function drawClassTreeUI(spacing) {
        if (!global.renderTankTree) {
            //drawText("Loading class tree...", global.screenWidth / 2, global.screenHeight / 2, 25, color.guiwhite, "center");
            return;
        }
        const uiY = spacing + 20;
        const buttonSize = 40;
        const buttonSpacing = 10;

        // Draw text for a tip
        drawText("Arrow keys or mouse to navigate the class tree. Shift to navigate faster. Scroll wheel, (+/- keys) or zoom buttons to zoom in/out.", global.screenWidth / 2, spacing + 10, 17, color.guiwhite, "center");

        // Draw search bar (centered)
        const searchBarWidth = 300;
        const searchBarHeight = 35;
        const searchBarX = global.screenWidth / 2 - searchBarWidth / 2;
        const searchBarY = uiY;

        // Highlight if active
        ctx[2].globalAlpha = global.searchBarActive ? 0.95 : 0.8;
        ctx[2].fillStyle = global.searchBarActive ? color.vlgrey : color.white;
        ctx[2].fillRect(searchBarX, searchBarY, searchBarWidth, searchBarHeight);
        ctx[2].strokeStyle = global.searchBarActive ? color.blue : color.black;
        ctx[2].lineWidth = global.searchBarActive ? 3 : 2;
        ctx[2].strokeRect(searchBarX, searchBarY, searchBarWidth, searchBarHeight);
        ctx[2].globalAlpha = 1;

        const displayText = global.searchBarActive && !global.searchQuery
            ? "Type to search..."
            : global.searchQuery || "Search";
        const textColor = color.white;
        const showCursor = global.searchBarActive && Date.now() % 1000 < 500;

        drawText(
            displayText + (showCursor ? "|" : ""),
            searchBarX + 10,
            searchBarY + searchBarHeight / 2,
            14,
            textColor,
            "left",
            true
        );

        // Draw zoom buttons (moved to accommodate search bar position)
        const zoomInX = searchBarX + searchBarWidth + buttonSpacing + 20;
        const zoomOutX = zoomInX + buttonSize + buttonSpacing;

        // Zoom In button
        drawButton(
            zoomInX,
            searchBarY,
            buttonSize,
            searchBarHeight,
            1,
            "rect",
            "+",
            20,
            color.grey,
            color.black,
            color.black,
            true,
            "classTreeZoomIn",
            global.canvas.height / global.screenHeight / global.ratio,
            {
                index: 0
            }
        );

        // Zoom Out button
        drawButton(
            zoomOutX,
            searchBarY,
            buttonSize,
            searchBarHeight,
            1,
            "rect",
            "-",
            20,
            color.grey,
            color.black,
            color.black,
            true,
            "classTreeZoomOut",
            global.canvas.height / global.screenHeight / global.ratio,
            {
                index: 1
            }
        );

        // Draw close button (X) on the left
        const closeButtonSize = 35;
        const closeButtonX = searchBarX - buttonSpacing * 2.6;
        const closeButtonY = uiY;
        drawButton(
            closeButtonX,
            closeButtonY,
            closeButtonSize,
            closeButtonSize,
            1,
            "rect",
            "✕",
            32,
            color.red,
            color.black,
            color.black,
            true,
            "classTreeClose",
            global.canvas.height / global.screenHeight / global.ratio,
            {
                index: 0,
                close: true
            }
        );

        // Draw search results info
        const instructionY = searchBarY + searchBarHeight + 5;
        if (global.searchQuery) {
            const resultsText = searchResults.length > 0
                ? `Found ${searchResults.length} tank${searchResults.length !== 1 ? "s" : ""} (showing upgrade paths)`
                : "No tanks found - showing Basic";
            drawText(
                resultsText,
                global.screenWidth / 2,
                instructionY + 10,
                11,
                searchResults.length > 0 ? color.green : color.orange,
                "center"
            );
        }
    }

    function drawMessages(spacing, alcoveSize) {
        // Draw messages
        let height = 18;
        let x = global.screenWidth / 2;
        let y = spacing + 5;
        if (global.mobile) {
            if (global.canUpgrade) {
                mobileUpgradeGlide.set(0 + (global.canUpgrade || global.upgradeHover));
                y += (alcoveSize / 1.4 /*+ spacing * 2*/) * mobileUpgradeGlide.get();
            }
            y += global.canSkill || global.showSkill ? (alcoveSize / 2.2 /*+ spacing * 2*/) * statMenu.get() : 0;
        }

        // Draw each message
        var Bd = Date.now();
        var yy = config.animationSettings.ScaleBar;
        for (let i = global.messages.length - 1; i >= 0; i--) {
            let msg = global.messages[i],
                txt = msg.text,
                time = Bd - msg.time,
                duration = msg.duration - time,
                text = txt;

            if (0 >= duration) {
                 global.messages.splice(i, 1);
                 continue;
            }

            let K = Math.max(0, Math.min(1, time / 300, duration / 300));
            if (msg.textJSON) { // If a message is like a big ass box then draw this instead.
                let len = 0;
                // Give it a textobj if it doesn't have one
                msg.textJSON.forEach((txt) => {
                    if (len < measureText(txt, height - 4.25, false)) len = measureText(txt, height - 4.25, false)
                })
                ctx[2].globalAlpha = 0.5 * K;
                // Draw the background
                drawBarAdvanced(x - len / 2, x + len / 2, y + yy / 2, height, color.black, 17.5 * (msg.textJSON.length) - 17.5 + 1);
                ctx[2].globalAlpha = K;
                // Draw the text
                msg.textobjs = [];
                msg.textJSON.forEach((txt) => {
                    msg.textobjs[msg.textobjs.length] = function () { }; // For some reason this fixes the text's location i guess.
                    drawText(txt, x - len / 2 + 2, y + 16 + 17.5 * (msg.textobjs.length - 1), height - 4.3, color.guiwhite, "left", false, 1, 5.5);
                })
                y += 23 * K + 17.5 * (3 - 2 * K) * (msg.textJSON.length - 1) * K * K;
            } else {
                // Give it a textobj if it doesn't have one
                if (msg.len == null) msg.len = measureText(text, height - 4.3);
                // Draw the background
                ctx[2].globalAlpha = 0.5 * K;
                drawBar(x - msg.len / 2, x + msg.len / 2, y + yy / 2, height + 2, color.black);
                // Draw the text
                ctx[2].globalAlpha = K;
                drawText(text, x, y + yy / 1.3, height - 4.3, color.guiwhite, "center", false, 1, 5.5);
                y += 23 * (3 - 2 * K) * K * K;
            }
        }
        ctx[2].globalAlpha = 1;
    }

    function drawChatMessages(x, y, py, instance, ratio, alpha, isize) {
        if (!global.GUIStatus.renderChatMessages) return;
        if (!(instance.id === gui.playerid) && instance.alpha < 0.25) return;
        let size = isize * ratio,
            g = Math.max(20, size);

        if (!y) y = instance.id === gui.playerid
            ? global.player.screeny - 1 * global.showChatGlide * g
            : ratio * instance.render.y - py;
        //put chat msg above name
        let fade = instance.render.status.getFade();
        fade *= fade;
        ctx[1].globalAlpha = fade;

        x += global.screenWidth / 2;
        y += global.screenHeight / 2;
        if (instance.id !== gui.playerid && instance.nameplate) y -= 8 * ratio;
        let messages = global.chats[instance.id];
        if (!messages) return;

        const messageSpacing = 25 * 0.04 * g;

        // Draw all the messages
        for (let i = 0; i < messages.length; i++) {
            let chatIndex = messages.length - 1 - i;
            let chat = messages[chatIndex],
                text = censorChat(chat.text, document.getElementById("optNames").value),
                msgLengthHalf = measureText(text, 0.5 * g) / 2,
                barScale = global.GUIStatus.renderPlayerScores ? 2.66 : 2.26,
                textScale = global.GUIStatus.renderPlayerScores ? 2.45 : 2.05,
                valpha = chat.alpha.get();

            if (chat.erased && valpha === 0) {
                util.remove(global.chats[instance.id], chatIndex); // Remove the chat object
                messages.sort((a, b) => a.id - b.id); // Sort the messages or else the order will get messed up
            }
            if (chat.targetY === undefined) {
                chat.targetY = i * messageSpacing;
                chat.currentY = i === 0 ? 0 : (i-1) * messageSpacing;
            }
            chat.targetY = i * messageSpacing;
            const animationSpeed = 10;
            chat.currentY += (chat.targetY - chat.currentY) * animationSpeed / global.metrics.rendertime;
            let slideOffset = chat.currentY;

            // Skip rendering if completely faded out
            if (valpha <= 0) continue;

            ctx[1].globalAlpha = 0.5 * valpha * alpha * alpha * fade;
            drawBar(x - msgLengthHalf, x + msgLengthHalf, y - g * (instance.id === gui.playerid ? 2.26 : barScale) - slideOffset, 0.75 * g, gameDraw.getColorDark(gameDraw.getColor(instance.color.split(" ")[0])), ctx[1]);
            ctx[1].globalAlpha = valpha * alpha * fade;
            config.graphical.fontStrokeRatio *= 1.2;
            drawText(text, x, y - g * (instance.id === gui.playerid ? 2.05 : textScale) - slideOffset, 0.50 * g, color.guiwhite, "center", false, 1, true, ctx[1]);
            config.graphical.fontStrokeRatio /= 1.2;
        }
    }


    function drawHealth(x, y, instance, ratio, alpha, isize) {
        if (!(0.02 > alpha)) {
            let fade = instance.render.status.getFade();
            fade *= fade;
            ctx[1].globalAlpha = fade;

            let size = isize * ratio,
                indexes = instance.index.split("-"),
                m = global.mockups[parseInt(indexes[0])];
            if (!m) m = global.missingno[0];
            let realSize = (size / m.size) * m.realSize;

            if (instance.drawsHealth) {
                let health = instance.render.health.get(),
                    shield = instance.render.shield.get();

                x += global.screenWidth / 2;
                y += global.screenHeight / 2;

                if (health < 0.99 || shield < 0.99 && global.GUIStatus.renderhealth) {
                    let col = config.graphical.coloredHealthbars ? gameDraw.mixColors(gameDraw.modifyColor(instance.color), color.guiwhite, 0.5) : color.lgreen;
                    let yy = y + realSize + 14.3 * ratio;
                    let barWidth = 1 * ratio;
                    let barChunk = (config.graphical.barChunk || 0) * ratio;
                    let seperated = config.graphical.separatedHealthbars;

                    ctx[1].globalAlpha = alpha * alpha * fade;

                    // Background bar
                    drawBar(x - size, x + size, yy, seperated ? barWidth + barChunk * 1.6 : barWidth + barChunk, color.black, ctx[1])

                    // HP bar
                    drawBar(x - size, x - size + 2 * size * health, seperated ? yy + barWidth * 1.45 : yy, barWidth + barChunk * 0.35, col, ctx[1])

                    if (shield || seperated) {
                        if (!seperated) ctx[1].globalAlpha *= 0.7;
                        ctx[1].globalAlpha *= 0.3 + 0.3 * shield;
                        drawBar(x - size, x - size + 2 * size * shield, seperated ? yy - barWidth * 1.45 : yy, barWidth + barChunk * 0.35, config.graphical.coloredHealthbars ? gameDraw.mixColors(col, color.guiblack, 0.25) : color.teal, ctx[1])
                    }
                    if (gui.showhealthtext) drawText(Math.round(instance.healthN) + "/" + Math.round(instance.maxHealthN), x, yy + barWidth * 2 + barWidth * config.graphical.separatedHealthbars * 2 + 10, 12 * ratio, color.guiwhite, "center");
                    if (config.game.healthPercentages && global.GUIStatus.renderhealth) {
                        const percent = Math.max(0, Math.min(100, Math.round(health * 100)));
                        const label = percent + "%";
                        ctx[1].globalAlpha = alpha * alpha * fade;
                        ctx[1].font = "bold " + 7 * ratio + "px Ubuntu";
                        ctx[1].textAlign = "center";
                        ctx[1].textBaseline = "middle";
                        ctx[1].lineWidth = 2 * ratio;
                        ctx[1].strokeStyle = color.black;
                        ctx[1].fillStyle = color.guiwhite;
                        ctx[1].strokeText(label, x, yy);
                        ctx[1].fillText(label, x, yy);
                    }
                    ctx[1].globalAlpha = alpha;
                }
            }
        }
    }

    function drawName(x, y, instance, ratio, alpha, isize) {
        if (!(0.02 > alpha)) {
            let fade = instance.render.status.getFade();
            fade *= fade;
            ctx[2].globalAlpha = fade;

            let size = isize * ratio;
            x += global.screenWidth / 2;
            y += global.screenHeight / 2;

            if (instance.id !== gui.playerid && instance.nameplate) {
                var name = instance.name.substring(7, instance.name.length + 1);
                var namecolor = instance.name.substring(0, 7);
                ctx[1].globalAlpha = alpha * alpha * fade;
                let g = Math.max(20, size);
                if (global.GUIStatus.renderPlayerNames) drawText(name, x, y - g * (global.GUIStatus.renderPlayerScores ? 1.9 : 1.45), 0.55 * g, namecolor == "#FFFFFF" ? color.guiwhite : namecolor, "center", false, 1, true, ctx[1]);
                if (global.GUIStatus.renderPlayerScores || typeof instance.score === "string") drawText(typeof instance.score === "string" ? instance.score : util.handleLargeNumber(instance.score, 1), x, y - 1.45 * g, 0.3 * g, namecolor == "#FFFFFF" ? color.guiwhite : namecolor, "center", false, 1, true, ctx[1]);
                ctx[1].globalAlpha = 1;
            }
        }
    }

    function drawSkillBars(spacing, alcoveSize) {
        // Draw skill bars
        if (global.mobile) return drawMobileSkillUpgrades(spacing, alcoveSize);
        statMenu.set(0 + (global.died || global.statHover || (global.canSkill && !gui.skills.every(skill => skill.cap === skill.amount))));
        const hovered = global.clickables.stat.check(global.mouse);
        global.skillClickLevel = 0;
        global.clickables.stat.hide();

        let vspacing = 5;
        let height = 14;
        let gap = 44.5;
        let len = alcoveSize - 10; // * global.screenWidth; // The 30 is for the value modifiers
        let save = len;
        let x = spacing + 3 + (statMenu.get() - 1) * (height + 50 + len * ska(gui.skills.reduce((largest, skill) => Math.max(largest, skill.cap), 0)));
        let y = global.screenHeight - spacing - 5.5 - height;
        let ticker = 11;
        let namedata;
        try {
            namedata = gui.getStatNames(global.mockups[parseInt(gui.type.split("-")[0])].statnames);
        } catch (e) {
            namedata = gui.getStatNames(global.missingno[0].statnames);
        }
        let clickableRatio = global.canvas.height / global.screenHeight / global.ratio;

        for (let i = 0; i < gui.skills.length; i++) {
            ticker--;
            //information about the bar
            let skill = gui.skills[i],
                name = namedata[ticker - 1],
                level = skill.amount,
                col = color[skill.color],
                cap = skill.softcap,
                maxLevel = skill.cap;

            if (!cap) continue;

            len = save;
            let max = 0,
                extension = cap > max,
                blocking = cap < maxLevel;
            if (extension) {
                max = cap;
            }

            const hoverX = (global.mouse.x / (clickableRatio * global.ratio) - x - height / 2 + gap) / save;
            const preview = hovered === ticker - 1 && global.canSkill && !global.upgradingClass && gui.points && level < cap
                ? Math.max(level + 1, Math.min(skaLevel(hoverX), cap, level + gui.points))
                : 0;
            if (preview > level) global.skillClickLevel = preview - level;

            //bar fills
            drawBar(x + height / 2, x - height / 2 + len * ska(cap) - 14, y + height / 2, height - 2.8 + config.graphical.barChunk, color.black);
            drawBar(x + height / 2, x + height / 2 + len * ska(cap) - gap, y + height / 2, height - 3, color.grey);
            drawBar(x + height / 2, x + height / 2 + len * ska(level) - gap, y + height / 2, height - 5.5 + config.graphical.barChunk, color.black);
            drawBar(x + height / 2, x + height / 2 + len * ska(level) - gap, y + height / 2, height - 3.5, col);
            if (preview > level) {
                ctx[2].globalAlpha = 0.5;
                drawBar(x + height / 2 + len * ska(level) - gap, x + height / 2 + len * ska(preview) - gap, y + height / 2, height - 3.5, col);
                ctx[2].globalAlpha = 1;
            }

            // Blocked-off area
            if (blocking) {
                ctx[2].lineWidth = 1;
                ctx[2].strokeStyle = color.grey;
                for (let j = cap + 1; j < max; j++) {
                    drawGuiLine(x + len * ska(j) - gap, y + 1.5, x + len * ska(j) - gap, y - 3 + height);
                }
            }

            // Vertical dividers
            ctx[2].strokeStyle = color.black;
            ctx[2].lineWidth = 1;
            for (let j = 1; j < Math.max(level, preview) + 1; j++) {
                drawGuiLine(x + len * ska(j) - gap, y + 1.5, x + len * ska(j) - gap, y - 3 + height);
            }

            // Skill name
            len = save * ska(max);
            let textcolor = level == maxLevel ? col : !gui.points || (cap !== maxLevel && level == cap) ? color.grey : color.guiwhite;
            drawText(name, Math.round(x + len / 2) - 5.5, y + height / 2, height - 4.1, textcolor, "center", true);

            // Skill key
            drawText(global.upgradingClass ? "+" : `[${getKeybind(`KEY_UPGRADE_${ticker}`)}]`, Math.round(x + len - height * 0.25) - 21, y + height / 2, height - 6, textcolor, "center", true);
            if (textcolor === color.guiwhite) {
                // If it's active
                global.clickables.stat.place(ticker - 1, x * clickableRatio, y * clickableRatio, len * clickableRatio, height * clickableRatio);
            }

            // Skill value
            if (preview || level) {
                drawText("+" + (preview || level), Math.round(x + len + 4) - 5.5, y + height / 2, height - 5, preview ? color.guiwhite : col, "left", true);
            }

            // Move on
            y -= height + vspacing;
        }

        global.clickables.hover.place(0, 0, y * clickableRatio, 0.8 * len * clickableRatio, (global.screenHeight - y) * clickableRatio);
        if (gui.points !== 0) {
            // Draw skillpoints to spend
            drawText("x" + gui.points, Math.round(x + len - 2) - 13, Math.round(y + height - 4) + 2, 18.5, color.guiwhite, "right");
        }
    }

    function drawSelfInfo(max) {
        if (global.died) return;
        //rendering information
        let width = 440,
            scorewidth = 70,
            scorelength = 0,
            height = 25.5,
            x = (global.screenWidth - width) / 2,
            y = global.screenHeight - 22 - height;
        if (config.graphical.oldUIStyle) {
            y += 2.5;
            width -= 90;
            scorewidth -= 37;
            height = 25;
            x = (global.screenWidth - width) / 2;
        }
        ctx[2].lineWidth = 10;
        let extraHeight = config.graphical.oldUIStyle ? 5 : 3;
        drawBar(x, x + width, y + height / 2, height - 3 + config.graphical.barChunk, color.black);
        drawBar(x, x + width, y + height / 2, height - 3, color.grey);
        drawBar(x, x + width * gui.__s.getProgress(), y + height / 2, height - 3.5, color.gold);
        const censorClass = config.game.dmcaMode && typeof gui.type === "string" && (global.mockups[parseInt(gui.type)]?.censor & 1);
        drawText("Level " + gui.__s.getLevel() + " " + (censorClass ? censorText(gui.class) : gui.class), x + width / 2, config.graphical.oldUIStyle ? y + height / 2 + 8 : y + height / 2 + 9, config.graphical.oldUIStyle ? 20.5 : 21, color.guiwhite, "center", false, 6);
        height = 17;
        y -= height + 5;
        if (config.graphical.oldUIStyle) {
            y += 2;
            scorewidth = 35;
        }
        if (global.GUIStatus.renderPlayerKillbar) {
            scorelength = -112.2;
            scorewidth = 160;
            if (config.graphical.oldUIStyle) {
                scorelength = -90.2;
                scorewidth = 120;
            }
            drawBar(x + scorewidth - scorelength, x + width - scorewidth - scorelength, y + height / 2, height - extraHeight + config.graphical.barChunk, color.black);
            drawBar(x + scorewidth - scorelength, x + width - scorewidth - scorelength, y + height / 2, height - extraHeight, color.grey);
            drawBar(x + scorewidth - scorelength, x - scorelength + width * ((scorewidth / width) + ((width - scorewidth * 2) / width) * (1 ? Math.min(1, gui.__s.getKills()[0] / 1) : 1)), y + height / 2, height - extraHeight - 0.5, (gui.__s.getScore() / gui.__s.getKills()[0] <= 40000) ? color.teal : color.purple);
            extraHeight = config.graphical.oldUIStyle ? 5 : 6;
            drawText("Kills: " + util.formatKills(...gui.__s.getKills()), x + width / 2 - scorelength, y + height / 2 + extraHeight, config.graphical.oldUIStyle ? 12 : 13, color.guiwhite, "center");
            extraHeight = config.graphical.oldUIStyle ? 5 : 3;
            scorelength = 72.5;
            scorewidth = 120;
            if (config.graphical.oldUIStyle) {
                scorelength = 65.5;
                scorewidth = 95;
            }
        }
        drawBar(x + scorewidth - scorelength, x + width - scorewidth - scorelength, y + height / 2, height - extraHeight + config.graphical.barChunk, color.black);
        drawBar(x + scorewidth - scorelength, x + width - scorewidth - scorelength, y + height / 2, height - extraHeight, color.grey);
        drawBar(x + scorewidth - scorelength, x - scorelength + width * ((scorewidth / width) + ((width - scorewidth * 2) / width) * (max ? Math.min(1, gui.__s.getScore() / max) : 1)), y + height / 2, height - extraHeight - 0.5, color.green);
        extraHeight = config.graphical.oldUIStyle ? 6 : 6;
        drawText("Score: " + util.formatLargeNumber(Math.round(gui.__s.getScore())), x + width / 2 - scorelength, y + height / 2 + extraHeight, config.graphical.oldUIStyle ? 12.5 : 13, color.guiwhite, "center");
        ctx[2].lineWidth = 4;
        var name = global.player.name.substring(7, global.player.name.length + 1);
        drawText(name, Math.round(x + width / 2) + 1.5, Math.round(y - 10 - 4) - 1, 31, global.nameColor == "#FFFFFF" ? color.guiwhite : global.nameColor, "center");
    }

    function handleSpeedMonitor() {
        if ((100 * gui.fps) < 100) global.serverStats.lag_color = color.orange; else global.serverStats.lag_color = color.guiwhite;
        if (global.metrics.rendertime < 10) global.metrics.rendertime_color = color.orange; else global.metrics.rendertime_color = color.guiwhite;
        if (global.serverStats.mspt > 28.0) {
            global.serverStats.mspt_color = color.red;
        } else if (global.serverStats.mspt > 20.0) {
            global.serverStats.mspt_color = color.orange;
        } else global.serverStats.mspt_color = color.guiwhite;
    }
    const xc = { cc: 0, dc: 0 };
    function drawKeyboardDisplay(spacing, alcoveSize) {
        if (!config.game.keyboardDisplay || global.mobile) return;
        let cmd = global.socket && global.socket.cmd;
        if (!cmd || !cmd.getInputs) return;
        let inputs = cmd.getInputs();

        let keySize = 37;
        let gap = 7;
        let width = keySize * 3 + gap * 2;
        let x = global.screenWidth - spacing - alcoveSize - width - 28;
        let y = global.screenHeight - spacing - width - 5;
        if (x < 5) x = 5;

        let keys = [
            [1, 0, "↑", inputs.up],
            [0, 1, "←", inputs.left],
            [1, 1, "↓", inputs.down],
            [2, 1, "→", inputs.right],
            [0, 2, "LMB", inputs.lmb],
            [1, 2, "MMB", inputs.mmb],
            [2, 2, "RMB", inputs.rmb]
        ];

        for (let i = 0; i < keys.length; i++) {
            let col = keys[i][0],
                row = keys[i][1],
                label = keys[i][2],
                active = keys[i][3],
                kx = x + col * (keySize + gap),
                ky = y + row * (keySize + gap);

            ctx[2].globalAlpha = active ? 0.85 : 0.55;
            ctx[2].fillStyle = active ? color.green : color.grey;
            drawGuiRect(kx, ky, keySize, keySize);
            ctx[2].globalAlpha = 1;
            ctx[2].strokeStyle = color.black;
            ctx[2].lineWidth = 3;
            drawGuiRect(kx, ky, keySize, keySize, true);
            drawText(label, kx + keySize / 2, ky + keySize / 2, label.length === 1 ? 22 : 13, color.guiwhite, "center", true, 1, 9);
        }
    }
    const isOverviewActive = () => global.gameStart && global.gameUpdate && !global.disconnected &&
        config.game.displayOverview && global.showOverview;

    function drawMinimapAndDebug(spacing, alcoveSize, GRAPHDATA, overview = false) {
        // Draw minimap and FPS monitors
        // Minimap stuff starts here
        let len = alcoveSize; // * global.screenWidth;
        let height = (len / global.gameWidth) * global.gameHeight;
        let dotSize = !global.mobile ? 2 : 3.5;
        if (overview) {
            const weight = 0.7 * global.gameWidth + 0.3 * global.gameHeight;
            len = (800 * global.gameWidth) / weight;
            height = (800 * global.gameHeight) / weight;
            dotSize *= 2;
        }
        let upgradeColumns = Math.ceil(gui.upgrades.length / 9);
        let x = global.mobile ? spacing : global.screenWidth - spacing - len - 5;
        let y = global.mobile ? spacing : global.screenHeight - height - spacing - 5;
        if (config.graphical.oldUIStyle) {
            x += 5;
            y += 5;
        }
        if (overview) {
            x = (global.screenWidth - len) / 2;
            y = (global.screenHeight - height) / 2;
        }
        if (global.GUIStatus.renderMinimap || overview) {
            if (global.mobile && !overview) {
                y += global.canUpgrade ? (alcoveSize / 1.5) * mobileUpgradeGlide.get() * upgradeColumns / 1.5 + spacing * + 1.55 + 9 : 0;
                y += global.canSkill || global.showSkill ? statMenu.get() * alcoveSize / 2.6 + spacing / 0.75 : 0;
            }

            // Calculate minimap center if needed
            let centerX = x + len / 2;
            let centerY = y + height / 2;

            ctx[2].globalAlpha = 0.4;
            ctx[2].save();
            ctx[2].fillStyle = color.white;
            global.advanced.roundArena == true ? drawGuiCircle(x + len / 2, y + height / 2, len / 2) : drawGuiRect(x, y, len, height);
            ctx[2].beginPath(); // We will not allow to draw outside of the minimap so we are only allowing minimap entities to draw INSIDE the minimap only
            global.advanced.roundArena == true ? ctx[2].arc(x + len / 2, y + height / 2, len / 2, 0, 2 * Math.PI) : ctx[2].rect(x, y, len, height); // Draw everything inside the minimap
            ctx[2].clip();

            if (global.roomSetup.length) {
                let W = global.roomSetup[0].length,
                    H = global.roomSetup.length,
                    i = 0;

                // Use the rendered camera, not the unsmoothed position.
                let playerWorldX = global.player.camX;
                let playerWorldY = global.player.camY;

                for (let ycell = 0; ycell < H; ycell++) {
                    let j = 0;
                    for (let xcell = 0; xcell < W; xcell++) {
                        let cell = global.roomSetup[ycell][xcell];
                        // Calculate cell world position
                        let cellWorldX = (xcell / W - 0.5) * global.gameWidth;
                        let cellWorldY = (ycell / H - 0.5) * global.gameHeight;

                        // Calculate relative position to player
                        let relX = cellWorldX - playerWorldX;
                        let relY = cellWorldY - playerWorldY;

                        // Convert to minimap coordinates
                        let minimapX = config.game.centeredMinimap ? centerX + (relX / global.gameWidth) * len : x + (j * len) / W;
                        let minimapY = config.game.centeredMinimap ? centerY + (relY / global.gameHeight) * height : y + (i * height) / H;
                        let cellWidth = len / W;
                        let cellHeight = height / H;
                        if (!cell) {
                            ctx[2].fillStyle = gameDraw.getColor("border", true);
                            drawGuiRect(minimapX, minimapY, cellWidth, cellHeight);
                        } else {
                            let color = cell.color;
                            if (color == "none") cell.color = "pureBlack";
                            if (cell.renderImage) {
                                ctx[2].globalAlpha = 1;
                                ctx[2].drawImage(cell.renderImage, minimapX, minimapY, cellWidth, cellHeight);
                            }
                            ctx[2].globalAlpha = 0.4;
                            ctx[2].fillStyle = gameDraw.getColor(color);
                            if (gameDraw.getColor(color) !== gameDraw.color.white) {
                                drawGuiRect(minimapX, minimapY, cellWidth, cellHeight);
                            }
                        };
                        j++;
                    }
                    i++;
                }
            }
            ctx[2].globalAlpha = 1;
            for (let entity of minimap.get()) {
                ctx[2].fillStyle = gameDraw.mixColors(gameDraw.modifyColor(entity.color), color.black, 0.3);
                ctx[2].globalAlpha = entity.alpha;

                // Calculate entity position relative to player
                let relX = entity.x - global.player.camX;
                let relY = entity.y - global.player.camY;

                // Convert to minimap coordinates
                let minimapX = config.game.centeredMinimap ? centerX + (relX / global.gameWidth) * len : x + (entity.x / global.gameWidth + 0.5) * len;
                let minimapY = config.game.centeredMinimap ? centerY + (relY / global.gameHeight) * height : y + (entity.y / global.gameHeight + 0.5) * height;

                switch (entity.type) {
                    case 2:
                        // Draw wall entities
                        let trueSize = (entity.size + 2) / 1.1283791671;
                        let sizeOnMap = (trueSize / global.gameWidth) * len;
                        drawGuiRect(minimapX - sizeOnMap, minimapY - sizeOnMap, sizeOnMap * 2, sizeOnMap * 2);
                        break;
                    case 1:
                        // Draw rock/other entities
                        let entitySize = (entity.size / global.gameWidth) * len;
                        drawGuiCircle(minimapX, minimapY, entitySize);
                        break;
                    case 0:
                        // Draw other players
                        if (entity.id !== gui.playerid) {
                            drawGuiCircle(minimapX, minimapY, dotSize);
                        }
                        break;
                }
            }

            ctx[2].globalAlpha = 1;
            ctx[2].lineWidth = 1;
            ctx[2].strokeStyle = color.guiblack;
            ctx[2].fillStyle = color.guiblack;
            // Draw yourself in the minimap
            drawGuiCircle(config.game.centeredMinimap ? centerX : x + (global.player.camX / global.gameWidth + 0.5) * len, config.game.centeredMinimap ? centerY : y + (global.player.camY / global.gameHeight + 0.5) * height, dotSize, false);
            ctx[2].restore();
            ctx[2].globalAlpha = 1;
            ctx[2].strokeStyle = color.guiblack;
            ctx[2].fillStyle = color.black;
            // Draw border of the minimap
            ctx[2].lineWidth = overview ? 6 : 3;
            global.advanced.roundArena == true ? drawGuiCircle(x + len / 2, y + height / 2, len / 2, true) : drawGuiRect(x, y, len, height, true); // Border
        }
        if (overview) return;
        if (global.mobile || !global.GUIStatus.renderMinimap) {
            x = global.screenWidth - spacing - len;
            y = global.screenHeight - spacing;
        }
        if (global.showDebug && global.showLagGraph) {
            drawGuiRect(x, y - 40, len, 30);
            lagGraph(lag.get(), x, y - 40, len, 30, color.teal);
            gapGraph(global.metrics.rendergap, x, y - 40, len, 30, color.pink);
            timingGraph(GRAPHDATA, x, y - 40, len, 30, color.yellow);
            y -= 39;
        }

        // Draw dymanic text colorings for FPS/player entries
        handleSpeedMonitor();

        if (!global.metrics.latency.length) global.metrics.latency.push(0);
        let ping = global.metrics.latency.reduce((b, a) => b + a, 1) / global.metrics.latency.length - 1;
        let xloc = global.player.renderx / 30;
        let yloc = global.player.rendery / 30;
        let watermarkText = "Open Source Arras";
        let versionLength = (measureText(global.version ?? "v?", 32)) / 2;
        let length = Math.max(measureText(watermarkText, 32)) / 16;
        let watermarkTextPos1 = Math.round(x + len / 2) + 0.5;
        let watermarkColor = gameDraw.getColor({gradient: true, asset: [{color: `${color.blue}`}, {color: `${color.green}`}]}, ctx[2], watermarkTextPos1 - length, length * 0.085, watermarkTextPos1 + length, 0);
        if (global.showDebug) {
            let getRenderingInfo = (data, isTurret) => {
                isTurret ? global.renderingInfo.turretEntities += data.length : global.renderingInfo.entities += data.length;
                for (let instance of data) {
                    if (instance.name && instance.id !== gui.playerid) global.renderingInfo.entitiesWithName++;
                    if (instance.turrets.length) getRenderingInfo(instance.turrets, true);
                };
            };
            getRenderingInfo(global.entities, false);
            if (!global.tankSpeedHistory) global.tankSpeedHistory = [];
            const HISTORY_LENGTH = 5;
            let rawSpeed = Math.sqrt(global.player.vx * global.player.vx + global.player.vy * global.player.vy) * config.roomSpeed;
            rawSpeed = rawSpeed * 0.765;
            global.tankSpeedHistory.push(rawSpeed);
            if (global.tankSpeedHistory.length > HISTORY_LENGTH) global.tankSpeedHistory.shift();
            let tankSpeed = global.tankSpeedHistory.reduce((sum, val) => sum + val, 0) / global.tankSpeedHistory.length;
            let fmtData = n => n >= 1073741824 ? (n / 1073741824).toFixed(2) + " GB" : n >= 1048576 ? (n / 1048576).toFixed(2) + " MB" : n >= 1024 ? (n / 1024).toFixed(1) + " KB" : n + " B";
            let lastPacketMs = global.metrics.lastPacketTime ? Math.max(0, Date.now() - global.metrics.lastPacketTime) : 0;
            drawText(watermarkText, x + len, y - 11 - 13 * 14.25 - 2, 16.5, watermarkColor, "right");
            drawText(`§${global.serverStats.lag_color}§ ${(100 * gui.fps).toFixed(2)}% §reset§/ ` + global.serverStats.players + ` player${global.serverStats.players == 1 ? "" : "s"}`, x + len, y - 11 - 12 * 14, 10, color.guiwhite, "right");
            drawText(`Coordinates: (${xloc.toFixed(2)}, ${yloc.toFixed(2)})`, x + len, y - 11 - 11 * 14, 10, color.guiwhite, "right");
            drawText("Speed: " + tankSpeed.toFixed(2) + " gu/s", x + len, y - 11 - 10 * 14, 10, color.guiwhite, "right");
            drawText("Memory: " + global.metrics.rendergap.toFixed(1) + " MiB", x + len, y - 11 - 9 * 14, 10, color.guiwhite, "right");
            drawText(`Rendering: e ${global.renderingInfo.entities} t: ${global.renderingInfo.turretEntities} n: ${global.renderingInfo.entitiesWithName}`, x + len, y - 11 - 8 * 14, 10, color.guiwhite, "right");
            drawText(`WS sent: ${fmtData(global.bandwidth.totalHa)}`, x + len, y - 11 - 7 * 14, 10, color.guiwhite, "right");
            drawText(`WS received: ${fmtData(global.bandwidth.totalFa)}`, x + len, y - 11 - 6 * 14, 10, color.guiwhite, "right");
            drawText("Update Rate: " + global.metrics.updatetime + "Hz", x + len, y - 11 - 5 * 14, 10, color.guiwhite, "right");
            drawText("Prediction: " + Math.round(GRAPHDATA) + "ms", x + len, y - 11 - 4 * 14, 10, color.guiwhite, "right");
            drawText("Last packet: " + lastPacketMs + "ms ago", x + len, y - 11 - 3 * 14, 10, color.guiwhite, "right");
            drawText("Build ID: " + global.version ?? "v?", x + len, y - 11 - 2 * 14, 10, color.guiwhite, "right");
            drawText(`§${global.metrics.rendertime_color}§ ${global.metrics.rendertime} FPS §reset§/` + `§${global.serverStats.mspt_color}§ ${global.serverStats.mspt} mspt : ${global.metrics.mspt.toFixed(1)} gmspt`, x + len, y - 11 - 1 * 14, 10, color.guiwhite, "right");
            drawText(ping.toFixed(1) + " ms  " + global.serverStats.serverGamemodeName + " " + global.locationHash, x + len, y - 11, 10, color.guiwhite, "right");
        } else if (!global.GUIStatus.minimapReducedInfo) {
            drawText(watermarkText, x + len, y - 11 - 3 * 14.5 - 2, 16.5, watermarkColor, "right");
            drawText(global.serverStats.players + ` player${global.serverStats.players == 1 ? "" : "s"}`, x + len, y - 11 - 2 * 14, 10, color.guiwhite, "right");
            drawText(`§${global.metrics.rendertime_color}§ ${global.metrics.rendertime} FPS §reset§/` + `§${global.serverStats.mspt_color}§ ${global.serverStats.mspt} mspt`, x + len, y - 11 - 1 * 14, 10, color.guiwhite, "right");
            drawText(ping.toFixed(1) + " ms  " + global.serverStats.serverGamemodeName + " " + global.locationHash, x + len, y - 11, 10, color.guiwhite, "right");
        } else drawText(watermarkText, x + len, y + 17 - 2 * 14.5 - 2, 16.5, watermarkColor, "right");
    }

    function drawLeaderboard(spacing, alcoveSize, max) {
        // Draw leaderboard
        let lb = leaderboard.get();
        let vspacing = 4;
        let len = alcoveSize; // * global.screenWidth;
        let height = 14;
        let x = global.screenWidth - spacing - 10;
        let y = spacing + height + 13;
        if (config.graphical.oldUIStyle) {
            x += 10;
            y -= 5;
        }
        lbGlide.set(0 + lb.data.length > 0);
        let glide = lbGlide.get();
        x -= lb.data.length ? len * glide : len * glide;

        // Animation things
        let mobileGlide = mobileUpgradeGlide.get();
        if (global.mobile) {
            if (global.canUpgrade && 2 * 20 + gui.upgrades.length * (6.5 * 23 + 17) > 1.4 * x) {
                y += (alcoveSize / 1.4) * mobileGlide;
            }
            y += global.canSkill || global.showSkill ? (alcoveSize / 2.2 /*+ spacing * 2*/) * statMenu.get() : 0;
        }
        drawText("Leaderboard", Math.round(x + len / 2) + 0.5, Math.round(y - 6) + 0.5, height + 3.5, color.guiwhite, "center", false, 1, 5.5);
        y += 7;

        for (let i = 0; i < lb.data.length; i++) {
            let entry = lb.data[i];
            let lbEntry = leaderboardEntries[entry.id];
            if (!lbEntry) {
                lbEntry = leaderboardEntries[entry.id] = {
                    ...entry,
                    leaderboardUpdate,
                    animX: Smoothbar(0, 0.30, 1.5, 0.045, true),
                    animY: Smoothbar(0, 0.30, 1.5, 0.045, true),
                    x: 0,
                    y: i,
                    targetX: 1,
                    targetY: i
                };
            }
            if (lbEntry.y !== i && lbEntry.targetY !== i) lbEntry.targetY = i;

            lbEntry.image = entry.image;
            lbEntry.position = entry.position;
            lbEntry.barColor = entry.barColor;
            lbEntry.label = entry.label;
            lbEntry.score = entry.score;
            lbEntry.nameColor = entry.nameColor;
            lbEntry.visible = true;
            lbEntry.update = leaderboardUpdate;
        }
        for (let id in leaderboardEntries) {
            let entry = leaderboardEntries[id];
            if (entry.update !== leaderboardUpdate && entry.targetX !== 0) entry.targetX = 0;
            if (entry.update === leaderboardUpdate && entry.targetX === 0) entry.targetX = 1;
            if (entry.animX.get() > 0.999) {
                entry.animX.force(0);
                entry.x = entry.targetX;
                if (entry.x === 0) {
                    entry.visible = false;
                    delete leaderboardEntries[id];
                };
            }
            if (entry.animY.get() > 0.999) {
                entry.animY.force(0);
                entry.y = entry.targetY;
            }
            if (entry.x !== entry.targetX) entry.animX.set(1);
            if (entry.y !== entry.targetY) entry.animY.set(1);

            if (entry.visible) {
                let scale = height / entry.position.axis;
                let fullX = global.screenWidth + 1.5 * height + scale * entry.position.middle.x * Math.SQRT1_2 + 10;
                let entryX = entry.x ? x : fullX;
                if (entry.x !== entry.targetX) entryX = entryX + entry.animX.get() * ((entry.targetX ? x : fullX) - entryX);
                let entryPos = entry.y;
                if (entry.y !== entry.targetY) entryPos = entry.y + entry.animY.get() * (entry.targetY - entry.y);
                let entryY = y + (vspacing + height) * entryPos;

                drawBar(entryX, entryX + len, entryY + height / 2 - .7, height - 3 + config.graphical.barChunk, color.black);
                drawBar(entryX, entryX + len, entryY + height / 2 - .7, height - 3, color.grey);
                let shift = Math.min(1, entry.score / max);
                drawBar(entryX, entryX + len * shift, entryY + height / 2 - .7, height - 3.5, gameDraw.modifyColor(entry.barColor, "mirror 0 1 0 false"));

                // Leadboard name + score
                let nameColor = entry.nameColor || "#FFFFFF";
                let overwritelabel = entry.label.includes("#")
                    ? entry.label.replace("##", Math.round(entry.score).toString()).replace("#s", 1 === Math.round(entry.score) ? "" : "s")
                    : false;
                drawText(overwritelabel ? overwritelabel : entry.label + (": " + util.handleLargeNumber(Math.round(entry.score))), entryX + len / 2, entryY + height / 2, height - 4.5, nameColor == "#FFFFFF" ? color.guiwhite : nameColor, "center", true);

                // Mini-image
                if (entry.renderEntity) {
                    let xx = entryX - 1.5 * height - scale * entry.position.middle.x * Math.SQRT1_2,
                        yy = entryY + 0.5 * height - scale * entry.position.middle.y * Math.SQRT1_2,
                        baseColor = entry.color;
                    drawEntity(baseColor, xx, yy, entry.image, 1 / scale, 1, (scale * scale) / entry.image.size, (scale * scale) / entry.image.size / 8.5, -Math.PI / 4, true, ctx[2], false, entry.image.render, false, true);
                }
            }
        }
        leaderboardUpdate++;
    }

    function drawAvailableUpgrades(spacing, alcoveSize) {
        // Draw upgrade menu
        if (global.optionsMenu_Anim.isOpened) global.clickables.upgrade.hide();
        global.clickables.dailyTankUpgrade.hide();
        global.clickables.dailyTankAd.hide();
        if (gui.upgrades.length > 0) {
            let internalSpacing = 15;
            let len = alcoveSize / 2;
            let height = len;

            // Animation processing
            global.columnCount = Math.max(global.mobile ? 9 : 3, Math.floor(gui.upgrades.length ** 0.55));
            if (!global.canUpgrade) {
                upgradeMenu.force(-global.columnCount * 3)
                global.canUpgrade = true;
            } else
                if (global.pullUpgradeMenu) {
                    upgradeMenu.set(-global.columnCount * 3);
                } else upgradeMenu.set(0);
            let glide = upgradeMenu.get();

            upgradeSpin = Date.now() * 0.0005;
            upgradeSpin = upgradeSpin - (Math.floor(upgradeSpin / Math.PI / 2) * Math.PI * 2);

            let x = glide * 2 * spacing + spacing + 5;
            let y = spacing - height - 2.8 * internalSpacing + 5;
            let xStart = x;
            let initialX = x;
            let rowWidth = 0;
            let initialY = y;
            let ticker = 0;
            let upgradeNum = 0;
            let colorIndex = 0;
            let clickableRatio = global.canvas.height / global.screenHeight / global.ratio;
            let lastBranch = -1;
            let upgradeHoverIndex = global.clickables.upgrade.check({ x: global.mouse.x, y: global.mouse.y });

            for (let i = 0; i < gui.upgrades.length; i++) {
                let upgrade = gui.upgrades[i];
                let upgradeBranch = upgrade[0];
                let upgradeBranchLabel = upgrade[1] == "undefined" ? "" : upgrade[1];
                let model = upgrade[2];

                // Draw either in the next row or next column
                if (ticker === global.columnCount || upgradeBranch != lastBranch) {
                    x = xStart;
                    y += height + internalSpacing;
                    if (upgradeBranch != lastBranch) {
                        if (upgradeBranchLabel.length > 0) {
                            drawText(" " + upgradeBranchLabel, xStart, y + internalSpacing * 2, internalSpacing * 2.3, color.guiwhite, "left", false);
                            y += 3 * internalSpacing;
                        }
                        y += 1.8 * internalSpacing;
                        colorIndex = 0;
                    }
                    lastBranch = upgradeBranch;
                    ticker = 0;
                } else {
                    x += len + internalSpacing;
                }

                if (y > initialY) initialY = y;
                rowWidth = x;
                !global.optionsMenu_Anim.isOpened && global.clickables.upgrade.place(i, x * clickableRatio, y * clickableRatio, len * clickableRatio, height * clickableRatio);

                drawEntityIcon(model, x, y, len, height, 1, upgradeSpin, 0.6, colorIndex++, global.upgradingClass ? (!global.mobile ? getKeybind(`KEY_UPGRADE_${upgradeNum + 1}`) : false) : false, !global.mobile ? upgradeNum == upgradeHoverIndex : false);

                ticker++;
                upgradeNum++;
            }

            // Draw dont upgrade button
            let h = 20,
                textScale = (h - 0.9) - 6,
                msg = "Don't Upgrade",
                m = measureText(msg, textScale),
                buttonX = initialX + (rowWidth + len - initialX) / 2,
                buttonY = initialY + height + internalSpacing - 5;

            drawButton(buttonX, buttonY, m, h, 1, config.graphical.oldUIStyle ? "bar" : "rect", msg, textScale - 3.3, color.vlgrey, false, false, true, "skipUpgrades", clickableRatio, {
                index: 0
            });

            if (gui.dailyTank && gui.dailyTank.tank) {
                let image = util.requestEntityImage(gui.dailyTank.tank, gui.color);
                let hover = global.clickables.dailyTankUpgrade.check({ x: global.mouse.x, y: global.mouse.y });
                image.upgradeColor = "rainbow 0 1 0 false";
                drawEntityIcon(image, xStart, initialY + height + internalSpacing + 50, len, height, 1, upgradeSpin, 0.4, 10, false, hover);
                drawText("Daily Tank!", xStart + 50, initialY + height + internalSpacing + 67, 12, gameDraw.animatedColor.rainbow, "center");
                global.clickables.dailyTankUpgrade.set(xStart * clickableRatio, (initialY + height + internalSpacing + 50) * clickableRatio, len * clickableRatio, height * clickableRatio);
                gui.dailyTank.ads && drawButton(xStart + 50, initialY + height + internalSpacing + 160, m, h, 1, "rect", "Watch An Ad", textScale - 3.3, color.vlgrey, false, false, true, "dailyTankAd", clickableRatio, {
                    index: false
                });
            }

            // Upgrade tooltip
            if (upgradeHoverIndex > -1 && upgradeHoverIndex < gui.upgrades.length && !global.mobile) {
                let picture = gui.upgrades[upgradeHoverIndex][2];
                if (picture.upgradeTooltip.length > 0) {
                    let boxWidth = measureText(picture.name, alcoveSize / 10),
                        boxX = global.mouse.x * global.screenWidth / global.canvas.width + 2,
                        boxY = global.mouse.y * global.screenHeight / global.canvas.height + 2,
                        boxPadding = 6,
                        splitTooltip = picture.upgradeTooltip.split("\n"),
                        textY = boxY + boxPadding + alcoveSize / 10;

                    // Tooltip box width
                    for (let line of splitTooltip) boxWidth = Math.max(boxWidth, measureText(line, alcoveSize / 15));

                    // Draw tooltip box
                    gameDraw.setColor(ctx[2], color.dgrey);
                    ctx[2].lineWidth /= 1.5;
                    drawGuiRect(boxX, boxY, boxWidth + boxPadding * 3, alcoveSize * (splitTooltip.length + 1) / 10 + boxPadding * 3, false);
                    drawGuiRect(boxX, boxY, boxWidth + boxPadding * 3, alcoveSize * (splitTooltip.length + 1) / 10 + boxPadding * 3, true);
                    ctx[2].lineWidth *= 1.5;
                    drawText(picture.name, boxX + boxPadding * 1.5, textY, alcoveSize / 10, color.guiwhite);

                    for (let t of splitTooltip) {
                        textY += boxPadding + alcoveSize / 15
                        drawText(t, boxX + boxPadding * 1.5, textY, alcoveSize / 15, color.guiwhite);
                    }
                }
            }
        } else {
            global.canUpgrade = false;
            upgradeMenu.force(0);
            global.clickables.upgrade.hide();
            global.clickables.skipUpgrades.hide();
        }
    }

    // MOBILE UI FUNCTIONS
    function drawMobileJoysticks() {
        // Draw the joysticks.
        let radius = Math.min(
            global.mobileStatus.useBigJoysticks ? global.screenWidth * 0.8 : global.screenWidth * 0.6,
            global.mobileStatus.useBigJoysticks ? global.screenHeight * 0.16 : global.screenHeight * 0.12
        );

        ctx[2].globalAlpha = 0.3;
        ctx[2].fillStyle = "#FFFFFF";
        ctx[2].beginPath();
        ctx[2].arc(
            (global.screenWidth * 1) / 6,
            (global.screenHeight * 2) / 3,
            radius,
            0,
            2 * Math.PI
        );
        ctx[2].arc(
            (global.screenWidth * 5) / 6,
            (global.screenHeight * 2) / 3,
            radius,
            0,
            2 * Math.PI
        );
        ctx[2].fill();
        ctx[2].globalAlpha = 0.5;
        ctx[2].fillStyle = "#FFFFFF";
        ctx[2].beginPath();
        if (global.mobileStatus.showJoysticks && global.canvas.movementTouchPos) {
            ctx[2].arc(
                global.canvas.movementTouchPos.x + (global.screenWidth * 1) / 6,
                global.canvas.movementTouchPos.y + (global.screenHeight * 2) / 3,
                radius / 2.5,
                0,
                2 * Math.PI
            );
            ctx[2].arc(
                global.canvas.controlTouchPos.x + (global.screenWidth * 5) / 6,
                global.canvas.controlTouchPos.y + (global.screenHeight * 2) / 3,
                radius / 2.5,
                0,
                2 * Math.PI
            );
        }
        ctx[2].fill();

        // crosshair
        drawCrosshair();
    };

    function drawCrosshair() {
        if (global.mobileStatus.showCrosshair && (global.mobileStatus.enableCrosshair || global.gamepadMode)) {
            const crosshairpos = {
                x: global.screenWidth / 2 + global.player.target.x,
                y: global.screenHeight / 2 + global.player.target.y
            };
            ctx[2].lineWidth = 1;
            ctx[2].globalAlpha = 1;
            gameDraw.setColor(ctx[2], color.black);
            ctx[2].beginPath();
            ctx[2].moveTo(crosshairpos.x, crosshairpos.y - 20);
            ctx[2].lineTo(crosshairpos.x, crosshairpos.y + 20);
            ctx[2].moveTo(crosshairpos.x - 20, crosshairpos.y);
            ctx[2].lineTo(crosshairpos.x + 20, crosshairpos.y);
            ctx[2].closePath();
            ctx[2].stroke();
        }
    }
    //this operator mobile keyboard took me hours like glitches, goofy buttons and settings cant click bug ;-; (Mehmet303j)
    function drawOperatorKeyboard(spacing, alcoveSize) {
    global.clickables.operatorKeys.hide();
    if (!global.hasOperator) return;

    let index = 1;
    let clickableRatio = global.canvas.height / global.screenHeight / global.ratio;
    let upgradeColumns = Math.ceil(gui.upgrades.length / 9);

    let yOffset = 0;
    yOffset += global.canUpgrade ? (alcoveSize / 1.5) * mobileUpgradeGlide.get() * upgradeColumns / 1.5 + spacing * (upgradeColumns + 1.55) + -17.5 : 0;
    yOffset += global.canSkill || global.showSkill ? statMenu.get() * alcoveSize / 2.6 + spacing / 0.75 : 0;

    let baseSize = (alcoveSize - spacing * 2) / 3;
    const toggleSize = baseSize;
    const toggleX = alcoveSize + spacing * 2 + baseSize + spacing;
    const toggleY = yOffset + spacing;

    // Toggle butonu, operatorKeys grubunda ama index 0 sabit (tuşlar 1'den başlıyor, çakışmıyor)
    global.clickables.operatorKeys.place(0, toggleX * clickableRatio, toggleY * clickableRatio, toggleSize * clickableRatio, toggleSize * clickableRatio);

    ctx[2].fillStyle = global.operatorKeyboard.open ? color.guiwhite : color.grey;
    drawGuiRect(toggleX, toggleY, toggleSize, toggleSize);
    ctx[2].globalAlpha = 1;
    drawText("`", toggleX + toggleSize / 2, toggleY + toggleSize / 2, toggleSize * 0.6, color.guiwhite, "center", true);
    ctx[2].strokeStyle = color.black;
    ctx[2].lineWidth = 3;
    drawGuiRect(toggleX, toggleY, toggleSize, toggleSize, true);

    if (!global.operatorKeyboard.open) return;

    const columns = 12;
    const startX = toggleX + toggleSize + spacing;
    const startY = toggleY;
    const keySize = Math.min(38, (global.screenWidth - startX - spacing) / columns - spacing);
    const rowHeight = keySize + spacing;

    for (let row = 0; row < global.operatorKeyboardRows.length; row++) {
        const keys = global.operatorKeyboardRows[row];
        for (let col = 0; col < keys.length; col++) {
            const key = keys[col];
            const x = startX + col * (keySize + spacing);
            const y = startY + row * rowHeight;

            global.clickables.operatorKeys.place(index, x * clickableRatio, y * clickableRatio, keySize * clickableRatio, keySize * clickableRatio);

            const armed = key.prefix && global.operatorKeyboard.prefix === key.prefix;
            const usable = key.code || key.prefix || (global.operatorKeyboard.prefix && key[global.operatorKeyboard.prefix]);
            ctx[2].globalAlpha = usable ? 0.5 : 0.2;
            ctx[2].fillStyle = armed ? color.guiwhite : color.grey;
            drawGuiRect(x, y, keySize, keySize);
            ctx[2].globalAlpha = usable ? 1 : 0.4;
            drawText(key.label, x + keySize / 2, y + keySize / 2, keySize * 0.55, armed ? color.black : color.guiwhite, "center", true);
            ctx[2].strokeStyle = color.black;
            ctx[2].lineWidth = 2;
            drawGuiRect(x, y, keySize, keySize, true);
            index++;
        }
    }
    ctx[2].globalAlpha = 1;
}
    function drawMobileButtons(spacing, alcoveSize) {
        let makeButton = (index, x, y, width, height, text, clickableRatio) => {
            // Set the clickable's position
            global.clickables.mobileButtons.place(index, x * clickableRatio, y * clickableRatio, width * clickableRatio, height * clickableRatio);

            // Draw boxes
            ctx[2].globalAlpha = 0.5;
            ctx[2].fillStyle = color.grey;
            drawGuiRect(x, y, width, height);
            ctx[2].globalAlpha = 0.1;
            ctx[2].fillStyle = color.black;
            drawGuiRect(x, y + height * 0.6, width, height * 0.4);
            ctx[2].globalAlpha = 1;

            // Draw text
            drawText(text, x + width / 2, y + height * 0.5, height * 0.6, color.guiwhite, "center", true);

            // Draw the borders
            ctx[2].strokeStyle = color.black;
            ctx[2].lineWidth = 3;
            drawGuiRect(x, y, width, height, true);
        }

        let makeButtons = (buttons, startX, startY, baseSize, clickableRatio, spacing) => {
            let x = startX, y = startY, index = 0;

            for (let row = 0; row < buttons.length; row++) {
                for (let col = 0; col < buttons[row].length; col++) {
                    makeButton(buttons[row][col][3] ?? index, x, y, baseSize * (buttons[row][col][1] ?? 1), baseSize * (buttons[row][col][2] ?? 1), buttons[row][col][0], clickableRatio);
                    x += baseSize * (buttons[row][col][1] ?? 1) + spacing;
                    index++;
                }

                x = startX;
                y += Math.max(...buttons[row].map(b => baseSize * (b[2] ?? 1))) + spacing;
            }
        }
        if (global.clickables.mobileButtons.active == null) global.clickables.mobileButtons.active = false;
        if (global.clickables.mobileButtons.altFire == null) global.clickables.mobileButtons.altFire = false;

        // Hide the buttons
        global.clickables.mobileButtons.hide();

        // Some animations.
        mobileUpgradeGlide.set(0 + (global.canUpgrade || global.upgradeHover));

        // Some sizing variables
        let clickableRatio = global.canvas.height / global.screenHeight / global.ratio;
        let upgradeColumns = Math.ceil(gui.upgrades.length / 9);
        let yOffset = 0;
        if (global.mobile) {
            yOffset += global.canUpgrade ? (alcoveSize / 1.5 /*+ spacing * 2*/) * mobileUpgradeGlide.get() * upgradeColumns / 1.5 + spacing * (upgradeColumns + 1.55) + -17.5 : 0;
            yOffset += global.canSkill || global.showSkill ? statMenu.get() * alcoveSize / 2.6 + spacing / 0.75 : 0;
        }
        let buttons;
        let baseSize = (alcoveSize - spacing * 2) / 3;

        if (global.mobile) {
            buttons = global.clickables.mobileButtons.active ? [
                [[global.clickables.mobileButtons.active ? "-" : "+"], [`Alt ${global.clickables.mobileButtons.altFire ? "Manual" : "Disabled"}`, 6], [`${!document.fullscreenElement ? "Full" : "Exit Full"} Screen`, 5]],
                [["Autofire", 3.5], ["Reverse", 3.5], ["Self-Destruct", 5]],
                [["Autospin", 3.5], ["Override", 3.5], ["Level Up", 5]],
                [["Action", 3.5], ["Special", 3.5], ["Chat", 5]],
            ] : [
                [[global.clickables.mobileButtons.active ? "-" : "+"]],
            ];
        }
        if (global.clickables.mobileButtons.altFire) buttons.push([["\u2756", 2, 2]]);

        let len = alcoveSize;
        makeButtons(buttons, len + spacing * 2, yOffset + spacing, baseSize, clickableRatio, spacing);
    }

    function drawMobileSkillUpgrades(spacing, alcoveSize) {
        global.canSkill = gui.points > 0 && gui.skills.some(s => s.amount < s.cap) && !global.canUpgrade;
        global.showSkill = !global.canUpgrade && !global.canSkill && global.died;
        statMenu.set(global.canSkill || global.showSkill || global.disconnected ? 1 : 0);
        let n = statMenu.get();
        global.clickables.stat.hide();
        let t = alcoveSize / 2,
            q = alcoveSize / 3,
            x = 2 * n * spacing - spacing,
            statNames,
            clickableRatio = global.canvas.height / global.screenHeight / global.ratio;

            try {
                statNames = gui.getStatNames(global.mockups[parseInt(gui.type.split("-")[0])].statnames);
            } catch (e) {
                statNames = gui.getStatNames(global.missingno[0].statnames);
            }

        if (global.canSkill || global.showSkill) {
            for (let i = 0; i < gui.skills.length; i++) {
                let skill = gui.skills[i],
                    softcap = skill.softcap;

                if (softcap <= 0) continue;

                let amount = skill.amount,
                    skillColor = color[skill.color],
                    cap = skill.cap,
                    name = statNames[9 - i].split(/\s+/),
                    halfNameLength = Math.floor(name.length / 2),
                    [name1, name2] = name.length === 1 ? [name[0], null] : [name.slice(0, halfNameLength).join(" "), name.slice(halfNameLength).join(" ")];

                ctx[2].globalAlpha = 0.5;
                ctx[2].fillStyle = skillColor;
                drawGuiRect(x, spacing, t, 2 * q / 3);

                ctx[2].globalAlpha = 0.1;
                ctx[2].fillStyle = color.black;
                drawGuiRect(x, spacing + q * 2 / 3 * 2 / 3, t, q * 2 / 3 / 3);

                ctx[2].globalAlpha = 1;
                ctx[2].fillStyle = color.guiwhite;
                drawGuiRect(x, spacing + q * 2 / 3, t, q / 3);

                ctx[2].fillStyle = skillColor;
                drawGuiRect(x, spacing + q * 2 / 3, t * amount / softcap, q / 3);

                ctx[2].strokeStyle = color.black;
                ctx[2].lineWidth = 1;
                for (let j = 1; j < cap; j++) {
                    let width = x + j / softcap * t;
                    drawGuiLine(width, spacing + q * 2 / 3, width, spacing + q);
                }

                cap === 0 || !gui.points || softcap !== cap && amount === softcap || global.clickables.stat.place(9 - i, x * clickableRatio, spacing * clickableRatio, t * clickableRatio, q * clickableRatio);

                if (name2) {
                    drawText(name2, x + t / 2, spacing + q * 0.55, q / 5, color.guiwhite, "center");
                    drawText(name1, x + t / 2, spacing + q * 0.3, q / 5, color.guiwhite, "center");
                } else {
                    drawText(name1, x + t / 2, spacing + q * 0.425, q / 5, color.guiwhite, "center");
                }

                if (amount > 0) {
                    drawText(`+${amount}`, x + t / 2, spacing + q * 1.3, q / 4, skillColor, "center");
                }

                ctx[2].strokeStyle = color.black;
                ctx[2].globalAlpha = 1;
                ctx[2].lineWidth = 3;
                drawGuiLine(x, spacing + q * 2 / 3, x + t, spacing + q * 2 / 3);
                drawGuiRect(x, spacing, t, q, true);

                x += n * (t + 14);
            }

            if (gui.points > 1) {
                drawText(`x${gui.points}`, x, spacing + 20, 20, color.guiwhite, "left");
            }
        }
    }; // END OF MOBILE FUNCTIONS

    let ichatInput = 0;
    function drawChatInput(x, y, instance, ratio, isize) {
        if (global.showChat === 0 || !global.canvas.chatBox) return;
        if (instance.id === gui.playerid) {
            let size = isize * ratio,
                g = Math.max(20, size);

            if (!global.showChat) {
                if (ichatInput === 0) chatInput.force(0);
                if (ichatInput >= 200) return;
                ichatInput++;
            } else if (ichatInput) {
                ichatInput = 0;
                chatInput.force(0);
            }
            if (global.died && global.showChat) {
                global.canvas.chatBox.blur();
                global.canvas.cv.focus();
                global.showChat = false;
                if (global.canvas.chatBox.value) global.canvas.chatBox.value = "";
            }

            chatInput.set(1);
            global.showChatGlide = global.showChat ? chatInput.get() : 1 - chatInput.get();
            x += global.screenWidth / 2;
            y += global.screenHeight / 2;
            let boxLengthHalf = (10.49 * g) / 2;
            global.canvas.chatBox.loadedProperly = true;
            // Box drawing
            global.canvas.chatBox.style.color = color.black;
            global.canvas.chatBox.style.backgroundColor = color.guiwhite;
            global.canvas.chatBox.style.borderColor = color.black;
            global.canvas.chatBox.style.borderWidth = 0.1 * g + "px";
            global.canvas.chatBox.style.opacity = global.showChatGlide;
            global.canvas.chatBox.style.width = (boxLengthHalf * 2 + 0.75 * g) / global.screenWidth * 100 + `%`;
            global.canvas.chatBox.style.height = 0.95 * g + "px";
            global.canvas.chatBox.style.left = (x - boxLengthHalf - 0.75 * g / 2) / global.screenWidth * 100 + `%`;
            global.canvas.chatBox.style.top =  (y - g * (2.26) - 0.55 * g) / global.screenWidth * window.innerWidth + "px";
            // Input
            global.canvas.chatInput.style.opacity = global.showChatGlide;
            global.canvas.chatInput.style["font-size"] = 0.5 * g + "px";
            global.canvas.chatInput.style.color = color.black;
            global.canvas.chatInput.style.width = (boxLengthHalf * 2 + 0.35 * g) / global.screenWidth * 100 + `%`;
            global.canvas.chatInput.style.height = 0.95 * g + "px";
            global.canvas.chatInput.style.left = (x - boxLengthHalf - 0.35 * g / 2) / global.screenWidth * 100 + `%`;
            global.canvas.chatInput.style.top =  (y - g * (2.26) - 0.55 * g) / global.screenWidth * window.innerWidth + "px";
            if (global.canvas.chatBox && global.showChatGlide < 0.005 && !global.showChat) chatInput.force(0), global.canvas.chatInput.remove(), global.canvas.chatBox.remove(), global.canvas.chatBox = false;
        }
    }
    let drawAdScreen = () => {
        gameDraw.setColor(ctx[2], "#000");
        ctx[2].globalAlpha = 0.8;
        drawGuiRect(0, 0, global.screenWidth, global.screenHeight);
        let width = global.dailyTankAd.width;
        let height = global.dailyTankAd.height;
        let x = (global.screenWidth - width) / 2;
        let y = (global.screenHeight - height) / 2;
        ctx[2].globalAlpha = 1;
        gameDraw.setColor(ctx[2], "#000");
        drawGuiRect(x, y, width, height);
        gameDraw.setColor(ctx[2], color.grey);
        ctx[2].lineWidth = 3;
        drawGuiRect(x, y, width, height, true);
        if (global.dailyTankAd.readyToRender) {
            ctx[2].imageSmoothingEnabled = true;
            ctx[2].drawImage(global.dailyTankAd.render, x + 1.7, y + 1.7, width - 3.5, height - 3.6);
            ctx[2].imageSmoothingEnabled = false;
            if (global.dailyTankAd.isVideo) {
                if (!global.dailyTankAd.videoBar) {
                    global.dailyTankAd.videoBar = AdvancedSmoothBar(0, 4, 1);
                    global.dailyTankAd.videoBar.set(0);
                }
                const duration = global.dailyTankAd.render.duration;
                global.dailyTankAd.videoBar.set(global.dailyTankAd.render.currentTime);
                gameDraw.setColor(ctx[2], "#eafc47");
                drawGuiRect(x + 1.8, y + height - 22, (Math.min(width, global.dailyTankAd.render.currentTime * width / duration - 4)), 20.2);
            }
            if (global.dailyTankAd.closeable) {
                if (!global.dailyTankAd.closebtnAnim) {
                    global.dailyTankAd.closebtnAnim = AdvancedSmoothBar(0, 0.3, 1);
                    setTimeout(() => {
                        global.dailyTankAd.closebtnAnim.set(1);
                    }, 1000)
                }
                drawButton(x + width - 25, y + 7, 35, 35, global.dailyTankAd.closebtnAnim.get(), "rect", "✕", 24, color.red, color.red, false, true, "dailyTankCloseAd", global.canvas.height / global.screenHeight / global.ratio, {
                    index: false,
                    close: true
                });
            }
        } else {
            drawText("Loading...", global.screenWidth / 2, global.screenHeight / 2, 40, "#fff", "center", false, 1, false);
        }
        let wwidth = global.dailyTankAd.width + 2;
        let hheight = 35;
        gameDraw.setColor(ctx[2], "#828282");
        ctx[2].globalAlpha = 0.5;
        drawGuiRect(x - 1.5, y + height + 10, wwidth, hheight);
        ctx[2].globalAlpha = 1;
        drawText("Watch this ad to get your reward!", x + wwidth / 2, y + height + 34, 20, "#fff", "center", false, 1, false);
    }

    let getKills = () => {
        let finalKills = {
            " kills": [Math.round(global.finalKills[0].get()), 1],
            " assists": [Math.round(global.finalKills[1].get()), 0.5],
            " visitors defeated": [Math.round(global.finalKills[2].get()), 3],
            " polygons destroyed": [Math.round(global.finalKills[3].get()), 0.05],
        }, killCountTexts = [];
        let destruction = 0;
        for (let key in finalKills) {
            if (finalKills[key][0]) {
                destruction += finalKills[key][0] * finalKills[key][1];
                killCountTexts.push(finalKills[key][0] + key);
            }
        }
        return (
            (destruction === 0 ? "🌼"
                : destruction < 4 ? "🎯"
                    : destruction < 8 ? "💥"
                        : destruction < 15 ? "💢"
                            : destruction < 25 ? "🔥"
                                : destruction < 50 ? "💣"
                                    : destruction < 75 ? "👺"
                                        : destruction < 100 ? "🌶️" : "💯"
            ) + " " + (!killCountTexts.length ? "A true pacifist" :
                killCountTexts.length == 1 ? killCountTexts.join(" and ") :
                    killCountTexts.slice(0, -1).join(", ") + " and " + killCountTexts[killCountTexts.length - 1])
        );
    };

    let getDeath = () => {
        let txt = "";
        if (global.finalKillers.length) {
            txt = "🔪 Succumbed to";
            for (let e of global.finalKillers) {
                txt += " " + util.addArticle(util.getEntityImageFromMockup(e).name) + " and";
            }
            txt = txt.slice(0, -4);
        } else if (global.finalSaveCode) {
            txt += "📦 Your score has been saved";
        } else {
            txt += "⛈  Vanished into thin air";
        }
        return txt;
    };

    let getTips = () => {
        let txt = "❓ ";
        if (global.finalKillers.length) {
            txt += "lol you died";
        } else if (!global.autolvlUp) {
            txt += "Enable auto-level up in the options menu to get level 45";
        } else {
            txt += "Kill players and polygons to get more score";
        }
        return txt;
    };

    const gameDrawDead = () => {
        let glide = global.deathAnimation.get();
        let x = global.screenWidth / 2,
            y = Math.min(global.screenHeight / 2 - 60, global.screenHeight - 500) - 800 * (1 - global.lerp(0, 1, glide)),
            len = 140,
            position = global.mockups[parseInt(gui.type.split("-")[0])].position,
            scale = len / position.axis,
            xx = global.screenWidth / 2 - scale * position.middle.x * 0.707,
            yy = y + scale * position.middle.y * Math.SQRT1_2,
            picture = util.getEntityImageFromMockup(gui.type, gui.color),
            baseColor = picture.color,
            name = global.player.name.substring(7, global.player.name.length + 1),
            timestamp = Math.floor(global.deathTimestamp || Date.now());

        clearScreen(color.black, 0.1 + 0.15 * global.lerp(0, 0.5, glide), ctx[2]);
        let ratio = util.getScreenRatio();
        scaleScreenRatio(ratio, true);
        drawEntity(baseColor, (xx - 191 - len / 2 + 0.5) | 0, (yy - -26 + 0.5) | 0, picture, 1.5, 1, (0.5 * scale) / picture.realSize, 1, -Math.PI / 4, true, ctx[2], false, picture.render, false, true);
        drawText("Level " + gui.__s.getLevel(), x - 270, y + 100, 12, color.guiwhite, "center");
        drawText(picture.name, x - 270, y + 125, 18, color.guiwhite, "center");
        drawText(new Date(timestamp).toISOString() + "", x, y - 164, 8.125, color.guiwhite, "center");
        drawText(name == "" ? "Your Score: " : name + "'s Score: ", x - 170, y - 50, 23.75, color.guiwhite);
        drawText(util.formatLargeNumber(Math.round(global.finalScore.get())), x - 170, y + 11, 48, color.guiwhite);
        ctx[2].globalAlpha = global.lerp(1, 1.25, glide);
        drawText("⌚ Survived for " + util.timeForHumans(Math.round(global.finalLifetime.get())), x - 170, y + 50, 14, color.guiwhite);
        ctx[2].globalAlpha = global.lerp(1.25, 1.5, glide);
        drawText(getKills(), x - 170, y + 75, 14, color.guiwhite);
        ctx[2].globalAlpha = global.lerp(1.5, 1.75, glide);
        drawText(getTips(), x - 170, y + 100, 14, color.guiwhite);
        ctx[2].globalAlpha = global.lerp(1.75, 2, glide);
        drawText(getDeath(), x - 170, y + 125, 14, color.guiwhite);
        ctx[2].globalAlpha = global.lerp(2, 2.25, glide);
        drawText("📋 The server was " + (100 * gui.fps).toFixed(0) + "%" + " active", x - 170, y + 150, 14, color.guiwhite);
        if (global.finalSaveCode && !global.saveCodeDismissed) {
            let label = "$ claim `" + global.finalSaveCode + "`";
            let boxWidth = Math.min(global.screenWidth - 20, 528);
            let boxX = x - boxWidth / 2;
            let boxTop = 20;
            let boxHeight = 60;
            let buttonY = boxTop + 13;
            let buttonHeight = 34;
            let xWidth = 35;
            let copyWidth = 98;
            let copyX = boxX + boxWidth - 12 - copyWidth;
            let fieldX = boxX + 63;
            let fieldWidth = copyX - 16 - fieldX;
            let maxWidth = fieldWidth - 16;
            while (label.length > 20 && measureText(label, 15) > maxWidth) {
                label = label.slice(0, -1);
            }
            ctx[2].globalAlpha = 1;
            ctx[2].fillStyle = "#3c3c3c";
            ctx[2].fillRect(boxX, boxTop, boxWidth, boxHeight);
            ctx[2].strokeStyle = color.guiblack;
            ctx[2].lineWidth = 3;
            ctx[2].strokeRect(boxX, boxTop, boxWidth, boxHeight);
            ctx[2].fillStyle = color.guiwhite;
            ctx[2].fillRect(fieldX, buttonY, fieldWidth, buttonHeight);
            ctx[2].strokeStyle = color.guiblack;
            ctx[2].lineWidth = 3;
            ctx[2].strokeRect(fieldX, buttonY, fieldWidth, buttonHeight);
            if (!global.canvas.screenshotPending) drawText(label, fieldX + 8, buttonY + buttonHeight / 2 + 5, 15, color.black, "left", false, 1, false);
            drawButton(copyX + copyWidth / 2, buttonY, copyWidth, buttonHeight, 1, "rect", global.saveCodeCopied ? "Copied!" : "Copy", 16, "#7c7c81", color.guiblack, color.guiblack, true, "copySaveCode", global.canvas.height / global.screenHeight / global.ratio, { index: 0 });
            drawButton(boxX + 12 + xWidth / 2, buttonY, xWidth, buttonHeight, 1, "rect", "", 0, color.red, color.red, color.guiblack, true, "closeSaveCode", global.canvas.height / global.screenHeight / global.ratio, { index: 0, close: true });
        }
        ctx[2].globalAlpha = global.lerp(3, 3.25, glide);
        if (global.cannotRespawn || global.mobile || global.gamepadMode) drawText(global.cannotRespawn ?
            global.respawnTimeout ?
            "(you may respawn in " + global.respawnTimeout + " second" + `${global.respawnTimeout <= 1 ? "" : "s"}` + ")"
            : "(you cannot respawn)"
            : global.mobile ?
            "(tap to respawn)"
            : global.gamepadMode ?
            "(Press RT or R2 button to respawn)"
            : "",
            x, y + 189, 16, color.guiwhite, "center");
        if (!global.disconnected && !global.cannotRespawn) {
            if (!global.mobile && !global.gamepadMode) {
                drawButton(x - 75, y + 198, 120, 30, global.lerp(3, 3.25, glide), "rect", "Back", 14, false, false, false, true, "exitGame", global.canvas.height / global.screenHeight / global.ratio, {
                    index: 0
                });
                drawButton(x + 75, y + 198, 120, 30, global.lerp(3, 3.25, glide), "rect", "Respawn", 14, false, false, false, true, "deathRespawn", global.canvas.height / global.screenHeight / global.ratio, {
                    index: 0
                });
            } else drawButton(x, y + 198, 120, 30, global.lerp(3, 3.25, glide), "rect", "Back", 18, false, false, false, true, "exitGame", global.canvas.height / global.screenHeight / global.ratio, {
                index: 0
            });
        }
    };

    const applyScreenShake = (type = "camera", returnOption = false) => {
        let properties = type == "gui" ? config.graphical.shakeProperties.UIShake : config.graphical.shakeProperties.CameraShake;
        var cdx = 0;
        var cdy = 0;
        if (properties.shakeStartTime == -1) return;
        var dt = Date.now() - properties.shakeStartTime;
        if (dt > properties.shakeDuration) {
            properties.shakeStartTime = -1;
            properties.shakeDuration = -1;
            properties.shakeAmount = -1;
            return;
        }
        var easingCoef = dt / properties.shakeDuration;
        var easing = Math.pow(easingCoef - 1, 3);
        cdx = easing * (Math.cos(dt * 0.1) + Math.cos(dt * 0.3115)) * Math.random() * properties.shakeAmount;
        cdy = easing * (Math.sin(dt * 0.05) + Math.sin(dt * 0.3115)) * Math.random() * properties.shakeAmount;
        if (properties.keepShake && dt > 100) properties.shakeStartTime = Date.now();
        if (cdx == 0 && cdy == 0) return;
        if (returnOption) return {
            dx: cdx,
            dy: cdy,
        }
        global.player.renderx += cdx;
        global.player.rendery += cdy;
    }
    const drawGameplay = (tick, ratio) => {
        // Prep stuff
        global.metrics.rendertimes++;
        global.GRAPHDATA = 0;
        let tickMotion = lasttick ? tick - lasttick : null;
        lasttick = tick;
        let motion = compensation();
        motion.set();
        global.GRAPHDATA = motion.getPrediction();
        // Move the camera
        // Don't move the camera if you're dead. This helps with jitter issues
        let playerx = global.player.animX.get(tick);
        let playery = global.player.animY.get(tick);
        // Scope changes teleport the camera; restart the prediction so the
        // predictor doesn't extrapolate the world from the old position.
        if (global.player.isScoping !== global.player.isAiming) {
            global.player.lastx = global.player.cx.x;
            global.player.lasty = global.player.cy.y;
            global.player.lastvx = global.player.vx;
            global.player.lastvy = global.player.vy;
            global.player.scopeSettle = getNow() + 600;
        }
        global.player.isAiming = global.player.isScoping;
        if (config.graphical.lerpAnimations) {
            global.player.renderx = util.lerp(global.player.renderx, global.player.cx.x, 0.1, true);
            global.player.rendery = util.lerp(global.player.rendery, global.player.cy.y, 0.1, true);
        } else if ((config.graphical.smoothcamera || global.player.isScoping || getNow() < global.player.scopeSettle) && config.graphical.shakeProperties.CameraShake.shakeStartTime == -1) {
            let n = null == tickMotion ? 0 : config.graphical.smoothcamera ? 0.99 ** tickMotion : Math.exp(-tickMotion / 55);
            global.player.renderx = global.player.renderx * n + playerx * (1 - n);
            global.player.rendery = global.player.rendery * n + playery * (1 - n);
        } else if (!config.graphical.interpolation) {
            global.player.renderx = motion.predict(global.player.lastx, global.player.cx.x, global.player.lastvx, global.player.vx),
            global.player.rendery = motion.predict(global.player.lasty, global.player.cy.y, global.player.lastvy, global.player.vy);
        } else {
            global.player.renderx = playerx;
            global.player.rendery = playery;
        }
        if (config.graphical.shakeProperties.CameraShake.shakeStartTime !== -1) applyScreenShake();
        // Use the camera the world is drawn with for the minimap so the two can't desync.
        global.player.cx.animX = global.player.camX = global.player.renderx;
        global.player.cy.animY = global.player.camY = global.player.rendery;
        let px = ratio * global.player.renderx,
            py = ratio * global.player.rendery;

        let spacing = 20;
        //draw the in game stuff
        drawFloor(px, py, ratio, tick);
        drawEntities(px, py, ratio, tick, spacing);
    };

    const drawGUI = (tick, scaleRatio) => {
        scaleScreenRatio(scaleRatio, true);
        let ratio = util.getScreenRatio();
        //draw hud
        let spacing = 20;
        let alcoveSize = 200 / ratio; // drawRatio * global.screenWidth;
        if (isOverviewActive()) drawMinimapAndDebug(spacing, alcoveSize, 0, true);
        gui.__s.update();
        let lb = leaderboard.get();
        let max = lb.max;
        global.canSkill = !!gui.points && !global.showTree && !global.pullSkillBar;
        let shake = false;
        if (config.graphical.shakeProperties.UIShake.shakeStartTime !== -1) shake = applyScreenShake("gui", true);
        if (shake) ctx[2].translate(shake.dx, shake.dy);
       if (global.mobile) { // MOBILE UI
            drawMobileJoysticks();
            drawMobileButtons(spacing, alcoveSize);
            drawOperatorKeyboard(spacing, alcoveSize); // ` button + sandbox keyboard for sandbox etc.
        }
        if (global.gamepadMode) drawCrosshair();
        drawMessages(spacing, alcoveSize);
        if (global.GUIStatus.renderUpgrades) drawSkillBars(spacing, alcoveSize);
        if (global.GUIStatus.renderPlayerBars) drawSelfInfo(max);
        drawMinimapAndDebug(spacing, alcoveSize, global.GRAPHDATA);
        drawKeyboardDisplay(spacing, alcoveSize);
        if (global.GUIStatus.renderLeaderboard) drawLeaderboard(spacing, alcoveSize, max);
        if (global.GUIStatus.renderUpgrades) drawAvailableUpgrades(spacing, alcoveSize);
        if (global.showTree) {
            drawUpgradeTree(spacing, alcoveSize);
        }
        if (global.canvas.videoRecorder?.state === "recording") {
            ctx[2].save();
            ctx[2].globalAlpha = 1;
            ctx[2].fillStyle = color.black;
            ctx[2].beginPath();
            ctx[2].arc(global.screenWidth - 33.5, 33.5, 8, 0, Math.PI * 2);
            ctx[2].fill();
            ctx[2].fillStyle = color.red;
            ctx[2].beginPath();
            ctx[2].arc(global.screenWidth - 33.5, 33.5, 6, 0, Math.PI * 2);
            ctx[2].fill();
            ctx[2].restore();
        }
        if (shake) ctx[2].translate(-shake.dx, -shake.dy);
        global.metrics.lastrender = getNow();
    }

    function optionsMenu_drawRoundedRect(x, y, w, h, r, context = ctx[2]) {
        context.beginPath();
        context.moveTo(x+r, y);
        context.lineTo(x+w-r, y);
        context.quadraticCurveTo(x+w, y, x+w, y+r);
        context.lineTo(x+w, y+h-r);
        context.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
        context.lineTo(x+r, y+h);
        context.quadraticCurveTo(x, y+h, x, y+h-r);
        context.lineTo(x, y+r);
        context.quadraticCurveTo(x, y, x+r, y);
        context.closePath();
    }

    function drawToolip(cb, context = ctx[2], ratio = null) {
        // Draw tooltip

        // Set fade animation
        cb.tooltipService.alpha.set(cb.tooltipService.targetAlpha);

        // And get it
        const anim = cb.tooltipService.alpha.get();

        // And dont forget the ratio
        const clickableRatio = ratio ?? global.canvas.height / global.screenHeight / global.ratio;
        // invisible → skip
        if (anim > 0.001) {
            context.save();
            context.globalAlpha = anim;

            const paddingX = 9;
            const paddingY = 6;

            const splitTooltip = cb.tooltipService.text.split("\n");

            let textW = cb.tooltipService.text.length;
            for (let line of splitTooltip) textW = Math.max(textW, measureText(line, 13.5));
            const textH = 16; // font size
            const boxW = textW + paddingX * 2;
            let boxH = 0;
            if (splitTooltip.length === 1) boxH = textH + paddingY * 2.5;
            if (splitTooltip.length !== 1) for (let line of splitTooltip) boxH += textH;
            // convert from screen → canvas
            const tipX = cb.tooltipService.x / clickableRatio;
            const tipY = cb.tooltipService.y / clickableRatio;

            // tooltip sits BELOW checkbox
            const bx = tipX;
            const by = tipY;
            let textY = by;
            // background
            context.fillStyle = "rgba(30, 30, 30, 0.40)";
            optionsMenu_drawRoundedRect(bx, by, boxW, splitTooltip.length === 1 ? boxH : boxH + 15, 8, context);
            context.fill();
            context.globalAlpha = anim;

            // Text
            for (let i = 0; i < splitTooltip.length; i++) {
                let text = splitTooltip[i];
                let increaseLength = splitTooltip.length === 1 ? 22 : 17.6;
                textY += increaseLength;
                drawText(text, bx + paddingX, splitTooltip.length === 1 ? textY : textY + 3, 13.5, color.guiwhite, "left", false, 1, true, context);
            }

            context.restore();
        }
    }
    global.drawToolip = drawToolip;

    function optionsMenu_getPointer(pointer = global.mouse) {
        const canvasWidth = global.canvas.width || global.screenWidth;
        const canvasHeight = global.canvas.height || global.screenHeight;
        return {
            x: pointer.x * (global.screenWidth || canvasWidth) / canvasWidth,
            y: pointer.y * (global.screenHeight || canvasHeight) / canvasHeight,
        };
    }

    function optionsMenu_getUserInterfaceOptions() {
        let doc = document.getElementById("optUiScale");
        if (!doc) return [];
        return Array.from(doc.options).filter((option) => option.value).map((option) => ({
            value: option.value,
            label: option.textContent.replace("UI Scale", "").replace("(", "").replace(")", "").replace(" ", ""),
        }))
    }
    function optionsMenu_getGraphicsOptions() {
        let doc = document.getElementById("optGraphics");
        if (!doc) return [];
        console.log(Array.from(doc.options).filter((option) => option.value).map((option) => ({
            value: option.value,
            label: option.textContent,
        })))
        return Array.from(doc.options).filter((option) => option.value).map((option) => ({
            value: option.value,
            label: option.textContent,
        }))
    }

    const THEME_SWATCHES = [
        ["blue", "Blue", "Blue team (ID 10)"],
        ["vlgrey", "Eggs", "Eggs (ID 6)"],
        ["lgrey", "Walls", "Maze walls, as well as rocks (ID 7)"],
        ["green", "Green", "Green team (ID 11)"],
        ["gold", "Squares", "Squares (ID 13)"],
        ["lgreen", "Health Bars", "Health bars, as well as shiny polygons (ID 1)"],
        ["red", "Red", "Red team (ID 12)"],
        ["orange", "Triangles", "Triangles (ID 2)"],
        ["teal", "Shield Bars", "Shield bars, as well as legendary polygons (ID 0)"],
        ["magenta", "Purple", "Purple team (ID 15)"],
        ["purple", "Pentagons", "Pentagons (ID 14)"],
        ["grey", "Barrels", "Barrels, as well as bar backgrounds (ID 16)"],
        ["yellow", "Neutral", "Neutral team (ID 3)"],
        ["aqua", "Hexagons", "Hexagons (ID 4)"],
        ["white", "Background", "Arena background (ID 18)"],
        ["dgrey", "Rogues", "Rogue team (ID 17)"],
        ["pink", "Crashers", "Crashers (ID 5)"],
        ["guiblack", "Grid", "The map's grid and edges, as well as the color of your minimap dot (ID 19)\nNote: It's highly recommended for this color to contrast the background color.\nTip: If you want to remove the background grid, you can do that in the options tab."],
        ["guiwhite", "Text", "Text color, as well as the flash blend color (ID 8)\nNote: It's highly recommended for this color to be a light color and contrast the border color."],
        ["black", "Borders", "The borders of all text, bars, and other UI elements, as well as the color of shells (ID 9)\nNote: It's highly recommended for this color to be a dark color and contrast the text color."],
    ];

    const OV_ROW1 = 41, OV_ROW2 = 81, OV_ROW3 = 121;
    const OV_COLORS_HEAD = 183, OV_GRID_TOP = 201, OV_GRID_PITCH = 40;
    const OV_BORDERS_HEAD = 503, OV_SLIDER_TOP = 524, OV_NEON_TOP = 561;
    const OV_CTRL_H = 28, OV_SWATCH = 28, OV_GAP = 13, OV_COL_PITCH = 145, OV_BADGE = 26;
    const OV_INSET_L = 24, OV_INSET_R = 18, OV_CODE_GAP = 11, OV_REMOVE_W = 98;
    const OV_SLIDER_W = 152, OV_TITLE_TOP = 30;
    const THEME_PANEL_H = 608;
    const KB_ROW_TOP = 47, KB_ROW_PITCH = 39;
    const SECRET_PANEL_H = global.optionsMenu_Anim.tabs[3][1];
    const BG_IMAGE_SECTION_H = 2 * 40;
    const secretPanelHeight = () => SECRET_PANEL_H + (config.graphical.backgroundImage ? BG_IMAGE_SECTION_H : 0);
    global.secretPanelHeight = secretPanelHeight;
    const SECRET_SECTION_LAYOUT = {
        beta:   { title: "Beta Options",         titleY: 30  },
        secret: { title: "Secret Options",       titleY: 190 },
        legacy: { title: "Legacy Options",       titleY: 550 },
    };
    const isSecretSection = (section) => section === "secret" || section === "beta" || section === "legacy";

    let _themeList = null;
    function loadThemes() {
        if (!_themeList) {
            _themeList = Promise.resolve(Object.values(colors).map((theme) => ({
                name: theme.name,
                author: theme.author,
                content: theme,
                paletteSize: theme.paletteSize,
                border: theme.border,
                neon: theme.neon,
                legacy: !!theme.legacy,
            })));
        }
        return _themeList;
    }

    const PERSONAL_THEMES_KEY = "personalThemes";
    function loadPersonalThemes() {
        let list = [];
        try { list = JSON.parse(localStorage.getItem(PERSONAL_THEMES_KEY) || "[]"); } catch { }
        return Array.isArray(list) ? list.filter((t) => t && t.content) : [];
    }
    function savePersonalThemes(list) {
        try { localStorage.setItem(PERSONAL_THEMES_KEY, JSON.stringify(list)); } catch { }
    }

    let _keybindEntries = null;
    function getKeybindEntries() {
        if (_keybindEntries) return _keybindEntries;
        const out = [];
        document.querySelectorAll("#controlSettings tr:not(.hidden)").forEach((tr) => {
            tr.querySelectorAll("td").forEach((td) => {
                const b = td.querySelector("b");
                if (!b) return;
                const label = td.textContent.replace(b.textContent, "").replace(/^[\s-]+/, "").trim()
                    .replace(/[a-z]+/g, (wd) => wd.charAt(0).toUpperCase() + wd.slice(1));
                out.push({ el: b, label });
            });
        });
        _keybindEntries = out;
        return out;
    }
    function keybindsPanelHeight() {
        const rows = Math.max(1, Math.ceil(getKeybindEntries().length / 2));
        return KB_ROW_TOP + (rows - 1) * KB_ROW_PITCH + OV_BADGE + 28;
    }
    global.keybindsPanelHeight = keybindsPanelHeight;

    function themeCode(palette, name, author) {
        const bytes = [0x6a, 0xba, 0xda, 0xb3, 0xf0, 1];
        const push = (str) => { bytes.push(str.length); for (const c of str) bytes.push(c.charCodeAt(0)); };
        push(name || "");
        push(author || "");
        bytes.push(THEME_PALETTE_KEYS.length);
        for (const k of THEME_PALETTE_KEYS) {
            const v = parseInt((palette[k] || "#000000").slice(1), 16);
            bytes.push((v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff);
        }
        const special = [palette.borderColor || palette.black || "#484848"];
        bytes.push(special.length);
        for (const hex of special) {
            const v = parseInt(hex.slice(1), 16);
            bytes.push((v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff);
        }
        const blend = typeof palette.border === "number" ? palette.border : 0.65;
        bytes.push(blend >= 1 ? 255 : blend <= 0 ? 0 : Math.floor(blend * 0x100));
        bytes.push(palette.neon ? 1 : 0);
        let bin = "";
        for (const b of bytes) bin += String.fromCharCode(b);
        return btoa(bin).replace(/=+$/, "");
    }

    const OV_BASE = "position:absolute;box-sizing:border-box;margin:0;border:3px solid #484848;border-radius:0;outline:none;pointer-events:auto";
    const OV_STROKE = "color:#fff;-webkit-text-stroke:3px #484848;paint-order:stroke fill";
    const OV_INPUT = OV_BASE + ";background:#fff;color:#000;text-align:left;font:14px Ubuntu,sans-serif;padding:0 7px";
    const OV_ARROW = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='7'%3E%3Cpath d='M0 0l6 7 6-7z' fill='%23484848'/%3E%3C/svg%3E\")";
    const OV_SELECT = OV_BASE + ";appearance:none;-webkit-appearance:none;background-color:#fff;background-image:" +
        OV_ARROW + ";background-repeat:no-repeat;background-position:calc(100% - 9px) center;background-size:12px 7px;" +
        OV_STROKE + ";text-align:left;font:bold 14px Ubuntu,sans-serif;padding:0 24px 0 7px;cursor:pointer";
    const OV_BTN = OV_BASE + ";background:#8f8f8f;" + OV_STROKE + ";font:bold 14px Ubuntu,sans-serif;cursor:pointer";
    const OV_COLOR = OV_BASE + ";width:27px;height:27px;padding:0;background:none;cursor:pointer";

    function themeBlend() {
        const c = gameDraw.color;
        if (!c) return 0.65;
        if (typeof c.border !== "number") c.border = 0.65;
        return Math.max(0, Math.min(1, c.border));
    }
    global.ingameThemeSetBlend = (t) => {
        if (!gameDraw.color) return;
        gameDraw.color.border = Math.max(0, Math.min(1, t));
        gameDraw.colorCache = {};
        markThemeCustom();
        refreshThemeCode();
    };
    global.ingameThemeToggleNeon = () => {
        const wrap = global.themeOverlay;
        if (!wrap) return;
        const sel = wrap._ov.bordersSel;
        sel.value = sel.value === "neon" ? "normal" : "neon";
        sel.dispatchEvent(new Event("change"));
    };

    function ensureThemeOverlay() {
        if (global.themeOverlay) return global.themeOverlay;
        const wrap = document.createElement("div");
        wrap.id = "ingameThemeOverlay";
        wrap.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;display:none;z-index:20;pointer-events:none;font-family:Ubuntu,sans-serif";

        const st = document.createElement("style");
        st.textContent =
            "#ingameThemeOverlay input[type=color]::-webkit-color-swatch-wrapper{padding:0}" +
            "#ingameThemeOverlay input[type=color]::-webkit-color-swatch{border:none}" +
            "#ingameThemeOverlay input[type=text]::placeholder{color:#8f8f8f}";
        document.head.appendChild(st);

        const mk = (tag, css, id) => {
            const e = document.createElement(tag);
            e.style.cssText = css;
            if (id) e.id = id;
            wrap.appendChild(e);
            return e;
        };

        const name = mk("input", OV_INPUT, "ovName"); name.type = "text"; name.placeholder = "Theme Name";
        const author = mk("input", OV_INPUT, "ovAuthor"); author.type = "text"; author.placeholder = "Author";
        const code = mk("input", OV_INPUT, "ovCode"); code.type = "text"; code.spellcheck = false; code.autocomplete = "off";
        const remove = mk("button", OV_BTN, "ovRemove"); remove.type = "button"; remove.textContent = "Remove";
        const colorsSel = mk("select", OV_SELECT, "ovColors");
        const bordersSel = mk("select", OV_SELECT, "ovBorders");
        const borderColor = mk("input", OV_COLOR, "ovBorderColor"); borderColor.type = "color";
        const swatches = THEME_SWATCHES.map(([key]) => {
            const inp = mk("input", OV_COLOR);
            inp.type = "color";
            inp.dataset.key = key;
            return inp;
        });
        const hits = THEME_SWATCHES.map(() => mk("div", "position:absolute;pointer-events:auto", null));
        const borderHit = mk("div", "position:absolute;pointer-events:auto", null);
        // Invisible inputs keep the native picker on the swatch; these cover the labels for tooltips.
        wrap._colorHover = -1;
        wrap.tooltipService = {
            text: "",
            targetAlpha: 0,
            alpha: Smoothbar(0, 2, 3, 0.06, 0.025, true),
            x: 0,
            y: 0
        };
        const bindHover = (el, i) => {
            el.addEventListener("mouseenter", () => { wrap._colorHover = i; });
            el.addEventListener("mouseleave", () => { if (wrap._colorHover === i) wrap._colorHover = -1; });
        };
        [...swatches, borderColor].forEach((inp, i) => {
            inp.style.opacity = "0";
            bindHover(inp, i);
        });
        [...hits, borderHit].forEach(bindHover);

        wrap._ov = { name, author, code, remove, colorsSel, bordersSel, borderColor, swatches, hits, borderHit };
        document.body.appendChild(wrap);
        global.themeOverlay = wrap;

        for (const [value, label] of [["normal", "Light"], ["dark", "Dark"], ["neon", "Neon"], ["glass", "Glass"]]) {
            const o = document.createElement("option");
            o.value = value;
            o.textContent = label;
            bordersSel.appendChild(o);
        }
        bordersSel.value = config.graphical.neon ? "neon" : config.graphical.darkBorders ? "dark" : "normal";

        loadThemes().then((list) => {
            wrap._themes = Array.isArray(list) ? list : [];
            wrap._personal = loadPersonalThemes();
            rebuildThemeSelect();
            const srcColors = document.getElementById("optColors");
            if (srcColors && srcColors.value === "custom") {
                colorsSel.value = "custom";
                applyCustomTheme();
            } else {
                selectTheme(srcColors?.selectedOptions[0]?.textContent.replace(/ \(by .*\)$/, ""));
                syncThemeOverlay();
            }
        });

        colorsSel.addEventListener("change", () => {
            updateThemeButton();
            if (colorsSel.value === "custom") {
                applyCustomTheme();
                return;
            }
            const theme = selectedTheme();
            if (theme) applyTheme(theme);
        });
        bordersSel.addEventListener("change", () => {
            config.graphical.darkBorders = bordersSel.value === "dark" || bordersSel.value === "neon";
            config.graphical.neon = bordersSel.value === "neon" || bordersSel.value === "glass";
            if (gameDraw.color) { gameDraw.color.neon = config.graphical.neon; gameDraw.colorCache = {}; }
            const src = document.getElementById("optBorders");
            if (src) src.value = bordersSel.value;
            refreshThemeCode();
        });
        borderColor.addEventListener("input", (e) => {
            if (gameDraw.color) { gameDraw.color.borderColor = e.target.value; gameDraw.colorCache = {}; }
            markThemeCustom();
            refreshThemeCode();
        });
        swatches.forEach((inp) => {
            inp.addEventListener("input", () => {
                if (gameDraw.color) { gameDraw.color[inp.dataset.key] = inp.value; gameDraw.colorCache = {}; }
                markThemeCustom();
                refreshThemeCode();
            });
        });
        remove.addEventListener("click", () => {
            if (colorsSel.value === "custom") {
                addCustomTheme();
                return;
            }
            const mine = /^p(\d+)$/.exec(colorsSel.value);
            if (mine) {
                wrap._personal.splice(parseInt(mine[1], 10), 1);
                savePersonalThemes(wrap._personal);
                rebuildThemeSelect();
            }
            const list = wrap._themes;
            if (list && list.length) {
                colorsSel.value = "t0";
                applyTheme(list[0]);
            } else {
                const c = colors["normal"];
                gameDraw.color = c; gameDraw.colorCache = {}; global.currentColors = c;
                syncThemeOverlay();
            }
        });
        name.addEventListener("input", () => { markThemeCustom(); refreshThemeCode(); });
        author.addEventListener("input", () => { markThemeCustom(); refreshThemeCode(); });
        code.addEventListener("change", () => {
            const parsed = parseTheme(code.value);
            if (parsed && parsed.content) {
                const c = Object.assign({}, colors["normal"], parsed.content);
                c.border = parsed.content.border;
                c.neon = !!parsed.content.neon;
                gameDraw.color = c;
                gameDraw.colorCache = {};
                global.currentColors = c;
                markThemeCustom();
                syncThemeOverlay(parsed.name, parsed.author);
            }
        });
        return wrap;
    }

    function rebuildThemeSelect() {
        const wrap = global.themeOverlay;
        if (!wrap) return;
        const o = wrap._ov;
        const previous = o.colorsSel.value;
        o.colorsSel.textContent = "";
        const add = (value, label) => {
            const opt = document.createElement("option");
            opt.value = value;
            opt.textContent = label;
            o.colorsSel.appendChild(opt);
        };
        const legacyEnabled = localStorage.getItem("optLegacyThemesChecked") === "true";
        (wrap._themes || []).forEach((theme, i) => {
            if (!theme.legacy || legacyEnabled) add("t" + i, theme.name);
        });
        (wrap._personal || []).forEach((theme, i) => add("p" + i, theme.name));
        add("custom", "Custom");
        if (previous && o.colorsSel.querySelector(`option[value="${previous}"]`)) o.colorsSel.value = previous;
        updateThemeButton();
    }

    function selectedTheme() {
        const wrap = global.themeOverlay;
        if (!wrap) return null;
        const match = /^([tp])(\d+)$/.exec(wrap._ov.colorsSel.value);
        if (!match) return null;
        const list = match[1] === "t" ? wrap._themes : wrap._personal;
        return (list && list[parseInt(match[2], 10)]) || null;
    }

    function selectTheme(name) {
        const wrap = global.themeOverlay;
        if (!wrap || !wrap._themes) return;
        const index = wrap._themes.findIndex((theme) => theme.name === name);
        wrap._ov.colorsSel.value = index === -1 ? "t0" : "t" + index;
    }

    function updateThemeButton() {
        const wrap = global.themeOverlay;
        if (!wrap) return;
        wrap._ov.remove.textContent = wrap._ov.colorsSel.value === "custom" ? "Add" : "Remove";
    }

    function addCustomTheme() {
        const wrap = global.themeOverlay;
        if (!wrap || !gameDraw.color) return;
        const o = wrap._ov;
        const c = gameDraw.color;
        const content = {};
        THEME_PALETTE_KEYS.forEach((key) => {
            const v = c[key];
            content[key] = typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : "#000000";
        });
        if (!wrap._personal) wrap._personal = [];
        wrap._personal.push({
            name: o.name.value.trim() || "Custom",
            author: o.author.value.trim(),
            content,
            paletteSize: THEME_PALETTE_KEYS.length,
            border: typeof c.border === "number" ? c.border : 0.6,
            neon: !!c.neon,
        });
        savePersonalThemes(wrap._personal);
        rebuildThemeSelect();
        o.colorsSel.value = "p" + (wrap._personal.length - 1);
        updateThemeButton();
    }

    function markThemeCustom() {
        const wrap = global.themeOverlay;
        if (wrap && wrap._ov.colorsSel.value !== "custom") {
            wrap._ov.colorsSel.value = "custom";
            updateThemeButton();
        }
    }

    function applyCustomTheme() {
        const src = document.getElementById("optCustom");
        const code = (src && src.value) || localStorage.getItem("optCustomValue") || "";
        const parsed = code ? parseTheme(code) : null;
        if (parsed && parsed.content) {
            const c = Object.assign({}, colors["normal"], parsed.content);
            c.border = parsed.content.border;
            c.neon = !!parsed.content.neon;
            gameDraw.color = c;
            gameDraw.colorCache = {};
            global.currentColors = c;
            config.graphical.darkBorders = !!parsed.content.neon;
            config.graphical.neon = !!parsed.content.neon;
            const wrap = global.themeOverlay;
            if (wrap) wrap._ov.bordersSel.value = parsed.content.neon ? "neon" : "normal";
            syncThemeOverlay(parsed.name, parsed.author);
        } else {
            syncThemeOverlay();
        }
    }

    function applyTheme(theme) {
        if (!theme || !theme.content) return;
        const c = Object.assign({}, colors["normal"], theme.content);
        c.paletteSize = theme.paletteSize || THEME_PALETTE_KEYS.length;
        c.border = typeof theme.border === "number" ? theme.border : 0.6;
        c.neon = !!theme.neon;
        gameDraw.color = c;
        gameDraw.colorCache = {};
        global.currentColors = c;
        config.graphical.darkBorders = !!theme.neon;
        config.graphical.neon = !!theme.neon;
        const wrap = global.themeOverlay;
        if (wrap) wrap._ov.bordersSel.value = theme.neon ? "neon" : "normal";
        const src = document.getElementById("optBorders");
        if (src) src.value = theme.neon ? "neon" : "normal";
        syncThemeOverlay(theme.name, theme.author);
    }

    function refreshThemeCode() {
        const wrap = global.themeOverlay;
        if (!wrap || !gameDraw.color) return;
        const o = wrap._ov;
        const name = o.name.value || "Custom";
        const author = o.author.value || "";
        if (document.activeElement !== o.code) o.code.value = themeCode(gameDraw.color, name, author);
    }

    function syncThemeOverlay(name, author) {
        const wrap = global.themeOverlay;
        if (!wrap || !gameDraw.color) return;
        const o = wrap._ov;
        const c = gameDraw.color;
        o.swatches.forEach((inp) => {
            const v = c[inp.dataset.key];
            if (typeof v === "string" && /^#/.test(v) && inp.value.toLowerCase() !== v.toLowerCase()) inp.value = v;
        });
        const borderColor = c.borderColor || c.black;
        if (typeof borderColor === "string" && /^#/.test(borderColor)) o.borderColor.value = borderColor;
        if (name === undefined) {
            const theme = selectedTheme();
            name = theme ? theme.name : o.name.value;
            author = theme ? theme.author : o.author.value;
        }
        if (document.activeElement !== o.name) o.name.value = name || "";
        if (document.activeElement !== o.author) o.author.value = author || "";
        updateThemeButton();
        refreshThemeCode();
    }

    function drawThemeTab(PANEL_X, PANEL_Y, scrollY, PANEL_WIDTH, clickableRatio) {
        const wrap = global.themeOverlay || ensureThemeOverlay();
        const o = wrap._ov;
        if (wrap.style.display !== "block") syncThemeOverlay();
        wrap.style.display = "block";
        const r = clickableRatio;
        const L = PANEL_X + OV_INSET_L, W = PANEL_WIDTH - OV_INSET_L - OV_INSET_R, T = PANEL_Y - scrollY;
        const hw = (W - OV_GAP) / 2;
        const put = (el, x, y, w, h) => {
            el.style.left = (x * r) + "px";
            el.style.top = (y * r) + "px";
            el.style.width = (w * r) + "px";
            el.style.height = (h * r) + "px";
            el.style.borderWidth = (3 * r) + "px";
        };
        put(o.name, L, T + OV_ROW1, hw, OV_CTRL_H);
        put(o.author, L + hw + OV_GAP, T + OV_ROW1, hw, OV_CTRL_H);
        put(o.code, L, T + OV_ROW2, W - OV_REMOVE_W - OV_CODE_GAP, OV_CTRL_H);
        put(o.remove, L + W - OV_REMOVE_W, T + OV_ROW2, OV_REMOVE_W, OV_CTRL_H);
        put(o.colorsSel, L, T + OV_ROW3, hw, OV_CTRL_H);
        put(o.bordersSel, L + hw + OV_GAP, T + OV_ROW3, hw, OV_CTRL_H);
        const bcx = L + 2 * OV_COL_PITCH, bcy = T + OV_SLIDER_TOP - 2;
        put(o.borderColor, bcx, bcy, OV_SWATCH, OV_SWATCH);
        put(o.borderHit, bcx + OV_SWATCH, bcy, 9 + measureText("Borders", 13.5), OV_SWATCH);
        o.swatches.forEach((inp, i) => {
            const col = i % 3, row = (i / 3) | 0;
            const x = L + col * OV_COL_PITCH, y = T + OV_GRID_TOP + row * OV_GRID_PITCH;
            put(inp, x, y, OV_SWATCH, OV_SWATCH);
            put(o.hits[i], x + OV_SWATCH, y, 9 + measureText(THEME_SWATCHES[i][1], 13.5), OV_SWATCH);
            ctx[2].fillStyle = inp.value;
            drawGuiRect(x, y, OV_SWATCH, OV_SWATCH);
            ctx[2].strokeStyle = color.black;
            ctx[2].lineWidth = 3;
            drawGuiRect(x, y, OV_SWATCH, OV_SWATCH, true);
            drawText(THEME_SWATCHES[i][1], x + OV_SWATCH + 9, y + OV_SWATCH / 2 + 1, 13.5, color.guiwhite, "left", true);
        });
        ctx[2].fillStyle = o.borderColor.value;
        drawGuiRect(bcx, bcy, OV_SWATCH, OV_SWATCH);
        ctx[2].strokeStyle = color.black;
        ctx[2].lineWidth = 3;
        drawGuiRect(bcx, bcy, OV_SWATCH, OV_SWATCH, true);

        const cx = PANEL_X + PANEL_WIDTH / 2;
        drawText("Colors", cx, T + OV_COLORS_HEAD, 15.5, color.guiwhite, "center", true);
        drawText("Borders", cx, T + OV_BORDERS_HEAD, 15.5, color.guiwhite, "center", true);

        const sx = L, sy = T + OV_SLIDER_TOP, SW = OV_SLIDER_W, SH = 20;
        const sv = themeBlend();
        ctx[2].fillStyle = color.guiwhite;
        drawGuiRect(sx, sy + 2.5, SW, SH);
        ctx[2].fillStyle = color.green;
        ctx[2].globalAlpha *= 0.7;
        drawGuiRect(sx, sy + 2.5, SW * sv, SH);
        ctx[2].globalAlpha /= 0.7;
        ctx[2].strokeStyle = color.black;
        ctx[2].lineWidth = 3;
        drawGuiRect(sx, sy + 2.5, SW, SH, true);
        const knob = sx + (SW - 12.5) * sv;
        ctx[2].fillStyle = color.green;
        drawGuiRect(knob, sy, 12.5, SH + 5);
        ctx[2].strokeStyle = color.black;
        drawGuiRect(knob, sy, 12.5, SH + 5, true);
        const midY = sy + SH / 2 + 2.5;
        drawText("Blend Ratio", sx + SW + 8, midY, 13.5, color.guiwhite, "left", true);
        drawText("Borders", sx + 2 * OV_COL_PITCH + OV_SWATCH + 9, midY, 13.5, color.guiwhite, "left", true);

        const nx = L, ny = T + OV_NEON_TOP;
        const on = !!config.graphical.neon;
        ctx[2].lineWidth = 3;
        gameDraw.setColor(ctx[2], on ? color.green : color.guiwhite);
        drawGuiRect(nx, ny, OV_SWATCH, OV_SWATCH);
        if (on) {
            ctx[2].strokeStyle = "#FFFFFF";
            ctx[2].lineWidth = 3;
            ctx[2].beginPath();
            ctx[2].moveTo(nx + 5.5, ny + OV_SWATCH / 1.8);
            ctx[2].lineTo(nx + OV_SWATCH / 2 - 3, ny + OV_SWATCH - 7);
            ctx[2].lineTo(nx + OV_SWATCH - 6, ny + 8);
            ctx[2].stroke();
        }
        gameDraw.setColor(ctx[2], color.black);
        drawGuiRect(nx, ny, OV_SWATCH, OV_SWATCH, true);
        drawText("Neon Borders", nx + OV_SWATCH + 9, ny + OV_SWATCH / 2 + 1, 13.5, color.guiwhite, "left", true);

        const ts = wrap.tooltipService;
        const hover = wrap._colorHover;
        ts.targetAlpha = hover >= 0 ? 1 : 0;
        if (hover === o.swatches.length) {
            ts.text = "The border blend color of all entities";
            ts.x = bcx * r;
            ts.y = (bcy + OV_SWATCH + 10) * r;
        } else if (hover >= 0) {
            const col = hover % 3, row = (hover / 3) | 0;
            ts.text = THEME_SWATCHES[hover][2];
            ts.x = (L + col * OV_COL_PITCH) * r;
            ts.y = (T + OV_GRID_TOP + row * OV_GRID_PITCH + OV_SWATCH + 10) * r;
        }

        global.ingameKeybindRects = null;
        const cr = r * global.ratio;
        global.ingameThemeSlider = { x: sx * cr, y: sy * cr, w: SW * cr, h: (SH + 5) * cr, track: SW };
        global.ingameThemeNeon = { x: nx * cr, y: ny * cr, w: OV_SWATCH * cr, h: OV_SWATCH * cr };
    }

    function drawKeybindsTab(PANEL_X, PANEL_Y, scrollY, PANEL_WIDTH, clickableRatio) {
        if (global.themeOverlay) global.themeOverlay.style.display = "none";
        global.ingameThemeSlider = null;
        global.ingameThemeNeon = null;
        const L = PANEL_X + 22, W = PANEL_WIDTH - 44;
        const T = PANEL_Y - scrollY;
        const cr = clickableRatio * global.ratio;
        const colW = W / 2;
        const entries = getKeybindEntries();
        const rows = Math.max(1, Math.ceil(entries.length / 2));

        drawText("Keybinds", PANEL_X + PANEL_WIDTH / 2, PANEL_Y + OV_TITLE_TOP, 15.5, color.guiwhite, "center");

        const rects = [];
        entries.forEach((e, i) => {
            const col = i % 2, row = (i / 2) | 0;
            const x = L + col * colW;
            const y = T + KB_ROW_TOP + row * KB_ROW_PITCH;
            const td = e.el.closest("td");
            ctx[2].lineWidth = 3;
            ctx[2].fillStyle = color.guiwhite;
            drawGuiRect(x, y, OV_BADGE, OV_BADGE);
            if (td && td.classList.contains("editing")) {
                ctx[2].fillStyle = color.green;
                drawGuiRect(x, y, OV_BADGE, OV_BADGE);
            }
            ctx[2].strokeStyle = color.black;
            drawGuiRect(x, y, OV_BADGE, OV_BADGE, true);
            drawText(getKeybind(e.el.dataset.key) || "", x + OV_BADGE / 2, y + OV_BADGE / 2, 12, color.black, "center", true, 1, false);
            ctx[2].save();
            ctx[2].beginPath();
            ctx[2].rect(x + OV_BADGE + 10, y, colW - OV_BADGE - 18, OV_BADGE);
            ctx[2].clip();
            drawText(e.label, x + OV_BADGE + 13, y + OV_BADGE / 2, 13.5, color.guiwhite, "left", true);
            ctx[2].restore();
            rects.push({ el: e.el, x: x * cr, y: y * cr, w: colW * cr, h: OV_BADGE * cr });
        });
        global.ingameKeybindRects = rects;
    }

    global.refreshBrainrotOption = () => {
        const select = document.getElementById("optNames");
        if (!select) return;
        const enabled = localStorage.getItem("optBrainrotFilterChecked") === "true";
        const option = select.querySelector('option[value="brainrot"]');
        if (enabled && !option) {
            const created = document.createElement("option");
            created.value = "brainrot";
            created.textContent = 'Filter "Brainrot" Words';
            select.appendChild(created);
        } else if (!enabled && option) {
            if (select.value === "brainrot") select.value = "none";
            option.remove();
        }
        const cb = (global.optionsCheckboxes || []).find(cb => cb.id === "optNames");
        if (!cb) return;
        cb.optionData = Array.from(select.options).map(option => ({ value: option.value, label: option.textContent }));
        if (cb.optionService) cb.optionService.selected = select.selectedOptions[0]?.textContent || "";
    };
    global.refreshBrainrotOption();
    global.refreshSecretThemes = () => {
        const select = document.getElementById("optColors");
        if (!select) return;
        const enabled = localStorage.getItem("optLegacyThemesChecked") === "true";
        for (const option of select.querySelectorAll("option[data-secret-theme]")) {
            option.hidden = option.disabled = !enabled;
        }
        if (!enabled && select.selectedOptions[0]?.hidden) select.value = "normal";
        rebuildThemeSelect();
    };
    global.applyCrosshairCursor = () => {
        const enabled = localStorage.getItem("optCrosshairCursorChecked") === "true";
        document.body.classList.toggle("crosshair-cursor", enabled);
    };
    global.applyCrosshairCursor();

    function backgroundImageInput() {
        if (global.backgroundImageInput) return global.backgroundImageInput;
        const input = document.createElement("input");
        input.type = "text";
        input.placeholder = "Image URL (site must allow cross-origin embedding)";
        input.style.cssText = OV_INPUT + ";position:fixed;display:none;z-index:20;border-radius:0";
        input.value = localStorage.getItem("backgroundImageUrl") || "";
        input.addEventListener("input", () => {
            config.graphical.backgroundImageUrl = input.value;
            localStorage.setItem("backgroundImageUrl", input.value);
        });
        document.body.appendChild(input);
        global.backgroundImageInput = input;
        return input;
    }

    function drawSecretTab(PANEL_X, PANEL_Y, scrollY, PANEL_WIDTH, clickableRatio, mpos, fadeSecret) {
        if (global.themeOverlay) global.themeOverlay.style.display = "none";
        global.ingameThemeSlider = null;
        global.ingameThemeNeon = null;
        global.ingameKeybindRects = null;
        global.clickables.optionsMenu.toggleBoxes.hide();
        global.clickables.optionsMenu.HoverBoxes.hide();
        for (const [section, layout] of Object.entries(SECRET_SECTION_LAYOUT)) {
            const titleY = section === "legacy" && config.graphical.backgroundImage ? layout.titleY + BG_IMAGE_SECTION_H : layout.titleY;
            drawText(layout.title, PANEL_X + PANEL_WIDTH / 2, PANEL_Y + titleY, 15.5, color.guiwhite, "center");
        }
        if (!global.optionsSecretCheckboxes) {
            global.optionsSecretCheckboxes = [
                { type: "checkbox", id: "optCrosshairCursor",     label: "Crosshair Cursor",        column: 0, row: 0, section: "secret", tooltip: "Use a crosshair for the cursor.",
                    trigger: (cb) => {
                        global.applyCrosshairCursor();
                    }
                },
                { type: "checkbox", id: "optRainbowTeamColors",   label: "Rainbow Team Colors",     column: 1, row: 0, section: "secret", tooltip: "Replace the colors of the teams with colors of the rainbow.",
                    trigger: (cb) => {
                        config.game.rainbowTeamColors = !!cb.value;
                    }
                },
                { type: "checkbox", id: "optCopyScreenshots",     label: "Copy Screenshots",        column: 0, row: 1, section: "secret", tooltip: "Copy screenshots to the clipboard instead of downloading them." },
                { type: "checkbox", id: "optForce169AspectRatio", label: "Force 16:9 Aspect Ratio", column: 1, row: 1, section: "secret", tooltip: "Always use a 16:9 aspect ratio to render the game." },
                { type: "checkbox", id: "optSelfCenteredMinimap", label: "Self-Centered Minimap",   column: 0, row: 2, section: "secret", tooltip: "Make yourself always centered on the minimap." },
                { type: "checkbox", id: "optBrainrotFilter",      label: "\"Brainrot\" Filter",     column: 1, row: 2, section: "secret", tooltip: "Add the option to filter \"brainrot\" words.",
                    trigger: (cb) => {
                        global.refreshBrainrotOption();
                    }
                },
                { type: "checkbox", id: "optRenderOldNest",       label: "Render Old Nest",         column: 0, row: 3, section: "secret", tooltip: "Color the middle third of the arena purple.\nNote: This does not accurately show where the nest is.",
                    trigger: (cb) => {
                        config.graphical.renderOldNest = !!cb.value;
                    }
                },
                { type: "checkbox", id: "optWireframes",          label: "Wireframes",              column: 1, row: 3, section: "secret", tooltip: "Skip entity fills, leaving only their borders." },
                { type: "checkbox", id: "optFadeLargeEntities",   label: "Fade Large Entities",     column: 0, row: 4, section: "secret", tooltip: "Make large entities transparent." },
                { type: "checkbox", id: "optListAllServers",      label: "List All Servers",        column: 1, row: 4, section: "secret", tooltip: "List all servers, including normally hidden servers, in the server list.",
                    trigger: (cb) => {
                        global.loadServerSelector(global.servers);
                    }
                },
                { type: "checkbox", id: "optDebugHitboxes",       label: "Debug Hitboxes",          column: 0, row: 5, section: "secret", tooltip: "Show hitboxes." },
                { type: "checkbox", id: "optBackgroundImage",     label: "Background Image",        column: 1, row: 5, section: "secret", tooltip: "Display the configured custom background image.\nNote: The site hosting the image must allow cross-origin embedding, such as Discord or Imgur." },
                { type: "checkbox", id: "optHealthPercent",       label: "Health Percentages",      column: 0, row: 6, section: "secret", tooltip: "Show the health percentages on health bars.", },
                { type: "checkbox", id: "optKeyboardDisplay",     label: "Keyboard Display",        column: 1, row: 6, section: "secret", tooltip: "Display movement and mouse control inputs beside the minimap.", },
                { type: "checkbox", id: "optDirectNetwork",       label: "Direct Network",          column: 0, row: 7, section: "secret", placeholder: true, tooltip: "[WIP] Connect to game servers directly.\nNote: This option may cause connections to fail depending on server firewall settings.", },
                { type: "checkbox", id: "optMovementTimeout",     label: "Movement Timeout",        column: 1, row: 7, section: "secret", placeholder: true, tooltip: "[WIP] Stop moving when you're lagging instead of continuing to move in the same direction.", },

                // Beta
                { type: "checkbox", id: "optPlayerList",    label: "Player Menu",    column: 0, row: 0, section: "beta", placeholder: true, tooltip: "[WIP] Display a list of players you have recently interacted with." },
                { type: "checkbox", id: "optAnonymousMode", label: "Anonymous Mode", column: 1, row: 0, section: "beta", placeholder: true, tooltip: "[WIP] Prevent other players from seeing which account you logged in as\nNote: This option is enabled by default to protect the privacy of users without access to the secret options menu." },
                { type: "checkbox", id: "optChangelogMenu", label: "Changelog Menu", column: 0, row: 1, section: "beta", placeholder: true, tooltip: "[WIP] Enable the experimental changelog menu." },
                { type: "checkbox", id: "optHoldInput",     label: "Hold Input",     column: 1, row: 1, section: "beta", placeholder: true, tooltip: "[WIP] Add the ability to toggle input holding, where you'll continue moving in the direction you were last moving in, when you press H." },
                { type: "checkbox", id: "optMapOverview",   label: "Map Overview",   column: 0, row: 2, section: "beta", tooltip: "Add the ability to display the map overview when you press G." },

                // Legacy
                { type: "checkbox", id: "opt3DMode",                label: "3D Mode",                  column: 0, row: 0, section: "legacy", tooltip: "[WIP] Make arras.io 3D.\nMay lower the frame rate." },
                { type: "checkbox", id: "optLegacyThemes",          label: "Legacy Themes",            column: 1, row: 0, section: "legacy", tooltip: "Display legacy themes in the options menu.",
                    trigger: (cb) => {
                        global.refreshSecretThemes();
                    }  
                },
                { type: "checkbox", id: "optUncappedFrameRate",     label: "Uncapped Frame Rate",      column: 0, row: 1, section: "legacy", tooltip: "Attempt to render as many frames as possible, regardless of your monitor FPS.\nNote that this option is unlikely to actually improve game performance, and may cause crashes or significant lag on weaker devices." },
                { type: "checkbox", id: "optUnscaledOldSpawnPanel", label: "Unscaled Old Spawn Panel", column: 1, row: 1, section: "legacy", placeholder: true, tooltip: "[WIP] Scale the original spawn panel to look the same regardless of display size." },
                { type: "checkbox", id: "optDmcaMode",              label: "DMCA Mode",                column: 0, row: 2, section: "legacy", tooltip: "Censor the names and designs of all tanks which also appear in diep.io to comply with 3AM Experiences LLC's DMCA notices." },
                { type: "checkbox", id: "optShowLocalhost",         label: "Show Localhost",           column: 1, row: 2, section: "legacy", tooltip: "Display wss://localhost:5000 as one of the servers.",
                    trigger: (cb) => {
                        if (cb.value) global.servers.unshift({
                            id: "x",
                            ip: "localhost:5000",
                            players: 0,
                            maxPlayers: 80,
                            featured: false,
                            hidden: false,
                            private: false,
                            region: "Local",
                            location: "Localhost",
                            gameMode: "Private"
                        });
                        else global.servers = global.servers.filter(s => s.id !== "localhost");
                        global.loadServerSelector(global.servers);
                    }
                },
                { type: "checkbox", id: "optDebugBoxes",            label: "Debug Boxes",              column: 0, row: 3, section: "legacy", placeholder: true, tooltip: "[WIP] Show debug boxes.\nNote: This option only works when debug assertions are enabled." },
                { type: "checkbox", id: "optUnreleasedFeatures",    label: "Additional Unreleased Features", column: 1, row: 3, section: "legacy", placeholder: true, tooltip: "[WIP] Enable the experimental server selector and changelog." },
            ]
            for (const cb of global.optionsSecretCheckboxes) {
                if (cb.type === "checkbox") {
                    let doc = document.getElementById(cb.id);
                    if (doc) cb.value = doc.checked, cb.lastValue = cb.value;
                    else cb.value = localStorage.getItem(cb.id + "Checked") === "true", cb.lastValue = cb.value;
                }
            }
        }
        const BOX_SIZE = 25;
        const LINE_HEIGHT = 40;
        optionsMenu_drawOptions(global.optionsSecretCheckboxes, PANEL_X, PANEL_Y, scrollY, PANEL_WIDTH, 0, BOX_SIZE, LINE_HEIGHT, clickableRatio, fadeSecret, mpos); // Draw everything

        const input = backgroundImageInput();
        if (config.graphical.backgroundImage) {
            const r = clickableRatio;
            const titleY = SECRET_SECTION_LAYOUT.legacy.titleY;
            const ix = PANEL_X + 20, iy = PANEL_Y - scrollY + titleY + 15;
            drawText("Background Image", PANEL_X + PANEL_WIDTH / 2, PANEL_Y + titleY, 15.5, color.guiwhite, "center");
            input.style.display = "block";
            input.style.left = ix * r + "px";
            input.style.top = iy * r + "px";
            input.style.width = (PANEL_WIDTH - 40) * r + "px";
            input.style.height = 25 * r + "px";
            input.style.borderWidth = 3 * r + "px";
            input.style.opacity = fadeSecret;
        } else input.style.display = "none";
    }

    function optionsMenu_drawOptions(theArray, PANEL_X, PANEL_Y, scrollY, PANEL_WIDTH, PANEL_HEIGHT, BOX_SIZE, LINE_HEIGHT, clickableRatio, fadeOptions, mpos) {
        for (let i = 0; i < theArray.length; i++) {
            const cb = theArray[i];

            let baseY = PANEL_Y + 45;
            if (cb.section === "ui")    baseY = PANEL_Y + 365;
            if (cb.section === "extra") baseY = PANEL_Y + 525;
            if (cb.section === "perf")  baseY = PANEL_Y + 725;
            if (cb.section === "secret") baseY = PANEL_Y + 205;
            if (cb.section === "beta")   baseY = PANEL_Y + 45;
            if (cb.section === "legacy")  baseY = PANEL_Y + 565 + (config.graphical.backgroundImage ? BG_IMAGE_SECTION_H : 0);

            const baseXLeft  = PANEL_X + 20;
            const baseXRight = PANEL_X + PANEL_WIDTH / 2 + 7.5;

            const x = (cb.column === 0 ? baseXLeft : baseXRight);
            const y = baseY + cb.row * LINE_HEIGHT;
            const hitX = x * clickableRatio;
            const hitY = y * clickableRatio;
            let hitYCalc = hitY - scrollY * clickableRatio;
            if (!cb.tooltipService) {
                cb.tooltipService = {
                    text: cb.tooltip,
                    targetAlpha: 0,
                    alpha: Smoothbar(0, 2, 3, 0.06, 0.025, true),
                    x: 0,
                    y: 0
                }
            }
            if (cb.type === "option") {
                cb.tooltipService.x = hitX;
                cb.tooltipService.y = hitY + 33 - scrollY * clickableRatio;
                cb.tooltipService.targetAlpha = 0;
                if (!cb.optionService) cb.optionService = {
                    opened: false,
                    smoothbar: Smoothbar(0, 2, 3, 0.07, 0.025, true),
                    selected: "",
                    x: x,
                    y: y,
                    hitX: hitX,
                    hitY: hitY,
                    hitYCalc: hitYCalc
                };
                if (!cb.optionService.selected) {
                    if (cb.order) {
                        let sorted = [];
                        for (let e of cb.order) {
                            for (let o of cb.optionData) {
                                if (o.value === e) sorted.push(o);
                            }
                        }
                        cb.optionData = sorted;
                    }
                    let doc = document.getElementById(cb.id);
                    let fd = cb.optionData.find(o => o.value === doc.value);
                    if (fd) {
                        cb.optionService.selected = fd.label;
                    }
                }
                cb.optionService.x = x;
                cb.optionService.y = y - scrollY;
                cb.optionService.hitX = hitX;
                cb.optionService.hitY = hitY;
                cb.optionService.hitYCalc = hitYCalc;
                ctx[2].fillStyle = color.guiwhite;
                drawGuiRect(x, y, cb.width, 25);
                ctx[2].strokeStyle = color.black;
                ctx[2].lineWidth = 3;
                drawGuiRect(x, y, cb.width, 25, true);
                drawText(cb.optionService.selected, x + 13, y + 17, 11.5, color.guiwhite, "left", false, 1, 6.5);
                ctx[2].fillStyle = color.black;
                const arrowW = 5; // Arrow width (horizontal)
                const arrowH = 30 * 0.3; // Arrow height (vertical)
                const arrowBaseX = x + cb.width + 17;
                const arrowCenterX = arrowBaseX - 19;
                const arrowCenterY = y + 18.4;


                const leftX = arrowCenterX - arrowW;
                const tipX = arrowCenterX + arrowW;
                const topY = arrowCenterY - arrowH;
                const botY = arrowCenterY - 2.9;
                ctx[2].beginPath();
                ctx[2].moveTo(leftX - 14, topY);
                ctx[2].lineTo(tipX - 12, arrowCenterY - 9);
                ctx[2].lineTo(leftX - 8, botY);
                ctx[2].closePath();
                ctx[2].fill();
                global.clickables.optionsMenu.toggleBoxes.place(i, hitX, hitYCalc, cb.width * clickableRatio, 25 * clickableRatio);
                global.clickables.optionsMenu.HoverBoxes.place(i, hitX, hitYCalc, cb.width * clickableRatio, 25 * clickableRatio);
            } else if (cb.type === "slidingBar") {
                cb.tooltipService.x = hitX;
                cb.tooltipService.y = hitY + 35 - scrollY * clickableRatio;
                cb.tooltipService.targetAlpha = 0;
                cb.bounds = {x: x, width: 150};
                let listFolder = config[cb.listTarget];
                const rawStrokeValue = listFolder[cb.target] ?? 0;
                const strokeValue = Math.max(cb.maxLowestValue, Math.min(cb.maxValue, rawStrokeValue));
                const renderRange = cb.maxValue - cb.maxLowestValue;
                const strokeRatio = renderRange > 0 ? (strokeValue - cb.maxLowestValue) / renderRange : 0;
                ctx[2].fillStyle = color.guiwhite;
                drawGuiRect(x, y + 2.5, 150, 20);
                ctx[2].fillStyle = color.green;
                ctx[2].globalAlpha = 0.7 * fadeOptions;
                drawGuiRect(x, y + 2.5, 150 * strokeRatio, 20);
                ctx[2].globalAlpha = fadeOptions;
                ctx[2].strokeStyle = color.black;
                ctx[2].lineWidth = 3;
                drawGuiRect(x, y + 2.5, 150, 20, true);

                const knob = x + 137.5 * strokeRatio;
                ctx[2].fillStyle = color.green;
                drawGuiRect(knob, y, 12.5, 17 + 8);
                ctx[2].strokeStyle = color.black;
                drawGuiRect(knob, y, 12.5, 17 + 8, true);

                drawText(cb.label, x + 160, y + 18, 13.5, color.guiwhite, "left", false, 1, 5.5);

                global.clickables.optionsMenu.HoverBoxes.place(i, hitX, hitYCalc + 2.5, 150 + measureText(cb.label, 25 * clickableRatio) * 0.65, 22 * clickableRatio);
                global.clickables.optionsMenu.toggleBoxes.place(i, hitX, hitYCalc + 2.5, 150 * clickableRatio, 22 * clickableRatio);
            } else if (cb.type === "checkbox") {
                const hitSize = BOX_SIZE * clickableRatio;

                cb.tooltipService.x = hitX;
                cb.tooltipService.y = hitY + hitSize + 10 - scrollY * clickableRatio;
                if (fadeOptions > 0.2 && global.clickables.optionsMenu.optionBoxes.check(mpos) === -1) {
                    if (!cb.placeholder) global.clickables.optionsMenu.toggleBoxes.place(i, hitX, hitYCalc, hitSize, hitSize);
                    global.clickables.optionsMenu.HoverBoxes.place(i, hitX, hitYCalc, hitSize + (10.5 + measureText(cb.label, BOX_SIZE) * 0.65 + 1) * clickableRatio, hitSize);
                } else {
                    global.clickables.optionsMenu.toggleBoxes.hide();
                    global.clickables.optionsMenu.HoverBoxes.hide();
                }
                let clickHover = global.clickables.optionsMenu.toggleBoxes.check(mpos);
                let hovered = global.clickables.optionsMenu.HoverBoxes.check(mpos);

                if (hovered !== -1) {
                    theArray[hovered].tooltipService.targetAlpha = 1;
                } else theArray[i].tooltipService.targetAlpha = 0;

                if (!cb.placeholder && cb.lastValue !== cb.value) {
                    cb.lastValue = cb.value;
                    loadSettings();
                    if (cb.id === "optBackgroundImage" && global.optionsMenu_Anim.activeTab === 3)
                        global.optionsMenu_Anim.mainMenuHeight.set(secretPanelHeight());
                    if (cb.id === "optLowResolution") resizeEvent();
                }

                const isOn = !cb.placeholder && ((cb.reverseCheck && !cb.value) || (!cb.reverseCheck && cb.value));
                ctx[2].lineWidth = 3;
                gameDraw.setColor(ctx[2], isOn ? color.green : color.guiwhite);
                drawGuiRect(x, y, BOX_SIZE, BOX_SIZE);
                if (!cb.placeholder && clickHover !== -1 && clickHover === i) {
                    gameDraw.setColor(ctx[2], !isOn ? global.clickables.clicked ? color.guiblack : color.black : global.clickables.clicked ? color.black : color.guiwhite);
                    ctx[2].globalAlpha = global.clickables.clicked ? 0.25 : 0.2;
                    drawGuiRect(x, y, BOX_SIZE, BOX_SIZE);
                    ctx[2].globalAlpha = 1 * fadeOptions;
                }
                gameDraw.setColor(ctx[2], color.black);
                drawGuiRect(x, y, BOX_SIZE, BOX_SIZE, true);

                if (isOn) {
                    ctx[2].strokeStyle = "#FFFFFF";
                    ctx[2].lineWidth = 3;
                    ctx[2].beginPath();
                    ctx[2].moveTo(x + 5.5, y + BOX_SIZE / 1.8);
                    ctx[2].lineTo(x + BOX_SIZE / 2 - 3, y + BOX_SIZE - 7);
                    ctx[2].lineTo(x + BOX_SIZE - 6, y + 8);
                    ctx[2].stroke();
                }

                drawText(cb.label, x + BOX_SIZE + 10.5, y + BOX_SIZE / 2 + 6, 13.5, color.guiwhite, "left", false, 1, 5.5);
            }
        }
    }

    function optionsMenu_drawRest(theArray, mpos, clickableRatio) {
        for (const cb of theArray) {
            if (cb.type === "option" && cb.optionService) {
                let above = cb.location === "top";
                let height = 0;
                for (let box of cb.optionData) {
                    height += 25;
                }
                const bottomPos = cb.optionService.y + 25 + height;
                if (bottomPos > global.screenHeight && cb.location === "auto") {
                    above = true;
                }
                if (cb.optionService.opened) {
                    cb.optionService.smoothbar.set(height);
                    cb.optionService.visible = true;
                } else if (cb.optionService.visible) {
                    cb.optionService.smoothbar.set(0);
                }
                if (cb.optionService.visible) {
                    const cbp = cb.optionService;
                    const heightCalc = cbp.smoothbar.get();
                    if (!cbp.opened && heightCalc < 0.5) {
                        cbp.smoothbar.force(0);
                        cbp.visible = false;
                    }
                    if (above) { // Above
                        let yy = cbp.y - heightCalc;
                        ctx[2].save();
                        ctx[2].beginPath();
                        ctx[2].rect(cbp.x - 3, cbp.y - cb.optionData.length * 25 - 3, cb.width + 6, cb.optionData.length * 25 + 3);
                        ctx[2].clip();
                        for (let i = 0; i < cb.optionData.length; i++) {
                            let box = cb.optionData[i];
                            let hover = global.clickables.optionsMenu.optionBoxes.check(mpos);
                            ctx[2].fillStyle = color.guiwhite;
                            drawGuiRect(cbp.x, yy, cb.width, 25);
                            if (hover === i) {
                                ctx[2].fillStyle = color.black;
                                ctx[2].globalAlpha = global.clickables.clicked ? 0.9 : 0.7;
                                drawGuiRect(cbp.x, yy, cb.width, 25);
                                ctx[2].globalAlpha = 1;
                            }
                            ctx[2].strokeStyle = color.black;
                            ctx[2].lineWidth = 3;
                            drawGuiRect(cbp.x, yy, cb.width, 25, true);
                            drawText(box.label, cbp.x + 13, yy + 17, 11.5, color.guiwhite, "left", false, 1, 6.5);
                            if (cbp.opened && cbp.canClick) global.clickables.optionsMenu.optionBoxes.place(i, cbp.x * clickableRatio, yy * clickableRatio, cb.width * clickableRatio, 25 * clickableRatio); else global.clickables.optionsMenu.optionBoxes.hide();
                            yy += 25;
                        }
                        ctx[2].restore();
                        ctx[2].lineWidth = 3;
                        drawGuiRect(cbp.x, cbp.y, cb.width, 0, true);
                    } else { // Bottom
                        let yy = cbp.y + 25;
                        ctx[2].save();
                        ctx[2].beginPath();
                        ctx[2].rect(cbp.x, yy, cb.width, heightCalc);
                        ctx[2].clip();
                        for (let i = 0; i < cb.optionData.length; i++) {
                            let box = cb.optionData[i];
                            let hover = global.clickables.optionsMenu.optionBoxes.check(mpos);
                            ctx[2].fillStyle = color.guiwhite;
                            drawGuiRect(cbp.x, yy, cb.width, 25);
                            if (hover === i) {
                                ctx[2].fillStyle = color.black;
                                ctx[2].globalAlpha = global.clickables.clicked ? 0.9 : 0.7;
                                drawGuiRect(cbp.x, yy, cb.width, 25);
                                ctx[2].globalAlpha = 1;
                            }
                            ctx[2].strokeStyle = color.black;
                            ctx[2].lineWidth = 3;
                            drawGuiRect(cbp.x, yy, cb.width, 25, true);
                            drawText(box.label, cbp.x + 13, yy + 17, 11.5, color.guiwhite, "left", false, 1, 6.5);
                            if (cbp.opened) global.clickables.optionsMenu.optionBoxes.place(i, cbp.x * clickableRatio, yy * clickableRatio, cb.width * clickableRatio, 25 * clickableRatio); else global.clickables.optionsMenu.optionBoxes.hide();
                            yy += 25;
                        }
                        ctx[2].restore();
                        ctx[2].lineWidth = 3;
                        drawGuiRect(cbp.x, cbp.y + 25, cb.width, heightCalc, true);
                    }
                }
            }
            drawToolip(cb);
        }
    }

    function drawOptionsMenu() {
        ctx[2].globalAlpha = 1;
        global.ingameKeybindRects = null;
        global.ingameThemeSlider = null;
        global.ingameThemeNeon = null;

        // Initialize tab offset for sliding animation and menu height animation
        if (!global.optionsMenu_Anim.tabOffset) {
            global.optionsMenu_Anim.tabOffset = Smoothbar(global.optionsMenu_Anim.activeTab || 0, 2, 3, 0.08, 0.025, true);
            global.optionsMenu_Anim.scrollOffset = Smoothbar(0, 2, 3, 0.05, 0.13, true);
            global.optionsMenu_Anim.scrollTarget = 0;
        }

        const RENDERX = global.optionsMenu_Anim.switchMenu_button.get();
        const BTN_SIZE = 30;
        const BTN_WIDTH_COLLAPSED = BTN_SIZE / 1.57; // Half width when not hovering
        const BTN_WIDTH_EXPANDED = 119; // Increased from 100 to make it wider
        const BTN_X = config.graphical.oldUIStyle ? -4 : 1;
        const BTN_Y = config.graphical.oldUIStyle ? 19 : 25;
        const clickableRatio = global.canvas ? global.canvas.height / global.screenHeight / global.ratio : 1;
        const animValue = global.optionsMenu_Anim.optionsButtonProgress.get();
        // Check hover state
        let mpos = {
            x: global.mouse.x,
            y: global.mouse.y
        };

        // Update clickable area
        const currentWidth = BTN_WIDTH_COLLAPSED + (BTN_WIDTH_EXPANDED - BTN_WIDTH_COLLAPSED) * animValue;
        if (global.clickables && global.clickables.optionsMenu.switchButton) {
            if (global.optionsMenu_Anim.isOpened) {
                global.clickables.optionsMenu.switchButton.hide();
            } else global.clickables.optionsMenu.switchButton.place(0, BTN_X * clickableRatio - 4, BTN_Y * clickableRatio, currentWidth * clickableRatio + 4, BTN_SIZE * clickableRatio);
        }

        let hover = global.clickables && global.clickables.optionsMenu.switchButton ? global.clickables.optionsMenu.switchButton.check(mpos) === 0 : false;

        // Change value to activate animation
        if (hover) {
            global.optionsMenu_Anim.optionsButtonProgress.set(1);
        } else {
            global.optionsMenu_Anim.optionsButtonProgress.set(0);
        }

        const animatedWidth = BTN_WIDTH_COLLAPSED + (BTN_WIDTH_EXPANDED - BTN_WIDTH_COLLAPSED) * animValue;
        ctx[2].translate(RENDERX, 0);
        ctx[2].save();

        // Draw button background
        ctx[2].lineWidth = 3;
        gameDraw.setColor(ctx[2], color.green);
        drawGuiRect(BTN_X, BTN_Y, animatedWidth, BTN_SIZE);
        if (hover) {
            gameDraw.setColor(ctx[2], global.clickables.clicked ? "#000" : "#fff");
            ctx[2].globalAlpha = global.clickables.clicked ? 0.15 : 0.2;
            drawGuiRect(BTN_X, BTN_Y, animatedWidth, BTN_SIZE);
            ctx[2].globalAlpha = 1;
        }
        // Draw "Options" text
        if (animValue > 0.1) {
            const textX = BTN_X + BTN_WIDTH_COLLAPSED / 2 + animatedWidth - 105;
            const textY = BTN_Y + BTN_SIZE / 2;
            drawText("Options", textX, textY * 1.13, 12, color.guiwhite, "left");
        }
        ctx[2].lineWidth = 3;
        gameDraw.setColor(ctx[2], color.black);
        drawGuiRect(BTN_X, BTN_Y, animatedWidth, BTN_SIZE, true); // Draw stroke(Outline) between the box

        // Draw THICK border

        // Draw separator line between options area and arrow area (when expanded)
        if (animValue > 0.001) {
            const separatorX = BTN_X + animatedWidth - BTN_WIDTH_COLLAPSED - 2;
            ctx[2].strokeStyle = color.black;
            ctx[2].lineWidth = 6;
            ctx[2].beginPath();
            ctx[2].moveTo(separatorX, BTN_Y + 2);
            ctx[2].lineTo(separatorX, BTN_Y + BTN_SIZE - 2);
            ctx[2].stroke();
        }

        // Draw arrow - slides to the right as button expands - KEEP YOUR ORIGINAL ARROW
        const arrowW = BTN_WIDTH_COLLAPSED * 0.3; // Arrow width (horizontal)
        const arrowH = BTN_SIZE * 0.3; // Arrow height (vertical)

        // Arrow position moves from center of collapsed button to right edge of expanded button
        const arrowBaseX = BTN_X + BTN_WIDTH_COLLAPSED / 2;
        const arrowCenterX = arrowBaseX + animatedWidth - 19;
        const arrowCenterY = BTN_Y + BTN_SIZE / 2;


        const leftX = arrowCenterX - arrowW / 3;
        const tipX = arrowCenterX + arrowW / 2;
        const topY = arrowCenterY - arrowH / 2;
        const botY = arrowCenterY + arrowH / 2;

        ctx[2].fillStyle = "#FFFFFF";
        ctx[2].lineJoin = "round";
        ctx[2].lineCap = "round";
        ctx[2].lineWidth = 3;

        ctx[2].beginPath();
        ctx[2].moveTo(leftX, topY);
        ctx[2].lineTo(tipX, arrowCenterY);
        ctx[2].lineTo(leftX, botY);
        ctx[2].closePath();
        ctx[2].fill();
        ctx[2].strokeStyle = "#FFFFFF";
        ctx[2].stroke();

        ctx[2].restore();
        ctx[2].translate(-RENDERX, -0);

        const mainMenuAnim = global.optionsMenu_Anim.mainMenu.get();
        if (mainMenuAnim < -470) { // fully hidden
            if (global.themeOverlay && global.themeOverlay.style.display !== "none") global.themeOverlay.style.display = "none";
            if (global.backgroundImageInput && global.backgroundImageInput.style.display !== "none") global.backgroundImageInput.style.display = "none";
            return;
        }
        const extraLeftX = config.graphical.oldUIStyle ? 5 : 0;
        const extraTopY = config.graphical.oldUIStyle ? 6 : 0;
        const PANEL_WIDTH = 460;
        const PANEL_Y = 75 - extraTopY;
        const MAX_PANEL_HEIGHT = global.screenHeight - PANEL_Y - 25; // 25px bottom margin
        const PANEL_HEIGHT = Math.min(global.optionsMenu_Anim.mainMenuHeight.get(), MAX_PANEL_HEIGHT);

        // slide from off-screen left → visible
        const PANEL_VISIBLE_X = mainMenuAnim;
        const PANEL_HIDDEN_X = PANEL_VISIBLE_X - PANEL_WIDTH - 20;
        const PANEL_X = PANEL_HIDDEN_X + (PANEL_VISIBLE_X - PANEL_HIDDEN_X) - extraLeftX;
        const TAB_CONTENT_HEIGHTS = [
            global.optionsMenu_Anim.tabs[0][1],
            global.optionsMenu_Anim.tabs[1][1],
            keybindsPanelHeight(),
            secretPanelHeight()
        ];
        const secretBox = (global.optionsCheckboxes || []).find(cb => cb.id === "optSecretOptions");
        const secretUnlocked = secretBox ? !!secretBox.value : localStorage.getItem("optSecretOptionsChecked") === "true";
        global.clickables.optionsMenu.mainMenuIdle.set(PANEL_X * clickableRatio, PANEL_Y * clickableRatio, PANEL_WIDTH * clickableRatio, PANEL_HEIGHT * clickableRatio);
        if (!secretUnlocked && (global.optionsMenu_Anim.activeTab || 0) === 3) {
            global.optionsMenu_Anim.activeTab = 0;
            global.optionsMenu_Anim.tabOffset.set(0);
            global.optionsMenu_Anim.mainMenuHeight.set(global.optionsMenu_Anim.tabs[0][1]);
        }
        const activeTab = global.optionsMenu_Anim.activeTab || 0;
        const scrollOffsetAnim = global.optionsMenu_Anim.scrollOffset;
        const contentH = TAB_CONTENT_HEIGHTS[activeTab];
        const maxScroll = Math.max(0, contentH - PANEL_HEIGHT);

        if (global.optionsMenu_Anim.scrollTarget < 0)
            global.optionsMenu_Anim.scrollTarget = 0;
        if (global.optionsMenu_Anim.scrollTarget > maxScroll)
            global.optionsMenu_Anim.scrollTarget = maxScroll;

        scrollOffsetAnim.set(global.optionsMenu_Anim.scrollTarget);
        const scrollY = scrollOffsetAnim.get();

        // Store live panel bounds for the wheel handler to read each frame
        global.optionsMenu_Anim._PANEL_X = PANEL_X;        // already defined above
        global.optionsMenu_Anim._panelY = PANEL_Y;
        global.optionsMenu_Anim._panelW = PANEL_WIDTH;
        global.optionsMenu_Anim._panelH = PANEL_HEIGHT;
        if (global.optionsMenu_Anim.isOpened && global.optionsMenu_Anim._wheelHandler === undefined) {
            global.optionsMenu_Anim._wheelHandler = (e) => {
                if (!global.clickables.optionsMenu.mainMenuIdle.check({x: global.mouse.x, y: global.mouse.y})) return;
                global.optionsMenu_Anim.scrollTarget = global.optionsMenu_Anim.scrollTarget + e.deltaY * 0.8;
            };
            window.addEventListener("wheel", global.optionsMenu_Anim._wheelHandler, { passive: true });
        } else if (!global.optionsMenu_Anim.isOpened && global.optionsMenu_Anim._wheelHandler) {
            window.removeEventListener("wheel", global.optionsMenu_Anim._wheelHandler);
            global.optionsMenu_Anim._wheelHandler = undefined;
        }
        ctx[2].save();
        ctx[2].globalAlpha = 1;

        // background
        ctx[2].lineWidth = 3;
        gameDraw.setColor(ctx[2], color.grey);
        drawGuiRect(PANEL_X, PANEL_Y, PANEL_WIDTH, PANEL_HEIGHT);
        gameDraw.setColor(ctx[2], color.black);
        drawGuiRect(PANEL_X, PANEL_Y, PANEL_WIDTH, PANEL_HEIGHT, true);

        // Top tabs with interactive functionality
        const TAB_NAMES = secretUnlocked ? global.optionsMenu_Anim.tabs : global.optionsMenu_Anim.tabs.slice(0, 3);
        const TAB_WIDTH = PANEL_WIDTH / (TAB_NAMES.length === 4 ? 5.03 : 3.73);
        const TAB_HEIGHT = 50;
        const TAB_Y = PANEL_Y - TAB_HEIGHT;

        drawText("ingame options is not finished, expect missing features and bugs lol", PANEL_X + PANEL_WIDTH / 2, PANEL_Y - 57, 9.5, color.guiwhite, "center");

        // Initialize tab clickables
        global.optionsMenu_Anim.tabClickables.hide();

        // Draw tabs backgrounds and place clickables
        for (let tabIndex = 0; tabIndex < TAB_NAMES.length; tabIndex++) {
            const x = PANEL_X + tabIndex * TAB_WIDTH * 1.162;
            const TAB_X = x + 50;
            const tabClickableX = TAB_X * clickableRatio;
            const tabClickableY = TAB_Y * clickableRatio;
            const tabClickableW = TAB_WIDTH * clickableRatio;
            const tabClickableH = TAB_HEIGHT * clickableRatio;

            global.optionsMenu_Anim.tabClickables.place(tabIndex, tabClickableX, tabClickableY, tabClickableW, tabClickableH);

            const tabHover = global.optionsMenu_Anim.tabClickables.check(mpos) === tabIndex;

            // Draw tab background
            ctx[2].lineWidth = 3;
            gameDraw.setColor(ctx[2], gameDraw.mixColors(color.grey, color.black, 0.3));
            drawGuiRect(TAB_X, TAB_Y, TAB_WIDTH, TAB_HEIGHT);
            if (tabHover) {
                gameDraw.setColor(ctx[2], global.clickables.clicked ? color.guiblack : color.lgrey);
                ctx[2].globalAlpha = global.clickables.clicked ? 0.10 : 1;
                drawGuiRect(TAB_X, TAB_Y, TAB_WIDTH, TAB_HEIGHT);
                ctx[2].globalAlpha = 1;
            }
        }

        // Draw tabs borders
        for (let tabIndex = 0; tabIndex < TAB_NAMES.length; tabIndex++) {
            const x = PANEL_X + tabIndex * TAB_WIDTH * 1.162;
            const TAB_X = x + 50;

            // Draw tab border
            ctx[2].lineWidth = 3;
            gameDraw.setColor(ctx[2], color.black);
            drawGuiRect(TAB_X, TAB_Y, TAB_WIDTH, TAB_HEIGHT, true);
        }

        // Sliding tab background and border (above borders, below text)
        const currentTab = global.optionsMenu_Anim.tabOffset.get();
        const bgX = PANEL_X + currentTab * TAB_WIDTH * 1.162 + 50;
        gameDraw.setColor(ctx[2], color.grey);
        drawGuiRect(bgX, TAB_Y, TAB_WIDTH, TAB_HEIGHT + 3); // Extend height to cover bottom border
        // Draw border without bottom
        ctx[2].strokeStyle = color.black;
        ctx[2].lineWidth = 3;
        ctx[2].beginPath();
        ctx[2].moveTo(bgX, TAB_Y);
        ctx[2].lineTo(bgX + TAB_WIDTH, TAB_Y); // top
        ctx[2].moveTo(bgX, TAB_Y);
        ctx[2].lineTo(bgX, TAB_Y + TAB_HEIGHT); // left
        ctx[2].moveTo(bgX + TAB_WIDTH, TAB_Y);
        ctx[2].lineTo(bgX + TAB_WIDTH, TAB_Y + TAB_HEIGHT); // right
        ctx[2].stroke();

        // Draw tabs labels
        for (let tabIndex = 0; tabIndex < TAB_NAMES.length; tabIndex++) {
            const x = PANEL_X + tabIndex * TAB_WIDTH * 1.162;
            const TAB_X = x + 50;

            // Tab label, centered on the tab
            const cx = TAB_X + TAB_WIDTH / 2;
            const cy = TAB_Y + TAB_HEIGHT - 18;
            drawText(TAB_NAMES[tabIndex][0], cx, cy, TAB_NAMES.length === 4 ? 13.5 : 16, color.guiwhite, "center");
        }

        // Draw tab content with fade animation
        const fadeOptions = Math.max(0, 1 - Math.abs(0 - currentTab));
        const fadeTheme = Math.max(0, 1 - Math.abs(1 - currentTab));
        const fadeKeybinds = Math.max(0, 1 - Math.abs(2 - currentTab));
        const fadeSecret = Math.max(0, 1 - Math.abs(3 - currentTab));

        ctx[2].save();
        ctx[2].globalAlpha *= fadeOptions;
        ctx[2].beginPath();
        ctx[2].rect(PANEL_X, PANEL_Y + 15, PANEL_WIDTH, PANEL_HEIGHT - 30);
        ctx[2].clip();
        ctx[2].translate(0, -scrollY);
        if (fadeOptions > 0.01) {

            // OPTIONS TAB

            drawText("Game Appearance", PANEL_X + PANEL_WIDTH / 2, PANEL_Y + OV_TITLE_TOP,       15.5, color.guiwhite, "center");
            drawText("UI Elements",     PANEL_X + PANEL_WIDTH / 2, PANEL_Y + OV_TITLE_TOP + 320, 15.5, color.guiwhite, "center");
            drawText("Extra",           PANEL_X + PANEL_WIDTH / 2, PANEL_Y + OV_TITLE_TOP + 480, 15.5, color.guiwhite, "center");
            drawText("Performance",     PANEL_X + PANEL_WIDTH / 2, PANEL_Y + OV_TITLE_TOP + 680, 15.5, color.guiwhite, "center");

            if (!global.optionsCheckboxes) {
                global.optionsCheckboxes = [
                    // Game Appearance
                    { type: "checkbox",   id: "optRenderNames",         label: "Player Names",          column: 0, row: 0, section: "appearance", tooltip: "Show player names." },
                    { type: "checkbox",   id: "optRenderScores",        label: "Player Scores",         column: 0, row: 1, section: "appearance", tooltip: "Show player scores." },
                    { type: "checkbox",   id: "optBackgroundGrid",      label: "Background Grid",       column: 0, row: 2, section: "appearance", tooltip: "Show the background grid." },
                    { type: "checkbox",   id: "optPointy",              label: "Sharp Traps",           column: 0, row: 3, section: "appearance", tooltip: "Sharpen the corners of traps." },
                    { type: "checkbox",   id: "optSharpEdges",          label: "Sharp Polygons",        column: 0, row: 4, section: "appearance", tooltip: "Sharpen the corners of all polygons.\n" + "May slightly lower the frame rate." },
                    //{ type: "checkbox",   id: "coloredHealthbars",      label: "Colored Health Bars",   column: 0, row: 5, section: "appearance", tooltip: "Make the health and shield bar(s) of entities match their body color." },
                    { type: "checkbox",   id: "optSecretOptions",       label: "Secret Options",        column: 0, row: 5, section: "appearance", tooltip: "Unlock the secret options tab.\n" + "Note: Some of these options are hidden for a reason. They can cause glitches, and may get removed at any time." },
                    { type: "slidingBar", id: "strokeThickness",        label: "Border Thickness",      column: 0, row: 6, section: "appearance", tooltip: "Choose the thickness of the borders of entities.",
                      maxValue: 6, maxLowestValue: 0.7, listTarget: "graphical", target: "borderChunk",
                      trigger: (mouse, data) => {
                        let pointer = optionsMenu_getPointer();
                        if (data.bounds) {
                            let listFolder = config[data.listTarget];
                            const knobWidth = 12.2;
                            const halfKnob = knobWidth / 2;
                            const adjustedX = data.bounds.x + halfKnob;
                            const adjustedWidth = data.bounds.width - knobWidth;
                            const ratio = Math.max(0, Math.min(1, (pointer.x - adjustedX) / adjustedWidth));
                            const range = data.maxValue - data.maxLowestValue;
                            let value = (ratio * range) + data.maxLowestValue;
                            listFolder[data.target] = value;
                            localStorage.setItem(data.id + "Value", value);
                        }
                      }
                    },

                    { type: "checkbox", id: "optChatMessages",        label: "Chat Messages",         column: 1, row: 0, section: "appearance", tooltip: "Show chat messages." },
                    { type: "checkbox", id: "optRenderHealth",        label: "Health Bars",           column: 1, row: 1, section: "appearance", tooltip: "Show health bars." },
                    { type: "checkbox", id: "separatedHealthbars",    label: "Separate Shield Bar",   column: 1, row: 2, section: "appearance", tooltip: "Separate the shield bar from the health bar." },
                    { type: "checkbox", id: "optCurvyTraps",          label: "Curvy Traps",           column: 1, row: 3, section: "appearance", tooltip: "Add curvature to the sides of traps.\n" + "May slightly lower the frame rate." },
                    { type: "checkbox", id: "optTankSkins",           label: "Tank Skins",            column: 1, row: 4, section: "appearance", tooltip: "Show tank skins.\n" + "Note: Skins will be in grayscale if the low WebGl driver is selected." },
                    //{ type: "checkbox", id: "optHexaGrid",            label: "Hexagon Grid",          column: 1, row: 5, section: "appearance", tooltip: "Make the background grid hexagonal.\n" + "May slightly lower the frame rate." },

                    // UI Elements
                    { type: "checkbox", id: "optRenderUpgrades",      label: "Upgrades",              column: 0, row: 0, section: "ui", tooltip: "Toggle the visibility of the class and skill upgrade menus." },
                    { type: "checkbox", id: "optRenderPlayerBars",    label: "Player Bars",           column: 0, row: 1, section: "ui", tooltip: "Toggle the visibility of the score and level bars." },
                    { type: "checkbox", id: "optRenderKillbar",       label: "Kill Bar",              column: 0, row: 2, section: "ui", tooltip: "Toggle the visibility of the kill bar, which shows the number of kills, assists, and boss kills." },
                    //{ type: "checkbox", id: "optOldUiStyle",          label: "Classic UI",            column: 0, row: 3, section: "ui", tooltip: "Changes the UI to the classic layout." },

                    { type: "checkbox", id: "optRenderLeaderboard",   label: "Leaderboard",           column: 1, row: 0, section: "ui", tooltip: "Toggle the visibility of the leaderboard." },
                    { type: "checkbox", id: "optRenderMinimap",       label: "Minimap",               column: 1, row: 1, section: "ui", tooltip: "Toggle the visibility of the minimap." },
                    { type: "checkbox", id: "optExtraInfo",         label: "Extra Info",            column: 1, row: 2, section: "ui", tooltip: "Show various extra information in the bottom right corner." },

                    // Extra
                    { type: "option",    id: "optUiScale",             label: "",                      column: 0, row: 0, section: "extra", tooltip: "Configure the size of the user interface.",
                      optionData: optionsMenu_getUserInterfaceOptions(),
                      width: 202.5,
                      location: "auto",
                      trigger: (data, theChosenOne) => {
                        let doc = document.getElementById(data.id);
                        doc.value = theChosenOne.value;
                        util.submitToLocalStorage(data.id);
                        data.optionService.opened = false;
                        data.optionService.selected = data.label;
                        loadSettings();
                      }
                    },
                    { type: "option",    id: "optNames",               label: "",                      column: 1, row: 0, section: "extra", tooltip: "Select what word filter to use.\nEach tier includes the tiers above it. Inappropriate is the default.",
                      optionData: Array.from(document.getElementById("optNames").options).map((option) => ({ value: option.value, label: option.textContent })),
                      width: 202.5,
                      location: "auto",
                      trigger: (data, theChosenOne) => {
                        let doc = document.getElementById(data.id);
                        doc.value = theChosenOne.value;
                        util.submitToLocalStorage(data.id);
                        data.optionService.opened = false;
                        data.optionService.selected = data.label;
                      }
                    },
                    { type: "checkbox",  id: "smoothCamera",           label: "Smooth Camera",         column: 0, row: 1, section: "extra", tooltip: "Make the camera follow your tank instead of being fixed at it." },
                    { type: "checkbox",  id: "autoLevelUp",            label: "Auto-Level Up",         column: 0, row: 2, section: "extra", tooltip: "Automatically level you up to level 45 upon joining the game." },
                    { type: "checkbox",  id: "optAutoReconnect",       label: "Auto-Reconnect",        column: 0, row: 3, section: "extra", tooltip: "Automatically reconnect after a disconnection." },

                    { type: "checkbox",  id: "optFancy",               label: "Fading Animation",      column: 1, row: 1, section: "extra", tooltip: "Make dying entities fade out instead of shrinking until disappearing.\nMay slightly lower the frame rate." },
                    { type: "checkbox",  id: "optIncognitoMode",       label: "Incognito Mode",        column: 1, row: 2, section: "extra", tooltip: "Hide you from the leaderboard and make your score appear low to other players." },

                    // Performance
                    { type: "option",    id: "optCanvas",              label: "",                      column: 0, row: 0, section: "perf", tooltip: "[WIP] Select which canvas rendering driver to use.\nMay affect the frame rate.",
                      optionData: Array.from(document.getElementById("optCanvas").options).map((option) => ({ value: option.value, label: option.textContent })),
                      width: 202.5,
                      location: "auto",
                      trigger: (data, theChosenOne) => {
                        let doc = document.getElementById(data.id);
                        doc.value = theChosenOne.value;
                        util.submitToLocalStorage(data.id);
                        data.optionService.opened = false;
                        data.optionService.selected = data.label;
                      }
                    },
                    { type: "checkbox",  id: "optLowResolution",       label: "Low Resolution",         column: 1, row: 0, section: "perf", tooltip: "Lower the game's resolution.\nMay help to improve the frame rate." },
                ];

                for (const cb of global.optionsCheckboxes) {
                    if (cb.type === "checkbox") {
                        let doc = document.getElementById(cb.id);
                        if (doc) cb.value = doc.checked, cb.lastValue = cb.value;
                        else cb.value = localStorage.getItem(cb.id + "Checked") === "true", cb.lastValue = cb.value;
                    }
                }
            }

            const BOX_SIZE = 25;
            const LINE_HEIGHT = 40;
            optionsMenu_drawOptions(global.optionsCheckboxes, PANEL_X, PANEL_Y, scrollY, PANEL_WIDTH, PANEL_HEIGHT, BOX_SIZE, LINE_HEIGHT, clickableRatio, fadeOptions, mpos); // Draw everything
        }
        ctx[2].restore();

        optionsMenu_drawRest(global.optionsCheckboxes, mpos, clickableRatio) // `Rest` it means we draw the rest of it

        ctx[2].save();
        ctx[2].globalAlpha *= fadeTheme;
        ctx[2].beginPath();
        ctx[2].rect(PANEL_X, PANEL_Y + 15, PANEL_WIDTH, PANEL_HEIGHT - 30);
        ctx[2].clip();
        ctx[2].translate(0, -scrollY);
        if (fadeTheme > 0.01 && activeTab === 1) {
            // THEME TAB
            drawText("Theme", PANEL_X + PANEL_WIDTH / 2, PANEL_Y + OV_TITLE_TOP, 15.5, color.guiwhite, "center");
            drawThemeTab(PANEL_X, PANEL_Y, scrollY, PANEL_WIDTH, clickableRatio);
        } else if (global.themeOverlay) {
            global.themeOverlay.style.display = "none";
            global.themeOverlay._colorHover = -1;
        }
        ctx[2].restore();
        ctx[2].restore();

        if (fadeTheme > 0.01 && activeTab === 1 && global.themeOverlay) drawToolip(global.themeOverlay);

        ctx[2].save();
        ctx[2].globalAlpha *= fadeKeybinds;
        ctx[2].beginPath();
        ctx[2].rect(PANEL_X, PANEL_Y + 15, PANEL_WIDTH, PANEL_HEIGHT - 30);
        ctx[2].clip();
        ctx[2].translate(0, -scrollY);
        if (fadeKeybinds > 0.01 && activeTab === 2) {
            // KEYBINDS TAB
            drawKeybindsTab(PANEL_X, PANEL_Y, scrollY, PANEL_WIDTH, clickableRatio);
        }
        ctx[2].restore();
        ctx[2].restore();

        ctx[2].save();
        ctx[2].globalAlpha *= fadeSecret;
        ctx[2].beginPath();
        ctx[2].rect(PANEL_X, PANEL_Y + 15, PANEL_WIDTH, PANEL_HEIGHT - 30);
        ctx[2].clip();
        ctx[2].translate(0, -scrollY);
        if (fadeSecret > 0.01 && secretUnlocked) {
            drawSecretTab(PANEL_X, PANEL_Y, scrollY, PANEL_WIDTH, clickableRatio, mpos, fadeSecret);
        } else if (global.backgroundImageInput) {
            global.backgroundImageInput.style.display = "none";
        }
        ctx[2].restore();
        ctx[2].restore();

        optionsMenu_drawRest(global.optionsSecretCheckboxes ?? [], mpos, clickableRatio) // `Rest` it means we draw the rest of it

        // Close button
        const CLOSE_SIZE = 30;
        const closeX = PANEL_X;
        const closeY = PANEL_Y - CLOSE_SIZE - 20;

        global.clickables.optionsMenu.switchButton.place(
            1,
            closeX * clickableRatio,
            closeY * clickableRatio,
            CLOSE_SIZE * clickableRatio,
            CLOSE_SIZE * clickableRatio
        );

        const cstate = global.clickables.optionsMenu.switchButton.check(mpos);
        drawGuiCloseButton(closeX, closeY, CLOSE_SIZE, CLOSE_SIZE, 1, cstate === 1);

        ctx[2].restore();
    }

    function runSecondary() {
        let pingAttempt = setInterval(() => {
            if (global.gameUpdate && !global.disconnected) {
                clearInterval(pingAttempt);
                resizeEvent();
                global.socket.ping(Date.now(), socketStuff.clockDiff - socketStuff.serverStart);
            };
        }, 500);
    }

    let drawConnectingScreen = () => {
        let ratio = util.getScreenRatio();
        scaleScreenRatio(ratio, true);
        clearScreen(color.white, 1, ctx[2]);
        drawText("Connecting...", global.screenWidth / 2, global.screenHeight / 2, 30, color.guiwhite, "center");
        drawText(global.message, global.screenWidth / 2, global.screenHeight / 2 + 30, 15, color.lgreen, "center");
        drawText(global.tips, global.screenWidth / 2, global.screenHeight / 2 + 60, 15, color.guiwhite, "center");
    };

    const drawDisconnectedScreen = () => {
        let ratio = util.getScreenRatio();
        scaleScreenRatio(ratio, true);
        clearScreen(gameDraw.mixColors(color.red, color.guiblack, 0.3), global.gameStart ? 0.25 : 1, ctx[2]);
        drawText("Disconnected", global.screenWidth / 2, global.screenHeight / 2, 30, color.guiwhite, "center");
        if (global.message === "") global.message = "The connection closed due to an error.\nTry reloading and clearing your cache, or joining another server.";
        drawText(new Date(global.disconnectTimestamp || Date.now()).toISOString() + "", global.screenWidth / 2, global.screenHeight / 2 - 224, 8.125, color.guiwhite, "center");
        drawText(global.message, global.screenWidth / 2, global.screenHeight / 2 + 30, 15, color.orange, "center");
        lastPing = 0;
        drawButton(global.screenWidth / 2 - 75, global.screenHeight / 2 + 138, 120, 30, 1, "rect", "Back", 14, false, false, false, true, "exitGame", global.canvas.height / global.screenHeight / global.ratio, {
            index: 0
        });
        let reconnectLabel = "Reconnect";
        if (global.gameStart && !global.died && !global.socket.kicked && localStorage.getItem("optAutoReconnectChecked") === "true") {
            const seconds = Math.max(0, Math.ceil((global.disconnectTimestamp + config.game.autoReconnectDelay - Date.now()) / 1000));
            reconnectLabel = `Reconnect (${seconds})`;
        }
        drawButton(global.screenWidth / 2 + 75, global.screenHeight / 2 + 138, 120, 30, 1, "rect", reconnectLabel, 14, false, false, false, true, "reconnect", global.canvas.height / global.screenHeight / global.ratio, {
            index: 0
        });
    };

    const drawResyncScreen = () => {
        let ratio = util.getScreenRatio();
        scaleScreenRatio(ratio, true);
        clearScreen(gameDraw.mixColors(color.black, color.guiblack, 0.3), 0.25, ctx[2]);
        drawText("Out of sync!", global.screenWidth / 2, global.screenHeight / 2 - 10, 30, color.red, "center");
        drawText("The client is out of sync, please wait until this screen has disappeared.", global.screenWidth / 2, global.screenHeight / 2 + 40, 15, color.guiwhite, "center");
        drawText("The rendering has paused to prevent interuptions.", global.screenWidth / 2, global.screenHeight / 2 + 90, 15, color.guiwhite, "center");
    };

    let errorDialogShown = false;
    const showErrorDialog = (error) => {
        if (errorDialogShown) return;
        errorDialogShown = true;
        prompt("The game may have crashed, refresh the page to recover from error.\n\nError information:", JSON.stringify({
            message: error.message,
            filename: error.fileName,
            lineno: error.lineNumber,
            colno: error.columnNumber,
            error: String(error)
        }));
    };

    let animationFrame =
    (!/Chrome\/8[4-6]\.0\.41([4-7][0-9]|8[0-3])\./.test(navigator.userAgent) &&
      window.requestAnimationFrame) ||
    ((a) => setTimeout(() => a(Date.now()), 1e3 / 60));
    function isUncappedFrameRateEnabled() {
        const cb = global.optionsCheckboxes?.find(cb => cb.id === "optUncappedFrameRate");
        if (cb) return !!cb.value;
        return localStorage.getItem("optUncappedFrameRateChecked") === "true";
    }
    function animloop(tick) {
        if (document.getElementById("gameAreaWrapper").style.display === "none") {
            setTimeout(() => animloop(performance.now()), 200); // Slow down when tab is hidden
            return;
        }
        if (isUncappedFrameRateEnabled()) setTimeout(() => animloop(performance.now()), 0);
        else animationFrame(animloop);
        if (global.gameStart) {
            // Update fov
            let fovtickMotion = fovlasttick ? tick - fovlasttick : null;
            fovlasttick = tick;
            let renderv = null == fovtickMotion ? 0 : config.graphical.slowerFOV ? 0.98 : 0.99 ** fovtickMotion;
            let renderfov = global.player.animv.get(tick);
            global.player.renderv = global.player.renderv * renderv + renderfov * (1 - renderv);
            // Reset collected rendering info (DEBUG)
            global.renderingInfo.entities = 0;
            global.renderingInfo.turretEntities = 0;
            global.renderingInfo.entitiesWithName = 0;
        }

        // Set the drawing style
        gameDraw.reanimateColors();
        for (let context of ctx) {
            context.lineCap = "round";
            context.lineJoin = "round";
            context.clearRect(0, 0, global.screenWidth, global.screenHeight);
        }
        // Figure out where we're rendering if we don't yet know
        if (isNaN(global.player.renderx) && isNaN(global.player.rendery)) {
            global.player.renderx = global.player.cx.x;
            global.player.rendery = global.player.cy.y;
        }
        // Draw the game
        if (global.gameUpdate && !global.disconnected) {
            global.time = getNow();
            if (isNaN(global.time)) { // If something isnt right, do a resync and pause the rendering.
                global.gameUpdate = false;
                global.pullUpgradeMenu = true;
                global.pullSkillBar = true;
                resizeEvent();
                resync();
            }
            if (global.time - lastPing > 1000) {
                // Get last ping.
                lastPing = global.time;
                // Do rendering speed.
                global.metrics.rendertime = global.metrics.rendertimes - 1;
                global.metrics.rendertimes = 0;
                global.fps = global.metrics.rendertime;
                // Do update rate.
                global.metrics.updatetime = global.updateTimes;
                global.updateTimes = 0;
                // Get the final bandwidth.
                global.bandwidth.finalHa = global.bandwidth.currentHa;
                global.bandwidth.finalFa = global.bandwidth.currentFa;
                global.bandwidth.currentHa = 0;
                global.bandwidth.currentFa = 0;
                if (!global.secondaryLoop) global.secondaryLoop = true, runSecondary();
            }
            global.metrics.lag = global.time - global.player.time;
        }
        if (global.GUIStatus.fullHDMode) ctx[2].translate(0.5, 0.5);

        if (!global.mobile && !global.gamepadMode) calculateTarget();
        fullScreenWidth = global.screenWidth;
        fullScreenHeight = global.screenHeight;
        const force169 = config.graphical.force169AspectRatio;
        const viewHeight = force169 ? Math.min(fullScreenHeight, fullScreenWidth * 9 / 16) : fullScreenHeight,
            viewWidth = force169 ? viewHeight * 16 / 9 : fullScreenWidth,
            viewX = (fullScreenWidth - viewWidth) / 2,
            viewY = (fullScreenHeight - viewHeight) / 2;
        if (force169) {
            ctx[0].globalAlpha = 1;
            ctx[0].fillStyle = color.grey;
            ctx[0].fillRect(0, 0, fullScreenWidth, fullScreenHeight);
            global.screenWidth = global.vscreenSize = viewWidth;
            global.screenHeight = global.vscreenSizey = viewHeight;
            for (const context of [ctx[0], ctx[1]]) {
                context.save();
                context.translate(viewX, viewY);
                context.beginPath();
                context.rect(0, 0, viewWidth, viewHeight);
                context.clip();
            }
        }

        var ratio = config.graphical.screenshotMode ? 2 : util.getRatio();
        let p = performance.now();
        try {
            try {
                drawGameplay(tick, ratio);
            } finally {
                if (force169) {
                    for (const context of [ctx[0], ctx[1]]) context.restore();
                    global.screenWidth = global.vscreenSize = fullScreenWidth;
                    global.screenHeight = global.vscreenSizey = fullScreenHeight;
                }
            }
            drawGUI(tick, util.getScreenRatio());
            if (global.gameConnecting && !global.disconnected) {
                drawConnectingScreen();
            };
            if (global.died) {
                gameDrawDead();
            }
            if (isNaN(global.time)) drawResyncScreen();
            if (global.disconnected) {
                drawDisconnectedScreen();
            }
            if (global.dailyTankAd.renderUI) drawAdScreen();
            drawOptionsMenu(tick, 20, util.getScreenRatio());
            if (global.GUIStatus.fullHDMode) ctx[2].translate(-0.5, -0.5);
            if (global.canvas.screenshotPending) {
                global.canvas.screenshotPending = false;
                global.canvas.screenshot();
            }

            //oh no we need to throw an error!
        } catch (e) {

            //hold on....
            showErrorDialog(e); // Show the crash dialog.
            if (global.GUIStatus.fullHDMode) ctx[2].translate(-0.5, -0.5);

            //okay, NOW throw the error!
            throw e;
        }
        let t = performance.now();
        global.metrics.mspt = t - p;
    }
})(util, global, config, Canvas, colors, gameDraw, socketStuff, keybinderHandler)
