import { createYard } from "@/levels/yard";
import type { LevelPlan, Spawn } from "@/levels/types";

/**
 * Nivel 4: la nave. Suben los cinco del 207, y cada tramo se queda con uno: el montacargas, el hangar, la línea donde los
 * arman y la bahía. En la cámara está lo que vinieron a buscar.
 *
 * Todo lo que tapa por arriba es `ceiling`. Con la cápsula encima Gary salta un hueco de 40; solo, uno de 90.
 */

const W = 4340;
const H = 368;
const GROUND = 272;
/** Cuánto lugar hay arriba de la calle en cada tramo. */
const ROOF = { hangar: 190, line: 120, tunnel: 84, chamber: 190, exit: 96, bay: 130 };
const DOOR = 62;
const LIFT = { from: 80, cut: 250, to: 560 };
const VAULT = { x: 2990, w: 60 };
const { blocks, ledges, decor, block, ledge, put, guard, shield, mine, drone, hauler } = createYard(GROUND, H);

/** El piso de la nave, entre hueco y hueco. */
const floor = (from: number, to: number) => void blocks.push({ x: from, y: GROUND, w: to - from, h: H - GROUND, made: "hull" });
const roof = (from: number, to: number, up: number) => void blocks.push({ x: from, y: -70, w: to - from, h: GROUND - up + 70, made: "ceiling" });
/** Se descuelga del techo. */
const drop = (s: Spawn): Spawn => ({ ...s, sky: true });

block("lift", LIFT.from, 30, LIFT.cut - LIFT.from, -30);
block("lift", LIFT.cut, 30, LIFT.to - LIFT.cut, -30);

// ---------- A. El hangar ----------
floor(560, 1590);
roof(560, 572, DOOR);
roof(572, 1290, ROOF.hangar);
put("cargo", 760);
ledge("none", 733, 22, 56);
ledge("none", 741, 41, 38);
put("racks", 868);
put("cargo", 1006, true);
ledge("none", 979, 22, 56);
ledge("none", 989, 41, 38);
put("racks", 1120, true);
roof(1290, 1306, DOOR);

// ---------- B. La línea ----------
roof(1306, 2120, ROOF.line);
floor(1640, 1900);
floor(1950, 2010);
ledge("grate", 2010, 0, 86);

// ---------- C. El túnel ----------
floor(2096, 3600);
roof(2120, 2700, ROOF.tunnel);

// ---------- D. La cámara ----------
roof(2700, 3280, ROOF.chamber);
put("pedestal", VAULT.x);
roof(3280, 3292, DOOR);

// ---------- E. La salida ----------
roof(3292, 3800, ROOF.exit);
floor(3636, W + 80);

// ---------- F. La bahía ----------
roof(3800, 4270, ROOF.bay);
put("cargo", 3900);
ledge("none", 3873, 22, 56);

const town = createYard(GROUND + 34, H);
town.town({ from: -60, to: 1000, gaps: [], wide: [84, 60], tall: [96, 120], seed: 41, ruin: true, dim: 0.95, space: [20, 4] });

