import { chase, rand } from "@/core/draw";
import { inPlay } from "@/game/capsule";
import type { World } from "@/game/world";
import type { LevelPlan } from "@/levels/types";

/** Bajo tierra no anda nada, hasta que pasa la cápsula: los tubos, o los hongos, se prenden cerca de ella y después se apagan. */

export type Tube = { x: number; y: number; lit: number; on: boolean; /** En las cloacas no hay tubos: son hongos. */ moss?: boolean };
export type Wake = { tubes: Tube[]; step: (w: World, dt: number) => void };

const EVERY = 118;
const MOSS_EVERY = 74;
/** Desde qué distancia los prende. */
const REACH = { x: 92, y: 190 };
/** Una toma cargando prende también los del lugar, cada vez más lejos. */
const SPREAD = 460;

export function createWake(plan: LevelPlan): Wake {
  const moss = plan.under === "sewer";
  const tubes: Tube[] = !plan.under ? [] : moss ? plan.rooms.flatMap((r) => Array.from({ length: Math.round((r.w * Math.max(1, r.h / 260)) / MOSS_EVERY) }, (_, i) => ({ x: Math.round(r.x + 16 + rand(i * 3.7 + r.x) * (r.w - 32)), y: Math.round(r.y + r.h - 40 - rand(i * 5.3 + r.x) * Math.max(40, r.h - 90)), lit: 0, on: false, moss: true }))) : plan.rooms.filter((r) => r.made === "station" || r.made === "tube" || r.made === "camp" || r.made === "hall" || r.made === "store").flatMap((r) =>
    Array.from({ length: Math.max(1, Math.round(r.w / EVERY)) }, (_, i, all = Math.max(1, Math.round(r.w / EVERY))) => ({ x: Math.round(r.x + ((i + 0.5) / all) * r.w + (rand(i + r.x) - 0.5) * 20), y: r.y + (r.made === "hall" || r.made === "store" ? 16 : 5), lit: 0, on: false })));
  return {
    tubes,
    step(w, dt) {
      if (!tubes.length) return;
      const { capsule } = w;
      // tapada con el cuerpo no despierta a nadie
      const alive = !w.vigil?.swapped() && (inPlay(capsule) || capsule.state === "waiting" || capsule.state === "adrift") && capsule.light > 0 && !(w.gary.low && w.gary.loaded);
      for (const q of tubes) {
        const near = alive && Math.abs(q.x - capsule.body.x) < REACH.x && Math.abs(q.y - capsule.body.y) < REACH.y;
        const fed = w.machines.sockets.some((s) => s.charge > 0 && Math.abs(s.plan.x - q.x) < s.charge * SPREAD);
        const on = near || fed;
        if (on !== q.on) { q.on = on; if (on && !q.moss && Math.abs(q.x - w.gary.body.x) < 260) w.audio.lamp(true); }
        q.lit = chase(q.lit, on ? 1 : 0, on ? 3.2 : 0.7, dt);
      }
    },
  };
}
