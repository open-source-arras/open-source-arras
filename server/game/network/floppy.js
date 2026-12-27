import { error } from "#utils";

export class Floppy {
    constructor(value = null) {
        this.flagged = true;
        this.value = value;
    }

    update(newValue, force = false) {
        let shouldUpdate = force;
        if (this.value == null) {
            shouldUpdate = true;
        } else {
            if (typeof newValue != typeof this.value) {
                shouldUpdate = true;
            }

            switch (typeof newValue) {
                case "number":
                case "string":
                    if (newValue !== this.value) {
                        shouldUpdate = true;
                    }
                    break;
                case "object":
                    if (!Array.isArray(newValue)) {
                        error(newValue);
                        throw new Error("Unsupported type for a floppyvar!");
                    }
                    if (newValue.length !== this.value.length) {
                        shouldUpdate = true;
                    } else {
                        for (let i = 0, len = newValue.length; i < len; i++) {
                            if (newValue[i] !== this.value[i]) {
                                shouldUpdate = true;
                            }
                        }
                    }
                    break;
                default:
                    error(newValue);
                    throw new Error("Unsupported type for a floppyvar!");
            }
        }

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
