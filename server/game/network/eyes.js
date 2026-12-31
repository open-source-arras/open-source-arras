import { Config } from "#config";
import { network } from "#game/debug/logs.js";
import { newBanId } from "#lib/banId.js";
import { PACKETS } from "#lib/fasttalk.js";
import { gameManager } from "#server/game.js";
import { Gui } from "#network/gui.js";

export class Eyes {
    constructor(socket) {
        this.socket = socket;
        this.lastVisibleUpdate = 0;
        this.nearby = new Map();
        this.visible = [];
        gameManager.views.push(this);
    }


    flattenNew(entity, player, photo, id = photo.id) {
        const output = [id, 0, photo.type];
        let flags = 0;

        if (photo.type & 0x01) { // Turrets
            flags = 0b1111111111111;
            output.push(
                photo.facing,
                photo.layer,
                photo.index,
                photo.color,
                photo.size,
                photo.realSize,
                photo.sizeFactor,
                photo.angle,
                photo.direction,
                photo.offset,
                photo.mirrorMasterAngle,
                photo.guns.length,
                ...photo.guns.flatMap((gun, i) => [
                    i,
                    0b11111111111111,
                    gun.time,
                    gun.power,
                    gun.color,
                    gun.alpha,
                    gun.strokeWidth,
                    gun.drawFill,
                    gun.drawAbove,
                    gun.length,
                    gun.width,
                    gun.aspect,
                    gun.angle,
                    gun.direction,
                    gun.offset,
                    gun.layer
                ]),
                photo.turrets.length,
                ...photo.turrets.flatMap((turret, i) => this.flattenNew(entity, player, turret, i))
            );
        } else {
            flags = 0b111111111110111111; // holy magic value
            output.push(
                photo.x,
                photo.y,
                photo.vx,
                photo.vy,
                photo.facing,
                photo.vfacing
            );
            if (photo.type & 0x04) {
                flags |= 2 ** 6;
                output.push(photo.score);
            }
            output.push(
                Math.ceil(65535 * photo.health),
                Math.ceil(65535 * photo.shield),
                player.body != null &&
                entity.alpha < 1 ?
                    Math.round(255 * this.socket.socketManager.getInvisEntityAlpha(player, entity, player.body.settings.canSeeInvisible)) :
                    Math.ceil(255 * photo.alpha),
                photo.size,
                photo.index,
                photo.guns.length,
                ...photo.guns.flatMap((gun, i) => [
                    i,
                    0b11111111111111,
                    gun.time,
                    gun.power,
                    gun.color,
                    gun.alpha,
                    gun.strokeWidth,
                    gun.drawFill,
                    gun.drawAbove,
                    gun.length,
                    gun.width,
                    gun.aspect,
                    gun.angle,
                    gun.direction,
                    gun.offset,
                    gun.layer
                ]),
                photo.turrets.length,
                ...photo.turrets.flatMap((turret, i) => this.flattenNew(entity, player, turret, i)),
                player.body != null &&
                player.body.id === entity.master.id &&
                player.command.autospin ?
                    true :
                    Boolean(photo.twiggle),
                player.body != null &&
                player.body.team === entity.source.team &&
                (Config.groups || (Config.mode == "ffa" || Config.mode == "clan" && !Config.tag)) ?
                    player.teamColor :
                    photo.color,
                Boolean(photo.invuln),
                photo.layer
            );
            if (photo.type & 0x04) {
                flags |= 2 ** 18;
                output.push(photo.name);
            }
            if (photo.buildingMode) {
                flags |= 2 ** 19;
                output.push(photo.building);
            }
        } // TODO: ignore default values
        output[1] = flags;
        return output;
    }

