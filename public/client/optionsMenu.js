import { global } from "./global.js";
import { config } from "./config.js";
import { gameDraw } from "./gameDraw.js";
import colors from "./color.json" with { type: "json" };
import { loadMenuXml } from "./menu.js";

const OPTION_KEYS = {
    render_names: "optRenderNames",
    render_chat: "optChatMessages",
    render_scores: "optRenderScores",
    render_health: "optRenderHealth",
    render_grid: "optBackgroundGrid",
    shieldbars: "separatedHealthbars",
    miter_stars: "optPointy",
    quadratic_stars: "optCurvyTraps",
    miter: "optSharpEdges",
    render_skins: "optTankSkins",
    secret_options: "optSecretOptions",
    hexagon_grid: "optHexaGrid",
    upgrades: "optRenderUpgrades",
    leaderboard: "optRenderLeaderboard",
    player_bars: "optRenderPlayerBars",
    minimap: "optRenderMinimap",
    kill_bar: "optRenderKillbar",
    extra_info: "optExtraInfo",
    smooth_camera: "smoothCamera",
    alpha_animations: "optFancy",
    auto_max: "autoLevelUp",
    incognito: "optIncognitoMode",
    auto_reconnect: "optAutoReconnect",
    old_ui_style: "optOldUiStyle",
    player_list: "optPlayerList",
    anonymous_mode: "optAnonymousMode",
    stealth_mode: "optStealthMode",
    spytab_mode: "optSpyTabMode",
    changelog_menu: "optChangelogMenu",
    rules_menu: "optRulesMenu",
    hold_input: "optHoldInput",
    map_overview: "optMapOverview",
    crosshair: "optCrosshairCursor",
    rainbow_player_teams: "optRainbowTeamColors",
    copy_captures: "optCopyScreenshots",
    force_aspect_ratio: "optForce169AspectRatio",
    self_centered_minimap: "optSelfCenteredMinimap",
    self_centered_tree: "optSelfCenteredTree",
    brainrot_filter: "optBrainrotFilter",
    render_old_nest: "optRenderOldNest",
    wireframes: "optWireframes",
    alpha_large: "optFadeLargeEntities",
    all_servers: "optListAllServers",
    debug_hitboxes: "optDebugHitboxes",
    health_percentages: "optHealthPercent",
    keyboard_display: "optKeyboardDisplay",
    direct_network: "optDirectNetwork",
    movement_timeout: "optMovementTimeout",
    show_background_image: "optBackgroundImage",
    recording_parameters: "optRecordingParameters",
    "3d_mode": "opt3DMode",
    legacy_themes: "optLegacyThemes",
    uncapped_framerate: "optUncappedFrameRate",
    legacy_unscaled_spawn_panel: "optUnscaledOldSpawnPanel"
};

const DROPDOWN_KEYS = {
    size: ["optUiScale", { regular: "normal" }],
    censor_chat: ["optNames", { profane: "swear" }],
    resolution: ["resolution"],
    frame_rate: ["frame_rate"],
    renderer: ["renderer"],
    theme: ["optColors", { light: "normal" }],
    themeBorder: ["optBorders", { light: "normal", dark: "neon", classicLight: "normal", classicDark: "dark", glass: "glass", custom: "normal" }],
    recording_preset: ["recording_preset"]
};

