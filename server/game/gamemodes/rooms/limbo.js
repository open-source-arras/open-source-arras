import { tileClass } from "#globals";

export default Array.from({length: 33}, (_, y) => {
    return Array.from({length: 33}, (_, x) => {
        if (!(x % 32 && y % 32)) {
            return tileClass.normal;
        }

        if ((x | y) & 1) {
            return tileClass.wall;
        }

        return tileClass.base1;
    });
});
