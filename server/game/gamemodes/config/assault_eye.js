import { TEAM_BLUE, TEAM_GREEN } from "../../../loaders/global.js";

export const mode = "tdm";
export const teams = 2;
export const assault = true;
export const enable_bosses = false;
export const map_tile_width = 440;
export const map_tile_height = 440;
export const do_not_override_room = false;
export const room_setup = ["assault_eye"];
export const maze = true;
export const maze_type = 18;
export const BOT_MOVE = [{
    TEAM: TEAM_GREEN,
    RANGE: 70,
    MOVEMENT: [
        [4.62, 56.14],
        [7.46, 62.44],
        [18.33, 59.60],
        [18.03, 34.27]
    ]
}, {
    TEAM: TEAM_BLUE,
    RANGE: 20,
    MOVEMENT: [
        [-17.81, -68.63],
        [-18.11, -11.70]
    ]
}];
export const team_weights = {
    [TEAM_BLUE]: 1.1
};
