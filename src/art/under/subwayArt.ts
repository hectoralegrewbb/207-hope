import { dot, rand, type G } from "@/core/draw";
import { drawText } from "@/core/font";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import type { Sprite } from "@/core/pixelArt";
import { bar, box, disc, forge, type Metal } from "@/art/forge";
import { corrode, px, shots, smashed } from "@/art/wear";
import type { Block, Room, SubwayRoom, SubwayThing } from "@/levels/types";

/** El subte: andenes con línea amarilla, paredes de azulejo que se fueron cayendo y hormigón petróleo arriba. */

const IRON: Metal = [PAL.metal, PAL.metalDark, PAL.tileDark];
const TEAL: Metal = [PAL.tileEdge, PAL.stripe, PAL.tile];
const YELLOW: Metal = ["#ffd98a", PAL.line, PAL.lineDark];
const RIB: Metal = [PAL.tileEdge, PAL.tileLight, PAL.tile];

// ---------- lo que se pisa ----------

/** Azulejo trabado, de 4 por 3. Donde falta, asoma el revoque. */
function glazed(g: G, x: number, y: number, w: number, h: number) {
  dot(g, x, y, PAL.tileDark, w, h);
  for (let j = 0, row = 0; j < h; j += 3, row++) for (let i = -(row % 2) * 2, col = 0; i < w; i += 4, col++) {
    const v = rand(Math.floor((x + i) / 8) * 1.7 + Math.floor((y + j) / 6) * 3.3);
    if (v > 0.72) continue;
    const a = Math.max(0, i);
    dot(g, x + a, y + j, row % 14 === 5 ? PAL.stripe : rand(col * 2.1 + row * 5.7 + x) > 0.78 ? PAL.glaze : PAL.glazeDark, Math.min(3, w - a), Math.min(2, h - j));
  }
}
/** Dovelas de hormigón: paños anchos, con tornillos. */
function concrete(g: G, x: number, y: number, w: number, h: number) {
  dot(g, x, y, PAL.tileDeep, w, h);
  for (let j = 0; j < h; j += 24) { dot(g, x, y + j + 23, PAL.tileVoid, w, 1); dot(g, x, y + j, PAL.tileDark, w, 1); }
  for (let i = 0; i < w; i += 40) { dot(g, x + i + 39, y, PAL.tileVoid, 1, h); for (let j = 3; j < h; j += 24) for (const s of [4, 34]) if (i + s < w) dot(g, x + i + s, y + j, PAL.tileLight); }
  for (let i = 0; i < (w * h) / 110; i++) dot(g, x + rand(i * 3.1 + x) * w, y + rand(i * 7.3 + x) * h, rand(i) > 0.5 ? PAL.tileDark : PAL.tileVoid, 2, 1);
}

/** El andén: losa clara, línea amarilla con relieve, y el frente de azulejo. */
export function paintPlatform(g: G, b: Block) {
  dot(g, b.x, b.y, PAL.void, b.w, b.h);
  dot(g, b.x, b.y, PAL.tileEdge, b.w, 1);
  dot(g, b.x, b.y + 1, PAL.tileLight, b.w, 1);
  for (let i = 0; i < b.w; i++) {
    const worn = rand(((b.x + i) >> 1) * 1.3) > 0.84;
    dot(g, b.x + i, b.y + 2, worn ? PAL.tile : (b.x + i) % 2 ? PAL.line : PAL.lineDark);
    dot(g, b.x + i, b.y + 3, worn ? PAL.tileDark : PAL.lineDark);
  }
  dot(g, b.x, b.y + 4, PAL.tileVoid, b.w, 1);
  const face = Math.min(b.h - 5, 21);
  glazed(g, b.x, b.y + 5, b.w, face);
  if (b.h > face + 5) concrete(g, b.x, b.y + 5 + face, b.w, b.h - face - 5);
  for (const s of [0, b.w - 1]) dot(g, b.x + s, b.y, PAL.tileVoid, 1, b.h);
}

