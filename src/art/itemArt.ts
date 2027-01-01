import { dot, rand, type G } from "@/core/draw";
import { CLOTH, NEON, PAL, type Tint } from "@/core/palette";
import { bake, type Sprite } from "@/core/pixelArt";
import type { RifleMode } from "@/game/arsenal";
import { box, forge } from "@/art/forge";
import { drawFire } from "@/art/fleet";

/** Cajas, botiquines, celdas, balas, núcleos y el fogón de cada refugio. */

let crate: Sprite | null = null;
export const crateArt = () => (crate ??= forge(16, 16, (g) => {
  box(g, 0, 0, 16, 16, [PAL.woodLight, PAL.wood, PAL.woodDark], 0);
  for (const y of [5, 10]) dot(g, 1, y, PAL.woodDark, 14, 1);
  for (let i = 0; i < 12; i++) { dot(g, 2 + i, 2 + i, PAL.void); dot(g, 2 + i, 1 + i, PAL.woodLight); }
  box(g, 0, 0, 4, 16, [PAL.woodLight, PAL.wood, PAL.woodDark], 0);
  box(g, 12, 0, 4, 16, [PAL.woodLight, PAL.wood, PAL.woodDark], 0);
  dot(g, 6, 7, PAL.line, 4, 2);
}));

let medkit: Sprite | null = null;
export const medkitArt = () => (medkit ??= forge(13, 11, (g) => {
  dot(g, 4, 0, PAL.void, 5, 2);
  dot(g, 5, 1, PAL.metal, 3, 1);
  box(g, 0, 2, 13, 9, [PAL.bone, PAL.cream, PAL.creamDark], 0);
  dot(g, 5, 4, PAL.paint, 3, 5);
  dot(g, 4, 5, PAL.paint, 5, 3);
}));

let cell: Sprite | null = null;
/** Una celda: la misma luz de la cápsula, envasada. */
export const cellArt = () => (cell ??= forge(9, 13, (g) => {
  box(g, 2, 0, 5, 3, [PAL.metalLight, PAL.metal, PAL.metalDark], 0);
  box(g, 0, 2, 9, 11, [PAL.metalLight, PAL.metal, PAL.metalDark], 0);
  dot(g, 2, 4, PAL.ember, 5, 7);
  dot(g, 2, 4, PAL.emberHot, 5, 2);
  dot(g, 2, 8, PAL.void, 5, 1);
}));

let ammo: Sprite | null = null;
/** La caja de balas del 207, con las puntas asomando. */
export const ammoArt = () => (ammo ??= forge(15, 12, (g) => {
  for (let i = 0; i < 4; i++) {
    dot(g, 2 + i * 3, 0, PAL.void, 3, 5);
    dot(g, 3 + i * 3, 1, PAL.copper, 1, 1);
    dot(g, 3 + i * 3, 2, PAL.gold, 1, 3);
  }
  box(g, 0, 4, 15, 8, [CLOTH.olive[3], CLOTH.olive[2], CLOTH.olive[1]], 0);
  dot(g, 2, 7, PAL.line, 11, 2);
  for (let i = 0; i < 4; i++) dot(g, 3 + i * 3, 7 + (i % 2), PAL.void, 1, 1);
}));

// ---------- los núcleos ----------

/** Qué hace cada bala, en 5 por 5. El mismo signo va en el núcleo y en el tablero. */
const SIGNS: Record<RifleMode, string[]> = {
  burst: [".....", "w.w.w", "w.w.w", "w.w.w", "....."],
  pierce: ["..w..", "...w.", "wwwww", "...w.", "..w.."],
  spread: ["...w.", ".w..w", "w..w.", ".w..w", "...w."],
  seek: [".www.", "w...w", "w.w.w", "w...w", ".www."],
  blast: ["w.w.w", ".www.", "wwwww", ".www.", "w.w.w"],
  pulse: ["..w..", ".w.w.", "w...w", ".w.w.", "..w.."],
};
const signs = new Map<string, Sprite>();
export function signArt(mode: RifleMode, color: string): HTMLCanvasElement {
  const key = mode + color;
  let out = signs.get(key);
  if (!out) signs.set(key, (out = bake(SIGNS[mode], { w: color })));
  return out.right;
}

const SHELL = ["..AAAAAAA..", ".ABBBBBBBC.", "ABkkkkkkkCD", "ABk.....kCD", "ABk.....kCD", "ABk.....kCD", "ABk.....kCD", "ABk.....kCD", "ABkkkkkkkCD", ".BCCCCCCCD.", "..DDDDDDD.."];
let core: Sprite | null = null;
const coreShell = () => (core ??= bake(SHELL, { A: PAL.hullEdge, B: PAL.hullLight, C: PAL.hull, D: PAL.hullDark, k: PAL.void }));

/** El núcleo de un robot, flotando. `x` es el centro e `y`, el piso. */
export function drawCore(g: G, x: number, y: number, mode: RifleMode, tint: Tint, t: number) {
  const [off, base, light, white] = NEON[tint];
  const top = y - 15 + Math.round(Math.sin(t * 4 + x) * 1.5);
  const beat = Math.sin(t * 7 + x) > 0;
  dot(g, x - 3, top + 3, beat ? base : off, 7, 7);
  g.drawImage(coreShell().right, x - 5, top);
  g.drawImage(signArt(mode, beat ? white : light), x - 2, top + 3);
  // un hilo de luz hasta el piso y chispas que suben: se ve de lejos
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.9 + rand(i * 7 + x)) % 1;
    dot(g, x - 6 + rand(i * 3 + x) * 12, y - 2 - k * 22, k < 0.6 ? light : base, 1, 2);
  }
  dot(g, x - 4, y - 1, base, 9, 1);
}

/** Una bala suelta, de punta o acostada. */
export function drawRound(g: G, x: number, y: number, spin: number) {
  if (Math.floor(spin) % 2) { dot(g, x - 2, y - 2, PAL.goldDark, 5, 2); dot(g, x - 2, y - 2, PAL.gold, 3, 1); dot(g, x + 1, y - 2, PAL.copper, 2, 1); }
  else { dot(g, x - 1, y - 4, PAL.goldDark, 2, 5); dot(g, x - 1, y - 2, PAL.gold, 1, 3); dot(g, x - 1, y - 4, PAL.copper, 1, 2); }
}

/** El refugio del 207: un tacho con fuego y su trapo mostaza. `x` es el centro e `y`, el piso. */
export function drawRefuge(g: G, x: number, y: number, lit: boolean, t: number) {
  dot(g, x + 9, y - 30, PAL.void, 3, 30);
  dot(g, x + 10, y - 29, PAL.metalDark, 1, 29);
  for (let i = 0; i < 9; i++) {
    const wave = Math.round(Math.sin(t * 4 + i * 0.7) * (lit ? 1.3 : 0.4));
    dot(g, x + 11 + i, y - 29 + wave, PAL.void, 1, 9);
    dot(g, x + 11 + i, y - 28 + wave, lit ? PAL.line : PAL.lineDark, 1, 7);
  }
  box(g, Math.round(x) - 7, y - 14, 14, 14, [PAL.rustLight, PAL.rust, PAL.emberDeep], 0.12);
  for (const k of [-10, -5]) dot(g, x - 6, y + k, PAL.emberDeep, 12, 1);
  for (let i = 0; i < 3; i++) dot(g, x - 4 + i * 4, y - 8, lit ? PAL.emberLight : PAL.void, 2, 2);
  if (lit) drawFire(g, x, y - 13, 12, t);
}