    flattenDelta(entity, player, currentPhoto, newPhoto, id = newPhoto.id) {
        if (newPhoto.index !== currentPhoto.index) {
            return this.flattenNew(entity, player, newPhoto, id);
        } // We refresh everything so nothing goes wrong
        const output = [id, 0, newPhoto.type];
        let flags = 0;

        if (newPhoto.type & 0x01) { // Turrets
            if (newPhoto.facing !== currentPhoto.facing) {
                flags |= 2 ** 0;
                output.push(newPhoto.facing);
            }
            if (newPhoto.layer !== currentPhoto.layer) {
                flags |= 2 ** 1;
                output.push(newPhoto.layer);
            }
            if (newPhoto.index !== currentPhoto.index) {
                flags |= 2 ** 2;
                output.push(newPhoto.index);
            }
            if (newPhoto.color !== currentPhoto.color) {
                flags |= 2 ** 3;
                output.push(newPhoto.color);
            }
            if (newPhoto.size !== currentPhoto.size) {
                flags |= 2 ** 4;
                output.push(newPhoto.size);
            }
            if (newPhoto.realSize !== currentPhoto.realSize) {
                flags |= 2 ** 5;
                output.push(newPhoto.realSize);
            }
            if (newPhoto.sizeFactor !== currentPhoto.sizeFactor) {
                flags |= 2 ** 6;
                output.push(newPhoto.sizeFactor);
            }
            if (newPhoto.angle !== currentPhoto.angle) {
                flags |= 2 ** 7;
                output.push(newPhoto.angle);
            }
            if (newPhoto.direction !== currentPhoto.direction) {
                flags |= 2 ** 8;
                output.push(newPhoto.direction);
            }
            if (newPhoto.offset !== currentPhoto.offset) {
                flags |= 2 ** 9;
                output.push(newPhoto.offset);
            }
            if (newPhoto.mirrorMasterAngle !== currentPhoto.mirrorMasterAngle) {
                flags |= 2 ** 10;
                output.push(newPhoto.mirrorMasterAngle);
            }
            const guns = [];
            let guntotal = 0;
            for (let i = 0; i < newPhoto.guns.length; i++) {
                const currentGun = currentPhoto.guns[i];
                const newGun = newPhoto.guns[i];

                const gun = [];
                let gunFlags = 0;

                if (newGun.time !== currentGun.time) {
                    gunFlags |= 2 ** 0;
                    gun.push(newGun.time);
                }
                if (newGun.power !== currentGun.power) {
                    gunFlags |= 2 ** 1;
                    gun.push(newGun.power);
                }
                if (newGun.color !== currentGun.color) {
                    gunFlags |= 2 ** 2;
                    gun.push(newGun.color);
                }
                if (newGun.alpha !== currentGun.alpha) {
                    gunFlags |= 2 ** 3;
                    gun.push(newGun.alpha);
                }
                if (newGun.strokeWidth !== currentGun.strokeWidth) {
                    gunFlags |= 2 ** 4;
                    gun.push(newGun.strokeWidth);
                }
                if (newGun.drawFill !== currentGun.drawFill) {
                    gunFlags |= 2 ** 5;
                    gun.push(newGun.drawFill);
                }
                if (newGun.drawAbove !== currentGun.drawAbove) {
                    gunFlags |= 2 ** 6;
                    gun.push(newGun.drawAbove);
                }
                if (newGun.length !== currentGun.length) {
                    gunFlags |= 2 ** 7;
                    gun.push(newGun.length);
                }
                if (newGun.width !== currentGun.width) {
                    gunFlags |= 2 ** 8;
                    gun.push(newGun.width);
                }
                if (newGun.aspect !== currentGun.aspect) {
                    gunFlags |= 2 ** 9;
                    gun.push(newGun.aspect);
                }
                if (newGun.angle !== currentGun.angle) {
                    gunFlags |= 2 ** 10;
                    gun.push(newGun.angle);
                }
                if (newGun.direction !== currentGun.direction) {
                    gunFlags |= 2 ** 11;
                    gun.push(newGun.direction);
                }
                if (newGun.offset !== currentGun.offset) {
                    gunFlags |= 2 ** 12;
                    gun.push(newGun.offset);
                }
                if (newGun.layer !== currentGun.layer) {
                    gunFlags |= 2 ** 13;
                    gun.push(newGun.layer);
                }
                if (gunFlags > 0) {
                    guns.push(i, gunFlags, ...gun);
                    guntotal++;
                }
            }
            if (guns.length > 0) {
                flags |= 2 ** 11;
                output.push(guntotal, ...guns);
            }

            const turrets = [];
            let turretsTotal = 0;
            for (let i = 0; i < newPhoto.turrets.length; i++) {
                const turret = this.flattenDelta(entity, player, currentPhoto.turrets[i], newPhoto.turrets[i], i);
                if (turret.length > 2) {
                    turrets.push(...turret);
                    turretsTotal++;
                }
            }
            if (turrets.length > 0) {
                flags |= 2 ** 12;
                output.push(turretsTotal, ...turrets);
            }
        } else {
            if (newPhoto.x !== currentPhoto.x) {
                flags |= 2 ** 0;
                output.push(newPhoto.x);
            }
            if (newPhoto.y !== currentPhoto.y) {
                flags |= 2 ** 1;
                output.push(newPhoto.y);
            }
            if (newPhoto.vx !== currentPhoto.vx) {
                flags |= 2 ** 2;
                output.push(newPhoto.vx);
            }
            if (newPhoto.vy !== currentPhoto.vy) {
                flags |= 2 ** 3;
                output.push(newPhoto.vy);
            }
            if (newPhoto.facing !== currentPhoto.facing) {
                flags |= 2 ** 4;
                output.push(newPhoto.facing);
            }
            if (newPhoto.vfacing !== currentPhoto.vfacing) {
                flags |= 2 ** 5;
                output.push(newPhoto.vfacing);
            }
            if (newPhoto.type & 0x04 && newPhoto.score !== currentPhoto.score) {
                flags |= 2 ** 6;
                output.push(newPhoto.score);
            }
            if (newPhoto.health !== currentPhoto.health) {
                flags |= 2 ** 7;
                output.push(Math.ceil(65535 * newPhoto.health));
            }
            if (newPhoto.shield !== currentPhoto.shield) {
                flags |= 2 ** 8;
                output.push(Math.ceil(65535 * newPhoto.shield));
            }
            if (newPhoto.alpha !== currentPhoto.alpha) {
                flags |= 2 ** 9;
                output.push(
                    player.body != null &&
                    entity.alpha < 1 ?
                        Math.round(255 * this.socket.socketManager.getInvisEntityAlpha(player, entity, player.body.settings.canSeeInvisible)) :
                        Math.ceil(255 * newPhoto.alpha)
                );
            }
            if (newPhoto.size !== currentPhoto.size) {
                flags |= 2 ** 10;
                output.push(newPhoto.size);
            }
            if (newPhoto.index !== currentPhoto.index) {
                flags |= 2 ** 11;
                output.push(newPhoto.index);
            }
            const guns = [];
            let guntotal = 0;
            for (let i = 0; i < newPhoto.guns.length; i++) {
                const currentGun = currentPhoto.guns[i];
                const newGun = newPhoto.guns[i];

                const gun = [];
                let gunFlags = 0;

                if (newGun.time !== currentGun.time) {
                    gunFlags |= 2 ** 0;
                    gun.push(newGun.time);
                }
                if (newGun.power !== currentGun.power) {
                    gunFlags |= 2 ** 1;
                    gun.push(newGun.power);
                }
                if (newGun.color !== currentGun.color) {
                    gunFlags |= 2 ** 2;
                    gun.push(newGun.color);
                }
                if (newGun.alpha !== currentGun.alpha) {
                    gunFlags |= 2 ** 3;
                    gun.push(newGun.alpha);
                }
                if (newGun.strokeWidth !== currentGun.strokeWidth) {
                    gunFlags |= 2 ** 4;
                    gun.push(newGun.strokeWidth);
                }
                if (newGun.drawFill !== currentGun.drawFill) {
                    gunFlags |= 2 ** 5;
                    gun.push(newGun.drawFill);
                }
                if (newGun.drawAbove !== currentGun.drawAbove) {
                    gunFlags |= 2 ** 6;
                    gun.push(newGun.drawAbove);
                }
                if (newGun.length !== currentGun.length) {
                    gunFlags |= 2 ** 7;
                    gun.push(newGun.length);
                }
                if (newGun.width !== currentGun.width) {
                    gunFlags |= 2 ** 8;
                    gun.push(newGun.width);
                }
                if (newGun.aspect !== currentGun.aspect) {
                    gunFlags |= 2 ** 9;
                    gun.push(newGun.aspect);
                }
                if (newGun.angle !== currentGun.angle) {
                    gunFlags |= 2 ** 10;
                    gun.push(newGun.angle);
                }
                if (newGun.direction !== currentGun.direction) {
                    gunFlags |= 2 ** 11;
                    gun.push(newGun.direction);
                }
                if (newGun.offset !== currentGun.offset) {
                    gunFlags |= 2 ** 12;
                    gun.push(newGun.offset);
                }
                if (newGun.layer !== currentGun.layer) {
                    gunFlags |= 2 ** 13;
                    gun.push(newGun.layer);
                }
                if (gunFlags > 0) {
                    guns.push(i, gunFlags, ...gun);
                    guntotal++;
                }
            }
            if (guns.length > 0) {
                flags |= 2 ** 12;
                output.push(guntotal, ...guns);
            }

            const turrets = [];
            let turretsTotal = 0;
            for (let i = 0; i < newPhoto.turrets.length; i++) {
                const turret = this.flattenDelta(entity, player, currentPhoto.turrets[i], newPhoto.turrets[i], i);
                if (turret.length > 2) {
                    turrets.push(...turret);
                    turretsTotal++;
                }
            }
            if (turrets.length > 0) {
                flags |= 2 ** 13;
                output.push(turretsTotal, ...turrets);
            }

            if (newPhoto.twiggle !== currentPhoto.twiggle) { // TODO: try to put inside GUI code
                flags |= 2 ** 14;
                output.push(
                    player.body != null &&
                    player.body.id === entity.master.id &&
                    player.command.autospin ?
                        true :
                        newPhoto.twiggle
                );
            }
            if (newPhoto.color !== currentPhoto.color) {
                flags |= 2 ** 15;
                output.push(
                    player.body != null &&
                    player.body.team === entity.source.team &&
                    (Config.groups || (Config.mode == "ffa" || Config.mode == "clan" && !Config.tag)) ?
                        player.teamColor :
                        newPhoto.color
                );
            }
            if (newPhoto.invuln !== currentPhoto.invuln) {
                flags |= 2 ** 16;
                output.push(newPhoto.invuln);
            }
            if (newPhoto.layer !== currentPhoto.layer) {
                flags |= 2 ** 17;
                output.push(newPhoto.layer);
            }
            if (newPhoto.type & 0x04 && newPhoto.name !== currentPhoto.name) {
                flags |= 2 ** 18;
                output.push(newPhoto.name);
            }
            if (newPhoto.building !== currentPhoto.building) {
                flags |= 2 ** 19;
                output.push(newPhoto.building);
            }
        }

        output[1] = flags;
        return output;
    }

