import { chase, rand } from "@/core/draw";
import { inPlay } from "@/game/capsule";
import type { World } from "@/game/world";
import type { LevelPlan } from "@/levels/types";

/** Bajo tierra no anda nada, hasta que pasa la cápsula: los tubos se prenden cerca de ella y se apagan de a poco cuando se va. */

export type Tube = { x: number; y: number; lit: number; on: boolean };
export type Wake = { tubes: Tube[]; step: (w: World, dt: number) => void };

const EVERY = 118;
/** Desde qué distancia los prende. */
const REACH = { x: 92, y: 190 };
/** Una toma cargando prende también los del lugar, cada vez más lejos. */
const SPREAD = 460;

export function createWake(plan: LevelPlan): Wake {
  const tubes: Tube[] = !plan.under ? [] : plan.rooms.filter((r) => r.made === "station" || r.made === "tube" || r.made === "camp").flatMap((r) =>
    Array.from({ length: Math.max(1, Math.round(r.w / EVERY)) }, (_, i, all = Math.max(1, Math.round(r.w / EVERY))) => ({ x: Math.round(r.x + ((i + 0.5) / all) * r.w + (rand(i + r.x) - 0.5) * 20), y: r.y + 5, lit: 0, on: false })));
  return {
    tubes,
    step(w, dt) {
      if (!tubes.length) return;
      const { capsule } = w;
      const alive = inPlay(capsule) && capsule.light > 0;
      for (const q of tubes) {
        const near = alive && Math.abs(q.x - capsule.body.x) < REACH.x && Math.abs(q.y - capsule.body.y) < REACH.y;
        const fed = w.machines.sockets.some((s) => s.charge > 0 && Math.abs(s.plan.x - q.x) < s.charge * SPREAD);
        const on = near || fed;
        if (on !== q.on) { q.on = on; if (on && Math.abs(q.x - w.gary.body.x) < 260) w.audio.lamp(true); }
        q.lit = chase(q.lit, on ? 1 : 0, on ? 3.2 : 0.7, dt);
      }
    },
  };
}
