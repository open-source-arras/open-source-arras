import { global, Region, Clickable } from "./global.js";
import { config } from "./config.js";
import { gameDraw } from "./gameDraw.js";
import {
    Smoothbar,
    getContext,
    getPalette,
    measureText,
    drawText,
    drawGuiRect,
    drawGuiCloseButton,
    drawTooltip
} from "./ui.js";

const DEFAULT_LAYOUT = {
    width: 460,
    padding: 20,
    columnGap: 15,
    titleTop: 30,
    titleGap: 15,
    rowPitch: 40,
    rowHeight: 28,
    bottomPadding: 20,
    checkbox: 25,
    swatch: 28,
    badge: 28,
    controlHeight: 28,
    sliderWidth: 150,
    dropdownWidth: 202.5,
    removeWidth: 98,
    codeGap: 11,
    tabBar: {
        left: 50,
        gap: 15,
        height: 50
    }
};

const SWITCH_BUTTON_LAUNCHER = 0;
const SWITCH_BUTTON_CLOSE = 1;
const SWITCH_BUTTON_COUNT = 2;
const INPUT_STYLE = `
    position: fixed;
    box-sizing: border-box;
    margin: 0;
    border: 3px solid #484848;
    border-radius: 0;
    outline: none;
    background: #ffffff;
    color: #000000;
    text-align: left;
    font: 14px Ubuntu, sans-serif;
    padding: 0 7px;
    z-index: 20;
    display: none;
`;
const COLOR_INPUT_STYLE = `
    position: fixed;
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0;
    opacity: 0;
    cursor: pointer;
    z-index: 20;
    display: none;
`;

function readFlag(element, name) {
    return element.getAttribute(name) === "true";
}

function parseMenuControl(element) {
    const type = element.tagName;
    const item = {
        type,
        id: element.getAttribute("id"),
        label: (element.textContent || "").trim(),
        desc: element.getAttribute("desc") || "",
        hidden: readFlag(element, "hidden"),
        showIf: element.getAttribute("showIf") || null,
        placeholder: readFlag(element, "placeholder")
    };
    const def = element.getAttribute("default");
    if (def !== null) item.default = def;
    switch (type) {
        case "keybindGroup":
            item.label = element.getAttribute("name") || "";
            item.keybinds = Array.from(element.children).filter((child) => child.tagName === "keybind").map((child) => {
                const key = {
                    type: "keybind",
                    id: child.getAttribute("id"),
                    desc: child.getAttribute("desc") || "",
                    hidden: readFlag(child, "hidden")
                };
                const value = child.getAttribute("default");
                if (value !== null) key.default = value;
                return key;
            });
            break;
        case "dropdown":
            item.entries = Array.from(element.children).filter((child) => child.tagName === "entry").map((child) => ({
                id: child.getAttribute("id"),
                label: (child.textContent || "").trim(),
                hidden: readFlag(child, "hidden")
            }));
            break;
    }
    return item;
}

function parseMenuXml(text, parseControl = parseMenuControl) {
    const document = new DOMParser().parseFromString(text, "application/xml");
    const root = document.documentElement;
    if (document.querySelector("parsererror") || !root || root.tagName !== "menu") {
        throw new Error("Unable to parse menu XML");
    }
    return {
        name: root.getAttribute("name") || "",
        attributes: Object.fromEntries(Array.from(root.attributes).map((attribute) => [attribute.name, attribute.value])),
        tabs: Array.from(root.children).filter((child) => child.tagName === "tab").map((tab) => ({
            name: tab.getAttribute("name") || "",
            hidden: readFlag(tab, "hidden"),
            showIf: tab.getAttribute("showIf") || null,
            resetable: readFlag(tab, "resetable"),
            sections: Array.from(tab.children).filter((child) => child.tagName === "section").map((section) => {
                const width = section.getAttribute("width");
                return {
                    name: section.getAttribute("name") || "",
                    hidden: readFlag(section, "hidden"),
                    showIf: section.getAttribute("showIf") || null,
                    width: width === null ? null : Number(width),
                    items: Array.from(section.children)
                        .filter((child) => ["option", "slider", "dropdown", "textinput", "color", "keybindGroup", "keybind"].includes(child.tagName))
                        .map(parseControl)
                };
            })
        }))
    };
}

function loadMenuXml(url, parseControl = parseMenuControl) {
    return fetch(url).then((response) => {
        if (!response.ok) throw new Error(`Unable to load menu XML: ${response.status}`);
        return response.text();
    }).then((text) => parseMenuXml(text, parseControl));
}

class ScrollArea {
    constructor({ smoothbar, speed = 0.8 } = {}) {
        this.smoothbar = smoothbar;
        this.target = 0;
        this.max = 0;
        this.contentHeight = 0;
        this.viewportHeight = 0;
        this.speed = speed;
        this.capture = null;
        this.wheelHandler = null;
    }

    setMetrics(contentHeight, viewportHeight) {
        this.contentHeight = contentHeight;
        this.viewportHeight = viewportHeight;
        this.max = Math.max(0, contentHeight - viewportHeight);
        this.setTarget(this.target);
        return this.max;
    }

    setTarget(value) {
        this.target = Math.max(0, Math.min(this.max, value));
    }

    scrollBy(delta) {
        this.setTarget(this.target + delta * this.speed);
    }

    reset() {
        this.target = 0;
    }

    attach(capture) {
        this.capture = capture;
        if (this.wheelHandler) return;
        this.wheelHandler = (event) => {
            if (this.capture && !this.capture(event)) return;
            this.scrollBy(event.deltaY);
        };
        window.addEventListener("wheel", this.wheelHandler, { passive: true });
    }

    detach() {
        if (!this.wheelHandler) return;
        window.removeEventListener("wheel", this.wheelHandler);
        this.wheelHandler = null;
        this.capture = null;
    }

    update() {
        this.smoothbar.set(this.target);
        return this.smoothbar.get();
    }
}

class MenuView {
    constructor({
        menu,
        panel,
        panelX,
        panelY,
        panelWidth,
        panelHeight,
        contentX,
        contentY,
        contentWidth,
        clickableRatio,
        mpos,
        interactive,
        activeTab,
        visibleTabs,
        scrollY,
        ratio
    }) {
        this.menu = menu;
        this.panel = panel;
        this.panelX = panelX;
        this.panelY = panelY;
        this.panelWidth = panelWidth;
        this.panelHeight = panelHeight;
        this.contentX = contentX;
        this.contentY = contentY;
        this.contentWidth = contentWidth;
        this.clickableRatio = clickableRatio;
        this.mpos = mpos;
        this.interactive = interactive;
        this.activeTab = activeTab;
        this.visibleTabs = visibleTabs;
        this.scrollY = scrollY;
        this.ratio = ratio;
    }
}

