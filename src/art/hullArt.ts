import { baked, dot, rand, type G } from "@/core/draw";
import type { Tint } from "@/core/palette";
import { PAL } from "@/core/palette";
import { bar, box, disc, type Metal } from "@/art/forge";
import type { Block, HullRoom, Room } from "@/levels/types";

/**
 * La nave por dentro: chapa fría y luces celestes, y nada que recuerde a la ciudad. Lo único tibio es lo que guardan en la
 * cámara. Va en un azul más verde que el de los robots, para que se recorten.
 */

const WALL: Metal = [PAL.roofLight, PAL.roof, PAL.roofDark];
const BACK: Metal = [PAL.roof, PAL.roofDark, PAL.roofDeep];
const FRAME: Metal = [PAL.roofEdge, PAL.roofLight, PAL.roof];

/** Franjas de peligro, en diagonal. */
export function hazard(g: G, x: number, y: number, w: number, h: number, seed = 0) {
  dot(g, x, y, PAL.roofVoid, w, h);
  for (let j = 0; j < h; j++) for (let i = (seed - j + 800) % 8 - 8; i < w; i += 8) {
    const a = Math.max(0, i);
    const b = Math.min(w, i + 4);
    if (b > a) dot(g, x + a, y + j, j ? PAL.lineDark : PAL.line, b - a, 1);
  }
}

// ---------- lo que se pisa ----------

/** El piso: una reja clara arriba y la panza de la nave abajo, con sus caños. */
export function paintHullFloor(g: G, b: Block) {
  dot(g, b.x, b.y, PAL.void, b.w, b.h);
  dot(g, b.x, b.y, PAL.roofEdge, b.w, 1);
  dot(g, b.x, b.y + 1, PAL.roofLight, b.w, 4);
  for (let x = 0; x < b.w; x += 4) dot(g, b.x + x, b.y + 2, PAL.roof, 2, 2);
  for (let x = 0; x < b.w; x += 46) { dot(g, b.x + x, b.y, PAL.void, 1, 7); dot(g, b.x + x + 1, b.y + 1, PAL.roofEdge, 1, 4); }
  dot(g, b.x, b.y + 5, PAL.roofDark, b.w, 2);
  const deep = Math.min(b.h, 74);
  dot(g, b.x, b.y + 7, PAL.roofDeep, b.w, deep - 7);
  // caños que van y vienen por abajo
  for (let j = 0; j < 3; j++) {
    const y = b.y + 14 + j * 15;
    const thick = [5, 3, 7][j];
    dot(g, b.x, y, PAL.void, b.w, thick + 2);
    dot(g, b.x, y + 1, PAL.roofDark, b.w, thick);
    dot(g, b.x, y + 1, PAL.roof, b.w, 1);
    for (let x = 12 + j * 21; x < b.w - 6; x += 58) { dot(g, b.x + x, y - 1, PAL.void, 7, thick + 4); dot(g, b.x + x + 1, y, PAL.roof, 5, thick + 2); dot(g, b.x + x + 1, y, PAL.roofLight, 5, 1); }
  }
  for (let x = 20; x < b.w - 8; x += 92) { dot(g, b.x + x, b.y + 9, PAL.void, 8, 4); dot(g, b.x + x + 1, b.y + 10, PAL.sparkDark, 6, 2); dot(g, b.x + x + 1, b.y + 10, PAL.spark, 2, 2); }
  // las costillas, y el borde de abajo
  for (let x = 30; x < b.w; x += 92) { dot(g, b.x + x, b.y + 7, PAL.void, 9, deep - 7); dot(g, b.x + x + 1, b.y + 7, PAL.roofDark, 7, deep - 8); dot(g, b.x + x + 1, b.y + 7, PAL.roof, 1, deep - 8); }
  dot(g, b.x, b.y + deep - 2, PAL.roof, b.w, 1);
  if (b.h > deep) g.clearRect(b.x, b.y + deep, b.w, b.h - deep);
  // en cada corte, la boca con franjas
  for (const x of [b.x, b.x + b.w - 5]) hazard(g, x, b.y + 5, 5, 20, x);
}

