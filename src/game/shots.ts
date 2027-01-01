import { dot, rand, type G } from "@/core/draw";
import type { Light } from "@/core/lighting";
import { NEON, PAL } from "@/core/palette";
import type { Gun, ShotKind } from "@/game/arsenal";
import type { Foe } from "@/game/foes/foe";

/** Todo lo que va por el aire. Los tiros de Gary son ámbar, celestes o verdes; los de ellos, rosas. */

export type Shot = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Medio grosor. */
  r: number;
  life: number;
  damage: number;
  kind: ShotKind | "bolt" | "shell";
  mine: boolean;
  /** A quiénes ya atravesó. */
  through: Set<Foe>;
  /** Ya no cuenta: se saca de la lista al terminar el paso. */
  gone: boolean;
};

/** Cuánto avanza como mucho entre un choque y otro. */
const STRIDE = 5;

export type Shots = {
  list: Shot[];
  fire: (gun: Gun, x: number, y: number, dx: number, dy: number) => void;
  /** El tiro de un robot. */
  bolt: (x: number, y: number, vx: number, vy: number) => void;
  /** `hit` dice si el tiro se termina ahí. */
  step: (dt: number, hit: (s: Shot) => boolean, over: (s: Shot) => void) => void;
  draw: (g: G, camX: number, camY: number, t: number) => void;
  lights: () => Light[];
  clear: () => void;
};

const RADIUS: Record<ShotKind, number> = { pistol: 1.5, pierce: 3, spread: 1.5, pulse: 5 };

export function createShots(): Shots {
  const list: Shot[] = [];
  let n = 0;
  return {
    list,
    fire(gun, x, y, dx, dy) {
      for (let i = 0; i < gun.pellets; i++) {
        const k = gun.pellets > 1 ? i / (gun.pellets - 1) - 0.5 : rand(++n) - 0.5;
        const angle = Math.atan2(dy, dx) + k * gun.fan;
        const speed = gun.speed * (gun.pellets > 1 ? 0.86 + rand(++n * 3) * 0.28 : 1);
        list.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: RADIUS[gun.kind], life: gun.life, damage: gun.damage, kind: gun.kind, mine: true, through: new Set(), gone: false });
      }
    },
    bolt: (x, y, vx, vy) => void list.push({ x, y, vx, vy, r: 2, life: 2.4, damage: 1, kind: "bolt", mine: false, through: new Set(), gone: false }),
    step(dt, hit, over) {
      // un tiro puede borrar a otros (el pulso): se recorre una copia
      for (const s of [...list]) {
        if (s.gone) continue;
        s.life -= dt;
        const steps = Math.max(1, Math.ceil((Math.hypot(s.vx, s.vy) * dt) / STRIDE));
        for (let k = 0; k < steps && !s.gone; k++) {
          s.x += (s.vx * dt) / steps;
          s.y += (s.vy * dt) / steps;
          if (hit(s)) s.gone = true;
        }
        if (s.gone || s.life > 0) continue;
        s.gone = true;
        over(s);
      }
      const left = list.filter((s) => !s.gone);
      list.splice(0, list.length, ...left);
    },
    draw(g, camX, camY, t) {
      for (const s of list) {
        const [x, y] = [s.x - camX, s.y - camY];
        const flat = Math.abs(s.vx) > Math.abs(s.vy);
        const ahead = flat ? Math.sign(s.vx) : Math.sign(s.vy);
        /** Un trazo a lo largo del tiro: `from` y `len` se miden hacia atrás de la punta. */
        const streak = (from: number, len: number, thick: number, c: string) => {
          const a = -ahead * from - (ahead > 0 ? len : 0);
          if (flat) dot(g, x + a, y - thick / 2, c, len, thick);
          else dot(g, x - thick / 2, y + a, c, thick, len);
        };
        if (s.kind === "pistol") { streak(0, 9, 2, PAL.gold); streak(0, 5, 2, PAL.emberHot); }
        else if (s.kind === "spread") { dot(g, x - 1, y - 1, PAL.gold, 3, 3); dot(g, x, y, PAL.emberHot, 2, 2); }
        else if (s.kind === "pierce") { streak(0, 34, 5, PAL.sparkDark); streak(0, 28, 3, PAL.spark); streak(0, 22, 1, PAL.bone); streak(0, 5, 5, PAL.sparkLight); }
        else if (s.kind === "pulse") {
          const r = 5 + Math.round(Math.sin(t * 30));
          for (let j = -r; j <= r; j++) { const half = Math.round(Math.sqrt(r * r - j * j)); dot(g, x - half, y + j, NEON.life[1], half * 2 + 1, 1); }
          dot(g, x - 2, y - 2, NEON.life[3], 5, 5);
          for (let i = 0; i < 4; i++) dot(g, x + Math.cos(t * 18 + i * 1.57) * 8, y + Math.sin(t * 18 + i * 1.57) * 8, NEON.life[2], 2, 2);
        } else { streak(0, 9, 4, PAL.roseDark); streak(0, 8, 2, PAL.rose); streak(1, 4, 2, PAL.bone); }
      }
    },
    lights: () => list.map((s) => ({ x: s.x, y: s.y, r: s.kind === "pulse" ? 46 : s.kind === "pierce" ? 38 : s.mine ? 20 : 24, a: 0.8, tint: s.kind === "pierce" ? "spark" : s.kind === "pulse" ? "life" : s.mine ? "gold" : "rose" } as Light)),
    clear: () => list.forEach((s) => (s.gone = true)),
  };
}
