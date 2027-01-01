import { chase, clamp } from "@/core/draw";
import type { World } from "@/game/world";

/**
 * La cámara no copia cada vuelta de Gary. Peleando lo deja moverse por el medio de la pantalla sin correrse, y caminando se
 * adelanta recién cuando va de verdad para un lado. Nunca arranca ni frena de golpe.
 */

export type Camera = {
  /** El medio de lo que se ve, y a qué velocidad va. */
  x: number;
  vx: number;
  /** Lo que sigue, sin contar lo que se adelanta. */
  mid: number;
  /** Cuánto se puede correr Gary sin que lo siga. */
  slack: number;
  lead: number;
  /** Lo que se estira para mostrar algo que pasa lejos. */
  peek: number;
  /** Para dónde va Gary de verdad, lo que caminó para el otro lado y a qué ritmo. */
  way: 1 | -1;
  turned: number;
  pace: number;
  wasX: number;
  /** Segundos desde que hubo un robot a la vista. */
  calm: number;
  y: number;
  floor: number;
  /** El último borde izquierdo que se dibujó. */
  shown: number;
  fresh: boolean;
};
export const createCamera = (): Camera => ({ x: 0, vx: 0, mid: 0, slack: 0, lead: 0, peek: 0, way: 1, turned: 0, pace: 0, wasX: 0, calm: 99, y: 0, floor: 0, shown: 0, fresh: true });

/** Lo que puede saltar sin que la cámara suba. */
const RISE = 66;
/** Cuánto se corre Gary sin arrastrarla, como parte de la pantalla. */
const SLACK = { calm: 0.02, fight: 0.11 };
/** Cuánto se adelanta, a qué velocidad, y cuánto hay que caminar para el otro lado para que cambie. */
const LEAD = { part: 0.14, most: 46, calm: 1.2, fight: 0.7, turn: 52 };
/** Qué tan firme lo sigue: más alto, más pegada. */
const GRIP = { calm: 5.6, fight: 4.2 };
/** La pelea sigue contando un rato después del último robot. */
const CALM_AFTER = 1.6;
/** Lo mínimo que queda entre Gary y el borde. */
const MARGIN = 46;

/** De qué lado están los robots que se ven: -1 todos a la izquierda, 1 todos a la derecha. Null, si no hay ninguno. */
function sideOfFoes(w: World): number | null {
  const { view, gary } = w;
  let [sum, n] = [0, 0];
  for (const f of w.foes) {
    if (f.gone || f.asleep || f.kind === "beacon" || f.body.x < view.x - 24 || f.body.x > view.x + view.w + 24) continue;
    sum += Math.sign(f.body.x - gary.body.x);
    n++;
  }
  return n ? sum / n : w.director.arena() ? 0 : null;
}

/**
 * Deja en `w.view` lo que se ve. `floorAt`: a qué parte de la pantalla queda el piso, de 0 a 1. `spare`: cuánto puede pasarse
 * del borde derecho de una emboscada, para que los botones del celular no tapen esa punta.
 */
export function stepCamera(c: Camera, w: World, viewW: number, viewH: number, dt: number, floorAt = 0.8, spare = 0) {
  const { body, dir } = w.gary;
  const { bounds, plan, focus } = w;
  const most = Math.min(LEAD.most, viewW * LEAD.part);
  const half = viewW / 2;
  const to = Math.min(plan.w, bounds.to + spare);
  const inside = (x: number) => (to - bounds.from <= viewW ? (bounds.from + to) / 2 : clamp(x, bounds.from + half, to - half));
  if (c.fresh) Object.assign(c, { mid: body.x, way: dir, lead: dir * most, x: inside(body.x + dir * most), wasX: body.x, floor: body.y, y: body.y - viewH * floorAt });

  const side = sideOfFoes(w);
  c.calm = side === null ? c.calm + dt : 0;
  const fighting = c.calm < CALM_AFTER;
  // darse vuelta no alcanza: tiene que caminar un tramo para ese lado
  const walked = (body.x - c.wasX) * c.way;
  c.wasX = body.x;
  c.turned = Math.max(0, c.turned - walked);
  if (c.turned > LEAD.turn) { c.way = c.way > 0 ? -1 : 1; c.turned = 0; }
  // corriendo parejo, lo que se atrasa se compensa de a poco
  c.pace = chase(c.pace, fighting ? 0 : body.vx, 1.1, dt);
  c.lead = chase(c.lead, fighting ? (side ?? 0) * most : c.way * most, fighting ? LEAD.fight : LEAD.calm, dt);
  c.slack = chase(c.slack, viewW * (fighting ? SLACK.fight : SLACK.calm), 1.6, dt);
  c.mid = clamp(c.mid, body.x - c.slack, body.x + c.slack);
  const grip = fighting ? GRIP.fight : GRIP.calm;
  const reach = half - MARGIN;
  const plain = c.mid + c.lead + (c.pace * 2) / grip;
  c.peek = chase(c.peek, focus ? clamp(focus.x, body.x - reach, body.x + reach) - plain : 0, focus ? 2.4 : 1.6, dt);
  const goal = inside(plain + c.peek);

  // un resorte que no se pasa: acelera y frena de a poco, sin saltos aunque cambien los límites
  if (!c.fresh) {
    const gap = c.x - goal;
    const pull = (c.vx + grip * gap) * dt;
    const k = Math.exp(-grip * dt);
    c.vx = (c.vx - grip * pull) * k;
    c.x = goal + (gap + pull) * k;
  }
  c.x = clamp(c.x, body.x - reach, body.x + reach);

  // se redondea junto con Gary, para que no tiemble; quieta, no acompaña el redondeo de él
  const left = c.x - half;
  const tied = Math.round(body.x) + Math.round(left - body.x);
  if (c.fresh || Math.abs(left - c.shown) >= 1) c.shown = tied;

  if (body.grounded) c.floor = body.y;
  else if (body.y > c.floor) c.floor = body.y;
  else if (body.y < c.floor - RISE) c.floor = body.y + RISE;
  const high = c.floor - viewH * floorAt;
  c.y = c.fresh ? high : chase(c.y, high, 4, dt);
  c.y = plan.h <= viewH ? plan.h - viewH : clamp(c.y, -60, plan.h - viewH);
  c.fresh = false;
  w.view = { x: c.shown, y: Math.round(c.y), w: viewW, h: viewH };
}
