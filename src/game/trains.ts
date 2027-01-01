import { rand } from "@/core/draw";
import type { Light } from "@/core/lighting";
import type { Body } from "@/game/body";
import type { World } from "@/game/world";
import type { TrainPlan } from "@/levels/types";

/** Los trenes que nunca paran: avisan, pasan y se llevan puesto lo que encuentren. En un nicho no tocan. */

export type Train = {
  plan: TrainPlan;
  clock: number;
  phase: "quiet" | "warn" | "pass";
  /** El frente: viene de la derecha. */
  x: number;
};
export type Trains = {
  list: Train[];
  /** Está metido en un nicho. */
  sheltered: (b: Body) => boolean;
  step: (w: World, dt: number) => void;
  lights: () => Light[];
};

export const TRAIN = { long: 168 * 3, tall: 38, speed: 640 };
const WARN = 1.9;
const NICHE = 14;

export function createTrains(plans: TrainPlan[] = []): Trains {
  const list: Train[] = plans.map((plan) => ({ plan, clock: plan.every * 0.45, phase: "quiet", x: 0 }));
  const sheltered = (b: Body) => plans.some((p) => Math.abs(b.y - p.y) < 5 && p.niches.some((n) => Math.abs(b.x - n) < NICHE));

  return {
    list, sheltered,
    step(w, dt) {
      for (const q of list) {
        const { from, to, y, every } = q.plan;
        const { x } = w.gary.body;
        const here = x > from - 30 && x < to + 10;
        if (q.phase === "quiet") {
          if (!here) continue;
          q.clock += dt;
          if (q.clock < every) continue;
          q.phase = "warn";
          q.clock = 0;
          w.audio.horn();
        } else if (q.phase === "warn") {
          q.clock += dt;
          if (Math.floor(q.clock * 6) !== Math.floor((q.clock - dt) * 6)) w.effects.fx.shake(0.06 + (q.clock / WARN) * 0.16);
          if (q.clock < WARN) continue;
          q.phase = "pass";
          q.x = Math.min(to, w.view.x + w.view.w + 90);
          w.audio.express();
        } else {
          const was = q.x;
          q.x -= TRAIN.speed * dt;
          w.effects.fx.shake(0.22);
          // los bordes: sale de una boca y se mete en la otra
          const left = Math.max(from, q.x);
          const right = Math.min(to, was + TRAIN.long);
          if (right > left) w.ram({ x: left, y: y - TRAIN.tall, w: right - left, h: TRAIN.tall }, sheltered);
          if (rand(w.t * 7) > 0.6 && q.x > from) w.effects.sparks(q.x + 40, y - 2, 1, 2, "#9fe6ff", 200);
          if (q.x + TRAIN.long < Math.min(from, w.view.x - 60) || q.x + TRAIN.long < w.view.x - 420) Object.assign(q, { phase: "quiet", clock: 0 });
        }
      }
    },
    lights() {
      const out: Light[] = [];
      for (const q of list) {
        if (q.phase === "pass") {
          if (q.x > q.plan.from) out.push({ x: q.x - 40, y: q.plan.y - 18, r: 150, a: 0.95, tint: "gold" });
          for (let k = 50; k < TRAIN.long; k += 90) if (q.x + k > q.plan.from && q.x + k < q.plan.to) out.push({ x: q.x + k, y: q.plan.y - 22, r: 74, a: 0.85, tint: "gold" });
        }
        for (const n of q.plan.niches) out.push({ x: n, y: q.plan.y - 34, r: q.phase === "quiet" ? 26 : 46, a: q.phase === "quiet" ? 0.5 : 0.85, tint: "life" });
      }
      return out;
    },
  };
}
/** Cuánto falta para que pase, de 0 a 1; 1 mientras pasa. */
export const closeness = (q: Train) => (q.phase === "pass" ? 1 : q.phase === "warn" ? q.clock / WARN : 0);
