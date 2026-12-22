import { readdirSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";

const root = join(fileURLToPath(import.meta.url), "..");

const skins = readdirSync(join(root, "public/img/skins"))
    .filter((file) => file.endsWith(".png"))
    .map((file) => file.slice(0, -4))
    .sort();
writeFileSync(join(root, "control/skins.json"), `${JSON.stringify(skins, null, 4)}\n`);

const addons = [];
const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const file = join(dir, entry.name);
        if (entry.isDirectory()) {
            walk(file);
        } else if (entry.name === "addon.json") {
            try {
                addons.push(JSON.parse(readFileSync(file, "utf8")));
            } catch { /* skip malformed metadata */ }
        }
    }
};
walk(join(root, "server/lib/definitions/entityAddons"));
writeFileSync(join(root, "control/addons.json"), `${JSON.stringify(addons, null, 4)}\n`);

console.log(`Synced ${skins.length} skins and ${addons.length} addons.`);
