import { createYard } from "@/levels/yard";
import type { Block, Ledge, LevelPlan, PoolPlan, Room, SewerRoom, Spawn } from "@/levels/types";

/**
 * Nivel 7: las cloacas. La corriente se llevó la cápsula: Gary la sigue por la luz. Después viene lo de siempre, con ella a
 * cuestas, y al final un pozo que se llena. El piso está abajo de todo porque el nivel termina 600 más arriba.
 *
 * Sin la cápsula Gary salta 56; con ella, 42. En el pozo las rejas van cada 30.
 */

const W = 4040;
const H = 944;
const GROUND = 832;
const { towers, blocks, ledges, decor, block, ledge, put, guard, shield, mine, drone, hauler } = createYard(GROUND, H);
const rooms: Room[] = [];

const floor = (from: number, to: number, drop = 0) => void blocks.push({ x: from, y: GROUND + drop, w: to - from, h: H - GROUND - drop, made: "stone" });
function place(made: SewerRoom, from: number, to: number, tall: number, light: number, seed = 0, drop = 0) {
  rooms.push({ x: from, y: GROUND - tall, w: to - from, h: tall + drop, light, seed, made });
  blocks.push({ x: from, y: GROUND - tall - 260, w: to - from, h: 260, made: "arch" });
}
const crawler = (x: number, up: number): Spawn => ({ kind: "crawler", x, y: GROUND - up, dir: -1 });
const hunter = (x: number, up: number, dir: 1 | -1 = 1): Spawn => ({ kind: "hunter", x, y: GROUND - up, dir });
const sleeper = (x: number, dir: 1 | -1 = -1): Spawn => ({ kind: "sleeper", x, y: GROUND, dir });
const fromAbove = (kind: Spawn["kind"], x: number, dir: 1 | -1 = -1): Spawn => ({ kind, x, y: GROUND, dir, sky: true });
const pools: PoolPlan[] = [];
/** Un pozo de agua contaminada en el piso. */
function pit(from: number, to: number) { pools.push({ from, to, y: GROUND + 20 }); }

// ---------- A. Atrás de la luz ----------
const SHORE = 1420;
place("vaultway", -60, SHORE + 40, 150, 0.13, 1);
floor(-60, 1700);
blocks.push({ x: -60, y: GROUND - 150, w: 66, h: 150, made: "pier" });
put("bars", 96);
block("rubble", 250, 8, 60);
block("rubble", 262, 8, 34, 8);
block("stone", 470, 17, 86);
block("stone", 488, 17, 50, 17);
put("drum", 440);
ledge("grille", 610, 42, 70);
ledge("grille", 720, 74, 84);
put("spout", 690, false, 96);
// de a 16: también la suben los robots
for (let i = 0; i < 3; i++) block("stone", 866 + i * 18, 16, 150 - i * 30, i * 16);
ledge("duct", 1060, 62, 150);
put("drum", 1106);
put("drum", 1122);
put("wheel", 1290);

// ---------- B. El reflector ----------
place("pipe", SHORE + 40, 2100, 128, 0.12, 3);
floor(1734, 1864);
floor(1898, 2100);
pit(1700, 1734);
pit(1864, 1898);
put("spout", 1560, false, 70);
put("drum", 1640);

// ---------- C. La pileta ----------
const BASIN = { from: 2480, to: 2730, deep: 42 };
place("cistern", 2100, 2860, 176, 0.18, 2);
floor(2100, BASIN.from);
[14, 28].forEach((d, i) => { floor(BASIN.from + i * 16, BASIN.from + (i + 1) * 16, d); floor(BASIN.to - (i + 1) * 16, BASIN.to - i * 16, d); });
floor(BASIN.from + 32, BASIN.to - 32, BASIN.deep);
pools.push({ from: BASIN.from, to: BASIN.to, y: GROUND + 9, drain: { socket: "desague", y: GROUND + BASIN.deep + 10 } });
floor(BASIN.to, 2990);
put("wheel", 2290);
ledge("grille", 2150, 40, 60);
put("drum", 2410);

// ---------- D. Los caños ----------
place("pipe", 2860, 3600, 128, 0.11, 8);
floor(3024, 3180);
floor(3214, 3620);
pit(2990, 3024);
pit(3180, 3214);
put("spout", 2930, false, 74);
put("drum", 3330);

// ---------- E. El pozo ----------
const WELL = { from: 3600, to: 3900, up: 600 };
rooms.push({ x: WELL.from, y: GROUND - WELL.up - 130, w: WELL.to - WELL.from, h: WELL.up + 130, light: 0.24, seed: 4, made: "shaft" });
floor(3620, W);
blocks.push({ x: WELL.from - 60, y: 60, w: 60, h: GROUND - 128 - 60, made: "pier" });
blocks.push({ x: WELL.to, y: 60, w: W - WELL.to, h: GROUND - 60, made: "pier" });
/** Las rejas, de abajo para arriba: dónde empieza cada una y cuánto mide. */
const RUNGS: [x: number, w: number, made?: Ledge["made"]][] = [
  [3632, 74], [3716, 66], [3794, 84], [3716, 62], [3640, 60], [3606, 70, "duct"], [3684, 58], [3752, 64], [3826, 74], [3750, 62],
  [3674, 60], [3602, 66], [3676, 66], [3752, 60], [3818, 82, "duct"], [3744, 62], [3672, 58], [3606, 62], [3676, 64],
];
RUNGS.forEach(([x, w, made = "grille"], i) => ledge(made, x, 30 * (i + 1), w));
const TOP = GROUND - WELL.up;
blocks.push({ x: 3752, y: TOP, w: 148, h: 14, made: "stone" });

