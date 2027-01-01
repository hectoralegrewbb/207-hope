import { dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { bar, box, type Metal } from "@/art/forge";
import type { Block, Span } from "@/levels/types";

/** El puente: la calzada, las torres de hierro y los cables. Se dibuja una sola vez, al preparar el nivel. */

const IRON: Metal = [PAL.roadEdge, PAL.roadLight, PAL.road];
const DARK: Metal = [PAL.roadLight, PAL.road, PAL.roadDark];

/** Un tramo de calzada, con su viga abajo. Las puntas quedaron mordidas. */
export function paintDeck(g: G, b: Block) {
  dot(g, b.x, b.y, PAL.void, b.w, b.h);
  dot(g, b.x, b.y, PAL.roadEdge, b.w, 1);
  dot(g, b.x, b.y + 1, PAL.road, b.w, 6);
  for (let x = 8; x < b.w - 14; x += 34) dot(g, b.x + x, b.y + 2, PAL.line, 14, 1);
  for (let i = 0; i < b.w; i += 3) if (rand(b.x + i * 1.3) > 0.88) dot(g, b.x + i, b.y + 1, PAL.roadDark, 3, 2);
  // la viga: remaches y riostras
  dot(g, b.x, b.y + 8, PAL.roadLight, b.w, 1);
  dot(g, b.x, b.y + 9, PAL.roadDark, b.w, b.h - 12);
  for (let x = 0; x < b.w; x += 18) {
    for (let j = 0; j < b.h - 13; j++) { dot(g, b.x + x + j, b.y + 10 + j, PAL.road, 2, 1); dot(g, b.x + x + 17 - j, b.y + 10 + j, PAL.road, 2, 1); }
    dot(g, b.x + x, b.y + 9, PAL.roadLight, 1, b.h - 12);
  }
  dot(g, b.x, b.y + b.h - 3, PAL.roadLight, b.w, 2);
  dot(g, b.x, b.y + b.h - 1, PAL.void, b.w, 1);
  for (let i = 0; i < b.w / 20; i++) dot(g, b.x + rand(i * 3 + b.x) * (b.w - 8), b.y + 9 + rand(i * 5) * 6, PAL.rust, 3 + rand(i) * 5, 2);
  // los hierros que quedaron colgando en cada corte
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = s < 0 ? b.x - 3 - i * 2 : b.x + b.w;
    dot(g, x, b.y + 4 + i * 5, PAL.rust, 3 + i * 2, 1);
    dot(g, s < 0 ? x : x + 2 + i * 2, b.y + 5 + i * 5, PAL.rust, 1, 3 + i * 2);
  }
}

/** Una plataforma de hierro, de las torres. */
export function paintGirder(g: G, x: number, y: number, w: number) {
  box(g, x - 1, y, w + 2, 7, IRON, 0.05);
  dot(g, x, y, PAL.roadEdge, w, 1);
  for (let i = 4; i < w - 4; i += 9) { dot(g, x + i, y + 3, PAL.void, 4, 2); }
  for (const s of [3, w - 6]) bar(g, x + s, y + 7, x + w / 2, y + 16, 1, DARK);
}

const TOWER = 30;
function pylon(g: G, x: number, ground: number, up: number) {
  const top = ground - up;
  for (const s of [-TOWER / 2, TOWER / 2 - 7]) {
    box(g, x + s, top, 7, up + 22, IRON, 0.03);
    for (let y = top + 6; y < ground + 20; y += 8) dot(g, x + s + 3, y, PAL.roadEdge);
  }
  for (let y = top + 10; y < ground - 12; y += 32) {
    bar(g, x - 8, y, x + 7, y + 30, 1, DARK);
    bar(g, x + 7, y, x - 8, y + 30, 1, DARK);
    box(g, x - TOWER / 2, y - 3, TOWER, 5, IRON, 0.04);
  }
  box(g, x - TOWER / 2 - 3, top - 5, TOWER + 6, 8, IRON, 0);
  dot(g, x - 1, top - 9, PAL.void, 3, 5);
  dot(g, x, top - 9, PAL.ember, 1, 3);
}

/** Los cables y las torres, atrás de todo lo que se pisa. */
export function paintSpans(g: G, spans: Span[], ground: number, from: number, to: number) {
  for (const { from: a, to: b, up, sag } of spans) {
    if (b < from || a > to) continue;
    const high = (x: number) => { const k = (x - a) / (b - a); return ground - up + sag * 4 * k * (1 - k); };
    for (let x = Math.max(a, from); x < Math.min(b, to); x++) {
      const [y, next] = [high(x), high(x + 1)];
      const tall = Math.max(3, Math.abs(next - y) + 2);
      dot(g, x, Math.min(y, next) - 1, PAL.void, 1, tall + 1);
      dot(g, x, Math.min(y, next), PAL.roadLight, 1, 1);
    }
    for (let x = a + 22; x < b - 12; x += 22) {
      if (x < from - 2 || x > to + 2) continue;
      // algunos se cortaron
      const cut = rand(x * 1.7) > 0.84 ? 0.4 + rand(x) * 0.3 : 1;
      dot(g, x, high(x), PAL.void, 1, (ground - high(x)) * cut);
      dot(g, x, high(x), PAL.road, 1, 6);
    }
  }
  const joints = [...new Set(spans.flatMap((s) => [s.from, s.to]))];
  for (const x of joints) if (x > from - 40 && x < to + 40) pylon(g, x, ground, spans.find((s) => s.from === x || s.to === x)!.up);
}
