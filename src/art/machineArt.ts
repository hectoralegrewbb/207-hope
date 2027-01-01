import { baked, ball, dot, rand, type G } from "@/core/draw";
import { NEON, PAL } from "@/core/palette";
import { box, disc, type Metal } from "@/art/forge";
import { hazard, sleeper } from "@/art/hullArt";

/** Las máquinas de la nave, que se mueven. El rosa es lo que lastima; el celeste solo frena. `x` e `y` ya son de la pantalla. */

const CASE: Metal = [PAL.roofLight, PAL.roof, PAL.roofDark];
const PALE: Metal = [PAL.roofEdge, PAL.roofLight, PAL.roof];
const DARK: Metal = [PAL.roof, PAL.roofDark, PAL.roofDeep];

const wrap = (v: number, n: number) => ((v % n) + n) % n;

// ---------- cinta ----------

/** `y`: donde se pisa. */
export function drawBelt(g: G, x: number, y: number, w: number, speed: number, t: number) {
  dot(g, x - 1, y, PAL.void, w + 2, 11);
  dot(g, x, y, PAL.metal, w, 1);
  dot(g, x, y + 1, PAL.metalDark, w, 5);
  const go = t * speed;
  for (let i = -10; i < w + 10; i += 10) {
    const a = i + wrap(go, 10);
    if (a >= 0 && a < w - 1) { dot(g, x + a, y, PAL.void, 1, 6); dot(g, x + a + 1, y, PAL.metalLight, 1, 2); }
  }
  // hacia dónde va
  const way = Math.sign(speed);
  for (let i = -40; i < w + 40; i += 40) for (let k = 0; k < 3; k++) {
    const a = i + wrap(go, 40) - way * k;
    for (const s of [-1, 1]) if (a > 3 && a < w - 4) dot(g, x + a, y + 3 + s * k, PAL.line, 2, 1);
  }
  dot(g, x, y + 7, PAL.roofDark, w, 3);
  for (let i = 6; i < w; i += 20) { const on = Math.floor((go * way) / 7 + i) % 2; dot(g, x + i, y + 7, PAL.void, 5, 3); dot(g, x + i + 1, y + 7 + on, PAL.metal, 3, 1); }
  for (const s of [3, w - 4]) disc(g, Math.round(x + s), Math.round(y + 5), 4, [PAL.metalLight, PAL.metal, PAL.metalDark]);
}

// ---------- prensa ----------

const HEAD = 20;
const head = (w: number) => baked("prensa", w, HEAD, (g) => {
  box(g, 0, 0, w, HEAD, PALE, 0);
  dot(g, 3, 4, PAL.roofDark, w - 6, 5);
  for (let i = 5; i < w - 6; i += 7) dot(g, i, 5, PAL.roofEdge, 3, 1);
  hazard(g, 1, HEAD - 7, w - 2, 6);
});
/** `low`: dónde está su borde de abajo; `floor`, el piso; `top`, el techo. */
export function drawPress(g: G, x: number, low: number, w: number, top: number, floor: number, warn: boolean, t: number) {
  const left = Math.round(x - w / 2);
  const on = Math.floor(t * 16) % 2;
  // las guías, de techo a piso
  for (const s of [-4, w + 1]) { dot(g, left + s - 1, top, PAL.void, 5, floor - top); dot(g, left + s, top, PAL.roofDark, 3, floor - top); dot(g, left + s, top, PAL.roof, 1, floor - top); }
  for (const [s, thick] of [[0.5, 14]] as const) { dot(g, left + w * s - thick / 2 - 1, top, PAL.void, thick + 2, low - top); dot(g, left + w * s - thick / 2, top, PAL.metal, thick, low - top); dot(g, left + w * s - thick / 2, top, PAL.metalLight, 3, low - top); dot(g, left + w * s + thick / 2 - 3, top, PAL.metalDark, 3, low - top); }
  g.drawImage(head(w), left, Math.round(low - HEAD));
  dot(g, left + w / 2 - 3, low - HEAD - 4, PAL.void, 6, 4);
  dot(g, left + w / 2 - 2, low - HEAD - 3, warn ? (on ? PAL.bone : PAL.rose) : PAL.roseDark, 4, 2);
  // dónde va a caer
  if (!warn) return;
  for (let i = 1; i < w - 2; i += 7) dot(g, left + i, floor - 3, on ? PAL.rose : PAL.roseDark, 5, 2);
  for (const s of [0, w - 1]) for (let y = low + 2; y < floor - 4; y += 6) dot(g, left + s, y, PAL.roseDark, 1, 3);
}

// ---------- láser ----------

