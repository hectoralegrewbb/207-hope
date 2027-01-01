import type { Vec } from "@/core/clay";
import { ball, dot, rand, type G } from "@/core/draw";
import type { Light } from "@/core/lighting";
import { NEON, PAL, type Tint } from "@/core/palette";
import { RIFLE, type Gun, type ShotKind } from "@/game/arsenal";
import type { Foe } from "@/game/foes/foe";

/**
 * Todo lo que va por el aire. Los tiros de Gary son trazos finos del color de su bala. Los de ellos, bolas rosas, redondas y
 * lentas: se tienen que poder seguir con la vista.
 */

export type Shot = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Medio grosor, para los choques. */
  r: number;
  life: number;
  age: number;
  damage: number;
  /** `orb`: los de ellos. `squad`: los de los compañeros. */
  kind: ShotKind | "orb" | "squad";
  /** De este lado: de Gary o de un compañero. */
  mine: boolean;
  /** Por dónde vino, para la estela de las que doblan. */
  trail: Vec[];
  /** A quiénes ya atravesó. */
  through: Set<Foe>;
  /** Gary ya le pasó rodando. */
  dodged: boolean;
  /** Ya no cuenta: se saca de la lista al terminar el paso. */
  gone: boolean;
};

/** Cuánto avanza como mucho entre un choque y otro. */
const STRIDE = 5;
const RADIUS: Record<ShotKind, number> = { pistol: 1.5, burst: 1.5, pierce: 3, spread: 1.5, seek: 2, blast: 2.5, pulse: 5 };
/** La guiada: cuánto dobla por segundo, en radianes, y cuántos puntos de estela deja. */
const SEEK = { turn: 11, trail: 7 };
/** Más chica que el dibujo: rozarla no cuenta. */
const ORB = { r: 2, life: 4 };
/** Los compañeros pegan poco: ayudan, no juegan por uno. */
const SQUAD = { r: 1.5, life: 0.52, damage: 0.45 };

export type Shots = {
  list: Shot[];
  fire: (gun: Gun, x: number, y: number, dx: number, dy: number) => void;
  /** El tiro de un robot. */
  orb: (x: number, y: number, vx: number, vy: number) => void;
  /** El tiro de un compañero. */
  squad: (x: number, y: number, vx: number, vy: number) => void;
  /** `hit` dice si el tiro se termina ahí; `over`, que se le acabó el alcance; `prey`, a quién persigue la guiada. */
  step: (dt: number, hit: (s: Shot) => boolean, over: (s: Shot) => void, prey: (s: Shot) => Vec | null) => void;
  draw: (g: G, camX: number, camY: number, t: number) => void;
  lights: () => Light[];
  clear: () => void;
};

const tintOf = (s: Shot): Tint => (!s.mine ? "rose" : s.kind === "pistol" || s.kind === "squad" ? "gold" : RIFLE[s.kind as keyof typeof RIFLE].tint);
const GLOW: Record<Shot["kind"], number> = { pistol: 20, burst: 20, pierce: 38, spread: 18, seek: 28, blast: 40, pulse: 46, orb: 30, squad: 13 };

