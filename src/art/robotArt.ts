import { bake, outlined, turned, type ColorMap, type Sprite } from "@/core/pixelArt";
import { NEON, PAL } from "@/core/palette";

/**
 * Los robots de la ciudad aérea, nuevos de fábrica. Caja de metal con la luz arriba a la izquierda, pantalla negra con un
 * ojo y antena, como todas las máquinas de Iluminary. El rosa es lo que lastima.
 */

const HULL: ColorMap = {
  k: PAL.void, A: PAL.hullEdge, B: PAL.hullLight, C: PAL.hull, D: PAL.hullDark, v: PAL.void,
  p: PAL.rose, q: PAL.roseDark, w: NEON.rose[3], x: PAL.metalDark, X: PAL.metal, Y: PAL.line, n: PAL.roomDark,
};
/** Las patas de atrás, un tono más abajo. */
const BEHIND: ColorMap = { ...HULL, A: PAL.hull, B: PAL.hullDark, C: PAL.hullDark, D: PAL.hullDeep, X: PAL.metalDark };

const lay = (w: number, h: number, parts: { rows: string[]; x: number; y: number; dark?: boolean }[]) => {
  const grid = Array.from({ length: h }, () => Array<string>(w).fill("."));
  for (const part of parts) part.rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (c !== "." && grid[part.y + j]?.[part.x + i] !== undefined) grid[part.y + j][part.x + i] = part.dark ? (DARK_KEY[c] ?? c) : c;
  }));
  return outlined(grid.map((r) => r.join("")));
};
const DARK_KEY: Record<string, string> = { A: "1", B: "2", C: "2", D: "3", X: "x", x: "3" };
const PAINT: ColorMap = { ...HULL, 1: BEHIND.A, 2: BEHIND.B, 3: BEHIND.D };

// ---------- guardia ----------

const HEAD = [
  "....p......",
  "....x......",
  ".AAAAAAAA..",
  "ABBBBBBBBC.",
  "BvvvvvvvvC.",
  "BvvvvvwppC.",
  "BvvvvvpppC.",
  "BCCCCCCCCD.",
  ".CDDDDDDD..",
];
const CHEST = [
  "...xXXXx....",
  "AABBBBBBBCC.",
  "ABBBBBBBCCCD",
  "ABBCqppqCCDD",
  ".BCCqqqqCCD.",
  ".BCCCCCCCDD.",
  "..CDDDDDDD..",
];
/** Una pata en cada momento del paso. */
const LEG = [
  ["..xX....", "..ABC...", "...ABC..", "...BCD..", "....XX..", "...ABBB.", "...CDDDD"],
  ["..xX....", "..ABC...", "..ABC...", "..BCD...", "...XX...", "..ABBB..", "..CDDDD."],
  ["..xX....", ".ABC....", "ABC.....", "BCD.....", ".XX.....", "ABBB....", "CDDDD..."],
  ["..xX....", "..ABC...", "..ABCC..", "...XBCD.", "..ABBB..", "..CDDDD.", "........"],
];

const cache = new Map<string, Sprite>();
const keep = (key: string, make: () => Sprite) => {
  let s = cache.get(key);
  if (!s) cache.set(key, (s = make()));
  return s;
};

/** `step`: 0 a 3 caminando, o -1 quieto. Mide 18 por 25, con el centro de los pies en 8. */
export const guardBody = (step: number): Sprite => keep(`guard${step}`, () => {
  const near = step < 0 ? 1 : step;
  const far = step < 0 ? 1 : (step + 2) % 4;
  const bob = step === 1 || step === 3 ? 1 : 0;
  return bake(lay(16, 23, [
    { rows: LEG[far], x: step < 0 ? 6 : 5, y: 16, dark: true },
    { rows: LEG[near], x: step < 0 ? 2 : 3, y: 16 },
    { rows: CHEST, x: 1, y: 9 + bob },
    { rows: HEAD, x: 2, y: 0 + bob },
  ]), PAINT);
});
export const GUARD_ANCHOR = { x: 8, y: 24 };

const CANNON = ["ABBBBBx....", "BCCCCCxXXXA", "BCppCCxXXXX", ".CDDDDx...."];
export const CANNON_STEPS = 24;
export type Turned = { img: HTMLCanvasElement; px: number; py: number };
const cannons = new Map<string, Turned>();
/** El brazo que dispara, girado de a pasos. `hot`: está por tirar. */
export function cannonArt(step: number, flip: boolean, hot: boolean): Turned {
  const key = `${step}:${flip}:${hot}`;
  let out = cannons.get(key);
  if (!out) {
    const rows = flip ? [...CANNON].reverse() : CANNON;
    const turn = turned(rows, 1, flip ? 2 : 1, (step / CANNON_STEPS) * Math.PI * 2);
    const art = bake(outlined(turn.rows), hot ? { ...PAINT, A: PAL.rose, X: PAL.rose, p: PAL.bone } : PAINT);
    cannons.set(key, (out = { img: art.right, px: turn.px + 1, py: turn.py + 1 }));
  }
  return out;
}

