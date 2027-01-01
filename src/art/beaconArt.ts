import { ball, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { Sprite } from "@/core/pixelArt";
import { bar, box, forge, type Metal } from "@/art/forge";

/** La baliza: una estaca de las naves clavada en la calle, con un corazón rosa a la vista y un haz que sube hasta ellas. */

/** Alto del cuerpo, y a qué altura del piso está el corazón. */
export const BEACON = { h: 48, core: -27 };
const HULL: Metal = [PAL.hullEdge, PAL.hullLight, PAL.hull];
const DEEP: Metal = [PAL.hullLight, PAL.hull, PAL.hullDark];
const SIZE = { w: 40, h: 62 };

const cache = new Map<string, Sprite>();
const keep = (key: string, make: () => Sprite) => {
  let s = cache.get(key);
  if (!s) cache.set(key, (s = make()));
  return s;
};

/** Las baldosas que levantó al clavarse, y las garras. `g` tiene el piso en `y`. */
function roots(g: G, x: number, y: number) {
  for (let i = 0; i < 13; i++) {
    const [dx, up] = [(rand(i * 3.7) - 0.5) * 36, rand(i * 5.1) * 5];
    dot(g, x + dx - 1, y - up - 1, PAL.void, 6, 4);
    dot(g, x + dx, y - up, i % 2 ? PAL.roadLight : PAL.stoneLight, 4, 2);
  }
  for (const s of [-1, 1]) {
    bar(g, x + s * 5 - 1, y - 15, x + s * 14 - 1, y - 9, 3, HULL);
    bar(g, x + s * 14 - 1, y - 9, x + s * 15 - 1, y, 3, DEEP);
  }
}

/** `worn`: 0 entera, 1 golpeada, 2 a punto de romperse. */
export const beaconArt = (worn: 0 | 1 | 2, hot: boolean): Sprite => keep(`${worn}${hot}`, () => forge(SIZE.w, SIZE.h, (g) => {
  const x = SIZE.w / 2;
  const y = SIZE.h - 3;
  roots(g, x, y);
  // el cuerpo: abajo ancho, el corazón entre dos columnas, y arriba la punta que larga el haz
  box(g, x - 7, y - 20, 14, 21, HULL, 0.02);
  box(g, x - 9, y - 21, 18, 5, DEEP, 0);
  for (const s of [-1, 1]) { dot(g, x + s * 4 - 1, y - 12, PAL.roseDark, 2, 8); dot(g, x + s * 4 - 1, y - 12, PAL.rose, 2, 3); }
  dot(g, x - 5, y - 35, PAL.void, 10, 15);
  for (const s of [-9, 5]) box(g, x + s, y - 36, 4, 16, HULL, 0.03);
  box(g, x - 9, y - 41, 18, 6, DEEP, 0);
  for (let j = 0; j < 9; j++) { const half = 7 - Math.floor(j * 0.62); dot(g, x - half - 1, y - 41 - j, PAL.void, half * 2 + 2, 1); dot(g, x - half, y - 41 - j, j % 3 ? PAL.hullLight : PAL.hullEdge, half * 2, 1); dot(g, x + 1, y - 41 - j, PAL.hull, half - 1, 1); }
  dot(g, x - 1, y - 54, PAL.void, 3, 5);
  dot(g, x, y - 54, PAL.hullEdge, 1, 5);
  // el corazón
  ball(g, x, y + BEACON.core, 6, PAL.roseDark);
  ball(g, x, y + BEACON.core, 4.4, hot ? PAL.bone : PAL.rose);
  ball(g, x - 1, y + BEACON.core - 1, 1.6, PAL.bone);
  if (!worn) return;
  // los golpes que se le van sumando
  for (const [dx, dy, w] of ([[-6, -15, 5], [2, -6, 5], [-8, -33, 3], [5, -39, 4], [-3, -46, 5]] as const).slice(0, worn * 2 + 1)) {
    dot(g, x + dx - 1, y + dy - 1, PAL.hullEdge, w + 2, 1);
    dot(g, x + dx, y + dy, PAL.void, w, 3);
    dot(g, x + dx + 1, y + dy + 1, PAL.ember, w - 2, 1);
  }
  if (worn < 2) return;
  for (let j = 0, at = -4; j < 30; j++) { at += (rand(j * 2.3) - 0.5) * 3; dot(g, x + at, y - 46 + j, j % 4 ? PAL.void : PAL.rose); }
  g.clearRect(x + 3, y - 54, 6, 6);
}));

/** Lo que queda clavado cuando cae. */
export const beaconWreck = (): Sprite => keep("resto", () => forge(SIZE.w, 24, (g) => {
  const x = SIZE.w / 2;
  const y = 21;
  roots(g, x, y);
  box(g, x - 7, y - 11, 14, 12, [PAL.hullLight, PAL.hullDark, PAL.hullDeep], 0.1);
  for (let i = 0; i < 14; i++) { const h = Math.floor(rand(i * 2.9) * 6); g.clearRect(x - 7 + i, y - 12, 1, h); dot(g, x - 7 + i, y - 12 + h, PAL.void); dot(g, x - 7 + i, y - 11 + h, rand(i) > 0.5 ? PAL.rust : PAL.hullLight); }
}));

/** Un aro que da vueltas alrededor del corazón. */
export function drawRing(g: G, x: number, y: number, t: number, awake: boolean) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + t * 2.4;
    const front = Math.sin(a) > 0;
    if (!front && i % 2) continue;
    dot(g, x + Math.cos(a) * 11.5, y + Math.sin(a) * 3.4, !awake ? PAL.hullLight : front ? PAL.rose : PAL.roseDark, front ? 2 : 1, 1);
  }
}

