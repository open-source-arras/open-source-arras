import { dominationTile } from "#tiles/domination.js";
import tdmRoom from "#gamemodes/rooms/tdm.js";

const room = tdmRoom.map((arr) => arr.slice());

room[7][3] = dominationTile;
room[3][7] = dominationTile;
room[7][7] = dominationTile;
room[11][7] = dominationTile;
room[7][11] = dominationTile;

export default room;
