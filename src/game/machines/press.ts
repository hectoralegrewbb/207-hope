import { ease, type Rect } from "@/core/draw";
import type { Land } from "@/game/body";
import type { World } from "@/game/world";
import type { PressPlan } from "@/levels/types";

/** Prensa: espera arriba, avisa en rosa, cae y vuelve a subir. Aplasta a todos por igual, también a los robots. */

export type Press = {
  plan: PressPlan;
  clock: number;
  /** 0 arriba, 1 abajo. */
  down: number;
  /** Está avisando. */
  warn: boolean;
  /** No conviene estar abajo, ni meterse. */
  risky: boolean;
  rect: Rect;
};

const TIME = { warn: 0.62, slam: 0.09, hold: 0.42, rise: 0.6 };
/** Cuánto baja, y hasta dónde llega para arriba. */
const PRESS_DROP = 76;
const TALL = 320;

export function createPress(plan: PressPlan, land: Land): Press {
  const p: Press = { plan, clock: plan.at * plan.every, down: 0, warn: false, risky: false, rect: { x: plan.x - plan.w / 2, y: plan.y - TALL, w: plan.w, h: TALL - PRESS_DROP } };
  land.blocks.push(p.rect);
  return p;
}

export function stepPress(p: Press, w: World, dt: number) {
  const { plan, rect } = p;
  const was = p.clock;
  p.clock = (p.clock + dt) % plan.every;
  const quiet = plan.every - TIME.warn - TIME.slam - TIME.hold - TIME.rise;
  const at = (after: number) => p.clock - quiet - after;
  p.warn = at(0) >= 0 && at(TIME.warn) < 0;
  p.risky = at(-0.35) >= 0 && at(TIME.warn + TIME.slam + TIME.hold + TIME.rise * 0.7) < 0;
  const hit = quiet + TIME.warn;
  if (was < hit && p.clock >= hit) {
    w.stamp(rect);
    w.audio.stomp(Math.abs(plan.x - w.gary.body.x) < 200 ? 0.8 : 0.25);
    if (Math.abs(plan.x - w.gary.body.x) < 260) w.effects.fx.shake(0.22);
    for (const d of [-1, 1]) w.effects.dust(plan.x + (d * plan.w) / 2, plan.y, d, 5);
  }
  const falling = at(TIME.warn) / TIME.slam;
  const rising = at(TIME.warn + TIME.slam + TIME.hold) / TIME.rise;
  p.down = falling < 0 ? 0 : rising > 0 ? 1 - ease(Math.min(1, rising)) : Math.min(1, falling);
  rect.h = TALL - PRESS_DROP * (1 - p.down);
}