/** El haz, desde `y` hasta arriba de todo. `charge`: cuánto juntó para llamar, de 0 a 1. */
export function drawBeam(g: G, x: number, y: number, t: number, charge: number) {
  const beat = Math.floor(t * 24);
  for (let j = y; j > -3; j -= 3) {
    const k = Math.floor((y - j) / 3);
    if ((k + beat) % 3 === 0) dot(g, x - 2, j, PAL.roseDark, 1, 2);
    if ((k + beat) % 3 === 1) dot(g, x + 2, j, PAL.roseDark, 1, 2);
    dot(g, x - (charge > 0 ? 1 : 0), j, PAL.rose, charge > 0 ? 3 : 1, 3);
  }
  // los pulsos suben: despacio de costumbre, y a montones cuando llama
  const gap = charge > 0 ? 26 : 64;
  for (let j = y - ((t * (charge > 0 ? 260 : 90)) % gap); j > -8; j -= gap) {
    dot(g, x - 1, j, PAL.bone, 3, charge > 0 ? 9 : 5);
    dot(g, x - 2, j + 2, PAL.rose, 5, charge > 0 ? 5 : 2);
  }
}

const DOME = { w: 31, h: 60 };
/** La campana. Cerrada, los tiros casi no entran; abierta, queda solo el borde. */
export function drawDome(g: G, x: number, y: number, t: number, shut: boolean, hit: boolean) {
  const beat = Math.floor(t * 12);
  for (let a = 0; a <= 48; a++) {
    if (!shut && (a + beat) % 8 > 1) continue;
    const at = (a / 48) * Math.PI;
    dot(g, x + Math.cos(at) * DOME.w, y - Math.sin(at) * DOME.h, hit ? PAL.bone : (a + beat) % 6 ? PAL.rose : PAL.bone, 2, 2);
  }
  if (!shut) return;
  for (let j = 2; j < DOME.h; j += 4) {
    const half = DOME.w * Math.sqrt(1 - (j / DOME.h) ** 2);
    for (let i = -Math.floor(half); i < half; i += 6) if (((i + 90) / 6 + j / 4 + beat) % 3 < 1) dot(g, x + i + ((j / 4) % 2) * 3, y - j, hit ? PAL.rose : PAL.roseDark, 2, 1);
  }
}
