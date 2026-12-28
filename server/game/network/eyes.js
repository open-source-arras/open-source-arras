import { Config } from "#config";
import { network } from "#game/debug/logs.js";
import { viewGrid } from "#globals";
import { newBanId } from "#lib/banId.js";
import { PACKETS } from "#lib/fasttalk.js";
import { gameManager } from "#server/game.js";
import { Gui } from "#network/gui.js";

const CAMERA_JUMP_THRESHOLD = 250 * 250;

export class Eyes {
    constructor(socket, socketManager) {
        this.socket = socket;
        this.socketManager = socketManager;
        this.lastVisibleUpdate = 0;
        this.lastNearX = socket.camera.x;
        this.lastNearY = socket.camera.y;
        this.nearby = new Map();
        this.visible = [];
        this.msg = [];
        this.sent = socket.status.entitySent || (socket.status.entitySent = new Map());
        gameManager.views.push(this);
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
            player.gui = new Gui(player, this.socketManager);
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
                    entity.flattenedPhoto = this.socketManager.flatten(entity.photo, entity.flattenBuffer || (entity.flattenBuffer = []));
                }
                this.visible.push(this.socketManager.perspective(entity, player, entity.flattenedPhoto));
            }
        }
        if (!Config.load_all_mockups && mockupsToSend.size > 0) {
            for (const index of mockupsToSend) {
                this.socketManager.sendMockup(index, this.socket);
            }
        }
        if (!Config.load_all_mockups) {
            for (const upgrade of player.body?.upgrades || []) {
                if (player.body.skill.level >= upgrade.level) {
                    this.socketManager.sendMockup(upgrade.index, this.socket);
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
            this.socketManager.buildEntityDelta(this.msg, this.visible, this.sent);
            this.socket.talkArr(this.msg);
        }
        network.mark();
    }
};
