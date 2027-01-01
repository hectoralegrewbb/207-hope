import { dot, type G } from "@/core/draw";
import { drawText } from "@/core/font";
import { PAL } from "@/core/palette";

/** La bandera del 207, que sube y flamea donde quedó una zona libre. */

const POLE = 46;
const CLOTH = { w: 19, h: 12 };

/** `x` es el pie del mástil. `up`: cuánto subió la tela, de 0 a 1. */
export function drawBanner(g: G, x: number, y: number, up: number, t: number) {
  dot(g, x - 1, y - POLE, PAL.void, 3, POLE);
  dot(g, x, y - POLE, PAL.metal, 1, POLE);
  dot(g, x - 1, y - POLE - 2, PAL.line, 3, 2);
  const top = y - POLE + 1 + (1 - up) * (POLE - CLOTH.h - 8);
  for (let i = 0; i < CLOTH.w; i++) {
    const wave = Math.round(Math.sin(t * 5 - i * 0.42) * Math.min(1.6, i * 0.16));
    const fold = Math.sin(t * 5 - i * 0.42 + 1.2);
    dot(g, x + 1 + i, top + wave - 1, PAL.void, 1, CLOTH.h + 2);
    dot(g, x + 1 + i, top + wave, fold > 0.55 ? PAL.emberHot : fold < -0.5 ? PAL.lineDark : PAL.line, 1, CLOTH.h);
  }
  drawText(g, "207", x + 4, Math.round(top + 3 + Math.sin(t * 5 - 4)), PAL.roomDark);
}
