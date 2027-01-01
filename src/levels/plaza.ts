import { createYard } from "@/levels/yard";
import type { LevelPlan } from "@/levels/types";

/**
 * Nivel 3: la plaza. El 207 entero sale del subte a recuperarla. Son tres balizas y se las puede atacar en cualquier orden.
 * Cuando cae la última parece que ya está; lo que sigue está en fall.ts, y hay que volver por donde se vino.
 */

const W = 2120;
const H = 368;
const GROUND = 272;
const { towers, blocks, ledges, decor, town, road, block, ledge, put, mound, bus, car, guard, shield, mine, drone } = createYard(GROUND, H);

town({ from: -30, to: W, gaps: [[640, 1540], [1730, 2130]], wide: [84, 58], tall: [82, 84], seed: 41, ruin: true, dim: 0.95, space: [26, 6] });
road(-80, [[W + 80, 0]]);

// ---------- El subte: de acá se sale y acá se vuelve ----------
block("concrete", -60, 130, 76);
put("subway", 150);
put("lamppost", 232);
block("barricade", 268, 12, 32);
put("trap", 352);
put("busstop", 410);
put("lamppost", 452);
mound(600, 64, 2);

// ---------- La plaza ----------
put("lamppost", 690);
block("barricade", 742, 12, 30);
put("tree", 802);
put("fountain", 858);
ledge("none", 823, 11, 70);
put("lamppost", 926);
block("steps", 966, 10, 236);
block("steps", 1000, 10, 168, 10);
put("obelisk", 1060, false, 20);
ledge("plank", 1150, 52, 46);
put("lamppost", 1236);
put("tree", 1290);
block("barricade", 1338, 12, 30);
car("carFlip", 1420);
put("lamppost", 1470);

// ---------- El otro lado ----------
bus("burntBus", 1584, true);
block("barricade", 1650, 12, 28);
put("lamppost", 1700);
ledge("plank", 1692, 31, 32);
ledge("plank", 1736, 60, 76);
put("newsstand", 1776);
put("lamppost", 1936);
put("trap", 1990);
block("concrete", 2064, 130, 76);

export const PLAZA: LevelPlan = {
  id: "plaza", name: "La plaza", w: W, h: H, ground: GROUND,
  sky: { dawn: 0.3, light: 0.64, beams: 9, heart: true },
  start: { x: 190, y: GROUND },
  capsule: null,
  shelter: 150, after: "briefing",
  beacons: [
    { x: 540, y: GROUND, from: -80, to: 720, calls: ["guard", "drone", "guard"], most: 3, every: 4, health: 92 },
    { x: 1108, y: GROUND - 20, from: 720, to: 1500, calls: ["guard", "mine", "drone", "shield"], most: 3, every: 4.2, health: 74, dome: true },
    { x: 1860, y: GROUND, from: 1500, to: W, calls: ["guard", "drone", "shield", "mine", "guard"], most: 4, every: 4, health: 90, dome: true },
  ],
  mates: [
    { x: 168, look: 0 }, { x: 214, look: 1 }, { x: 132, look: 2 }, { x: 112, look: 3 },
    { x: 258, look: 2, stay: true }, { x: 730, look: 3, stay: true }, { x: 884, look: 0, stay: true }, { x: 1326, look: 1, stay: true }, { x: 1640, look: 2, stay: true },
  ],
  towers, blocks, ledges, decor, rooms: [],
  fires: [{ x: 320, y: GROUND - 2, size: 10 }, { x: 640, y: GROUND - 10, size: 10 }, { x: 772, y: GROUND - 2, size: 9 }, { x: 1214, y: GROUND - 2, size: 12 }, { x: 1420, y: GROUND - 14, size: 12 }, { x: 1580, y: GROUND - 30, size: 16 }, { x: 1960, y: GROUND - 2, size: 11 }],
  triggers: [
    { at: 0, here: true, foes: [guard(400), guard(450), shield(490), drone(360, 94)] },
    { at: 240, foes: [guard(560), mine(590), guard(620)] },
    { at: 600, foes: [guard(960), mine(980), drone(940, 92), guard(1000)] },
    { at: 760, foes: [shield(1100), guard(1130)] },
    { at: 1200, foes: [shield(1500), guard(1530), drone(1480, 90)] },
    { at: 1380, foes: [guard(1690), mine(1720), mine(1750)] },
    { at: 1540, foes: [shield(1850), guard(1880), drone(1860, 90)] },
  ],
  arenas: [
    {
      id: "obelisco", at: 1010, from: 800, to: 1330,
      waves: [
        { left: 1, foes: [guard(1350), guard(1380), guard(780, 1)] },
        { left: 2, foes: [mine(780, 1), mine(760, 1), shield(1360), drone(1350, 96)] },
        { left: 2, foes: [guard(770, 1), guard(740, 1), shield(1360), drone(780, 96)] },
      ],
    },
  ],
  barrages: [{ from: 1210, to: 1560, every: 2 }],
  crates: [{ x: 478, y: GROUND, holds: "ammo" }, { x: 910, y: GROUND, holds: "medkit" }, { x: 1266, y: GROUND, holds: "ammo" }, { x: 1612, y: GROUND, holds: "medkit" }, { x: 1676, y: GROUND, holds: "ammo" }],
  pickups: [{ kind: "ammo", x: 1750, y: GROUND - 60 }, { kind: "medkit", x: 1173, y: GROUND - 52 }],
  checkpoints: [],
  tips: [{ at: 980, text: "dome" }],
};
