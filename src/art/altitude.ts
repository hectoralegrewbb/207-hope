import { baked, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";

/** Lo que se ve desde la altura de las naves: la ciudad quedó abajo, y arde debajo del humo. */

type View = { w: number; h: number };
const LOOP = 420;
const TALL = 150;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Un banco de humo que empalma consigo mismo: lomo claro y panza oscura. */
const bank = (n: number) => baked(`humo${n}`, LOOP, TALL, (g) => {
  const [hi, mid, low] = [[PAL.emberDark, PAL.emberDeep, "#3c1518"], [PAL.emberDeep, "#3c1518", PAL.roomDark], ["#3c1518", PAL.roomDeep, PAL.roomVoid]][n];
  // entre lomo y lomo igual hay humo
  const tops = new Float32Array(LOOP).fill(58);
  for (let i = 0; i < 26; i++) {
    const r = 16 + rand(i * 3.1 + n * 7) * 34;
    const cx = rand(i * 5.7 + n * 3) * LOOP;
    const cy = 26 + r + rand(i * 2.3 + n) * 20;
    for (let at = 0; at < LOOP; at++) for (const turn of [-LOOP, 0, LOOP]) { const x = at + turn - cx; if (Math.abs(x) < r) tops[at] = Math.min(tops[at], cy - Math.sqrt(r * r - x * x)); }
  }
  for (let x = 0; x < LOOP; x++) for (let y = Math.max(0, Math.round(tops[x])); y < TALL; y++) {
    const d = (y - tops[x]) / 30 + (BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.5) * 0.6;
    dot(g, x, y, d < 0.16 ? hi : d < 0.9 ? mid : low);
  }
  // los incendios que se adivinan abajo
  if (n < 2) for (let i = 0; i < 7; i++) {
    const [x, y] = [20 + rand(i * 9.1 + n) * (LOOP - 60), 74 + rand(i * 4.3 + n) * 40];
    for (let j = 0; j < 9; j++) for (let k = 0; k < 24; k++) if (Math.hypot((k - 12) / 2.4, j - 4) < 4.6 && BAYER[(j % 4) * 4 + (k % 4)] < 9) dot(g, x + k, y + j, Math.hypot((k - 12) / 2.4, j - 4) < 2.2 ? PAL.emberLight : PAL.ember);
  }
});

/** Un banco que llega hasta abajo de todo, o que mide `tall` si se ve también por debajo. */
export function drawBank(g: G, view: View, n: number, shift: number, y: number, tall = Infinity) {
  if (y > view.h || y + Math.min(tall, 9999) < -TALL) return;
  for (let x = -(((shift % LOOP) + LOOP) % LOOP); x < view.w; x += LOOP) g.drawImage(bank(n), Math.round(x), Math.round(y));
  const low = y + TALL;
  const more = Math.min(tall, view.h - low);
  if (more > 0) dot(g, 0, low, [PAL.roomDark, PAL.roomDeep, PAL.roomVoid][n], view.w, more);
}

/** `rise`: a cuánto de la calle se está, en píxeles. */
export function drawBelow(g: G, view: View, camX: number, rise: number, t: number) {
  if (rise < 60) return;
  for (let n = 0; n < 3; n++) drawBank(g, view, n, camX * (0.07 + n * 0.09) + t * (2.4 + n * 2.6), view.h + 96 + n * 44 - rise * (0.27 + n * 0.035));
}

/** Jirones de humo que pasan para abajo mientras se sube. `road`: el camino hecho; `speed`, de 0 a 1. */
export function drawWisps(g: G, view: View, camX: number, road: number, speed: number) {
  if (speed < 0.05) return;
  for (let i = 0; i < 22; i++) {
    const near = 0.5 + rand(i * 3.7) * 1.1;
    const span = view.h + 120;
    const y = (((rand(i * 5.1) * span + road * near) % span) + span) % span - 60;
    const x = (((rand(i * 7.9) * 620 - camX * near) % 620) + 620) % 620 - 60;
    const long = Math.round((10 + near * 26) * speed);
    dot(g, x, y - long, i % 3 ? PAL.emberDeep : PAL.ashDark, near > 1.1 ? 2 : 1, long);
  }
}
