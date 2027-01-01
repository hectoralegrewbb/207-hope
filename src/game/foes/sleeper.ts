import { dot, rand, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import { flashOf } from "@/art/robotArt";
import { decorArt } from "@/art/streetArt";
import { createBody, moveBody } from "@/game/body";
import { inPlay } from "@/game/capsule";
import type { Foe } from "@/game/foes/foe";
import type { Spawn } from "@/levels/types";

/** Un guardia apagado, sentado contra la pared. Parece de los muertos, hasta que la cápsula le pasa cerca. */

const REACH = 54;
/** Lo que tarda en pararse: alcanza para darle antes. */
const RISE = 1.05;

export function createSleeper(s: Spawn): Foe {
  const body = createBody(s.x, s.y, 17, 15);
  const dir: 1 | -1 = s.dir ?? -1;
  let waking = 0;

  const foe: Foe = {
    kind: "sleeper", body, health: 3, flash: 0, stun: 0, busy: false, gone: false, asleep: true,
    step(w, dt) {
      body.vy = Math.min(360, body.vy + 900 * dt);
      body.vx = 0;
      moveBody(body, w.land, dt);
      const { capsule } = w;
      const near = inPlay(capsule) && capsule.light > 0 && Math.abs(capsule.body.x - body.x) < REACH && Math.abs(capsule.body.y - body.y) < 40;
      if (waking === 0 && !near && foe.health >= 3) return;
      if (waking === 0) w.audio.charge();
      foe.asleep = false;
      waking += dt;
      if (rand(waking * 40) > 0.8) w.effects.sparks(body.x, body.y - 12, 0, 1, PAL.sparkLight, 90);
      if (waking < RISE) return;
      foe.gone = true;
      const f = w.spawn({ kind: "guard", x: body.x, y: body.y, dir: w.gary.body.x > body.x ? 1 : -1 });
      f.health = Math.min(f.health, foe.health + 1);
      w.effects.dust(body.x, body.y, 0, 6);
      w.audio.clang();
    },
    draw(g: G, x, y, t) {
      const art = decorArt("fallenBot");
      const img = dir > 0 ? art.right : art.left;
      const jolt = waking > 0 ? Math.round(Math.sin(t * 46) * (waking / RISE) * 1.6) : 0;
      g.drawImage(foe.flash > 0 ? flashOf(img, keptCanvas) : img, x - Math.floor(art.w / 2) + jolt, y - art.h + 1 - (waking > RISE * 0.6 ? 2 : 0));
    },
    drawOver(g, camX, camY, t) {
      if (waking <= 0 || (waking < RISE * 0.6 && Math.floor(t * 14) % 3 === 0)) return;
      // el ojo, que se va prendiendo
      dot(g, body.x - camX + dir * 3 - 1, body.y - camY - 14, waking > RISE * 0.6 ? PAL.rose : PAL.roseDark, 3, 2);
    },
    picture: () => decorArt("fallenBot").right,
    lights: () => (waking > 0 ? [{ x: body.x, y: body.y - 12, r: 12 + (waking / RISE) * 26, a: 0.8, tint: "rose" }] : []),
  };
  return foe;
}
