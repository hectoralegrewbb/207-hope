import { createYard } from "@/levels/yard";
import type { LevelPlan } from "@/levels/types";

/**
 * Nivel 1: el barrio. Arranca con la pelea empezada: el 207 ya está en la calle y hay que limpiar tres cuadras. Casas bajas,
 * mucho cielo todavía. Acá se aprende todo lo básico: tirar, esquivar, los núcleos, las balizas y levantar a los demás.
 */

const W = 2660;
const H = 368;
const GROUND = 272;
const { towers, blocks, ledges, decor, town, road, block, ledge, put, mound, bus, car, guard, mine, drone } = createYard(GROUND, H);

town({ from: -30, to: W, gaps: [[1690, 1830], [2250, 2540]], wide: [56, 42], tall: [46, 34], seed: 11, ruin: true, dim: 0.86, space: [26, 8] });
road(-80, [[W + 80, 0]]);

// ---------- A. La trinchera ----------
block("concrete", -60, 130, 76);
put("truck", 74);
put("flag", 128);
block("barricade", 222, 12, 34);
put("trap", 288);
put("lamppost", 330);
car("car", 392);
put("tree", 462);
put("lamppost", 530);
bus("burntBus", 606, true);
mound(690, 70, 2);
put("lamppost", 742);
put("trap", 898);
put("lamppost", 950);

// ---------- B. La cuadra ----------
put("newsstand", 1054);
put("lamppost", 1096);
block("barricade", 1166, 12, 30);
ledge("plank", 1204, 32, 34);
ledge("balcony", 1244, 62, 78);
car("carFlip", 1306, true);
put("tree", 1372);
put("lamppost", 1422);
put("trap", 1470);
put("busstop", 1516);
put("lamppost", 1672);

// ---------- C. La esquina ----------
put("streetclock", 1760);
put("phone", 1846);
put("lamppost", 1884);
block("barricade", 1962, 12, 30);
bus("bus", 2078);
put("lamppost", 2160);
block("barricade", 2206, 12, 28);
ledge("plank", 2264, 33, 46);
ledge("plank", 2326, 64, 92);
ledge("plank", 2434, 33, 46);
put("lamppost", 2516);
put("tree", 2566);
block("concrete", 2604, 130, 76);

export const BARRIO: LevelPlan = {
  id: "barrio", name: "El barrio", w: W, h: H, ground: GROUND,
  sky: { dawn: 1, light: 0.76, beams: 1, heart: true },
  start: { x: 156, y: GROUND },
  capsule: null,
  beacons: [
    { x: 826, y: GROUND, from: -80, to: 1000, calls: ["guard", "drone", "guard"], most: 3, every: 4.6, health: 72 },
    { x: 1594, y: GROUND, from: 1000, to: 1740, calls: ["guard", "mine", "drone", "guard"], most: 3, every: 4.2, health: 90 },
    { x: 2372, y: GROUND, from: 1740, to: W, calls: ["guard", "drone", "mine", "guard"], most: 3, every: 4, health: 118 },
  ],
  mates: [
    { x: 118, look: 0 }, { x: 186, look: 1 }, { x: 212, look: 3, stay: true },
    { x: 1146, look: 2, hurt: true },
    { x: 1950, look: 3, stay: true }, { x: 2194, look: 0, stay: true },
  ],
  towers, blocks, ledges, decor, rooms: [],
  fires: [{ x: 102, y: GROUND - 34, size: 8 }, { x: 392, y: GROUND - 15, size: 9 }, { x: 600, y: GROUND - 30, size: 15 }, { x: 902, y: GROUND - 2, size: 9 }, { x: 1306, y: GROUND - 14, size: 11 }, { x: 1540, y: GROUND - 2, size: 9 }, { x: 1800, y: GROUND - 2, size: 13 }, { x: 2100, y: GROUND - 30, size: 9 }, { x: 2490, y: GROUND - 2, size: 11 }],
  triggers: [
    { at: 0, here: true, foes: [guard(404), guard(470), drone(330, 92)] },
    { at: 250, foes: [guard(520)] },
    { at: 360, foes: [guard(600), drone(640, 84)] },
    { at: 520, foes: [guard(760), guard(800), drone(790, 92)] },
    { at: 940, foes: [guard(1260), guard(1300), drone(1250, 90)] },
    { at: 1130, foes: [mine(1400), mine(1430), guard(1460)] },
    { at: 1300, foes: [drone(1560, 88), guard(1580), guard(1610)] },
    { at: 1740, foes: [guard(2060), guard(2100), drone(2060, 90)] },
    { at: 1880, foes: [mine(2150), mine(2180), guard(2200)] },
    { at: 2030, foes: [guard(2290), guard(2320), drone(2300, 84)] },
  ],
  arenas: [
    {
      id: "esquina", at: 2180, from: 2000, to: 2600,
      waves: [
        { left: 1, foes: [guard(2640), guard(2670), mine(2010, 1), mine(1990, 1)] },
        { left: 2, foes: [guard(2000, 1), guard(1970, 1), drone(2640, 90)] },
        { left: 2, foes: [guard(2640), guard(2670), guard(2000, 1), drone(1990, 90)] },
      ],
    },
  ],
  barrages: [],
  crates: [{ x: 496, y: GROUND, holds: "ammo" }, { x: 1120, y: GROUND }, { x: 1136, y: GROUND, holds: "ammo" }, { x: 1452, y: GROUND, holds: "medkit" }, { x: 1906, y: GROUND, holds: "medkit" }, { x: 1922, y: GROUND, holds: "ammo" }],
  pickups: [{ kind: "ammo", x: 1292, y: GROUND - 62 }, { kind: "medkit", x: 2372, y: GROUND - 64 }],
  checkpoints: [],
  tips: [{ at: 0, text: "first" }, { at: 232, text: "dodge" }, { at: 350, text: "jump" }, { at: 470, text: "rifle" }, { at: 590, text: "core" }, { at: 700, text: "beacon" }, { at: 880, text: "aim" }, { at: 1040, text: "mate" }, { at: 1230, text: "mine" }],
};
