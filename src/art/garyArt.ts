import { bake, outlined, turned, type ColorMap, type Sprite } from "@/core/pixelArt";
import { NEON, PAL, type Tint } from "@/core/palette";

/**
 * Gary, por partes. Piernas, torso y cabeza se juntan en una sola figura y recién ahí llevan contorno; el arma
 * va aparte porque gira. Todo mira a la derecha: el otro lado es el espejo.
 */

const COLORS: ColorMap = {
  k: PAL.void,
  // casco
  H: PAL.metalLight, h: PAL.metal, d: PAL.metalDark, D: PAL.stoneDark,
  // el color del 207: la franja del casco y la bufanda
  y: PAL.line, Y: PAL.lineDark,
  // cara
  s: PAL.skin, S: PAL.skinDark, b: PAL.beard, e: PAL.roomDeep,
  // campera y correas
  J: PAL.oliveLight, j: PAL.olive, q: PAL.oliveDark, Q: PAL.oliveDark, u: PAL.canvasDark, c: PAL.canvasDark, m: PAL.metal,
  // pantalón y botas: la pierna de atrás es la oscura
  l: PAL.canvasLight, p: PAL.canvas, P: PAL.canvasDark, o: PAL.woodDark, O: PAL.roomDark,
};

// ---------- cabeza y torso ----------

/** Los ojos no se ven nunca: el ala del casco les hace sombra. */
const HEAD = [
  "...Hhhh...",
  "..HHhhhd..",
  ".HHhyyhhd.",
  ".Hhhhhhdd.",
  "DdddddddDD",
  "..beeeeee.",
  "..bbSsssSs",
  "..bbbbbbb.",
  "...bbbbb..",
];
const TORSO = [
  "...YyyyyyyY..",
  "..YyyyyyyyyY.",
  "..JJjjuujjqq",
  ".JJjjjjuujjq",
  ".JJjjjuujjqq",
  ".JjjjuujjjqQ",
  "..jjuujjjqq.",
  "..jjjjjjqq..",
  "..cccmmccc..",
];

// ---------- piernas ----------

/** Una pierna en cada momento del paso. La de atrás es la misma, medio ciclo después. */
const STRIDE = [
  // adelante, apoya el talón
  ["....lppp......", "....lpppp.....", ".....lpppp....", "......lppp....", ".......lppp...", "........ppp...", "........oooo..", "........ooo..."],
  // recibe el peso
  ["....lppp......", "....lpppp.....", ".....lppp.....", "......lpp.....", "......lpp.....", "......ppp.....", "......ooo.....", "......oooo...."],
  // debajo del cuerpo
  ["....lppp......", "....lppp......", ".....lpp......", ".....lpp......", ".....lpp......", ".....ppp......", ".....ooo......", ".....oooo....."],
  // empuja para atrás
  ["....lppp......", "...lpppp......", "..lpppp.......", "..lppp........", ".lppp.........", ".ppp..........", "ooo...........", "oooo.........."],
  // levanta el talón
  ["....lppp......", "....lppp......", "....lppp......", "...lppp.......", "ooppp.........", "oopp..........", "oo............", ".............."],
  // vuelve adelante con la rodilla arriba
  ["....lppp......", "....lppppp....", ".....lppppp...", "........lpp...", ".......lpp....", ".......ooo....", ".......oooo...", ".............."],
];
const LOOSE: Record<string, string[]> = {
  front: ["....lppp......", "....lppp......", ".....lpp......", ".....lppp.....", "......lpp.....", "......ppp.....", "......ooo.....", "......oooo...."],
  back: ["....ppp.......", "...lppp.......", "...lpp........", "...lpp........", "...lpp........", "...ppp........", "...ooo........", "...oooo......."],
  tuck: ["....lppp......", "....lppppp....", ".....lppppp...", "........lppp..", ".......lppp...", ".......oooo...", ".......ooo....", ".............."],
  trail: ["....lppp......", "...lpppp......", "..lppp........", "..lppp........", ".oppp.........", ".ooo..........", ".oo...........", ".............."],
  reach: ["....lppp......", "....lpppp.....", ".....lppp.....", ".....lpp......", "....lpp.......", "....ppp.......", "....ooo.......", "....oooo......"],
  // con la cápsula encima abre las piernas y flexiona
  brace: ["....lppp......", "....lpppp.....", ".....lpppp....", ".......lppp...", "........lpp...", "........ppp...", "........ooo...", "........oooo.."],
  braceBack: ["....ppp.......", "...lppp.......", "..lppp........", "..lpp.........", "..lpp.........", "..ppp.........", "..ooo.........", "..oooo........"],
};
/** Rodilla en tierra. */
const KNEEL = ["...llpppppp...", "..lppppplppp..", ".pppp....lpp..", "ooooo....oooo."];
/** Hecho un bollo, para rodar. Gira entero. */
const BALL = [
  "...yyyy....",
  "..HHhhhYJ..",
  ".HHhhhdjjJ.",
  ".Hhyyhdjjjq",
  ".HhhhddujjQ",
  ".dddddbujqQ",
  ".pbbbbjuqq.",
  ".pplpppuo..",
  "..pppplooo.",
  "...oooooo..",
];

