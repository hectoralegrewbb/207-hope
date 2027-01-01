import { baked, dot, rand, type G } from "@/core/draw";
import { drawText } from "@/core/font";
import { PAL } from "@/core/palette";
import type { Sprite } from "@/core/pixelArt";
import { bar, box, disc, forge, type Metal } from "@/art/forge";
import { hazard, sleeper } from "@/art/hullArt";

/** Las cosas sueltas de la nave: contenedores, estantes, la base de la cámara, el montacargas y la de escape. */

const CASE: Metal = [PAL.roofLight, PAL.roof, PAL.roofDark];
const PALE: Metal = [PAL.roofEdge, PAL.roofLight, PAL.roof];
const DARK: Metal = [PAL.roof, PAL.roofDark, PAL.roofDeep];

/** Contenedores apilados. Mide 54 de ancho; se pisa a 22 y a 40. */
const cargo = () => forge(56, 42, (g) => {
  box(g, 8, 1, 38, 20, CASE, 0);
  box(g, 0, 20, 56, 22, CASE, 0);
  for (const [x, y, w] of [[8, 1, 38], [0, 20, 28], [28, 20, 28]] as const) {
    dot(g, x + 3, y + 4, PAL.roofDeep, w - 6, 12);
    for (let i = 5; i < w - 5; i += 4) dot(g, x + i, y + 5, PAL.roofDark, 2, 10);
    dot(g, x + 3, y + 4, PAL.roofLight, w - 6, 1);
    for (const s of [1, w - 4]) { dot(g, x + s, y + 2, PAL.roofEdge, 3, 2); dot(g, x + s, y + 16, PAL.roofEdge, 3, 2); }
  }
  dot(g, 27, 21, PAL.void, 2, 20);
  hazard(g, 17, 9, 20, 4);
  dot(g, 6, 30, PAL.spark, 5, 2);
  dot(g, 45, 30, PAL.roseDark, 5, 2);
});

/** Un estante suelto con robots apagados, más cerca que los de la pared. */
const racks = () => forge(70, 74, (g) => {
  for (const x of [0, 65]) { box(g, x, 2, 5, 72, PALE, 0); }
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 4; i++) { if (i === 2 && !j) continue; g.drawImage(sleeper(), 5 + i * 15, 5 + j * 35); dot(g, 13 + i * 15, 12 + j * 35, i === 1 ? PAL.rose : PAL.roseDark, 2, 1); }
    dot(g, 0, 2 + j * 35, PAL.void, 70, 5);
    dot(g, 0, 3 + j * 35, PAL.roofEdge, 70, 1);
    dot(g, 0, 4 + j * 35, PAL.roofLight, 70, 2);
  }
});

/** La base donde la tienen: se enganchaba de los dos lados. */
const pedestal = () => forge(58, 26, (g) => {
  for (const s of [0, 1]) {
    const x = s ? 44 : 2;
    box(g, x, 6, 12, 20, CASE, 0);
    bar(g, s ? 46 : 10, 7, s ? 42 : 14, 3, 2, PALE);
    dot(g, x + 3, 11, PAL.emberDark, 6, 2);
    dot(g, x + 3, 15, PAL.emberDeep, 6, 2);
  }
  box(g, 12, 21, 34, 5, PALE, 0);
});

const NOSE = 22;
/** La de escape: una gota de chapa con una sola ventana. `open`: con la puerta abierta. `burnt`: la que ya cayó. */
const shell = (open: boolean, burnt = false) => forge(74, 46, (g) => {
  const skin: Metal = burnt ? [PAL.roofLight, PAL.roofDark, PAL.roofVoid] : [PAL.roofEdge, PAL.roofLight, PAL.roof];
  for (let y = 0; y < 42; y++) {
    const k = Math.abs(y - 21) / 21.5;
    const nose = Math.round(NOSE * Math.sqrt(Math.max(0, 1 - k * k)));
    const tail = Math.round(7 * Math.sqrt(Math.max(0, 1 - k * k)));
    const [a, b] = [14 - tail, 50 + nose];
    dot(g, a, y, PAL.void, b - a, 1);
    if (k < 0.97) dot(g, a + 1, y, y < 8 ? skin[0] : y < 27 ? skin[1] : skin[2], b - a - 2, 1);
    if (y > 2 && y < 7) dot(g, a + 8, y, PAL.bone, 20, 1);
  }
  for (const x of [15, 48]) dot(g, x, 1, PAL.void, 1, 40);
  // los motores
  for (const y of [9, 24]) { box(g, 1, y, 12, 9, DARK, 0); dot(g, 0, y + 2, burnt ? PAL.void : PAL.ember, 2, 5); }
  // la ventana de adelante
  disc(g, 60, 17, 7, DARK);
  disc(g, 60, 17, 5, burnt ? [PAL.night, PAL.night, PAL.void] : [PAL.spark, PAL.sparkDark, PAL.sparkDark]);
  if (!burnt) dot(g, 57, 14, PAL.sparkLight, 2, 2);
  // la puerta
  dot(g, 21, 6, PAL.void, 23, 33);
  if (open) {
    dot(g, 22, 7, PAL.roofVoid, 21, 31);
    dot(g, 22, 7, PAL.roofDark, 21, 2);
    dot(g, 24, 11, PAL.sparkDark, 17, 1);
    dot(g, 25, 24, PAL.roofDark, 15, 9);
    dot(g, 25, 24, PAL.roof, 15, 1);
  } else {
    box(g, 21, 6, 23, 33, skin, 0);
    box(g, 26, 11, 13, 9, [PAL.roofDark, PAL.roofVoid, PAL.roofVoid], 0);
    dot(g, 30, 27, PAL.void, 6, 2);
  }
  hazard(g, 15, 36, 33, 3);
  for (const x of [18, 45]) { box(g, x, 40, 9, 6, DARK, 0); }
  if (!burnt) return;
  for (let i = 0; i < 46; i++) dot(g, 8 + rand(i * 3) * 56, 4 + rand(i * 7) * 34, rand(i) > 0.5 ? PAL.void : PAL.emberDeep, 1 + rand(i * 5) * 5, 1 + rand(i * 2) * 2);
  for (const [x, y] of [[12, 12], [50, 30], [34, 3]]) dot(g, x, y, PAL.ember, 2, 1);
});
/** Clavada en la calle, torcida. */
const escapePod = () => forge(86, 66, (g) => {
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(44, 36);
  g.rotate(0.34);
  g.drawImage(shell(true, true).right, -37, -23);
  g.restore();
  // los cascotes que levantó
  for (let i = 0; i < 26; i++) { const x = 26 + rand(i * 3) * 58; const h = 3 + rand(i * 5) * 9; dot(g, x - 1, 65 - h, PAL.void, 8, h + 1); dot(g, x, 66 - h, i % 3 ? PAL.road : PAL.stone, 6, h); dot(g, x, 66 - h, i % 3 ? PAL.roadLight : PAL.stoneLight, 6, 1); }
});

