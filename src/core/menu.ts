import { dot, type G, type Rect } from "@/core/draw";
import { LINE_H, drawText, drawTextCentered, textWidth, wrapText } from "@/core/font";
import { PAL } from "@/core/palette";

/** Paneles y listas de botones en pixel art. Sirven con teclas, con joystick y tocando. */

export type MenuItem = { label: string; value?: string; run: () => void };
export type Hit = Rect & { index: number };
const ROW = 15;

export const inRect = (p: { x: number; y: number }, r: Rect) => p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h;

export function drawPanel(g: G, r: Rect, accent: string = PAL.stoneLight) {
  dot(g, r.x + 1, r.y + 1, PAL.void, r.w - 2, r.h - 2);
  dot(g, r.x + 1, r.y, accent, r.w - 2, 1);
  dot(g, r.x + 1, r.y + r.h - 1, PAL.stoneDark, r.w - 2, 1);
  dot(g, r.x, r.y + 1, PAL.stone, 1, r.h - 2);
  dot(g, r.x + r.w - 1, r.y + 1, PAL.stoneDark, 1, r.h - 2);
}

/** Lista centrada en `cx`. Devuelve dónde quedó cada renglón, para tocarlo. */
export function drawMenu(g: G, items: MenuItem[], selected: number, cx: number, y: number, t: number, width = 128): Hit[] {
  const left = Math.round(cx - width / 2);
  return items.map((item, index) => {
    const r = { x: left, y: y + index * ROW, w: width, h: ROW - 2, index };
    const on = index === selected;
    dot(g, r.x, r.y, on ? PAL.oliveDark : PAL.night, r.w, r.h);
    if (on) {
      dot(g, r.x, r.y, PAL.line, 2, r.h);
      drawText(g, ">", r.x + 5 + (Math.floor(t * 6) % 2), r.y + 4, PAL.line);
    }
    drawText(g, item.label, r.x + 13, r.y + 4, on ? PAL.emberHot : PAL.bone);
    if (item.value) drawText(g, item.value, r.x + r.w - 6 - textWidth(item.value), r.y + 4, on ? PAL.line : PAL.ash);
    return r;
  });
}
export const menuHeight = (n: number) => n * ROW;

/** Un cartel con borde. `alpha` de 0 a 1: aparece y se va titilando. */
export function drawHint(g: G, cx: number, y: number, room: number, text: string, alpha: number) {
  if (alpha <= 0 || (alpha < 1 && Math.floor(alpha * 20) % 2 === 0)) return;
  const maxW = Math.min(room - 6, 216);
  const lines = wrapText(text, maxW - 14);
  const w = Math.max(...lines.map((l) => textWidth(l))) + 14;
  const r = { x: Math.round(cx - w / 2), y, w, h: lines.length * LINE_H + 8 };
  drawPanel(g, r, PAL.line);
  lines.forEach((line, i) => drawTextCentered(g, line, cx, r.y + 6 + i * LINE_H, PAL.bone));
}