    getNearby() {
        return this.nearby;
    }

    add(e) {
        if (this.check(this.socket.camera, e)) {
            this.nearby.set(e.id, e);
        }
    }

    remove(e) {
        this.nearby.delete(e.id);
    }

    check(e) {
        const fov =
            Math.min(this.socket.camera.fov, Config.max_fov) * (gameManager.arenaClosed ? 1.6 : 1);
        return (
            Math.abs(e.x - this.socket.camera.x) < fov / 2 + Config.view_extra_margin + 1.5 * e.size &&
            Math.abs(e.y - this.socket.camera.y) < (fov * 9) / 32 + Config.view_extra_margin + 1.5 * e.size
        );
    }

    die(player) {
        // The only reason this exist is because of bacteria's abilities.
        // TODO: maybe fix bacteria instead of having TO MODIFY NETCODE FOR ONE SPECIFIC TANK.
        this.socket.status.deceased = true;
        this.socket.status.isAFK = false;
        const delay = (Config.instant_respawn ? 0 : 3000) + (Config.force_adblock_message && Config.respawn_delay < 5 ? 5 : Config.respawn_delay) * 1000;
        if (delay > 0) {
            this.socket.status.readyToSpawn = false;
            setTimeout(() => {
                this.socket.status.readyToSpawn = true;
            }, delay);
        }
        if (Config.clan_wars) {
            Config.clan_wars_ft.remove(player.body);
        }
        this.socket.talk(PACKETS.DEATH_INFO, ...player.records());
        this.socket.status.saveCode = null;
        player.body = null;
        this.socket.status.deathTime = performance.now();
        if (Config.tartarus) {
            const banId = newBanId("user");
            this.socket.permaban("Player died in Tartarus.", banId);
        }
    }

