import { baked, dot, rand, type G } from "@/core/draw";
import { drawBlock, type Tone } from "@/art/town/shapes";
import { PAL } from "@/core/palette";

/** El horizonte de la ciudad, por planos, y el aire entre uno y otro. */

/** Las filas de edificios, de la más lejana a la más cercana. Cada una se repite sin que se note la costura. */
type Row = { w: number; h: number; tone: Tone; wide: [number, number]; tall: [number, number]; lit: number; haze: string };
const ROWS: Row[] = [
  { w: 520, h: 150, tone: { body: PAL.stoneDark, hi: PAL.stone, lo: PAL.deep, edge: PAL.stone, win: PAL.goldDark, alt: PAL.sparkDark }, wide: [13, 24], tall: [20, 46], lit: 0.42, haze: PAL.stone },
  { w: 560, h: 150, tone: { body: PAL.deep, hi: PAL.stoneDark, lo: PAL.night, edge: PAL.stone, win: PAL.gold, alt: PAL.sparkLight }, wide: [20, 34], tall: [44, 66], lit: 0.4, haze: PAL.stoneDark },
  { w: 780, h: 190, tone: { body: PAL.roadDark, hi: PAL.road, lo: PAL.roadVoid, edge: PAL.roadLight, win: PAL.goldDark, alt: PAL.sparkDark }, wide: [44, 48], tall: [70, 84], lit: 0.2, haze: PAL.road },
];
const row = (n: 0 | 1 | 2) => {
  const R = ROWS[n];
  return baked(`memoria-fila-${n}`, R.w, R.h, (g) => {
    const xs: number[] = [];
    for (let x = 0, i = 0; x < R.w - R.wide[0] * 0.6; i++) { xs.push(x); x += R.wide[0] + rand(i * 3 + n * 40) * R.wide[1] - (rand(i + n) > 0.5 ? 3 : 0) + (rand(i * 7 + n) > 0.8 ? 7 : 0); }
    xs.forEach((x, i) => {
      const w = Math.min((xs[i + 1] ?? R.w) - x + 2, R.w - x);
      drawBlock(g, x, R.h, w, R.tall[0] + rand(i * 5 + 9 + n * 40) * R.tall[1], R.tone, i * 1.7 + n * 23, R.lit);
    });
    // la bruma de la calle les come los pies
    for (let j = 0; j < 40; j++) for (let x = (j * 3) % 4; x < R.w; x += j < 10 ? 2 : j < 22 ? 4 : 8) if ((j + x) % 2 === 0) dot(g, x, R.h - 1 - j, R.haze);
  });
};
/** `shift` es cuánto se corrió; `y`, dónde empieza la fila; `viewW`, cuánto se ve. */
export function drawRow(g: G, n: 0 | 1 | 2, shift: number, y: number, viewW: number) {
  const img = row(n);
  for (let x = -(((Math.round(shift) % img.width) + img.width) % img.width); x < viewW; x += img.width) g.drawImage(img, x, Math.round(y));
}

/** El mismo tramado con que se corta la luz. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const VEIL_W = 64;
const VEIL_H = 100;
const veil = (color: string) => baked(`velo-${color}`, VEIL_W, VEIL_H, (g) => {
  for (let j = 0; j < VEIL_H; j++) for (let x = 0; x < VEIL_W; x++) {
    if (BAYER[(j % 4) * 4 + (x % 4)] / 16 < (j / VEIL_H) * 0.62) dot(g, x, j, color);
  }
});
/** Aire entre un plano y otro: de `y` para abajo, cada vez más espeso. */
export function drawVeil(g: G, y: number, color: string, a: number, viewW: number) {
  g.globalAlpha = a;
  for (let x = 0; x < viewW; x += VEIL_W) g.drawImage(veil(color), x, Math.round(y));
  g.globalAlpha = 1;
}
