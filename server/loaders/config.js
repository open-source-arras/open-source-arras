import * as rawConfig from "#server/config.js";

export const Config = {};
for (const key in rawConfig) {
    Config[key] = rawConfig[key];
}