/** La placa del escudero. `raised`: levantada; si no, caída a un costado. */
const PLATE = ["AAAA.", "ABBCC", "ABCCD", "ABppD", "ABppD", "ABCCD", "ABCCD", "YnYnY", "nYnYn", "ABCCD", "ABCCD", "ABCCD", "ABppD", "ABppD", "ABCCD", "ABCCD", "ABCDD", "BCDDD", ".DDD."];
export const plateArt = (hurt: boolean) => keep(`plate${hurt}`, () => bake(outlined(PLATE), hurt ? { ...PAINT, A: PAL.bone, B: PAL.hullEdge, C: PAL.hullLight } : PAINT));

// ---------- torreta ----------

/** Cuelga del techo: la placa arriba y la cúpula con el ojo. */
const TURRET = [
  "AAAAAAAAAAAAA",
  "BCCCCCCCCCCCD",
  "..xXXXXXXXx..",
  "...ABBBBBC...",
  "..ABBBBBBCC..",
  "..ABvvvvvCC..",
  "..BBvppwvCD..",
  "..BBvpppvCD..",
  "..BCvvvvvCD..",
  "...BCCCCCD...",
  "....CDDDD....",
];
export const turretArt = (off: boolean) => keep(`turret${off}`, () => bake(outlined(TURRET), off ? { ...PAINT, p: PAL.night, w: PAL.night } : PAINT));

// ---------- voladores ----------

const DRONE = [
  "....kXk.....kXk....",
  "....kXk.....kXk....",
  "...AAAAAAAAAAAAA...",
  "..ABBBBBBBBBBBBBC..",
  "..BvvvvvvvvvvvvvC..",
  "..BvvvvvvvvwwppvC..",
  "..BvvvvvvvvppppvC..",
  "..BCCCCCCCCCCCCCD..",
  "...CDDqppppqDDDD...",
  "......xXXXXx.......",
  ".......xXXx........",
];
const DRONE_ROTOR = [["XXXXXXXXX.XXXXXXXXX"], ["..xxxxx.....xxxxx.."]];
export const droneArt = (frame: number): Sprite => keep(`drone${frame & 1}`, () => bake(lay(19, 12, [{ rows: DRONE, x: 0, y: 1 }, { rows: DRONE_ROTOR[frame & 1], x: 0, y: 0 }]), PAINT));

const HAULER = [
  "....kXk.............kXk....",
  "....kXk.............kXk....",
  "..AAAAAAAAAAAAAAAAAAAAAAA..",
  ".ABBBBBBBBBBBBBBBBBBBBBBBC.",
  ".BBBYnYnYnYnBBBBBvvvvvvvCC.",
  ".BBBnYnYnYnYBBBBBvvvwppvCD.",
  ".BBBBBBBBBBBBBBBBvvvpppvCD.",
  ".BCCCCCCCCCCCCCCCCCCCCCCDD.",
  "..CDDDDDDDDDDDDDDDDDDDDDD..",
  ".....xXXx.........xXXx.....",
];
const HAUL_ROTOR = [["XXXXXXXXXXX.....XXXXXXXXXXX"], ["...xxxxx...........xxxxx..."]];
export const haulerArt = (frame: number): Sprite => keep(`hauler${frame & 1}`, () => bake(lay(27, 11, [{ rows: HAULER, x: 0, y: 1 }, { rows: HAUL_ROTOR[frame & 1], x: 0, y: 0 }]), PAINT));

// ---------- la mina que corre ----------

const MINE = [
  ".......p.......",
  ".......x.......",
  "....YnYnYnY....",
  "...nYnYnYnYn...",
  "..AABBBBBBBCC..",
  ".ABvvvvvvvvBCC.",
  ".BBvvvvvwppBCD.",
  ".BCvvvvvpppCCD.",
  "..CDDDDDDDDDD..",
];
const MINE_LEGS = [["..xX...xX...xX.", ".xX...xX.....xX"], ["...xX...xX.xX..", "...xX..xX...xX."]];
export const mineArt = (frame: number, hot: boolean): Sprite => keep(`mine${frame & 1}${hot}`, () => bake(lay(15, 11, [{ rows: MINE, x: 0, y: 0 }, { rows: MINE_LEGS[frame & 1], x: 0, y: 9 }]), hot ? { ...PAINT, Y: PAL.rose, v: PAL.roseDark, p: PAL.bone } : PAINT));

/** Silueta blanca para el instante del golpe. */
const whites = new Map<HTMLCanvasElement, HTMLCanvasElement>();
export function flashOf(img: HTMLCanvasElement, make: (w: number, h: number) => HTMLCanvasElement): HTMLCanvasElement {
  let c = whites.get(img);
  if (!c) {
    c = make(img.width, img.height);
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = PAL.bone;
    g.fillRect(0, 0, c.width, c.height);
    whites.set(img, c);
  }
  return c;
}
