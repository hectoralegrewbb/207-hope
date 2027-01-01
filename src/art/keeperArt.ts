import { dot, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { Sprite } from "@/core/pixelArt";
import { bar, box, disc, forge, type Metal } from "@/art/forge";

/** El custodio: una esfera blindada que cuelga de un riel, con un ojo y dos garras. Es la que guarda la cápsula. */

const STEEL: Metal = [PAL.hullEdge, PAL.hullLight, PAL.hull];
const DARK: Metal = [PAL.hullLight, PAL.hull, PAL.hullDark];
const IRON: Metal = [PAL.metalLight, PAL.metal, PAL.metalDark];
const HOLE: Metal = [PAL.night, PAL.night, PAL.void];

/** Medio ancho del cuerpo, y dónde salen los brazos desde el centro. */
export const KEEPER = { r: 19, shoulder: { x: 16, y: 5 } };
const SIZE = { w: 50, h: 48, cx: 25, cy: 24 };
export const KEEPER_ANCHOR = { x: SIZE.cx, y: SIZE.cy };

const cache = new Map<string, Sprite>();
/** `lid`: 0 cerrado, 1 entreabierto, 2 abierto. `worn`: golpes que lleva, de 0 a 4. */
export function keeperBody(lid: 0 | 1 | 2, worn: number): Sprite {
  const key = `${lid}:${worn}`;
  let s = cache.get(key);
  if (!s) cache.set(key, (s = forge(SIZE.w, SIZE.h, (g) => {
    const { cx, cy } = SIZE;
    disc(g, cx, cy, KEEPER.r, STEEL);
    // las placas: dos gajos y una faja
    for (const d of [-1, 1]) for (let j = -15; j <= 15; j++) dot(g, cx + d * (9 + Math.round(Math.sqrt(Math.max(0, 240 - j * j)) * 0.28)), cy + j, PAL.hullDark);
    dot(g, cx - 18, cy - 9, PAL.void, 37, 1);
    dot(g, cx - 18, cy + 10, PAL.void, 37, 1);
    for (let i = 0; i < 6; i++) dot(g, cx - 15 + i * 6, cy + 13, i % 2 ? PAL.line : PAL.roomDark, 4, 2);
    box(g, cx - 9, cy - 22, 18, 7, DARK, 0);
    for (const x of [-13, 10]) dot(g, cx + x, cy - 13, PAL.hullEdge, 3, 1);
    for (const [x, y] of ([[-13, -5], [8, 9], [-8, 12], [11, -12]] as const).slice(0, worn)) { box(g, cx + x, cy + y, 6, 4, HOLE, 0); dot(g, cx + x + 1, cy + y + 2, PAL.ember, 3, 1); }
    // el ojo, con sus párpados
    disc(g, cx, cy, 9, IRON);
    disc(g, cx, cy, 7, lid ? [PAL.rose, PAL.rose, PAL.roseDark] : HOLE);
    if (lid === 2) { disc(g, cx, cy, 3, [PAL.bone, PAL.bone, PAL.rose]); dot(g, cx - 4, cy - 4, PAL.bone, 2, 2); }
    const open = [0, 3, 8][lid];
    for (let j = 0; j < 8 - open; j++) for (const y of [cy - 8 + j, cy + 8 - j]) dot(g, cx - 7, y, j % 3 ? PAL.hullLight : PAL.hullEdge, 15, 1);
  })));
  return s;
}

/** La columna que lo sostiene, hasta arriba de la pantalla. */
export function drawKeeperTrunk(g: G, x: number, y: number) {
  let top = y;
  for (const [w, h] of [[12, 30], [9, 46], [6, 400]] as const) {
    const from = Math.max(-4, top - h);
    dot(g, x - w / 2 - 1, from, PAL.void, w + 2, top - from);
    dot(g, x - w / 2, from, PAL.hull, w, top - from);
    dot(g, x - w / 2, from, PAL.hullLight, 2, top - from);
    dot(g, x + w / 2 - 2, from, PAL.hullDark, 2, top - from);
    dot(g, x - w / 2 - 2, from, PAL.hullEdge, w + 4, 2);
    for (let j = top - 7; j > from + 3; j -= 9) dot(g, x - w / 2 + 2, j, PAL.hullDark, w - 4, 1);
    if (from <= -4) return;
    top = from;
  }
}

/** Una garra: brazo en dos tramos y tres dedos. `shut`: juntos, para pegar. */
export function drawKeeperClaw(g: G, from: { x: number; y: number }, to: { x: number; y: number }, side: 1 | -1, shut: boolean, hot: boolean) {
  const elbow = { x: (from.x + to.x) / 2 + side * 11, y: (from.y + to.y) / 2 - 4 };
  const r = (v: number) => Math.round(v);
  bar(g, r(from.x - 2), r(from.y), r(elbow.x - 2), r(elbow.y), 4, DARK);
  bar(g, r(elbow.x - 2), r(elbow.y), r(to.x - 2), r(to.y - 5), 4, STEEL);
  disc(g, r(elbow.x), r(elbow.y), 3, [PAL.gold, PAL.line, PAL.lineDark]);
  box(g, r(to.x - 5), r(to.y - 8), 10, 5, IRON, 0);
  const spread = shut ? 2 : 6;
  for (const d of [-1, 0, 1]) bar(g, r(to.x + d * 3 - 1), r(to.y - 4), r(to.x + d * spread - 1), r(to.y + 3), 2, IRON);
  dot(g, to.x - 1, to.y - 7, hot ? PAL.rose : PAL.roseDark, 3, 2);
}

/** Lo que queda en el piso. */
export const keeperWreck = (): Sprite => {
  let s = cache.get("resto");
  if (!s) cache.set("resto", (s = forge(74, 44, (g) => {
    bar(g, 12, 34, 24, 26, 4, DARK);
    bar(g, 4, 40, 12, 34, 4, STEEL);
    disc(g, 12, 34, 3, [PAL.gold, PAL.line, PAL.lineDark]);
    disc(g, 38, 24, KEEPER.r, STEEL);
    for (let j = 0; j < 9; j++) g.clearRect(44 + j, 4 + Math.round(j * 0.9), 16, 1);
    for (let i = 0; i < 12; i++) dot(g, 43 + i * 0.9, 5 + i, i % 3 ? PAL.void : PAL.ember, 3, 1);
    dot(g, 20, 34, PAL.void, 37, 1);
    disc(g, 35, 25, 8, IRON);
    disc(g, 35, 25, 6, HOLE);
    dot(g, 32, 22, PAL.stoneLight, 2, 1);
    for (let i = 0; i < 6; i++) dot(g, 24 + i * 5, 37, i % 2 ? PAL.line : PAL.roomDark, 3, 2);
    bar(g, 52, 32, 66, 38, 4, STEEL);
    box(g, 62, 37, 10, 5, IRON, 0);
    // los cables que se cortaron
    for (const [x, h] of [[32, 7], [37, 11], [42, 6]]) for (let j = 0; j < h; j++) dot(g, x + Math.round(Math.sin(j * 0.7) * 1.4), 8 - j, j > h - 3 ? PAL.copper : PAL.void);
  })));
  return s;
};
