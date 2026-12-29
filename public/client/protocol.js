const PACKETS = {
    UPLINK: 0x00,
    COMMAND: 0x01,
    KEY_VERIFICATION: 0x02,
    SPAWN_REQUEST: 0x03,
    DOWNLINK: 0x04,
    SPECIAL_KEY: 0x05,
    TOGGLE: 0x06,
    UPGRADE: 0x07,
    SKILL: 0x08,
    LEVEL_UP: 0x09,
    SELF_DESTRUCT: 0x0a,
    ABILITY: 0x0b,
    PLAYER_CHAT: 0x0c,
    NEW_BROADCAST_REQUEST: 0x0d,
    SAVE_SCORE: 0x0e,
    KEY_REQUEST: 0x0f,
    WELCOME: 0x10,
    ACCOUNT_KEY: 0x11,
    ROOM_SETUP: 0x12,
    ROOM_UPDATE: 0x13,
    ROOM_TILE_UPDATE: 0x14,
    SERVER_INFO: 0x15,
    GLOBAL_SERVER_INFO: 0x16,
    FORCE_CAMERA: 0x17,
    SERVER_MESSAGE: 0x18,
    STATUS_MESSAGE: 0x1a,
    MOCKUP: 0x1b,
    BROADCAST: 0x1c,
    DEATH_INFO: 0x1d,
    SYNC_WITH_TANK: 0x1e,
    SCREEN_SHAKE: 0x1f,
    RESET_ENTITIES: 0x20,
    CLEAR_MOCKUP_CACHE: 0x21,
    SERVER_TRAVEL: 0x22,
    KICK: 0x23,
    NAME_COLOR: 0x24,
    OPERATOR_STATUS: 0x25,
    RESET_MINIMAP: 0x26,
    RESET_LEADERBOARD: 0x27,
    SMOOTH_CAMERA_ENABLE: 0x28,
    SMOOTH_CAMERA_DISABLE: 0x29,
    ENTITY_CHAT: 0x2a,
    CLOCK_SYNC: 0x2b,
    PING: 0x2c,
    TANK_TREE: 0x2d,
    DAILY_TANK_AD: 0x2e,
    DAILY_TANK_AD_DONE: 0x2f,
    DAILY_TANK_AD_START: 0x30
};
const protocol = (function() {
    const u32 = new Uint32Array(1);
    const c32 = new Uint8Array(u32.buffer);
    const f32 = new Float32Array(u32.buffer);
    const u16 = new Uint16Array(1);
    const c16 = new Uint8Array(u16.buffer);
    return {
        encode: (message) => {
            const headers = [];
            const headerCodes = [];
            let contentSize = 0;
            let lastTypeCode = 0b1111;
            let repeatTypeCount = 0;
            for (const block of message) {
                let typeCode = 0;
                if (block === 0 || block === false) {
                    typeCode = 0b0000;
                } else if (block === 1 || block === true) {
                    typeCode = 0b0001;
                } else if (typeof block === "number") {
                    if (
                        !Number.isInteger(block) ||
                        block < -0x100000000 ||
                        block >= 0x100000000
                    ) {
                        typeCode = 0b1000;
                        contentSize += 4;
                    } else if (block >= 0) {
                        if (block < 0x100) {
                            typeCode = 0b0010;
                            contentSize++;
                        } else if (block < 0x10000) {
                            typeCode = 0b0100;
                            contentSize += 2;
                        } else if (block < 0x100000000) {
                            typeCode = 0b0110;
                            contentSize += 4;
                        }
                    } else {
                        if (block >= -0x100) {
                            typeCode = 0b0011;
                            contentSize++;
                        } else if (block >= -0x10000) {
                            typeCode = 0b0101;
                            contentSize += 2;
                        } else if (block >= -0x100000000) {
                            typeCode = 0b0111;
                            contentSize += 4;
                        }
                    }
                } else if (typeof block === "string") {
                    let hasUnicode = false;
                    for (let i = 0; i < block.length; i++) {
                        if (block.charAt(i) > "\xff") {
                            hasUnicode = true;
                        } else if (block.charAt(i) === "\x00") {
                            console.error("Null containing string", block);
                            throw new Error("Null containing string");
                        }
                    }
                    if (!hasUnicode && block.length <= 1) {
                        typeCode = 0b1001;
                        contentSize++;
                    } else if (hasUnicode) {
                        typeCode = 0b1011;
                        contentSize += block.length * 2 + 2;
                    } else {
                        typeCode = 0b1010;
                        contentSize += block.length + 1;
                    }
                } else {
                    console.error("Unencodable data type:", block);
                    const packetType = message[0];
                    console.error(`Packet type: ${packetType}`);
                    console.error(`Unencoded packet: \n${message.join(" ")}`);
                    if (packetType === PACKETS.UPLINK) {
                        console.error("\nThis is a UPLINK packet. Typically, the error comes from an invalid value in the socket's view data, meaning it's related to entities.");
                        console.error("For that, check socket.js flatten() for invalid values. These are because the corresponding values in entity.js Entity.prototype.camera() are also invalid.");
                        console.error("It's advised to count forwards or backwards from the easily discernable values of 65536 for health/shield fraction and #FFFFFF (or another color hexcode) for names.\n");
                    }
                    throw "Unencodable data type";
                }
                headers.push(typeCode);
                if (typeCode === lastTypeCode) {
                    repeatTypeCount++;
                } else {
                    headerCodes.push(lastTypeCode);
                    if (repeatTypeCount >= 1) {
                        while (repeatTypeCount > 19) {
                            headerCodes.push(0b1110);
                            headerCodes.push(15);
                            repeatTypeCount -= 19;
                        }
                        if (repeatTypeCount === 1) {
                            headerCodes.push(lastTypeCode);
                        } else if (repeatTypeCount === 2) {
                            headerCodes.push(0b1100);
                        } else if (repeatTypeCount === 3) {
                            headerCodes.push(0b1101);
                        } else if (repeatTypeCount < 20) {
                            headerCodes.push(0b1110);
                            headerCodes.push(repeatTypeCount - 4);
                        }
                    }
                    repeatTypeCount = 0;
                    lastTypeCode = typeCode;
                }
            }
            headerCodes.push(lastTypeCode);
            if (repeatTypeCount >= 1) {
                while (repeatTypeCount > 19) {
                    headerCodes.push(0b1110);
                    headerCodes.push(15);
                    repeatTypeCount -= 19;
                }
                if (repeatTypeCount === 1) {
                    headerCodes.push(lastTypeCode);
                } else if (repeatTypeCount === 2) {
                    headerCodes.push(0b1100);
                } else if (repeatTypeCount === 3) {
                    headerCodes.push(0b1101);
                } else if (repeatTypeCount < 20) {
                    headerCodes.push(0b1110);
                    headerCodes.push(repeatTypeCount - 4);
                }
            }
            headerCodes.push(0b1111);
            if (headerCodes.length % 2 === 1) {
                headerCodes.push(0b1111);
            }

            const output = new Uint8Array((headerCodes.length >> 1) + contentSize);
            for (let i = 0; i < headerCodes.length; i += 2) {
                const upper = headerCodes[i];
                const lower = headerCodes[i + 1];
                output[i >> 1] = (upper << 4) | lower;
            }
            let index = headerCodes.length >> 1;
            for (let i = 0; i < headers.length; i++) {
                const block = message[i];
                switch (headers[i]) {
                    case 0b0000:
                    case 0b0001:
                        break;
                    case 0b0010:
                    case 0b0011:
                        output[index++] = block;
                        break;
                    case 0b0100:
                    case 0b0101:
                        u16[0] = block;
                        output.set(c16, index);
                        index += 2;
                        break;
                    case 0b0110:
                    case 0b0111:
                        u32[0] = block;
                        output.set(c32, index);
                        index += 4;
                        break;
                    case 0b1000:
                        f32[0] = block;
                        output.set(c32, index);
                        index += 4;
                        break;
                    case 0b1001:
                        const byte = block.length === 0 ? 0 : block.charCodeAt(0);
                        output[index++] = byte;
                        break;
                    case 0b1010:
                        for (let i = 0; i < block.length; i++) {
                            output[index++] = block.charCodeAt(i);
                        }
                        output[index++] = 0;
                        break;
                    case 0b1011:
                        for (let i = 0; i < block.length; i++) {
                            const charCode = block.charCodeAt(i);
                            output[index++] = charCode & 0xff;
                            output[index++] = charCode >> 8;
                        }
                        output[index++] = 0;
                        output[index++] = 0;
                        break;
                }
            }

            return output;
        },
        decode: (packet) => {
            const data = new Uint8Array(packet);
            if (data[0] >> 4 !== 0b1111) {
                return null;
            }
            const headers = [];
            let lastTypeCode = 0b1111;
            let index = 0;
            let consumedHalf = true;
            while (true) {
                if (index >= data.length) {
                    return null;
                }
                let typeCode = data[index];
                if (consumedHalf) {
                    typeCode &= 0b1111;
                    index++;
                } else {
                    typeCode >>= 4;
                }
                consumedHalf = !consumedHalf;
                if ((typeCode & 0b1100) === 0b1100) {
                    if (typeCode === 0b1111) {
                        if (consumedHalf) {
                            index++;
                        }
                        break;
                    }
                    let repeat = typeCode - 10; // 0b1100 - 2
                    if (typeCode === 0b1110) {
                        if (index >= data.length) {
                            return null;
                        }
                        let repeatCode = data[index];
                        if (consumedHalf) {
                            repeatCode &= 0b1111;
                            index++;
                        } else {
                            repeatCode >>= 4;
                        }
                        consumedHalf = !consumedHalf;
                        repeat += repeatCode;
                    }
                    for (let i = 0; i < repeat; i++) {
                        headers.push(lastTypeCode);
                    }
                } else {
                    headers.push(typeCode);
                    lastTypeCode = typeCode;
                }
            }
            const output = [];
            for (const header of headers) {
                switch (header) {
                    case 0b0000:
                        output.push(0);
                        break;
                    case 0b0001:
                        output.push(1);
                        break;
                    case 0b0010:
                        output.push(data[index++]);
                        break;
                    case 0b0011:
                        output.push(data[index++] - 0x100);
                        break;
                    case 0b0100:
                        c16[0] = data[index++];
                        c16[1] = data[index++];
                        output.push(u16[0]);
                        break;
                    case 0b0101:
                        c16[0] = data[index++];
                        c16[1] = data[index++];
                        output.push(u16[0] - 0x10000);
                        break;
                    case 0b0110:
                        c32[0] = data[index++];
                        c32[1] = data[index++];
                        c32[2] = data[index++];
                        c32[3] = data[index++];
                        output.push(u32[0]);
                        break;
                    case 0b0111:
                        c32[0] = data[index++];
                        c32[1] = data[index++];
                        c32[2] = data[index++];
                        c32[3] = data[index++];
                        output.push(u32[0] - 0x100000000);
                        break;
                    case 0b1000:
                        c32[0] = data[index++];
                        c32[1] = data[index++];
                        c32[2] = data[index++];
                        c32[3] = data[index++];
                        output.push(f32[0]);
                        break;
                    case 0b1001: {
                        const byte = data[index++];
                        output.push(byte === 0 ? "" : String.fromCharCode(byte));
                    }
                        break;
                    case 0b1010: {
                        let string = "";
                        let byte = 0;
                        while (byte = data[index++]) {
                            string += String.fromCharCode(byte);
                        }
                        output.push(string);
                    }
                        break;
                    case 0b1011: {
                        let string = "";
                        let byte = 0;
                        while (byte = data[index++] | (data[index++] << 8)) {
                            string += String.fromCharCode(byte);
                        }
                        output.push(string);
                    }
                        break;
                }
            }
            return output;
        }
    };
})();
export { protocol, PACKETS };