class MenuElement {
    constructor(menu, props = {}) {
        this.menu = menu;
        this.visible = props.visible !== false;
    }

    setVisible(visible) {
        this.visible = visible;
        this.menu.invalidateLayout();
        return this;
    }
}

class Control extends MenuElement {
    constructor(menu, props = {}) {
        super(menu, props);
        this.label = props.label || "";
        this.description = props.description || "";
        this.disabled = props.disabled ?? false;
    }

    setLabel(label) {
        if (this.label === label) return this;
        this.label = label;
        this.menu.invalidateLayout();
        return this;
    }

    setDescription(description) {
        this.description = description;
        return this;
    }
}

class ValueControl extends Control {
    constructor(menu, kind, props = {}) {
        super(menu, props);
        this.kind = kind;
        this.value = props.value;
        this.onChange = props.onChange || null;
    }

    getValue() {
        return this.value;
    }

    setValue(value) {
        this.value = value;
        return this;
    }

    emitChange(value) {
        this.onChange?.(value, this);
    }
}

class CheckboxControl extends ValueControl {
    constructor(menu, props = {}) {
        super(menu, "checkbox", props);
    }
}

class SliderControl extends ValueControl {
    #sliderBounds = null;

    constructor(menu, props = {}) {
        super(menu, "slider", props);
        this.min = props.min ?? 0;
        this.max = props.max ?? 1;
    }

    setValue(value) {
        super.setValue(Math.max(this.min, Math.min(this.max, parseFloat(value) || 0)));
        return this;
    }

    getSliderBounds() {
        return this.#sliderBounds;
    }

    setSliderBounds(bounds) {
        this.#sliderBounds = bounds;
    }
}

class SelectControl extends ValueControl {
    constructor(menu, props = {}) {
        super(menu, "select", props);
        this.options = props.options || [];
        this.optionService = null;
    }

    setOptions(options) {
        this.options = options || [];
        return this;
    }
}

class TextInputControl extends ValueControl {
    #input = null;

    constructor(menu, props = {}) {
        super(menu, "textInput", props);
        this.placeholder = props.placeholder || "";
        this.changeOnly = props.changeOnly ?? false;
    }

    setValue(value) {
        super.setValue(value);
        if (this.#input && document.activeElement !== this.#input) this.#input.value = value ?? "";
        return this;
    }

    getInput() {
        return this.#input;
    }

    setInput(input) {
        this.#input = input;
    }

    isInputFocused() {
        return this.#input !== null && document.activeElement === this.#input;
    }
}

class ColorControl extends ValueControl {
    #colorInput = null;

    constructor(menu, props = {}) {
        super(menu, "color", props);
    }

    setValue(value) {
        super.setValue(value);
        if (this.#colorInput && typeof value === "string" && this.#colorInput.value.toLowerCase() !== value.toLowerCase()) {
            this.#colorInput.value = value;
        }
        return this;
    }

    getColorInput() {
        return this.#colorInput;
    }

    setColorInput(input) {
        this.#colorInput = input;
    }
}

class ButtonControl extends Control {
    constructor(menu, props = {}) {
        super(menu, props);
        this.kind = "button";
        this.onClick = props.onClick || null;
    }
}

class KeybindControl extends Control {
    constructor(menu, props = {}) {
        super(menu, props);
        this.kind = "keybind";
        this.entries = props.entries || [];
    }
}

class Section extends MenuElement {
    constructor(menu, tab, name, { columns = 2, visible = true } = {}) {
        super(menu, { visible });
        this.tab = tab;
        this.name = name;
        this.width = columns;
        this.items = [];
    }

    add(control) {
        control.tab = this.tab;
        control.section = this;
        this.items.push(control);
        this.menu.invalidateLayout();
        return control;
    }

    addCheckbox(props) {
        return this.add(new CheckboxControl(this.menu, props));
    }

    addSlider(props) {
        return this.add(new SliderControl(this.menu, props));
    }

    addSelect(props) {
        return this.add(new SelectControl(this.menu, props));
    }

    addTextInput(props) {
        return this.add(new TextInputControl(this.menu, props));
    }

    addColor(props) {
        return this.add(new ColorControl(this.menu, props));
    }

    addKeybind(props) {
        return this.add(new KeybindControl(this.menu, props));
    }

    addButton(props) {
        return this.add(new ButtonControl(this.menu, props));
    }
}

class Tab extends MenuElement {
    constructor(menu, name) {
        super(menu, { visible: true });
        this.name = name;
        this.sections = [];
    }

    addSection(name, options) {
        const section = new Section(this.menu, this, name, options);
        this.sections.push(section);
        this.menu.invalidateLayout();
        return section;
    }
}

class Menu {
    constructor({ name = "Menu", position = { x: 0, y: 0 }, background = null } = {}) {
        this.name = name;
        this.position = { x: position.x ?? 0, y: position.y ?? 0 };
        this.background = background;
        this.layout = {
            ...DEFAULT_LAYOUT,
            tabBar: { ...DEFAULT_LAYOUT.tabBar }
        };
        this.tabs = [];
        this.tabHeights = [];
        this.activeIndex = 0;
        this.view = null;
        this.isOpened = false;
        this.visible = true;
        this.layoutDirty = true;
        this.switchMenuButton = Smoothbar(0, 2, 3, 0.08, true);
        this.launcherProgress = Smoothbar(0, 2, 0.1, 0.08, true);
        this.mainMenu = Smoothbar(-500, 2, 3, 0.08, true);
        this.tabOffset = Smoothbar(0, 2, 3, 0.08, true);
        this.heightAnim = Smoothbar(770, 2, 3, 0.08, true);
        this.switchButton = Region(SWITCH_BUTTON_COUNT);
        this.tabClickables = Region(0);
        this.toggleBoxes = Region(0);
        this.hoverBoxes = Region(0);
        this.optionBoxes = Region(0);
        this.mainMenuIdle = new Clickable();
        this.inputs = [];
        this.currentOptionMenu = false;
        this.sliderMoving = null;
        this.keybindRects = null;
        this.scroll = new ScrollArea({
            smoothbar: Smoothbar(0, 2, 3, 0.05, true)
        });
    }

