import { tileClass } from "#globals";

export default Array(20).fill(() => {
    return Array(20).fill(tileClass.normal);
}).map((x) => x());
