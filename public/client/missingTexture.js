const size = 128;
const canvas = document.createElement("canvas");
canvas.width = canvas.height = size;
const context = canvas.getContext("2d");
context.fillStyle = "#ff00ff";
context.fillRect(0, 0, size, size);
context.fillStyle = "#000000";
context.fillRect(0, 0, size / 2, size / 2);
context.fillRect(size / 2, size / 2, size / 2, size / 2);
const missingTextureSrc = canvas.toDataURL();

export { missingTextureSrc };
