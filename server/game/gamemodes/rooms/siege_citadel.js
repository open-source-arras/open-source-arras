import { normal } from "#tiles/default.js";
import { bossSpawn, bossSpawnVoid, outBorder, sbase1, stopAI } from "#tiles/siege.js";

const ____ = normal;
const sanc = sbase1;
const X__X = outBorder;
const i__i = stopAI;
const boss = bossSpawn;
const spwn = bossSpawnVoid;

export default [
    [spwn, spwn, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, spwn, spwn],
    [spwn, ____, ____, ____, ____, ____, ____, ____, ____, ____, ____, ____, spwn],
    [X__X, ____, boss, boss, ____, ____, ____, ____, ____, boss, boss, ____, X__X],
    [X__X, ____, boss, i__i, ____, ____, ____, ____, ____, i__i, boss, ____, X__X],
    [X__X, ____, ____, ____, ____, ____, sanc, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, ____, ____, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, ____, ____, sanc, ____, ____, ____, sanc, ____, ____, ____, X__X],
    [X__X, ____, ____, ____, ____, ____, ____, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, ____, ____, ____, ____, sanc, ____, ____, ____, ____, ____, X__X],
    [X__X, ____, boss, i__i, ____, ____, ____, ____, ____, i__i, boss, ____, X__X],
    [X__X, ____, boss, boss, ____, ____, ____, ____, ____, boss, boss, ____, X__X],
    [spwn, ____, ____, ____, ____, ____, ____, ____, ____, ____, ____, ____, spwn],
    [spwn, spwn, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, spwn, spwn]
];