export function createShots(): Shots {
  const list: Shot[] = [];
  let n = 0;
  const add = (s: Pick<Shot, "x" | "y" | "vx" | "vy" | "r" | "life" | "damage" | "kind" | "mine">) => void list.push({ ...s, age: 0, trail: [], through: new Set(), dodged: false, gone: false });

  function chasePrey(s: Shot, prey: Vec, dt: number) {
    const speed = Math.hypot(s.vx, s.vy);
    const now = Math.atan2(s.vy, s.vx);
    let gap = Math.atan2(prey.y - s.y, prey.x - s.x) - now;
    while (gap > Math.PI) gap -= Math.PI * 2;
    while (gap < -Math.PI) gap += Math.PI * 2;
    // primero sale, después dobla
    const most = SEEK.turn * Math.min(1, s.age * 6) * dt;
    const way = now + Math.max(-most, Math.min(most, gap));
    Object.assign(s, { vx: Math.cos(way) * speed, vy: Math.sin(way) * speed });
  }

  return {
    list,
    fire(gun, x, y, dx, dy) {
      for (let i = 0; i < gun.pellets; i++) {
        const k = gun.pellets > 1 ? i / (gun.pellets - 1) - 0.5 : rand(++n) - 0.5;
        const angle = Math.atan2(dy, dx) + k * gun.fan;
        const speed = gun.speed * (gun.pellets > 1 ? 0.86 + rand(++n * 3) * 0.28 : 1);
        add({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: RADIUS[gun.kind], life: gun.life, damage: gun.damage, kind: gun.kind, mine: true });
      }
    },
    orb: (x, y, vx, vy) => add({ x, y, vx, vy, r: ORB.r, life: ORB.life, damage: 1, kind: "orb", mine: false }),
    squad: (x, y, vx, vy) => add({ x, y, vx, vy, r: SQUAD.r, life: SQUAD.life, damage: SQUAD.damage, kind: "squad", mine: true }),
    step(dt, hit, over, prey) {
      // un tiro puede borrar a otros (el pulso): se recorre una copia
      for (const s of [...list]) {
        if (s.gone) continue;
        s.life -= dt;
        s.age += dt;
        if (s.kind === "seek") {
          const to = prey(s);
          if (to) chasePrey(s, to, dt);
          s.trail.unshift({ x: s.x, y: s.y });
          if (s.trail.length > SEEK.trail) s.trail.pop();
        }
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
        const [off, base, light, white] = NEON[tintOf(s)];
        // en diagonal va en escalera, siempre la misma, aunque el tiro se haya abierto un poco
        const [ux, uy] = [Math.sign(s.vx) * Math.SQRT1_2, Math.sign(s.vy) * Math.SQRT1_2];
        const leans = Math.min(Math.abs(s.vx), Math.abs(s.vy)) > Math.max(Math.abs(s.vx), Math.abs(s.vy)) * 0.42;
        /** Un trazo a lo largo del tiro: `from` y `len` se miden hacia atrás de la punta. */
        const streak = (from: number, len: number, thick: number, c: string) => {
          if (leans) { for (let i = from; i < from + len; i += Math.SQRT1_2) dot(g, Math.round(x) - ux * i - thick / 2, Math.round(y) - uy * i - thick / 2, c, thick, thick); return; }
          const a = -ahead * from - (ahead > 0 ? len : 0);
          if (flat) dot(g, x + a, y - thick / 2, c, len, thick);
          else dot(g, x - thick / 2, y + a, c, thick, len);
        };
        if (s.kind === "orb") {
          const beat = Math.sin(t * 22 + s.x * 0.1) > 0 ? 0.5 : 0;
          const back = { x: -Math.sign(s.vx) * 2, y: -Math.sign(s.vy) * 2 };
          ball(g, x + back.x * 2, y + back.y * 2, 1.6, PAL.roseDark);
          ball(g, x + back.x, y + back.y, 2.6, PAL.roseDark);
          ball(g, x, y, 3.6 + beat, PAL.roseDark);
          ball(g, x, y, 2.6 + beat, PAL.rose);
          ball(g, x, y, 1.2, PAL.bone);
        } else if (s.kind === "squad") {
          // van para cualquier lado: un trazo fino a lo largo
          const v = Math.hypot(s.vx, s.vy);
          for (let i = 0; i < 7; i++) dot(g, x - (s.vx / v) * i, y - (s.vy / v) * i, i < 3 ? PAL.emberHot : PAL.goldDark);
        } else if (s.kind === "pistol") { streak(0, 9, 2, PAL.gold); streak(0, 5, 2, PAL.emberHot); }
        else if (s.kind === "burst") { streak(0, 13, 2, base); streak(0, 9, 2, light); streak(0, 5, 2, white); }
        else if (s.kind === "spread") { dot(g, x - 1, y - 1, PAL.gold, 3, 3); dot(g, x, y, PAL.emberHot, 2, 2); }
        else if (s.kind === "pierce") { streak(0, 34, 5, PAL.sparkDark); streak(0, 28, 3, PAL.spark); streak(0, 22, 1, PAL.bone); streak(0, 5, 5, PAL.sparkLight); }
        else if (s.kind === "seek") {
          s.trail.forEach((p, i) => dot(g, p.x - camX - (i < 2 ? 1 : 0), p.y - camY - (i < 2 ? 1 : 0), i < 2 ? light : i < 5 ? base : off, i < 2 ? 2 : 1, i < 2 ? 2 : 1));
          ball(g, x, y, 1.6, light);
          dot(g, x, y, white);
        } else if (s.kind === "blast") {
          streak(5, 5 + Math.round(Math.sin(t * 60) * 2), 3, base);
          streak(4, 3, 3, light);
          streak(0, 6, 4, PAL.metalDark);
          streak(0, 6, 2, PAL.metalLight);
          streak(0, 2, 4, PAL.line);
        } else {
          const r = 5 + Math.round(Math.sin(t * 30));
          ball(g, x, y, r, base);
          dot(g, x - 2, y - 2, white, 5, 5);
          for (let i = 0; i < 4; i++) dot(g, x + Math.cos(t * 18 + i * 1.57) * 8, y + Math.sin(t * 18 + i * 1.57) * 8, light, 2, 2);
        }
      }
    },
    lights: () => list.map((s) => ({ x: s.x, y: s.y, r: GLOW[s.kind], a: 0.8, tint: tintOf(s) })),
    clear: () => list.forEach((s) => (s.gone = true)),
  };
}
