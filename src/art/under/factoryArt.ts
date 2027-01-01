import { dot, rand, type G } from "@/core/draw";
import { drawText } from "@/core/font";
import { PAL } from "@/core/palette";
import type { Sprite } from "@/core/pixelArt";
import { bar, box, forge, gear, type Metal } from "@/art/forge";
import { POD_H, POD_W } from "@/art/pod";
import { corrode, px, smashed } from "@/art/wear";
import type { Block, FactoryRoom, FactoryThing, Room } from "@/levels/types";

/** La fábrica, apagada: chapa fría, tableros muertos, un órgano de caños y ventanales rotos a la fundición. La de Iluminary. */

const DARK: Metal = [PAL.hullLight, PAL.hull, PAL.hullDark];
const STEEL: Metal = [PAL.hullEdge, PAL.hullLight, PAL.hull];
const OLD: Metal = [PAL.metal, PAL.metalDark, PAL.stoneDark];
type Bay = (g: G, x: number, y: number, w: number, h: number, n: number) => void;

const plates = (g: G, x: number, y: number, w: number, h: number, n: number) => {
  for (let j = 0; j < h; j += 26) for (let i = 0; i < w; i += 32) {
    const r = rand(i * 0.7 + j + n * 9);
    const wide = Math.min(31, w - i);
    dot(g, x + i, y + j, r > 0.75 ? PAL.hullDark : r > 0.3 ? PAL.hullDeep : PAL.hullVoid, wide, 25);
    dot(g, x + i, y + j, PAL.hull, wide, 1);
    for (const [a, b] of [[2, 3], [28, 3], [2, 22], [28, 22]]) if (i + a < w) dot(g, x + i + a, y + j + b, PAL.hull);
    if (r > 0.88) for (let k = 0; k < 14; k++) dot(g, x + i + 6 + (k % 3), y + j + 4 + k, PAL.rust);
  }
};

