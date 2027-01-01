import { dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { bake, type Sprite } from "@/core/pixelArt";
import { avenueArt } from "@/art/avenueArt";
import { paintDeck, paintGirder } from "@/art/bridgeArt";
import { cityArt, isCity } from "@/art/cityArt";
import { paintCeiling, paintHullFloor } from "@/art/hullArt";
import { factoryThing, isFactoryThing, paintMachine, paintPlant, paintPlate } from "@/art/under/factoryArt";
import { isSewerThing, paintArch, paintDuct, paintGrille, paintPier, paintStone, sewerThing } from "@/art/under/sewerArt";
import { isSubwayThing, paintPlatform, paintTiles, paintTrack, paintVault, subwayThing } from "@/art/under/subwayArt";
import { paintBulkhead, paintCar } from "@/art/under/trainArt";
import { isShip, shipArt } from "@/art/shipArt";
import { bar, box, disc, forge, type Metal } from "@/art/forge";
import { shots } from "@/art/wear";
import { drawText } from "@/core/font";
import type { Block, Decor, DecorKind, Ledge } from "@/levels/types";

/** Lo que se pisa y lo que está en la calle. Todo se dibuja una sola vez, al preparar el nivel. */

const IRON: Metal = [PAL.metal, PAL.metalDark, PAL.roadDark];
const STEEL: Metal = [PAL.metalLight, PAL.metal, PAL.metalDark];
const OLIVE: Metal = [PAL.oliveLight, PAL.olive, PAL.oliveDark];
const CLOTH: Metal = [PAL.canvasLight, PAL.canvas, PAL.canvasDark];

// ---------- suelo ----------

function street(g: G, b: Block) {
  dot(g, b.x, b.y, PAL.void, b.w, b.h);
  dot(g, b.x, b.y, PAL.roadEdge, b.w, 1);
  dot(g, b.x, b.y + 1, PAL.roadLight, b.w, 5);
  for (let i = 0; i < b.w; i += 14) dot(g, b.x + i, b.y + 1, PAL.road, 1, 5);
  for (let i = 0; i < b.w; i += 3) {
    const r = rand(b.x + i * 1.7);
    // baldosas rotas
    if (r > 0.9) dot(g, b.x + i, b.y + 1, PAL.roadDark, 3, 2);
    else if (r < 0.06) dot(g, b.x + i, b.y, PAL.road, 2, 1);
  }
  dot(g, b.x, b.y + 6, PAL.void, b.w, 1);
  dot(g, b.x, b.y + 7, PAL.road, b.w, 3);
  dot(g, b.x, b.y + 10, PAL.roadDark, b.w, Math.max(0, b.h - 10));
  for (let i = 0; i < (b.w * b.h) / 90; i++) {
    const [x, y] = [rand(i * 3 + b.x) * (b.w - 6), 12 + rand(i * 7 + b.x) * Math.max(0, b.h - 16)];
    dot(g, b.x + x, b.y + y, rand(i) > 0.5 ? PAL.roadDeep : PAL.road, 2 + rand(i * 5) * 5, 1 + rand(i * 2) * 2);
  }
  for (let x = 14, i = 0; x < b.w - 70; i++) {
    const r = (n: number) => rand(i * 7.3 + n + b.x);
    BURIED[Math.floor(r(1) * BURIED.length)](g, Math.round(b.x + x), Math.round(b.y + 17 + r(2) * 12), r);
    x += 70 + r(3) * 110;
  }
}

/** Lo que hay debajo de la calle. */
const BURIED: ((g: G, x: number, y: number, r: (n: number) => number) => void)[] = [
  // un caño, con su unión
  (g, x, y, r) => {
    const w = 26 + Math.round(r(4) * 40);
    dot(g, x, y, PAL.void, w, 7);
    dot(g, x, y + 1, PAL.metalDark, w, 5);
    dot(g, x, y + 1, PAL.metal, w, 1);
    dot(g, x + 6 + r(5) * (w - 14), y, PAL.rust, 4, 7);
  },
  // cimientos de ladrillo
  (g, x, y, r) => {
    const w = 20 + Math.round(r(4) * 24);
    for (let j = 0; j < 4; j++) for (let i = (j % 2) * 4; i < w - j * 3; i += 9) { dot(g, x + i, y + j * 4, PAL.void, 9, 5); dot(g, x + i, y + j * 4, PAL.brick, 8, 3); dot(g, x + i, y + j * 4, PAL.brickLight, 7, 1); }
  },
  // un cable que se corta
  (g, x, y, r) => {
    const w = 30 + Math.round(r(4) * 34);
    for (let i = 0; i < w; i++) dot(g, x + i, y + 3 + Math.sin(i * 0.13 + r(5) * 6) * 4, i > w - 5 ? PAL.copper : PAL.void, 1, 2);
  },
  // piedras
  (g, x, y, r) => {
    for (let i = 0; i < 3; i++) { const s = 6 + r(i * 3) * 8; const [px, py] = [x + i * 15 + r(i) * 6, y + r(i * 5) * 9]; dot(g, px, py, PAL.void, s + 2, s * 0.7 + 2); dot(g, px + 1, py + 1, PAL.road, s, s * 0.7); dot(g, px + 1, py + 1, PAL.roadLight, s - 2, 1); }
  },
];

/** Un pedazo de edificio caído, con los hierros afuera. */
function concrete(g: G, b: Block) {
  for (const s of [0, 1]) for (let i = 0; i < 2; i++) {
    const y = b.y + 5 + i * 7;
    if (y < b.y + b.h - 2) dot(g, s ? b.x + b.w : b.x - 4 - i * 2, y, PAL.rust, 4 + i * 2, 1);
  }
  dot(g, b.x, b.y, PAL.void, b.w, b.h);
  dot(g, b.x + 1, b.y + 1, PAL.stoneLight, b.w - 2, b.h - 1);
  dot(g, b.x + 1, b.y + 1, PAL.stoneEdge, b.w - 2, 1);
  dot(g, b.x + 1, b.y + 1, PAL.stoneEdge, 1, b.h - 1);
  dot(g, b.x + b.w - 3, b.y + 2, PAL.stone, 2, b.h - 2);
  for (let i = 0; i < (b.w * b.h) / 46; i++) dot(g, b.x + 2 + rand(i * 3 + b.x) * (b.w - 6), b.y + 3 + rand(i * 5 + b.x) * (b.h - 5), rand(i) > 0.4 ? PAL.stone : PAL.stoneDark, 1 + rand(i * 2) * 3, 1);
  // rajadura
  for (let y = 2, x = b.w * (0.3 + rand(b.x) * 0.4); y < b.h; y++) { x += (rand(y + b.x) - 0.5) * 3; dot(g, b.x + x, b.y + y, PAL.void); }
  for (let x = 10; x < b.w - 8; x += 22) dot(g, b.x + x, b.y + 1, PAL.stone, 1, 3);
}

/** Cascotes: por arriba es parejo, para que pisarlo no moleste. */
function rubble(g: G, b: Block) {
  dot(g, b.x, b.y + 1, PAL.stoneDark, b.w, b.h - 1);
  const tones = [[PAL.stone, PAL.stoneLight], [PAL.room, PAL.roomLight], [PAL.road, PAL.roadLight], [PAL.cobble, PAL.cobbleLight]];
  for (let y = 0; y < b.h; y += 5) for (let x = -2, i = 0; x < b.w; i++) {
    const s = 4 + Math.floor(rand(i * 3 + y + b.x) * 6);
    const [mid, hi] = tones[Math.floor(rand(i * 7 + y * 3 + b.x) * 4)];
    const sx = Math.max(0, x);
    const w = Math.min(s, b.w - sx);
    dot(g, b.x + sx, b.y + y, PAL.void, w, 6);
    dot(g, b.x + sx, b.y + y + 1, mid, w - 1, 4);
    dot(g, b.x + sx, b.y + y + 1, hi, w - 1, 1);
    x += s;
  }
  if (b.w > 18) dot(g, b.x + 4 + rand(b.x) * (b.w - 14), b.y - 3, PAL.rust, 1, 4);
}

function wall(g: G, b: Block) {
  dot(g, b.x, b.y, PAL.void, b.w, b.h);
  dot(g, b.x + 1, b.y, PAL.room, b.w - 2, b.h);
  for (let y = 0; y < b.h; y += 5) {
    dot(g, b.x + 1, b.y + y + 4, PAL.roomDark, b.w - 2, 1);
    for (let x = (y / 5) % 2 ? 0 : 4; x < b.w - 2; x += 9) dot(g, b.x + 1 + x, b.y + y, PAL.roomDark, 1, 4);
    if (rand(y + b.x) > 0.6) dot(g, b.x + 2 + rand(y * 3) * Math.max(0, b.w - 9), b.y + y, PAL.roomLight, 6, 3);
  }
  dot(g, b.x + 1, b.y, PAL.roomLight, 1, b.h);
}

/** Bolsas de arena, chapas y una puerta vieja, con la marca del 207. */
function barricade(g: G, b: Block) {
  const rows = Math.ceil(b.h / 6);
  for (let j = rows - 1; j >= 0; j--) for (let x = j % 2 ? 4 : 0; x < b.w - 4; x += 10) {
    const y = b.y + b.h - (rows - j) * 6;
    const w = Math.min(11, b.w - x);
    dot(g, b.x + x, y, PAL.void, w, 7);
    dot(g, b.x + x + 1, y + 1, PAL.creamDark, w - 2, 5);
    dot(g, b.x + x + 1, y + 1, PAL.cream, w - 3, 1);
    dot(g, b.x + x + 1, y + 5, PAL.woodDark, w - 2, 1);
    dot(g, b.x + x + w / 2, y + 2, PAL.woodDark, 1, 2);
  }
  dot(g, b.x + b.w * 0.3, b.y + 3, PAL.line, 4, 2);
}

/** Las gradas de la plaza: piedra clara, con el borde gastado. */
function steps(g: G, b: Block) {
  dot(g, b.x, b.y, PAL.void, b.w, b.h);
  dot(g, b.x + 1, b.y + 1, PAL.creamDark, b.w - 2, b.h - 1);
  dot(g, b.x + 1, b.y + 1, PAL.cream, b.w - 2, 2);
  dot(g, b.x + b.w - 3, b.y + 3, PAL.stoneLight, 2, b.h - 3);
  for (let x = 11; x < b.w - 4; x += 19) dot(g, b.x + x, b.y + 1, PAL.stoneLight, 1, b.h - 1);
  for (let i = 0; i < b.w / 9; i++) dot(g, b.x + 2 + rand(i * 3 + b.x) * (b.w - 8), b.y + 3 + rand(i * 5 + b.x) * Math.max(0, b.h - 5), PAL.stoneLight, 1 + rand(i) * 4, 1);
  for (let i = 0; i < b.w / 30; i++) dot(g, b.x + rand(i * 7 + b.x) * (b.w - 5), b.y, PAL.void, 2 + rand(i) * 4, 2);
}

/** La plataforma del montacargas se dibuja aparte: se mueve y se parte. */
const apart = () => undefined;
const BLOCKS: Record<Block["made"], (g: G, b: Block) => void> = {
  street, concrete, rubble, wall, barricade, steps, deck: paintDeck, hull: paintHullFloor, ceiling: paintCeiling, lift: apart,
  platform: paintPlatform, track: paintTrack, vault: paintVault, tiles: paintTiles, car: paintCar, bulkhead: paintBulkhead,
  stone: paintStone, arch: paintArch, pier: paintPier, plate: paintPlate, plant: paintPlant, machine: paintMachine,
};
export const paintBlock = (g: G, b: Block) => BLOCKS[b.made](g, b);

export function paintLedge(g: G, l: Ledge) {
  if (l.made === "none") return;
  // la pasarela también: se corta
  if (l.made === "grate") return;
  if (l.made === "grille") return paintGrille(g, l);
  if (l.made === "duct") return paintDuct(g, l);
  if (l.made === "mezz") return paintPlate(g, { ...l, h: 9, made: "plate" });
  if (l.made === "girder") return paintGirder(g, l.x, l.y, l.w);
  if (l.made === "plank") {
    dot(g, l.x - 1, l.y - 1, PAL.void, l.w + 2, 6);
    dot(g, l.x, l.y, PAL.wood, l.w, 4);
    dot(g, l.x, l.y, PAL.woodLight, l.w, 1);
    for (let x = 0; x < l.w; x += 17) dot(g, l.x + x, l.y, PAL.woodDark, 1, 4);
    for (const x of [5, l.w - 7]) { dot(g, l.x + x - 1, l.y + 5, PAL.void, 4, 26); dot(g, l.x + x, l.y + 5, PAL.metalDark, 2, 26); }
    return;
  }
  if (l.made === "balcony") {
    dot(g, l.x - 1, l.y - 1, PAL.void, l.w + 2, 7);
    dot(g, l.x, l.y, PAL.creamDark, l.w, 5);
    dot(g, l.x, l.y, PAL.cream, l.w, 1);
    for (const s of [3, l.w - 9]) for (let i = 0; i < 6; i++) dot(g, l.x + s + i, l.y + 6 + (s === 3 ? i : 5 - i), PAL.metalDark, 2, 1);
    dot(g, l.x, l.y - 9, PAL.metalDark, l.w, 1);
    for (let x = 0; x < l.w; x += 5) dot(g, l.x + x, l.y - 8, PAL.metalDark, 1, 8);
    return;
  }
  // entrepiso: parquet arriba y los hierros abajo
  dot(g, l.x - 1, l.y - 1, PAL.void, l.w + 2, 9);
  dot(g, l.x, l.y, PAL.wood, l.w, 2);
  dot(g, l.x, l.y, PAL.woodLight, l.w, 1);
  dot(g, l.x, l.y + 2, PAL.stone, l.w, 5);
  for (let x = 0; x < l.w; x += 9) dot(g, l.x + x, l.y + 1, PAL.woodDark, 1, 1);
  for (let x = 4; x < l.w; x += 20) dot(g, l.x + x, l.y + 3, PAL.stoneDark, 12, 3);
  for (const s of [-5, l.w]) { dot(g, l.x + s, l.y + 3, PAL.rust, 5, 1); dot(g, l.x + s, l.y + 6, PAL.rust, 4, 1); }
}

// ---------- cosas de la calle ----------

/** El camión del 207. Hasta acá llegó. */
const truck = () => forge(92, 42, (g) => {
  // la caja, con la lona rota
  box(g, 1, 6, 58, 24, CLOTH, 0);
  for (let i = 0; i < 5; i++) { dot(g, 6 + i * 12, 6, PAL.canvasDark, 1, 22); dot(g, 7 + i * 12, 7, PAL.canvasLight, 1, 20); }
  for (let i = 0; i < 20; i++) g.clearRect(32 + i, 0, 1, 7 + Math.round(Math.sin(i * 0.5) * 2 + (i > 6 && i < 15 ? 7 : 2)));
  for (const x of [32, 44, 52]) dot(g, x, 5, PAL.metalDark, 1, 13);
  dot(g, 30, 5, PAL.metalDark, 24, 1);
  box(g, 0, 28, 62, 6, OLIVE, 0.05);
  // la cabina
  box(g, 61, 10, 22, 24, OLIVE, 0.06);
  box(g, 80, 19, 12, 15, OLIVE, 0.06);
  box(g, 65, 13, 13, 9, [PAL.night, PAL.night, PAL.void], 0);
  for (let i = 0; i < 7; i++) dot(g, 66 + i, 14 + i, PAL.hullLight);
  dot(g, 72, 16, PAL.hullEdge, 2, 1);
  dot(g, 88, 22, PAL.emberHot, 3, 3);
  dot(g, 82, 23, PAL.void, 5, 1);
  dot(g, 82, 26, PAL.void, 5, 1);
  dot(g, 65, 24, PAL.void, 15, 7);
  drawText(g, "207", 67, 25, PAL.line);
  for (const [x, r] of [[14, 6], [47, 6], [76, 6]]) { disc(g, x, 35, r, [PAL.roadLight, "#17151f", PAL.void]); disc(g, x, 35, 2, STEEL); }
  dot(g, 7, 40, PAL.void, 15, 2);
  shots(g, [[20, 31], [33, 30], [64, 31], [70, 12], [83, 29]]);
});

const HELMET = ["...HHhh....", "..HHhhhhd..", ".HHhyyyhhd.", ".HhhhhhhdD.", "DdddddddddD"];
/** Un casco sobre un rifle clavado: hay uno por cada uno que no siguió. */
const grave = () => forge(15, 27, (g) => {
  dot(g, 6, 4, PAL.void, 3, 23);
  dot(g, 7, 5, PAL.metalDark, 1, 12);
  dot(g, 5, 17, PAL.void, 5, 7);
  dot(g, 6, 18, PAL.woodDark, 3, 5);
  dot(g, 7, 18, PAL.wood, 1, 5);
  const s = bake(HELMET, { H: PAL.metalLight, h: PAL.metal, d: PAL.metalDark, D: PAL.stoneDark, y: PAL.line });
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { g.globalCompositeOperation = "source-over"; const dark = bake(HELMET.map((r) => r.replace(/[^.]/g, "k")), { k: PAL.void }); g.drawImage(dark.right, 2 + a, 2 + b); }
  g.drawImage(s.right, 2, 2);
  // las chapas de identidad
  dot(g, 9, 9, PAL.metal, 1, 4);
  dot(g, 9, 13, PAL.metalLight, 2, 2);
  dot(g, 2, 26, PAL.stoneDark, 11, 1);
});

/** La bandera del escuadrón, en un fierro. */
const flag = () => forge(20, 40, (g) => {
  bar(g, 3, 2, 3, 38, 1, IRON);
  for (let i = 0; i < 14; i++) {
    const y = 3 + Math.round(Math.sin(i * 0.55) * 1.4);
    const h = 11 - (i > 10 ? Math.floor(rand(i * 3) * 4) : 0);
    dot(g, 5 + i, y - 1, PAL.void, 1, h + 2);
    dot(g, 5 + i, y, i % 5 === 4 ? PAL.lineDark : PAL.line, 1, h);
  }
  drawText(g, "207", 7, 6, PAL.roomDark);
});

const HAT = [".....k..........", "....kak.........", "...kkkkkkkkk....", "..kAAAAAABCDk...", "..kAvvvvvvvCk...", "..kBvvvvvvvCk...", "..kBvvvvvvvDk...", "..kCCCCDDDDDk...", "...kkkkkkkkk....", "...kkBCCCCDkk...", "..kBkBCqqCkCDk..", ".kBCkBCqqCkCDk..", ".kCDkkCCCCDkkCk.", ".kCk.kkkkkkk.kk.", ".kkkBCkkkBCkkCk.", "..kBCCDkBCCDkkk.", "..kkkkkkkkkkkk.."];
/** Uno de ellos, sentado contra algo y sin luz en el ojo. */
const fallenBot = () => bake(HAT, { k: PAL.void, a: PAL.ashDark, A: PAL.hullEdge, B: PAL.hullLight, C: PAL.hull, D: PAL.hullDark, v: PAL.night, q: PAL.roseDark });

/** La bajada al subte: escalera, baranda y el cartel que todavía anda. */
const subway = () => forge(86, 58, (g) => {
  dot(g, 8, 30, PAL.void, 70, 28);
  dot(g, 10, 32, PAL.tileVoid, 66, 26);
  for (let i = 0; i < 9; i++) { dot(g, 14 + i * 6, 32 + i * 3, PAL.tileLight, 62 - i * 6, 1); dot(g, 14 + i * 6, 33 + i * 3, PAL.tileDark, 62 - i * 6, 2); }
  for (const x of [4, 76]) { box(g, x, 24, 6, 34, IRON, 0.08); disc(g, x + 2, 21, 3, [PAL.gold, PAL.line, PAL.lineDark]); }
  dot(g, 8, 30, PAL.metal, 70, 1);
  for (let x = 12; x < 76; x += 6) dot(g, x, 31, PAL.metalDark, 1, 27);
  box(g, 22, 2, 42, 15, [PAL.stripe, PAL.tile, PAL.tileDark], 0.03);
  dot(g, 24, 13, PAL.line, 38, 2);
  drawText(g, "SUBTE", 33, 6, PAL.glaze);
  for (const x of [26, 59]) dot(g, x, 17, PAL.metalDark, 2, 14);
});

/** Una columna de la plaza, partida. */
const column = () => forge(22, 40, (g) => {
  box(g, 1, 33, 20, 7, [PAL.cream, PAL.creamDark, PAL.stone], 0);
  for (let y = 4; y < 34; y++) {
    const cut = y < 9 ? Math.floor(rand(y * 3) * 5) : 0;
    dot(g, 4 + cut, y, PAL.void, 14 - cut, 1);
    dot(g, 5 + cut, y, PAL.creamDark, 12 - cut, 1);
    dot(g, 6 + cut, y, PAL.cream, 2, 1);
    for (const x of [10, 14]) dot(g, x, y, PAL.stone);
  }
  shots(g, [[9, 18], [13, 26]]);
});

const OWN: Partial<Record<DecorKind, () => Sprite>> = { truck, grave, flag, fallenBot, subway, column };
const ready = new Map<DecorKind, Sprite>();
export function decorArt(kind: DecorKind): Sprite {
  let s = ready.get(kind);
  if (!s) ready.set(kind, (s = OWN[kind] ? OWN[kind]!() : isCity(kind) ? cityArt(kind) : isShip(kind) ? shipArt(kind) : isSubwayThing(kind) ? subwayThing(kind) : isSewerThing(kind) ? sewerThing(kind) : isFactoryThing(kind) ? factoryThing(kind) : avenueArt(kind as Parameters<typeof avenueArt>[0])));
  return s;
}
/** `x` es el centro e `y`, el piso. */
export function paintDecor(g: G, d: Decor) {
  const s = decorArt(d.kind);
  g.drawImage(d.flip ? s.left : s.right, Math.round(d.x - s.w / 2), Math.round(d.y - s.h + 1));
}