/** Todo lo que cuelga de arriba: se ve sobre todo su parte de abajo. */
export function paintCeiling(g: G, b: Block) {
  dot(g, b.x, b.y, PAL.void, b.w, b.h);
  dot(g, b.x + 1, b.y, PAL.roofDeep, b.w - 2, b.h);
  const low = b.y + b.h;
  for (let y = low - 34; y > b.y - 34; y -= 34) {
    dot(g, b.x + 1, y, PAL.void, b.w - 2, 1);
    dot(g, b.x + 1, y + 1, PAL.roofDark, b.w - 2, 1);
  }
  for (let x = 0; x < b.w; x += 46) { dot(g, b.x + x, b.y, PAL.void, 1, b.h); dot(g, b.x + x + 1, b.y, PAL.roofDark, 1, b.h); }
  // remaches, y alguna chapa más clara
  for (let x = 6; x < b.w - 4; x += 46) for (let y = low - 30; y > b.y; y -= 34) {
    if (rand(x * 1.3 + y + b.x) > 0.72) dot(g, b.x + x - 4, y - 2, PAL.roofDark, 44, 31);
    for (const d of [0, 34]) dot(g, b.x + x + d, y, PAL.roof, 1, 1);
  }
  if (b.w < 40) { dot(g, b.x + 1, b.y, PAL.roofLight, 1, b.h); dot(g, b.x + b.w - 2, b.y, PAL.roofVoid, 1, b.h); hazard(g, b.x + 1, low - 7, b.w - 2, 6, b.x); return; }
  // la viga de abajo
  dot(g, b.x, low - 9, PAL.void, b.w, 9);
  dot(g, b.x, low - 8, PAL.roof, b.w, 6);
  dot(g, b.x, low - 8, PAL.roofLight, b.w, 1);
  for (let x = 0; x < b.w; x += 12) dot(g, b.x + x + 3, low - 5, PAL.roofDeep, 5, 2);
  dot(g, b.x, low - 2, PAL.roofDark, b.w, 1);
}

/** La pasarela: se ve a través. */
export function paintGrate(g: G, x: number, y: number, w: number) {
  dot(g, x - 1, y - 1, PAL.void, w + 2, 7);
  dot(g, x, y, PAL.roofEdge, w, 1);
  dot(g, x, y + 1, PAL.roofLight, w, 4);
  for (let i = 2; i < w - 2; i += 5) dot(g, x + i, y + 2, PAL.void, 3, 2);
  for (let i = 0; i < w; i += 24) { dot(g, x + i, y + 5, PAL.void, 3, 4); dot(g, x + i + 1, y + 5, PAL.roof, 1, 3); }
}

// ---------- las paredes de cada lugar ----------

const PLATE = { w: 52, h: 36 };
function plates(g: G, r: Room, dim: boolean) {
  dot(g, r.x, r.y, PAL.roofVoid, r.w, r.h);
  for (let y = r.y + r.h - PLATE.h, j = 0; y > r.y - PLATE.h; y -= PLATE.h, j++) for (let x = r.x - (j % 2) * 26, i = 0; x < r.x + r.w; x += PLATE.w, i++) {
    const v = rand(i * 3.1 + j * 7.7 + r.seed);
    dot(g, x, y, v > 0.66 && !dim ? PAL.roofDark : PAL.roofDeep, PLATE.w - 1, PLATE.h - 1);
    dot(g, x, y, v > 0.66 && !dim ? PAL.roof : PAL.roofDark, PLATE.w - 1, 1);
    if (v < 0.16) for (let k = 0; k < 5; k++) { dot(g, x + 9, y + 10 + k * 4, PAL.roofVoid, 20, 2); dot(g, x + 9, y + 12 + k * 4, PAL.roofDark, 20, 1); }
    if (v > 0.9) { dot(g, x + 30, y + 8, PAL.roofVoid, 14, 10); dot(g, x + 31, y + 9, PAL.sparkDark, 12, 8); for (let k = 0; k < 3; k++) dot(g, x + 32, y + 10 + k * 2, PAL.spark, 3 + rand(k + v) * 7, 1); }
    dot(g, x + 3, y + 3, PAL.roofDark); dot(g, x + PLATE.w - 5, y + 3, PAL.roofDark);
  }
}

/** Una costilla de piso a techo, con su luz. */
function rib(g: G, x: number, r: Room) {
  dot(g, x - 1, r.y, PAL.void, 13, r.h);
  dot(g, x, r.y, PAL.roofDark, 11, r.h);
  dot(g, x, r.y, PAL.roof, 2, r.h);
  dot(g, x + 9, r.y, PAL.roofDeep, 2, r.h);
  for (let y = r.y + r.h - 10; y > r.y; y -= 18) dot(g, x + 5, y, PAL.roofDeep, 2, 2);
  const low = r.y + r.h;
  for (let j = 0; j < 9; j++) { dot(g, x - 1 - Math.max(0, j - 4), low - 9 + j, PAL.void, 13 + Math.max(0, j - 4) * 2, 1); dot(g, x - Math.max(0, j - 4), low - 9 + j, PAL.roof, 11 + Math.max(0, j - 4) * 2, 1); }
}