    get activeTab() {
        return this.tabs[this.activeIndex] || null;
    }

    get isOpen() {
        return this.isOpened;
    }

    get isVisible() {
        return this.visible;
    }

    setOpen(open) {
        if (open) this.open();
        else this.close();
        return this;
    }

    setVisible(visible) {
        this.visible = visible;
        if (!this.visible) {
            this.hideInputs();
            this.switchButton.hide();
            this.tabClickables.hide();
            this.toggleBoxes.hide();
            this.hoverBoxes.hide();
            this.optionBoxes.hide();
            this.scroll.detach();
        }
        return this;
    }

    setPosition(position) {
        this.position = { x: position.x ?? this.position.x, y: position.y ?? this.position.y };
        return this;
    }

    open() {
        this.switchMenuButton.set(-40);
        this.mainMenu.set(25);
        this.isOpened = true;
        const startMenuWrapper = document.getElementById("startMenuWrapper");
        if (startMenuWrapper) startMenuWrapper.style.left = config.graphical.oldUIStyle ? "350px" : "354px";
    }

    close() {
        global.ingameRebind = null;
        this.switchMenuButton.set(0);
        this.mainMenu.set(-500);
        this.isOpened = false;
        const startMenuWrapper = document.getElementById("startMenuWrapper");
        if (startMenuWrapper) startMenuWrapper.style.left = "0px";
        this.closeOpenDropdown();
        this.sliderMoving = null;
        this.keybindRects = null;
        this.scroll.reset();
        this.scroll.detach();
        this.switchButton.hide();
        this.tabClickables.hide();
        this.toggleBoxes.hide();
        this.hoverBoxes.hide();
        this.optionBoxes.hide();
        this.hideInputs();
    }

    addTab(name) {
        const tab = new Tab(this, name);
        this.tabs.push(tab);
        this.invalidateLayout();
        return tab;
    }

    removeTab(tabOrName) {
        const index = typeof tabOrName === "string"
            ? this.tabs.findIndex((tab) => tab.name === tabOrName)
            : this.tabs.indexOf(tabOrName);
        if (index === -1) return false;
        this.tabs.splice(index, 1);
        this.invalidateLayout();
        this.ensureActiveTab();
        return true;
    }

    getTab(name) {
        return this.tabs.find((tab) => tab.name === name) || null;
    }

    visibleTabs() {
        return this.tabs.filter((tab) => tab.visible);
    }

    invalidateLayout() {
        this.layoutDirty = true;
    }

    ensureLayout() {
        if (this.layoutDirty) this.rebuildLayout();
    }

    tabPosition(index) {
        const position = this.visibleTabs().findIndex((tab) => tab.index === index);
        return position === -1 ? 0 : position;
    }

    resetInteraction() {
        this.closeOpenDropdown();
        this.sliderMoving = null;
        this.keybindRects = null;
        this.toggleBoxes.hide();
        this.hoverBoxes.hide();
        this.optionBoxes.hide();
    }

    setActiveTab(index, { resetScroll = true } = {}) {
        this.ensureLayout();
        if (!this.tabs[index] || !this.tabs[index].visible) return;
        this.activeIndex = index;
        this.tabOffset.set(this.tabPosition(index));
        if (resetScroll) this.scroll.reset();
        this.heightAnim.set(this.tabHeights[index] || 0);
        this.resetInteraction();
    }

    ensureActiveTab() {
        const tabs = this.visibleTabs();
        if (tabs.some((tab) => tab.index === this.activeIndex)) return;
        const target = tabs.length ? tabs[0].index : 0;
        this.activeIndex = target;
        this.tabOffset.set(this.tabPosition(target));
        this.scroll.reset();
        this.heightAnim.set(this.tabHeights[target] || 0);
        this.resetInteraction();
    }

    prepareControl(control) {
        if (control.kind === "select" && !control.optionService) {
            control.optionService = {
                opened: false,
                selected: "",
                visible: false,
                canClick: false,
                canClickSwitch: false,
                smoothbar: Smoothbar(0, 2, 3, 0.07, true),
                x: 0,
                y: 0
            };
        }
        if (control.description && control.kind !== "keybind" && !control.tooltipService) {
            control.tooltipService = {
                text: control.description,
                targetAlpha: 0,
                alpha: Smoothbar(0, 2, 3, 0.06, true),
                x: 0,
                y: 0
            };
        }
    }

    measureControl(control, colWidth) {
        const layout = this.layout;
        if (control.fullWidth) return layout.width;
        switch (control.kind) {
            case "checkbox":
                return layout.checkbox + 10.5 + measureText(control.label, 13.5);
            case "slider":
                return layout.sliderWidth + 8 + measureText(control.label, 13.5);
            case "select":
            case "textInput":
                return layout.dropdownWidth;
            case "color":
                return layout.swatch + 9 + measureText(control.label, 13.5);
            case "keybind": {
                const count = (control.entries || []).length;
                return count * layout.badge + Math.max(0, count - 1) * 4 + 9 + measureText(control.label, 13.5);
            }
            default:
                return colWidth;
        }
    }

    layoutTab(tab) {
        const layout = this.layout;
        const contentWidth = layout.width - layout.padding * 2;
        let cursor = layout.titleTop;
        const sections = [];
        const widgets = [];
        for (const section of tab.sections) {
            if (!section.visible) continue;
            const items = section.items.filter((control) => control.visible);
            if (!items.length) continue;
            for (const control of items) this.prepareControl(control);
            const columns = Math.max(1, section.width || 2);
            const colWidth = (contentWidth - (columns - 1) * layout.columnGap) / columns;
            const titleY = cursor;
            const controlsTop = titleY + layout.titleGap;
            let row = 0;
            let col = 0;
            const placed = [];
            for (const control of items) {
                const preferred = this.measureControl(control, colWidth);
                const span = Math.min(columns, Math.max(1, Math.ceil((preferred + layout.columnGap) / (colWidth + layout.columnGap))));
                if (col + span > columns) {
                    row++;
                    col = 0;
                }
                const x = layout.padding + col * (colWidth + layout.columnGap);
                control.layout = {
                    x,
                    y: controlsTop + row * layout.rowPitch,
                    width: span * colWidth + (span - 1) * layout.columnGap,
                    span,
                    row,
                    col
                };
                control.widgetIndex = widgets.length;
                widgets.push(control);
                placed.push(control);
                col += span;
                if (col >= columns) {
                    col = 0;
                    row++;
                }
            }
            const rows = row + (col > 0 ? 1 : 0);
            const bottom = controlsTop + (rows - 1) * layout.rowPitch + layout.rowHeight;
            sections.push({ section, titleY, controlsTop, items: placed, bottom });
            cursor = titleY + (rows + 1) * layout.rowPitch;
        }
        const height = sections.length ? sections[sections.length - 1].bottom + layout.bottomPadding : 70;
        tab.layout = { sections, widgets, height };
    }

