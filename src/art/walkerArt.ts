import { dot, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { Sprite } from "@/core/pixelArt";
import { bar, box, disc, forge, type Metal } from "@/art/forge";

/**
 * La máquina de guerra. En Iluminary se la encuentra vencida sobre sus patas, con pájaros anidando: acá está entera. Se arma
 * con las mismas piezas, y cuando cae queda exactamente en esa postura.
 */

const STEEL: Metal = [PAL.metalLight, PAL.metal, PAL.metalDark];
const DARK: Metal = [PAL.stoneLight, PAL.stone, PAL.stoneDark];
const HAZARD: Metal = [PAL.gold, PAL.line, PAL.lineDark];
const HOLE: Metal = [PAL.night, PAL.night, PAL.void];

/** Del centro del torso a cada cosa. El torso mide 34 por 17. */
export const WALKER = { eye: { x: 9, y: 0 }, hip: { near: -7, far: 9, y: 7 }, shoulder: { x: 15, y: -4 }, top: -18 };
const TORSO = { w: 40, h: 30, cx: 19, cy: 20 };

const torsos = new Map<string, Sprite>();
/** `lid`: 0 tapado, 1 entreabierto, 2 abierto. */
export function walkerTorso(lid: 0 | 1 | 2, worn: number): Sprite {
  const key = `${lid}:${worn}`;
  let s = torsos.get(key);
  if (!s) torsos.set(key, (s = forge(TORSO.w, TORSO.h, (g) => {
    box(g, 2, 12, 34, 17, STEEL, 0.015);
    box(g, 8, 6, 21, 8, STEEL, 0.015);
    box(g, 13, 2, 8, 6, HAZARD, 0);
    for (let i = 0; i < 6; i++) dot(g, 5 + i * 5, 26, PAL.void);
    for (let i = 0; i < 5; i++) dot(g, 5 + i * 3, 15, i % 2 ? PAL.line : PAL.roomDark, 3, 2);
    // los impactos que se le van sumando
    for (const [x, y] of ([[6, 18], [11, 22], [17, 17], [14, 9]] as const).slice(0, worn)) { box(g, x, y, 4 + (x % 3), 3, HOLE, 0); dot(g, x + 1, y + 3, PAL.ember, 2, 1); }
    disc(g, 28, 20, 6, DARK);
    disc(g, 28, 20, 4, lid ? [PAL.rose, PAL.rose, PAL.roseDark] : HOLE);
    if (lid === 2) { dot(g, 26, 18, PAL.bone, 2, 2); dot(g, 29, 21, PAL.roseDark, 2, 2); }
    // los párpados de acero
    const open = lid === 0 ? 0 : lid === 1 ? 2 : 5;
    for (let j = 0; j < 5 - open; j++) { dot(g, 23, 15 + j, j % 2 ? PAL.metalDark : PAL.metal, 11, 1); dot(g, 23, 24 - j, j % 2 ? PAL.metalDark : PAL.metal, 11, 1); }
  })));
  return s;
}
export const TORSO_ANCHOR = { x: TORSO.cx, y: TORSO.cy };

export type Spot = { x: number; y: number };

/** Dónde queda la rodilla, con dos huesos de largo fijo. Dobla hacia atrás. */
function kneeOf(hip: Spot, foot: Spot, thigh: number, shin: number, back: number): Spot {
  const [dx, dy] = [foot.x - hip.x, foot.y - hip.y];
  const d = Math.min(thigh + shin - 0.5, Math.hypot(dx, dy) || 1);
  const a = Math.acos(Math.max(-1, Math.min(1, (thigh * thigh + d * d - shin * shin) / (2 * thigh * d))));
  const base = Math.atan2(dy, dx) + a * back;
  return { x: hip.x + Math.cos(base) * thigh, y: hip.y + Math.sin(base) * thigh };
}

export function drawWalkerLeg(g: G, hip: Spot, foot: Spot, dir: 1 | -1, near: boolean) {
  const metal = near ? STEEL : DARK;
  const thick = near ? 5 : 4;
  const ankle = { x: foot.x - dir * 1, y: foot.y - 6 };
  const knee = kneeOf(hip, ankle, 19, 20, dir);
  bar(g, Math.round(hip.x - thick / 2), Math.round(hip.y), Math.round(knee.x - thick / 2), Math.round(knee.y), thick, metal);
  bar(g, Math.round(knee.x - 2), Math.round(knee.y), Math.round(ankle.x - 2), Math.round(ankle.y), 4, metal);
  disc(g, Math.round(knee.x), Math.round(knee.y), near ? 4 : 3, near ? HAZARD : DARK);
  box(g, Math.round(foot.x - 8), Math.round(foot.y - 5), 16, 6, metal, 0);
}

/** El brazo y el cañón: `aim` es hacia dónde apunta la boca. */
export function drawWalkerGun(g: G, shoulder: Spot, gun: Spot, aim: "side" | "up", dir: 1 | -1, hot: boolean) {
  bar(g, Math.round(shoulder.x - 1), Math.round(shoulder.y), Math.round(gun.x - 1), Math.round(gun.y), 3, STEEL);
  const [x, y] = [Math.round(gun.x), Math.round(gun.y)];
  const mouth = hot ? PAL.rose : PAL.void;
  if (aim === "side") {
    box(g, x - (dir > 0 ? 5 : 11), y - 4, 16, 9, STEEL, 0);
    box(g, x + (dir > 0 ? 9 : -14), y - 2, 6, 5, DARK, 0);
    dot(g, x + (dir > 0 ? 14 : -14), y - 1, mouth, 1, 3);
    for (let i = 0; i < 3; i++) dot(g, x - dir * 2 + dir * i * 4 - (dir > 0 ? 0 : 2), y - 3, i % 2 ? PAL.roomDark : PAL.line, 3, 1);
  } else {
    box(g, x - 4, y - 11, 9, 16, STEEL, 0);
    box(g, x - 2, y - 15, 5, 6, DARK, 0);
    dot(g, x - 1, y - 15, mouth, 3, 1);
  }
}

let wreck: Sprite | null = null;
/** Recién caída: la misma postura en la que aparece en Iluminary, todavía sin óxido ni musgo. */
export const walkerWreck = () => (wreck ??= forge(66, 44, (g) => {
  bar(g, 42, 24, 56, 20, 4, DARK);
  bar(g, 56, 20, 53, 39, 4, DARK);
  box(g, 47, 39, 15, 5, DARK);
  box(g, 14, 13, 34, 17, STEEL, 0.02);
  box(g, 20, 7, 21, 8, STEEL, 0.02);
  box(g, 25, 3, 8, 6, HAZARD, 0);
  disc(g, 38, 21, 6, DARK);
  disc(g, 38, 21, 3, HOLE);
  dot(g, 36, 19, PAL.stoneLight);
  for (const [x, y] of [[18, 18], [23, 24], [29, 17]]) { box(g, x, y, 4 + (x % 3), 3, HOLE, 0); dot(g, x + 1, y + 1, PAL.emberDark, 2, 1); }
  for (let i = 0; i < 6; i++) dot(g, 17 + i * 5, 28, PAL.void);
  bar(g, 46, 17, 60, 30, 3, STEEL);
  box(g, 58, 29, 7, 6, STEEL);
  bar(g, 18, 27, 5, 30, 5, STEEL);
  disc(g, 6, 31, 4, HAZARD);
  bar(g, 5, 32, 10, 39, 4, STEEL);
  box(g, 3, 39, 16, 5, STEEL);
}));
