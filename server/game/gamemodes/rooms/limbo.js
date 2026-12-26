import { normal, wall } from "#tiles/default.js";
import { base1 } from "#tiles/teams.js";

export default Array.from({length: 33}, (_, y) => {
    return Array.from({length: 33}, (_, x) => {
        if (!(x % 32 && y % 32)) {
            return normal;
        }

        if ((x | y) & 1) {
            return wall;
        }

        return base1;
    });
});
