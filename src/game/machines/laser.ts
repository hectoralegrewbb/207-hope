import type { World } from "@/game/world";
import type { LaserPlan } from "@/levels/types";

/** Láser de piso a techo: se prende y se apaga. Antes de prenderse titila. Rodando se lo cruza igual. */

export type Laser = { plan: LaserPlan; clock: number; state: "off" | "warn" | "on" };
const WARN = 0.5;
export const LASER_HALF = 3;

export const createLaser = (plan: LaserPlan): Laser => ({ plan, clock: plan.at * (plan.on + plan.off), state: "off" });

export function stepLaser(l: Laser, w: World, dt: number) {
  const { on, off, x, y, h } = l.plan;
  l.clock = (l.clock + dt) % (on + off);
  const was = l.state;
  l.state = l.clock >= off ? "on" : l.clock > off - WARN ? "warn" : "off";
  if (was !== "on" && l.state === "on" && Math.abs(x - w.gary.body.x) < 220) w.audio.laser();
  if (l.state === "on") w.burn(x, y - h, y, LASER_HALF);
}
