import { chase } from "@/core/draw";
import { createBeacon } from "@/game/foes/beacon";
import type { Foe } from "@/game/foes/foe";
import type { World } from "@/game/world";
import type { LevelPlan } from "@/levels/types";

/** La zona por liberar: las balizas que siguen en pie y los faroles que vuelven a prenderse cuando caen. */

export type Lamp = { x: number; y: number; /** Cuánto alumbra, de 0 a 1. */ lit: number; on: boolean; /** Segundos que faltan para que le llegue el cambio. */ wait: number };

export type Front = {
  /** En el orden del nivel. Las que ya cayeron quedan en la lista, con `gone`. */
  beacons: Foe[];
  lamps: Lamp[];
  /** Cuántas hay y cuántas cayeron. */
  all: number;
  down: number;
  /** Segundos desde que cayó la última, o -1. */
  clear: number;
  /** La más cercana que sigue en pie. */
  nearest: (x: number) => Foe | null;
  /** Prende o apaga los faroles de un tramo. La luz corre desde `x`. */
  light: (from: number, to: number, x: number, on: boolean) => void;
  step: (w: World, dt: number) => void;
};

/** Lo que corre la luz de un farol al otro, en píxeles por segundo. */
const RUN = 430;
/** Sin balizas, los robots que quedan se apagan de a uno, y recién ahí festejan. */
const DROP_EVERY = 0.16;
const CHEER_AT = 1;

/** `freed`: cuáles ya habían caído, si se empieza desde un refugio. */
export function createFront(plan: LevelPlan, freed: (i: number) => boolean): Front {
  const lamps: Lamp[] = plan.decor.filter((d) => d.kind === "lamppost").map((d) => ({ x: d.x, y: d.y - 41, lit: 0, on: false, wait: 0 }));
  let nextDrop = 0.3;

  function fell(w: World, i: number) {
    const b = plan.beacons[i];
    front.down++;
    front.light(b.from, b.to, b.x, true);
    w.rest(plan.checkpoints.length + i);
    const last = front.down === plan.beacons.length;
    if (last) front.clear = 0;
    w.say(last ? "free" : "beacon");
    w.audio.clear();
  }

  const front: Front = {
    beacons: plan.beacons.map((b, i) => createBeacon(b, (w) => fell(w, i))),
    lamps, all: plan.beacons.length, down: 0, clear: -1,
    nearest: (x) => front.beacons.filter((f) => !f.gone).sort((a, b) => Math.abs(a.body.x - x) - Math.abs(b.body.x - x))[0] ?? null,
    light(from, to, x, on) {
      for (const l of lamps) if (l.x >= from && l.x <= to && l.on !== on) Object.assign(l, { on, wait: Math.abs(l.x - x) / RUN });
    },
    step(w, dt) {
      for (const l of lamps) {
        if (l.wait > 0) {
          l.wait -= dt;
          if (l.wait <= 0 && Math.abs(l.x - w.gary.body.x) < 300) w.audio.lamp(l.on);
          continue;
        }
        l.lit = l.on ? Math.min(1, l.lit + dt * 2.6) : chase(l.lit, 0, 14, dt);
      }
      if (front.clear < 0) return;
      if (front.clear < CHEER_AT && front.clear + dt >= CHEER_AT && !w.fall?.begun()) w.squad.cheer();
      front.clear += dt;
      if ((nextDrop -= dt) > 0 || w.fall?.begun()) return;
      nextDrop = DROP_EVERY;
      const left = w.foes.find((f) => !f.gone && !f.boss);
      if (left) left.health = 0;
    },
  };

  plan.beacons.forEach((b, i) => {
    if (!freed(i)) return;
    front.beacons[i].gone = true;
    front.down++;
    for (const l of lamps) if (l.x >= b.from && l.x <= b.to) Object.assign(l, { on: true, lit: 1 });
  });
  if (front.all && front.down === front.all) front.clear = 0;
  return front;
}
