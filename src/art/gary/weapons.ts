import type { Inks, Ramp, Vec } from "@/core/clay";
import { CLOTH, NEON, PAL, type Tint } from "@/core/palette";
import { bake, outlined, turned, type Pivoted, type Sprite } from "@/core/pixelArt";

/** Las dos armas de la marca Danger: franjas de peligro en la culata. Apuntan a la derecha. */

export type WeaponId = "pistol" | "rifle";
type Cell = readonly [x: number, y: number];
type WeaponArt = { rows: readonly string[]; /** La mano del gatillo: ahí gira. */ grip: Cell; /** La otra mano. */ fore: Cell; /** La punta del caño. */ muzzle: Cell };

const WEAPONS: Record<WeaponId, WeaponArt> = {
  pistol: {
    rows: [
      "..HHHHHHHh",
      ".yzyhhhhhd",
      ".zyzdhhd..",
      "..gGd.....",
      "..gG......",
    ],
    grip: [3, 3], fore: [4, 4], muzzle: [10, 1],
  },
  rifle: {
    rows: [
      ".........LHHh.........",
      "yzy...HHHHHHHHHh......",
      "zyzhhhhCcccChhhhHHHHHL",
      "yzyhhhdCcccCddddhhhhhd",
      "zyd..dgGddddd.gG......",
      "......gG......g.......",
    ],
    grip: [7, 5], fore: [14, 4], muzzle: [22, 2],
  },
};

/** Cuántas posiciones entre apuntar para arriba y para abajo. */
const STEPS_PER_TURN = 40;
export const weaponStep = (angle: number) => Math.round((angle / (Math.PI * 2)) * STEPS_PER_TURN);

const turns = new Map<string, Pivoted>();
/** El arma girada en `angle`: las filas y dónde quedó la empuñadura. */
export function weaponAt(id: WeaponId, angle: number): Pivoted {
  const step = weaponStep(angle);
  const key = `${id}:${step}`;
  let out = turns.get(key);
  if (!out) {
    const { rows, grip } = WEAPONS[id];
    out = step === 0 ? { rows: [...rows], px: grip[0], py: grip[1] } : turned([...rows], grip[0], grip[1], (step / STEPS_PER_TURN) * Math.PI * 2);
    turns.set(key, out);
  }
  return out;
}

/** De la empuñadura a otro punto del arma, con el arma girada. */
function offset(id: WeaponId, to: "fore" | "muzzle", angle: number): Vec {
  const { grip, [to]: cell } = WEAPONS[id];
  const [dx, dy, c, s] = [cell[0] - grip[0], cell[1] - grip[1], Math.cos(angle), Math.sin(angle)];
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}
export const toMuzzle = (id: WeaponId, angle: number) => offset(id, "muzzle", angle);
export const toFore = (id: WeaponId, angle: number) => offset(id, "fore", angle);

/** La punta del caño apuntando: el centro del arco y cuánto se estira hacia cada lado, desde los pies. `low`: agachado. */
const ARC: Record<WeaponId, { x: number; y: number; low: number; side: number; up: number; down: number }> = {
  pistol: { x: 6, y: -17, low: -8, side: 10, up: 18, down: 13 },
  rifle: { x: 6, y: -16, low: -8, side: 13, up: 21, down: 17 },
};
/** Mirando a la derecha. La usan el tiro y el dibujo: salen siempre del mismo lugar. */
export function tipOf(id: WeaponId, angle: number, low: boolean): Vec {
  const m = ARC[id];
  const sin = Math.sin(angle);
  return { x: m.x + Math.cos(angle) * m.side, y: (low ? m.low : m.y) + sin * (sin < 0 ? m.up : m.down) };
}

const cellRamp = ([off, base, light, white]: readonly string[]): Ramp => [off, off, base, light, white];
const inks = new Map<string, Inks>();
/** Con qué se pinta: la ventana del rifle lleva el color de la bala que tiene puesta. */
export function weaponInks(tint: Tint, charge: number): Inks {
  const lit = charge > 0 ? 1 : 0;
  const key = `${tint}${lit}`;
  let out = inks.get(key);
  if (!out) {
    const cell = cellRamp(NEON[tint]);
    out = {
      L: [CLOTH.steel, 4], H: [CLOTH.steel, 3], h: [CLOTH.steel, 2], d: [CLOTH.steel, 1], g: [CLOTH.leather, 1], G: [CLOTH.leather, 2],
      y: [CLOTH.mustard, 3], z: [CLOTH.shade, 2], C: [cell, lit ? 2 : 0], c: [cell, lit ? 4 : 1],
    };
    inks.set(key, out);
  }
  return out;
}

const icons = new Map<string, Sprite>();
/** Para los botones: de costado y con borde, porque va suelta sobre la pantalla. */
export function weaponIcon(id: WeaponId, tint: Tint, charge: number): HTMLCanvasElement {
  const key = `${id}${tint}${charge > 0}`;
  let out = icons.get(key);
  if (!out) {
    const colors: Record<string, string> = { k: PAL.void };
    for (const [letter, [ramp, tone]] of Object.entries(weaponInks(tint, charge))) colors[letter] = ramp[tone];
    icons.set(key, (out = bake(outlined([...WEAPONS[id].rows]), colors)));
  }
  return out.right;
}
