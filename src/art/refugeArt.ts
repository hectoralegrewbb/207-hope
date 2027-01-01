import { baked, dot, rand, type G } from "@/core/draw";
import { drawText } from "@/core/font";
import { PAL } from "@/core/palette";
import { bar, box, disc, type Metal } from "@/art/forge";
import { decorArt } from "@/art/streetArt";

/** El andén donde se juntan los que quedaron: azulejos, una escalera, un vagón que no anda más y los cascos de los otros. */

export const REFUGE = { w: 640, h: 360, floor: 250 };
const { w: W, h: H, floor: FLOOR } = REFUGE;
const IRON: Metal = [PAL.metal, PAL.metalDark, PAL.roadDark];

const station = () => baked("anden", W, H, (g) => {
  dot(g, 0, 0, PAL.tileVoid, W, H);
  // la pared, en hileras de azulejos
  for (let y = 84; y < FLOOR; y += 7) for (let x = (y / 7) % 2 ? 0 : -6; x < W; x += 12) {
    const v = rand(x * 1.3 + y * 7.1);
    dot(g, x, y, v > 0.93 ? PAL.tileVoid : v > 0.7 ? PAL.tileDark : PAL.tile, 11, 6);
    if (v < 0.5) dot(g, x, y, PAL.tileLight, 11, 1);
  }
  dot(g, 0, 126, PAL.stripe, W, 9);
  dot(g, 0, 126, PAL.tileEdge, W, 1);
  dot(g, 0, 135, PAL.line, W, 2);
  // arcos
  for (let x = -40; x < W; x += 145) {
    box(g, x, 84, 15, FLOOR - 84, [PAL.tileEdge, PAL.tileLight, PAL.tile], 0.02);
    for (let j = 0; j < 24; j++) { const out = Math.round((1 - Math.sqrt(1 - ((24 - j) / 24) ** 2)) * 24); dot(g, x - out, 61 + j, PAL.tileLight, 15 + out * 2, 1); dot(g, x - out, 61 + j, PAL.tileEdge, 2, 1); }
  }
  dot(g, 0, 50, PAL.tileDark, W, 12);
  dot(g, 0, 61, PAL.void, W, 1);
  for (let x = 0; x < W; x += 9) if (rand(x) > 0.5) dot(g, x, 50 + rand(x * 3) * 8, PAL.tileDeep, 6, 2);
  // el cartel
  box(g, 142, 100, 70, 18, [PAL.glaze, PAL.stripe, PAL.tileDark], 0.03);
  drawText(g, "SUBTE", 165, 107, PAL.glaze);
  // la marca del escuadrón, a pincel
  drawText(g, "207", 448, 150, PAL.line, 3);
  for (const [x, h] of [[452, 9], [466, 14], [477, 6]]) dot(g, x, 166, PAL.line, 1, h);
  // la escalera por donde se baja
  for (let i = 0; i < 18; i++) { const [x, y] = [0 + i * 7, FLOOR - 126 + i * 7]; dot(g, x, y, PAL.void, 9, FLOOR - y); dot(g, x, y, PAL.tileEdge, 8, 2); dot(g, x, y + 2, PAL.tileLight, 8, 5); dot(g, x, y + 7, PAL.tileDark, 8, Math.max(0, FLOOR - y - 7)); }
  bar(g, 0, FLOOR - 152, 124, FLOOR - 26, 2, IRON);
  // el vagón
  box(g, 500, FLOOR - 72, 150, 66, [PAL.paint, PAL.paintDark, PAL.roomDeep], 0.08);
  dot(g, 501, FLOOR - 48, PAL.creamDark, 149, 4);
  for (let x = 512; x < W; x += 34) { box(g, x, FLOOR - 64, 24, 15, [PAL.night, PAL.night, PAL.void], 0); if (x < 540) { dot(g, x + 3, FLOOR - 61, PAL.goldDark, 18, 9); dot(g, x + 9, FLOOR - 58, PAL.night, 6, 8); } }
  for (const x of [520, 600]) disc(g, x, FLOOR - 4, 5, IRON);
  // el andén
  dot(g, 0, FLOOR, PAL.void, W, H - FLOOR);
  dot(g, 0, FLOOR, PAL.tileEdge, W, 1);
  dot(g, 0, FLOOR + 1, PAL.tileLight, W, 6);
  for (let x = 0; x < W; x += 16) dot(g, x, FLOOR + 1, PAL.tile, 1, 6);
  dot(g, 0, FLOOR + 9, PAL.lineDark, W, 3);
  for (let x = 0; x < W; x += 12) dot(g, x, FLOOR + 9, PAL.line, 7, 2);
  dot(g, 0, FLOOR + 13, PAL.tileDark, W, 30);
  // un casco por cada uno que no volvió
  const helmet = decorArt("grave");
  [444, 458, 473, 486].forEach((x, i) => g.drawImage(i % 2 ? helmet.left : helmet.right, x - 7, FLOOR - 26));
  // una vela al lado
  dot(g, 499, FLOOR - 6, PAL.bone, 3, 6);
  dot(g, 500, FLOOR - 9, PAL.emberLight, 1, 3);
  // mantas y bolsos contra la pared
  for (const [x, c] of [[140, PAL.canvas], [156, PAL.kioskDark], [352, PAL.woodDark]] as const) { dot(g, x, FLOOR - 7, PAL.void, 18, 7); dot(g, x + 1, FLOOR - 6, c, 16, 6); dot(g, x + 1, FLOOR - 6, PAL.canvasLight, 16, 1); }
});

/** `lampX`: de dónde cuelga la lámpara. */
export function paintRefuge(g: G, x: number, y: number, t: number, lampX: number) {
  g.drawImage(station(), x, y);
  const sway = Math.sin(t * 1.1) * 9;
  for (let j = 0; j < 84; j++) dot(g, x + lampX + sway * (j / 84) ** 1.4, y + 62 + j, PAL.metalDark);
  const [lx, ly] = [x + lampX + Math.round(sway), y + 146];
  for (let j = 0; j < 6; j++) dot(g, lx - 2 - j, ly + j, j ? PAL.kioskDark : PAL.kiosk, 5 + j * 2, 1);
  dot(g, lx - 3, ly + 6, PAL.emberHot, 7, 3);
}