    rebuildLayout() {
        this.tabs = this.tabs.map((tab, index) => {
            tab.index = index;
            return tab;
        });
        for (const tab of this.tabs) this.layoutTab(tab);
        this.tabHeights = this.tabs.map((tab) => tab.layout.height);
        this.layoutDirty = false;
        this.ensureActiveTab();
        this.heightAnim.set(this.tabHeights[this.activeIndex] || 0);
        return this;
    }

    draw() {
        const context = getContext();
        const theme = getPalette();
        context.globalAlpha = 1;

        const renderX = this.switchMenuButton.get();
        const buttonSize = 30;
        const buttonWidthCollapsed = buttonSize / 1.57;
        const buttonWidthExpanded = 119;
        const buttonX = config.graphical.oldUIStyle ? -4 : 1;
        const buttonY = config.graphical.oldUIStyle ? 19 : 25;
        const clickableRatio = global.canvas ? global.canvas.height / global.screenHeight / global.ratio : 1;
        const animValue = this.launcherProgress.get();
        const mpos = { x: global.mouse.x, y: global.mouse.y };

        const currentWidth = buttonWidthCollapsed + (buttonWidthExpanded - buttonWidthCollapsed) * animValue;
        this.switchButton.hide();
        if (!this.isOpened) {
            this.switchButton.place(SWITCH_BUTTON_LAUNCHER, buttonX * clickableRatio - 4, buttonY * clickableRatio, currentWidth * clickableRatio + 4, buttonSize * clickableRatio);
        }
        const hover = this.switchButton.check(mpos) === SWITCH_BUTTON_LAUNCHER;
        if (hover || (!this.isOpened && (!global.gameConnecting && !global.gameLoading && !global.gameStart))) {
            this.launcherProgress.set(1);
        } else {
            this.launcherProgress.set(0);
        }

        const animatedWidth = buttonWidthCollapsed + (buttonWidthExpanded - buttonWidthCollapsed) * animValue;
        context.translate(renderX, 0);
        context.save();
        context.lineWidth = 3;
        gameDraw.setColor(context, theme.green);
        drawGuiRect(buttonX, buttonY, animatedWidth, buttonSize);
        if (hover) {
            gameDraw.setColor(context, global.clickables.clicked ? "#000" : "#fff");
            context.globalAlpha = global.clickables.clicked ? 0.15 : 0.2;
            drawGuiRect(buttonX, buttonY, animatedWidth, buttonSize);
            context.globalAlpha = 1;
        }
        if (animValue > 0.1) {
            const textX = buttonX + buttonWidthCollapsed / 2 + animatedWidth - 105;
            const textY = buttonY + buttonSize / 2;
            drawText(this.name, textX, textY * 1.13, 12, theme.guiwhite, "left");
        }
        context.lineWidth = 3;
        gameDraw.setColor(context, theme.black);
        drawGuiRect(buttonX, buttonY, animatedWidth, buttonSize, true);
        if (animValue > 0.001) {
            const separatorX = buttonX + animatedWidth - buttonWidthCollapsed - 2;
            context.strokeStyle = theme.black;
            context.lineWidth = 6;
            context.beginPath();
            context.moveTo(separatorX, buttonY + 2);
            context.lineTo(separatorX, buttonY + buttonSize - 2);
            context.stroke();
        }
        const arrowW = buttonWidthCollapsed * 0.3;
        const arrowH = buttonSize * 0.3;
        const arrowBaseX = buttonX + buttonWidthCollapsed / 2;
        const arrowCenterX = arrowBaseX + animatedWidth - 19;
        const arrowCenterY = buttonY + buttonSize / 2;
        const leftX = arrowCenterX - arrowW / 3;
        const tipX = arrowCenterX + arrowW / 2;
        const topY = arrowCenterY - arrowH / 2;
        const botY = arrowCenterY + arrowH / 2;
        context.fillStyle = "#FFFFFF";
        context.lineJoin = "round";
        context.lineCap = "round";
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(leftX, topY);
        context.lineTo(tipX, arrowCenterY);
        context.lineTo(leftX, botY);
        context.closePath();
        context.fill();
        context.strokeStyle = "#FFFFFF";
        context.stroke();
        context.restore();
        context.translate(-renderX, 0);

        const mainMenuAnim = this.mainMenu.get();
        if (mainMenuAnim < -470 || !this.tabs.length) {
            this.tabClickables.hide();
            this.mainMenuIdle.hide();
            this.toggleBoxes.hide();
            this.hoverBoxes.hide();
            this.optionBoxes.hide();
            this.keybindRects = null;
            this.hideInputs();
            this.scroll.detach();
            return;
        }
        this.ensureLayout();
        this.ensureActiveTab();
        const panelX = this.position.x + (mainMenuAnim - 25);
        const panelY = this.position.y;
        context.save();
        context.globalAlpha = 1;
        context.lineWidth = 3;
        this.drawPanel({
            x: panelX,
            y: panelY,
            screenHeight: global.screenHeight,
            clickableRatio,
            mpos,
            interactive: this.isOpened
        });
        const CLOSE_SIZE = 30;
        const closeX = panelX;
        const closeY = panelY - CLOSE_SIZE - 20;
        this.switchButton.place(SWITCH_BUTTON_CLOSE, closeX * clickableRatio, closeY * clickableRatio, CLOSE_SIZE * clickableRatio, CLOSE_SIZE * clickableRatio);
        drawGuiCloseButton(closeX, closeY, CLOSE_SIZE, CLOSE_SIZE, 1, this.switchButton.check(mpos) === SWITCH_BUTTON_CLOSE);
        context.restore();
    }

    drawBackground(context, x, y, width, height, theme) {
        if (typeof this.background === "function") {
            this.background({ context, x, y, width, height, palette: theme });
            return;
        }
        gameDraw.setColor(context, typeof this.background === "string" ? this.background : theme.grey);
        drawGuiRect(x, y, width, height);
        gameDraw.setColor(context, theme.black);
        drawGuiRect(x, y, width, height, true);
    }

