import { dot, rand, span, type G } from "@/core/draw";
import type { Light } from "@/core/lighting";
import { NEON, PAL } from "@/core/palette";
import type { World } from "@/game/world";

/** Lo que cae del cielo. Todo avisa antes en rosa, y recién después lastima. Viene de la memoria "Cien" de Iluminary. */

const WARN = { flak: 0.95, beam: 1.05 };
const FLAK = { radius: 22, power: 1 };
const BEAM = { width: 18, live: 0.34, fade: 0.55 };
type Flak = { x: number; y: number; age: number };
type Beam = { x: number; age: number };

export type Barrage = {
  flak: (x: number, y: number) => void;
  beam: (x: number) => void;
  /** `range`: el tramo que se está bombardeando, si Gary está en uno. */
  step: (w: World, range: { every: number } | null, dt: number) => void;
  draw: (g: G, camX: number, camY: number, viewH: number, t: number) => void;
  lights: () => Light[];
  clear: () => void;
};

export function createBarrage(): Barrage {
  const flaks: Flak[] = [];
  const beams: Beam[] = [];
  let next = 1.2;
  let n = 0;

  return {
    flak: (x, y) => void flaks.push({ x, y, age: 0 }),
    beam: (x) => void beams.push({ x, age: 0 }),
    step(w, range, dt) {
      if (range) {
        next -= dt;
        if (next <= 0) {
          next = range.every * (0.8 + rand(++n) * 0.4);
          const { body } = w.gary;
          // la mitad apunta a donde va a estar; el resto cierra el paso
          const x = body.x + body.vx * (rand(n * 3) > 0.45 ? 0.95 : 0) + (rand(n * 5) - 0.5) * 70;
          if (rand(n * 7) > 0.42) beams.push({ x, age: 0 });
          else for (const k of [-24, 24]) flaks.push({ x: x + k, y: w.plan.ground - 16 - rand(n + k) * 20, age: 0 });
        }
      }
      for (const f of flaks) {
        const was = f.age;
        f.age += dt;
        if (was < WARN.flak && f.age >= WARN.flak) w.blast(f.x, f.y, FLAK.radius, FLAK.power);
      }
      for (const b of beams) {
        const was = b.age;
        b.age += dt;
        if (was < WARN.beam && b.age >= WARN.beam) {
          w.audio.ray();
          w.effects.fx.shake(0.5);
          w.effects.fx.burst(b.x, w.plan.ground - 2, PAL.gold, 12, 120);
        }
        if (b.age > WARN.beam && b.age < WARN.beam + BEAM.live) w.scorch(b.x, BEAM.width / 2);
      }
      const drop = <T>(list: T[], done: (i: T) => boolean) => { for (let i = list.length - 1; i >= 0; i--) if (done(list[i])) list.splice(i, 1); };
      drop(flaks, (f) => f.age > WARN.flak);
      drop(beams, (b) => b.age > WARN.beam + BEAM.fade);
    },
    draw(g, camX, camY, viewH, t) {
      const blink = Math.floor(t * 14) % 2;
      for (const f of flaks) {
        const k = f.age / WARN.flak;
        const [x, y] = [f.x - camX, f.y - camY];
        const r = FLAK.radius + (1 - k) * 12;
        for (let i = 0; i < 20; i++) if ((i + Math.floor(t * 8)) % 3) dot(g, x + Math.cos((i / 20) * 6.283) * r, y + Math.sin((i / 20) * 6.283) * r, k > 0.6 && blink ? PAL.bone : PAL.rose, 2, 2);
        dot(g, x - 1, y - 1, blink ? PAL.rose : PAL.roseDark, 3, 3);
      }
      for (const b of beams) {
        const x = b.x - camX;
        const k = b.age / WARN.beam;
        if (k < 1) {
          for (const s of [-1, 1]) for (let y = (t * 60) % 8; y < viewH; y += 8) dot(g, x + (s * BEAM.width) / 2, y, k > 0.6 && blink ? PAL.bone : PAL.rose, 1, 4);
          continue;
        }
        const w = BEAM.width * (1 - span(b.age, WARN.beam + 0.3, WARN.beam + BEAM.fade));
        dot(g, x - w / 2, 0, NEON.rose[1], w, viewH);
        dot(g, x - w / 3, 0, PAL.rose, w * 0.66, viewH);
        dot(g, x - w / 6, 0, PAL.bone, w * 0.33, viewH);
      }
    },
    lights: () => [
      ...flaks.map((f) => ({ x: f.x, y: f.y, r: 24, a: 0.9, tint: "rose" as const })),
      ...beams.flatMap((b) => [0, 60, 120, 180].map((up) => ({ x: b.x, y: 272 - up, r: b.age > WARN.beam ? 96 : 18, a: 0.8, tint: "rose" as const }))),
    ],
    clear() {
      flaks.length = beams.length = 0;
      next = 1.2;
    },
  };
}
