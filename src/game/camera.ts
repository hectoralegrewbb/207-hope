import { chase, clamp, goTo } from "@/core/draw";
import type { World } from "@/game/world";

/**
 * La cámara va un poco adelantada hacia donde mira Gary. Se guarda como distancia a él, y no como lugar: así, aunque todo se
 * redondee a píxeles enteros, Gary no tiembla en la pantalla.
 */

export type Camera = { off: number; lead: number; y: number; floor: number; from: number; to: number; fresh: boolean };
export const createCamera = (): Camera => ({ off: 0, lead: 0, y: 0, floor: 0, from: 0, to: 0, fresh: true });

/** Lo que puede saltar sin que la cámara suba. */
const SLACK = 46;
/** Velocidad a la que se cierran los límites de una emboscada. */
const CLOSE = 260;

/** Deja en `w.view` lo que se ve. `floorAt`: a qué parte de la pantalla queda el piso, de 0 a 1. */
export function stepCamera(c: Camera, w: World, viewW: number, viewH: number, dt: number, floorAt = 0.8) {
  const { body, dir } = w.gary;
  const { bounds, plan } = w;
  const at = Math.round(body.x);
  if (c.fresh) Object.assign(c, { lead: dir * 30, off: dir * 30 - viewW / 2, floor: body.y, from: bounds.from, to: bounds.to, y: body.y - viewH * floorAt });
  c.lead = chase(c.lead, dir * Math.min(46, viewW * 0.15), 2.6, dt);
  c.off = c.fresh ? c.off : chase(c.off, c.lead + body.vx * 0.12 - viewW / 2, 6, dt);

  // al cerrarse, los límites arrancan de lo que se ve y se van corriendo
  c.from = bounds.from <= c.from ? bounds.from : goTo(Math.max(c.from, Math.min(w.view.x, bounds.from)), bounds.from, CLOSE * dt);
  c.to = bounds.to >= c.to ? bounds.to : goTo(Math.min(c.to, Math.max(w.view.x + viewW, bounds.to)), bounds.to, CLOSE * dt);
  const free = at + Math.round(c.off);
  const room = c.to - c.from - viewW;
  const x = Math.round(room < 0 ? c.from + room / 2 : clamp(free, c.from, c.from + room));
  if (x !== free) c.off = x - body.x;

  if (body.grounded) c.floor = body.y;
  else if (body.y > c.floor) c.floor = body.y;
  else if (body.y < c.floor - SLACK) c.floor = body.y + SLACK;
  const goal = c.floor - viewH * floorAt;
  c.y = c.fresh ? goal : chase(c.y, goal, 5, dt);
  c.y = plan.h <= viewH ? plan.h - viewH : clamp(c.y, -60, plan.h - viewH);
  c.fresh = false;
  w.view = { x, y: Math.round(c.y), w: viewW, h: viewH };
}
