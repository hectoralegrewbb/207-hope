import { createYard } from "@/levels/yard";
import type { Block, LevelPlan, Room, Spawn, SubwayRoom } from "@/levels/types";

/**
 * Nivel 6: el subte. Gary vuelve al refugio del 207 y no queda nadie. Sigue por los túneles, donde la única luz es la que lleva
 * a cuestas, y se va en un tren de obra.
 *
 * La vía está 16 más abajo que el andén. Con la cápsula los pasos van de a 8 o se saltan; los pozos tienen hasta 36.
 */

const W = 5200;
const H = 368;
const GROUND = 272;
const RAIL = 16;
const { towers, blocks, ledges, decor, block, ledge, put, guard, shield, mine, drone, hauler } = createYard(GROUND, H);
const rooms: Room[] = [];

const floor = (made: Block["made"], from: number, to: number, drop = 0) => void blocks.push({ x: from, y: GROUND + drop, w: to - from, h: H - GROUND - drop, made });
/** Un lugar con su techo: `tall`, desde el andén. */
function place(made: SubwayRoom, from: number, to: number, tall: number, light: number, seed = 0, drop = 0) {
  rooms.push({ x: from, y: GROUND - tall, w: to - from, h: tall + drop, light, seed, made });
  blocks.push({ x: from, y: -110, w: to - from, h: GROUND - tall + 110, made: "vault" });
}
/** Dos escalones de 8 entre el andén y la vía. */
const down = (x: number) => floor("platform", x, x + 22, 8);
const crawler = (x: number, tall: number): Spawn => ({ kind: "crawler", x, y: GROUND - tall, dir: -1 });
const sleeper = (x: number, drop = 0, dir: 1 | -1 = -1): Spawn => ({ kind: "sleeper", x, y: GROUND + drop, dir });
const fromAbove = (kind: Spawn["kind"], x: number, dir: 1 | -1 = -1): Spawn => ({ kind, x, y: GROUND, dir, sky: true });

// ---------- A. El refugio ----------
place("camp", -60, 740, 150, 0.3);
floor("platform", -60, 740);
// la escalera por la que baja
for (let i = 0; i < 6; i++) blocks.push({ x: -60 + (i ? 84 + (i - 1) * 16 : 0), y: GROUND - 96 + i * 16, w: i ? 16 : 84, h: 96 - i * 16, made: "tiles" });
put("table", 250);
put("cot", 318);
put("fallenBot", 196);
put("helmets", 404);
put("cot", 486, true);
put("netmap", 560);
put("turnstile", 656);

// ---------- B. El túnel de los que no paran ----------
const TUBE = { from: 740, to: 1700 };
place("tube", TUBE.from, TUBE.to, 112, 0.11, 2, RAIL);
down(740);
floor("track", 762, 1678, RAIL);
down(1678);
put("signal", 800, false, -RAIL);
put("signal", 1640, true, -RAIL);
const niches = [0, 1, 2].map((i) => TUBE.from + 123 + i * 264);

// ---------- C. La estación cerrada ----------
place("station", 1700, 2190, 150, 0.2, 1);
floor("platform", 1700, 2190);
put("bench", 1790);
put("booth", 1880);
put("bench", 2096, true);

// ---------- D. La combinación ----------
place("station", 2190, 2840, 150, 0.22, 2);
floor("platform", 2190, 2840);
put("netmap", 2262);
block("rubble", 2330, 8, 40);
put("wagon", 2420, false, -6);
ledge("none", 2366, 33, 50);
ledge("none", 2416, 30, 52);
ledge("floor", 2500, 66, 190);
ledge("plank", 2470, 34, 44);
ledge("plank", 2680, 34, 44);
put("turnstile", 2770);

// ---------- E. El túnel roto ----------
place("tube", 2840, 3420, 112, 0.1, 5, RAIL);
down(2840);
floor("track", 2862, 2986, RAIL);
floor("track", 3020, 3172, RAIL);
floor("track", 3206, 3398, RAIL);
down(3398);
put("fallenBot", 2920, false, -RAIL);

// ---------- F. El tren de obra ----------
const STATION = 3420;
const TRAIN = { from: 3900, to: 4326 };
place("station", STATION, W, 150, 0.24, 0);
floor("platform", STATION, TRAIN.from - 4);
floor("track", TRAIN.from - 4, W, 30);
put("booth", 3520);
put("bench", 3640);
put("netmap", 3760);
for (const [x, w] of [[TRAIN.from, 138], [TRAIN.from + 146, 138], [TRAIN.from + 292, 176]]) blocks.push({ x, y: GROUND, w, h: 12, made: "car" });
// los enganches también se pisan
for (const x of [138, 284]) ledge("none", TRAIN.from + x - 2, 0, 12);
block("bulkhead", TRAIN.to - 56, 20, 8);
blocks.push({ x: TRAIN.to, y: GROUND - 62, w: 42, h: 62, made: "bulkhead" });