const pipe = (g: G, x: number, y: number, w: number, thick: number) => {
  dot(g, x, y - 1, PAL.void, w, thick + 2);
  dot(g, x, y, PAL.roofDark, w, thick);
  dot(g, x, y + (thick > 3 ? 1 : 0), PAL.roofLight, w, 1);
  for (let i = 26; i < w; i += 74) { dot(g, x + i, y - 2, PAL.void, 6, thick + 4); dot(g, x + i + 1, y - 1, PAL.roof, 4, thick + 2); }
};

/** Un robot sin prender, colgado de su percha. Hay cientos. */
export const sleeper = () => baked("dormido", 15, 27, (g) => {
  dot(g, 6, 0, PAL.roof, 2, 4);
  dot(g, 2, 3, PAL.void, 11, 9);
  dot(g, 3, 4, PAL.hullDark, 9, 7);
  dot(g, 3, 4, PAL.hull, 9, 1);
  dot(g, 5, 6, PAL.void, 7, 4);
  dot(g, 1, 11, PAL.void, 13, 8);
  dot(g, 2, 12, PAL.hullDark, 11, 6);
  dot(g, 2, 12, PAL.hull, 8, 1);
  dot(g, 2, 13, PAL.hull, 1, 4);
  for (const x of [3, 8]) { dot(g, x, 18, PAL.void, 5, 9); dot(g, x + 1, 18, PAL.hullDeep, 3, 7); dot(g, x + 1, 24, PAL.hullDark, 4, 2); }
});

/** El estante entero: filas y filas. `x` es el borde izquierdo e `y`, el piso. */
function rack(g: G, x: number, y: number, w: number, rows: number, seed: number) {
  const tall = rows * 31 + 6;
  for (const s of [0, w - 4]) { dot(g, x + s - 1, y - tall, PAL.void, 6, tall); dot(g, x + s, y - tall, PAL.roof, 4, tall); dot(g, x + s, y - tall, PAL.roofLight, 1, tall); }
  for (let j = 0; j < rows; j++) {
    const top = y - (j + 1) * 31;
    for (let i = 0; i * 15 < w - 20; i++) {
      // algunos ya no están
      if (rand(i * 3.7 + j * 9.1 + seed) < 0.12) continue;
      g.drawImage(sleeper(), x + 5 + i * 15, top + 2);
      if (rand(i * 5.3 + j * 2.9 + seed) > 0.62) dot(g, x + 13 + i * 15, top + 9, PAL.roseDark, 2, 1);
    }
    dot(g, x, top - 1, PAL.void, w, 5);
    dot(g, x, top, PAL.roofLight, w, 1);
    dot(g, x, top + 1, PAL.roof, w, 2);
  }
}

/** Una boca al cielo, sin vidrio: la tapa un campo que apenas se ve. */
function mouth(g: G, x: number, y: number, w: number, h: number) {
  hazard(g, x - 5, y - 5, w + 10, h + 10, x);
  dot(g, x - 1, y - 1, PAL.void, w + 2, h + 2);
  g.clearRect(x, y, w, h);
  for (let j = 0; j < h; j += 3) for (let i = (j * 5) % 9; i < w; i += 9) dot(g, x + i, y + j, PAL.sparkDark, 3, 1);
  for (const s of [-9, w + 4]) { dot(g, x + s, y - 4, PAL.void, 5, h + 8); dot(g, x + s + 1, y - 3, PAL.roofLight, 3, h + 6); for (let j = 4; j < h; j += 12) dot(g, x + s + 2, y + j, PAL.spark, 1, 5); }
}

/** El pozo por el que sube el montacargas: dos canaletas y la panza abierta. */
function dock(g: G, r: Room) {
  plates(g, r, true);
  const low = r.y + r.h;
  for (let x = 16; x < r.w; x += 128) rib(g, r.x + x, r);
  for (let y = low - 190; y < low - 30; y += 52) for (let x = 70; x < r.w - 60; x += 128) { dot(g, r.x + x, y, PAL.void, 40, 8); dot(g, r.x + x + 1, y + 1, PAL.sparkDark, 38, 2); dot(g, r.x + x + 1, y + 4, PAL.roofDark, 38, 2); }
  hazard(g, r.x, low - 8, r.w, 8);
}

