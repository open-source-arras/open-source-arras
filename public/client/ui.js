import { global } from "./global.js";
import { config } from "./config.js";
import { gameDraw } from "./gameDraw.js";
import { util } from "./util.js";
import colors from "./color.json" with { type: "json" };

const fontWidth = "bold";
let cachedContext = null;

function getContext() {
    if (!cachedContext) cachedContext = document.getElementById("gameCanvas-gui").getContext("2d");
    return cachedContext;
}

function palette() {
    return gameDraw.color || colors.normal;
}

function arrayifyText(rawText) {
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

function measureText(text, fontSize, withHeight = false) {
    const context = getContext();
    fontSize += config.graphical.fontSizeBoost;
    context.font = fontWidth + " " + fontSize + "px Ubuntu";
    let measurement = context.measureText(arrayifyText(text).reduce((a, b, i) => (i & 1) ? a : a + b, ""));
    return withHeight ? { width: measurement.width, height: fontSize } : measurement.width;
}

function drawText(rawText, x, y, size, defaultFillStyle, align = "left", center = false, fade = 1, stroke = true, context = getContext()) {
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
        case "center":
            alignMultiplier = 0.5;
            break;
        case "right":
            alignMultiplier = 1;
    }
    if (alignMultiplier) {
        Xoffset -= context.measureText(renderedFullText).width * alignMultiplier;
    }

    let strokeRatio = typeof stroke === "number" ? stroke : config.graphical.fontStrokeRatio;
    context.lineWidth = (size + 1) / strokeRatio;
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.strokeStyle = palette().black;
    context.fillStyle = defaultFillStyle;
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    if (ratio !== 1) {
        context.scale(1 / ratio, 1 / ratio);
    }

    Xoffset += x * ratio - size / 4;
    Yoffset += y * ratio - Yoffset * (center ? 1.05 : 1.5);
    if (stroke) {
        context.strokeText(renderedFullText, Xoffset, Yoffset);
    }
    for (let i = 0; i < textArray.length; i++) {
        let str = textArray[i];
        if (i & 1) {
            if (str === "reset") {
                context.fillStyle = defaultFillStyle;
            } else {
                str = gameDraw.getColor(str) ?? str;
            }
            context.fillStyle = str;
        } else {
            if (i) {
                Xoffset += context.measureText(textArray[i - 2] + str).width - context.measureText(str).width;
            }
            context.fillText(str, Xoffset, Yoffset);
        }
    }
    context.restore();
}

function drawGuiRect(x, y, length, height, stroke = false) {
    const context = getContext();
    if (stroke) context.strokeRect(x, y, length, height);
    else context.fillRect(x, y, length, height);
}

function drawGuiCloseButton(x, y, width, height, alpha, hovered) {
    const context = getContext();
    const color = palette();
    context.save();
    context.globalAlpha = alpha;
    context.fillStyle = color.red;
    if (hovered) {
        context.fillStyle = global.clickables.clicked
            ? gameDraw.mixColors(color.red, color.black, 76 / 256)
            : gameDraw.mixColors(color.red, color.guiwhite, 38 / 256);
    }
    drawGuiRect(x, y, width, height);
    context.lineWidth = width / 10;
    context.lineJoin = "round";
    gameDraw.setColor(context, color.black);
    drawGuiRect(x, y, width, height, true);
    context.strokeStyle = color.guiwhite;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(x + width * 0.25, y + height * 0.25);
    context.lineTo(x + width * 0.75, y + height * 0.75);
    context.moveTo(x + width * 0.75, y + height * 0.25);
    context.lineTo(x + width * 0.25, y + height * 0.75);
    context.stroke();
    context.restore();
}

function drawRoundedRect(x, y, w, h, r, context) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + w - r, y);
    context.quadraticCurveTo(x + w, y, x + w, y + r);
    context.lineTo(x + w, y + h - r);
    context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    context.lineTo(x + r, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
}

function drawTooltip(cb, context = getContext(), ratio = null) {
    cb.tooltipService.alpha.set(cb.tooltipService.targetAlpha);
    const anim = cb.tooltipService.alpha.get();
    const clickableRatio = ratio ?? global.canvas.height / global.screenHeight / global.ratio;
    if (anim > 0.001) {
        context.save();
        context.globalAlpha = anim;
        const paddingX = 9;
        const paddingY = 6;
        const splitTooltip = cb.tooltipService.text.split("\n");
        let textW = cb.tooltipService.text.length;
        for (let line of splitTooltip) textW = Math.max(textW, measureText(line, 13.5));
        const textH = 16;
        const boxW = textW + paddingX * 2;
        let boxH = 0;
        if (splitTooltip.length === 1) boxH = textH + paddingY * 2.5;
        if (splitTooltip.length !== 1) for (let line of splitTooltip) boxH += textH;
        const tipX = cb.tooltipService.x / clickableRatio;
        const tipY = cb.tooltipService.y / clickableRatio;
        const bx = tipX;
        const by = tipY;
        let textY = by;
        context.fillStyle = "rgba(30, 30, 30, 0.40)";
        drawRoundedRect(bx, by, boxW, splitTooltip.length === 1 ? boxH : boxH + 15, 8, context);
        context.fill();
        context.globalAlpha = anim;
        for (let i = 0; i < splitTooltip.length; i++) {
            let text = splitTooltip[i];
            let increaseLength = splitTooltip.length === 1 ? 22 : 17.6;
            textY += increaseLength;
            drawText(text, bx + paddingX, splitTooltip.length === 1 ? textY : textY + 3, 13.5, palette().guiwhite, "left", false, 1, true, context);
        }
        context.restore();
    }
}

const ui = {
    get context() {
        return getContext();
    },
    get palette() {
        return palette();
    },
    smoothbar: (value, speed, sharpness = 3, lerpValue = 0.025, syncWithFps = false) => util.Smoothbar(value, speed, sharpness, lerpValue, syncWithFps),
    measureText,
    drawText,
    drawGuiRect,
    drawGuiCloseButton,
    drawTooltip
};

export { ui, measureText, drawText, drawGuiRect, drawGuiCloseButton, drawTooltip };