export const SUBTE: LevelPlan = {
  id: "subte", name: "El subte", w: W, h: H, ground: GROUND,
  under: "subway",
  deep: { y: GROUND + 78, made: "pit" },
  sky: { dawn: 0, light: 0.24, beams: 0 },
  start: { x: 2, y: GROUND - 96 },
  capsule: { x: 2, y: GROUND - 96, carried: true },
  beacons: [], mates: [],
  towers, blocks, ledges, decor, rooms,
  after: "plunge",
  trains: [{ from: TUBE.from + 24, to: TUBE.to - 24, y: GROUND + RAIL, every: 8.5, niches }],
  ride: { station: STATION, from: TRAIN.from, to: TRAIN.to, socket: "tren" },
  machines: {
    gates: [{ id: "reja", made: "door", x: 2178, y: GROUND, w: 12, h: 150 }],
    sockets: [{ id: "estacion", x: 2012, y: GROUND, time: 24, opens: "reja" }, { id: "tren", x: TRAIN.to - 22, y: GROUND, time: 30 }],
  },
  fires: [{ x: 220, y: GROUND - 2, size: 8 }, { x: 2352, y: GROUND - 8, size: 9 }],
  triggers: [
    { at: 20, here: true, foes: [sleeper(590)] },
    { at: 560, here: true, foes: [crawler(958, 112), crawler(1230, 112), sleeper(1300, RAIL)] },
    { at: 1180, foes: [mine(1560), mine(1590)] },
    { at: 1360, here: true, foes: [crawler(1560, 112), sleeper(1830), sleeper(1930, 0, 1)] },
    { at: 2210, foes: [shield(2540), guard(2580)] },
    { at: 2330, here: true, foes: [crawler(2600, 66 - 9), sleeper(2740)] },
    { at: 2480, foes: [drone(2760, 100), guard(2800)] },
    { at: 2720, here: true, foes: [crawler(2930, 112), crawler(3070, 112), crawler(3130, 112), sleeper(3270, RAIL), crawler(3350, 112)] },
    { at: 3440, foes: [guard(3680), shield(3720)] },
    { at: 3560, here: true, foes: [sleeper(3820), crawler(3700, 150)] },
  ],
  arenas: [
    {
      id: "toma", at: 2012, plug: "estacion", from: 1716, to: 2176,
      waves: [
        { left: 0, wait: 1.4, foes: [fromAbove("crawler", 1900, 1), fromAbove("crawler", 2110)] },
        { left: 0, foes: [guard(1700, 1), guard(1690, 1), fromAbove("guard", 2120)] },
        { left: 1, foes: [drone(1700, 96), hauler(1690, 104), fromAbove("crawler", 1960, 1)] },
        { left: 1, foes: [shield(1700, 1), fromAbove("guard", 2100)] },
      ],
    },
    {
      id: "tren", at: TRAIN.from + 60, plug: "tren", from: TRAIN.from, to: TRAIN.to, boss: true, quiet: true,
      waves: [
        { left: 0, wait: 3, foes: [fromAbove("guard", TRAIN.from + 60, 1), fromAbove("guard", TRAIN.from + 150, 1)] },
        { left: 0, foes: [fromAbove("crawler", TRAIN.from + 90, 1), fromAbove("crawler", TRAIN.from + 210, 1), drone(TRAIN.from - 20, 96)] },
        { left: 1, foes: [fromAbove("shield", TRAIN.from + 50, 1), hauler(TRAIN.from - 20, 104)] },
        { left: 0, wait: 4, foes: [{ kind: "borer", x: TRAIN.from - 300, y: GROUND, dir: 1 }] },
      ],
    },
  ],
  barrages: [],
  crates: [
    { x: 524, y: GROUND, holds: "medkit" }, { x: 540, y: GROUND, holds: "ammo" },
    { x: 1756, y: GROUND, holds: "ammo" }, { x: 2150, y: GROUND, holds: "medkit" },
    { x: 2812, y: GROUND, holds: "spark" }, { x: 3470, y: GROUND, holds: "medkit" }, { x: 3486, y: GROUND, holds: "ammo" }, { x: 3478, y: GROUND - 16 },
    { x: TRAIN.from + 24, y: GROUND, holds: "ammo" }, { x: TRAIN.from + 130, y: GROUND, holds: "medkit" },
  ],
  pickups: [{ kind: "ammo", x: 2600, y: GROUND - 66 }, { kind: "medkit", x: 3110, y: GROUND + RAIL }, { kind: "ammo", x: TRAIN.from + 196, y: GROUND }, { kind: "medkit", x: TRAIN.from + 246, y: GROUND }],
  checkpoints: [{ x: 700, y: GROUND }, { x: 1730, y: GROUND }, { x: 2226, y: GROUND }, { x: 2800, y: GROUND }, { x: 3446, y: GROUND }, { x: 3860, y: GROUND }],
  tips: [{ at: 770, text: "train" }, { at: 905, text: "crawler" }, { at: 1900, text: "socket" }, { at: 3930, text: "ride" }],
};
