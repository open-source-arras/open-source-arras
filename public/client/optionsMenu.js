import { global } from "./global.js";
import { config } from "./config.js";
import { gameDraw } from "./gameDraw.js";
import colors from "./color.json" with { type: "json" };
import { loadMenuXml } from "./menu.js";

const OPTION_KEYS = new Map([
    ["render_names", "optRenderNames"],
    ["render_chat", "optChatMessages"],
    ["render_scores", "optRenderScores"],
    ["render_health", "optRenderHealth"],
    ["render_grid", "optBackgroundGrid"],
    ["shieldbars", "separatedHealthbars"],
    ["miter_stars", "optPointy"],
    ["quadratic_stars", "optCurvyTraps"],
    ["miter", "optSharpEdges"],
    ["render_skins", "optTankSkins"],
    ["secret_options", "optSecretOptions"],
    ["hexagon_grid", "optHexaGrid"],
    ["upgrades", "optRenderUpgrades"],
    ["leaderboard", "optRenderLeaderboard"],
    ["player_bars", "optRenderPlayerBars"],
    ["minimap", "optRenderMinimap"],
    ["kill_bar", "optRenderKillbar"],
    ["extra_info", "optExtraInfo"],
    ["smooth_camera", "smoothCamera"],
    ["alpha_animations", "optFancy"],
    ["auto_max", "autoLevelUp"],
    ["incognito", "optIncognitoMode"],
    ["auto_reconnect", "optAutoReconnect"],
    ["old_ui_style", "optOldUiStyle"],
    ["player_list", "optPlayerList"],
    ["anonymous_mode", "optAnonymousMode"],
    ["stealth_mode", "optStealthMode"],
    ["spytab_mode", "optSpyTabMode"],
    ["changelog_menu", "optChangelogMenu"],
    ["rules_menu", "optRulesMenu"],
    ["hold_input", "optHoldInput"],
    ["map_overview", "optMapOverview"],
    ["crosshair", "optCrosshairCursor"],
    ["rainbow_player_teams", "optRainbowTeamColors"],
    ["copy_captures", "optCopyScreenshots"],
    ["force_aspect_ratio", "optForce169AspectRatio"],
    ["self_centered_minimap", "optSelfCenteredMinimap"],
    ["self_centered_tree", "optSelfCenteredTree"],
    ["brainrot_filter", "optBrainrotFilter"],
    ["render_old_nest", "optRenderOldNest"],
    ["wireframes", "optWireframes"],
    ["alpha_large", "optFadeLargeEntities"],
    ["all_servers", "optListAllServers"],
    ["debug_hitboxes", "optDebugHitboxes"],
    ["health_percentages", "optHealthPercent"],
    ["keyboard_display", "optKeyboardDisplay"],
    ["direct_network", "optDirectNetwork"],
    ["movement_timeout", "optMovementTimeout"],
    ["show_background_image", "optBackgroundImage"],
    ["recording_parameters", "optRecordingParameters"],
    ["3d_mode", "opt3DMode"],
    ["legacy_themes", "optLegacyThemes"],
    ["uncapped_framerate", "optUncappedFrameRate"],
    ["legacy_unscaled_spawn_panel", "optUnscaledOldSpawnPanel"]
]);

const DROPDOWN_KEYS = new Map([
    ["size", ["optUiScale", { regular: "normal" }]],
    ["censor_chat", ["optNames", { profane: "swear" }]],
    ["resolution", ["resolution"]],
    ["frame_rate", ["frame_rate"]],
    ["renderer", ["renderer"]],
    ["theme", ["optColors", { light: "normal" }]],
    ["themeBorder", ["optBorders", { light: "normal", dark: "neon", classicLight: "normal", classicDark: "dark", glass: "glass", custom: "normal" }]],
    ["recording_preset", ["recording_preset"]]
]);