export const CLOACAS: LevelPlan = {
  id: "cloacas", name: "Las cloacas", w: W, h: H, ground: GROUND,
  under: "sewer", health: 5,
  sky: { dawn: 0, light: 0.2, beams: 0 },
  start: { x: 60, y: GROUND },
  capsule: { x: SHORE, y: GROUND, adrift: true },
  hatch: { x: 3850, y: TOP },
  beacons: [], mates: [],
  towers, blocks: blocks as Block[], ledges, decor, rooms,
  water: {
    pools,
    canal: { from: -60, to: SHORE - 10, y: GROUND + 17, shore: SHORE },
    flood: {
      at: WELL.from + 26, from: WELL.from, to: WELL.to, y: GROUND + 46, top: TOP + 46, gate: "reja",
      foes: [{ up: 150, foes: [drone(3880, 300)] }, { up: 300, foes: [drone(3620, 450), drone(3880, 470)] }, { up: 450, foes: [drone(3760, 640)] }],
    },
  },
  machines: {
    gates: [{ id: "reja", made: "door", x: WELL.from - 14, y: GROUND, w: 12, h: 128, open: true }],
    sockets: [{ id: "desague", x: 2336, y: GROUND, time: 26 }],
    lasers: [
      { x: 2956, y: GROUND, h: 128, on: 1.5, off: 2.3, at: 0, spill: true },
      { x: 3104, y: GROUND, h: 128, on: 1.5, off: 2.3, at: 0.5, spill: true },
      { x: 3282, y: GROUND, h: 128, on: 1.3, off: 2, at: 0.2, spill: true },
      { x: 3322, y: GROUND, h: 128, on: 1.3, off: 2, at: 0.55, spill: true },
    ],
  },
  fires: [],
  triggers: [
    { at: 240, foes: [guard(520)] },
    { at: 330, here: true, foes: [crawler(560, 150)] },
    { at: 520, foes: [mine(820), guard(860)] },
    { at: 700, here: true, foes: [crawler(840, 150), crawler(1010, 150)] },
    { at: 760, foes: [drone(1100, 90), guard(1120)] },
    { at: 1000, foes: [shield(1330), mine(1360)] },
    { at: 1470, here: true, foes: [hunter(1640, 96), sleeper(1960)] },
    { at: 1800, here: true, foes: [crawler(1990, 128)] },
    { at: 2795, here: true, foes: [crawler(2920, 128), hunter(3400, 96, -1), sleeper(3460)] },
    { at: 2900, foes: [mine(3160)] },
    { at: 3120, here: true, foes: [crawler(3240, 128), crawler(3520, 128)] },
  ],
  arenas: [
    {
      id: "pileta", at: 2336, plug: "desague", from: 2116, to: 2474,
      waves: [
        { left: 0, wait: 1.2, foes: [guard(2100, 1), mine(2090, 1)] },
        { left: 0, foes: [shield(2560), fromAbove("crawler", 2200, 1)] },
        { left: 1, foes: [guard(2560), guard(2100, 1), hauler(2580, 104)] },
        { left: 1, foes: [fromAbove("crawler", 2260, 1), fromAbove("crawler", 2430), drone(2090, 90), shield(2100, 1)] },
      ],
    },
  ],
  barrages: [],
  crates: [
    { x: 400, y: GROUND, holds: "ammo" }, { x: 946, y: GROUND - 48, holds: "medkit" }, { x: 1250, y: GROUND, holds: "ammo" },
    { x: 1936, y: GROUND, holds: "spark" }, { x: 2180, y: GROUND - 40, holds: "ammo" }, { x: 2810, y: GROUND, holds: "medkit" }, { x: 2826, y: GROUND, holds: "ammo" },
    { x: 3540, y: GROUND, holds: "medkit" },
  ],
  pickups: [{ kind: "ammo", x: 760, y: GROUND - 74 }, { kind: "medkit", x: 1140, y: GROUND - 62 }, { kind: "medkit", x: 2452, y: GROUND }],
  checkpoints: [{ x: 660, y: GROUND }, { x: 1450, y: GROUND }, { x: 2136, y: GROUND }, { x: 2780, y: GROUND }, { x: 3480, y: GROUND }],
  tips: [{ at: 90, text: "adrift" }, { at: 1500, text: "hunter" }, { at: 1670, text: "foul" }, { at: 2230, text: "drain" }],
};