    drawPanel({ x = 0, y = 0, screenHeight = global.screenHeight, clickableRatio, mpos, interactive = true } = {}) {
        this.ensureLayout();
        this.ensureActiveTab();
        const active = this.activeTab;
        const width = this.layout.width;
        const height = Math.min(this.heightAnim.get(), screenHeight - y - 25);
        const visibleTabs = this.visibleTabs();
        clickableRatio = clickableRatio ?? (global.canvas ? global.canvas.height / global.screenHeight / global.ratio : 1);
        mpos = mpos || { x: global.mouse.x, y: global.mouse.y };
        this.hideInputs();
        this.toggleBoxes.hide();
        this.hoverBoxes.hide();
        this.optionBoxes.hide();
        this.keybindRects = [];
        const view = new MenuView({
            menu: this,
            panel: this,
            panelX: x,
            panelY: y,
            panelWidth: width,
            panelHeight: height,
            contentX: x + this.layout.padding,
            contentY: y + this.layout.titleTop,
            contentWidth: width - this.layout.padding * 2,
            clickableRatio,
            mpos,
            interactive,
            activeTab: active,
            visibleTabs,
            scrollY: 0,
            ratio: clickableRatio * global.ratio
        });
        this.view = view;

        this.mainMenuIdle.set(x * clickableRatio, y * clickableRatio, width * clickableRatio, height * clickableRatio);
        this.scroll.setMetrics(active ? active.layout.height : 0, height);
        view.scrollY = this.scroll.update();
        view.contentY = y - view.scrollY + this.layout.titleTop;
        if (interactive) {
            this.scroll.attach(() => this.mainMenuIdle.check({ x: global.mouse.x, y: global.mouse.y }));
        } else this.scroll.detach();

        const context = getContext();
        const theme = getPalette();
        this.drawBackground(context, x, y, width, height, theme);
        this.drawTabStrip(view, theme);
        this.drawScrollableContent(view);
        this.drawOverlays(view);
    }

    drawScrollableContent(view) {
        const currentTabPosition = this.tabOffset.get();
        for (const tab of view.visibleTabs) {
            const position = view.visibleTabs.indexOf(tab);
            const fade = Math.max(0, 1 - Math.abs(position - currentTabPosition));
            if (fade <= 0.01) continue;
            const interactive = view.interactive && tab.index === this.activeIndex;
            const context = getContext();
            context.save();
            context.globalAlpha *= fade;
            context.beginPath();
            context.rect(view.panelX, view.panelY + 15, view.panelWidth, view.panelHeight - 30);
            context.clip();
            const tabView = { ...view, tab, interactive };
            for (const section of tab.layout.sections) {
                if (section.section.name) {
                    drawText(
                        section.section.name,
                        view.panelX + this.layout.width / 2,
                        view.panelY - view.scrollY + section.titleY,
                        15.5,
                        getPalette().guiwhite,
                        "center"
                    );
                }
                for (const control of section.items) this.drawControl(control, tabView);
            }
            context.restore();
        }
    }

    drawTabStrip(view, theme) {
        const { panelX, panelY, panelWidth, mpos, clickableRatio, visibleTabs } = view;
        const context = getContext();
        const tabBar = this.layout.tabBar;
        const tabY = panelY - tabBar.height;
        const tabWidth = Math.max(1, (panelWidth - tabBar.left - (visibleTabs.length - 1) * tabBar.gap) / Math.max(1, visibleTabs.length));
        const themeColor = theme;
        this.tabClickables.hide();
        for (const tab of visibleTabs) {
            const position = visibleTabs.indexOf(tab);
            const tabX = panelX + tabBar.left + position * (tabWidth + tabBar.gap);
            this.tabClickables.place(tab.index, tabX * clickableRatio, tabY * clickableRatio, tabWidth * clickableRatio, tabBar.height * clickableRatio);
            context.lineWidth = 3;
            gameDraw.setColor(context, gameDraw.mixColors(themeColor.grey, themeColor.black, 0.3));
            drawGuiRect(tabX, tabY, tabWidth, tabBar.height);
            if (this.tabClickables.check(mpos) === tab.index) {
                gameDraw.setColor(context, global.clickables.clicked ? themeColor.guiblack : themeColor.lgrey);
                context.globalAlpha = global.clickables.clicked ? 0.10 : 1;
                drawGuiRect(tabX, tabY, tabWidth, tabBar.height);
                context.globalAlpha = 1;
            }
        }
        for (const tab of visibleTabs) {
            const position = visibleTabs.indexOf(tab);
            const tabX = panelX + tabBar.left + position * (tabWidth + tabBar.gap);
            context.lineWidth = 3;
            gameDraw.setColor(context, themeColor.black);
            drawGuiRect(tabX, tabY, tabWidth, tabBar.height, true);
        }
        const currentTab = this.tabOffset.get();
        const activeX = panelX + tabBar.left + currentTab * (tabWidth + tabBar.gap);
        gameDraw.setColor(context, themeColor.grey);
        drawGuiRect(activeX, tabY, tabWidth, tabBar.height + 3);
        context.strokeStyle = themeColor.black;
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(activeX, tabY);
        context.lineTo(activeX + tabWidth, tabY);
        context.moveTo(activeX, tabY);
        context.lineTo(activeX, tabY + tabBar.height);
        context.moveTo(activeX + tabWidth, tabY);
        context.lineTo(activeX + tabWidth, tabY + tabBar.height);
        context.stroke();
        for (const tab of visibleTabs) {
            const position = visibleTabs.indexOf(tab);
            const tabX = panelX + tabBar.left + position * (tabWidth + tabBar.gap);
            drawText(tab.name, tabX + tabWidth / 2, tabY + tabBar.height - 18, visibleTabs.length === 4 ? 13.5 : 16, themeColor.guiwhite, "center");
        }
    }

    drawKeybindBadge(entry, x, y) {
        const color = getPalette();
        const context = getContext();
        const badge = this.layout.badge;
        context.lineWidth = 3;
        context.fillStyle = global.ingameRebind === entry.element ? color.green : color.guiwhite;
        drawGuiRect(x, y, badge, badge);
        context.strokeStyle = color.black;
        drawGuiRect(x, y, badge, badge, true);
        const display = entry.getDisplay ? entry.getDisplay(entry) : (entry.display ?? entry.element?.textContent ?? "");
        drawText(display || "", x + badge / 2, y + badge / 2, 11.5, color.black, "center", true, 1, false);
    }

