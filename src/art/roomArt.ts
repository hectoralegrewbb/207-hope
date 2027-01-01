import { dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { Room } from "@/levels/types";

/** Un departamento partido por la guerra: empapelado, zócalo y ventanas por donde entra el cielo. */

const PAPERS = [[PAL.room, PAL.roomLight, PAL.roomDark], [PAL.kioskDark, PAL.kiosk, PAL.tileDark], [PAL.road, PAL.roadLight, PAL.roadDark]];
const CELL = 86;

/** Dónde tiene ventanas un cuarto: las usan el dibujo y la luz que entra. */
export function roomWindows(r: Room): { x: number; y: number; seed: number }[] {
  const out = [];
  for (let i = 0; i * CELL < r.w - 50; i++) {
    const seed = i * 3 + r.seed;
    if (rand(seed) > 0.3) out.push({ x: Math.round(r.x + 24 + i * CELL), y: Math.round(r.y + r.h - 62), seed });
  }
  return out;
}

function windowAt(g: G, x: number, y: number, seed: number) {
  const [w, h] = [26, 32];
  dot(g, x - 3, y - 3, PAL.void, w + 6, h + 6);
  dot(g, x - 2, y - 2, PAL.woodDark, w + 4, h + 4);
  g.clearRect(x, y, w, h);
  // los dientes que quedaron en el marco
  for (let i = 0; i < w; i++) {
    const low = Math.floor(rand(seed + i * 1.9) ** 2 * 11);
    if (low > 1) dot(g, x + i, y + h - low, PAL.hullDark, 1, low);
    if (low > 3) dot(g, x + i, y + h - low, PAL.hullLight);
  }
  dot(g, x + w / 2 - 1, y, PAL.woodDark, 2, h);
  dot(g, x, y + 13, PAL.woodDark, w, 1);
  dot(g, x - 5, y + h + 2, PAL.wood, w + 10, 2);
  // la cortina, de un solo lado
  for (let j = 0; j < 26 + rand(seed) * 9; j++) dot(g, x - 2 + Math.sin(j * 0.3 + seed) * 1.2, y - 2 + j, j % 5 ? PAL.paintDark : PAL.paint, 6 - Math.floor(j / 9), 1);
}

const THINGS: ((g: G, x: number, y: number, seed: number) => void)[] = [
  // biblioteca
  (g, x, y, seed) => {
    dot(g, x, y - 44, PAL.void, 34, 44);
    dot(g, x + 1, y - 43, PAL.woodDark, 32, 43);
    for (let j = 0; j < 4; j++) {
      dot(g, x + 3, y - 40 + j * 10, PAL.void, 28, 8);
      for (let i = 0; i < 24; i += 2) if (rand(i + j * 9 + seed) > 0.35) dot(g, x + 4 + i, y - 39 + j * 10 + rand(i * 3) * 2, [PAL.paint, PAL.kiosk, PAL.creamDark, PAL.roadLight][(i + j) % 4], 2, 7);
    }
  },
  // sillón
  (g, x, y) => {
    dot(g, x, y - 17, PAL.void, 38, 17);
    dot(g, x + 1, y - 16, PAL.kioskDark, 36, 12);
    dot(g, x + 1, y - 16, PAL.kiosk, 36, 1);
    dot(g, x + 5, y - 8, PAL.kiosk, 28, 4);
    dot(g, x + 18, y - 12, PAL.creamDark, 5, 3);
  },
  // mesa con una radio
  (g, x, y) => {
    dot(g, x, y - 15, PAL.void, 34, 4);
    dot(g, x + 1, y - 14, PAL.wood, 32, 2);
    for (const s of [3, 29]) dot(g, x + s, y - 12, PAL.woodDark, 2, 12);
    dot(g, x + 8, y - 24, PAL.void, 15, 10);
    dot(g, x + 9, y - 23, PAL.woodDark, 13, 8);
    dot(g, x + 11, y - 21, PAL.creamDark, 4, 4);
    dot(g, x + 18, y - 21, PAL.emberLight, 2, 1);
  },
  // heladera
  (g, x, y) => {
    dot(g, x, y - 34, PAL.void, 18, 34);
    dot(g, x + 1, y - 33, PAL.creamDark, 16, 32);
    dot(g, x + 1, y - 33, PAL.cream, 15, 1);
    dot(g, x + 1, y - 22, PAL.void, 16, 1);
    dot(g, x + 13, y - 19, PAL.stone, 1, 6);
  },
];

export function paintRoom(g: G, r: Room) {
  const [mid, hi, lo] = PAPERS[r.seed % PAPERS.length];
  dot(g, r.x, r.y, PAL.void, r.w, r.h);
  dot(g, r.x, r.y, mid, r.w, r.h);
  for (let x = 0; x < r.w; x += 8) dot(g, r.x + x, r.y, lo, 3, r.h);
  for (let i = 0; i < (r.w * r.h) / 260; i++) dot(g, r.x + rand(i * 3 + r.seed) * r.w, r.y + rand(i * 7 + r.seed) * r.h, rand(i) > 0.5 ? hi : lo, 2, 2);
  // humedad
  for (let i = 0; i < r.w / 60; i++) {
    const [cx, w] = [r.x + rand(i * 5 + r.seed) * r.w, 14 + rand(i) * 30];
    for (let j = 0; j < 20 + rand(i * 2) * 20; j++) { g.globalAlpha = 0.3; dot(g, cx + rand(j + i) * 5, r.y + j, PAL.void, w * (1 - j / 44), 1); }
    g.globalAlpha = 1;
  }
  // zócalo de madera
  dot(g, r.x, r.y + r.h - 20, PAL.void, r.w, 20);
  dot(g, r.x, r.y + r.h - 19, PAL.woodDark, r.w, 19);
  dot(g, r.x, r.y + r.h - 19, PAL.wood, r.w, 1);
  for (let x = 0; x < r.w; x += 13) dot(g, r.x + x, r.y + r.h - 17, PAL.roomDark, 1, 16);
  roomWindows(r).forEach((q) => windowAt(g, q.x, q.y, q.seed));
  for (let i = 0; i * CELL < r.w - 50; i++) {
    const x = r.x + 20 + i * CELL;
    const s = i * 3 + r.seed;
    if (rand(s) <= 0.3) {
      // un cuadro torcido
      dot(g, x + 6, r.y + r.h - 54, PAL.void, 20, 16);
      dot(g, x + 7, r.y + r.h - 53, PAL.wood, 18, 14);
      dot(g, x + 9, r.y + r.h - 51, PAL.sparkDark, 14, 10);
      dot(g, x + 9, r.y + r.h - 45, PAL.kioskDark, 14, 4);
    }
    if (rand(s * 2.3) > 0.42) THINGS[Math.floor(rand(s * 1.7) * THINGS.length)](g, Math.round(x + 42), r.y + r.h, s);
  }
  // techo y una lámpara que quedó colgando
  dot(g, r.x, r.y, PAL.void, r.w, 2);
  for (let x = 44; x < r.w; x += 172) { dot(g, r.x + x, r.y, PAL.void, 1, 13); dot(g, r.x + x - 5, r.y + 13, PAL.void, 11, 5); dot(g, r.x + x - 4, r.y + 13, PAL.paintDark, 9, 4); }
}
