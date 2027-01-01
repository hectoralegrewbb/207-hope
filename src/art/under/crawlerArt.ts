import { bake, outlined, type ColorMap, type Sprite } from "@/core/pixelArt";
import { NEON, PAL } from "@/core/palette";

/** El rastrero: una araña de chapa, chata, con un ojo al frente. Colgado del techo va patas para arriba. */

const INK: ColorMap = { k: PAL.void, A: PAL.hullEdge, B: PAL.hullLight, C: PAL.hull, D: PAL.hullDark, v: PAL.void, p: PAL.rose, w: NEON.rose[3], X: PAL.metal, x: PAL.metalDark };
const BODY = [
  ".......AAAAAA.......",
  ".....ABBBBBBBBC.....",
  "....ABBCCBBCvvvv....",
  "....BBCCCCCCvwpv....",
  ".....CDDDDDDvppv....",
  ".......DDDDDDD......",
];
/** Las patas, en cada momento: corriendo (0 y 1), juntando fuerza (2) y en el aire (3). */
const LEGS = [
  ["..XX............XX..", ".X..X...xx.....X..X.", "X....X.x..x...X....X"],
  ["....XX........XX....", "...X..x.xx...x..X...", "..X...x...x..x...X.."],
  [".XX..............XX.", "X..XX..xxxx...XX..X."],
  ["XXX..............XXX", "...XX..........XX...", ".....xxx....xxx....."],
];
const cache = new Map<string, Sprite>();
/** `off`: todavía apagado. */
export function crawlerArt(frame: number, off: boolean): Sprite {
  const key = `${frame}${off}`;
  let s = cache.get(key);
  if (!s) {
    const rows = [...BODY.map((r) => r.split("")), ...LEGS[frame].map((r) => r.split(""))].map((r) => r.join(""));
    cache.set(key, (s = bake(outlined(rows), off ? { ...INK, p: PAL.night, w: PAL.night, A: PAL.hullLight, B: PAL.hull, C: PAL.hullDark } : INK)));
  }
  return s;
}