function hangar(g: G, r: Room) {
  plates(g, r, false);
  const low = r.y + r.h;
  for (let x = 24; x < r.w - 90; x += 330) {
    mouth(g, r.x + x + 12, low - 128, 150, 92);
    rack(g, r.x + x + 196, low - 6, 104, 5, x + r.seed);
  }
  for (let x = 0; x < r.w; x += 330) { rib(g, r.x + x, r); rib(g, r.x + x + 200, r); rib(g, r.x + x + 316, r); }
  // los rieles de la grúa
  for (const y of [low - 172, low - 166]) { dot(g, r.x, y, PAL.void, r.w, 4); dot(g, r.x, y + 1, PAL.roofLight, r.w, 1); dot(g, r.x, y + 2, PAL.roof, r.w, 1); }
  pipe(g, r.x, low - 30, r.w, 4);
}

function line(g: G, r: Room) {
  plates(g, r, false);
  const low = r.y + r.h;
  for (let x = 10; x < r.w; x += 148) {
    const s = rand(x + r.seed);
    // las máquinas que los arman
    box(g, r.x + x + 20, low - 64, 58, 58, BACK, 0);
    box(g, r.x + x + 26, low - 58, 30, 22, [PAL.sparkDark, PAL.roofVoid, PAL.roofVoid], 0);
    for (let k = 0; k < 4; k++) dot(g, r.x + x + 29 + k * 6, low - 54 + rand(k + s) * 12, PAL.spark, 3, 1);
    disc(g, r.x + x + 67, low - 47, 7, WALL);
    disc(g, r.x + x + 67, low - 47, 2, BACK);
    for (let k = 0; k < 5; k++) dot(g, r.x + x + 27 + k * 9, low - 28, k % 2 ? PAL.roofLight : PAL.roof, 6, 3);
    bar(g, r.x + x + 84, low - 88, r.x + x + 100, low - 60, 4, BACK);
    bar(g, r.x + x + 100, low - 60, r.x + x + 92, low - 40, 3, BACK);
    disc(g, r.x + x + 101, low - 61, 4, WALL);
    rib(g, r.x + x + 124, r);
  }
  pipe(g, r.x, r.y + 12, r.w, 6);
  pipe(g, r.x, low - 18, r.w, 4);
}

function tunnel(g: G, r: Room) {
  plates(g, r, true);
  const low = r.y + r.h;
  pipe(g, r.x, r.y + 8, r.w, 7);
  pipe(g, r.x, r.y + 20, r.w, 3);
  pipe(g, r.x, r.y + 26, r.w, 3);
  pipe(g, r.x, low - 16, r.w, 5);
  for (let x = 18; x < r.w - 20; x += 96) {
    const v = rand(x * 1.9 + r.seed);
    if (v > 0.5) {
      // un ventilador parado
      disc(g, r.x + x + 48, low - 40, 13, BACK);
      disc(g, r.x + x + 48, low - 40, 10, [PAL.roofVoid, PAL.roofVoid, PAL.void]);
      for (let k = 0; k < 4; k++) bar(g, r.x + x + 48, low - 40, Math.round(r.x + x + 48 + Math.cos(k * 1.57 + v * 3) * 8), Math.round(low - 40 + Math.sin(k * 1.57 + v * 3) * 8), 1, WALL);
    } else {
      box(g, r.x + x + 38, low - 52, 22, 28, BACK, 0);
      for (let k = 0; k < 3; k++) dot(g, r.x + x + 42, low - 46 + k * 6, k ? PAL.roofLight : PAL.spark, 9, 2);
    }
    rib(g, r.x + x, r);
    // los cables que cuelgan
    for (let k = 0; k < 60; k++) dot(g, r.x + x + 16 + k, r.y + 30 + Math.sin((k / 60) * Math.PI) * (9 + v * 8), PAL.void, 1, 2);
  }
}

/** La cámara redonda: todo apunta a la compuerta del medio. */
function chamber(g: G, r: Room) {
  plates(g, r, true);
  const low = r.y + r.h;
  const [cx, cy] = [r.x + r.seed, low - 46];
  for (const [far, thick, ink, lit] of [[158, 9, PAL.roofDark, PAL.roof], [120, 7, PAL.roofDark, PAL.roof], [84, 11, PAL.roof, PAL.roofLight]] as const) {
    for (let y = -far - 1; y <= 46; y++) for (const s of [-1, 1]) {
      const out = Math.sqrt(Math.max(0, far * far - y * y));
      const inn = Math.sqrt(Math.max(0, (far - thick) ** 2 - y * y));
      if (out - inn < 1) continue;
      const at = s > 0 ? cx + inn : cx - out;
      dot(g, at - 1, cy + y, PAL.void, out - inn + 2, 1);
      dot(g, at, cy + y, ink, out - inn, 1);
      dot(g, s > 0 ? at : at, cy + y, s < 0 || y < -far * 0.4 ? lit : ink, 1, 1);
    }
  }
  // los rayos, de un anillo al otro
  for (let k = 0; k < 13; k++) {
    const a = Math.PI + (k / 12) * Math.PI;
    for (const [from, to] of [[86, 112], [124, 148]]) bar(g, Math.round(cx + Math.cos(a) * from), Math.round(cy + Math.sin(a) * from), Math.round(cx + Math.cos(a) * to), Math.round(cy + Math.sin(a) * to), 3, k % 2 ? BACK : WALL);
  }
  for (const x of [14, r.w - 26]) rib(g, r.x + x, r);
}

