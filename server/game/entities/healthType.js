import { clamp } from "../../lib/util.js";

export class HealthType {
    constructor(health, isDynamic) {
        this.max = health;
        this.amount = health;
        this.isDynamic = isDynamic;
        this.regen = 0;
    }
    set(health, regen = 0) {
        this.amount = this.max ? (this.amount / this.max) * health : health;
        this.max = health;
        this.regen = regen;
    }
    display() {
        return this.max ? this.amount / this.max : 0;
    }
    getDamage(amount, capped = true) {
        const damageToMax = this.amount - this.max;
        if (!this.isDynamic) {
            return Math.max(
                capped ? Math.min(amount, this.amount) : amount,
                damageToMax);
        }

        return Math.max(capped
            ? Math.min(amount * this.permeability, this.amount)
            : amount * this.permeability,
        damageToMax);
    }
    regenerate(boost = false) {
        boost /= 2;
        const cons = 5;
        if (!this.isDynamic) {
            if (this.amount < this.max && this.amount) {
                this.amount += cons * boost;
            }
        } else {
            if (this.amount <= 0) {
                this.amount = 0.0001;
            } else if (this.amount >= this.max) {
                this.amount = this.max;
            } else {
                // this regen multiplier is this curve: https://www.desmos.com/calculator/ghjggwdp6h
                const r = this.amount / this.max;
                const regenMultiplier = Math.exp(Math.pow(Math.sqrt(r / 2) - 0.4, 2) * -50);
                this.amount += cons * (this.regen * regenMultiplier / 3 + (r * this.max) / 150 + boost);
            }
        }
        this.amount = clamp(this.amount, 0, this.max);
    }
    get permeability() {
        if (!this.isDynamic) {
            return 1;
        }
        return this.max ? clamp(this.amount / this.max, 0, 1) : 0;
    }
    get ratio() {
        return this.max ? clamp(1 - Math.pow(this.amount / this.max - 1, 4), 0, 1) : 0;
    }
}
