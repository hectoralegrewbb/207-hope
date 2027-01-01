import { goTo, type G } from "@/core/draw";
import { flashOf, mineArt } from "@/art/robotArt";
import { keptCanvas } from "@/core/keptCanvas";
import { bodiesTouch, createBody, hopOver, moveBody } from "@/game/body";
import type { Foe } from "@/game/foes/foe";
import { targetOf } from "@/game/foes/target";
import type { Spawn } from "@/levels/types";

/** Mina con patas: corre, salta lo que se le cruza y explota. Es baja: de parado el tiro le pasa por arriba. */

const RUN = 86;
/** Lo que tarda en explotar desde que se frena: alcanza para alejarse, saltar o rodar. */
const FUSE = 0.52;
const NEAR = 15;
const BLAST = { radius: 27, power: 1 };

export function createMine(s: Spawn): Foe {
  const body = createBody(s.x, s.y, 13, 10);
  let dir: 1 | -1 = s.dir ?? -1;
  let fuse = 0;
  let run = 0;

  const foe: Foe = {
    kind: "mine", body, health: 1, flash: 0, stun: 0, busy: false, gone: false,
    step(w, dt) {
      const aim = targetOf(w, body);
      body.vy = Math.min(360, body.vy + 900 * dt);
      const dx = aim.x - body.x;
      if (foe.stun > 0) body.vx = goTo(body.vx, 0, 400 * dt);
      else if (fuse > 0) {
        fuse += dt;
        body.vx = goTo(body.vx, 0, 260 * dt);
        if (fuse > FUSE) { foe.health = 0; }
      } else {
        if (Math.abs(dx) > 6) dir = dx > 0 ? 1 : -1;
        body.vx = goTo(body.vx, dir * RUN, 360 * dt);
        if (body.wall && body.grounded) body.vy = hopOver(body, w.land, 900);
        if ((Math.abs(dx) < NEAR && Math.abs(aim.y - body.y) < 20) || bodiesTouch(aim, body)) {
          fuse = 0.001;
          w.audio.fuse();
        }
      }
      const was = body.x;
      moveBody(body, w.land, dt);
      run += Math.abs(body.x - was);
    },
    onEnd: (w) => w.blast(body.x, body.y - 5, BLAST.radius, BLAST.power),
    draw(g: G, x, y, t) {
      const art = mineArt(Math.floor(run / 5), fuse > 0 && Math.floor(t * 26) % 2 === 0);
      const img = dir > 0 ? art.right : art.left;
      g.drawImage(foe.flash > 0 ? flashOf(img, keptCanvas) : img, x - Math.floor(art.w / 2), y - art.h + 2);
    },
    picture: () => mineArt(0, false).right,
    lights: () => [{ x: body.x, y: body.y - 6, r: fuse > 0 ? 36 : 22, a: 0.75, tint: "rose" }],
  };
  return foe;
}