/** La vía: balasto, durmientes y el riel, a la altura del piso. */
export function paintTrack(g: G, b: Block) {
  dot(g, b.x, b.y, PAL.void, b.w, b.h);
  dot(g, b.x, b.y, PAL.metalLight, b.w, 1);
  dot(g, b.x, b.y + 1, PAL.metal, b.w, 1);
  dot(g, b.x, b.y + 2, PAL.metalDark, b.w, 1);
  dot(g, b.x, b.y + 3, PAL.tileVoid, b.w, 9);
  for (let x = 3; x < b.w - 5; x += 13) { dot(g, b.x + x, b.y + 3, PAL.woodDark, 8, 4); dot(g, b.x + x, b.y + 3, PAL.rust, 8, 1); }
  for (let i = 0; i < b.w; i++) { const v = rand(i * 2.3 + b.x); dot(g, b.x + v * (b.w - 2), b.y + 7 + rand(i * 5.1) * 11, rand(i * 3.7) > 0.72 ? PAL.metalDark : v > 0.5 ? PAL.tileLight : PAL.tile, 2, 1); }
  if (b.h > 20) concrete(g, b.x, b.y + 20, b.w, b.h - 20);
}

/** El techo de la bóveda: se ve sobre todo el borde de abajo, con su caño de luz. */
export function paintVault(g: G, b: Block) {
  const low = b.y + b.h;
  concrete(g, b.x, b.y, b.w, b.h);
  dot(g, b.x, low - 3, PAL.tileLight, b.w, 1);
  dot(g, b.x, low - 1, PAL.tileVoid, b.w, 1);
  for (let x = 6; x < b.w; x += 16) if (rand(x + b.x) > 0.72) dot(g, b.x + x, low, PAL.metalDark, 1, 2 + rand(x * 3 + b.x) * 5);
  for (const s of [0, b.w - 1]) dot(g, b.x + s, b.y, PAL.tileVoid, 1, b.h);
}
export const paintTiles = (g: G, b: Block) => { glazed(g, b.x, b.y, b.w, b.h); dot(g, b.x, b.y, PAL.glaze, 1, b.h); dot(g, b.x + b.w - 1, b.y, PAL.tileVoid, 1, b.h); };

// ---------- las paredes de cada lugar ----------

/** La pared de una estación: azulejos, guarda, avisos, y los vanos por donde se ve la otra vía. */
function station(g: G, r: Room, plain = -1) {
  const low = r.y + r.h;
  const arch = 132;
  for (let y = low - 7, j = 0; y > r.y - 7; y -= 7, j++) for (let x = r.x - (j % 2) * 6; x < r.x + r.w; x += 12) {
    const v = rand(x * 1.3 + y * 7.1);
    dot(g, x, y, v > 0.93 ? PAL.tileVoid : v > 0.7 ? PAL.tileDark : PAL.tile, 11, 6);
    if (v < 0.5) dot(g, x, y, PAL.tileLight, 11, 1);
  }
  dot(g, r.x, low - 92, PAL.stripe, r.w, 7);
  dot(g, r.x, low - 92, PAL.tileEdge, r.w, 1);
  dot(g, r.x, low - 85, PAL.line, r.w, 1);
  for (let x = r.x + 26, i = 0; x < r.x + r.w - 92; x += arch, i++) {
    if (i === plain) continue;
    if ((i + r.seed) % 3 === 2) {
      // un cartel con lo que se vendía
      box(g, x + 12, low - 78, 66, 40, [PAL.glaze, PAL.glazeDark, PAL.tileDark], 0.05);
      const ink = [PAL.paint, PAL.kiosk, PAL.wood][i % 3];
      dot(g, x + 15, low - 75, ink, 60, 34);
      for (let k = 0; k < 4; k++) dot(g, x + 20, low - 70 + k * 7, PAL.creamDark, 18 + rand(k + i) * 30, 2);
      for (let k = 0; k < 13; k++) dot(g, x + 54 + rand(k) * 6, low - 75 + k * 2.6, PAL.tileDark, 22 - rand(k * 3) * 8, 3);
      continue;
    }
    // vano de medio punto
    const [cx, half] = [x + 45, 36];
    for (let j = 0; j < 74; j++) { const w = j < half ? Math.sqrt(half * half - (half - j) ** 2) : half; dot(g, cx - w - 4, low - 78 + j, PAL.tileEdge, w * 2 + 8, 1); g.clearRect(Math.round(cx - w), low - 78 + j, Math.round(w * 2), 1); }
    dot(g, cx - half - 4, low - 6, PAL.tileLight, half * 2 + 8, 6);
  }
  for (let x = r.x; x < r.x + r.w; x += arch) { box(g, x - 7, r.y, 14, r.h, RIB, 0.03); dot(g, x - 10, low - 8, PAL.tileLight, 20, 8); dot(g, x - 10, low - 8, PAL.tileEdge, 20, 1); }
}