const KEYBIND_KEYS = new Map([
    ["control_0", "KEY_PRIMARY"],
    ["control_0_other", "KEY_PRIMARY_MOUSE"],
    ["control_2", "KEY_SECONDARY"],
    ["control_2_other", "KEY_SECONDARY_MOUSE"],
    ["control_1", "KEY_TERTIARY"],
    ["control_1_other", "KEY_TERTIARY_MOUSE"],
    ["scope", "KEY_SCOPE"],
    ["scope_other", "KEY_SCOPE_MOUSE"],
    ["movement_up", "KEY_UP"],
    ["movement_up_other", "KEY_UP_ARROW"],
    ["movement_left", "KEY_LEFT"],
    ["movement_left_other", "KEY_LEFT_ARROW"],
    ["movement_down", "KEY_DOWN"],
    ["movement_down_other", "KEY_DOWN_ARROW"],
    ["movement_right", "KEY_RIGHT"],
    ["movement_right_other", "KEY_RIGHT_ARROW"],
    ["toggle_autofire", "KEY_AUTO_FIRE"],
    ["toggle_autospin", "KEY_AUTO_SPIN"],
    ["toggle_override", "KEY_OVERRIDE"],
    ["toggle_alternate_controls", "KEY_ALT_CONTROLS"],
    ["toggle_reverse_aim", "KEY_REVERSE_TANK"],
    ["display_class_tree", "KEY_CLASS_TREE"],
    ["event_ability", "KEY_ABILITY"],
    ["event_sandbox", "KEY_SPECIAL"],
    ["event_pause", "KEY_PAUSE"],
    ["event_self_destruct", "KEY_SELF_DESTRUCT"],
    ["upgrade_0", "KEY_UPGRADE_1"],
    ["upgrade_1", "KEY_UPGRADE_2"],
    ["upgrade_2", "KEY_UPGRADE_3"],
    ["upgrade_3", "KEY_UPGRADE_4"],
    ["upgrade_4", "KEY_UPGRADE_5"],
    ["upgrade_5", "KEY_UPGRADE_6"],
    ["upgrade_6", "KEY_UPGRADE_7"],
    ["upgrade_7", "KEY_UPGRADE_8"],
    ["upgrade_8", "KEY_UPGRADE_9"],
    ["upgrade_9", "KEY_UPGRADE_10"],
    ["upgrade_class", "KEY_UPGRADE_CLASS"],
    ["upgrade_max", "KEY_SKILL_MAX"],
    ["upgrade_quick", "KEY_SKILL_LOAD"],
    ["upgrade_save", "KEY_SKILL_SAVE"],
    ["display_debug_info", "KEY_PING"],
    ["event_level_up", "KEY_LEVEL_UP"],
    ["capture_image", "KEY_SCREENSHOT"],
    ["capture_video", "KEY_RECORD"],
    ["control_0_alt", "KEY_PRIMARY_ALT"],
    ["control_0_other_alt", "KEY_PRIMARY_MOUSE_ALT"],
    ["control_2_alt", "KEY_SECONDARY_ALT"],
    ["control_2_other_alt", "KEY_SECONDARY_MOUSE_ALT"],
    ["control_1_alt", "KEY_TERTIARY_ALT"],
    ["control_1_other_alt", "KEY_TERTIARY_MOUSE_ALT"],
    ["scope_alt", "KEY_SCOPE_ALT"],
    ["scope_other_alt", "KEY_SCOPE_MOUSE_ALT"],
    ["movement_up_alt", "KEY_UP_ALT"],
    ["movement_up_other_alt", "KEY_UP_ARROW_ALT"],
    ["movement_left_alt", "KEY_LEFT_ALT"],
    ["movement_left_other_alt", "KEY_LEFT_ARROW_ALT"],
    ["movement_down_alt", "KEY_DOWN_ALT"],
    ["movement_down_other_alt", "KEY_DOWN_ARROW_ALT"],
    ["movement_right_alt", "KEY_RIGHT_ALT"],
    ["movement_right_other_alt", "KEY_RIGHT_ARROW_ALT"]
]);

const THEMES = new Map(Object.entries(colors).map(([key, theme]) => [key, {
    key,
    name: theme.name,
    author: theme.author,
    content: theme,
    paletteSize: theme.paletteSize,
    border: theme.border,
    neon: theme.neon,
    legacy: theme.legacy
}]));

class OptionsMenu {
    constructor(panel, {
        menuUrl,
        hooks = {},
        resetDescriptions = {},
        preserveOnReset = []
    }) {
        this.panel = panel;
        this.menuUrl = menuUrl;
        this.loadSettings = hooks.loadSettings || (() => {});
        this.resizeEvent = hooks.resizeEvent || (() => {});
        this.formatKeybind = hooks.formatKeybind || (() => "");
        this.parseTheme = hooks.parseTheme || (() => null);
        this.themePaletteKeys = hooks.themePaletteKeys || [];
        this.resetDescriptions = resetDescriptions;
        this.preserveOnReset = preserveOnReset;
        this.widgets = new Map();
        this.items = [];
        this.visibilityBindings = new Map();
        this.menuData = null;
        this.themeUi = null;
        this.preChangeHandlers = new Map([
            ["brainrot_filter", () => {
                this.sanitizeOptionSelections();
                this.refreshSelectControl(this.menuWidget("censor_chat"));
            }],
            ["legacy_themes", () => {
                this.sanitizeOptionSelections();
                this.rebuildThemeSelect();
            }]
        ]);
        this.postChangeHandlers = new Map([
            ["crosshair", () => this.applyCrosshairCursor()],
            ["rainbow_player_teams", (item) => {
                config.game.rainbowTeamColors = this.getValue(item);
            }],
            ["resolution", () => this.resizeEvent()],
            ["old_ui_style", () => {
                this.panel.setPosition({
                    x: config.graphical.oldUIStyle ? 20 : 25,
                    y: config.graphical.oldUIStyle ? 69 : 75
                });
            }],
            ["show_background_image", () => this.panel.rebuildLayout()],
            ["recording_parameters", () => this.panel.rebuildLayout()],
            ["all_servers", () => {
                if (global.loadServerSelector) global.loadServerSelector(global.servers);
            }]
        ]);
    }

    normalizeThemeValue(value) {
        if (value === "light") return "normal";
        return value === "custom" || colors[value] ? value : "normal";
    }

    normalizeBorderValue(value) {
        return ["normal", "dark", "neon", "glass"].includes(value) ? value : "normal";
    }

