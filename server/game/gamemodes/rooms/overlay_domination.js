import { dominationTile } from "#tiles/domination.js";

const room = Array(15).fill(() => Array(15).fill()).map((x) => x());

room[7][3] = dominationTile;
room[3][7] = dominationTile;
room[11][7] = dominationTile;
room[7][11] = dominationTile;
room[7][7] = dominationTile;

export default room;