const DARKER: ColorMap = { l: "P", p: "P", o: "O" };
const shade = (rows: string[]) => rows.map((r) => [...r].map((c) => DARKER[c] ?? c).join(""));

export type Stance = "stand" | "brace" | "rise" | "fall" | "kneel" | `run${0 | 1 | 2 | 3 | 4 | 5}`;
/** Cuánto baja el torso en cada momento del paso. */
const BOB = [0, 1, 0, 0, 1, 0];

function legsOf(stance: Stance): { rows: string[][]; drop: number } {
  if (stance === "kneel") return { rows: [KNEEL], drop: 0 };
  if (stance.startsWith("run")) {
    const i = Number(stance[3]);
    return { rows: [shade(STRIDE[(i + 3) % 6]), STRIDE[i]], drop: BOB[i] };
  }
  const pair: Record<string, [string, string]> = { stand: ["back", "front"], brace: ["braceBack", "brace"], rise: ["trail", "tuck"], fall: ["trail", "reach"] };
  const [far, near] = pair[stance];
  return { rows: [shade(LOOSE[far]), LOOSE[near]], drop: 0 };
}

const GRID_W = 22;
/** Centro del cuerpo dentro de la grilla. */
const AXIS = 10;
const GRID_H = 26;

/** Inclinación del cuerpo: 0 derecho, 1 corriendo, 2 con la cápsula a cuestas. Cabeza: -1 mira arriba, 1 abajo. */
export type BodyPose = { stance: Stance; lean: 0 | 1 | 2; look: -1 | 0 | 1 };
export type BodySprite = Sprite & { /** Del centro de los pies al hombro del arma. */ shoulder: { x: number; y: number }; /** Y a la nuca, de donde sale la bufanda. */ nape: { x: number; y: number }; crown: number };

const bodies = new Map<string, BodySprite>();

export function garyBody({ stance, lean, look }: BodyPose): BodySprite {
  const key = `${stance}:${lean}:${look}`;
  const ready = bodies.get(key);
  if (ready) return ready;
  const grid = Array.from({ length: GRID_H }, () => Array<string>(GRID_W).fill("."));
  const put = (rows: string[], x: number, y: number) => rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (c !== "." && grid[y + j]?.[x + i] !== undefined) grid[y + j][x + i] = c;
  }));
  const { rows, drop } = legsOf(stance);
  const legH = rows[0].length;
  rows.forEach((leg) => put(leg, AXIS - 6, GRID_H - legH));
  const hip = GRID_H - legH + drop;
  // agachado el torso pierde dos filas
  const trunk = stance === "kneel" ? TORSO.filter((_, j) => j !== 4 && j !== 7) : TORSO;
  const chest = hip - trunk.length + 1;
  // se inclina de a una fila: la de arriba es la que más se corre
  trunk.forEach((row, j) => put([row], AXIS - 6 + Math.round(((trunk.length - 1 - j) / (trunk.length - 1)) * lean), chest + j));
  const headX = AXIS - 4 + lean + (look < 0 ? -1 : 0);
  const headY = chest - HEAD.length + 1 + (look > 0 ? 1 : 0);
  put(HEAD, headX, headY);
  const sprite = bake(outlined(grid.map((r) => r.join(""))), COLORS);
  const feet = (x: number, y: number) => ({ x: x - AXIS, y: y - GRID_H });
  const out: BodySprite = { ...sprite, shoulder: feet(AXIS - 2 + Math.round(lean * 0.8), chest + 4), nape: feet(AXIS - 4 + lean, chest + 1), crown: headY - GRID_H };
  bodies.set(key, out);
  return out;
}
const balls: Sprite[] = [];
/** La rodada, de a cuartos de vuelta. */
export function garyBall(quarter: number): Sprite {
  const q = ((quarter % 4) + 4) % 4;
  return (balls[q] ??= bake(outlined(turned(BALL, 5, 5, (q * Math.PI) / 2).rows), COLORS));
}
/** Dónde queda el centro de los pies en la imagen: el contorno suma uno por lado. */
export const BODY_ANCHOR = { x: AXIS + 1, y: GRID_H + 1 };