const BAYS: Bay[] = [
  // un número enorme, pintado en la chapa
  (g, x, y, w, h, n) => {
    plates(g, x, y, w, h, n);
    g.globalAlpha = 0.55;
    drawText(g, String(((n * 7) % 9) + 1), Math.round(x + w / 2 - 18), Math.round(y + h / 2 - 24), PAL.hullLight, 8);
    g.globalAlpha = 1;
    for (let i = 0; i < 50; i++) dot(g, x + w / 2 - 22 + rand(i + n) * 46, y + h / 2 - 26 + rand(i * 3 + n) * 50, PAL.hullDeep, 2, 1 + (i % 3));
  },
  // ventanal a la fundición
  (g, x, y, w, h, n) => {
    plates(g, x, y, w, h, n);
    const [wx, wy, ww, wh] = [x + 10, y + 14, w - 20, h - 46];
    dot(g, wx - 2, wy - 2, PAL.hullLight, ww + 4, wh + 4);
    g.clearRect(wx, wy, ww, wh);
    for (let i = 0; i < ww; i += 16) for (let j = 0; j < wh; j += 14) if (rand(i + j * 3 + n) > 0.6) { g.globalAlpha = rand(i + j) > 0.5 ? 0.75 : 0.35; dot(g, wx + i, wy + j, PAL.hullDark, Math.min(16, ww - i), Math.min(14, wh - j)); g.globalAlpha = 1; }
    for (let i = 0; i < ww; i += 16) dot(g, wx + i, wy, PAL.hull, 2, wh);
    for (let j = 0; j < wh; j += 14) dot(g, wx, wy + j, PAL.hull, ww, 2);
  },
  // tableros con relojes y llaves
  (g, x, y, w, h, n) => {
    dot(g, x, y, PAL.hullVoid, w, h);
    for (let i = 6; i < w - 26; i += 30) for (let j = 14; j < h - 44; j += 46) {
      box(g, x + i, y + j, 26, 40, DARK, 0.05);
      const k = Math.floor(rand(i + j + n) * 3);
      if (k === 0) for (const [a, b] of [[7, 9], [18, 9], [7, 21], [18, 21]]) { for (let q = 0; q < 8; q++) dot(g, x + i + a + Math.cos(q * 0.785) * 4, y + j + b + Math.sin(q * 0.785) * 4, PAL.hullEdge); dot(g, x + i + a, y + j + b - 2, PAL.roseDark, 1, 3); }
      if (k === 1) { dot(g, x + i + 4, y + j + 5, PAL.night, 18, 12); dot(g, x + i + 5, y + j + 14, PAL.sparkDark, 16, 1); for (let q = 0; q < 5; q++) dot(g, x + i + 5 + q * 4, y + j + 22, q % 2 ? PAL.goldDark : PAL.stone, 2, 8); }
      if (k === 2) for (let q = 0; q < 6; q++) dot(g, x + i + 4, y + j + 5 + q * 5, PAL.hullDark, 18, 3);
    }
    dot(g, x, y + h - 26, PAL.metalDark, w, 2);
  },
  // órgano de caños
  (g, x, y, w, h, n) => {
    dot(g, x, y, PAL.hullVoid, w, h);
    for (let i = 4; i < w - 8; ) {
      const wide = 6 + Math.floor(rand(i + n) * 9);
      const c = rand(i * 3 + n);
      const m: Metal = c > 0.74 ? [PAL.rustLight, PAL.rust, PAL.brick] : c > 0.4 ? DARK : [PAL.hull, PAL.hullDark, PAL.hullDeep];
      dot(g, x + i - 1, y, PAL.void, wide + 2, h);
      dot(g, x + i, y, m[1], wide, h);
      dot(g, x + i + 1, y, m[0], 1, h);
      dot(g, x + i + wide - 2, y, m[2], 2, h);
      for (let j = 14 + rand(i) * 30; j < h; j += 40) { dot(g, x + i - 1, y + j, m[0], wide + 2, 2); dot(g, x + i - 1, y + j + 2, PAL.void, wide + 2, 1); }
      if (c < 0.3) gear(g, Math.round(x + i + wide / 2), Math.round(y + h * 0.4 + c * 60), 5, [PAL.paint, PAL.paintDark, PAL.roomDark]);
      i += wide + 2 + Math.floor(rand(i * 7) * 5);
    }
  },
  // pared vieja de ladrillo, con un arco abierto
  (g, x, y, w, h) => {
    dot(g, x, y, PAL.roomDark, w, h);
    for (let j = 0; j < h; j += 5) for (let i = (j / 5) % 2 ? 0 : 5; i < w; i += 10) { const r = rand(i * 3 + j); dot(g, x + i, y + j, r > 0.7 ? PAL.brick : r > 0.4 ? PAL.room : PAL.roomDeep, Math.min(9, w - i), 4); }
    const [cx, r] = [x + w / 2, Math.min(34, w / 2 - 10)];
    for (let j = 0; j < h - 24; j++) { const half = j < r ? Math.sqrt(r * r - (r - j) ** 2) : r; dot(g, cx - half - 4, y + 18 + j, PAL.cobbleLight, half * 2 + 8, 1); g.clearRect(Math.round(cx - half), Math.round(y + 18 + j), Math.round(half * 2), 1); }
    for (let k = 0; k < 6; k++) dot(g, cx - r + 4 + k * 11, y + 18 + r * 0.6, PAL.metalDark, 2, h);
  },
  // estanterías con repuestos: cabezas, brazos y ruedas
  (g, x, y, w, h, n) => shelves(g, x, y, w, h, n),
];
function shelves(g: G, x: number, y: number, w: number, h: number, n: number) {
  dot(g, x, y, PAL.hullVoid, w, h);
  for (let j = 30; j < h - 4; j += 27) {
    dot(g, x + 4, y + j, PAL.metalDark, w - 8, 3);
    dot(g, x + 4, y + j, PAL.metal, w - 8, 1);
    for (let i = 8; i < w - 18; i += 16) {
      const k = Math.floor(rand(i * 3 + j + n) * 5);
      if (k === 0) { box(g, x + i, y + j - 9, 11, 9, [PAL.metal, PAL.metalDark, PAL.stoneDark], 0.06); dot(g, x + i + 2, y + j - 7, PAL.night, 7, 4); }
      if (k === 1) { dot(g, x + i + 2, y + j - 14, PAL.metalDark, 3, 14); dot(g, x + i, y + j - 15, PAL.metal, 7, 3); }
      if (k === 2) gear(g, x + i + 5, y + j - 6, 5, DARK);
      if (k === 3) { box(g, x + i, y + j - 12, 13, 12, [PAL.wood, PAL.woodDark, PAL.roomDark], 0); dot(g, x + i + 5, y + j - 11, PAL.creamDark, 2, 10); }
    }
  }
  for (const s of [2, w - 6]) dot(g, x + s, y, PAL.metalDark, 4, h);
}
function column(g: G, x: number, y: number, h: number) {
  dot(g, x - 6, y, PAL.void, 13, h);
  dot(g, x - 5, y, PAL.hull, 11, h);
  dot(g, x - 5, y, PAL.hullLight, 2, h);
  dot(g, x - 1, y, PAL.hullDark, 3, h);
  for (let j = 5; j < h; j += 9) { dot(g, x - 4, y + j, PAL.hullEdge); dot(g, x + 3, y + j, PAL.hullLight); }
}
/** La viga reticulada de arriba y la franja de aviso, gastada, abajo. */
function trim(g: G, r: Room) {
  dot(g, r.x, r.y, PAL.void, r.w, 12);
  for (let i = 0; i < r.w; i++) { const v = i % 20; dot(g, r.x + i, r.y + 2 + (v < 10 ? v : 19 - v) * 0.8, PAL.hullLight); }
  dot(g, r.x, r.y + 1, PAL.hullLight, r.w, 1);
  dot(g, r.x, r.y + 11, PAL.hullLight, r.w, 1);
  const low = r.y + r.h;
  for (let i = 0; i < r.w; i += 2) if (rand(i + r.seed) > 0.25) for (let j = 0; j < 5; j++) dot(g, r.x + i, low - 6 + j, (i + j) % 14 < 7 ? PAL.lineDark : PAL.void, 2, 1);
}
function hall(g: G, r: Room) {
  for (let x = r.x, n = 0; x < r.x + r.w; n++) {
    const w = Math.min(r.x + r.w - x, 96 + Math.floor(rand(n * 5 + r.seed) * 58));
    g.save();
    g.beginPath();
    g.rect(x, r.y, w, r.h);
    g.clip();
    BAYS[(n * 5 + r.seed) % BAYS.length](g, x, r.y, w, r.h, n + r.seed);
    g.restore();
    column(g, x, r.y, r.h);
    x += w;
  }
  // que no compita con lo de adelante
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = 0.24;
  dot(g, r.x, r.y, PAL.void, r.w, r.h);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  trim(g, r);
}
/** El depósito del fondo: estantes, y un lugar libre contra la pared. */
function store(g: G, r: Room) {
  plates(g, r.x, r.y, r.w, r.h, r.seed);
  shelves(g, r.x + 8, r.y + 8, 92, r.h - 8, r.seed);
  for (const x of [r.x + 110, r.x + r.w - 34]) column(g, x, r.y, r.h);
  // el hueco del techo por donde entra la claridad
  const at = r.x + r.w - 96;
  dot(g, at - 3, r.y, PAL.hullLight, 46, 14);
  dot(g, at, r.y, PAL.hullVoid, 40, 12);
  for (let i = 0; i < 9; i++) dot(g, at + rand(i) * 38, r.y + 10 + rand(i + 2) * 5, PAL.hullLight, 3, 2);
  trim(g, r);
}

