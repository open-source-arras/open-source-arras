let fs = require("fs");
let path = require("path");

let root = path.join(__dirname, "..");

let skins = fs.readdirSync(path.join(root, "public/img/skins"))
    .filter((file) => file.endsWith(".png"))
    .map((file) => file.slice(0, -4))
    .sort();
fs.writeFileSync(path.join(root, "control/skins.json"), JSON.stringify(skins, null, 4) + "\n");

let addons = [];
let walk = (dir) => {
    for (let entry of fs.readdirSync(dir, { withFileTypes: true })) {
        let file = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(file);
        else if (entry.name === "addon.json") {
            try {
                addons.push(JSON.parse(fs.readFileSync(file, "utf8")));
            } catch { /* skip malformed metadata */ }
        }
    }
};
walk(path.join(root, "server/lib/definitions/entityAddons"));
fs.writeFileSync(path.join(root, "control/addons.json"), JSON.stringify(addons, null, 4) + "\n");

console.log(`Synced ${skins.length} skins and ${addons.length} addons.`);
