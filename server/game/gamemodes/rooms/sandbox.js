import { normal } from "#tiles/default.js";

export default Array(20).fill(() => {
    return Array(20).fill(normal);
}).map((x) => x());