/** Las dos bocas. */
export function drawLaserEnds(g: G, x: number, top: number, low: number, hot: boolean) {
  for (const [y, s] of [[top, 1], [low, -1]] as const) {
    const a = s > 0 ? y : y - 6;
    dot(g, x - 8, a, PAL.void, 16, 6);
    dot(g, x - 7, a + (s > 0 ? 0 : 1), PAL.roofLight, 14, 5);
    dot(g, x - 7, a + (s > 0 ? 0 : 1), PAL.roofEdge, 14, 1);
    dot(g, x - 3, s > 0 ? a + 3 : a, hot ? PAL.rose : PAL.roseDark, 6, 3);
  }
}
export function drawLaserBeam(g: G, x: number, top: number, low: number, half: number, warn: boolean, t: number) {
  const tall = low - top;
  if (warn) { for (let y = (t * 70) % 9; y < tall; y += 9) dot(g, x, top + y, Math.floor(t * 18) % 2 ? PAL.rose : PAL.roseDark, 1, 5); return; }
  const wide = half + (Math.floor(t * 30) % 2 ? 0 : 1);
  dot(g, x - wide, top, NEON.rose[1], wide * 2, tall);
  dot(g, x - 2, top, PAL.rose, 4, tall);
  dot(g, x - 1, top, PAL.bone, 2, tall);
  for (let i = 0; i < 5; i++) { const k = (t * 3 + i * 0.37) % 1; dot(g, x + (rand(i * 3) - 0.5) * 16 * k, low - 2 - k * 12, i % 2 ? PAL.rose : PAL.bone); }
}

// ---------- compuertas ----------

const slab = (w: number, h: number) => baked("chapa", w, h, (g) => {
  box(g, 0, 0, w, h, PALE, 0);
  for (let y = 7; y < h - 12; y += 11) { dot(g, 2, y, PAL.roofDark, w - 4, 1); dot(g, 2, y + 1, PAL.roofEdge, w - 4, 1); }
  hazard(g, 1, h - 9, w - 2, 8);
});
/** La chapa sube a una ranura del techo. `gap`: lo que ya se abrió. */
export function drawDoor(g: G, x: number, y: number, w: number, h: number, gap: number, t: number) {
  const top = y - h;
  const shown = Math.max(0, Math.round(h - gap));
  for (const s of [-3, w]) { dot(g, x + s, top, PAL.void, 3, h); dot(g, x + s + 1, top, PAL.roofLight, 1, h); }
  if (shown > 0) g.drawImage(slab(w, h), 0, h - shown, w, shown, Math.round(x), Math.round(top), w, shown);
  // el testigo de arriba: cerrada, en rosa
  dot(g, x + w / 2 - 4, top - 7, PAL.void, 8, 5);
  dot(g, x + w / 2 - 3, top - 6, gap > h * 0.9 ? PAL.spark : Math.floor(t * 3) % 2 ? PAL.rose : PAL.roseDark, 6, 3);
}
/** Energía: celeste, se ve a través. */
export function drawBarrier(g: G, x: number, y: number, w: number, h: number, open: number, t: number) {
  const mid = x + w / 2;
  for (const s of [0, 1]) { const a = s ? y - 5 : y - h; dot(g, mid - 8, a, PAL.void, 16, 5); dot(g, mid - 7, a + s, PAL.roofLight, 14, 4); dot(g, mid - 4, s ? a : a + 2, open > 0.5 ? PAL.sparkDark : PAL.sparkLight, 8, 2); }
  if (open > 0.5) return;
  for (let j = 0; j < h - 10; j++) {
    const s = Math.sin(j * 0.34 + t * 9) * 2.4 + Math.sin(j * 0.12 - t * 5) * 1.5;
    if (rand(j + Math.floor(t * 20)) < open * 2) continue;
    dot(g, mid + s - 2, y - h + 5 + j, PAL.sparkDark, 5, 1);
    dot(g, mid + s - 1, y - h + 5 + j, j % 5 ? PAL.spark : PAL.sparkLight, 2, 1);
    if (j % 3 === 0) dot(g, mid - s, y - h + 5 + j, PAL.spark);
  }
}

