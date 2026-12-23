import { makeMenu } from "#definitions/facilitators.js";
import { menu_addons } from "#definitions/groups/tanks/menus.js";

export const menu_dreads_dVX = makeMenu("Dreadnoughts", {
    upgrades: ["dreadnought_dreadsV1", "dreadnought_dreadsV2"]
});
menu_addons.UPGRADES_TIER_0.push("menu_dreads_dVX");
