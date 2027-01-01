import { dot, type G } from "@/core/draw";
import { drawText, drawTextCentered, textWidth } from "@/core/font";
import { drawMenu, drawPanel, menuHeight, type Hit, type MenuItem } from "@/core/menu";
import { PAL } from "@/core/palette";
import { LOGO, drawLogo } from "@/art/logo";
import { WORDS } from "@/game/texts";

/** Las pantallas con botones: cómo se ordenan y qué dicen. No saben qué hace cada botón. */

type Size = { w: number; h: number };

export function drawLoading(g: G, { w, h }: Size, title: string, done: number) {
  const bar = Math.min(120, w - 40);
  if (title) drawTextCentered(g, title, w / 2, h / 2 - 30, PAL.emberHot, 2);
  drawTextCentered(g, WORDS.loading, w / 2, h / 2 - 12, PAL.ash);
  dot(g, (w - bar) / 2, h / 2, PAL.stoneDark, bar, 3);
  dot(g, (w - bar) / 2, h / 2, PAL.line, bar * done, 3);
}

/** El inicio: el título a la izquierda, o arriba con el teléfono parado. */
export function drawHome(g: G, { w, h }: Size, items: MenuItem[], sel: number, t: number): Hit[] {
  const wide = w > h;
  const cx = wide ? Math.round(Math.max(74, w * 0.27)) : Math.round(w / 2);
  const top = wide ? Math.max(8, Math.round((h - LOGO.h - 14 - menuHeight(items.length)) / 2) - 2) : Math.round(h * 0.1);
  drawLogo(g, cx - LOGO.w / 2, top, t);
  return drawMenu(g, items, sel, cx, wide ? top + LOGO.h + 14 : Math.round(h * 0.74), t, 124);
}

/** Un panel en el medio. `big`: un nombre en grande debajo del título; `rows`: etiqueta y número; `note`: un renglón al final. */
export type Sheet = { title: string; big?: string; rows?: [string, string][]; note?: string };
export function drawSheet(g: G, { w, h }: Size, sheet: Sheet, items: MenuItem[], sel: number, t: number): Hit[] {
  const { title, big, rows = [], note } = sheet;
  const wide = Math.min(w - 8, Math.max(156, note ? textWidth(note) + 24 : 0));
  const extra = (big ? 20 : 0) + rows.length * 11 + (rows.length ? 7 : 0) + (note ? 13 : 0);
  const tall = menuHeight(items.length) + 34 + extra;
  const box = { x: Math.round(w / 2 - wide / 2), y: Math.round(h / 2 - tall / 2), w: wide, h: tall };
  drawPanel(g, box, PAL.line);
  drawTextCentered(g, title, w / 2, box.y + 10, PAL.line, rows.length || big ? 1 : 2);
  let y = box.y + 26;
  if (big) { drawTextCentered(g, big, w / 2, y - 3, PAL.emberHot, 2); y += 18; }
  for (const [label, value] of rows) {
    drawText(g, label, box.x + 16, y, PAL.ash);
    drawText(g, value, box.x + box.w - 16 - textWidth(value), y, PAL.bone);
    y += 11;
  }
  if (note) drawTextCentered(g, note, w / 2, y + 3, PAL.emberLight);
  return drawMenu(g, items, sel, w / 2, box.y + 28 + extra, t, Math.min(wide - 16, 138));
}
