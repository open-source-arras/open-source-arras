import { Gun } from "./gun.js";
import { Vector } from "#entities/vector.js";
import { Color } from "../../miscFiles/color.js";
import { Entity } from "#entities/entity.js";
import { ensureIsClass } from "#globals";

export class Prop {
    constructor(position, bond) {
        this.guns = [];
        this.id = Entity.entitiesIdLog++;
        this.color = new Color("grey");
        this.borderless = false;
        this.drawFill = true;
        this.strokeWidth = 1;

        // Bind prop
        this.bond = bond;
        this.bond.props.set(this.id, this);
        if (this.bond.cameraInfo) {
            this.bond.cameraInfo.guns = null;
        }
        // Get my position.
        if (Array.isArray(position)) {
            position = {
                SIZE: position[0],
                X: position[1],
                Y: position[2],
                ANGLE: position[3],
                LAYER: position[4]
            };
        }
        position.SIZE ??= 10;
        position.X ??= 0;
        position.Y ??= 0;
        position.ANGLE ??= 0;
        position.LAYER ??= 0;
        const _off = new Vector(position.X, position.Y);
        this.bound = {
            size: position.SIZE / 20,
            angle: position.ANGLE * Math.PI / 180,
            direction: _off.direction,
            offset: _off.length / 10,
            layer: position.LAYER
        };
        // Initalize.
        this.facing = 0;
        this.x = 0;
        this.y = 0;
        this.size = 1;
        this.realSize = 1;
        this.settings = {};
        this.settings.mirrorMasterAngle = true;
        this.upgrades = [];
        this.turrets = [];
        this.props = [];
    }
    define(def) {
        const set = ensureIsClass(def);

        if (set.PARENT != null) {
            if (Array.isArray(set.PARENT)) {
                for (let i = 0; i < set.PARENT.length; i++) {
                    this.define(set.PARENT[i], false);
                }
            } else {
                this.define(set.PARENT, false);
            }
        }
        if (set.index != null) {
            this.index = set.index.toString();
        }
        if (set.SHAPE != null) {
            this.shape = typeof set.SHAPE === "number" ? set.SHAPE : 0;
            this.shapeData = set.SHAPE;
        }
        this.imageInterpolation = set.IMAGE_INTERPOLATION != null ? set.IMAGE_INTERPOLATION : "bilinear";
        if (set.COLOR != null) {
            this.color.interpret(set.COLOR);
        }
        if (set.STROKE_WIDTH != null) {
            this.strokeWidth = set.STROKE_WIDTH;
        }
        if (set.BORDERLESS != null) {
            this.borderless = set.BORDERLESS;
        }
        if (set.DRAW_FILL != null) {
            this.drawFill = set.DRAW_FILL;
        }
        if (set.GUNS != null) {
            const newGuns = [];
            for (let i = 0; i < set.GUNS.length; i++) {
                newGuns.push(new Gun(this, set.GUNS[i]));
            }
            this.guns = newGuns;
            if (this.cameraInfo) {
                this.cameraInfo.guns = null;
            }
        }
    }
    camera() {
        if (!this.cameraInfo) {
            this.cameraInfo = { guns: null };
        }
        const info = this.cameraInfo;
        if (!info.guns) {
            info.guns = [];
            for (const gun of this.guns) {
                info.guns.push(gun.getPhotoInfo());
            }
        }
        info.type = 0x01;
        info.id = this.id;
        info.index = this.index;
        info.size = this.size;
        info.realSize = this.realSize;
        info.facing = this.facing;
        info.angle = this.bound.angle;
        info.direction = this.bound.direction;
        info.offset = this.bound.offset;
        info.sizeFactor = this.bound.size;
        info.mirrorMasterAngle = this.settings.mirrorMasterAngle;
        info.layer = this.bound.layer;
        info.color = this.color.compiled;
        info.strokeWidth = this.strokeWidth;
        info.borderless = this.borderless;
        info.drawFill = this.drawFill;
        for (const gun of this.guns) {
            gun.getPhotoInfo();
        }
        info.turrets = this.turrets;
        return info;
    }
}
