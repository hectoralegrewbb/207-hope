import { baked, ball, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { Sky } from "@/levels/types";

/**
 * La guerra de atrás: en toda la ciudad están peleando. Una autopista elevada (o el otro puente, si hay río) con el 207 de un
 * lado y los robots del otro, trazadoras que suben, explosiones y columnas de humo. No se puede tocar nada.
 */

type View = { w: number; h: number };
/** Cuánto se mueve con la cámara, a qué altura va la autopista y cada cuánto se repite. */
const DEPTH = 0.5;
const ROAD = 82;
const LOOP = 1040;
const TILE = 260;

const road = (river: boolean) => baked(`autopista${river}`, TILE, 130, (g) => {
  const y = 14;
  // baranda, losa y canto
  for (let x = 0; x < TILE; x += 6) dot(g, x, y - 4, PAL.stoneDark, 1, 4);
  dot(g, 0, y - 5, PAL.stoneDark, TILE, 1);
  dot(g, 0, y, PAL.stoneLight, TILE, 1);
  dot(g, 0, y + 1, PAL.stoneDark, TILE, 6);
  dot(g, 0, y + 6, PAL.void, TILE, 2);
  for (let x = 30; x < TILE; x += 86) {
    const w = river ? 9 : 13;
    dot(g, x - 5, y + 8, PAL.stoneDark, w + 10, 5);
    dot(g, x, y + 12, PAL.night, w, 110);
    dot(g, x, y + 12, PAL.stoneDark, 3, 110);
  }
  // un pedazo que ya se cayó
  for (let i = 0; i < 20; i++) { const h = 7 + Math.floor(rand(i * 2.3) * 5); g.clearRect(150 + i, y - 6, 1, i < 3 || i > 16 ? 6 + Math.floor(rand(i) * 6) : 8 + h); }
  for (const x of [146, 171]) dot(g, x, y + 3, PAL.rust, 5, 1);
});

/** Un soldado y un robot, chiquitos. */
function soldier(g: G, x: number, y: number, step: number, low: boolean) {
  const top = y - (low ? 7 : 10);
  dot(g, x - 1, top, PAL.metalDark, 3, 2);
  dot(g, x - 1, top + 2, PAL.oliveDark, 3, low ? 3 : 4);
  dot(g, x, top + 3, PAL.line);
  dot(g, x + 2, top + 3, PAL.metalDark, 4, 1);
  if (low) return dot(g, x - 2, y - 2, PAL.canvasDark, 5, 2);
  dot(g, x - 1 - step, y - 4, PAL.canvasDark, 1, 4);
  dot(g, x + 1 + step, y - 4, PAL.canvasDark, 1, 4);
}
function robot(g: G, x: number, y: number, step: number) {
  dot(g, x - 2, y - 11, PAL.hull, 5, 4);
  dot(g, x - 2, y - 10, PAL.rose, 2, 1);
  dot(g, x - 2, y - 7, PAL.hullDark, 4, 4);
  dot(g, x - 6, y - 6, PAL.hullLight, 4, 1);
  dot(g, x - 2 - step, y - 3, PAL.hullDark, 1, 3);
  dot(g, x + 1 + step, y - 3, PAL.hullDark, 1, 3);
}
/** Una explosión de lejos: bolas desparejas que crecen, se apagan de afuera para adentro y dejan humo. `k`, de 0 a 1. */
export function drawFarBurst(g: G, x: number, y: number, k: number, r: number) {
  const grow = Math.min(1, 0.4 + k * 2.4);
  const inks = k < 0.1 ? [PAL.emberHot, PAL.bone] : k < 0.28 ? [PAL.ember, PAL.emberHot] : k < 0.5 ? [PAL.emberDark, PAL.emberLight] : k < 0.72 ? [PAL.emberDeep, PAL.ember] : [PAL.stoneDark, PAL.emberDeep];
  inks.forEach((ink, layer) => {
    for (let i = 0; i < 5; i++) {
      const a = rand(i * 2.7 + r) * 6.283;
      const d = r * (0.25 + rand(i * 4.1 + r) * 0.5) * grow;
      const size = r * (0.34 + rand(i * 1.9 + r) * 0.3) * (layer ? 0.9 - k * 0.9 : 1.05 - Math.max(0, k - 0.6) * 1.4);
      if (size > 0.7) ball(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 - k * r * 0.5, size, ink);
    }
  });
}

/** Un encuentro: unos avanzan, otros retroceden, y cada tanto vuela algo. */
function skirmish(g: G, x: number, y: number, n: number, t: number) {
  const push = Math.sin(t * 0.35 + n * 2.1) * 12;
  const step = (i: number) => (Math.floor(t * 5 + i) % 2 && Math.abs(Math.cos(t * 0.35 + n * 2.1)) > 0.45 ? 1 : 0);
  const mine = 2 + (n % 2);
  const theirs = 2 + ((n + 1) % 2);
  for (let i = 0; i < mine; i++) soldier(g, Math.round(x - 24 - i * 9 + push), y, step(i), (n + i) % 3 === 0);
  for (let i = 0; i < theirs; i++) robot(g, Math.round(x + 26 + i * 11 + push), y, step(i + 2));
  // los tiros, de un lado y del otro
  for (let i = 0; i < 5; i++) {
    const k = (t * (1.5 + rand(i + n) * 0.8) + rand(i * 3 + n)) % 1;
    const us = i % 2 === 0;
    const from = us ? x - 18 + push : x + 20 + push;
    dot(g, from + (us ? k : -k) * 40, y - 7 + (rand(i * 7 + n) - 0.5) * 3, us ? PAL.gold : PAL.rose, us ? 3 : 2, us ? 1 : 2);
    if (k < 0.1) dot(g, from, y - 8, us ? PAL.emberHot : PAL.bone, 2, 2);
  }
  const k = (t * 0.21 + rand(n * 9)) % 1;
  if (k < 0.16) drawFarBurst(g, x + (rand(n * 3 + Math.floor(t * 0.21 + rand(n * 9))) - 0.5) * 60 + push, y - 4, k / 0.16, 7);
}

/** Humo que sube y se tuerce. */
function smoke(g: G, x: number, y: number, n: number, t: number) {
  for (let i = 0; i < 15; i++) {
    const k = (i + ((t * 0.5 + rand(n)) % 1)) / 15;
    const s = 3 + k * 10;
    const sway = Math.sin(t * 0.4 + k * 4 + n) * 5 * k + k * k * 30;
    if (rand(i * 3.1 + n) < k * 0.5) continue;
    dot(g, x + sway - s / 2, y - k * 92, k < 0.18 ? PAL.emberDeep : PAL.night, s, s * 0.6);
  }
}

/** `ground`: a qué altura de la pantalla queda la calle de ese plano. */
export function drawFarWar(g: G, view: View, camX: number, ground: number, t: number, sky: Sky, river: boolean) {
  const shift = camX * DEPTH;
  const wrap = (x: number, by = LOOP) => ((((x - shift) % by) + by) % by) - 120;
  for (let i = 0; i < 4; i++) { const x = wrap(140 + i * 270 + rand(i) * 90); if (x < view.w + 40) smoke(g, x, ground - 30 - rand(i * 5) * 40, i, t); }
  // trazadoras que suben a las naves
  for (let i = 0; i < 7; i++) {
    const x = wrap(rand(i * 5.3) * LOOP);
    const k = (t * 0.5 + rand(i * 2.9)) % 1;
    if (k > 0.55 || x > view.w + 60) continue;
    const lean = (rand(i * 7.7 + Math.floor(t * 0.5 + rand(i * 2.9))) - 0.5) * 60;
    for (let j = 0; j < 5; j++) { const q = k * 1.9 - j * 0.07; if (q > 0 && q < 1) dot(g, x + lean * q, ground - 40 - q * 96, j % 2 ? PAL.gold : PAL.emberHot, 1, 3); }
  }
  const y = ground - ROAD;
  const tile = road(river);
  for (let x = -(((shift % TILE) + TILE) % TILE); x < view.w; x += TILE) g.drawImage(tile, Math.round(x), y - 14);
  // cuando se cierra el cielo, allá ya no queda nadie
  const fights = sky.dawn > 0.02 ? 6 : 0;
  for (let i = 0; i < fights; i++) { const x = wrap(60 + i * (LOOP / 6) + rand(i * 3) * 40); if (x > -70 && x < view.w + 70) skirmish(g, x, y, i, t); }
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.26 + rand(i * 11.3)) % 1;
    if (k > 0.2) continue;
    const turn = Math.floor(t * 0.26 + rand(i * 11.3));
    const x = wrap(rand(i * 3 + turn * 7) * LOOP);
    if (x < view.w + 20) drawFarBurst(g, x, ground - 46 - rand(i + turn) * 50, k / 0.2, 9 + rand(turn) * 7);
  }
}
