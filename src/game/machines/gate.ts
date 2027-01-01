import { goTo, type Rect } from "@/core/draw";
import type { Land } from "@/game/body";
import type { World } from "@/game/world";
import type { GatePlan } from "@/levels/types";

/** Compuertas: tapan el paso, y suben o bajan de a poco. */

export type Gate = {
  plan: GatePlan;
  /** 0 cerrada, 1 abierta, y hacia dónde va. */
  open: number;
  goal: number;
  /** Cuánto cambia por segundo. */
  speed: number;
  rect: Rect;
};

/** Lo que tarda en abrirse cada una. */
const SPEED: Record<GatePlan["made"], number> = { door: 0.9, barrier: 3, vault: 0.24, hatch: 2 };

export function createGate(plan: GatePlan, land: Land): Gate {
  const open = plan.open ? 1 : 0;
  const g: Gate = { plan, open, goal: open, speed: SPEED[plan.made], rect: { x: plan.x, y: plan.y - plan.h, w: plan.w, h: plan.h } };
  fit(g);
  if (plan.made === "door" || plan.made === "barrier") land.blocks.push(g.rect);
  return g;
}

/** La chapa cuelga de arriba: al abrirse, lo de abajo sube. La de energía se corta entera. */
function fit({ plan, open, rect }: Gate) {
  rect.h = plan.made === "barrier" ? (open > 0.5 ? 0 : plan.h) : plan.h * (1 - open);
}

/** La deja abierta (1) o cerrada (0) de una, sin moverse. */
export function setGate(g: Gate, open: 0 | 1) {
  g.open = g.goal = open;
  fit(g);
}

export function stepGate(g: Gate, w: World, dt: number) {
  if (g.open === g.goal) return;
  const was = g.open;
  g.open = goTo(g.open, g.goal, g.speed * dt);
  fit(g);
  if (g.open === g.goal && g.plan.made === "door") {
    w.audio.clang();
    w.effects.fx.shake(g.goal ? 0.2 : 0.5);
    for (const d of [-1, 1]) w.effects.dust(g.plan.x + g.plan.w / 2 + d * 8, g.plan.y, d, g.goal ? 2 : 6);
  }
  if (was === 0) w.audio.gate();
}
/** El lugar libre que queda abajo, en píxeles. */
export const gapOf = (g: Gate) => g.plan.h * g.open;
