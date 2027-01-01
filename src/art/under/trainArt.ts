import { baked, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { bar, box, disc, forge, type Metal } from "@/art/forge";
import { hazard } from "@/art/hullArt";
import { paintSubway, paintTrack } from "@/art/under/subwayArt";
import type { Block } from "@/levels/types";

/** Lo que anda por las vías: el que pasa sin parar, el tren de obra y el túnel que se va corriendo. */

const IRON: Metal = [PAL.metal, PAL.metalDark, PAL.tileDark];
const BODY: Metal = [PAL.glaze, "#a3a58f", PAL.glazeDark];

// ---------- el que no para ----------

export const EXPRESS = { w: 168, h: 44 };
/** Un coche. El primero lleva los faros. */
export const expressArt = (head: boolean) => (head ? (front ??= coach(true)) : (middle ??= coach(false)));
let front: ReturnType<typeof forge> | undefined;
let middle: ReturnType<typeof forge> | undefined;
const coach = (head: boolean) => forge(EXPRESS.w, EXPRESS.h, (g) => {
  box(g, 0, 3, EXPRESS.w - 3, 34, BODY, 0.05);
  dot(g, 4, 0, PAL.void, EXPRESS.w - 12, 3);
  dot(g, 5, 1, PAL.glazeDark, EXPRESS.w - 14, 2);
  dot(g, 1, 24, PAL.stripe, EXPRESS.w - 5, 5);
  dot(g, 1, 24, PAL.tileEdge, EXPRESS.w - 5, 1);
  dot(g, 1, 30, PAL.line, EXPRESS.w - 5, 1);
  for (let x = head ? 26 : 8; x < EXPRESS.w - 24; x += 22) { box(g, x, 8, 17, 13, [PAL.emberHot, PAL.gold, PAL.goldDark], 0); dot(g, x + 8, 9, PAL.goldDark, 1, 11); }
  for (const x of [58, 124]) { dot(g, x, 7, PAL.void, 15, 29); dot(g, x + 1, 8, PAL.glazeDark, 6, 27); dot(g, x + 8, 8, PAL.glazeDark, 6, 27); }
  if (head) {
    dot(g, 0, 3, PAL.void, 5, 8);
    box(g, 3, 8, 16, 12, [PAL.sparkLight, PAL.spark, PAL.sparkDark], 0);
    dot(g, 1, 22, PAL.emberHot, 4, 5);
    dot(g, 0, 30, PAL.metalDark, 5, 6);
  }
  dot(g, 4, 36, PAL.void, EXPRESS.w - 12, 4);
  for (const x of [20, 34, 126, 140]) disc(g, x, 39, 4, IRON);
});

// ---------- el tren de obra ----------

/** Cuánto baja la vía desde donde se pisa. */
export const DECK = 30;
/** Un coche playo: la chapa que se pisa, los largueros y las ruedas. */
export function paintCar(g: G, b: Block) {
  const { x, y, w } = b;
  dot(g, x, y, PAL.void, w, 12);
  dot(g, x, y, PAL.metalLight, w, 1);
  dot(g, x, y + 1, PAL.metal, w, 3);
  for (let i = 3; i < w - 3; i += 6) dot(g, x + i, y + 2, PAL.metalDark, 3, 1);
  hazard(g, x + 1, y + 4, w - 2, 4, x);
  dot(g, x + 1, y + 8, PAL.metalDark, w - 2, 3);
  for (let i = 12; i < w - 14; i += 30) { bar(g, x + i, y + 12, x + i + 11, y + 18, 1, IRON); bar(g, x + i + 22, y + 12, x + i + 11, y + 18, 1, IRON); }
  dot(g, x + 8, y + 17, PAL.void, w - 16, 5);
  dot(g, x + 9, y + 18, PAL.tileLight, w - 18, 2);
  for (const k of [20, 38, w - 38, w - 20]) { disc(g, x + k, y + DECK - 7, 6, IRON); dot(g, x + k - 1, y + DECK - 8, PAL.metalLight, 2, 2); }
  // el enganche
  dot(g, x + w, y + 10, PAL.void, 8, 5);
  dot(g, x + w, y + 11, PAL.metal, 8, 2);
  // lo que llevaba: bolsas contra el borde de atrás y una baranda baja
  for (const k of [6, w - 8]) { dot(g, x + k, y - 9, PAL.void, 3, 9); dot(g, x + k + 1, y - 9, PAL.line, 1, 9); }
}
/** La mampara de la cabina, y atrás el tablero con la toma. `w` de 8: la baja; más ancha, la cabina entera. */
export function paintBulkhead(g: G, b: Block) {
  if (b.w > 12) {
    box(g, b.x, b.y, b.w, b.h, [PAL.line, PAL.lineDark, PAL.woodDark], 0.1);
    dot(g, b.x + 4, b.y + 7, PAL.void, b.w - 9, 15);
    dot(g, b.x + 5, b.y + 8, PAL.sparkDark, b.w - 11, 13);
    for (let i = 0; i < 4; i++) dot(g, b.x + 7 + i * 4, b.y + 10 + i * 2, PAL.spark, 2, 1);
    hazard(g, b.x + 2, b.y + b.h - 14, b.w - 4, 8);
    dot(g, b.x + 3, b.y + 28, PAL.woodDark, b.w - 6, 1);
    return;
  }
  box(g, b.x, b.y, b.w, b.h, [PAL.line, PAL.lineDark, PAL.woodDark], 0.1);
  hazard(g, b.x + 1, b.y + 5, b.w - 2, b.h - 9);
}

// ---------- el túnel que corre ----------

const RUN = { loop: 792, h: 152, low: 96 };
const LAMP_EVERY = 264;
const strip = () => baked("tunel-corre", RUN.loop, RUN.h + RUN.low, (g) => {
  paintSubway(g, { x: 0, y: 0, w: RUN.loop, h: RUN.h + DECK, light: 0, seed: 3, made: "tube" });
  dot(g, 0, 0, PAL.tileVoid, RUN.loop, 9);
  dot(g, 0, 9, PAL.tileLight, RUN.loop, 1);
  for (let x = 60; x < RUN.loop; x += LAMP_EVERY) { dot(g, x - 9, 30, PAL.void, 18, 6); dot(g, x - 8, 31, PAL.goldDark, 16, 4); dot(g, x - 7, 32, PAL.emberHot, 14, 2); }
  paintTrack(g, { x: 0, y: RUN.h + DECK, w: RUN.loop, h: RUN.low - DECK, made: "track" });
});
/** `ground`: a qué altura de la pantalla está el coche. `road`, lo recorrido; `speed`, de 0 a 1. */
export function drawTunnelRun(g: G, viewW: number, viewH: number, camX: number, ground: number, road: number, speed: number) {
  const top = ground - RUN.h;
  dot(g, 0, 0, PAL.tileVoid, viewW, Math.max(0, top));
  dot(g, 0, top + RUN.h + RUN.low, PAL.tileVoid, viewW, Math.max(0, viewH - top - RUN.h - RUN.low));
  const shift = (((camX + road) % RUN.loop) + RUN.loop) % RUN.loop;
  for (let x = -Math.round(shift); x < viewW; x += RUN.loop) g.drawImage(strip(), x, top);
  // a toda marcha, la pared se estira en rayas
  if (speed < 0.5) return;
  g.globalAlpha = (speed - 0.5) * 0.9;
  for (let i = 0; i < 16; i++) {
    const long = 30 + rand(i) * 70;
    const x = viewW + long - ((road * (1.3 + rand(i * 3) * 0.5) + i * 97) % (viewW + long * 2));
    dot(g, x, top + 20 + rand(i * 7) * (RUN.h + 20), i % 3 ? PAL.tileLight : PAL.tileEdge, long, 1);
  }
  g.globalAlpha = 1;
}
/** Dónde están las lámparas del túnel que se ven, contando lo recorrido. */
export function runLamps(from: number, to: number, road: number): number[] {
  const out: number[] = [];
  for (let k = Math.floor((from + road - 60) / LAMP_EVERY); k * LAMP_EVERY + 60 - road < to; k++) out.push(k * LAMP_EVERY + 60 - road);
  return out;
}
export const RUN_LAMP_UP = RUN.h - 34;
