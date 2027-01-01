import { createYard } from "@/levels/yard";
import type { LevelPlan } from "@/levels/types";

/**
 * Nivel 2: el puente. Hay que cruzarlo entero, y está a pedazos: los huecos se saltan y abajo hay agua. La segunda baliza está
 * arriba de la torre, así que hay que trepar. Se bombardea por el medio, y aparecen los escuderos.
 */

const W = 2540;
const H = 368;
const GROUND = 272;
const { towers, blocks, ledges, decor, town, road, block, ledge, put, mound, bus, car, guard, shield, mine, drone } = createYard(GROUND, H);

town({ from: -30, to: W, gaps: [[316, 2190]], wide: [62, 44], tall: [58, 46], seed: 29, ruin: true, dim: 0.9, space: [22, 6] });
road(-80, [[424, 0]]);
road(2096, [[W + 80, 0]]);
/** Lo que queda de la calzada. */
const DECK: [from: number, to: number][] = [[424, 904], [952, 1196], [1246, 1336], [1386, 1684], [1736, 2096]];
for (const [a, b] of DECK) blocks.push({ x: a, y: GROUND, w: b - a, h: 26, made: "deck" });

// ---------- A. La cabecera ----------
block("concrete", -60, 130, 76);
put("flag", 44);
put("trap", 150);
put("lamppost", 196);
block("barricade", 222, 12, 32);
put("trap", 316);
put("trap", 344);
put("lamppost", 402);

// ---------- B. El primer tramo ----------
car("car", 500, true);
ledge("girder", 590, 34, 60);
ledge("girder", 596, 66, 48);
bus("burntBus", 704);
put("lamppost", 768);

// ---------- C. Los pedazos ----------
put("lamppost", 1000);
car("carFlip", 1068);
block("barricade", 1104, 12, 28);
put("lamppost", 1290);

// ---------- D. La torre ----------
block("barricade", 1404, 12, 28);
ledge("girder", 1442, 32, 46);
ledge("girder", 1512, 62, 48);
ledge("girder", 1442, 92, 46);
ledge("girder", 1446, 122, 124);
put("lamppost", 1636);

// ---------- E. El último tramo ----------
bus("bus", 1812);
put("trap", 1886);
put("lamppost", 1930);
block("barricade", 1990, 12, 30);
mound(2128, 64, 2);
put("lamppost", 2204);
put("streetclock", 2250);
put("lamppost", 2420);
block("concrete", 2484, 130, 76);

export const PUENTE: LevelPlan = {
  id: "puente", name: "El puente", w: W, h: H, ground: GROUND, deep: { y: GROUND + 34, made: "water" },
  sky: { dawn: 0.62, light: 0.7, beams: 5, heart: true },
  start: { x: 110, y: GROUND },
  capsule: null,
  beacons: [
    { x: 846, y: GROUND, from: -80, to: 928, calls: ["guard", "drone", "guard"], most: 3, every: 4.2, health: 90 },
    { x: 1508, y: GROUND - 122, from: 928, to: 1710, calls: ["drone", "mine", "guard"], most: 3, every: 4.4, health: 84 },
    { x: 2330, y: GROUND, from: 1710, to: W, calls: ["guard", "shield", "drone", "mine"], most: 3, every: 4, health: 124 },
  ],
  mates: [
    { x: 78, look: 0 }, { x: 138, look: 1 }, { x: 52, look: 2 }, { x: 212, look: 3, stay: true }, { x: 20, look: 1, stay: true },
    { x: 1078, look: 3, hurt: true }, { x: 1978, look: 0, stay: true },
  ],
  towers, blocks, ledges, decor, rooms: [],
  spans: [{ from: -262, to: 620, up: 172, sag: 132 }, { from: 620, to: 1508, up: 172, sag: 132 }, { from: 1508, to: 2396, up: 172, sag: 132 }],
  fires: [{ x: 120, y: GROUND - 2, size: 9 }, { x: 500, y: GROUND - 15, size: 10 }, { x: 700, y: GROUND - 30, size: 16 }, { x: 1068, y: GROUND - 14, size: 11 }, { x: 1660, y: GROUND - 2, size: 11 }, { x: 1830, y: GROUND - 30, size: 10 }, { x: 2160, y: GROUND - 12, size: 10 }, { x: 2460, y: GROUND - 2, size: 12 }],
  triggers: [
    { at: 0, here: true, foes: [guard(330), guard(392), drone(300, 96)] },
    { at: 200, foes: [shield(500), guard(540)] },
    { at: 360, foes: [guard(640), drone(620, 92)] },
    { at: 520, foes: [mine(780), mine(810), shield(830)] },
    { at: 950, foes: [guard(1180), drone(1200, 92)] },
    { at: 1060, foes: [drone(1300, 86), guard(1310)] },
    { at: 1250, foes: [mine(1480), guard(1500)] },
    { at: 1700, foes: [shield(1990), guard(2020)] },
    { at: 1800, foes: [drone(2120, 90), mine(2130), mine(2160)] },
    { at: 1960, foes: [shield(2200), shield(2230), guard(2260)] },
  ],
  arenas: [
    {
      id: "cabecera", at: 2150, from: 1980, to: 2484,
      waves: [
        { left: 1, foes: [shield(2520), guard(2550), mine(1990, 1)] },
        { left: 2, foes: [guard(1990, 1), guard(1960, 1), drone(2530, 90)] },
        { left: 2, foes: [shield(2520), shield(2550), drone(1980, 90), mine(1990, 1)] },
      ],
    },
  ],
  barrages: [{ from: 964, to: 1400, every: 2.1 }],
  crates: [{ x: 440, y: GROUND, holds: "ammo" }, { x: 970, y: GROUND, holds: "medkit" }, { x: 1430, y: GROUND, holds: "ammo" }, { x: 1750, y: GROUND, holds: "medkit" }, { x: 2046, y: GROUND, holds: "ammo" }],
  pickups: [{ kind: "ammo", x: 620, y: GROUND - 66 }, { kind: "medkit", x: 1466, y: GROUND - 92 }],
  checkpoints: [],
  tips: [{ at: 300, text: "shield" }, { at: 860, text: "water" }, { at: 966, text: "barrage" }, { at: 1400, text: "climb" }, { at: 2120, text: "dome" }],
};
