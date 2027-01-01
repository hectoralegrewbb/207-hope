import { ball, dot, rand, type G } from "@/core/draw";
import { NEON, PAL } from "@/core/palette";

/** El agua: la limpia, que corre, y la contaminada, con su espuma rosa. Todo en coordenadas de pantalla. */

/** El canal de adelante: tapa lo que flota hasta la mitad. `shift`: corrimiento, para que la corriente siga a la cámara. */
export function drawCanal(g: G, x0: number, x1: number, y: number, h: number, shift: number, t: number) {
  const wave = (x: number) => Math.round(Math.sin((x + shift) * 0.045 + t * 1.6) * 1.2 + Math.sin((x + shift) * 0.11 - t * 2.3) * 0.7);
  g.globalAlpha = 0.72;
  for (let x = x0; x < x1; x += 2) dot(g, x, y + wave(x), PAL.water, 2, 7);
  g.globalAlpha = 0.86;
  dot(g, x0, y + 7, PAL.waterDeep, x1 - x0, h);
  g.globalAlpha = 1;
  for (let x = x0; x < x1; x += 2) dot(g, x, y + wave(x), rand(Math.floor((x + shift - t * 60) / 9)) > 0.62 ? PAL.sparkLight : PAL.waterLight, 2, 1);
  // vetas que van con la corriente
  for (let i = 0; i < 26; i++) {
    const wide = x1 - x0 + 60;
    const x = x0 - 30 + ((((rand(i) * 900 - shift + t * (52 + rand(i * 3) * 34)) % wide) + wide) % wide);
    const long = 6 + rand(i * 5) * 20;
    const at = Math.max(x0, x);
    const end = Math.min(x1, x + long);
    if (end > at) dot(g, at, y + 5 + Math.floor(rand(i * 7) * (h - 2)), i % 3 ? PAL.water : PAL.waterLight, end - at, 1);
  }
}

/** Agua contaminada, de `y` para abajo. */
export function drawFoul(g: G, x0: number, x1: number, y: number, h: number, shift: number, t: number) {
  if (x1 <= x0 || h <= 0) return;
  dot(g, x0, y + 1, NEON.rose[0], x1 - x0, h);
  dot(g, x0, y + 9, PAL.roomVoid, x1 - x0, Math.max(0, h - 8));
  for (let x = Math.floor(x0); x < x1; x += 2) {
    const k = Math.sin((x + shift) * 0.09 + t * 1.3) + Math.sin((x + shift) * 0.23 - t * 1.9) * 0.5;
    dot(g, x, y + (k > 0.7 ? -1 : 0), k > 0.2 ? PAL.rose : PAL.roseDark, 2, 2);
  }
  // burbujas que revientan
  for (let i = 0; i < 14; i++) {
    const at = ((((rand(i * 3) * 700 - shift) % 480) + 480) % 480) + x0 - 40;
    const q = (t * (0.5 + rand(i) * 0.6) + rand(i * 7)) % 1;
    if (at < x0 + 3 || at > x1 - 3) continue;
    if (q < 0.8) dot(g, at, y + 10 - q * 11, PAL.roseDark, 2, 2);
    else { dot(g, at - 2, y - 1, PAL.rose, 1, 1); dot(g, at + 2, y - 2, PAL.rose, 1, 1); }
  }
}