const KEYBIND_KEYS = {
    control_0: "KEY_PRIMARY", control_0_other: "KEY_PRIMARY_MOUSE", control_2: "KEY_SECONDARY", control_2_other: "KEY_SECONDARY_MOUSE",
    control_1: "KEY_TERTIARY", control_1_other: "KEY_TERTIARY_MOUSE", scope: "KEY_SCOPE", scope_other: "KEY_SCOPE_MOUSE",
    movement_up: "KEY_UP", movement_up_other: "KEY_UP_ARROW", movement_left: "KEY_LEFT", movement_left_other: "KEY_LEFT_ARROW",
    movement_down: "KEY_DOWN", movement_down_other: "KEY_DOWN_ARROW", movement_right: "KEY_RIGHT", movement_right_other: "KEY_RIGHT_ARROW",
    toggle_autofire: "KEY_AUTO_FIRE", toggle_autospin: "KEY_AUTO_SPIN", toggle_override: "KEY_OVERRIDE", toggle_alternate_controls: "KEY_ALT_CONTROLS", toggle_reverse_aim: "KEY_REVERSE_TANK",
    display_class_tree: "KEY_CLASS_TREE", event_ability: "KEY_ABILITY", event_sandbox: "KEY_SPECIAL", event_pause: "KEY_PAUSE", event_self_destruct: "KEY_SELF_DESTRUCT",
    upgrade_0: "KEY_UPGRADE_1", upgrade_1: "KEY_UPGRADE_2", upgrade_2: "KEY_UPGRADE_3", upgrade_3: "KEY_UPGRADE_4", upgrade_4: "KEY_UPGRADE_5",
    upgrade_5: "KEY_UPGRADE_6", upgrade_6: "KEY_UPGRADE_7", upgrade_7: "KEY_UPGRADE_8", upgrade_8: "KEY_UPGRADE_9", upgrade_9: "KEY_UPGRADE_10",
    upgrade_class: "KEY_UPGRADE_CLASS", upgrade_max: "KEY_SKILL_MAX", upgrade_quick: "KEY_SKILL_LOAD", upgrade_save: "KEY_SKILL_SAVE",
    display_debug_info: "KEY_PING", event_level_up: "KEY_LEVEL_UP", capture_image: "KEY_SCREENSHOT", capture_video: "KEY_RECORD",
    control_0_alt: "KEY_PRIMARY_ALT", control_0_other_alt: "KEY_PRIMARY_MOUSE_ALT", control_2_alt: "KEY_SECONDARY_ALT", control_2_other_alt: "KEY_SECONDARY_MOUSE_ALT",
    control_1_alt: "KEY_TERTIARY_ALT", control_1_other_alt: "KEY_TERTIARY_MOUSE_ALT", scope_alt: "KEY_SCOPE_ALT", scope_other_alt: "KEY_SCOPE_MOUSE_ALT",
    movement_up_alt: "KEY_UP_ALT", movement_up_other_alt: "KEY_UP_ARROW_ALT", movement_left_alt: "KEY_LEFT_ALT", movement_left_other_alt: "KEY_LEFT_ARROW_ALT",
    movement_down_alt: "KEY_DOWN_ALT", movement_down_other_alt: "KEY_DOWN_ARROW_ALT", movement_right_alt: "KEY_RIGHT_ALT", movement_right_other_alt: "KEY_RIGHT_ARROW_ALT"
};

const THEME_LIST = Object.entries(colors).map(([key, theme]) => ({
    key,
    name: theme.name,
    author: theme.author,
    content: theme,
    paletteSize: theme.paletteSize,
    border: theme.border,
    neon: theme.neon,
    legacy: !!theme.legacy
}));
const THEMES_BY_KEY = Object.fromEntries(THEME_LIST.map((theme) => [theme.key, theme]));