    drawControl(control, view) {
        const layout = control.layout;
        if (!layout) return;
        const { panelX, panelY, scrollY, clickableRatio, mpos, interactive, ratio } = view;
        const geometry = {
            x: panelX + layout.x,
            y: panelY - scrollY + layout.y,
            width: layout.width,
            index: control.widgetIndex,
            interactive,
            mpos,
            clickableRatio,
            ratio
        };
        if (geometry.interactive) {
            this.hoverBoxes.place(
                geometry.index,
                geometry.x * clickableRatio,
                geometry.y * clickableRatio,
                geometry.width * clickableRatio,
                this.layout.rowHeight * clickableRatio
            );
        }
        CONTROL_RENDERERS.get(control.kind)?.(this, control, geometry);
    }

    drawDropdowns(tabLayout, view) {
        if (!tabLayout) return;
        const color = getPalette();
        const context = getContext();
        const { clickableRatio, mpos } = view;
        for (const control of tabLayout.widgets) {
            if (control.kind !== "select") continue;
            const service = control.optionService;
            const data = control.options || [];
            const height = data.length * 25;
            const above = service.y + 25 + height > global.screenHeight;
            if (service.opened) {
                service.smoothbar.set(height);
                service.visible = true;
            } else if (service.visible) {
                service.smoothbar.set(0);
            }
            if (!service.visible) continue;
            const heightCalc = service.smoothbar.get();
            if (!service.opened && heightCalc < 0.5) {
                service.smoothbar.force(0);
                service.visible = false;
                continue;
            }
            const boxWidth = control.layout.width;
            if (service.opened && service.canClick) {
                for (let i = 0; i < data.length; i++) {
                    const boxY = above ? service.y - heightCalc + i * 25 : service.y + 25 + i * 25;
                    this.optionBoxes.place(i, service.x * clickableRatio, boxY * clickableRatio, boxWidth * clickableRatio, 25 * clickableRatio);
                }
            }
            const hover = service.opened && service.canClick ? this.optionBoxes.check(mpos) : -1;
            let yy = above ? service.y - heightCalc : service.y + 25;
            context.save();
            context.beginPath();
            context.rect(service.x - (above ? 3 : 0), above ? service.y - data.length * 25 - 3 : yy, boxWidth + (above ? 6 : 0), above ? data.length * 25 + 3 : heightCalc);
            context.clip();
            for (let i = 0; i < data.length; i++) {
                context.fillStyle = color.guiwhite;
                drawGuiRect(service.x, yy, boxWidth, 25);
                if (hover === i) {
                    context.fillStyle = color.black;
                    context.globalAlpha = global.clickables.clicked ? 0.9 : 0.7;
                    drawGuiRect(service.x, yy, boxWidth, 25);
                    context.globalAlpha = 1;
                }
                context.strokeStyle = color.black;
                context.lineWidth = 3;
                drawGuiRect(service.x, yy, boxWidth, 25, true);
                drawText(data[i].label, service.x + 13, yy + 17, 11.5, color.guiwhite, "left", false, 1, 6.5);
                yy += 25;
            }
            context.restore();
            context.lineWidth = 3;
            drawGuiRect(service.x, above ? service.y : service.y + 25, boxWidth, above ? 0 : heightCalc, true);
        }
    }

    drawOverlays(view) {
        const activeTab = view.activeTab;
        if (!activeTab) return;
        this.drawDropdowns(activeTab.layout, view);
        const hovered = this.hoverBoxes.check(view.mpos);
        for (const control of activeTab.layout.widgets) {
            if (!control.tooltipService) continue;
            control.tooltipService.targetAlpha = control.widgetIndex === hovered && control.description ? 1 : 0;
            control.tooltipService.x = (view.panelX + control.layout.x) * view.clickableRatio;
            control.tooltipService.y = (view.panelY - view.scrollY + control.layout.y + this.layout.rowHeight + 6) * view.clickableRatio;
            drawTooltip(control);
        }
    }

    menuInput(control) {
        const existingInput = control.getInput();
        if (existingInput) return existingInput;
        const input = document.createElement("input");
        input.type = "text";
        input.placeholder = control.placeholder;
        input.style.cssText = INPUT_STYLE;
        input.value = control.getValue() ?? "";
        const eventName = control.changeOnly ? "change" : "input";
        input.addEventListener(eventName, () => {
            control.setValue(input.value);
            control.emitChange(input.value);
        });
        document.body.appendChild(input);
        control.setInput(input);
        this.inputs.push(input);
        return input;
    }