const PLACES: Record<FactoryRoom, (g: G, r: Room) => void> = { hall, store };
export const isFactory = (made: string): made is FactoryRoom => made in PLACES;
export function paintFactory(g: G, r: Room) {
  g.save();
  g.beginPath();
  g.rect(r.x, r.y, r.w, r.h);
  g.clip();
  PLACES[r.made as FactoryRoom](g, r);
  g.restore();
}

// ---------- lo que se pisa ----------

/** El piso: chapa con remaches, y abajo la losa. */
export function paintPlate(g: G, b: Block) {
  dot(g, b.x, b.y, PAL.void, b.w, b.h);
  dot(g, b.x, b.y, PAL.hullEdge, b.w, 1);
  dot(g, b.x, b.y + 1, PAL.hullLight, b.w, 2);
  dot(g, b.x, b.y + 3, PAL.hull, b.w, Math.max(0, Math.min(5, b.h - 3)));
  for (let i = 6; i < b.w; i += 22) dot(g, b.x + i, b.y + 4, PAL.hullDark, 14, 2);
  if (b.h <= 9) return;
  dot(g, b.x, b.y + 9, PAL.hullDark, b.w, b.h - 9);
  for (let i = 0; i < b.w; i += 44) dot(g, b.x + i, b.y + 9, PAL.hullDeep, 2, b.h);
  for (let j = 18; j < b.h; j += 20) dot(g, b.x, b.y + j, PAL.hullDeep, b.w, 2);
}
/** Todo lo de arriba: el techo por dentro y, desde la calle, la pared de la fábrica. */
export function paintPlant(g: G, b: Block) {
  const low = b.y + b.h;
  dot(g, b.x, b.y, PAL.hullVoid, b.w, b.h);
  for (let j = 0; j < b.h; j += 30) for (let i = 0; i < b.w; i += 36) {
    const v = rand((b.x + i) * 0.7 + (b.y + j) * 1.3);
    const [wide, tall] = [Math.min(35, b.w - i), Math.min(29, b.h - j)];
    dot(g, b.x + i, b.y + j, v > 0.66 ? PAL.hullDark : PAL.hullDeep, wide, tall);
    dot(g, b.x + i, b.y + j, PAL.hull, wide, 1);
    if (v > 0.84) for (let k = 0; k < 16; k++) dot(g, b.x + i + 9 + (k % 3), b.y + j + 3 + k, PAL.rust);
    if (v < 0.13 && wide > 24 && tall > 20) { box(g, b.x + i + 6, b.y + j + 5, 22, 13, [PAL.hullLight, PAL.hullDark, PAL.hull], 0); dot(g, b.x + i + 8, b.y + j + 7, PAL.night, 18, 9); if (v < 0.03) dot(g, b.x + i + 9, b.y + j + 9, PAL.emberDeep, 7, 6); }
  }
  dot(g, b.x, b.y, PAL.hullLight, 2, b.h);
  for (let j = 6; j < b.h; j += 11) dot(g, b.x + 3, b.y + j, PAL.hullEdge);
  dot(g, b.x, low - 3, PAL.hullLight, b.w, 1);
  dot(g, b.x, low - 1, PAL.void, b.w, 1);
}
/** Una máquina apagada: tapa la vista. */
export function paintMachine(g: G, b: Block) {
  const rusty = rand(b.x) > 0.66;
  box(g, b.x, b.y, b.w, b.h, rusty ? [PAL.rustLight, PAL.rust, PAL.brick] : DARK, 0.1);
  dot(g, b.x + 4, b.y + 5, PAL.hullVoid, b.w - 8, 8);
  for (let k = 0; k * 6 < b.w - 14; k++) dot(g, b.x + 6 + k * 6, b.y + 8, k === Math.floor(rand(b.x * 3) * 3) ? PAL.roseDark : PAL.stoneDark, 3, 2);
  dot(g, b.x + 5, b.y + b.h - 13, PAL.stoneDark, b.w - 10, 2);
  if (b.w > 34) gear(g, Math.round(b.x + b.w - 11), Math.round(b.y + b.h - 11), 6, STEEL);
}

