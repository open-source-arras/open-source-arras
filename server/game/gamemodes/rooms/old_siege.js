import { normal } from "#tiles/default.js";
import { bossSpawn, bossSpawnVoid, outBorder, sbase1, stopAI } from "#tiles/siege.js";

const ____ = normal;
const sanc = sbase1;
const X__X = outBorder;
const i__i = stopAI;
const boss = bossSpawn;
const spwn = bossSpawnVoid;

export default [
    [X__X, X__X, X__X, X__X, X__X, X__X, X__X, spwn, spwn, X__X, X__X, X__X, X__X, X__X, X__X, X__X],
    [X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X],
    [X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X],
    [X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X],
    [X__X, X__X, X__X, ____, ____, ____, ____, boss, boss, ____, ____, ____, ____, X__X, X__X, X__X],
    [X__X, X__X, X__X, ____, ____, ____, ____, i__i, i__i, ____, ____, ____, ____, X__X, X__X, X__X],
    [X__X, X__X, X__X, ____, ____, ____, sanc, ____, ____, sanc, ____, ____, ____, X__X, X__X, X__X],
    [spwn, X__X, X__X, X__X, boss, i__i, ____, ____, ____, ____, i__i, boss, X__X, X__X, X__X, spwn],
    [spwn, X__X, X__X, X__X, boss, i__i, ____, ____, ____, ____, i__i, boss, X__X, X__X, X__X, spwn],
    [X__X, X__X, X__X, ____, ____, ____, sanc, ____, ____, sanc, ____, ____, ____, X__X, X__X, X__X],
    [X__X, X__X, X__X, ____, ____, ____, ____, i__i, i__i, ____, ____, ____, ____, X__X, X__X, X__X],
    [X__X, X__X, X__X, ____, ____, ____, ____, boss, boss, ____, ____, ____, ____, X__X, X__X, X__X],
    [X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X],
    [X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X],
    [X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X],
    [X__X, X__X, X__X, X__X, X__X, X__X, X__X, spwn, spwn, X__X, X__X, X__X, X__X, X__X, X__X, X__X]
];