    colorInput(control) {
        const existingInput = control.getColorInput();
        if (existingInput) return existingInput;
        const input = document.createElement("input");
        input.type = "color";
        input.style.cssText = COLOR_INPUT_STYLE;
        const value = control.getValue();
        if (typeof value === "string" && /^#/.test(value)) input.value = value;
        input.addEventListener("input", () => {
            control.setValue(input.value);
            control.emitChange(input.value);
        });
        document.body.appendChild(input);
        control.setColorInput(input);
        this.inputs.push(input);
        return input;
    }

    placeDom(element, x, y, width, height, ratio) {
        element.style.left = x * ratio + "px";
        element.style.top = y * ratio + "px";
        element.style.width = width * ratio + "px";
        element.style.height = height * ratio + "px";
        element.style.borderWidth = 3 * ratio + "px";
        element.style.display = "block";
    }

    hideInputs() {
        for (const input of this.inputs) input.style.display = "none";
    }

    getActiveControls() {
        const tab = this.activeTab;
        return tab && tab.layout ? tab.layout.widgets : [];
    }

    getPointer(pointer = global.mouse) {
        const canvasWidth = global.canvas.width || global.screenWidth;
        const canvasHeight = global.canvas.height || global.screenHeight;
        return {
            x: pointer.x * (global.screenWidth || canvasWidth) / canvasWidth,
            y: pointer.y * (global.screenHeight || canvasHeight) / canvasHeight,
        };
    }

    sliderChanged(control, pointer) {
        const bounds = control.getSliderBounds();
        if (!bounds) return;
        const pos = this.getPointer(pointer);
        const knobWidth = 12.5;
        const ratio = Math.max(0, Math.min(1, (pos.x - bounds.x - knobWidth / 2) / (bounds.width - knobWidth)));
        const value = control.min + ratio * (control.max - control.min);
        control.setValue(value);
        control.emitChange(value);
    }

    closeOpenDropdown() {
        if (!this.currentOptionMenu) return;
        this.currentOptionMenu.optionService.opened = false;
        this.currentOptionMenu.optionService.canClick = false;
        this.currentOptionMenu = false;
    }

    mouseDown(mpos) {
        const target = mpos && typeof mpos.x === "number" ? mpos : { x: global.mouse.x, y: global.mouse.y };
        if (this.currentOptionMenu && this.optionBoxes.check(target) !== -1) return true;
        const toggleIndex = this.toggleBoxes.check(target);
        if (toggleIndex !== -1) {
            const control = this.getActiveControls()[toggleIndex];
            if (this.currentOptionMenu && this.currentOptionMenu !== control) this.closeOpenDropdown();
            if (!control) return true;
            switch (control.kind) {
                case "slider":
                    this.sliderChanged(control, target);
                    this.sliderMoving = control;
                    break;
                case "select":
                    control.optionService.opened = !control.optionService.opened;
                    if (control.optionService.opened) {
                        this.currentOptionMenu = control;
                        control.optionService.canClick = false;
                    } else if (this.currentOptionMenu === control) {
                        this.currentOptionMenu = false;
                    }
                    break;
            }
            return true;
        }
        this.closeOpenDropdown();
        return false;
    }

    mouseUp(mpos) {
        const target = mpos && typeof mpos.x === "number" ? mpos : { x: global.mouse.x, y: global.mouse.y };
        this.sliderMoving = null;
        if (this.currentOptionMenu) this.currentOptionMenu.optionService.canClickSwitch = true;
        const switchClick = this.switchButton.check(target);
        if (switchClick === SWITCH_BUTTON_LAUNCHER) {
            this.open();
            return true;
        }
        if (switchClick === SWITCH_BUTTON_CLOSE) {
            this.close();
            return true;
        }
        if (this.keybindRects) {
            for (const rect of this.keybindRects) {
                if (target.x >= rect.x && target.x <= rect.x + rect.w && target.y >= rect.y && target.y <= rect.y + rect.h) {
                    global.ingameRebind = rect.el;
                    return true;
                }
            }
        }
        const tabClick = this.tabClickables.check(target);
        if (tabClick !== -1) {
            this.setActiveTab(tabClick);
            return true;
        }
        const optionClick = this.optionBoxes.check(target);
        if (optionClick !== -1 && this.currentOptionMenu) {
            const control = this.currentOptionMenu;
            const entry = control.options && control.options[optionClick];
            if (entry) {
                control.setValue(entry.value);
                control.optionService.selected = entry.label;
                control.optionService.opened = false;
                if (this.currentOptionMenu === control) this.currentOptionMenu = false;
                control.emitChange(entry.value);
            }
            return true;
        }
        const toggleIndex = this.toggleBoxes.check(target);
        if (toggleIndex !== -1) {
            const control = this.getActiveControls()[toggleIndex];
            if (!control) return true;
            switch (control.kind) {
                case "button":
                    if (!control.disabled) control.onClick?.(control);
                    break;
                case "checkbox":
                    if (control.disabled) break;
                    const value = !control.getValue();
                    control.setValue(value);
                    control.emitChange(value);
                    break;
            }
            return true;
        }
        return false;
    }

    mouseMove(mpos) {
        const target = mpos && typeof mpos.x === "number" ? mpos : { x: global.mouse.x, y: global.mouse.y };
        if (this.sliderMoving) this.sliderChanged(this.sliderMoving, target);
        if (this.currentOptionMenu && this.currentOptionMenu.optionService.canClickSwitch) {
            this.currentOptionMenu.optionService.canClick = true;
            this.currentOptionMenu.optionService.canClickSwitch = false;
        }
    }

    isPointerOverUi(mpos) {
        return this.switchButton.check(mpos) !== -1
            || this.toggleBoxes.check(mpos) !== -1
            || this.optionBoxes.check(mpos) !== -1
            || this.tabClickables.check(mpos) !== -1
            || this.mainMenuIdle.check(mpos);
    }

    scrollBy(delta) {
        this.scroll.scrollBy(delta);
        return this;
    }

    scrollTo(value) {
        this.scroll.setTarget(value);
        return this;
    }

    resetScroll() {
        this.scroll.reset();
        return this;
    }
}

function drawCheckboxControl(menu, control, geometry) {
    const { x, y, index, interactive, mpos, clickableRatio } = geometry;
    const color = getPalette();
    const context = getContext();
    const layout = menu.layout;
    const size = layout.checkbox;
    const value = control.getValue();
    const disabled = control.disabled;
    const on = !disabled && value;
    if (interactive && !disabled) {
        menu.toggleBoxes.place(index, x * clickableRatio, y * clickableRatio, size * clickableRatio, size * clickableRatio);
    }
    const hovered = interactive && !disabled && menu.toggleBoxes.check(mpos) === index;
    context.lineWidth = 3;
    gameDraw.setColor(context, on ? color.green : color.guiwhite);
    drawGuiRect(x, y, size, size);
    if (hovered) {
        const alpha = context.globalAlpha;
        gameDraw.setColor(context, !on ? (global.clickables.clicked ? color.guiblack : color.black) : (global.clickables.clicked ? color.black : color.guiwhite));
        context.globalAlpha = alpha * (global.clickables.clicked ? 0.25 : 0.2);
        drawGuiRect(x, y, size, size);
        context.globalAlpha = alpha;
    }
    gameDraw.setColor(context, color.black);
    drawGuiRect(x, y, size, size, true);
    if (on) {
        context.strokeStyle = "#FFFFFF";
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(x + 5.5, y + size / 1.8);
        context.lineTo(x + size / 2 - 3, y + size - 7);
        context.lineTo(x + size - 6, y + 8);
        context.stroke();
    }
    drawText(control.label, x + size + 10.5, y + size / 2 + 6, 13.5, color.guiwhite, "left", false, 1, 5.5);
}

function drawSliderControl(menu, control, geometry) {
    const { x, y, width, index, interactive, clickableRatio } = geometry;
    const color = getPalette();
    const context = getContext();
    const layout = menu.layout;
    const value = parseFloat(control.getValue());
    const range = control.max - control.min || 1;
    const ratioValue = Math.max(0, Math.min(1, (value - control.min) / range));
    const trackWidth = Math.min(layout.sliderWidth, Math.max(60, width - 8 - measureText(control.label, 13.5)));
    control.setSliderBounds({ x, width: trackWidth });
    context.fillStyle = color.guiwhite;
    drawGuiRect(x, y + 2.5, trackWidth, 20);
    const alpha = context.globalAlpha;
    context.fillStyle = color.green;
    context.globalAlpha = alpha * 0.7;
    drawGuiRect(x, y + 2.5, trackWidth * ratioValue, 20);
    context.globalAlpha = alpha;
    context.strokeStyle = color.black;
    context.lineWidth = 3;
    drawGuiRect(x, y + 2.5, trackWidth, 20, true);
    const knob = x + (trackWidth - 12.5) * ratioValue;
    context.fillStyle = color.green;
    drawGuiRect(knob, y, 12.5, 25);
    drawGuiRect(knob, y, 12.5, 25, true);
    drawText(control.label, x + trackWidth + 8, y + 18, 13.5, color.guiwhite, "left", false, 1, 5.5);
    if (interactive) {
        menu.toggleBoxes.place(index, x * clickableRatio, (y + 2.5) * clickableRatio, trackWidth * clickableRatio, 22 * clickableRatio);
    }
}

function drawSelectControl(menu, control, geometry) {
    const { x, y, width, index, interactive, clickableRatio } = geometry;
    const color = getPalette();
    const context = getContext();
    const selected = control.options.find((entry) => entry.value === control.getValue()) || control.options[0];
    const service = control.optionService;
    service.selected = selected ? selected.label : "";
    service.x = x;
    service.y = y;
    service.width = width;
    context.fillStyle = color.guiwhite;
    drawGuiRect(x, y, width, 25);
    context.strokeStyle = color.black;
    context.lineWidth = 3;
    drawGuiRect(x, y, width, 25, true);
    drawText(service.selected, x + 13, y + 17, 11.5, color.guiwhite, "left", false, 1, 6.5);
    context.fillStyle = color.black;
    const arrowCenterX = x + width - 2;
    const arrowCenterY = y + 18.4;
    context.beginPath();
    context.moveTo(arrowCenterX - 19, arrowCenterY - 9);
    context.lineTo(arrowCenterX - 7, arrowCenterY - 9);
    context.lineTo(arrowCenterX - 13, arrowCenterY - 2.9);
    context.closePath();
    context.fill();
    if (interactive && !control.disabled) {
        menu.toggleBoxes.place(index, x * clickableRatio, y * clickableRatio, width * clickableRatio, 25 * clickableRatio);
    }
}

function drawTextInputControl(menu, control, geometry) {
    const { x, y, width, interactive, clickableRatio } = geometry;
    if (!interactive || control.disabled) return;
    const input = menu.menuInput(control);
    menu.placeDom(input, x, y, width, menu.layout.controlHeight, clickableRatio);
    const value = control.getValue() ?? "";
    if (document.activeElement !== input && input.value !== value) input.value = value;
}

function drawColorControl(menu, control, geometry) {
    const { x, y, interactive, clickableRatio } = geometry;
    const color = getPalette();
    const context = getContext();
    const layout = menu.layout;
    const value = control.getValue() ?? "#000000";
    if (interactive && !control.disabled) {
        const input = menu.colorInput(control);
        menu.placeDom(input, x, y, layout.swatch, layout.swatch, clickableRatio);
        if (input.value.toLowerCase() !== String(value).toLowerCase()) input.value = value;
    }
    context.fillStyle = value;
    drawGuiRect(x, y, layout.swatch, layout.swatch);
    context.strokeStyle = color.black;
    context.lineWidth = 3;
    drawGuiRect(x, y, layout.swatch, layout.swatch, true);
    drawText(control.label, x + layout.swatch + 9, y + layout.swatch / 2 + 1, 13.5, color.guiwhite, "left", true);
}

function drawButtonControl(menu, control, geometry) {
    const { x, y, width, index, interactive, mpos, clickableRatio } = geometry;
    const color = getPalette();
    const context = getContext();
    const height = 25;
    if (interactive && !control.disabled) {
        menu.toggleBoxes.place(index, x * clickableRatio, y * clickableRatio, width * clickableRatio, height * clickableRatio);
    }
    const hovered = interactive && !control.disabled && menu.toggleBoxes.check(mpos) === index;
    const alpha = context.globalAlpha;
    context.fillStyle = color.grey;
    drawGuiRect(x, y, width, height);
    if (hovered) {
        context.fillStyle = global.clickables.clicked ? color.black : color.guiwhite;
        context.globalAlpha = alpha * (global.clickables.clicked ? 0.2 : 0.15);
        drawGuiRect(x, y, width, height);
        context.globalAlpha = alpha;
    }
    context.globalAlpha = alpha * 0.2;
    context.fillStyle = color.black;
    drawGuiRect(x, y + height * 0.6, width, height * 0.4);
    context.globalAlpha = alpha;
    drawText(control.label, x + width / 2, y + height / 2, 13 - config.graphical.fontSizeBoost, color.guiwhite, "center", true);
    context.strokeStyle = color.black;
    context.lineWidth = 3;
    drawGuiRect(x, y, width, height, true);
}

function drawKeybindControl(menu, control, geometry) {
    const { x, y, width, interactive, ratio } = geometry;
    const color = getPalette();
    const context = getContext();
    const layout = menu.layout;
    const entries = control.entries || [];
    let badgeX = x;
    for (const entry of entries) {
        menu.drawKeybindBadge(entry, badgeX, y);
        if (interactive) {
            menu.keybindRects.push({
                entry,
                el: entry.element,
                x: badgeX * ratio,
                y: y * ratio,
                w: layout.badge * ratio,
                h: layout.badge * ratio
            });
        }
        badgeX += layout.badge + 4;
    }
    const labelX = entries.length === 1 ? x + layout.badge + 13 : badgeX - 4 + 9;
    context.save();
    context.beginPath();
    context.rect(labelX, y, Math.max(0, x + width - labelX), layout.rowHeight);
    context.clip();
    drawText(control.label, labelX, y + 14, 13.5, color.guiwhite, "left", true);
    context.restore();
    if (interactive && entries.length === 1 && entries[0]) {
        menu.keybindRects[menu.keybindRects.length - 1].w = width * ratio;
    }
}

const CONTROL_RENDERERS = new Map([
    ["checkbox", drawCheckboxControl],
    ["slider", drawSliderControl],
    ["select", drawSelectControl],
    ["textInput", drawTextInputControl],
    ["color", drawColorControl],
    ["button", drawButtonControl],
    ["keybind", drawKeybindControl]
]);

function createMenu(options = {}) {
    return new Menu(options);
}

export { DEFAULT_LAYOUT, ScrollArea, createMenu, parseMenuControl, parseMenuXml, loadMenuXml };
