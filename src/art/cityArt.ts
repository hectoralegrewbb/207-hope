import { dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { Sprite } from "@/core/pixelArt";
import { bar, box, disc, forge, type Metal } from "@/art/forge";
import { corrode, shots, smashed } from "@/art/wear";

/** Más cosas de la ciudad: autos, árboles, erizos de hierro, y lo que hay en la plaza. */

const IRON: Metal = [PAL.metal, PAL.metalDark, PAL.roadDark];
const STONE: Metal = [PAL.cream, PAL.creamDark, PAL.stoneLight];

/** Un auto cuadrado, de los que había. `paint` es la chapa. */
const sedan = (g: G, paint: Metal) => {
  const [hi, mid, lo] = paint;
  // el techo y los vidrios
  for (let j = 0; j < 9; j++) {
    const a = 12 - Math.floor(j * 0.45);
    const b = 31 + Math.floor(j * 0.55);
    dot(g, a - 1, 1 + j, PAL.void, b - a + 2, 1);
    dot(g, a, 1 + j, j < 2 ? hi : mid, b - a, 1);
  }
  smashed(g, 12, 4, 8, 6, 3);
  smashed(g, 22, 4, 9, 6, 8);
  // la carrocería, derecha de punta a punta
  box(g, 1, 9, 42, 9, paint, 0.05);
  dot(g, 2, 12, lo, 40, 1);
  dot(g, 2, 10, hi, 40, 1);
  dot(g, 20, 10, PAL.void, 1, 7);
  dot(g, 31, 10, PAL.void, 1, 7);
  for (const x of [1, 41]) { dot(g, x, 11, PAL.void, 2, 4); dot(g, x, 12, x < 9 ? PAL.roseDark : PAL.emberLight, 2, 2); }
  dot(g, 0, 16, PAL.metal, 5, 2);
  dot(g, 39, 16, PAL.metal, 5, 2);
  corrode(g, 2, 9, 40, 9, 7, 31);
  shots(g, [[8, 13], [16, 15], [27, 12], [35, 14]]);
  for (const x of [10, 34]) { disc(g, x, 18, 4, [PAL.roadLight, "#17151f", PAL.void]); disc(g, x, 18, 1, IRON); }
};
const SKYBLUE: Metal = ["#7f9fb4", "#56758c", "#33475c"];
const MAROON: Metal = ["#a25545", "#73352f", "#45201f"];
const car = () => forge(45, 23, (g) => sedan(g, SKYBLUE));
/** Dado vuelta. */
const carFlip = () => forge(45, 23, (g) => {
  const right = forge(45, 23, (o) => sedan(o, MAROON));
  g.save();
  g.translate(0, 22);
  g.scale(1, -1);
  g.drawImage(right.right, 0, 0);
  g.restore();
  for (let i = 0; i < 9; i++) dot(g, 4 + rand(i * 3) * 36, 21, PAL.roadEdge, 2, 1);
});

/** Un árbol de vereda, pelado por el humo. */
const tree = () => forge(58, 66, (g) => {
  const bark: Metal = [PAL.cobbleLight, PAL.cobble, PAL.night];
  const grow = (x: number, y: number, a: number, long: number, thick: number, n: number) => {
    const [tx, ty] = [x + Math.cos(a) * long, y + Math.sin(a) * long];
    bar(g, Math.round(x), Math.round(y), Math.round(tx), Math.round(ty), thick, bark);
    if (thick <= 1) {
      // alguna hoja que no se cayó
      if (rand(n * 7.1) > 0.55) { dot(g, tx - 1, ty - 1, PAL.moss, 3, 2); dot(g, tx, ty - 2, PAL.mossLight, 2, 1); }
      return;
    }
    for (const s of [-1, 1]) grow(tx, ty, a + s * (0.34 + rand(n * 3.3 + s) * 0.38), long * (0.64 + rand(n + s) * 0.14), thick - 1, n * 2 + (s > 0 ? 1 : 0) + 3);
  };
  grow(27, 63, -Math.PI / 2 + 0.05, 22, 4, 1);
  // la tierra del cantero
  box(g, 17, 61, 23, 5, [PAL.stoneEdge, PAL.stoneLight, PAL.stone], 0);
  dot(g, 19, 61, PAL.roomDark, 19, 1);
});

/** Erizo: tres vigas cruzadas, para que no pase nada con ruedas. */
const trap = () => forge(26, 21, (g) => {
  const steel: Metal = [PAL.metal, PAL.rust, PAL.emberDeep];
  bar(g, 2, 19, 21, 2, 3, steel);
  bar(g, 3, 2, 21, 19, 3, steel);
  bar(g, 11, 1, 13, 19, 3, [PAL.metalLight, PAL.metalDark, PAL.roadDark]);
  dot(g, 10, 9, PAL.void, 6, 4);
  dot(g, 11, 10, PAL.metalLight, 4, 2);
});

/** El obelisco de la plaza: lo que se ve desde todos lados. */
const obelisk = () => forge(62, 176, (g) => {
  for (let y = 8; y < 158; y++) {
    const half = Math.round(8 + ((y - 8) / 150) * 5);
    dot(g, 31 - half - 1, y, PAL.void, half * 2 + 2, 1);
    dot(g, 31 - half, y, PAL.creamDark, half * 2, 1);
    dot(g, 31 - half, y, PAL.cream, Math.round(half * 0.7), 1);
    dot(g, 31 + Math.round(half * 0.45), y, PAL.stoneLight, Math.round(half * 0.55), 1);
    if (y % 13 === 0) dot(g, 31 - half, y, PAL.stoneLight, half * 2, 1);
  }
  for (let j = 0; j < 8; j++) { dot(g, 31 - j - 1, j, PAL.void, j * 2 + 2, 1); dot(g, 31 - j, j + 1, PAL.cream, j, 1); dot(g, 31, j + 1, PAL.stoneLight, j, 1); }
  // ventanitas arriba y la puerta abajo
  for (const x of [28, 32]) dot(g, x, 17, PAL.void, 2, 4);
  dot(g, 27, 146, PAL.void, 8, 12);
  // un bocado que le sacó una bomba, y rajaduras
  for (let j = -11; j <= 11; j++) { const half = Math.sqrt(121 - j * j) * (0.7 + rand(j * 3 + 40) * 0.35); g.clearRect(Math.round(44 - half), 62 + j, Math.round(half * 2), 1); dot(g, 43 - half, 62 + j, PAL.void, 2, 1); dot(g, 41 - half, 62 + j, PAL.stone, 2, 1); }
  for (let y = 70, x = 33; y < 140; y++) { x += (rand(y * 1.7) - 0.5) * 2.6; dot(g, x, y, PAL.stoneDark); if (y > 100) dot(g, x - 7 + Math.sin(y * 0.3) * 2, y, PAL.stone); }
  shots(g, [[25, 40], [34, 52], [27, 88], [37, 96], [24, 120], [33, 131], [38, 118]]);
  box(g, 12, 157, 38, 8, STONE, 0);
  box(g, 4, 164, 54, 12, STONE, 0.01);
});

/** La fuente, seca y partida. */
const fountain = () => forge(74, 30, (g) => {
  box(g, 28, 8, 18, 14, STONE, 0.02);
  for (let j = 0; j < 5; j++) { dot(g, 20 + j, 5 + j, PAL.void, 34 - j * 2, 1); dot(g, 21 + j, 5 + j, j < 1 ? PAL.cream : PAL.creamDark, 32 - j * 2, 1); }
  dot(g, 35, 0, PAL.metalDark, 3, 6);
  box(g, 1, 19, 72, 11, STONE, 0.01);
  dot(g, 3, 19, PAL.cream, 68, 1);
  for (let x = 8; x < 70; x += 12) dot(g, x, 21, PAL.stoneLight, 1, 8);
  g.clearRect(55, 17, 9, 7);
  for (let i = 0; i < 9; i++) dot(g, 55 + i, 23 + Math.floor(rand(i * 2.1) * 3), PAL.void, 1, 2);
  for (let i = 0; i < 6; i++) { const x = 56 + rand(i * 3.3) * 14; dot(g, x, 27, PAL.void, 5, 3); dot(g, x + 1, 27, PAL.creamDark, 3, 2); }
  shots(g, [[14, 24], [33, 13], [41, 25]]);
});

const CITY = { car, carFlip, tree, trap, obelisk, fountain };
export type CityArt = keyof typeof CITY;
export const isCity = (kind: string): kind is CityArt => kind in CITY;
const cache = new Map<CityArt, Sprite>();
export function cityArt(kind: CityArt): Sprite {
  let s = cache.get(kind);
  if (!s) cache.set(kind, (s = CITY[kind]()));
  return s;
}