    applyBorderSelection(value) {
        value = this.normalizeBorderValue(value);
        config.graphical.darkBorders = value === "dark" || value === "neon";
        config.graphical.neon = value === "neon" || value === "glass";
        if (gameDraw.color) {
            gameDraw.color.neon = config.graphical.neon;
            gameDraw.colorCache = {};
        }
        return value;
    }

    optChecked(name, fallback = false) {
        const value = localStorage.getItem(name + "Checked");
        return value === null ? fallback : value === "true";
    }

    setOptChecked(name, value) {
        localStorage.setItem(name + "Checked", value ? "true" : "false");
    }

    optValue(name, fallback = "") {
        const value = localStorage.getItem(name + "Value");
        return value === null || value === "" ? fallback : value;
    }

    setOptValue(name, value) {
        localStorage.setItem(name + "Value", value);
    }

    menuWidget(id) {
        return this.widgets.get(id) || null;
    }

    checked(id) {
        const item = this.menuWidget(id);
        return item && item.type === "option" ? this.getValue(item) : false;
    }

    entryValue(item, entry) {
        return item.map && item.map[entry.id] !== undefined ? item.map[entry.id] : entry.id;
    }

    entries(item) {
        return (item.entries || []).filter((entry) => !entry.hidden
            || (entry.id === "brainrot" && this.checked("brainrot_filter"))
            || (item.id === "theme" && this.checked("legacy_themes")));
    }

    getValue(item) {
        switch (item.type) {
            case "option":
                if (item.id === "neon") return config.graphical.neon;
                return this.optChecked(item.key, item.default === "true");
            case "slider": {
                if (item.id === "blend") return this.themeBlend();
                const value = parseFloat(this.optValue("strokeThickness", item.defaultValue));
                return Math.max(item.min, Math.min(item.max, isNaN(value) ? item.defaultValue : value));
            }
            case "dropdown":
                return this.optValue(item.key, item.defaultValue);
            case "textinput":
                if (item.key === "backgroundImageUrl") return localStorage.getItem("backgroundImageUrl") || "";
                return this.optValue(item.key, "");
            case "color":
                if (item.id === "blendColor") return gameDraw.color ? gameDraw.color.borderColor || gameDraw.color.black : colors.normal.black;
                return gameDraw.color && gameDraw.color[item.id] !== undefined ? gameDraw.color[item.id] : colors.normal[item.id];
            default:
                return undefined;
        }
    }

    setValue(item, value) {
        switch (item.type) {
            case "option":
                if (item.id === "neon") {
                    config.graphical.neon = value;
                    if (gameDraw.color) {
                        gameDraw.color.neon = config.graphical.neon;
                        gameDraw.colorCache = {};
                    }
                    const border = config.graphical.neon ? (config.graphical.darkBorders ? "neon" : "glass") : (config.graphical.darkBorders ? "dark" : "normal");
                    this.setOptValue("optBorders", border);
                    item.control?.setValue(value);
                    this.themeUi?.border?.setValue(border);
                    this.refreshThemeCode();
                    return;
                }
                this.setOptChecked(item.key, value);
                item.control?.setValue(value);
                break;
            case "slider":
                if (item.id === "blend") {
                    this.setThemeBlend(value);
                    item.control?.setValue(this.getValue(item));
                    return;
                }
                value = Math.max(item.min, Math.min(item.max, parseFloat(value) || 0));
                this.setOptValue("strokeThickness", value);
                config.graphical.borderChunk = value;
                item.control?.setValue(value);
                break;
            case "dropdown":
                this.setOptValue(item.key, value);
                item.control?.setValue(value);
                break;
            case "textinput":
                if (item.key === "backgroundImageUrl") {
                    localStorage.setItem("backgroundImageUrl", value);
                    config.graphical.backgroundImageUrl = value;
                } else this.setOptValue(item.key, value);
                item.control?.setValue(value);
                break;
            case "color":
                if (!gameDraw.color) return;
                if (item.id === "blendColor") gameDraw.color.borderColor = value;
                else gameDraw.color[item.id] = value;
                gameDraw.colorCache = {};
                this.markThemeCustom();
                this.refreshThemeCode();
                item.control?.setValue(value);
                break;
        }
    }

    loadPersonalThemes() {
        let list = [];
        try { list = JSON.parse(localStorage.getItem("personalThemes") || "[]"); } catch { }
        return Array.isArray(list) ? list.filter((theme) => theme && theme.content) : [];
    }

    savePersonalThemes(list) {
        try { localStorage.setItem("personalThemes", JSON.stringify(list)); } catch { }
    }

    selectedTheme() {
        if (!this.themeUi || !this.themeUi.theme) return null;
        const value = this.themeUi.theme.getValue();
        const mine = /^p(\d+)$/.exec(value);
        if (mine) return this.themeUi.personal[parseInt(mine[1], 10)] || null;
        return THEMES.get(value) || null;
    }

    selectTheme(key) {
        if (!this.themeUi || !this.themeUi.theme) return;
        const option = this.themeUi.theme.options.find((entry) => entry.value === key);
        if (option) this.themeUi.theme.setValue(option.value);
        else if (this.themeUi.theme.options.length) this.themeUi.theme.setValue(this.themeUi.theme.options[0].value);
    }

