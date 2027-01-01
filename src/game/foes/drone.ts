import { clamp, dot, rand, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import { droneArt, flashOf } from "@/art/robotArt";
import { createBody } from "@/game/body";
import { mayAim, onScreen, type Foe } from "@/game/foes/foe";
import { targetOf } from "@/game/foes/target";
import type { Spawn } from "@/levels/types";

/** Vigía: se pone arriba tuyo, marca la línea y tira derecho para abajo. Se le da tirando para arriba o saltando. */

const AIM = 0.55;
const BOLT = 185;
const HOVER = [56, 78];

export function createDrone(s: Spawn): Foe {
  const body = createBody(s.x, s.y + 6, 17, 11);
  const seed = rand(s.x + s.y);
  const height = HOVER[0] + seed * (HOVER[1] - HOVER[0]);
  let cool = 0.8 + seed;
  let aiming = 0;
  let shots = 0;
  /** Hacia qué lado se corre después de tirar. */
  let aside = seed > 0.5 ? 1 : -1;
  let t = seed * 9;
  let falling = false;

  const foe: Foe = {
    kind: "drone", body, health: 2, flash: 0, stun: 0, busy: false, gone: false,
    step(w, dt) {
      t += dt;
      cool -= dt;
      if (foe.stun > 0) {
        // sin motores: cae, y vuelve a subir cuando se le pasa
        falling = true;
        aiming = 0;
        foe.busy = false;
        body.vy = Math.min(150, body.vy + 300 * dt);
        body.y = Math.min(body.y + body.vy * dt, w.plan.ground - 2);
        return;
      }
      falling = false;
      const aim = targetOf(w, body);
      if (aiming > 0) {
        aiming -= dt;
        body.vx *= Math.exp(-9 * dt);
        body.vy *= Math.exp(-9 * dt);
        if (aiming <= 0) {
          w.shots.bolt(body.x, body.y + 2, 0, BOLT);
          w.effects.glint(body.x, body.y + 1, 0, 1, 6, "rose");
          w.audio.bolt();
          if (--shots > 0) aiming = 0.16;
          else { foe.busy = false; cool = 1.1 + rand(t) * 0.9; aside = body.x < w.view.x + 50 ? 1 : body.x > w.view.x + w.view.w - 50 ? -1 : -aside; }
        }
      } else {
        const to = { x: aim.x + (cool > 0.4 ? aside * (34 + seed * 26) : 0), y: aim.y - aim.h - height + Math.sin(t * 1.7) * 6 };
        body.vx += clamp((to.x - body.x) * 5, -150, 150) * dt * 2.4;
        body.vy += clamp((to.y - body.y) * 5, -130, 130) * dt * 2.4;
        body.vx *= Math.exp(-2.4 * dt);
        body.vy *= Math.exp(-2.6 * dt);
        if (cool <= 0 && Math.abs(aim.x - body.x) < 9 && body.y < aim.y - aim.h - 14 && onScreen(w, body.x) && mayAim(w)) {
          aiming = AIM;
          shots = 2;
          foe.busy = true;
          w.audio.charge();
        }
      }
      for (const o of w.foes) if (o !== foe && o.kind === "drone" && Math.abs(o.body.x - body.x) < 20 && Math.abs(o.body.y - body.y) < 12) body.vx += Math.sign(body.x - o.body.x || seed - 0.5) * 90 * dt;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
    },
    draw(g: G, x, y, time) {
      const art = droneArt(falling ? 1 : Math.floor(time * 24));
      const img = body.vx < 0 ? art.left : art.right;
      g.drawImage(foe.flash > 0 ? flashOf(img, keptCanvas) : img, x - Math.floor(art.w / 2), y - 13 + (falling ? Math.round(Math.sin(time * 40)) : 0));
    },
    drawOver(g, camX, camY, time) {
      if (aiming <= 0) return;
      const on = Math.floor(time * 18) % 2;
      for (let y = body.y + 4; y < body.y + 120; y += 6) dot(g, body.x - camX, y - camY + ((time * 40) % 6), on ? PAL.rose : PAL.roseDark, 1, 3);
    },
    picture: () => droneArt(0).right,
    lights: () => (foe.stun > 0 ? [] : [{ x: body.x, y: body.y - 5, r: aiming > 0 ? 40 : 28, a: 0.75, tint: "rose" }]),
  };
  return foe;
}