async function setupOptionsMenu(panel, {
    menuUrl,
    hooks = {},
    resetDescriptions = {},
    preserveOnReset = []
}) {
    const { loadSettings = () => {}, resizeEvent = () => {}, formatKeybind = () => "", parseTheme = () => null, themePaletteKeys = [] } = hooks;
    const widgets = new Map();
    const items = [];
    const visibilityBindings = new Map();
    let menuData = null;
    let themeUi = null;

    function normalizeThemeValue(value) {
        if (value === "light") return "normal";
        return value === "custom" || colors[value] ? value : "normal";
    }

    function normalizeBorderValue(value) {
        return ["normal", "dark", "neon", "glass"].includes(value) ? value : "normal";
    }

    function applyBorderSelection(value) {
        value = normalizeBorderValue(value);
        config.graphical.darkBorders = value === "dark" || value === "neon";
        config.graphical.neon = value === "neon" || value === "glass";
        if (gameDraw.color) {
            gameDraw.color.neon = config.graphical.neon;
            gameDraw.colorCache = {};
        }
        return value;
    }

    function optChecked(name, fallback = false) {
        const value = localStorage.getItem(name + "Checked");
        return value === null ? fallback : value === "true";
    }

    function setOptChecked(name, value) {
        localStorage.setItem(name + "Checked", value ? "true" : "false");
    }

    function optValue(name, fallback = "") {
        const value = localStorage.getItem(name + "Value");
        return value === null || value === "" ? fallback : value;
    }

    function setOptValue(name, value) {
        localStorage.setItem(name + "Value", value);
    }

    function menuWidget(id) {
        return widgets.get(id) || null;
    }

    function checked(id) {
        const item = menuWidget(id);
        return !!(item && item.type === "option" && getValue(item));
    }

    function entryValue(item, entry) {
        return item.map && item.map[entry.id] !== undefined ? item.map[entry.id] : entry.id;
    }

    function entries(item) {
        return (item.entries || []).filter((entry) => !entry.hidden
            || (entry.id === "brainrot" && checked("brainrot_filter"))
            || (item.id === "theme" && checked("legacy_themes")));
    }

    function getValue(item) {
        if (item.type === "option") {
            if (item.id === "neon") return !!config.graphical.neon;
            return optChecked(item.key, item.default === "true");
        }
        if (item.type === "slider") {
            if (item.id === "blend") return themeBlend();
            const value = parseFloat(optValue("strokeThickness", item.defaultValue));
            return Math.max(item.min, Math.min(item.max, isNaN(value) ? item.defaultValue : value));
        }
        if (item.type === "dropdown") return optValue(item.key, item.defaultValue);
        if (item.type === "textinput") {
            if (item.key === "backgroundImageUrl") return localStorage.getItem("backgroundImageUrl") || "";
            return optValue(item.key, "");
        }
        if (item.type === "color") {
            if (item.id === "blendColor") return gameDraw.color ? gameDraw.color.borderColor || gameDraw.color.black : colors.normal.black;
            return gameDraw.color && gameDraw.color[item.id] !== undefined ? gameDraw.color[item.id] : colors.normal[item.id];
        }
    }

    function setValue(item, value) {
        if (item.type === "option") {
            if (item.id === "neon") {
                config.graphical.neon = !!value;
                if (gameDraw.color) {
                    gameDraw.color.neon = config.graphical.neon;
                    gameDraw.colorCache = {};
                }
                const border = config.graphical.neon ? (config.graphical.darkBorders ? "neon" : "glass") : (config.graphical.darkBorders ? "dark" : "normal");
                setOptValue("optBorders", border);
                item.control?.setValue(!!value);
                themeUi?.border?.setValue(border);
                refreshThemeCode();
                return;
            }
            setOptChecked(item.key, !!value);
            item.control?.setValue(!!value);
        } else if (item.type === "slider") {
            if (item.id === "blend") {
                setThemeBlend(value);
                item.control?.setValue(getValue(item));
                return;
            }
            value = Math.max(item.min, Math.min(item.max, Number(value) || 0));
            setOptValue("strokeThickness", value);
            config.graphical.borderChunk = value;
            item.control?.setValue(value);
        } else if (item.type === "dropdown") {
            setOptValue(item.key, value);
            item.control?.setValue(value);
        } else if (item.type === "textinput") {
            if (item.key === "backgroundImageUrl") {
                localStorage.setItem("backgroundImageUrl", value);
                config.graphical.backgroundImageUrl = value;
            } else setOptValue(item.key, value);
            item.control?.setValue(value);
        } else if (item.type === "color") {
            if (!gameDraw.color) return;
            if (item.id === "blendColor") gameDraw.color.borderColor = value;
            else gameDraw.color[item.id] = value;
            gameDraw.colorCache = {};
            markThemeCustom();
            refreshThemeCode();
            item.control?.setValue(value);
        }
    }

    function loadPersonalThemes() {
        let list = [];
        try { list = JSON.parse(localStorage.getItem("personalThemes") || "[]"); } catch { }
        return Array.isArray(list) ? list.filter((theme) => theme && theme.content) : [];
    }

    function savePersonalThemes(list) {
        try { localStorage.setItem("personalThemes", JSON.stringify(list)); } catch { }
    }

    function selectedTheme() {
        if (!themeUi || !themeUi.theme) return null;
        const value = themeUi.theme.getValue();
        const mine = /^p(\d+)$/.exec(value);
        if (mine) return themeUi.personal[parseInt(mine[1], 10)] || null;
        return THEMES_BY_KEY[value] || null;
    }

    function selectTheme(key) {
        if (!themeUi || !themeUi.theme) return;
        const option = themeUi.theme.options.find((entry) => entry.value === key);
        if (option) themeUi.theme.setValue(option.value);
        else if (themeUi.theme.options.length) themeUi.theme.setValue(themeUi.theme.options[0].value);
    }

    function updateThemeButton() {
        if (!themeUi || !themeUi.remove || !themeUi.theme) return;
        themeUi.remove.setLabel(themeUi.theme.getValue() === "custom" ? "Add" : "Remove");
    }

    function rebuildThemeSelect() {
        if (!themeUi || !themeUi.theme) return;
        const control = themeUi.theme;
        const widget = menuWidget("theme");
        const list = widget ? entries(widget) : [];
        const options = [];
        let hasCustom = false;
        for (const entry of list) {
            if (entry.id === "custom") {
                hasCustom = true;
                continue;
            }
            const value = entryValue(widget, entry);
            if (colors[value]) options.push({ value, label: entry.label });
        }
        for (let i = 0; i < themeUi.personal.length; i++) {
            options.push({ value: "p" + i, label: themeUi.personal[i].name });
        }
        if (hasCustom) options.push({ value: "custom", label: "Custom" });
        control.setOptions(options);
        const previous = control.getValue();
        if (previous && options.some((entry) => entry.value === previous)) control.setValue(previous);
        else {
            const stored = normalizeThemeValue(optValue("optColors", "normal"));
            if (options.some((entry) => entry.value === stored)) control.setValue(stored);
            else if (options.length) control.setValue(options[0].value);
        }
        updateThemeButton();
    }

    function addCustomTheme() {
        if (!themeUi || !gameDraw.color) return;
        const c = gameDraw.color;
        const content = {};
        for (const key of themePaletteKeys) {
            content[key] = typeof c[key] === "string" && /^#[0-9a-fA-F]{6}$/.test(c[key]) ? c[key] : "#000000";
        }
        themeUi.personal.push({
            name: themeUi.name?.getValue().trim() || "Custom",
            author: themeUi.author?.getValue().trim() || "",
            content,
            paletteSize: themePaletteKeys.length,
            border: typeof c.border === "number" ? c.border : 0.6,
            neon: !!c.neon
        });
        savePersonalThemes(themeUi.personal);
        rebuildThemeSelect();
        themeUi.theme.setValue("p" + (themeUi.personal.length - 1));
        updateThemeButton();
    }

    function markThemeCustom() {
        if (themeUi && themeUi.theme && themeUi.theme.getValue() !== "custom") {
            themeUi.theme.setValue("custom");
            updateThemeButton();
        }
        setOptValue("optColors", "custom");
    }

    function applyCustomTheme() {
        const code = optValue("optCustom", "");
        const parsed = code ? parseTheme(code) : null;
        if (!parsed || !parsed.content) {
            syncThemeOverlay();
            return;
        }
        const c = Object.assign({}, colors.normal, parsed.content);
        c.border = parsed.content.border;
        c.neon = !!parsed.content.neon;
        gameDraw.color = c;
        gameDraw.colorCache = {};
        global.currentColors = c;
        setOptValue("optColors", "custom");
        const border = c.neon ? "neon" : "normal";
        setOptValue("optBorders", border);
        applyBorderSelection(border);
        themeUi?.theme?.setValue("custom");
        themeUi?.border?.setValue(border);
        syncThemeOverlay(parsed.name, parsed.author);
    }

    function applyTheme(theme) {
        if (!theme || !theme.content) return;
        const c = Object.assign({}, colors.normal, theme.content);
        c.paletteSize = theme.paletteSize || themePaletteKeys.length;
        c.border = typeof theme.border === "number" ? theme.border : 0.6;
        c.neon = !!theme.neon;
        gameDraw.color = c;
        gameDraw.colorCache = {};
        global.currentColors = c;
        if (theme.key) setOptValue("optColors", theme.key);
        const border = theme.neon ? "neon" : "normal";
        setOptValue("optBorders", border);
        applyBorderSelection(border);
        if (theme.key && themeUi?.theme) themeUi.theme.setValue(theme.key);
        themeUi?.border?.setValue(border);
        syncThemeOverlay(theme.name, theme.author);
    }

    function refreshThemeCode() {
        if (!themeUi || !gameDraw.color) return;
        const generated = themeCode(
            gameDraw.color,
            themeUi.name?.getValue() || "Custom",
            themeUi.author?.getValue() || ""
        );
        const codeControl = themeUi.code;
        if (codeControl && (!codeControl._input || document.activeElement !== codeControl._input)) {
            codeControl.setValue(generated);
        }
        setOptValue("optCustom", generated);
    }

    function syncThemeOverlay(name, author) {
        if (!themeUi || !gameDraw.color) return;
        const c = gameDraw.color;
        for (const [key, control] of themeUi.colors) {
            const value = key === "blendColor" ? c.borderColor || c.black : c[key];
            if (typeof value === "string" && /^#/.test(value)) control.setValue(value);
        }
        if (name === undefined) {
            const theme = selectedTheme();
            name = theme ? theme.name : themeUi.name?.getValue();
            author = theme ? theme.author : themeUi.author?.getValue();
        }
        if (themeUi.name && (!themeUi.name._input || document.activeElement !== themeUi.name._input)) {
            themeUi.name.setValue(name || "");
        }
        if (themeUi.author && (!themeUi.author._input || document.activeElement !== themeUi.author._input)) {
            themeUi.author.setValue(author || "");
        }
        const border = normalizeBorderValue(optValue("optBorders", "normal"));
        themeUi.border?.setValue(border);
        updateThemeButton();
        refreshThemeCode();
    }

    function syncThemeFromSettings() {
        if (!themeUi || !themeUi.theme) return;
        const themeKey = optValue("optColors", "normal");
        if (themeKey === "custom") themeUi.theme.setValue("custom");
        else selectTheme(themeKey);
        syncThemeOverlay();
    }

    function handleThemeSelect(value) {
        updateThemeButton();
        if (value === "custom") {
            setOptValue("optColors", "custom");
            applyCustomTheme();
            return;
        }
        const theme = selectedTheme();
        if (theme) applyTheme(theme);
    }

    function handleBorderSelect(value) {
        value = normalizeBorderValue(value);
        themeUi?.border?.setValue(value);
        setOptValue("optBorders", value);
        applyBorderSelection(value);
        refreshThemeCode();
    }

    function handleCodeChange(value) {
        const parsed = parseTheme(value);
        if (!parsed || !parsed.content) return;
        setOptValue("optCustom", value);
        setOptValue("optColors", "custom");
        const c = Object.assign({}, colors.normal, parsed.content);
        c.border = parsed.content.border;
        c.neon = !!parsed.content.neon;
        gameDraw.color = c;
        gameDraw.colorCache = {};
        global.currentColors = c;
        const border = c.neon ? "neon" : "normal";
        setOptValue("optBorders", border);
        applyBorderSelection(border);
        themeUi?.border?.setValue(border);
        themeUi?.theme?.setValue("custom");
        syncThemeOverlay(parsed.name, parsed.author);
    }

    function handleRemoveTheme() {
        if (!themeUi || !themeUi.theme) return;
        const control = themeUi.theme;
        if (control.getValue() === "custom") {
            addCustomTheme();
            return;
        }
        const mine = /^p(\d+)$/.exec(control.getValue());
        if (mine) {
            themeUi.personal.splice(parseInt(mine[1], 10), 1);
            savePersonalThemes(themeUi.personal);
            rebuildThemeSelect();
            if (control.options.length) control.setValue(control.options[0].value);
        }
        const theme = selectedTheme();
        if (theme) applyTheme(theme);
        else if (control.getValue() === "custom") applyCustomTheme();
        else {
            gameDraw.color = colors.normal;
            gameDraw.colorCache = {};
            global.currentColors = gameDraw.color;
            setOptValue("optColors", "normal");
            syncThemeOverlay();
        }
    }

    function themeCode(palette, name, author) {
        const bytes = [0x6a, 0xba, 0xda, 0xb3, 0xf0, 1];
        const push = (str) => { bytes.push(str.length); for (const c of str) bytes.push(c.charCodeAt(0)); };
        push(name || "");
        push(author || "");
        bytes.push(themePaletteKeys.length);
        for (const k of themePaletteKeys) {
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

    function themeBlend() {
        const c = gameDraw.color;
        if (!c) return 0.65;
        if (typeof c.border !== "number") c.border = 0.65;
        return Math.max(0, Math.min(1, c.border));
    }

    function setThemeBlend(t) {
        if (!gameDraw.color) return;
        gameDraw.color.border = Math.max(0, Math.min(1, t));
        gameDraw.colorCache = {};
        markThemeCustom();
        refreshThemeCode();
    }

    function applyCrosshairCursor() {
        const enabled = localStorage.getItem("optCrosshairCursorChecked") === "true";
        document.body.classList.toggle("crosshair-cursor", enabled);
    }

    function applyVisibility(id) {
        const list = visibilityBindings.get(id);
        if (!list) return;
        for (const apply of list) apply();
    }

    function bindVisibility(sourceId, apply) {
        if (!visibilityBindings.has(sourceId)) visibilityBindings.set(sourceId, []);
        visibilityBindings.get(sourceId).push(apply);
        apply();
    }

    function refreshSelectControl(item) {
        const control = item && item.control;
        if (!control || control.kind !== "select") return;
        if (item.id === "theme") {
            rebuildThemeSelect();
            return;
        }
        const options = entries(item).map((entry) => ({ value: entryValue(item, entry), label: entry.label }));
        control.setOptions(options);
        const value = getValue(item);
        if (options.some((entry) => entry.value === value)) control.setValue(value);
        else if (options.length) setValue(item, options[0].value);
    }

    function createControlForItem(item, section) {
        if (item.type === "option") {
            return section.addCheckbox({
                label: item.label,
                description: item.desc,
                value: getValue(item),
                placeholder: item.placeholder,
                onChange: (value) => {
                    setValue(item, value);
                    applyVisibility(item.id);
                    optionChanged(item);
                }
            });
        }
        if (item.type === "slider") {
            return section.addSlider({
                label: item.label,
                description: item.desc,
                value: getValue(item),
                min: item.min,
                max: item.max,
                onChange: (value) => setValue(item, value)
            });
        }
        if (item.type === "dropdown") {
            if (item.id === "theme") {
                const control = section.addSelect({
                    value: getValue(item),
                    options: [],
                    onChange: (value) => handleThemeSelect(value)
                });
                themeUi.theme = control;
                return control;
            }
            if (item.id === "themeBorder") {
                const options = entries(item).map((entry) => ({ value: entryValue(item, entry), label: entry.label }));
                const control = section.addSelect({
                    value: normalizeBorderValue(getValue(item)),
                    options,
                    onChange: (value) => handleBorderSelect(value)
                });
                themeUi.border = control;
                return control;
            }
            const options = entries(item).map((entry) => ({ value: entryValue(item, entry), label: entry.label }));
            return section.addSelect({
                value: getValue(item),
                options,
                onChange: (value) => {
                    setValue(item, value);
                    optionChanged(item);
                }
            });
        }
        if (item.type === "textinput") {
            if (item.id === "background_image") {
                return section.addTextInput({
                    placeholder: item.label || "",
                    value: getValue(item),
                    onChange: (value) => setValue(item, value)
                });
            }
            if (item.id === "name") {
                const control = section.addTextInput({
                    placeholder: "Theme Name",
                    value: "",
                    onChange: () => {
                        markThemeCustom();
                        refreshThemeCode();
                    }
                });
                themeUi.name = control;
                return control;
            }
            if (item.id === "author") {
                const control = section.addTextInput({
                    placeholder: "Author",
                    value: "",
                    onChange: () => {
                        markThemeCustom();
                        refreshThemeCode();
                    }
                });
                themeUi.author = control;
                return control;
            }
            if (item.id === "themeCode") {
                const control = section.addTextInput({
                    placeholder: item.label || "",
                    value: "",
                    changeOnly: true,
                    onChange: (value) => handleCodeChange(value),
                    fullWidth: true
                });
                themeUi.code = control;
                themeUi.remove = section.addButton({
                    label: "Remove",
                    onClick: () => handleRemoveTheme()
                });
                return control;
            }
            return section.addTextInput({
                placeholder: item.label || "",
                value: getValue(item),
                disabled: item.placeholder,
                onChange: (value) => setValue(item, value)
            });
        }
        if (item.type === "color") {
            const control = section.addColor({
                label: item.label,
                description: item.desc,
                value: getValue(item),
                onChange: (value) => setValue(item, value)
            });
            themeUi.colors.set(item.id, control);
            return control;
        }
        if (item.type === "reset") {
            return section.addButton({
                label: item.label,
                description: item.desc,
                onClick: () => resetTab(item.tab)
            });
        }
        if (item.type === "keybindGroup" || item.type === "keybind") {
            const list = (item.keybindEntries || []).map((entry) => ({
                ...entry,
                getDisplay: () => formatKeybind(entry.keyId)
            }));
            return section.addKeybind({
                label: item.label,
                description: item.desc,
                entries: list
            });
        }
        return null;
    }

    function setupMenu(data) {
        menuData = data;
        items.length = 0;
        widgets.clear();
        visibilityBindings.clear();
        themeUi = {
            personal: loadPersonalThemes(),
            colors: new Map()
        };
        for (const tab of menuData.tabs) {
            if (tab.resetable) {
                tab.sections.push({
                    name: "Reset",
                    hidden: false,
                    width: 1,
                    items: [{
                        type: "reset",
                        label: "Reset Tab to Default",
                        desc: resetDescriptions[tab.name] || "Reset all options on this tab to their defaults."
                    }]
                });
            }
        }
        const keybindTargets = [];
        for (let tabIndex = 0; tabIndex < menuData.tabs.length; tabIndex++) {
            const tab = menuData.tabs[tabIndex];
            tab.index = tabIndex;
            for (const section of tab.sections) {
                for (const item of section.items) {
                    item.tab = tab;
                    items.push(item);
                    if (item.type === "option") {
                        item.key = OPTION_KEYS[item.id] || item.id;
                    } else if (item.type === "dropdown") {
                        const configEntry = DROPDOWN_KEYS[item.id];
                        item.key = configEntry ? configEntry[0] : item.id;
                        item.map = configEntry && configEntry[1] ? configEntry[1] : {};
                        const fallback = item.entries.find((entry) => entry.id === item.default) || item.entries.find((entry) => !entry.hidden) || item.entries[0];
                        item.defaultValue = fallback ? entryValue(item, fallback) : "";
                    } else if (item.type === "slider") {
                        item.min = item.id === "blend" ? 0 : 0.7;
                        item.max = item.id === "blend" ? 1 : 6;
                        item.defaultValue = parseFloat(item.default) || (item.id === "blend" ? 0.6 : 1);
                    } else if (item.type === "textinput") {
                        item.key = item.id === "background_image" ? "backgroundImageUrl" : item.id;
                        item.fullWidth = item.id === "themeCode";
                    }
                    if (item.id) widgets.set(item.id, item);
                    if (item.type === "keybindGroup") {
                        for (const child of item.keybinds) {
                            const keyId = KEYBIND_KEYS[child.id];
                            if (keyId) keybindTargets.push({ item: child, group: item, keyId });
                        }
                    } else if (item.type === "keybind") {
                        const keyId = KEYBIND_KEYS[item.id];
                        if (keyId) keybindTargets.push({ item, keyId });
                    }
                }
            }
        }
        migrateOptionValues();
        for (const item of items) {
            if (item.type === "option" && item.id !== "neon") {
                if (localStorage.getItem(item.key + "Checked") === null) setOptChecked(item.key, item.default === "true");
            } else if (item.type === "slider" && item.id !== "blend") {
                if (localStorage.getItem("strokeThicknessValue") === null) setOptValue("strokeThickness", item.defaultValue);
            } else if (item.type === "dropdown") {
                if (localStorage.getItem(item.key + "Value") === null) setOptValue(item.key, item.defaultValue);
            }
        }
        for (const item of items) {
            if (item.type === "keybindGroup" || item.type === "keybind") item.keybindEntries = [];
        }
        let storedBinds = {};
        try {
            storedBinds = JSON.parse(localStorage.getItem("keybinds") || "{}");
        } catch {
            storedBinds = {};
        }
        for (const target of keybindTargets) {
            let defaultCode = target.item.default === undefined ? global[target.keyId] : target.item.default;
            if (defaultCode === undefined) defaultCode = -1;
            let code = defaultCode;
            if (storedBinds[target.keyId]) code = storedBinds[target.keyId][1];
            global[target.keyId] = code;
            const element = document.createElement("b");
            element.dataset.key = target.keyId;
            element.textContent = storedBinds[target.keyId] ? storedBinds[target.keyId][0] : "";
            const entry = {
                keyId: target.keyId,
                label: target.group ? target.group.label : target.item.label,
                element,
                defaultCode
            };
            target.item.keybindEntry = entry;
            if (target.group) target.group.keybindEntries.push(entry);
            else target.item.keybindEntries = [entry];
        }
        const thickness = menuWidget("border_thickness");
        if (thickness) config.graphical.borderChunk = getValue(thickness);
        sanitizeOptionSelections();
        applyCrosshairCursor();

        for (const tab of menuData.tabs) {
            const uiTab = panel.addTab(tab.name);
            uiTab.setVisible(!tab.hidden);
            tab.uiTab = uiTab;
            for (const section of tab.sections) {
                const uiSection = uiTab.addSection(section.name, { columns: section.width || 2 });
                uiSection.setVisible(!section.hidden);
                section.uiSection = uiSection;
                for (const item of section.items) {
                    const control = createControlForItem(item, uiSection);
                    if (control && item.fullWidth) control.fullWidth = true;
                    item.control = control;
                }
            }
        }
        for (const tab of menuData.tabs) {
            if (tab.showIf) {
                const source = menuWidget(tab.showIf);
                bindVisibility(tab.showIf, () => {
                    if (source && source.control) tab.uiTab.setVisible(!tab.hidden || Boolean(source.control.getValue()));
                });
            }
            for (const section of tab.sections) {
                if (section.showIf) {
                    const source = menuWidget(section.showIf);
                    bindVisibility(section.showIf, () => {
                        if (source && source.control) section.uiSection.setVisible(!section.hidden || Boolean(source.control.getValue()));
                    });
                }
                for (const item of section.items) {
                    if (!item.control) continue;
                    if (item.showIf) {
                        const source = menuWidget(item.showIf);
                        bindVisibility(item.showIf, () => {
                            if (source && source.control) item.control.setVisible(!item.hidden && Boolean(source.control.getValue()));
                        });
                    } else if (item.hidden) {
                        item.control.setVisible(false);
                    }
                }
            }
        }
        for (const item of items) {
            if (item.type === "dropdown") refreshSelectControl(item);
        }
        applyVisibility("show_background_image");
        applyVisibility("recording_parameters");
        applyVisibility("secret_options");
        applyVisibility("brainrot_filter");
        applyVisibility("legacy_themes");
        panel.rebuildLayout();
    }

    function migrateOptionValues() {
        if (localStorage.getItem("resolutionValue") === null && localStorage.getItem("optLowResolutionChecked") === "true") {
            setOptValue("resolution", "1/2");
        }
        if (localStorage.getItem("rendererValue") === null && localStorage.getItem("optCanvasValue") !== null) {
            const canvasMap = { high: "gl-high", mid: "gl-high", low: "gl-low", canvas: "2d-high", software: "2d-high" };
            setOptValue("renderer", canvasMap[localStorage.getItem("optCanvasValue")] || "auto");
        }
    }

    function sanitizeOptionSelections() {
        for (const item of items) {
            if (item.type !== "dropdown") continue;
            const list = entries(item);
            if (!list.length) continue;
            const value = getValue(item);
            if (!list.some((entry) => entryValue(item, entry) === value)) {
                const fallback = list.find((entry) => entry.id === item.default) || list[0];
                setValue(item, entryValue(item, fallback));
            }
        }
    }

    function optionChanged(item) {
        if (!item || item.placeholder || item.id === "neon" || item.id === "blend") return;
        if (item.id === "secret_options") {
            panel.rebuildLayout();
            return;
        }
        if (item.id === "brainrot_filter") {
            sanitizeOptionSelections();
            refreshSelectControl(menuWidget("censor_chat"));
        }
        if (item.id === "legacy_themes") {
            sanitizeOptionSelections();
            rebuildThemeSelect();
        }
        loadSettings();
        if (item.id === "crosshair") applyCrosshairCursor();
        if (item.id === "rainbow_player_teams") config.game.rainbowTeamColors = !!getValue(item);
        if (item.id === "resolution") resizeEvent();
        if (item.id === "old_ui_style") {
            panel.setPosition({
                x: config.graphical.oldUIStyle ? 20 : 25,
                y: config.graphical.oldUIStyle ? 69 : 75
            });
        }
        if (item.id === "show_background_image" || item.id === "recording_parameters") panel.rebuildLayout();
        if (item.id === "all_servers" && global.loadServerSelector) global.loadServerSelector(global.servers);
    }

    function resetTab(tab) {
        if (!tab || !tab.resetable) return;
        let resetKeybinds = false;
        for (const item of items) {
            if (item.tab !== tab) continue;
            if (item.type === "keybindGroup" || item.type === "keybind") {
                resetKeybinds = true;
                for (const entry of item.keybindEntries || []) {
                    global[entry.keyId] = entry.defaultCode;
                    entry.element.textContent = "";
                }
                continue;
            }
            if (preserveOnReset.includes(item.id)) continue;
            if (item.type === "option") setValue(item, item.default === "true");
            else if (item.type === "slider") setValue(item, item.defaultValue);
            else if (item.type === "dropdown") setValue(item, item.defaultValue);
            else if (item.type === "textinput") setValue(item, item.default || "");
        }
        if (resetKeybinds) {
            localStorage.removeItem("keybinds");
            global.ingameRebind = null;
            return;
        }
        sanitizeOptionSelections();
        for (const item of items) {
            if (item.tab !== tab) continue;
            applyVisibility(item.id);
            if (!item.control) continue;
            if (item.type === "keybindGroup" || item.type === "keybind" || item.type === "reset") continue;
            if (item.type === "textinput" && (item.id === "name" || item.id === "author" || item.id === "themeCode")) continue;
            if (item.type === "dropdown" && (item.id === "theme" || item.id === "themeBorder")) continue;
            item.control.setValue(getValue(item));
        }
        if (themeUi) rebuildThemeSelect();
        loadSettings();
        applyCrosshairCursor();
        config.game.rainbowTeamColors = checked("rainbow_player_teams");
        if (global.loadServerSelector) global.loadServerSelector(global.servers);
        resizeEvent();
        panel.rebuildLayout();
    }

    const parsed = await loadMenuXml(menuUrl);
    setupMenu(parsed);
    Object.defineProperty(panel, "menu", { get: () => menuData });
    Object.assign(panel, {
        isChecked: checked,
        syncThemeFromSettings,
        getWidget: menuWidget
    });
    return panel;
}

export { setupOptionsMenu };