    updateThemeButton() {
        if (!this.themeUi || !this.themeUi.remove || !this.themeUi.theme) return;
        this.themeUi.remove.setLabel(this.themeUi.theme.getValue() === "custom" ? "Add" : "Remove");
    }

    rebuildThemeSelect() {
        if (!this.themeUi || !this.themeUi.theme) return;
        const control = this.themeUi.theme;
        const widget = this.menuWidget("theme");
        const list = widget ? this.entries(widget) : [];
        const options = [];
        let hasCustom = false;
        for (const entry of list) {
            if (entry.id === "custom") {
                hasCustom = true;
                continue;
            }
            const value = this.entryValue(widget, entry);
            if (colors[value]) options.push({ value, label: entry.label });
        }
        for (let i = 0; i < this.themeUi.personal.length; i++) {
            options.push({ value: "p" + i, label: this.themeUi.personal[i].name });
        }
        if (hasCustom) options.push({ value: "custom", label: "Custom" });
        control.setOptions(options);
        const previous = control.getValue();
        if (previous && options.some((entry) => entry.value === previous)) control.setValue(previous);
        else {
            const stored = this.normalizeThemeValue(this.optValue("optColors", "normal"));
            if (options.some((entry) => entry.value === stored)) control.setValue(stored);
            else if (options.length) control.setValue(options[0].value);
        }
        this.updateThemeButton();
    }

    addCustomTheme() {
        if (!this.themeUi || !gameDraw.color) return;
        const currentColor = gameDraw.color;
        const content = {};
        for (const key of this.themePaletteKeys) {
            content[key] = typeof currentColor[key] === "string" && /^#[0-9a-fA-F]{6}$/.test(currentColor[key]) ? currentColor[key] : "#000000";
        }
        this.themeUi.personal.push({
            name: this.themeUi.name?.getValue().trim() || "Custom",
            author: this.themeUi.author?.getValue().trim() || "",
            content,
            paletteSize: this.themePaletteKeys.length,
            border: typeof currentColor.border === "number" ? currentColor.border : 0.6,
            neon: currentColor.neon
        });
        this.savePersonalThemes(this.themeUi.personal);
        this.rebuildThemeSelect();
        this.themeUi.theme.setValue("p" + (this.themeUi.personal.length - 1));
        this.updateThemeButton();
    }

    markThemeCustom() {
        if (this.themeUi && this.themeUi.theme && this.themeUi.theme.getValue() !== "custom") {
            this.themeUi.theme.setValue("custom");
            this.updateThemeButton();
        }
        this.setOptValue("optColors", "custom");
    }

    applyCustomTheme() {
        const code = this.optValue("optCustom", "");
        const parsed = code ? this.parseTheme(code) : null;
        if (!parsed || !parsed.content) {
            this.syncThemeOverlay();
            return;
        }
        const themeColor = { ...colors.normal, ...parsed.content };
        themeColor.border = parsed.content.border;
        themeColor.neon = parsed.content.neon;
        gameDraw.color = themeColor;
        gameDraw.colorCache = {};
        global.currentColors = themeColor;
        this.setOptValue("optColors", "custom");
        const border = themeColor.neon ? "neon" : "normal";
        this.setOptValue("optBorders", border);
        this.applyBorderSelection(border);
        this.themeUi?.theme?.setValue("custom");
        this.themeUi?.border?.setValue(border);
        this.syncThemeOverlay(parsed.name, parsed.author);
    }

    applyTheme(theme) {
        if (!theme || !theme.content) return;
        const themeColor = { ...colors.normal, ...theme.content };
        themeColor.paletteSize = theme.paletteSize || this.themePaletteKeys.length;
        themeColor.border = typeof theme.border === "number" ? theme.border : 0.6;
        themeColor.neon = theme.neon;
        gameDraw.color = themeColor;
        gameDraw.colorCache = {};
        global.currentColors = themeColor;
        if (theme.key) this.setOptValue("optColors", theme.key);
        const border = theme.neon ? "neon" : "normal";
        this.setOptValue("optBorders", border);
        this.applyBorderSelection(border);
        if (theme.key && this.themeUi?.theme) this.themeUi.theme.setValue(theme.key);
        this.themeUi?.border?.setValue(border);
        this.syncThemeOverlay(theme.name, theme.author);
    }

    refreshThemeCode() {
        if (!this.themeUi || !gameDraw.color) return;
        const generated = this.themeCode(
            gameDraw.color,
            this.themeUi.name?.getValue() || "Custom",
            this.themeUi.author?.getValue() || ""
        );
        const codeControl = this.themeUi.code;
        if (codeControl && !codeControl.isInputFocused()) {
            codeControl.setValue(generated);
        }
        this.setOptValue("optCustom", generated);
    }