/** El túnel entre estaciones: anillos de hormigón, cables y nichos para hacerse a un lado. */
function tube(g: G, r: Room) {
  const low = r.y + r.h;
  dot(g, r.x, r.y, PAL.tileVoid, r.w, r.h);
  for (let x = 0; x < r.w; x += 24) {
    dot(g, r.x + x, r.y, (x / 24) % 3 ? PAL.tileDeep : "#0c191b", 23, r.h);
    dot(g, r.x + x, r.y, PAL.tileDark, 1, r.h);
    for (let y = 9; y < r.h; y += 21) for (const s of [4, 18]) dot(g, r.x + x + s, r.y + y, PAL.tile);
  }
  // los cables, que se descuelgan
  for (const [up, ink] of [[62, PAL.tileLight], [56, PAL.lineDark], [51, PAL.tile]] as const) for (let x = 0; x < r.w; x++) { const sag = Math.abs(Math.sin(((x % 72) / 72) * Math.PI)) * 4; dot(g, r.x + x, low - up + sag, PAL.void, 1, 3); dot(g, r.x + x, low - up + sag, ink); }
  for (let x = 0; x < r.w; x += 72) { dot(g, r.x + x - 2, low - 66, PAL.metalDark, 5, 20); dot(g, r.x + x - 2, low - 66, PAL.metal, 5, 1); }
  for (let x = 110; x < r.w - 40; x += 264) { dot(g, r.x + x - 2, low - 42, PAL.tileLight, 30, 42); dot(g, r.x + x, low - 40, PAL.void, 26, 40); dot(g, r.x + x + 2, low - 38, PAL.tileVoid, 22, 38); }
  for (let i = 0; i < r.w / 46; i++) { const x = r.x + rand(i * 7.3 + r.seed) * r.w; for (let j = 0; j < 14 + rand(i) * 30; j++) dot(g, x + Math.sin(j * 0.3 + i) * 1.4, r.y + j, j % 5 ? "#0c191b" : PAL.tileDark, 2, 1); }
}

/** El refugio del 207, después de que entraron. */
function camp(g: G, r: Room) {
  // en un paño liso, la marca del escuadrón
  station(g, { ...r, seed: 1 }, 2);
  const low = r.y + r.h;
  drawText(g, "207", r.x + 310, low - 68, PAL.line, 4);
  for (const [x, h] of [[314, 11], [331, 17], [347, 8]]) dot(g, r.x + x, low - 47, PAL.line, 1, h);
  // lo que le hicieron a la pared
  for (let i = 0; i < 46; i++) { const [x, y] = [r.x + 190 + rand(i * 3.1) * 280, low - 20 - rand(i * 5.7) * 66]; dot(g, x - 1, y - 1, PAL.tileLight, 4, 4); dot(g, x, y, PAL.void, 2, 2); }
  for (const [x, w] of [[228, 50], [420, 66]]) for (let j = 0; j < 40; j++) { g.globalAlpha = 0.5 * (1 - j / 40); dot(g, r.x + x + j * 0.5, low - j, PAL.void, w - j, 1); }
  g.globalAlpha = 1;
}

