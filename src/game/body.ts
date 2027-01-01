import type { Rect } from "@/core/draw";

/** Choques. Un cuerpo se mide desde el centro de los pies: `x` es el medio e `y`, el piso. */

export type Body = {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  grounded: boolean;
  /** Segundos que le quedan de atravesar tablas hacia abajo. */
  drop: number;
  /** De qué lado tiene una pared: -1, 1 o 0. */
  wall: -1 | 0 | 1;
};

export const createBody = (x: number, y: number, w: number, h: number): Body => ({ x, y, w, h, vx: 0, vy: 0, grounded: false, drop: 0, wall: 0 });

/** Lo que frena (`blocks`) y lo que solo sostiene desde arriba (`ledges`). */
export type Land = { blocks: Rect[]; ledges: { x: number; y: number; w: number }[] };

/** Lo que se sube caminando, sin saltar. */
const STEP_UP = 8;
/** Y lo que se baja sin despegarse del piso. */
const STEP_DOWN = 9;
const SKIN = 0.01;

const overlaps = (b: Body, r: Rect, y = b.y) => b.x + b.w / 2 > r.x + SKIN && b.x - b.w / 2 < r.x + r.w - SKIN && y > r.y + SKIN && y - b.h < r.y + r.h - SKIN;
const fits = (b: Body, land: Land, y: number) => !land.blocks.some((r) => overlaps(b, r, y));

/** El piso más alto entre `y` y `y + reach`, debajo del cuerpo. */
function floorBelow(b: Body, land: Land, y: number, reach: number): number | null {
  let best: number | null = null;
  const over = (x: number, w: number) => b.x + b.w / 2 > x + SKIN && b.x - b.w / 2 < x + w - SKIN;
  const take = (top: number) => { if (top >= y - SKIN && top <= y + reach && (best === null || top < best)) best = top; };
  for (const r of land.blocks) if (over(r.x, r.w)) take(r.y);
  if (b.drop <= 0) for (const l of land.ledges) if (over(l.x, l.w)) take(l.y);
  return best;
}

export function moveBody(b: Body, land: Land, dt: number) {
  const walked = b.grounded;
  b.drop = Math.max(0, b.drop - dt);
  b.wall = 0;
  const dx = b.vx * dt;
  b.x += dx;
  if (dx) for (const r of land.blocks) {
    if (!overlaps(b, r)) continue;
    const rise = b.y - r.y;
    if (walked && rise <= STEP_UP && fits(b, land, r.y)) {
      b.y = r.y;
      continue;
    }
    b.x = dx > 0 ? r.x - b.w / 2 : r.x + r.w + b.w / 2;
    b.wall = dx > 0 ? 1 : -1;
    b.vx = 0;
  }
  const dy = b.vy * dt;
  if (b.vy >= 0) {
    // los escalones chicos se bajan caminando
    const floor = floorBelow(b, land, b.y, walked && b.vy < 60 ? Math.max(dy, STEP_DOWN) : dy);
    b.grounded = floor !== null;
    b.y = floor ?? b.y + dy;
    if (b.grounded) b.vy = 0;
    return;
  }
  b.grounded = false;
  b.y += dy;
  for (const r of land.blocks) if (overlaps(b, r)) {
    b.y = r.y + r.h + b.h;
    b.vy = 0;
  }
}

/** Lo corre de costado sin cambiarle la velocidad: una cinta, un empujón. Si hay pared, se queda. */
export function slide(b: Body, land: Land, dx: number) {
  const was = b.x;
  b.x += dx;
  if (land.blocks.some((r) => overlaps(b, r) && b.y - r.y > STEP_UP)) b.x = was;
}
/** Saca a un cuerpo de adentro de un bloque, por el lado que tenga más cerca. */
export function expel(b: Body, r: Rect) {
  if (!overlaps(b, r)) return;
  b.x = b.x < r.x + r.w / 2 ? r.x - b.w / 2 - 0.5 : r.x + r.w + b.w / 2 + 0.5;
}

/** Lo más alto que trepa un robot de un salto. */
const HOP = 36;
/** Con qué envión pasa lo que tiene adelante, o 0 si es muy alto. `pull`: su gravedad. */
export function hopOver(b: Body, land: Land, pull: number): number {
  if (!b.wall) return 0;
  const edge = b.x + b.wall * (b.w / 2 + 2);
  const tops = land.blocks.filter((r) => edge > r.x && edge < r.x + r.w && r.y < b.y - 0.5 && r.y + r.h > b.y - HOP).map((r) => r.y);
  const rise = b.y - Math.min(...tops);
  return tops.length && rise <= HOP ? -Math.sqrt(2 * pull * (rise + 4)) : 0;
}

/** Hay dónde pisar en `x`, a la altura de `y` o hasta `down` más abajo. */
export const floorAt = (land: Land, x: number, y: number, down = 30) => [...land.blocks, ...land.ledges].some((r) => x >= r.x && x < r.x + r.w && r.y >= y - 9 && r.y <= y + down);

/** Adelante no hay ni piso ni pared: un hueco. Un escalón para arriba no lo es. */
export const gapAhead = (land: Land, b: Body, dir: number) => {
  const x = b.x + Math.sign(dir) * 10;
  return !floorAt(land, x, b.y) && !land.blocks.some((r) => x >= r.x && x < r.x + r.w && r.y < b.y && r.y + r.h > b.y - 4);
};

/** Está parado sobre una tabla de las que se atraviesan. */
export const onLedge = (b: Body, land: Land) => b.grounded && land.ledges.some((l) => Math.abs(l.y - b.y) < 0.5 && b.x + b.w / 2 > l.x && b.x - b.w / 2 < l.x + l.w) && !land.blocks.some((r) => Math.abs(r.y - b.y) < 0.5 && b.x + b.w / 2 > r.x && b.x - b.w / 2 < r.x + r.w);

export const midY = (b: Body) => b.y - b.h / 2;
/** Un círculo toca al cuerpo. */
export function touches(b: Body, x: number, y: number, r: number): boolean {
  const dx = Math.max(0, Math.abs(b.x - x) - b.w / 2);
  const dy = Math.max(0, Math.abs(midY(b) - y) - b.h / 2);
  return dx * dx + dy * dy < r * r;
}
export const bodiesTouch = (a: Body, b: Body) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && a.y > b.y - b.h && b.y > a.y - a.h;

/** Hay una pared entre dos puntos. */
export function blocked(land: Land, x0: number, y0: number, x1: number, y1: number): boolean {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
  for (let i = 1; i < n; i++) {
    const [x, y] = [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n];
    if (land.blocks.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h)) return true;
  }
  return false;
}
