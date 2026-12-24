import { tileClass } from "#globals";

const room = Array(15).fill(() => Array(15).fill()).map((x) => x());

room[7][3] = tileClass.dominationTile;
room[3][7] = tileClass.dominationTile;
room[11][7] = tileClass.dominationTile;
room[7][11] = tileClass.dominationTile;
room[7][7] = tileClass.dominationTile;

export default room;