/** Un chorro que cae del techo. `k`: cuánto sale, de 0 a 1. */
export function drawSpill(g: G, x: number, top: number, low: number, k: number, warn: boolean, t: number) {
  // la boca
  dot(g, x - 9, top - 5, PAL.void, 18, 8);
  dot(g, x - 8, top - 4, PAL.rust, 16, 6);
  dot(g, x - 8, top - 4, PAL.rustLight, 16, 1);
  dot(g, x - 5, top + 1, PAL.void, 10, 2);
  if (warn) { for (let i = 0; i < 5; i++) { const q = (t * 2.2 + rand(i)) % 1; dot(g, x - 4 + rand(i * 3) * 8, top + 3 + q * q * (low - top), i % 2 ? PAL.rose : PAL.roseDark, 1, 3); } return; }
  if (k <= 0) return;
  const half = 7 * k;
  g.globalAlpha = 0.86;
  dot(g, x - half, top + 3, NEON.rose[0], half * 2, low - top - 3);
  g.globalAlpha = 1;
  for (let i = 0; i < 6; i++) for (let y = ((t * (170 + i * 23) + rand(i) * 40) % 26) - 26; y < low - top; y += 26) { const a = Math.max(0, y); dot(g, x - half + ((i + 0.5) / 6) * half * 2, top + 3 + a, i % 3 ? PAL.roseDark : PAL.rose, i % 3 ? 2 : 1, Math.min(12, low - top - a - 3)); }
  for (let i = 0; i < 9; i++) { const q = (t * 3 + rand(i * 5)) % 1; ball(g, x + (rand(i) - 0.5) * 34 * q, low - Math.sin(q * 3.1) * 11, 1, q < 0.5 ? PAL.rose : PAL.roseDark); }
}

/** Hongos de la pared: con la cápsula cerca, alumbran. */
export function drawMoss(g: G, x: number, y: number, lit: number, t: number) {
  for (let i = 0; i < 11; i++) {
    const [dx, dy] = [(rand(i * 3 + x) - 0.5) * 30, rand(i * 7 + x) * 24];
    const r = 1 + rand(i * 5 + x) * 1.8;
    const on = lit * (0.7 + 0.3 * Math.sin(t * 2 + i)) > i / 13;
    ball(g, x + dx, y + dy, r + 0.6, PAL.void);
    ball(g, x + dx, y + dy, r, on ? (i % 3 ? PAL.leaf : PAL.firefly) : PAL.moss);
    if (on) dot(g, x + dx - 0.5, y + dy - 1, PAL.firefly);
  }
}
/** La tapa de la calle: la escalera, y lo que entra de arriba. */
export function drawHatch(g: G, x: number, y: number, tall: number, t: number) {
  for (const s of [-7, 6]) dot(g, x + s, y - tall, PAL.metalDark, 2, tall);
  for (let j = 5; j < tall; j += 7) { dot(g, x - 6, y - j, PAL.metal, 12, 1); dot(g, x - 6, y - j + 1, PAL.metalDark, 12, 1); }
  dot(g, x - 16, y - tall - 3, PAL.void, 32, 7);
  dot(g, x - 13, y - tall - 2, PAL.emberHot, 26, 3);
  for (let i = 0; i < 5; i++) { g.globalAlpha = 0.07; const wide = 12 + i * 5; dot(g, x - wide, y - tall + 2, PAL.emberLight, wide * 2, tall - 2); }
  g.globalAlpha = 1;
  // ceniza que cae de la calle
  for (let i = 0; i < 9; i++) { const q = (t * (0.1 + rand(i) * 0.08) + rand(i * 3)) % 1; dot(g, x + (rand(i * 7) - 0.5) * 34 + Math.sin(t + i) * 3, y - tall + 4 + q * (tall - 6), i % 3 ? PAL.ash : PAL.emberLight); }
}
/** El agua de abajo, subiendo: espuma en la cresta. */
export function drawFlood(g: G, x0: number, x1: number, y: number, h: number, t: number) {
  drawFoul(g, x0, x1, y, h, t * 30, t);
  for (let i = 0; i < 20; i++) { const q = (t * (0.9 + rand(i) * 0.8) + rand(i * 3)) % 1; dot(g, x0 + rand(i * 5) * (x1 - x0), y - Math.sin(q * 3.14) * (4 + rand(i * 7) * 9), i % 2 ? PAL.rose : NEON.rose[3], 1 + (i % 2), 1); }
}
