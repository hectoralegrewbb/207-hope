import { ball, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { Sprite } from "@/core/pixelArt";
import { bar, box, disc, forge, type Metal } from "@/art/forge";
import { px } from "@/art/wear";
import type { Block, Ledge, Room, SewerRoom, SewerThing } from "@/levels/types";

/** Las cloacas: piedra pizarra gastada por el agua, sarro que chorrea de cada borde, y caños de acero. */

const IRON: Metal = [PAL.metal, PAL.metalDark, PAL.sewDark];
const RUSTY: Metal = [PAL.rustLight, PAL.rust, PAL.emberDeep];
const BRICK = { w: 14, h: 9 };

// ---------- lo que se pisa ----------

/** Bloques trabados, con la junta ancha y las puntas redondeadas. `deep`: a qué hondura ya casi no se ven. */
function masonry(g: G, x: number, y: number, w: number, h: number, deep = 22) {
  dot(g, x, y, PAL.sewDeep, w, h);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  for (let row = Math.floor(y / BRICK.h); row * BRICK.h < y + h; row++) for (let bx = Math.floor((x - 7) / BRICK.w) * BRICK.w + (row % 2) * 7; bx < x + w; bx += BRICK.w) {
    const by = row * BRICK.h;
    const tone = rand(bx * 1.7 + row * 5.3);
    const far = by - y > deep;
    const ink = far ? (tone > 0.6 ? PAL.sewDark : "#131a23") : tone > 0.55 ? PAL.sew : PAL.sewDark;
    dot(g, bx, by + 1, ink, BRICK.w - 1, BRICK.h - 3);
    dot(g, bx + 1, by, far ? ink : PAL.sewLight, BRICK.w - 3, 1);
    dot(g, bx + 1, by + BRICK.h - 2, ink, BRICK.w - 3, 1);
    if (tone > 0.8) dot(g, bx + 3 + tone * 5, by + 3, PAL.sewDeep, 3, 1);
  }
  g.restore();
}
/** Costra pálida: pareja arriba, despareja abajo. */
function crust(g: G, x: number, y: number, w: number) {
  dot(g, x, y, PAL.lime, w, 1);
  for (let i = 0; i < w; i++) {
    dot(g, x + i, y + 1, PAL.limeDark, 1, 1 + Math.floor(rand(((x + i) >> 1) * 3.3) ** 2 * 6));
    if (rand((x + i) * 1.9) > 0.9) dot(g, x + i, y, PAL.sewLight);
  }
}
export function paintStone(g: G, b: Block) {
  masonry(g, b.x, b.y, b.w, b.h);
  crust(g, b.x, b.y, b.w);
  dot(g, b.x, b.y + 1, PAL.sewLight, 1, b.h - 1);
  dot(g, b.x + b.w - 1, b.y + 1, PAL.sewVoid, 1, b.h - 1);
}
/** Lo de arriba: piedra y, colgando, estalactitas de sarro. */
export function paintArch(g: G, b: Block) {
  const low = b.y + b.h;
  const seen = Math.min(b.h, 120);
  dot(g, b.x, b.y, PAL.sewVoid, b.w, b.h);
  masonry(g, b.x, low - seen, b.w, seen, -1);
  dot(g, b.x, low - 2, PAL.sewLight, b.w, 1);
  dot(g, b.x, low - 1, PAL.sewVoid, b.w, 1);
  for (let x = 2; x < b.w; x += 5) if (rand((b.x + x) * 2.7) > 0.5) { const long = 1 + Math.floor(rand((b.x + x) * 4.1) * 6); dot(g, b.x + x, low, PAL.limeDark, 2, 1); dot(g, b.x + x, low + 1, PAL.limeDark, 1, long); dot(g, b.x + x, low + 1 + long, PAL.lime); }
}
/** Una pared de piedra suelta, de punta a punta. */
export const paintPier = (g: G, b: Block) => { masonry(g, b.x, b.y, b.w, b.h, 9999); dot(g, b.x, b.y, PAL.sewLight, 1, b.h); dot(g, b.x + b.w - 1, b.y, PAL.sewVoid, 1, b.h); for (let y = 4; y < b.h; y += 7) if (rand(b.x + b.y + y) > 0.7) dot(g, b.x, b.y + y, PAL.limeDark, 2, 5); };

/** Reja de desagüe, y caño grueso por el que se puede caminar. */
export function paintGrille(g: G, l: Ledge) {
  dot(g, l.x - 1, l.y - 1, PAL.void, l.w + 2, 7);
  dot(g, l.x, l.y, PAL.metalLight, l.w, 1);
  dot(g, l.x, l.y + 1, PAL.metalDark, l.w, 4);
  for (let i = 1; i < l.w; i += 3) dot(g, l.x + i, l.y + 1, PAL.void, 1, 3);
  for (const x of [3, l.w - 5]) { dot(g, l.x + x - 1, l.y + 6, PAL.void, 4, 9); dot(g, l.x + x, l.y + 6, PAL.rust, 2, 8); }
  for (let i = 4; i < l.w; i += 9) if (rand(l.x + i) > 0.5) dot(g, l.x + i, l.y + 5, PAL.limeDark, 1, 2 + rand(l.x + i * 3) * 4);
}
export function paintDuct(g: G, l: Ledge) {
  const thick = 13;
  dot(g, l.x, l.y - 1, PAL.void, l.w, thick + 2);
  [[0, PAL.metalLight, 1], [1, PAL.metal, 3], [4, PAL.metalDark, 5], [9, PAL.sewDark, 4]].forEach(([y, c, h]) => dot(g, l.x, l.y + Number(y), String(c), l.w, Number(h)));
  for (let x = 8; x < l.w - 6; x += 44) { dot(g, l.x + x, l.y - 2, PAL.void, 8, thick + 4); dot(g, l.x + x + 1, l.y - 1, PAL.rust, 6, thick + 2); dot(g, l.x + x + 1, l.y - 1, PAL.rustLight, 6, 1); }
  for (let i = 0; i < l.w / 12; i++) dot(g, l.x + rand(i * 3.1 + l.x) * l.w, l.y + 2 + rand(i * 7) * 7, PAL.rust, 3, 1);
}

// ---------- las paredes ----------

/** Fondo de ladrillo, hilera por hilera. */
function bricks(g: G, r: Room, ink: [string, string, string]) {
  dot(g, r.x, r.y, ink[0], r.w, r.h);
  for (let y = r.y - (r.y % 8), j = 0; y < r.y + r.h; y += 8, j++) for (let x = r.x - (r.x % 16) - (j % 2) * 8; x < r.x + r.w; x += 16) {
    const v = rand(x * 1.1 + y * 2.9);
    if (v > 0.94) continue;
    dot(g, x, y, v > 0.62 ? ink[1] : ink[2], 15, 7);
    if (v < 0.24) dot(g, x, y, ink[1], 15, 1);
  }
}
/** Manchas de humedad que bajan del techo, y sarro en la línea a la que llegaba el agua. */
function damp(g: G, r: Room, line: number) {
  for (let i = 0; i < r.w / 34; i++) { const x = r.x + rand(i * 7.3 + r.seed) * r.w; const long = 16 + rand(i * 3.1) * 60; for (let j = 0; j < long; j++) if (rand(i * 9 + j) < 1 - j / long) dot(g, x + Math.sin(j * 0.2 + i) * 2, r.y + j, j % 7 ? PAL.sewDeep : PAL.limeDark, 3, 1); }
  const y = r.y + r.h - line;
  for (let x = 0; x < r.w; x++) { const v = rand((r.x + x) * 1.7); const at = y + Math.round(Math.sin(x * 0.03) * 2); if (rand((r.x + x) >> 3) > 0.25) dot(g, r.x + x, at, v > 0.6 ? PAL.limeDark : PAL.sew); if (v > 0.9) dot(g, r.x + x, at + 1, PAL.sew, 1, 2 + (v - 0.9) * 50); }
}
const BACK: [string, string, string] = [PAL.sewVoid, PAL.sewDark, PAL.sewDeep];

/** La galería: arcos de ladrillo por los que se ve el canal grande. */
function vaultway(g: G, r: Room) {
  bricks(g, r, BACK);
  const low = r.y + r.h;
  for (let x = r.x + 40, i = 0; x < r.x + r.w - 110; x += 150, i++) {
    const cx = x + 50;
    if ((i + r.seed) % 3 === 2) { drainMouth(g, cx, low - 74, 21, i + r.seed); continue; }
    const half = 42;
    for (let j = 0; j < 92; j++) {
      const w = j < half ? Math.sqrt(half * half - (half - j) ** 2) : half;
      dot(g, cx - w - 7, low - 96 + j, PAL.sewLight, 1, 1);
      dot(g, cx - w - 6, low - 96 + j, PAL.sew, w * 2 + 12, 1);
      if (j % 9 === 0) dot(g, cx - w - 6, low - 96 + j, PAL.sewDark, w * 2 + 12, 1);
      g.clearRect(Math.round(cx - w), low - 96 + j, Math.round(w * 2), 1);
    }
    dot(g, cx - half - 6, low - 4, PAL.sewLight, half * 2 + 12, 4);
  }
  for (let x = r.x + 15; x < r.x + r.w; x += 150) { masonry(g, x - 9, r.y, 18, r.h, 9999); dot(g, x - 9, r.y, PAL.sewLight, 1, r.h); dot(g, x - 12, low - 7, PAL.sewLight, 24, 7); dot(g, x - 12, low - 7, PAL.lime, 24, 1); }
  damp(g, r, 27);
}
/** Una boca de desagüe, con sus barrotes vencidos. */
function drainMouth(g: G, x: number, y: number, r: number, seed: number) {
  ball(g, x, y, r + 7, PAL.sewLight);
  ball(g, x, y, r + 6, PAL.sew);
  for (let i = 0; i < 22; i++) dot(g, x + Math.cos(i * 0.2856) * (r + 3) - 1, y + Math.sin(i * 0.2856) * (r + 3) - 1, PAL.sewDark, 2, 2);
  ball(g, x, y, r, PAL.void);
  for (let k = -2; k <= 2; k++) if (rand(seed * 3.7 + k) > 0.3) for (let j = -r + 2; j < r - 1; j++) if (Math.abs(j) < Math.sqrt(r * r - (k * r * 0.4) ** 2)) dot(g, x + k * r * 0.4 + Math.sin(j * 0.2 + seed) * (rand(k + seed * 2) > 0.7 ? 3 : 0), y + j, j % 5 ? PAL.metalDark : PAL.rust, 2, 1);
  for (let j = 0; j < 30; j++) dot(g, x - 4 + Math.sin(j) * 1.5, y + r + 5 + j, j % 4 ? PAL.sewDeep : PAL.limeDark, 8 - j / 6, 1);
}
/** Un caño enorme: dovelas de hormigón curvas y una franja de agua vieja abajo. */
function pipe(g: G, r: Room) {
  dot(g, r.x, r.y, PAL.sewVoid, r.w, r.h);
  const shades = ["#0a0e16", PAL.sewDeep, "#131a23", PAL.sewDark, "#131a23", PAL.sewDeep, "#0a0e16"];
  shades.forEach((c, i) => dot(g, r.x, r.y + (r.h * i) / shades.length, c, r.w, r.h / shades.length + 1));
  for (let x = 0; x < r.w; x += 46) for (let y = 0; y < r.h; y++) { const bow = Math.sin((y / r.h) * Math.PI) * 7; dot(g, r.x + x + bow, r.y + y, PAL.sewVoid); dot(g, r.x + x + bow + 1, r.y + y, PAL.sew); }
  for (let i = 0; i < r.w / 120; i++) { const x = r.x + 60 + i * 120 + rand(i + r.seed) * 30; if (rand(i * 5.1 + r.seed) > 0.45) drainMouth(g, x, r.y + r.h - 62, 12, i + r.seed); }
  damp(g, r, 20);
}
/** La cisterna: columnas de piedra y arcos que se pierden. */
function cistern(g: G, r: Room) {
  bricks(g, r, [PAL.sewVoid, "#131a23", PAL.sewVoid]);
  const low = r.y + r.h;
  for (const [every, wide, ink, edge] of [[86, 9, PAL.sewDeep, PAL.sewDark], [172, 17, PAL.sewDark, PAL.sew]] as const) for (let x = r.x + every / 3; x < r.x + r.w; x += every) {
    dot(g, x, r.y, ink, wide, r.h);
    dot(g, x, r.y, edge, 2, r.h);
    dot(g, x - 4, r.y + 46, edge, wide + 8, 3);
    for (let i = 0; i < every / 2; i++) { const y = r.y + 46 - Math.sin((i / (every / 2)) * Math.PI * 0.5) * 32; for (const s of [-1, 1]) dot(g, s > 0 ? x + wide + i : x - i, y - 4, edge, 1, 3); }
    dot(g, x - 3, low - 9, edge, wide + 6, 9);
  }
  damp(g, r, 34);
}
/** El pozo: anillos de piedra y la escalera que le falta la mitad. */
function shaft(g: G, r: Room) {
  bricks(g, r, BACK);
  for (let y = 40; y < r.h; y += 88) { dot(g, r.x, r.y + y, PAL.sew, r.w, 6); dot(g, r.x, r.y + y, PAL.sewLight, r.w, 1); dot(g, r.x, r.y + y + 6, PAL.sewVoid, r.w, 2); }
  const x = r.x + r.w * 0.5;
  for (let y = 0; y < r.h; y += 7) { const lost = rand(y * 3.3) > 0.55; if (rand(Math.floor(y / 60) * 7) > 0.3) { dot(g, x - 6, r.y + y, PAL.metalDark, 1, 7); dot(g, x + 6, r.y + y, PAL.metalDark, 1, 7); dot(g, x - 6, r.y + y, lost ? PAL.rust : PAL.metal, lost ? 4 : 13, 1); } }
  damp(g, r, 20);
}

const PLACES: Record<SewerRoom, (g: G, r: Room) => void> = { vaultway, pipe, cistern, shaft };
export const isSewer = (made: string): made is SewerRoom => made in PLACES;
export function paintSewer(g: G, r: Room) {
  g.save();
  g.beginPath();
  g.rect(r.x, r.y, r.w, r.h);
  g.clip();
  PLACES[r.made as SewerRoom](g, r);
  g.restore();
}

// ---------- lo suelto ----------

/** La punta de un caño que sale de la pared. */
const spout = () => forge(30, 20, (g) => {
  box(g, 0, 3, 20, 14, IRON, 0.1);
  px(g, 1, 5, PAL.metalLight, 18, 1);
  box(g, 6, 1, 5, 18, RUSTY, 0.1);
  box(g, 18, 0, 8, 20, RUSTY, 0.08);
  px(g, 22, 3, PAL.void, 5, 14);
});
const bars = () => forge(30, 44, (g) => {
  for (const x of [3, 9, 15, 21]) for (let j = 2; j < 42; j += 2) px(g, x + (x === 15 ? Math.sin((j / 42) * 3.14) * 4 : 0), j, j % 5 ? PAL.metalDark : PAL.rust, 2, 2);
  for (const y of [1, 40]) { px(g, 0, y, PAL.void, 27, 3); px(g, 0, y, PAL.metal, 27, 1); }
});
const wheel = () => forge(26, 42, (g) => {
  bar(g, 12, 18, 12, 40, 3, IRON);
  box(g, 6, 32, 16, 10, IRON, 0.1);
  disc(g, 13, 12, 10, RUSTY);
  disc(g, 13, 12, 6, [PAL.void, PAL.void, PAL.void]);
  bar(g, 4, 12, 21, 12, 2, RUSTY);
  bar(g, 12, 4, 12, 20, 2, RUSTY);
});
const drum = () => forge(18, 23, (g) => {
  box(g, 0, 1, 18, 22, [PAL.petalDark, PAL.stone, PAL.stoneDark], 0.16);
  for (const y of [7, 15]) { px(g, 0, y, PAL.void, 18, 1); px(g, 1, y + 1, PAL.stoneLight, 16, 1); }
  px(g, 6, 10, PAL.roseDark, 6, 4);
  px(g, 8, 11, PAL.rose, 2, 2);
});
const SEWER: Record<SewerThing, () => Sprite> = { spout, bars, wheel, drum };
export const isSewerThing = (kind: string): kind is SewerThing => kind in SEWER;
export const sewerThing = (kind: SewerThing) => SEWER[kind]();