const PLACES: Record<SubwayRoom, (g: G, r: Room) => void> = { station, tube, camp };
export const isSubway = (made: string): made is SubwayRoom => made in PLACES;
export function paintSubway(g: G, r: Room) {
  g.save();
  g.beginPath();
  g.rect(r.x, r.y, r.w, r.h);
  g.clip();
  PLACES[r.made as SubwayRoom](g, r);
  g.restore();
}

// ---------- cosas del andén ----------

/** Un coche fuera de la vía, vencido hacia un lado. Se pisa el techo. */
const wagon = () => forge(116, 46, (g) => {
  const lean = (x: number) => Math.round((x / 116) * 7);
  const body = keptCanvas(116, 40);
  const b = body.getContext("2d")!;
  box(b, 2, 5, 112, 30, [PAL.glaze, "#a3a58f", PAL.glazeDark], 0.08);
  px(b, 6, 3, PAL.void, 104, 3);
  px(b, 7, 4, PAL.glazeDark, 102, 1);
  px(b, 3, 22, PAL.stripe, 110, 5);
  px(b, 3, 22, PAL.tileEdge, 110, 1);
  px(b, 3, 28, PAL.line, 110, 1);
  corrode(b, 3, 6, 110, 28, 22, 31);
  for (const x of [8, 25, 58, 75]) smashed(b, x, 9, 15, 12, x);
  for (const [x, w] of [[42, 3], [92, 6]]) { px(b, x, 8, PAL.void, 14, 26); px(b, x + 1, 9, "#8b8f7e", w, 25); px(b, x + 3, 12, PAL.tileVoid, 1, 9); }
  for (const x of [48, 51]) px(b, x, 9, PAL.metalDark, 1, 5);
  shots(b, [[6, 27], [35, 25], [70, 31], [88, 14], [110, 20]]);
  for (let x = 0; x < 116; x++) g.drawImage(body, x, 0, 1, 40, x, lean(x), 1, 40);
  for (const x of [16, 30, 88, 102]) disc(g, x, 38 + lean(x), 3, IRON);
  px(g, 10, 35, PAL.void, 26, 2);
  px(g, 82, 40, PAL.void, 26, 2);
});

/** Tres molinetes. Al del medio le falta el brazo. */
const turnstile = () => forge(46, 20, (g) => {
  for (const [i, x] of [2, 18, 34].entries()) {
    box(g, x, 4, 9, 16, i === 1 ? TEAL : IRON, 0.12);
    px(g, x + 1, 3, PAL.void, 7, 1);
    px(g, x + 2, 6, PAL.tileVoid, 5, 3);
    px(g, x + 3, 7, i === 2 ? PAL.roseDark : PAL.stripe, 2, 1);
    if (i === 1) continue;
    bar(g, x + 9, 9, x + 14, 11, 1, [PAL.metalLight, PAL.metal, PAL.metalDark]);
    bar(g, x + 9, 9, x + 12, 5, 1, [PAL.metalLight, PAL.metal, PAL.metalDark]);
  }
});

const booth = () => forge(38, 36, (g) => {
  box(g, 1, 5, 36, 31, TEAL, 0.1);
  px(g, 0, 2, PAL.void, 38, 4);
  px(g, 1, 3, PAL.glaze, 36, 1);
  px(g, 1, 4, PAL.glazeDark, 36, 1);
  smashed(g, 5, 9, 28, 13, 8);
  px(g, 13, 20, PAL.void, 12, 3);
  px(g, 3, 23, PAL.tileEdge, 32, 1);
  corrode(g, 3, 24, 32, 11, 7, 12);
  px(g, 7, 26, PAL.void, 24, 7);
  shots(g, [[33, 26], [3, 31]]);
});