    becomeBulletChildren() {
        const player = this.socket.player;
        const a = player.body.bulletchildren[player.body.bulletchildren.length - 1];
        if (a !== undefined && a !== null) {
            a.parent = a;
            a.source = a;
            a.bulletparent = a;
            a.settings.connectChildrenOnCamera = true;
            a.settings.persistsAfterDeath = true;

            let newchildren = player.body.bulletchildren;

            newchildren = newchildren.filter(
                (e) => e.id !== a.id && e !== null && e.master === a.master
            );
            const removedchildren = newchildren.filter((e) => e.master !== a.master);
            a.bulletchildren = newchildren;
            removedchildren.forEach((e) => {
                e.master = e;
                e.destroy();
            });
            a.bulletchildren.forEach((e) => {
                e.source = a;
                e.bulletparent = a;
                e.parent = a;
            });

            const become = a;
            become.controllers = [];
            player.body = become;
            player.body.become(this.socket.player);
            player.body.isPlayer = true;
            player.body.socket = this.socket;
            player.gui = new Gui(player, this.socket.socketManager);
            player.body.refreshBodyAttributes();
        } else {
            this.die();
        }
    }

    gazeUpon(updateCam = false) {
        network.set();
        const lastCycle = gameManager.room.lastCycle;
        this.socket.camera.lastUpdate = lastCycle;
        this.socket.status.receiving++;
        const player = this.socket.player;
        const camera = this.socket.camera;
        let fovNow = camera.fov;
        if (player.body != null) {
            if (player.body.isDead()) {
                if (player.body.store && player.body.store.dragInterval) {
                    clearInterval(player.body.store.dragInterval);
                    delete player.body.store.dragInterval;
                }

                if (player.body.master.label == "Bacteria") {
                    // Why not trigger bacteria's abilities :) // (WHY IS THIS A LABEL CHECK)
                    // TODO: DONT MAKE THIS SPECIFIC TO BACTERIA
                    this.becomeBulletChildren();
                } else {
                    this.die(player);
                }
            } else if (player.body.photo) {
                const x = player.body.cameraOverrideX ?? player.body.photo.x;
                const y = player.body.cameraOverrideY ?? player.body.photo.y;

                camera.x = x;
                camera.y = y;
                camera.vx = player.body.photo.vx;
                camera.vy = player.body.photo.vy;
                camera.scoping = player.body.cameraOverrideX !== null;
                fovNow = player.body.fov;
                player.viewId = player.body.id;
            }
        }
        if (player.body == null) {
            fovNow = 2000;
            camera.scoping = false;
            if (this.socket.spectateEntity != null) {
                if (this.socket.spectateEntity) {
                    camera.x = this.socket.spectateEntity.x;
                    camera.y = this.socket.spectateEntity.y;
                }
            }
        }
        if (fovNow > Config.max_fov) {
            fovNow = Config.max_fov;
        }

        camera.fov += Math.max((fovNow - camera.fov) / 30, fovNow - camera.fov);
        if (camera.lastUpdate - this.lastVisibleUpdate > Config.visibleListInterval) {
            this.lastVisibleUpdate = camera.lastUpdate;
            console.log("UPDATING");
            // Reuse the nearby array instead of recreating it
            this.nearby.clear();
        }
        /*const lastCycle = gameManager.room.lastCycle;
        this.socket.camera.lastUpdate = lastCycle;
        this.socket.status.receiving++;
        const player = this.socket.player;
        const camera = this.socket.camera;
        let fovNow = camera.fov;
        if (player.body != null) {
            if (player.body.isDead()) {
                if (player.body.store && player.body.store.dragInterval) {
                    clearInterval(player.body.store.dragInterval);
                    delete player.body.store.dragInterval;
                }

                if (player.body.master.label == "Bacteria") {
                    // Why not trigger bacteria's abilities :) // (WHY IS THIS A LABEL CHECK)
                    // TODO: DONT MAKE THIS SPECIFIC TO BACTERIA
                    this.becomeBulletChildren();
                } else {
                    this.die(player);
                }
            } else if (player.body.photo) {
                const x = player.body.cameraOverrideX ?? player.body.photo.x;
                const y = player.body.cameraOverrideY ?? player.body.photo.y;

                camera.x = x;
                camera.y = y;
                camera.vx = player.body.photo.vx;
                camera.vy = player.body.photo.vy;
                camera.scoping = player.body.cameraOverrideX !== null;
                fovNow = player.body.fov;
                player.viewId = player.body.id;
            }
        }
        if (player.body == null) {
            fovNow = 2000;
            camera.scoping = false;
            if (this.socket.spectateEntity != null) {
                if (this.socket.spectateEntity) {
                    camera.x = this.socket.spectateEntity.x;
                    camera.y = this.socket.spectateEntity.y;
                }
            }
        }
        if (fovNow > Config.max_fov) {
            fovNow = Config.max_fov;
        }
        // The only reason this exists is because the client is smoothing to its updated fov, and so server does it the same.
        // TODO: Investigation, what?
        camera.fov += Math.max((fovNow - camera.fov) / 30, fovNow - camera.fov);
        if (camera.fov > Config.max_fov) {
            camera.fov = Config.max_fov;
        }

        const dx = camera.x - this.lastNearX;
        const dy = camera.y - this.lastNearY;
        if (
            camera.lastUpdate - this.lastVisibleUpdate >
            Config.visible_list_interval ||
            dx * dx + dy * dy > CAMERA_JUMP_THRESHOLD
        ) {
            this.lastVisibleUpdate = camera.lastUpdate;
            this.lastNearX = camera.x;
            this.lastNearY = camera.y;
            this.nearby.clear();
            const camFovBroad =
                Math.min(camera.fov, Config.max_fov) *
                (gameManager.arenaClosed ? 1.6 : 1);
            const camXBound = camFovBroad / 2 + Config.view_extra_margin + 250;
            const camYBound =
                (camFovBroad * 9) / 32 + Config.view_extra_margin + 250;
            for (const entity of viewGrid.query(
                camera.x - camXBound,
                camera.y - camYBound,
                camera.x + camXBound,
                camera.y + camYBound
            )) {
                this.nearby.set(entity.id, entity);
            }
        }

        this.visible.length = 0;

        const camX = camera.x;
        const camY = camera.y;
        const camFov = Math.min(camera.fov, Config.max_fov);
        const fovDiv = camFov / 2 + Config.view_extra_margin;
        const fovDivY = (camFov * 9) / 32 + Config.view_extra_margin;
        const mockupsToSend = new Set();

        for (const entity of this.nearby.values()) {
            // Never broadcast the dead: a destroyed body can linger in the
            // per-socket nearby cache until its refresh, and re-sending it
            // as created resurrects it client-side as a ghost.
            // Removals still flow, so the death fade still plays once.
            if (
                entity.isGhost ||
                (typeof entity.isDead === "function" && entity.isDead())
            ) {
                continue;
            }
            if (
                entity.settings.fullyInvisible &&
                entity.alpha <= 0 &&
                !(player.body && player.body.settings.canSeeInvisible)
            ) {
                continue;
            }
            if (
                entity.photo &&
                Math.abs(entity.x - camX) < fovDiv + 1.5 * entity.size &&
                Math.abs(entity.y - camY) < fovDivY + 1.5 * entity.size
            ) {
                if (!Config.load_all_mockups && entity.index) {
                    mockupsToSend.add(entity.index);
                }
                if (!entity.flattenedPhoto || entity.photo.guns === null) {
                    if (entity.photo.guns === null) {
                        entity.camera();
                    }
                    entity.flattenedPhoto = this.socket.socketManager.flatten(entity.photo, entity.flattenBuffer || (entity.flattenBuffer = []));
                }
                this.visible.push(this.socket.socketManager.perspective(entity, player, entity.flattenedPhoto));
            }
        }
        if (!Config.load_all_mockups && mockupsToSend.size > 0) {
            for (const index of mockupsToSend) {
                this.socket.socketManager.sendMockup(index, this.socket);
            }
        }
        if (!Config.load_all_mockups) {
            for (const upgrade of player.body?.upgrades || []) {
                if (player.body.skill.level >= upgrade.level) {
                    this.socket.socketManager.sendMockup(upgrade.index, this.socket);
                }
            }
        }
        if (updateCam) {
            this.socket.talk(
                PACKETS.UPLINK,
                true,
                camera.x,
                camera.y
            );
        } else {
            player.gui.update();
            this.msg.length = 0;
            this.msg.push(
                PACKETS.UPLINK,
                lastCycle,
                camera.x,
                camera.y,
                fovNow,
                camera.vx,
                camera.vy,
                camera.scoping
            );
            const gui = player.gui.publish();
            if (gui) {
                for (let i = 0; i < gui.length; i++) {
                    this.msg.push(gui[i]);
                }
            }
            this.socket.socketManager.buildEntityDelta(this.msg, this.visible, this.sent);
            this.socket.talkArr(this.msg);
        }*/
        network.mark();
    }
}
