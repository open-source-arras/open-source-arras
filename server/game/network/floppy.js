import { error } from "#utils";

export class Floppy {
    constructor(value = null) {
        this.flagged = true;
        this.value = value;
    }

    valueDifference(newValue) {
        switch (typeof newValue) {
            case "number":
            case "string":
                if (newValue !== this.value) {
                    return true;
                }
                break;
            case "object":
                if (!Array.isArray(newValue)) {
                    error(newValue);
                    throw new Error("[Floppy] Arrays are unsupported!");
                }

                if (newValue.length !== this.value.length) {
                    return true;
                }

                for (let i = 0, len = newValue.length; i < len; i++) {
                    if (newValue[i] !== this.value[i]) {
                        return true;
                    }
                }
                break;
            default:
                error(newValue);
                throw new Error("Unsupported type for a floppyvar!");
        }

        return false;
    }

    update(newValue, force = false) {
        if (this.value == null) {
            this.flagged = true;
            this.value = newValue;
            return true;
        }

        const typeDifference = typeof newValue != typeof this.value;

        const shouldUpdate = force || typeDifference || this.valueDifference(newValue);

        if (shouldUpdate) {
            this.flagged = true;
            this.value = newValue;
        }

        return shouldUpdate;
    }

    publish() {
        if (this.flagged && this.value != null) {
            this.flagged = false;
            return this.value;
        }

        return null;
    }
};