export const NAVE: LevelPlan = {
  id: "nave", name: "La nave", w: W, h: H, ground: GROUND,
  deep: { y: GROUND + 50, made: "void" },
  sky: { dawn: 0, light: 0.7, beams: 9 }, altitude: 640,
  start: { x: 340, y: GROUND },
  capsule: { x: VAULT.x, y: GROUND, sealed: "camara", opens: "salida" },
  exit: 4164,
  beacons: [],
  // el que se queda en cada tramo está en `farewells`
  mates: [{ x: 168, look: 0, stay: true }, { x: 292, look: 1 }, { x: 392, look: 2 }, { x: 446, look: 3 }],
  farewells: [
    { kind: "broken", look: 0, at: 0.6, cut: LIFT.cut },
    { kind: "door", look: 3, at: 1150, gate: "hangar" },
    { kind: "hand", look: 1, from: 2010, to: 2096 },
    { kind: "launch", look: 2, console: 4086, pod: 4186 },
  ],
  lift: { from: LIFT.from, to: LIFT.to, time: 34, town: town.towers },
  machines: {
    belts: [{ x: 1410, y: GROUND, w: 180, speed: -44 }, { x: 1700, y: GROUND, w: 200, speed: 48 }],
    presses: [{ x: 1462, y: GROUND, w: 36, every: 2.9, at: 0.1 }, { x: 1534, y: GROUND, w: 36, every: 2.9, at: 0.56 }, { x: 1756, y: GROUND, w: 36, every: 2.7, at: 0.3 }, { x: 1836, y: GROUND, w: 36, every: 2.7, at: 0.78 }],
    lasers: [
      { x: 2262, y: GROUND, h: ROOF.tunnel, on: 1, off: 1.9, at: 0 }, { x: 2330, y: GROUND, h: ROOF.tunnel, on: 1, off: 1.9, at: 0.5 }, { x: 2524, y: GROUND, h: ROOF.tunnel, on: 1.1, off: 1.7, at: 0.2 },
      { x: 3428, y: GROUND, h: ROOF.exit, on: 1, off: 2.1, at: 0.4 }, { x: 3524, y: GROUND, h: ROOF.exit, on: 1, off: 2.1, at: 0.9 },
    ],
    gates: [
      { id: "muelle", made: "door", x: 560, y: GROUND, w: 12, h: DOOR }, { id: "hangar", made: "door", x: 1290, y: GROUND, w: 16, h: DOOR, open: true }, { id: "barrera", made: "barrier", x: 2684, y: GROUND, w: 12, h: ROOF.tunnel },
      { id: "camara", made: "vault", x: VAULT.x - VAULT.w / 2, y: GROUND, w: VAULT.w, h: 66 }, { id: "salida", made: "door", x: 3280, y: GROUND, w: 12, h: DOOR }, { id: "bote", made: "hatch", x: 4170, y: GROUND, w: 22, h: 30 },
    ],
    consoles: [{ x: 2590, y: GROUND, opens: "barrera" }],
  },
  after: "descent",
  towers: [], blocks, ledges, decor,
  rooms: [
    { x: -80, y: GROUND - 210, w: 652, h: 210, light: 0.4, seed: 5, made: "dock" },
    { x: 572, y: GROUND - ROOF.hangar, w: 734, h: ROOF.hangar, light: 0.42, seed: 3, made: "hangar" },
    { x: 1306, y: GROUND - ROOF.line, w: 814, h: ROOF.line, light: 0.4, seed: 7, made: "line" },
    { x: 2120, y: GROUND - ROOF.tunnel, w: 580, h: ROOF.tunnel, light: 0.22, seed: 4, made: "tunnel" },
    { x: 2700, y: GROUND - ROOF.chamber, w: 592, h: ROOF.chamber, light: 0.4, seed: VAULT.x - 2700, made: "chamber" },
    { x: 3292, y: GROUND - ROOF.exit, w: 508, h: ROOF.exit, light: 0.26, seed: 9, made: "tunnel" },
    { x: 3800, y: GROUND - ROOF.bay, w: 470, h: ROOF.bay, light: 0.4, seed: 6, made: "bay" },
  ],
  fires: [],
  triggers: [
    { at: 650, foes: [guard(900), guard(930)] },
    { at: 770, foes: [drop(guard(930)), drone(1060, 92)] },
    { at: 900, foes: [shield(1120), guard(1150)] },
    { at: 1010, foes: [drop(guard(1110)), drop(guard(930, 1)), drone(1230, 100)] },
    { at: 1430, foes: [guard(1660), guard(1690)] },
    { at: 1560, foes: [guard(1790), drone(1830, 80)] },
    { at: 1690, foes: [shield(1980), guard(1964)] },
    { at: 2030, here: true, foes: [{ kind: "turret", x: 2400, y: GROUND - ROOF.tunnel }, { kind: "turret", x: 2462, y: GROUND - ROOF.tunnel }] },
    { at: 2206, foes: [mine(2440), guard(2480)] },
    { at: 2350, foes: [mine(2640), guard(2660)] },
    { at: 3318, foes: [guard(3580), guard(3590)] },
    { at: 3440, foes: [shield(3720), drone(3760, 74)] },
    { at: 3640, foes: [mine(3830), guard(3850)] },
  ],
  arenas: [
    {
      id: "subida", at: 0, from: LIFT.from, to: LIFT.to, quiet: true,
      waves: [
        { left: 0, wait: 3.4, foes: [drop(guard(190, 1)), drop(guard(470))] },
        { left: 0, wait: 2, foes: [drop(drone(150, 92)), drop(drone(500, 92)), drop(guard(400))] },
        { left: 1, wait: 3, foes: [drop(shield(480)), drop(guard(290, 1))] },
        { left: 1, wait: 4, foes: [drop(guard(320, 1)), drop(drone(430, 96)), drop(mine(510))] },
        { left: 1, wait: 3, foes: [drop(shield(510)), drop(guard(330, 1))] },
      ],
    },
    { id: "custodio", at: 2862, from: 2716, to: 3264, boss: true, opens: "camara", waves: [{ left: 0, wait: 1.2, foes: [{ kind: "keeper", x: VAULT.x, y: GROUND }] }] },
    {
      id: "bahia", at: 3960, from: 3812, to: 4262, opens: "bote",
      waves: [
        { left: 0, foes: [guard(3790, 1), guard(3770, 1), drop(guard(4110))] },
        { left: 1, foes: [hauler(3780, 96), drop(mine(4060)), shield(3780, 1)] },
        { left: 1, foes: [drop(guard(4120)), guard(3780, 1), drone(3770, 84)] },
      ],
    },
  ],
  barrages: [],
  crates: [
    { x: 1046, y: GROUND, holds: "medkit" }, { x: 1062, y: GROUND, holds: "ammo" }, { x: 1978, y: GROUND, holds: "ammo" }, { x: 2642, y: GROUND, holds: "medkit" }, { x: 2658, y: GROUND, holds: "ammo" },
    { x: 3742, y: GROUND, holds: "medkit" }, { x: 3758, y: GROUND, holds: "spark" },
  ],
  pickups: [{ kind: "ammo", x: 760, y: GROUND - 41 }, { kind: "medkit", x: 1006, y: GROUND - 41 }, { kind: "ammo", x: 2760, y: GROUND }, { kind: "ammo", x: 3226, y: GROUND }],
  checkpoints: [{ x: 622, y: GROUND, banner: true }, { x: 1348, y: GROUND, banner: true }, { x: 2196, y: GROUND, banner: true }, { x: 2744, y: GROUND, banner: true }, { x: 3336, y: GROUND, banner: true }, { x: 3820, y: GROUND, banner: true }],
  tips: [{ at: 1350, text: "press" }, { at: 2190, text: "laser" }, { at: 2520, text: "console" }, { at: 2780, text: "keeper" }, { at: 3310, text: "drop" }],
};
