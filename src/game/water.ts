import { clamp, goTo, mix, span } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { Body } from "@/game/body";
import type { World } from "@/game/world";
import type { CanalPlan, FloodPlan, LevelPlan, PoolPlan } from "@/levels/types";

/**
 * El agua de las cloacas. El canal se lleva la cápsula; las piletas contaminadas lastiman a Gary, no a los robots, y se vacían
 * con una toma; y la crecida sube por el pozo atrás de él.
 */

export type Pool = { plan: PoolPlan; /** A qué altura está ahora. */ y: number };
export type Flood = { plan: FloodPlan; y: number; /** Segundos subiendo, o -1. */ age: number; next: number };
export type Water = {
  pools: Pool[];
  canal: CanalPlan | null;
  flood: Flood | null;
  /** La superficie del agua contaminada en la que está metido, o null. */
  foul: (b: Body) => number | null;
  step: (w: World, dt: number) => void;
};

/** Hasta dónde se puede mojar sin que cuente. */
const WET = 6;
/** Cuánto le saca a Gary, como parte de la pantalla: siempre se la tiene que ver. */
const DRIFT = { ahead: 0.36, most: 150, speed: 150, sunk: 12, land: 34 };
/** Cuánto sube por segundo: siempre, y de más si Gary le sacó ventaja. */
const RISE = { least: 15, most: 46, gap: 128 };
const KICK = { hurt: -330, safe: -270 };

export function createWater(plan: LevelPlan): Water {
  const pools: Pool[] = (plan.water?.pools ?? []).map((p) => ({ plan: p, y: p.y }));
  const canal = plan.water?.canal ?? null;
  const flood: Flood | null = plan.water?.flood ? { plan: plan.water.flood, y: plan.water.flood.y, age: -1, next: 0 } : null;

  /** La cápsula se va con la corriente: siempre un poco más adelante, hasta que encalla. */
  function drift(w: World, dt: number) {
    const { capsule, gary } = w;
    const { body } = capsule;
    const last = canal!.shore;
    // a los tirones, como va el agua
    const goal = Math.min(last, gary.body.x + Math.min(DRIFT.most, w.view.w * DRIFT.ahead) + Math.sin(w.t * 0.8) * 12);
    body.vx = goTo(body.vx, goal > body.x ? clamp((goal - body.x) * 2.6, 8, DRIFT.speed) : 5, 190 * dt);
    body.x = Math.min(last, body.x + body.vx * dt);
    const float = canal!.y + DRIFT.sunk + Math.sin(w.t * 1.7) * 2.2;
    body.y = mix(float, plan.ground, span(body.x, last - DRIFT.land, last));
    if (body.x < last - 0.5) return;
    Object.assign(body, { x: last, y: plan.ground, vx: 0, vy: 0, grounded: true });
    capsule.state = "waiting";
    w.tip = { id: "take", age: 0 };
    w.audio.setDown();
  }

  /** Si la apoyaron, o se les cayó, en agua contaminada: flota hasta la orilla más cercana. */
  function rescue(w: World, dt: number) {
    const { capsule } = w;
    if (capsule.state !== "placed") return;
    const { body } = capsule;
    if (flood && flood.age >= 0 && body.y > flood.y + 8) { body.y = flood.y + 8; body.vy = 0; return; }
    const pool = pools.find((p) => body.x > p.plan.from - 6 && body.x < p.plan.to + 6 && body.y > p.y + WET);
    if (!pool) return;
    const side = body.x < (pool.plan.from + pool.plan.to) / 2 ? -1 : 1;
    body.y = goTo(body.y, pool.y + 9, 90 * dt);
    body.vy = 0;
    body.x += side * 64 * dt;
    if (side < 0 ? body.x < pool.plan.from - 8 : body.x > pool.plan.to + 8) return;
    if (Math.abs(body.x - (side < 0 ? pool.plan.from : pool.plan.to)) < 4) Object.assign(body, { x: side < 0 ? pool.plan.from - 12 : pool.plan.to + 12, y: plan.ground - 1 });
  }

  function rise(w: World, dt: number) {
    const f = flood!;
    const { body } = w.gary;
    if (f.age < 0) {
      if (body.x < f.plan.at || w.lost) return;
      f.age = 0;
      w.audio.surf();
      w.effects.fx.shake(0.8);
      w.say("flood");
      const gate = f.plan.gate && w.machines.gate(f.plan.gate);
      if (gate) gate.goal = 0;
    }
    const was = f.age;
    f.age += dt;
    if (Math.floor(was / 2.4) !== Math.floor(f.age / 2.4)) { w.audio.surf(); w.effects.fx.shake(0.28); }
    const gap = f.y - body.y;
    f.y = Math.max(f.plan.top, f.y - clamp(mix(RISE.least, RISE.most, span(gap, 60, RISE.gap * 1.7)), RISE.least, RISE.most) * dt);
    const up = plan.ground - body.y;
    while (f.next < f.plan.foes.length && up >= f.plan.foes[f.next].up) for (const s of f.plan.foes[f.next++].foes) w.spawn(s);
    if (body.y < f.y + WET || w.gary.down >= 0 || w.won >= 0) return;
    // golpea, pero también empuja para arriba: se puede seguir
    const hurt = w.gary.safe <= 0;
    w.gary.roll = 0;
    w.hitGary(1, body.x);
    body.vy = hurt ? KICK.hurt : KICK.safe;
    body.grounded = false;
    w.audio.splash();
    w.effects.fx.burst(body.x, f.y, PAL.rose, 14, 130, 90);
  }

  return {
    pools, canal, flood,
    foul: (b) => pools.find((p) => b.x > p.plan.from && b.x < p.plan.to && b.y > p.y + WET)?.y ?? null,
    step(w, dt) {
      for (const p of pools) {
        const { drain, y } = p.plan;
        if (!drain) continue;
        const s = w.machines.sockets.find((q) => q.plan.id === drain.socket);
        p.y = goTo(p.y, mix(y, drain.y, s?.charge ?? 0), 40 * dt);
      }
      if (w.capsule.state === "adrift") drift(w, dt);
      rescue(w, dt);
      if (flood) rise(w, dt);
    },
  };
}