/** La que guarda la cápsula: dos hojas que se corren, y lo tibio que se escapa por la junta. */
export const VAULT = { frame: 7 };
export function drawVaultBack(g: G, x: number, y: number, w: number, h: number, t: number) {
  g.save();
  g.beginPath();
  g.rect(x, y - h, w, h);
  g.clip();
  dot(g, x, y - h, PAL.emberDeep, w, h);
  const beat = Math.max(0, Math.sin(t * 2.6)) ** 6;
  for (let j = 0; j < 7; j++) { const r = 30 - j * 3.4 + beat * 3; ball(g, x + w / 2, y - 18, r, [PAL.emberDeep, "#6c2a18", PAL.emberDark, "#b04c22"][Math.min(3, Math.floor(j / 2))]); }
  for (let i = 6; i < w; i += 11) { dot(g, x + i, y - h, PAL.roomDeep, 2, h); }
  g.restore();
}
export function drawVaultDoor(g: G, x: number, y: number, w: number, h: number, open: number, t: number) {
  const half = Math.round(w / 2);
  const slide = Math.round(half * open);
  const leak = open < 0.03;
  for (const s of [0, 1]) {
    const shown = half - slide;
    if (shown <= 0) continue;
    const art = baked(`camara${s}`, half, h, (o) => {
      box(o, 0, 0, half, h, CASE, 0);
      for (let j = 0; j < 5; j++) { dot(o, s ? 3 : 6, 8 + j * 11, PAL.void, half - 9, 5); dot(o, s ? 3 : 6, 9 + j * 11, PAL.roofDark, half - 9, 3); dot(o, s ? 3 : 6, 9 + j * 11, PAL.roofLight, half - 9, 1); }
      dot(o, s ? 1 : half - 3, 1, PAL.roofEdge, 2, h - 2);
    });
    g.drawImage(art, s ? 0 : slide, 0, shown, h, Math.round(x + (s ? half + slide : 0)), Math.round(y - h), shown, h);
  }
  if (leak) { const on = Math.sin(t * 2.6) > 0.2; dot(g, x + half - 1, y - h + 2, on ? PAL.emberLight : PAL.ember, 2, h - 3); for (const j of [0.3, 0.62]) dot(g, x + half - 4, y - h * j, PAL.emberDark, 8, 1); }
  // el marco
  for (const s of [-VAULT.frame, w]) { dot(g, x + s - 1, y - h - 1, PAL.void, VAULT.frame + 2, h + 1); dot(g, x + s, y - h, PAL.roofLight, VAULT.frame, h); dot(g, x + s, y - h, PAL.roofEdge, 1, h); for (let j = 6; j < h; j += 12) dot(g, x + s + 2, y - h + j, PAL.roofDark, 3, 3); }
  hazard(g, x - VAULT.frame, y - h - 8, w + VAULT.frame * 2, 8);
}

// ---------- consola ----------

export function drawConsole(g: G, x: number, y: number, used: boolean, t: number) {
  const left = Math.round(x) - 9;
  box(g, left + 5, y - 15, 8, 15, DARK, 0);
  box(g, left, y - 24, 18, 11, CASE, 0);
  dot(g, left + 2, y - 22, PAL.void, 14, 7);
  const ink = used ? NEON.life[1] : PAL.spark;
  for (let i = 0; i < 3; i++) dot(g, left + 3, y - 21 + i * 2, ink, 3 + Math.floor(rand(Math.floor(t * 4) + i * 7) * 9), 1);
  if (!used) dot(g, left + 13, y - 21, Math.floor(t * 3) % 2 ? PAL.sparkLight : PAL.sparkDark, 2, 2);
}

// ---------- la cadena de la línea ----------

const SPACE = 46;
/** Los robots a medio hacer, que pasan colgados por atrás. */
export function drawChain(g: G, from: number, to: number, camX: number, y: number, t: number, viewW: number) {
  const [a, b] = [Math.max(from - camX, -20), Math.min(to - camX, viewW + 20)];
  if (b <= a) return;
  dot(g, a, y - 2, PAL.void, b - a, 5);
  dot(g, a, y - 1, PAL.roof, b - a, 3);
  const go = t * 17;
  for (let x = a - wrap(a + camX - go, 6); x < b; x += 6) if (x >= a) dot(g, x, y, PAL.roofDark, 3, 1);
  const first = a - wrap(a + camX - go, SPACE);
  for (let x = first; x < b; x += SPACE) {
    if (x < a + 2 || x > b - 15) continue;
    const n = Math.round((x + camX - go) / SPACE);
    const swing = Math.round(Math.sin(t * 1.7 + n) * 1);
    dot(g, x + 7, y + 2, PAL.void, 2, 5);
    // a algunos les falta la mitad
    const whole = rand(n * 3.3) > 0.4;
    g.drawImage(sleeper(), 0, 0, 15, whole ? 27 : 18, Math.round(x) + swing, y + 5, 15, whole ? 27 : 18);
    if (!whole) dot(g, x + 5 + swing, y + 23, PAL.copper, 1, 3);
  }
}