    syncThemeOverlay(name, author) {
        if (!this.themeUi || !gameDraw.color) return;
        const currentColor = gameDraw.color;
        for (const [key, control] of this.themeUi.colors) {
            const value = key === "blendColor" ? currentColor.borderColor || currentColor.black : currentColor[key];
            if (typeof value === "string" && /^#/.test(value)) control.setValue(value);
        }
        if (name === undefined) {
            const theme = this.selectedTheme();
            name = theme ? theme.name : this.themeUi.name?.getValue();
            author = theme ? theme.author : this.themeUi.author?.getValue();
        }
        if (this.themeUi.name && !this.themeUi.name.isInputFocused()) {
            this.themeUi.name.setValue(name || "");
        }
        if (this.themeUi.author && !this.themeUi.author.isInputFocused()) {
            this.themeUi.author.setValue(author || "");
        }
        const border = this.normalizeBorderValue(this.optValue("optBorders", "normal"));
        this.themeUi.border?.setValue(border);
        this.updateThemeButton();
        this.refreshThemeCode();
    }

    syncThemeFromSettings() {
        if (!this.themeUi || !this.themeUi.theme) return;
        const themeKey = this.optValue("optColors", "normal");
        if (themeKey === "custom") this.themeUi.theme.setValue("custom");
        else this.selectTheme(themeKey);
        this.syncThemeOverlay();
    }

    handleThemeSelect(value) {
        this.updateThemeButton();
        if (value === "custom") {
            this.setOptValue("optColors", "custom");
            this.applyCustomTheme();
            return;
        }
        const theme = this.selectedTheme();
        if (theme) this.applyTheme(theme);
    }

    handleBorderSelect(value) {
        value = this.normalizeBorderValue(value);
        this.themeUi?.border?.setValue(value);
        this.setOptValue("optBorders", value);
        this.applyBorderSelection(value);
        this.refreshThemeCode();
    }

    handleCodeChange(value) {
        const parsed = this.parseTheme(value);
        if (!parsed || !parsed.content) return;
        this.setOptValue("optCustom", value);
        this.setOptValue("optColors", "custom");
        const themeColor = { ...colors.normal, ...parsed.content };
        themeColor.border = parsed.content.border;
        themeColor.neon = parsed.content.neon;
        gameDraw.color = themeColor;
        gameDraw.colorCache = {};
        global.currentColors = themeColor;
        const border = themeColor.neon ? "neon" : "normal";
        this.setOptValue("optBorders", border);
        this.applyBorderSelection(border);
        this.themeUi?.border?.setValue(border);
        this.themeUi?.theme?.setValue("custom");
        this.syncThemeOverlay(parsed.name, parsed.author);
    }

    handleRemoveTheme() {
        if (!this.themeUi || !this.themeUi.theme) return;
        const control = this.themeUi.theme;
        if (control.getValue() === "custom") {
            this.addCustomTheme();
            return;
        }
        const mine = /^p(\d+)$/.exec(control.getValue());
        if (mine) {
            this.themeUi.personal.splice(parseInt(mine[1], 10), 1);
            this.savePersonalThemes(this.themeUi.personal);
            this.rebuildThemeSelect();
            if (control.options.length) control.setValue(control.options[0].value);
        }
        const theme = this.selectedTheme();
        if (theme) this.applyTheme(theme);
        else if (control.getValue() === "custom") this.applyCustomTheme();
        else {
            gameDraw.color = colors.normal;
            gameDraw.colorCache = {};
            global.currentColors = gameDraw.color;
            this.setOptValue("optColors", "normal");
            this.syncThemeOverlay();
        }
    }

    themeCode(palette, name, author) {
        const bytes = [0x6a, 0xba, 0xda, 0xb3, 0xf0, 1];
        const push = (str) => { bytes.push(str.length); for (const c of str) bytes.push(c.charCodeAt(0)); };
        push(name || "");
        push(author || "");
        bytes.push(this.themePaletteKeys.length);
        for (const key of this.themePaletteKeys) {
            const colorValue = parseInt((palette[key] || "#000000").slice(1), 16);
            bytes.push((colorValue >> 16) & 0xff, (colorValue >> 8) & 0xff, colorValue & 0xff);
        }
        const special = [palette.borderColor || palette.black || "#484848"];
        bytes.push(special.length);
        for (const hex of special) {
            const colorValue = parseInt(hex.slice(1), 16);
            bytes.push((colorValue >> 16) & 0xff, (colorValue >> 8) & 0xff, colorValue & 0xff);
        }
        const blend = typeof palette.border === "number" ? palette.border : 0.65;
        bytes.push(blend >= 1 ? 255 : blend <= 0 ? 0 : Math.floor(blend * 0x100));
        bytes.push(palette.neon ? 1 : 0);
        let bin = "";
        for (const b of bytes) bin += String.fromCharCode(b);
        return btoa(bin).replace(/=+$/, "");
    }

    themeBlend() {
        const color = gameDraw.color;
        if (!color) return 0.65;
        if (typeof color.border !== "number") color.border = 0.65;
        return Math.max(0, Math.min(1, color.border));
    }

    setThemeBlend(t) {
        if (!gameDraw.color) return;
        gameDraw.color.border = Math.max(0, Math.min(1, t));
        gameDraw.colorCache = {};
        this.markThemeCustom();
        this.refreshThemeCode();
    }

    applyCrosshairCursor() {
        const enabled = localStorage.getItem("optCrosshairCursorChecked") === "true";
        document.body.classList.toggle("crosshair-cursor", enabled);
    }

    applyVisibility(id) {
        const list = this.visibilityBindings.get(id);
        if (!list) return;
        for (const apply of list) apply();
    }

    bindVisibility(sourceId, apply) {
        if (!this.visibilityBindings.has(sourceId)) this.visibilityBindings.set(sourceId, []);
        this.visibilityBindings.get(sourceId).push(apply);
        apply();
    }

    refreshSelectControl(item) {
        const control = item && item.control;
        if (!control || control.kind !== "select") return;
        if (item.id === "theme") {
            this.rebuildThemeSelect();
            return;
        }
        const options = this.entries(item).map((entry) => ({ value: this.entryValue(item, entry), label: entry.label }));
        control.setOptions(options);
        const value = this.getValue(item);
        if (options.some((entry) => entry.value === value)) control.setValue(value);
        else if (options.length) this.setValue(item, options[0].value);
    }

    createControlForItem(item, section) {
        const creator = CONTROL_CREATORS.get(item.type);
        return creator ? creator(this, item, section) : null;
    }

    createCheckboxControl(item, section) {
        return section.addCheckbox({
            label: item.label,
            description: item.desc,
            value: this.getValue(item),
            disabled: item.placeholder,
            onChange: (value) => {
                this.setValue(item, value);
                this.applyVisibility(item.id);
                this.optionChanged(item);
            }
        });
    }

    createSliderControl(item, section) {
        return section.addSlider({
            label: item.label,
            description: item.desc,
            value: this.getValue(item),
            min: item.min,
            max: item.max,
            onChange: (value) => this.setValue(item, value)
        });
    }

    createSelectControl(item, section) {
        switch (item.id) {
            case "theme": {
                const control = section.addSelect({
                    value: this.getValue(item),
                    options: [],
                    onChange: (value) => this.handleThemeSelect(value)
                });
                this.themeUi.theme = control;
                return control;
            }
            case "themeBorder": {
                const options = this.entries(item).map((entry) => ({ value: this.entryValue(item, entry), label: entry.label }));
                const control = section.addSelect({
                    value: this.normalizeBorderValue(this.getValue(item)),
                    options,
                    onChange: (value) => this.handleBorderSelect(value)
                });
                this.themeUi.border = control;
                return control;
            }
            default: {
                const options = this.entries(item).map((entry) => ({ value: this.entryValue(item, entry), label: entry.label }));
                return section.addSelect({
                    value: this.getValue(item),
                    options,
                    onChange: (value) => {
                        this.setValue(item, value);
                        this.optionChanged(item);
                    }
                });
            }
        }
    }

    createTextInputControl(item, section) {
        switch (item.id) {
            case "background_image":
                return section.addTextInput({
                    placeholder: item.label || "",
                    value: this.getValue(item),
                    onChange: (value) => this.setValue(item, value)
                });
            case "name": {
                const control = section.addTextInput({
                    placeholder: "Theme Name",
                    value: "",
                    onChange: () => {
                        this.markThemeCustom();
                        this.refreshThemeCode();
                    }
                });
                this.themeUi.name = control;
                return control;
            }
            case "author": {
                const control = section.addTextInput({
                    placeholder: "Author",
                    value: "",
                    onChange: () => {
                        this.markThemeCustom();
                        this.refreshThemeCode();
                    }
                });
                this.themeUi.author = control;
                return control;
            }
            case "themeCode": {
                const control = section.addTextInput({
                    placeholder: item.label || "",
                    value: "",
                    changeOnly: true,
                    onChange: (value) => this.handleCodeChange(value),
                    fullWidth: true
                });
                this.themeUi.code = control;
                this.themeUi.remove = section.addButton({
                    label: "Remove",
                    onClick: () => this.handleRemoveTheme()
                });
                return control;
            }
            default:
                return section.addTextInput({
                    placeholder: item.label || "",
                    value: this.getValue(item),
                    disabled: item.placeholder,
                    onChange: (value) => this.setValue(item, value)
                });
        }
    }

    createColorControl(item, section) {
        const control = section.addColor({
            label: item.label,
            description: item.desc,
            value: this.getValue(item),
            onChange: (value) => this.setValue(item, value)
        });
        this.themeUi.colors.set(item.id, control);
        return control;
    }

    createButtonControl(item, section) {
        return section.addButton({
            label: item.label,
            description: item.desc,
            onClick: () => this.resetTab(item.tab)
        });
    }

    createKeybindControl(item, section) {
        const entries = (item.keybindEntries || []).map((entry) => ({
            ...entry,
            getDisplay: () => this.formatKeybind(entry.keyId)
        }));
        return section.addKeybind({
            label: item.label,
            description: item.desc,
            entries
        });
    }

    setupMenu(data) {
        this.menuData = data;
        this.items.length = 0;
        this.widgets.clear();
        this.visibilityBindings.clear();
        this.themeUi = {
            personal: this.loadPersonalThemes(),
            colors: new Map()
        };
        this.prepareItems();
        this.initializeDefaults();
        this.setupKeybinds();
        this.applyInitialSettings();
        this.buildTabs();
        this.bindVisibilityRules();
        this.initializeControls();
        this.panel.rebuildLayout();
    }

    prepareItems() {
        this.keybindTargets = [];
        for (let tabIndex = 0; tabIndex < this.menuData.tabs.length; tabIndex++) {
            const tab = this.menuData.tabs[tabIndex];
            tab.index = tabIndex;
            this.addResetSection(tab);
            for (const section of tab.sections) this.prepareSection(section, tab);
        }
    }

    addResetSection(tab) {
        if (!tab.resetable) return;
        const resetItem = {
            type: "reset",
            label: "Reset Tab to Default",
            desc: this.resetDescriptions[tab.name] || "Reset all options on this tab to their defaults."
        };
        tab.sections.push({
            name: "Reset",
            hidden: false,
            width: 1,
            items: [resetItem]
        });
    }

    prepareSection(section, tab) {
        for (const item of section.items) this.prepareItem(item, tab);
    }

    prepareItem(item, tab) {
        item.tab = tab;
        this.items.push(item);
        switch (item.type) {
            case "option":
                item.key = OPTION_KEYS.get(item.id) || item.id;
                break;
            case "dropdown": {
                const configEntry = DROPDOWN_KEYS.get(item.id);
                item.key = configEntry ? configEntry[0] : item.id;
                item.map = configEntry && configEntry[1] ? configEntry[1] : {};
                const fallback = item.entries.find((entry) => entry.id === item.default) || item.entries.find((entry) => !entry.hidden) || item.entries[0];
                item.defaultValue = fallback ? this.entryValue(item, fallback) : "";
                break;
            }
            case "slider":
                item.min = item.id === "blend" ? 0 : 0.7;
                item.max = item.id === "blend" ? 1 : 6;
                item.defaultValue = parseFloat(item.default) || (item.id === "blend" ? 0.6 : 1);
                break;
            case "textinput":
                item.key = item.id === "background_image" ? "backgroundImageUrl" : item.id;
                item.fullWidth = item.id === "themeCode";
                break;
        }
        if (item.id) this.widgets.set(item.id, item);
        switch (item.type) {
            case "keybindGroup":
                for (const child of item.keybinds) {
                    const keyId = KEYBIND_KEYS.get(child.id);
                    if (keyId) this.keybindTargets.push({ item: child, group: item, keyId });
                }
                break;
            case "keybind": {
                const keyId = KEYBIND_KEYS.get(item.id);
                if (keyId) this.keybindTargets.push({ item, keyId });
                break;
            }
        }
    }

    initializeDefaults() {
        this.migrateOptionValues();
        for (const item of this.items) {
            switch (item.type) {
                case "option":
                    if (item.id !== "neon" && localStorage.getItem(item.key + "Checked") === null) {
                        this.setOptChecked(item.key, item.default === "true");
                    }
                    break;
                case "slider":
                    if (item.id !== "blend" && localStorage.getItem("strokeThicknessValue") === null) {
                        this.setOptValue("strokeThickness", item.defaultValue);
                    }
                    break;
                case "dropdown":
                    if (localStorage.getItem(item.key + "Value") === null) this.setOptValue(item.key, item.defaultValue);
                    break;
            }
        }
        for (const item of this.items) {
            if (item.type === "keybindGroup" || item.type === "keybind") item.keybindEntries = [];
        }
    }

    setupKeybinds() {
        let storedBinds = {};
        try {
            storedBinds = JSON.parse(localStorage.getItem("keybinds") || "{}");
        } catch {
            storedBinds = {};
        }
        for (const target of this.keybindTargets) {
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
    }

    applyInitialSettings() {
        const thickness = this.menuWidget("border_thickness");
        if (thickness) config.graphical.borderChunk = this.getValue(thickness);
        this.sanitizeOptionSelections();
        this.applyCrosshairCursor();
    }

    buildTabs() {
        for (const tab of this.menuData.tabs) {
            const uiTab = this.panel.addTab(tab.name);
            uiTab.setVisible(!tab.hidden);
            tab.uiTab = uiTab;
            for (const section of tab.sections) {
                const uiSection = uiTab.addSection(section.name, { columns: section.width || 2 });
                uiSection.setVisible(!section.hidden);
                section.uiSection = uiSection;
                for (const item of section.items) {
                    const control = this.createControlForItem(item, uiSection);
                    if (control && item.fullWidth) control.fullWidth = true;
                    item.control = control;
                }
            }
        }
    }

    bindVisibilityRules() {
        for (const tab of this.menuData.tabs) {
            if (tab.showIf) {
                const source = this.menuWidget(tab.showIf);
                this.bindVisibility(tab.showIf, () => {
                    if (source && source.control) tab.uiTab.setVisible(!tab.hidden || source.control.getValue());
                });
            }
            for (const section of tab.sections) {
                if (section.showIf) {
                    const source = this.menuWidget(section.showIf);
                    this.bindVisibility(section.showIf, () => {
                        if (source && source.control) section.uiSection.setVisible(!section.hidden || source.control.getValue());
                    });
                }
                for (const item of section.items) {
                    if (!item.control) continue;
                    if (item.showIf) {
                        const source = this.menuWidget(item.showIf);
                        this.bindVisibility(item.showIf, () => {
                            if (source && source.control) item.control.setVisible(!item.hidden && source.control.getValue());
                        });
                    } else if (item.hidden) {
                        item.control.setVisible(false);
                    }
                }
            }
        }
    }

    initializeControls() {
        for (const item of this.items) {
            if (item.type === "dropdown") this.refreshSelectControl(item);
        }
        this.applyVisibility("show_background_image");
        this.applyVisibility("recording_parameters");
        this.applyVisibility("secret_options");
        this.applyVisibility("brainrot_filter");
        this.applyVisibility("legacy_themes");
    }

    migrateOptionValues() {
        if (localStorage.getItem("resolutionValue") === null && localStorage.getItem("optLowResolutionChecked") === "true") {
            this.setOptValue("resolution", "1/2");
        }
        if (localStorage.getItem("rendererValue") === null && localStorage.getItem("optCanvasValue") !== null) {
            const canvasMap = new Map([
                ["high", "gl-high"],
                ["mid", "gl-high"],
                ["low", "gl-low"],
                ["canvas", "2d-high"],
                ["software", "2d-high"]
            ]);
            this.setOptValue("renderer", canvasMap.get(localStorage.getItem("optCanvasValue")) || "auto");
        }
    }

    sanitizeOptionSelections() {
        for (const item of this.items) {
            if (item.type !== "dropdown") continue;
            const list = this.entries(item);
            if (!list.length) continue;
            const value = this.getValue(item);
            if (!list.some((entry) => this.entryValue(item, entry) === value)) {
                const fallback = list.find((entry) => entry.id === item.default) || list[0];
                this.setValue(item, this.entryValue(item, fallback));
            }
        }
    }

    optionChanged(item) {
        if (!item || item.placeholder || item.id === "neon" || item.id === "blend") return;
        if (item.id === "secret_options") {
            this.panel.rebuildLayout();
            return;
        }
        this.preChangeHandlers.get(item.id)?.(item);
        this.loadSettings();
        this.postChangeHandlers.get(item.id)?.(item);
    }

    resetTab(tab) {
        if (!tab || !tab.resetable) return;
        let resetKeybinds = false;
        for (const item of this.items) {
            if (item.tab !== tab) continue;
            if (item.type === "keybindGroup" || item.type === "keybind") {
                resetKeybinds = true;
                for (const entry of item.keybindEntries || []) {
                    global[entry.keyId] = entry.defaultCode;
                    entry.element.textContent = "";
                }
                continue;
            }
            if (this.preserveOnReset.includes(item.id)) continue;
            switch (item.type) {
                case "option":
                    this.setValue(item, item.default === "true");
                    break;
                case "slider":
                case "dropdown":
                    this.setValue(item, item.defaultValue);
                    break;
                case "textinput":
                    this.setValue(item, item.default || "");
                    break;
            }
        }
        if (resetKeybinds) {
            localStorage.removeItem("keybinds");
            global.ingameRebind = null;
            return;
        }
        this.sanitizeOptionSelections();
        for (const item of this.items) {
            if (item.tab !== tab) continue;
            this.applyVisibility(item.id);
            if (!item.control) continue;
            switch (item.type) {
                case "keybindGroup":
                case "keybind":
                case "reset":
                    break;
                case "textinput":
                    if (item.id === "name" || item.id === "author" || item.id === "themeCode") break;
                    item.control.setValue(this.getValue(item));
                    break;
                case "dropdown":
                    if (item.id === "theme" || item.id === "themeBorder") break;
                    item.control.setValue(this.getValue(item));
                    break;
                default:
                    item.control.setValue(this.getValue(item));
                    break;
            }
        }
        if (this.themeUi) this.rebuildThemeSelect();
        this.loadSettings();
        this.applyCrosshairCursor();
        config.game.rainbowTeamColors = this.checked("rainbow_player_teams");
        if (global.loadServerSelector) global.loadServerSelector(global.servers);
        this.resizeEvent();
        this.panel.rebuildLayout();
    }
    async load() {
        const parsed = await loadMenuXml(this.menuUrl);
        this.setupMenu(parsed);
        this.panel.menu = this.menuData;
        this.panel.isChecked = this.checked.bind(this);
        this.panel.syncThemeFromSettings = this.syncThemeFromSettings.bind(this);
        this.panel.getWidget = this.menuWidget.bind(this);
        return this.panel;
    }
}

const CONTROL_CREATORS = new Map([
    ["option", (menu, item, section) => menu.createCheckboxControl(item, section)],
    ["slider", (menu, item, section) => menu.createSliderControl(item, section)],
    ["dropdown", (menu, item, section) => menu.createSelectControl(item, section)],
    ["textinput", (menu, item, section) => menu.createTextInputControl(item, section)],
    ["color", (menu, item, section) => menu.createColorControl(item, section)],
    ["reset", (menu, item, section) => menu.createButtonControl(item, section)],
    ["keybindGroup", (menu, item, section) => menu.createKeybindControl(item, section)],
    ["keybind", (menu, item, section) => menu.createKeybindControl(item, section)]
]);

export async function setupOptionsMenu(panel, options) {
    const menu = new OptionsMenu(panel, options);
    await menu.load();
    return panel;
}
