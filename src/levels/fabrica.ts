import { createYard } from "@/levels/yard";
import type { Block, FactoryRoom, LevelPlan, Room, Spawn } from "@/levels/types";

/**
 * Nivel 8: la fábrica. De la tapa de la calle a la planta, sin hacer ruido, hasta el cuarto del fondo. Y después, la vuelta.
 * Es la misma de Iluminary: las nueve de la nave principal y el lugar de la décima están en el mismo orden.
 */

const W = 3500;
const H = 368;
const GROUND = 272;
const { towers, blocks, ledges, decor, town, road, block, ledge, put, mound, guard, shield, mine, drone } = createYard(GROUND, H);
const rooms: Room[] = [];

const PLANT = 900;
const STORE = { door: 3060, from: 3072, to: 3430 };
const BASE = 3344;
const SHELL = 3196;
function place(made: FactoryRoom, from: number, to: number, tall: number, light: number, seed: number) {
  rooms.push({ x: from, y: GROUND - tall, w: to - from, h: tall, light, seed, made });
  blocks.push({ x: from, y: -140, w: to - from, h: GROUND - tall + 140, made: "plant" });
}
const crawler = (x: number, up: number): Spawn => ({ kind: "crawler", x, y: GROUND - up, dir: -1 });
const hunter = (x: number, up: number, dir: 1 | -1 = 1): Spawn => ({ kind: "hunter", x, y: GROUND - up, dir });
const sleeper = (x: number, dir: 1 | -1 = -1): Spawn => ({ kind: "sleeper", x, y: GROUND, dir });

// ---------- A. La calle ----------
town({ from: -40, to: 560, gaps: [], wide: [92, 62], tall: [70, 84], seed: 11, ruin: true, dim: 0.98, space: [30, 8] });
road(-80, [[PLANT, 0]]);
block("concrete", -60, 130, 64);
put("lamppost", 150);
mound(250, 76, 3);
put("car", 388);
put("lamppost", 500);
block("barricade", 560, 12, 30);
for (const x of [668, 738, 808]) put("fence", x);
put("fallenBot", 856);

// ---------- B. La nave principal ----------
blocks.push({ x: PLANT, y: -140, w: 14, h: GROUND - 112 + 140, made: "plant" });
place("hall", PLANT + 14, STORE.door, 150, 0.2, 9);
blocks.push({ x: PLANT, y: GROUND, w: W - PLANT, h: H - GROUND, made: "plate" });
put("portal", 964, false, 106);
/** Las nueve. La cuarta y la octava están vacías. */
[1040, 1215, 1390, 1600, 1740, 1930, 2200, 2390, 2640].forEach((x, i) => put(i % 4 === 3 ? "unitOpen" : "unit", x));
for (const x of [1128, 1660, 2310, 2860]) put("robotArm", x, x > 2000, 64);
for (const [x, w, tall] of [[1120, 30, 30], [1470, 28, 30], [1836, 30, 32], [2096, 28, 30], [2500, 30, 32], [2770, 28, 30]]) block("machine", x, tall, w);
ledge("mezz", 1300, 34, 40);
ledge("mezz", 1340, 66, 210);
ledge("mezz", 1552, 34, 40);
ledge("mezz", 1976, 34, 40);
ledge("mezz", 2016, 66, 270);
ledge("mezz", 2288, 34, 40);

// ---------- C. El cuarto del fondo ----------
blocks.push({ x: STORE.door, y: -140, w: 12, h: GROUND - 62 + 140, made: "plant" });
place("store", STORE.from, STORE.to, 118, 0.12, 4);
blocks.push({ x: STORE.to, y: -140, w: W - STORE.to, h: GROUND + 140, made: "plant" });
put("plinth", BASE);

export const FABRICA: LevelPlan = {
  id: "fabrica", name: "La fábrica", w: W, h: H, ground: GROUND,
  under: "factory", underFrom: PLANT + 8, health: 4,
  sky: { dawn: 0.1, light: 0.5, beams: 6 },
  start: { x: 78, y: GROUND },
  capsule: { x: 78, y: GROUND, carried: true },
  vigil: {
    base: BASE, shell: SHELL, gate: "cuarto", turn: STORE.door, stand: { from: 210, to: 640 },
    back: [
      { at: 3010, foes: [guard(2700, 1), mine(2660, 1)] },
      { at: 2640, foes: [hunter(2330, 104), guard(2950)] },
      { at: 2280, foes: [shield(1900, 1), mine(2600)] },
      { at: 1860, foes: [guard(1500, 1), guard(1470, 1), drone(2200, 104)] },
      { at: 1420, foes: [hunter(1060, 104), mine(1740), mine(1770)] },
      { at: 960, foes: [drone(620, 96), drone(1300, 96)] },
    ],
  },
  after: "years",
  beacons: [], mates: [],
  towers, blocks: blocks as Block[], ledges, decor, rooms,
  machines: {
    gates: [{ id: "cuarto", made: "door", x: STORE.door, y: GROUND, w: 12, h: 62 }],
    consoles: [{ x: 3022, y: GROUND, opens: "cuarto" }],
  },
  fires: [{ x: 306, y: GROUND - 16, size: 9 }, { x: 610, y: GROUND - 2, size: 8 }],
  triggers: [
    { at: 90, here: true, foes: [hunter(430, 98), hunter(752, 98, -1)] },
    { at: 905, here: true, foes: [hunter(1292, 108), sleeper(1168)] },
    { at: 1130, foes: [guard(1480)] },
    { at: 1420, here: true, foes: [hunter(1716, 106), sleeper(1884)] },
    { at: 1780, foes: [shield(2130), guard(2160)] },
    { at: 2130, here: true, foes: [crawler(2420, 150), hunter(2580, 106, -1)] },
    { at: 2440, foes: [mine(2800), mine(2830), guard(2850)] },
    { at: 2700, here: true, foes: [crawler(2930, 150)] },
  ],
  arenas: [], barrages: [],
  crates: [
    { x: 540, y: GROUND, holds: "ammo" }, { x: 1004, y: GROUND, holds: "ammo" }, { x: 1502, y: GROUND - 66, holds: "medkit" }, { x: 2062, y: GROUND - 66, holds: "ammo" }, { x: 2230, y: GROUND - 66, holds: "spark" },
    { x: 2900, y: GROUND, holds: "medkit" }, { x: 2916, y: GROUND, holds: "ammo" },
  ],
  pickups: [{ kind: "medkit", x: 1440, y: GROUND - 66 }, { kind: "medkit", x: 2150, y: GROUND - 66 }],
  checkpoints: [{ x: 620, y: GROUND }, { x: 980, y: GROUND }, { x: 1950, y: GROUND }, { x: 2980, y: GROUND }, { x: 3110, y: GROUND, back: true }],
  tips: [{ at: 260, text: "hunter" }, { at: 2960, text: "console" }, { at: 3200, text: "base" }],
};
