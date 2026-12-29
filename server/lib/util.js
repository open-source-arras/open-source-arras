export function addArticle(string) {
    const article = /^[aeiou]/i.test(string) ? "an" : "a";
    return `${article} ${string}`;
};

export function getDistance(p1, p2) {
    return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
}

export function getDistanceSquared(p1, p2) {
    return Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2);
}

export function getDirection(p1, p2) {
    return Math.atan2(p2.y - p1.y, p2.x - p1.x);
}

export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

export function lerp(value, target, scale) {
    return value + scale * (target - value);
}

export function listify(list) {
    if (list.length === 0) {
        return "";
    }
    if (list.length === 1) {
        return list[0];
    }
    if (list.length === 2) {
        return `${list[0]} and ${list[1]}`;
    }

    let output = "";
    for (const [i, item] of list.entries()) {
        if (typeof item !== "string") {
            throw Error(`Item #${i + 1} (${item} of list is not a string.`);
        }
        output += i !== list.length - 1 ? `${item}, ` : `and ${item}`;
    }
    return output;
};

export function angleDifference(a1, a2) {
    return ((a2 - a1) % (2 * Math.PI) + Math.PI * 3) % (2 * Math.PI) - Math.PI;
}

export function interpolateAngle(angle, desired, step) {
    return angle + angleDifference(angle, desired) * step;
}

export function averageArray(arr) {
    if (!arr.length) {
        return 0;
    }
    const sum = arr.reduce((a, b) => {
        return a + b;
    });
    return sum / arr.length;
};

export function sumArray(arr) {
    if (!arr.length) {
        return 0;
    }
    const sum = arr.reduce((a, b) => a + b);
    return sum;
};

export function signedSqrt(x) {
    return Math.sign(x) * Math.sqrt(Math.abs(x));
}

// TODO: what the hell is this?
export function getJackpot(x) {
    return x > 39450 ? Math.pow(x - 26300, 0.85) + 26300 : x / 1.5;
}

export function rounder(val, precision = 6) {
    if (Math.abs(val) < 0.00001) {
        val = 0;
    }
    return parseFloat(val.toPrecision(precision));
};

export function key(name) {
    return `\x01${name}\x01`;
};

export function loopSmooth(angle, desired, slowness) {
    return angleDifference(angle, desired) / slowness;
};

/*export function loopClamp(angle, min, max) {
    angle = angle % (Math.PI * 2);
    min = min % (Math.PI * 2); if (min < 0) min += Math.PI * 2;
    max = max % (Math.PI * 2); if (max < 0) max += Math.PI * 2;
    let a = (max - min) % (Math.PI * 2); if (a < 0) a += Math.PI * 2;
    if (angle - min > a) return max;
    if (angle - min < 0) return min;
    return angle;
};*/


/*export function pointInArc(point, givenAngle, allowedDifference) {
    let len = Math.sqrt(point.x * point.x + point.y * point.y);
    let norm = { x: point.x / len, y: point.y / len, };
    let vect = { x: Math.cos(givenAngle), y: Math.sin(givenAngle), };
    let dot = norm.x * vect.x + norm.y * vect.y;
    let a1 = Math.atan2(point.y, point.x);
    let a2 = Math.acos(dot);
    let diff = angleDifference(a1, a2);
};*/

/*export function isInArc(angle, arc) {
    return loopClamp(angle, arc[0], arc[1]) == angle;
};*/

export function deepClone(obj, hash = new WeakMap()) {
    let result;
    // Do not try to clone primitives or functions
    if (Object(obj) !== obj || obj instanceof Function) {
        return obj;
    }
    if (hash.has(obj)) {
        return hash.get(obj);
    } // Cyclic reference
    try { // Try to run constructor (without arguments, as we don't know them)
        result = new obj.constructor();
    } catch { // Constructor failed, create object without running the constructor
        result = Object.create(Object.getPrototypeOf(obj));
    }
    // Optional: support for some standard constructors (extend as desired)
    if (obj instanceof Map) {
        Array.from(obj, ([key, val]) => result.set(deepClone(key, hash), deepClone(val, hash)));
    } else if (obj instanceof Set) {
        Array.from(obj, (key) => result.add(deepClone(key, hash)));
    }
    // Register in hash
    hash.set(obj, result);
    // Clone and assign enumerable own properties recursively
    return Object.assign(result, ...Object.keys(obj).map(
        (key) => ({ [key]: deepClone(obj[key], hash) })));
};

export const serverStartTime = Date.now();
// Get a better logging function
// TODO: What does this do even???
let lastStamp;
export function time() {
    let t = Date.now() - serverStartTime;
    if (lastStamp === undefined) {
        lastStamp = t;
    } else if (t < lastStamp) {
        t = lastStamp + 1;
    }
    lastStamp = t;
    return t;
};

// create a custom timestamp format for log statements
export function log(text) {
    console.log(`[${(time() / 1000).toFixed(3)}]: ${text}`);
};

export function saveToLog(title, description, color) {
    console.log(`[!]: ${title} (#${color.toString(16).padStart(6, "0")})\n :: ${description}`);
};

export function warn(text) {
    console.log(`[${(time() / 1000).toFixed(3)}]: [WARNING]: ${text}`);
};

export function error(text) {
    console.log(text);
};

export function remove(array, index) {
    if (index === array.length - 1) {
        return array.pop();
    }

    const o = array[index];
    array[index] = array.pop();
    return o;
};

export function forcePush(object, property, ...items) {
    if (Array.isArray(object[property])) {
        object[property].push(...items);
    } else {
        object[property] = [...items];
    }
};

export function isStringified(str) {
    try {
        return JSON.parse(str);
    } catch {
        return str;
    }
};
