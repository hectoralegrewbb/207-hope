import { dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { Backdrop } from "@/art/under/kit";
import { gear } from "@/art/forge";

/** La fundición, por los ventanales de la fábrica: crisoles, chimeneas y cápsulas vacías colgadas en fila. Ya no funde nada. */

const LOOP = 640;
const TALL = 300;

function paint(g: G) {
  dot(g, 0, 0, PAL.hullVoid, LOOP, TALL);
  // un resplandor que no se termina de apagar
  for (const [y, c] of [[110, PAL.hullDeep], [152, PAL.roomDeep], [184, PAL.roomDark], [216, PAL.emberDeep]] as const) {
    dot(g, 0, y, c, LOOP, TALL);
    for (let j = 1; j < 12; j++) for (let x = (j * 3) % 4; x < LOOP; x += j < 5 ? 2 : 4) dot(g, x, y - j, c);
  }
  for (let i = 0; i < 6; i++) gear(g, 50 + i * 108, 92 + (i % 3) * 34, 24 + (i % 2) * 14, [PAL.hullDark, PAL.night, PAL.hullVoid]);
  for (let i = 0; i < 5; i++) {
    const x = 20 + i * 128;
    dot(g, x, 136, PAL.night, 46, TALL);
    dot(g, x - 4, 132, PAL.hullDark, 54, 5);
    dot(g, x + 8, 140, i % 2 ? PAL.emberDark : PAL.emberDeep, 30, 5);
    dot(g, x + 12, 141, i % 2 ? PAL.ember : PAL.emberDark, 22, 2);
    for (const s of [6, 34]) dot(g, x + s, 0, PAL.night, 3, 132);
    dot(g, x + 74, 70, PAL.night, 18, TALL);
    dot(g, x + 72, 66, PAL.hullDark, 22, 4);
  }
  for (let i = 0; i < 16; i++) {
    const [x, y] = [6 + i * 40, 50 + (i % 3) * 8];
    dot(g, x + 5, 0, PAL.hullDark, 1, y);
    dot(g, x, y, PAL.night, 12, 17);
    dot(g, x, y, PAL.hullDark, 12, 2);
    dot(g, x + 3, y + 6, PAL.hullDeep, 6, 7);
  }
}

export const FACTORY_BACK: Backdrop = {
  loop: LOOP, tall: TALL, low: 240, depth: 0.45, paint, fill: [PAL.hullVoid, PAL.emberDeep],
  live(g, view, shift, y, t) {
    // las brasas que todavía suben
    for (let i = 0; i < 16; i++) {
      const k = (t * (0.05 + rand(i) * 0.05) + rand(i * 3)) % 1;
      const x = (((rand(i * 7) * LOOP - shift + Math.sin(t + i) * 5) % (view.w + 20)) + view.w + 20) % (view.w + 20) - 10;
      dot(g, x, y + 230 - k * 120, k < 0.5 ? PAL.emberDark : PAL.emberDeep);
    }
  },
};