/** La bahía: una fila de compuertas redondas, cada una con su número. */
function bay(g: G, r: Room) {
  plates(g, r, false);
  const low = r.y + r.h;
  for (let x = 26, i = 1; x < r.w - 130; x += 88, i++) {
    const cx = r.x + x + 34;
    disc(g, cx, low - 40, 26, FRAME);
    disc(g, cx, low - 40, 21, BACK);
    for (let k = 0; k < 8; k++) dot(g, cx + Math.cos(k * 0.785) * 23 - 1, low - 40 + Math.sin(k * 0.785) * 23 - 1, PAL.roofDark, 2, 2);
    dot(g, cx - 1, low - 60, PAL.void, 2, 40);
    for (const s of [-1, 1]) { dot(g, cx + s * 9 - 2, low - 46, PAL.roofLight, 4, 12); dot(g, cx + s * 9 - 2, low - 46, PAL.roofEdge, 4, 1); }
    dot(g, cx - 4, low - 77, PAL.void, 9, 5);
    // las demás ya no andan
    dot(g, cx - 3, low - 76, PAL.roseDark, 7, 3);
    rib(g, r.x + x - 16, r);
  }
  pipe(g, r.x, r.y + 12, r.w, 6);
  for (let x = 0; x < r.w; x += 30) dot(g, r.x + x, low - 5, PAL.lineDark, 16, 2);
}

const ROOMS: Record<HullRoom, (g: G, r: Room) => void> = { dock, hangar, line, tunnel, chamber, bay };
export const isHull = (made?: string): made is HullRoom => !!made && made in ROOMS;
/** En la cámara, `seed` dice a cuánto del borde está el centro. */
export function paintHull(g: G, r: Room) {
  g.save();
  g.beginPath();
  g.rect(r.x, r.y, r.w, r.h);
  g.clip();
  ROOMS[r.made as HullRoom](g, r);
  // la junta con el piso
  dot(g, r.x, r.y + r.h - 3, PAL.void, r.w, 3);
  for (const q of lampsOf(r)) lamp(g, q.x, q.y, q.tint);
  g.restore();
}

// ---------- luces ----------

export type Lamp = { x: number; y: number; r: number; a: number; tint: Tint };
const LAMPS: Record<HullRoom, { every: number; up: number; r: number; a: number; tint: Tint } | null> = {
  dock: { every: 128, up: 150, r: 150, a: 0.5, tint: "spark" },
  hangar: { every: 165, up: 148, r: 168, a: 0.6, tint: "spark" }, line: { every: 148, up: 104, r: 128, a: 0.62, tint: "spark" }, tunnel: { every: 192, up: 62, r: 76, a: 0.52, tint: "spark" },
  chamber: null, bay: { every: 88, up: 112, r: 122, a: 0.56, tint: "spark" },
};
const lampCache = new WeakMap<Room, Lamp[]>();
/** Las luces de un lugar: las usan el dibujo y la oscuridad. */
export function lampsOf(r: Room): Lamp[] {
  let list = lampCache.get(r);
  if (list) return list;
  const kind = LAMPS[r.made as HullRoom];
  list = [];
  if (kind) for (let x = kind.every * 0.42; x < r.w - 20; x += kind.every) list.push({ x: Math.round(r.x + x), y: r.y + r.h - kind.up, r: kind.r, a: kind.a, tint: kind.tint });
  else for (const x of [-150, 150]) list.push({ x: r.x + r.seed + x, y: r.y + r.h - 120, r: 146, a: 0.5, tint: "spark" });
  lampCache.set(r, list);
  return list;
}
function lamp(g: G, x: number, y: number, tint: Tint) {
  const [dark, mid, hi] = tint === "rose" ? [PAL.roseDark, PAL.rose, PAL.bone] : [PAL.sparkDark, PAL.spark, PAL.sparkLight];
  dot(g, x - 11, y - 3, PAL.void, 22, 6);
  dot(g, x - 10, y - 2, dark, 20, 4);
  dot(g, x - 9, y - 1, mid, 18, 2);
  dot(g, x - 7, y - 1, hi, 14, 1);
}