/** El plano de la red. */
const netmap = () => forge(34, 33, (g) => {
  for (const x of [5, 27]) bar(g, x, 22, x, 32, 1, IRON);
  box(g, 1, 1, 32, 23, IRON, 0);
  px(g, 3, 3, PAL.glaze, 28, 19);
  const lines: [string, [number, number][]][] = [[PAL.stripe, [[5, 6], [13, 6], [19, 12], [29, 12]]], [PAL.paint, [[8, 19], [8, 11], [16, 4], [27, 4]]], [PAL.line, [[4, 15], [14, 15], [20, 19], [29, 19]]]];
  for (const [c, path] of lines) for (let i = 0; i + 1 < path.length; i++) {
    const [[ax, ay], [bx, by]] = [path[i], path[i + 1]];
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let k = 0; k <= n; k++) px(g, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, c);
    px(g, bx, by, PAL.void);
  }
  for (let j = 0; j < 9; j++) px(g, 22 + Math.floor(rand(j) * 3), 13 + j, PAL.tileDark, 9 - Math.floor(rand(j) * 3), 1);
});

const signal = () => forge(13, 42, (g) => {
  bar(g, 6, 17, 6, 40, 1, IRON);
  box(g, 1, 1, 11, 18, IRON, 0);
  for (const y of [4, 11]) disc(g, 6, y + 1, 2, [PAL.tileDark, PAL.tileVoid, PAL.void]);
  box(g, 3, 23, 8, 6, YELLOW, 0.1);
  px(g, 3, 39, PAL.void, 8, 3);
});

const bench = () => forge(44, 15, (g) => {
  for (const x of [5, 35]) box(g, x, 7, 4, 8, IRON, 0.1);
  box(g, 0, 4, 44, 5, [PAL.woodLight, PAL.wood, PAL.woodDark], 0.06);
  px(g, 27, 5, PAL.void, 6, 3);
});

/** La mesa del proyector, volteada. */
const table = () => forge(40, 20, (g) => {
  box(g, 3, 4, 30, 5, [PAL.woodLight, PAL.wood, PAL.woodDark], 0.06);
  bar(g, 6, 9, 2, 18, 2, [PAL.wood, PAL.woodDark, PAL.roomDeep]);
  bar(g, 28, 9, 30, 18, 2, [PAL.wood, PAL.woodDark, PAL.roomDeep]);
  box(g, 27, 12, 12, 8, IRON, 0.1);
  px(g, 30, 14, PAL.sparkDark, 5, 3);
  px(g, 6, 2, PAL.cream, 8, 2);
});

/** Mantas, bolsos y un catre dado vuelta. */
const cot = () => forge(46, 16, (g) => {
  bar(g, 2, 14, 12, 3, 2, IRON);
  bar(g, 30, 14, 40, 4, 2, IRON);
  box(g, 8, 4, 30, 5, [PAL.canvasLight, PAL.canvas, PAL.canvasDark], 0);
  box(g, 20, 9, 22, 7, [PAL.oliveLight, PAL.olive, PAL.oliveDark], 0);
  px(g, 24, 11, PAL.line, 5, 1);
});

/** Los cascos de los que no volvieron, en fila, con una vela. */
const helmets = () => forge(70, 12, (g) => {
  for (const [i, x] of [1, 14, 27, 40, 53].entries()) {
    const y = 4 + (i % 2);
    px(g, x, y + 2, PAL.void, 11, 6);
    px(g, x + 1, y, PAL.void, 9, 3);
    px(g, x + 1, y + 3, PAL.olive, 9, 3);
    px(g, x + 2, y + 1, PAL.oliveLight, 7, 2);
    px(g, x, y + 6, PAL.oliveDark, 11, 1);
    if (i % 2) px(g, x + 3, y + 3, PAL.line, 3, 1);
  }
  px(g, 66, 7, PAL.bone, 2, 5);
  px(g, 66, 4, PAL.emberLight, 1, 3);
});

const SUBWAY: Record<SubwayThing, () => Sprite> = { wagon, turnstile, booth, netmap, signal, bench, table, cot, helmets };
export const isSubwayThing = (kind: string): kind is SubwayThing => kind in SUBWAY;
export const subwayThing = (kind: SubwayThing) => SUBWAY[kind]();
