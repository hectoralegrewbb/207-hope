import { createYard } from "@/levels/yard";
import type { LevelPlan } from "@/levels/types";

/**
 * Nivel 5: la avenida. Gary ya tiene la cápsula y cruza lo que quedó de la ciudad hasta la boca del subte. Del grupo que lo
 * esperaba quedó el camión.
 *
 * Medidas útiles: solo, Gary salta 56 de alto; con la cápsula, 42. Un toque corto de salto, 36 y 29. Los pasos obligados tienen
 * hasta 24.
 */

const W = 4360;
const H = 368;
const GROUND = 272;
const { towers, blocks, ledges, decor, town, road, block, ledge, put, mound, bus, guard, shield, mine, drone, hauler } = createYard(GROUND, H);

// donde la calle se abre se ve el cielo
town({ from: -30, to: W, gaps: [[2096, 2772], [3560, 4130]], wide: [92, 62], tall: [84, 96], seed: 3, ruin: true, dim: 0.97, space: [34, 6] });
road(-80, [[2880, 0], [2904, 8], [2992, 16], [3016, 8], [3150, 0], [3174, 8], [3270, 16], [3294, 8], [W + 80, 0]]);

// ---------- A. A cuestas ----------
block("concrete", -60, 130, 76);
block("concrete", 16, 42, 22);
// la que los bajó de la nave
put("escapePod", 104);
put("lamppost", 164);
block("barricade", 184, 12, 30);
put("busstop", 262);
bus("bus", 352);
put("fallenBot", 420);
mound(520, 76, 3);

// ---------- El camión del 207 ----------
put("grave", 640);
put("grave", 658, true);
put("grave", 676);
put("truck", 748);
put("flag", 812);

// ---------- B. Pasando el camión ----------
block("barricade", 948, 12, 30);
block("concrete", 1064, 20, 112);
block("concrete", 1096, 20, 52, 20);
put("lamppost", 1030);
put("newsstand", 1250);
mound(1322, 88, 3);
put("phone", 1430);

// ---------- C. La emboscada ----------
block("barricade", 1628, 12, 28);
bus("burntBus", 1716, true);
ledge("balcony", 1776, 62, 72);
put("streetclock", 1880);
block("barricade", 1924, 12, 28);
ledge("balcony", 1608, 62, 60);

// ---------- D. El edificio partido ----------
const HOUSE = { x: 2120, w: 640, top: 124 };
block("wall", HOUSE.x, HOUSE.top - 46, 10, 46);
block("wall", HOUSE.x + HOUSE.w - 10, HOUSE.top - 46, 10, 46);
block("concrete", HOUSE.x - 12, 14, HOUSE.w + 24, HOUSE.top);
ledge("floor", 2190, 22, 44);
ledge("floor", 2236, 58, 150);
ledge("floor", 2440, 58, 130);
ledge("floor", 2610, 58, 96);
block("barricade", 2472, 12, 28);

// ---------- E. El bombardeo ----------
put("burntBus", 2944, false, -16);
put("lamppost", 3080);
put("fallenBot", 3110, true);
put("busstop", 3222, false, -16);
block("barricade", 3352, 12, 28);

// ---------- F. La plaza ----------
put("column", 3628);
ledge("none", 3619, 36, 18);
put("column", 3960);
ledge("none", 3951, 36, 18);
ledge("plank", 3660, 34, 46);
ledge("plank", 3884, 34, 46);
put("subway", 4262);
put("flag", 4196);

export const AVENUE: LevelPlan = {
  id: "avenida", name: "La avenida", w: W, h: H, ground: GROUND,
  sky: { dawn: 0, light: 0.64, beams: 9 },
  start: { x: 70, y: GROUND },
  capsule: { x: 70, y: GROUND, carried: true },
  exit: 4250,
  beacons: [], mates: [],
  towers, blocks, ledges, decor,
  rooms: [
    { x: HOUSE.x + 2, y: GROUND - HOUSE.top + 2, w: HOUSE.w - 4, h: HOUSE.top - 2, light: 0.16, seed: 3 },
  ],
  fires: [
    { x: 92, y: GROUND - 30, size: 12 }, { x: 150, y: GROUND - 2, size: 11 }, { x: 448, y: GROUND - 2, size: 9 }, { x: 772, y: GROUND - 36, size: 10 }, { x: 890, y: GROUND - 2, size: 9 }, { x: 1196, y: GROUND - 2, size: 13 }, { x: 1484, y: GROUND - 2, size: 10 },
    { x: 1712, y: GROUND - 30, size: 15 }, { x: 2060, y: GROUND - 2, size: 12 }, { x: 2944, y: GROUND - 15, size: 16 }, { x: 3120, y: GROUND - 2, size: 10 }, { x: 3330, y: GROUND - 2, size: 13 }, { x: 3590, y: GROUND - 2, size: 10 }, { x: 4010, y: GROUND - 2, size: 12 },
  ],
  triggers: [
    { at: 210, foes: [drone(430, 78)] },
    { at: 330, foes: [guard(590)] },
    { at: 470, foes: [guard(700), drone(740, 84)] },
    { at: 900, foes: [guard(1110), guard(1150)] },
    { at: 1120, foes: [drone(1360, 86), mine(1420), mine(1448)] },
    { at: 1240, foes: [mine(1500), mine(1530), guard(1540)] },
    { at: 2150, foes: [mine(2400), mine(2430)] },
    { at: 2260, foes: [shield(2500)] },
    { at: 2420, foes: [mine(2660), guard(2690), shield(2720)] },
    { at: 2860, foes: [drone(3120, 92)] },
    { at: 3040, foes: [drone(3300, 88), guard(3320)] },
    { at: 3240, foes: [guard(3470), shield(3500)] },
  ],
  arenas: [
    {
      id: "emboscada", at: 1740, from: 1566, to: 1970,
      waves: [
        { left: 0, foes: [guard(1990), guard(2016), drone(1540, 90)] },
        { left: 0, foes: [guard(1546, 1), mine(1530, 1), hauler(2000, 104)] },
        { left: 1, foes: [shield(1996), guard(1540, 1), drone(2000, 84), hauler(1530, 104)] },
      ],
    },
    { id: "plaza", at: 3770, from: 3600, to: 3990, boss: true, waves: [{ left: 0, foes: [{ kind: "walker", x: 4040, y: GROUND, dir: -1 }] }] },
  ],
  barrages: [{ from: 2830, to: 3440, every: 1.5 }],
  crates: [
    { x: 486, y: GROUND, holds: "medkit" }, { x: 502, y: GROUND }, { x: 494, y: GROUND - 16 },
    { x: 1288, y: GROUND, holds: "ammo" }, { x: 2034, y: GROUND, holds: "medkit" }, { x: 2050, y: GROUND, holds: "ammo" }, { x: 3420, y: GROUND, holds: "medkit" }, { x: 3436, y: GROUND, holds: "spark" },
  ],
  pickups: [{ kind: "medkit", x: 2300, y: GROUND - 58 }, { kind: "spark", x: 2660, y: GROUND - 58 }, { kind: "ammo", x: 3683, y: GROUND - 34 }, { kind: "ammo", x: 3907, y: GROUND - 34 }],
  checkpoints: [{ x: 880, y: GROUND }, { x: 1464, y: GROUND }, { x: 2090, y: GROUND }, { x: 2800, y: GROUND }, { x: 3500, y: GROUND }],
  tips: [{ at: 20, text: "drop" }, { at: 300, text: "hands" }, { at: 1700, text: "hauler" }, { at: 2840, text: "barrage" }, { at: 3660, text: "boss" }],
};
