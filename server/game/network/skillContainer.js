import { Floppy } from "#network/floppy.js";

// TODO: move this somewhere else that makes sense
const statnames = [
    "atk",
    "hlt",
    "spd",
    "str",
    "pen",
    "dam",
    "rld",
    "mob",
    "rgn",
    "shi"
];

export class SkillContainer {
    constructor(player) {
        this.out = [];
        this.vars = [];
        this.skills = player.body.skill;
        for (let i = 0; i < statnames.length; i++) {
            this.vars.push(new Floppy(), new Floppy(), new Floppy());
        }
    }

    update() {
        let needsupdate = false;
        let i = 0;
        for (let j = 0; j < statnames.length; j++) {
            const a = statnames[j];
            this.vars[i++].update(this.skills.title(a));
            this.vars[i++].update(this.skills.cap(a));
            this.vars[i++].update(this.skills.cap(a, true));
        }
        /* This is a for and not a find because we need
         * each floppy cyles or if there's multiple changes
         * (there will be), we'll end up pushing a bunch of
         * excessive updates long after the first and only
         * needed one as it slowly hits each updated value
         */
        for (let j = 0; j < this.vars.length; j++) {
            if (this.vars[j].publish() != null) {
                needsupdate = true;
            }
        }
        if (needsupdate) {
            // Update everything
            for (let j = 0; j < statnames.length; j++) {
                const a = statnames[j];
                this.out.push(this.skills.title(a));
                this.out.push(this.skills.cap(a));
                this.out.push(this.skills.cap(a, true));
            }
        }
    }

    /* The reason these are separate is that if we
     * can only update when the body exists, we might have
     * a situation where we update, and it's non-trivial
     * so we need to publish but then the body dies and so
     * we're forever sending repeated data when we don't
     * need to. This way we can flag it as already sent
     * regardless of if we had an update cycle.
     */
    publish() {
        if (this.out.length) {
            const o = this.out;
            this.out = [];
            return o;
        }

        return null;
    }
}
