import { clamp, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { beaconArt, drawBeam, drawDome, drawRing, BEACON } from "@/art/beaconArt";
import { createBody } from "@/game/body";
import { onScreen, type Foe } from "@/game/foes/foe";
import type { World } from "@/game/world";
import type { BeaconPlan } from "@/levels/types";

/**
 * Baliza: la clavan las naves y por ella bajan los robots. No tira ni se mueve: mientras está en pie, llama. Junta luz, larga
 * un pulso para arriba y al rato cae uno. Con campana, solo le entra todo el daño cuando se abre para llamar.
 */

/** Desde qué distancia se despierta. */
const WAKE = 260;
/** Lo que tarda en llamar: avisa. */
const CALL = 1;
/** Dónde caen: cuánto a cada lado, y qué tan lejos de Gary como mínimo. */
const LAND = { near: 46, spread: 64, clear: 44 };
/** Lo que entra con la campana cerrada, y cuánto queda abierta después de llamar. */
const BEAM_FALL = { reach: 230, step: 9 };
const DOME = { leak: 0.12, open: 1.9 };

export function createBeacon(plan: BeaconPlan, onFall: (w: World) => void): Foe {
  const body = createBody(plan.x, plan.y, 20, BEACON.h);
  let awake = false;
  let clock = 1.3;
  let calling = 0;
  let turn = 0;
  let own: Foe[] = [];

  /** Cae de un lado y del otro, nunca encima de Gary. */
  function landing(w: World): number {
    const from = (side: number) => clamp(body.x + side * (LAND.near + rand(turn * 3.1) * LAND.spread), plan.from + 20, plan.to - 20);
    const side = turn % 2 ? 1 : -1;
    const x = from(side);
    return Math.abs(x - w.gary.body.x) < LAND.clear ? from(-side) : x;
  }

  const open = () => !plan.dome || calling > 0 || foe.stun > 0 || (turn > 0 && clock > plan.every - DOME.open);

  const foe: Foe = {
    kind: "beacon", body, health: plan.health, flash: 0, stun: 0, busy: false, gone: false,
    step(w, dt) {
      if (!awake) {
        if (Math.abs(w.gary.body.x - body.x) > WAKE && foe.health >= plan.health) return;
        awake = true;
        w.audio.beacon();
      }
      if (foe.stun > 0) { calling = 0; return; }
      if (calling > 0) {
        calling -= dt;
        if (calling > 0) return;
        const x = landing(w);
        own.push(w.spawn({ kind: plan.calls[turn++ % plan.calls.length], x, y: body.y, dir: x > w.gary.body.x ? -1 : 1, sky: true }));
        clock = plan.every;
        return;
      }
      clock -= dt;
      own = own.filter((f) => !f.gone);
      const around = w.foes.filter((f) => f !== foe && f.kind !== "beacon" && onScreen(w, f.body.x, 30)).length;
      if (clock > 0 || own.length >= plan.most || around > plan.most) return;
      calling = CALL;
      w.audio.call();
    },
    soak: (hit) => (open() || hit.kind === "pierce" || hit.kind === "pulse" ? hit.damage : hit.damage * DOME.leak),
    weakSpot: () => ({ x: body.x, y: body.y + BEACON.core }),
    onEnd(w) {
      w.effects.boom(body.x, body.y - 34, "big");
      w.effects.ring(body.x, body.y - 24, 120, PAL.rose, PAL.bone, 0.5);
      // el haz se corta y cae hecho chispas
      for (let up = BEACON.h; up < BEAM_FALL.reach; up += BEAM_FALL.step) w.effects.sparks(body.x, body.y - up, 0, 3, PAL.rose, 70 + up * 0.3);
      onFall(w);
    },
    draw(g: G, x, y, t) {
      const worn = foe.health < plan.health * 0.34 ? 2 : foe.health < plan.health * 0.67 ? 1 : 0;
      // es grande y recibe muchos tiros seguidos: en vez de ponerse toda blanca, sacude y se le enciende el corazón
      const hit = foe.flash > 0;
      const art = beaconArt(worn, hit || (calling > 0 && Math.floor(t * 16) % 2 === 0));
      g.drawImage(art.right, x - Math.floor(art.w / 2) + (hit ? (Math.floor(t * 40) % 2 ? 1 : -1) : 0), y - art.h + 3);
      drawRing(g, x, y + BEACON.core, t * (calling > 0 ? 3 : 1), awake);
    },
    drawOver(g, camX, camY, t) {
      const [x, y] = [Math.round(body.x - camX), Math.round(body.y - camY)];
      drawBeam(g, x, y - BEACON.h - 6, t, calling > 0 ? 1 - calling / CALL : 0);
      if (plan.dome) drawDome(g, x, y, t, !open(), foe.flash > 0);
    },
    picture: () => beaconArt(2, false).right,
    lights: () => [{ x: body.x, y: body.y + BEACON.core, r: calling > 0 ? 96 : 64, a: 0.9, tint: "rose" }, { x: body.x, y: body.y - 110, r: 56, a: 0.5, tint: "rose" }],
  };
  return foe;
}