// ---------- las cápsulas ----------

/** Una apagada: el vidrio negro, con un reflejo viejo. No se ve si tiene algo. */
const unit = () => forge(POD_W + 10, POD_H + 4, (g) => shell(g, 5, false));
/** Una vacía, sin vidrio. */
const unitOpen = () => forge(POD_W + 10, POD_H + 4, (g) => shell(g, 5, true));
/** La misma, suelta: sin la base de la fábrica, y adentro, nada. */
export const emptyPod = () => forge(POD_W, POD_H, (g) => shell(g, 0, true, false));
function shell(g: G, x: number, open: boolean, based = true) {
  if (based) box(g, 0, POD_H - 1, POD_W + 10, 5, STEEL, 0.1);
  px(g, x + 4, 6, PAL.void, POD_W - 8, POD_H - 8);
  if (open) {
    for (let j = 8; j < POD_H - 4; j += 4) px(g, x + 6, j, PAL.hullDark, POD_W - 12, 1);
    for (const [a, b, c, d] of [[7, 6, 10, 11], [15, 6, 14, 14], [18, 9, 16, 20]]) bar(g, x + a, b, x + c, d, 1, [PAL.metalDark, PAL.stoneDark, PAL.void]);
    for (let i = 0; i < 5; i++) px(g, x + 4 + i * 3, POD_H - 4 - (i % 2), PAL.hullEdge, 2, 1);
  } else {
    for (let j = 0; j < 20; j++) for (let i = 0; i < POD_W - 9; i++) if ((i + j) % 2 === 0 && rand(i * 3 + j) > 0.45 + j * 0.02) px(g, x + 4 + i, 7 + j, PAL.hullDark);
    for (let j = 0; j < 9; j++) px(g, x + 6, 9 + j, PAL.hullLight);
    for (const [a, b] of [[17, 9], [16, 10], [16, 11], [15, 12], [14, 13], [14, 14]]) px(g, x + a, b, PAL.hullEdge);
  }
  box(g, x, 5, 4, POD_H - 7, OLD, 0.14);
  box(g, x + POD_W - 4, 5, 4, POD_H - 7, OLD, 0.14);
  box(g, x + 2, 0, POD_W - 4, 7, OLD, 0.12);
  for (const k of [0, POD_W - 5]) box(g, x + k, POD_H - 5, 5, 5, OLD, 0.14);
  for (let i = 0; i < 3; i++) px(g, x + 6 + i * 5, 3, PAL.stoneDark, 2, 1);
  if (open && based) corrode(g, x + 1, 6, POD_W - 2, POD_H - 9, 5, 9);
}
/** La base de la décima: el lugar estaba. */
const plinth = () => forge(44, 7, (g) => { box(g, 0, 1, 44, 6, STEEL, 0.08); for (const x of [3, 37]) px(g, x, 3, PAL.lineDark, 4, 2); px(g, 16, 3, PAL.void, 12, 2); });
/** El brazo que las armaba, colgado del riel. */
const robotArm = () => forge(40, 74, (g) => {
  box(g, 8, 0, 24, 8, STEEL, 0.1);
  bar(g, 19, 8, 12, 34, 4, DARK);
  gear(g, 13, 36, 6, STEEL);
  bar(g, 13, 38, 28, 58, 3, DARK);
  gear(g, 29, 59, 4, STEEL);
  for (const s of [-4, 3]) bar(g, 29 + s, 62, 29 + s * 1.6, 72, 1, OLD);
});
const window_ = () => forge(30, 26, (g) => { box(g, 0, 0, 30, 26, OLD, 0.1); smashed(g, 3, 3, 24, 20, 4); });
/** El portón de la fábrica, abierto, con el número de planta. */
const portal = () => forge(74, 40, (g) => { box(g, 0, 0, 74, 40, STEEL, 0.12); drawText(g, "PLANTA", 15, 7, PAL.line, 1); drawText(g, "10", 27, 18, PAL.line, 2); for (const x of [3, 68]) for (let j = 4; j < 38; j += 8) px(g, x, j, PAL.hullEdge, 2, 2); });
const fence = () => forge(70, 40, (g) => { for (const x of [2, 34, 66]) box(g, x, 0, 4, 40, OLD, 0.12); for (let j = 4; j < 38; j += 2) for (let i = (j / 2) % 2 ? 6 : 8; i < 66; i += 4) if (!(i > 38 && i < 58 && j > 16)) px(g, i, j, PAL.metalDark); px(g, 2, 2, PAL.metal, 66, 1); });

const FACTORY: Record<FactoryThing, () => Sprite> = { unit, unitOpen, plinth, robotArm, window: window_, portal, fence };
export const isFactoryThing = (kind: string): kind is FactoryThing => kind in FACTORY;
export const factoryThing = (kind: FactoryThing) => FACTORY[kind]();
