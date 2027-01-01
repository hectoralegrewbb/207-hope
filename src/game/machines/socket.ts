import type { World } from "@/game/world";
import type { SocketPlan } from "@/levels/types";

/** Una toma: mientras la cápsula está apoyada ahí, carga. */

export type Socket = { plan: SocketPlan; /** De 0 a 1. */ charge: number; plugged: boolean; done: boolean };

/** Sin nadie más que moleste, carga mucho más rápido. */
const ALONE = 3.5;

export const createSocket = (plan: SocketPlan): Socket => ({ plan, charge: 0, plugged: false, done: false });

export function stepSocket(s: Socket, w: World, dt: number) {
  const { state, body, light } = w.capsule;
  const was = s.plugged;
  s.plugged = state === "placed" && light > 0 && Math.abs(body.x - s.plan.x) < 5 && Math.abs(body.y - s.plan.y) < 5;
  if (s.plugged && !was) {
    w.audio.plug();
    w.effects.fx.flash(s.plan.x, s.plan.y - 14, 120, 0.5, "ember");
    w.effects.sparks(s.plan.x, s.plan.y - 8, 0, 8, "#ffe9b0", 120);
  }
  if (s.done || !s.plugged) return;
  const before = s.charge;
  const alone = w.director.spent() && !w.foes.some((f) => !f.gone && !f.asleep);
  s.charge = Math.min(1, s.charge + (dt / s.plan.time) * (alone ? ALONE : 1));
  if (Math.floor(before * 5) !== Math.floor(s.charge * 5)) w.audio.surge(s.charge);
  if (s.charge < 1) return;
  s.done = true;
  if (s.plan.opens) w.machines.open(s.plan.opens);
}