const SHIP = { cargo, racks, pedestal, escapePod };
type ShipArt = keyof typeof SHIP;
export const isShip = (kind: string): kind is ShipArt => kind in SHIP;
export const shipArt = (kind: ShipArt) => SHIP[kind]();

const pods = new Map<boolean, Sprite>();
/** La que todavía está en su lugar. Mide 74 por 46, y la puerta está a la izquierda del medio. */
export const boatArt = (open: boolean): Sprite => {
  let s = pods.get(open);
  if (!s) pods.set(open, (s = shell(open)));
  return s;
};
export const BOAT = { w: 74, h: 46, door: -5 };

// ---------- el montacargas ----------

export const LIFT_TALL = 30;
/** Un pedazo de plataforma: reja arriba, franjas al frente y vigas abajo. `torn`: qué punta quedó mordida. */
export const liftArt = (w: number, torn: -1 | 0 | 1) => baked(`subida${torn}`, w, LIFT_TALL + 12, (g) => {
  dot(g, 0, 0, PAL.void, w, 20);
  dot(g, 0, 0, PAL.roofEdge, w, 1);
  dot(g, 0, 1, PAL.roofLight, w, 5);
  for (let x = 2; x < w - 2; x += 5) dot(g, x, 2, PAL.roofDark, 3, 2);
  for (let x = 0; x < w; x += 47) { dot(g, x, 0, PAL.void, 1, 7); dot(g, x + 1, 1, PAL.roofEdge, 1, 4); }
  hazard(g, 0, 7, w, 6);
  dot(g, 0, 13, PAL.roofDark, w, 5);
  dot(g, 0, 13, PAL.roof, w, 1);
  // las vigas
  for (let x = 6; x < w - 30; x += 34) { bar(g, x, 19, x + 15, LIFT_TALL, 2, CASE); bar(g, x + 30, 19, x + 17, LIFT_TALL, 2, CASE); }
  box(g, 2, LIFT_TALL - 1, w - 4, 5, CASE, 0);
  for (let x = 24; x < w - 20; x += 94) { disc(g, x, LIFT_TALL + 4, 5, DARK); dot(g, x - 2, LIFT_TALL + 8, PAL.spark, 5, 2); }
  if (!torn) return;
  for (let y = 0; y < LIFT_TALL + 12; y++) { const bite = Math.round(3 + rand(y * 1.7) * 9 + (y > 14 ? 7 : 0)); g.clearRect(torn > 0 ? w - bite : 0, y, bite, 1); if (y % 4 === 1) dot(g, torn > 0 ? w - bite - 2 : bite, y, y < 12 ? PAL.ember : PAL.rust, 3, 1); }
});

/** El riel por el que sube: una torre de hierros, que pasa para abajo. */
export const RAIL = { w: 26, every: 52 };
export const railArt = () => baked("riel", RAIL.w, RAIL.every, (g) => {
  for (const x of [1, RAIL.w - 6]) { dot(g, x - 1, 0, PAL.void, 7, RAIL.every); dot(g, x, 0, PAL.roof, 5, RAIL.every); dot(g, x, 0, PAL.roofLight, 1, RAIL.every); dot(g, x + 4, 0, PAL.roofDark, 1, RAIL.every); }
  for (const [x0, x1] of [[6, 18], [18, 6]]) bar(g, x0, 2, x1, RAIL.every - 6, 2, DARK);
  box(g, 0, RAIL.every - 6, RAIL.w, 6, CASE, 0);
  dot(g, 11, RAIL.every - 4, PAL.spark, 4, 2);
});

/** El nombre de la bahía, sobre la puerta. */
export const drawBoatSign = (g: G, x: number, y: number, on: boolean) => {
  dot(g, x - 11, y, PAL.void, 22, 9);
  drawText(g, "07", x - 5, y + 1, on ? PAL.sparkLight : PAL.sparkDark);
};
