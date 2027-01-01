import { dot, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { bake, type Sprite } from "@/core/pixelArt";

/** Dibujos que solo usa la última escena. Vienen de Iluminary. */

const ROWS = ["....k.....", "...kyk....", "....k.....", ".kkkkkkk..", "kllllllsk.", "klvvvvvsk.", "klvvvebsk.", "kllllllsk.", ".kssyrsk..", ".ksdrydk..", ".ksssssk..", "..kd.dk...", "..kd.dk...", ".kkk.kkk.."];
const INK = { k: PAL.void, v: PAL.void, l: PAL.metalLight, s: PAL.metal, d: PAL.metalDark, y: PAL.emberLight, r: PAL.ember, e: PAL.sparkLight, b: PAL.spark };
let shut: Sprite | null = null;
let wide: Sprite | null = null;
export const innerArt = (eyes: boolean): Sprite => (eyes ? (wide ??= bake(ROWS, INK)) : (shut ??= bake(ROWS.map((r) => r.replace("eb", "vv")), INK)));

const SHELL = ["....kkkkk....", "..kkCCCCckk..", ".kCCCCCCccrk.", ".kCvvvvvvvrk.", "kkCvvvvvvvrkk", "kmCvvvvvvvrmk", ".kCcccccccrk.", "..kcgcgcgrk..", "...kkssskk...", ".....kkk....."];
let flyer: Sprite | null = null;
/** El que llega volando. `x` e `y` son el centro; `look`, para dónde mira, de -1 a 1. */
export function drawVisitor(g: G, x: number, y: number, look: number, happy: boolean, t: number) {
  flyer ??= bake(SHELL, { k: PAL.void, C: PAL.copper, c: PAL.rustLight, r: PAL.rust, v: PAL.night, m: PAL.metal, g: PAL.gold, s: PAL.spark });
  const [left, top] = [Math.round(x) - 6, Math.round(y) - 5];
  for (let i = 0; i < 6; i++) dot(g, left + 6 + Math.sin(t * 4 + i * 0.7) * i * 0.16, top + 9 + i, i === 5 ? PAL.gold : PAL.metalDark);
  g.drawImage(flyer.right, left, top);
  if (Math.sin(t * 5) > 0) dot(g, left + 5, top + 8, PAL.sparkLight, 3, 1);
  const ex = left + 5 + Math.round(look * 2);
  if (happy) { dot(g, ex, top + 4, PAL.emberLight, 3, 1); dot(g, ex, top + 5, PAL.ember); dot(g, ex + 2, top + 5, PAL.ember); } else { dot(g, ex, top + 4, PAL.ember, 3, 2); dot(g, ex, top + 4, PAL.emberHot); }
  const blade = [5, 3, 1, 3][Math.floor(t * 24) % 4];
  for (const side of [0, 12]) { dot(g, left + side, top + 1, PAL.metalDark, 1, 3); dot(g, left + side - Math.floor(blade / 2), top, PAL.metalLight, blade, 1); }
}