// ---------- armas ----------

export type WeaponId = "pistol" | "rifle";
type WeaponArt = { rows: string[]; /** Casilla de la mano que aprieta el gatillo: ahí gira. */ grip: [number, number]; /** Punta del caño. */ muzzle: [number, number] };

/** Franjas de peligro en las dos: son de la misma marca. */
const WEAPONS: Record<WeaponId, WeaponArt> = {
  pistol: {
    rows: [
      "MMMMMMMm",
      "nYnYmmmm",
      ".gGn....",
      ".gG.....",
    ],
    grip: [1, 2],
    muzzle: [8, 0],
  },
  rifle: {
    rows: [
      ".......mMMm.........",
      "nYn.MMMMMMMMMMMm....",
      "YnYmmmCCCCCmmmmmMMMM",
      "nYnmmmCCCCCmmGg.....",
      ".....gGn.....g......",
      ".....g..............",
    ],
    grip: [5, 4],
    muzzle: [20, 2],
  },
};

const WEAPON_COLORS = (cell: string): ColorMap => ({ k: PAL.void, M: PAL.metalLight, m: PAL.metalDark, n: PAL.roomDark, Y: PAL.line, g: PAL.canvasDark, G: PAL.canvasLight, C: cell });

/** Cada cuántos grados se dibuja un arma girada. */
export const AIM_STEPS = 32;
export type HeldSprite = { img: HTMLCanvasElement; px: number; py: number };
const held = new Map<string, HeldSprite>();

/** El arma apuntando a `step` (de 0 a AIM_STEPS, en sentido del reloj desde la derecha). `flip`: mira a la izquierda. */
export function weaponArt(id: WeaponId, step: number, flip: boolean, tint: Tint, charge: number): HeldSprite {
  const glow = charge <= 0 ? 0 : charge < 0.5 ? 1 : 2;
  const key = `${id}:${step}:${flip}:${id === "rifle" ? `${tint}${glow}` : ""}`;
  const ready = held.get(key);
  if (ready) return ready;
  const { rows, grip } = WEAPONS[id];
  // mirando a la izquierda el arma se da vuelta, así el lomo queda siempre arriba
  const upright = flip ? [...rows].reverse() : rows;
  const py = flip ? rows.length - 1 - grip[1] : grip[1];
  const turn = turned(upright, grip[0], py, (step / AIM_STEPS) * Math.PI * 2);
  const art = bake(outlined(turn.rows), WEAPON_COLORS(NEON[tint][glow]));
  const out = { img: art.right, px: turn.px + 1, py: turn.py + 1 };
  held.set(key, out);
  return out;
}

/** De la mano a la punta del caño, con el arma apuntando a `angle`. */
export function muzzleOf(id: WeaponId, angle: number, flip: boolean): { x: number; y: number } {
  const { grip, muzzle } = WEAPONS[id];
  const dx = muzzle[0] - grip[0];
  const dy = (muzzle[1] + 0.5 - grip[1]) * (flip ? -1 : 1);
  return { x: dx * Math.cos(angle) - dy * Math.sin(angle), y: dx * Math.sin(angle) + dy * Math.cos(angle) };
}
