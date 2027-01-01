import { normal } from "#tiles/default.js";
import { bossSpawn, bossSpawnVoid, outBorder, sbase1 } from "#tiles/siege.js";

const ____ = normal;
const sanc = sbase1;
const X__X = outBorder;
const boss = bossSpawn;
const spwn = bossSpawnVoid;

export default [
    [X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X],
    [X__X, ____, ____, ____, ____, ____, boss, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, sanc, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, sanc, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, sanc, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, sanc, ____, ____, ____, X__X],
    [X__X, ____, spwn, spwn, spwn, spwn, boss, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, ____, ____, ____, ____, boss, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X]
];
