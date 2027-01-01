import { bake, outlined, type ColorMap, type Sprite } from "@/core/pixelArt";
import { NEON, PAL } from "@/core/palette";

/** El cazador: un vigía más grande, con un reflector colgado que barre el piso. */

const INK: ColorMap = { k: PAL.void, A: PAL.hullEdge, B: PAL.hullLight, C: PAL.hull, D: PAL.hullDark, v: PAL.void, p: PAL.rose, q: PAL.roseDark, w: NEON.rose[3], X: PAL.metal, x: PAL.metalDark, Y: PAL.line, n: PAL.roomDark };
const BODY = [
  "....kXk...............kXk....",
  "....kXk...............kXk....",
  "..AAAAAAAAAAAAAAAAAAAAAAAAA..",
  ".ABBBBBBBBBBBBBBBBBBBBBBBBBC.",
  ".BBCCCCCCvvvvvvvvvvvCCCCCCCD.",
  ".BBYnYnYCvvvvvvvwppvCYnYnYCD.",
  ".BBnYnYnCvvvvvvvpppvCnYnYnCD.",
  ".BCCCCCCCvvvvvvvvvvvCCCCCCDD.",
  "..CDDDDDDDDDDDDDDDDDDDDDDDD..",
  ".........xXXXXXXXXx..........",
];
const ROTOR = [["XXXXXXXXXXX.......XXXXXXXXXXX"], ["...xxxxx.............xxxxx..."]];
const cache = new Map<string, Sprite>();
export function hunterArt(frame: number, off: boolean): Sprite {
  const key = `${frame & 1}${off}`;
  let s = cache.get(key);
  if (!s) {
    const grid = [ROTOR[frame & 1][0], ...BODY].map((r) => r.padEnd(29, "."));
    cache.set(key, (s = bake(outlined(grid), off ? { ...INK, p: PAL.night, w: PAL.night } : INK)));
  }
  return s;
}
