import { baked, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";

/** El título: números de esténcil, como los que se pintan en un camión, y la O hecha con la luz de la cápsula. */

const GLYPHS: Record<string, string[]> = {
  "2": [".#####.", "#######", "##...##", ".....##", ".######", "#####..", "##.....", "#######", "#######"],
  "0": [".##.##.", "###.###", "##...##", "##...##", "##...##", "##...##", "##...##", "###.###", ".##.##."],
  "7": ["#######", "#######", "##...##", "....##.", "....##.", "...##..", "...##..", "..##...", "..##..."],
  H: ["##..##", "##..##", "##..##", "######", "##..##", "##..##", "##..##"],
  P: ["#####.", "##..##", "##..##", "#####.", "##....", "##....", "##...."],
  E: ["######", "##....", "##....", "#####.", "##....", "##....", "######"],
};
export const LOGO = { w: 108, h: 62 };
const BIG = 4;
const SMALL = 2;
/** Centro de la O. */
const LAMP = { x: 40, y: 52 };

function glyph(g: G, ch: string, x: number, y: number, s: number, tones: [string, string, string]) {
  const rows = GLYPHS[ch];
  const each = (fn: (cx: number, cy: number) => void) => rows.forEach((row, j) => [...row].forEach((c, i) => c === "#" && fn(x + i * s, y + j * s)));
  each((cx, cy) => dot(g, cx - 2, cy - 2, PAL.void, s + 4, s + 5));
  each((cx, cy) => dot(g, cx, cy, tones[1], s, s));
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (c !== "#") return;
    if (rows[j - 1]?.[i] !== "#") dot(g, x + i * s, y + j * s, tones[0], s, 1);
    if (rows[j + 1]?.[i] !== "#") dot(g, x + i * s, y + j * s + s - 1, tones[2], s, 1);
  }));
}

const plate = () => baked("logo", LOGO.w, LOGO.h, (g) => {
  [..."207"].forEach((ch, i) => glyph(g, ch, 4 + i * 36, 3, BIG, [PAL.gold, PAL.line, PAL.lineDark]));
  // pintura saltada y tiros
  g.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 90; i++) { const [x, y] = [rand(i * 3) * 104, 3 + rand(i * 7) * 36]; dot(g, x, y, rand(i) > 0.5 ? PAL.lineDark : PAL.woodDark, 1 + rand(i * 5) * 3, 1); }
  for (const [x, y] of [[13, 12], [51, 30], [92, 14]]) { dot(g, x - 1, y - 1, PAL.gold, 4, 4); dot(g, x, y, PAL.void, 2, 2); }
  g.globalCompositeOperation = "source-over";
  for (const [ch, x] of [["H", 4], ["P", 64], ["E", 92]] as const) glyph(g, ch, x, 45, SMALL, [PAL.bone, PAL.cream, PAL.creamDark]);
});

/** `x` e `y` son la esquina de arriba a la izquierda. */
export function drawLogo(g: G, x: number, y: number, t: number) {
  g.drawImage(plate(), Math.round(x), Math.round(y));
  const beat = 0.5 + 0.5 * Math.sin(t * 2.6);
  const [cx, cy] = [Math.round(x) + LAMP.x, Math.round(y) + LAMP.y];
  const ring = (r: number, c: string) => { for (let j = -r; j <= r; j++) { const half = Math.round(Math.sqrt(r * r - j * j)); dot(g, cx - half, cy + j, c, half * 2 + 1, 1); } };
  g.globalAlpha = 0.14 + beat * 0.14;
  ring(14, PAL.ember);
  g.globalAlpha = 1;
  ring(9, PAL.void);
  ring(7, PAL.cream);
  ring(5, PAL.emberDeep);
  ring(4, PAL.ember);
  ring(2 + Math.round(beat), PAL.emberLight);
  dot(g, cx - 1, cy - 1, PAL.emberHot, 2, 2);
}
