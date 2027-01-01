import { ball, chase, dot, rand, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import { flashOf, turretArt } from "@/art/robotArt";
import { blocked, createBody, midY } from "@/game/body";
import { onScreen, takeTurn, type Foe } from "@/game/foes/foe";
import { targetOf } from "@/game/foes/target";
import type { Spawn } from "@/levels/types";

/** Torreta: cuelga del techo, sigue con la mira y tira derecho adonde estabas cuando dejó de girar. `y`: de dónde cuelga. */

const SIGHT = 196;
const AIM = { time: 0.85, lock: 0.24 };
const ORB = 118;
/** De donde cuelga al centro, y del centro a la boca. */
const DROP = 9;
const BARREL = 10;

export function createTurret(s: Spawn): Foe {
  const body = createBody(s.x, s.y + DROP + 6, 13, 13);
  const eye = { x: s.x, y: s.y + DROP };
  let angle = Math.PI / 2;
  let cool = 0.7 + rand(s.x) * 0.8;
  let aiming = 0;

  const mouth = () => ({ x: eye.x + Math.cos(angle) * BARREL, y: eye.y + Math.sin(angle) * BARREL });

  const foe: Foe = {
    kind: "turret", body, health: 5, flash: 0, stun: 0, busy: false, gone: false,
    step(w, dt) {
      body.vx = 0;
      if (foe.stun > 0) { aiming = 0; foe.busy = false; angle = chase(angle, Math.PI / 2, 4, dt); return; }
      const aim = targetOf(w, body);
      const to = { x: aim.x, y: midY(aim) };
      const sees = Math.abs(to.x - eye.x) < SIGHT && onScreen(w, eye.x) && !blocked(w.land, eye.x, eye.y + 8, to.x, to.y);
      if (sees && !(aiming > 0 && aiming < AIM.lock)) {
        let gap = Math.atan2(to.y - eye.y, to.x - eye.x) - angle;
        while (gap > Math.PI) gap -= Math.PI * 2;
        while (gap < -Math.PI) gap += Math.PI * 2;
        angle += gap * (1 - Math.exp(-7 * dt));
      }
      cool -= dt;
      if (aiming > 0) {
        aiming -= dt;
        if (aiming > 0) return;
        const m = mouth();
        w.shots.orb(m.x, m.y, Math.cos(angle) * ORB, Math.sin(angle) * ORB);
        w.effects.glint(m.x, m.y, Math.sign(Math.cos(angle)), 0, 7, "rose");
        w.audio.bolt();
        foe.busy = false;
        cool = 1.4 + rand(w.t + s.x) * 0.9;
      } else if (cool <= 0 && sees && takeTurn(w, foe, aim.mate)) {
        aiming = AIM.time;
        foe.busy = true;
        w.audio.charge();
      }
    },
    weakSpot: () => eye,
    draw(g: G, x, _y, t) {
      const cx = x;
      const cy = Math.round(eye.y - body.y) + _y;
      // el caño, y encima la cúpula
      for (let i = 3; i <= BARREL; i++) dot(g, cx + Math.cos(angle) * i - 2, cy + Math.sin(angle) * i - 2, PAL.void, 4, 4);
      for (let i = 3; i <= BARREL; i++) dot(g, cx + Math.cos(angle) * i - 1, cy + Math.sin(angle) * i - 1, i > BARREL - 2 && aiming > 0 && Math.floor(t * 20) % 2 ? PAL.rose : PAL.metal, 2, 2);
      const art = turretArt(foe.stun > 0);
      g.drawImage(foe.flash > 0 ? flashOf(art.right, keptCanvas) : art.right, cx - Math.floor(art.w / 2), cy - DROP);
    },
    drawOver(g, camX, camY, t) {
      if (aiming <= 0) return;
      const m = mouth();
      const on = Math.floor(t * 20) % 2;
      // la línea de mira: cuando se queda quieta, sale
      const locked = aiming < AIM.lock;
      for (let d = 6; d < 190; d += 7) dot(g, m.x + Math.cos(angle) * d - camX, m.y + Math.sin(angle) * d - camY, locked ? PAL.rose : PAL.roseDark, locked ? 2 : 1, locked ? 2 : 1);
      ball(g, m.x - camX, m.y - camY, 1 + (1 - aiming / AIM.time) * 2.6, on ? PAL.rose : PAL.roseDark);
      if (locked) ball(g, m.x - camX, m.y - camY, 1.8, PAL.bone);
    },
    picture: () => turretArt(true).right,
    lights: () => (foe.stun > 0 ? [] : [{ x: eye.x, y: eye.y, r: aiming > 0 ? 44 : 28, a: 0.8, tint: "rose" }]),
  };
  return foe;
}
