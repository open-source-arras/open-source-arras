import { averageArray, sumArray } from "#utils";

class Logger {
    constructor() {
        this.logTimes = [];
        this.trackingStart = performance.now();
        this.tallyCount = 0;
    }

    set() {
        this.trackingStart = performance.now();
    }

    mark() {
        this.logTimes.push(performance.now() - this.trackingStart);
    }

    record() {
        const average = averageArray(this.logTimes);
        const sum = sumArray(this.logTimes);
        this.logTimes = [];
        return { sum: sum, average: average };
    }

    sum() {
        const sum = sumArray(this.logTimes);
        this.logTimes = [];
        return sum;
    }

    tally() {
        this.tallyCount++;
    }

    getTallyCount() {
        const tally = this.tallyCount;
        this.tallyCount = 0;
        return tally;
    }
}

export const entities = new Logger();
export const update = new Logger();
export const collide = new Logger();
export const network = new Logger();
export const minimap = new Logger();
export const misc2 = new Logger();
export const misc3 = new Logger();
export const physics = new Logger();
export const life = new Logger();
export const though = new Logger();
export const selfie = new Logger();
export const master = new Logger();
export const activation = new Logger();
export const loops = new Logger();
export const gamemodeLoop = new Logger();
export const lagtesting = new Logger();
