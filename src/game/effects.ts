import { clamp, rand, type G } from "@/core/draw";
import { createFx, type Fx } from "@/core/fx";
import type { Light } from "@/core/lighting";
import { PAL, type Tint } from "@/core/palette";
import { BOOM, drawBoom } from "@/art/boom";
import { blocked, type Land } from "@/game/body";

/** Lo que pasa y se va: explosiones, pedazos que vuelan, casquillos y fogonazos. No cambia el juego. */

type Boom = { x: number; y: number; age: number; scale: number };
/** Un pedazo de un dibujo, que gira de a cuartos y rebota una vez. */
type Shard = { img: HTMLCanvasElement; sx: number; sy: number; s: number; x: number; y: number; vx: number; vy: number; turn: number; spin: number; life: number };
type Glint = { x: number; y: number; dx: number; dy: number; age: number; size: number; tint: Tint };

const SHARD_LIFE = 1.5;
const MAX_SHARDS = 90;
const GLINT = 0.055;

export type Effects = {
  fx: Fx;
  boom: (x: number, y: number, scale: number) => void;
  /** Rompe un dibujo en pedazos. `x` e `y` son su esquina de arriba a la izquierda. */
  shatter: (img: HTMLCanvasElement, x: number, y: number, push: number, lift?: number) => void;
  /** El fogonazo en la punta del caño. */
  glint: (x: number, y: number, dx: number, dy: number, size: number, tint: Tint) => void;
  shell: (x: number, y: number, dir: number) => void;
  step: (land: Land, dt: number) => void;
  /** Lo que queda debajo de la oscuridad, y lo que brilla por encima. */
  drawUnder: (g: G, camX: number, camY: number) => void;
  drawOver: (g: G, camX: number, camY: number) => void;
  lights: () => Light[];
  clear: () => void;
};

const GLINT_INK: Record<Tint, [string, string]> = { gold: [PAL.gold, PAL.emberHot], spark: [PAL.spark, PAL.sparkLight], life: ["#1fc777", "#dcffe9"], rose: [PAL.rose, PAL.bone], ember: [PAL.ember, PAL.emberHot] };

export function createEffects(): Effects {
  const fx = createFx();
  const booms: Boom[] = [];
  const shards: Shard[] = [];
  const glints: Glint[] = [];
  let n = 0;

  return {
    fx,
    boom(x, y, scale) {
      booms.push({ x, y, age: 0, scale });
      fx.flash(x, y, 120 * scale, 0.42, "ember", 1);
      fx.burst(x, y, PAL.gold, Math.round(12 * scale), 130);
      fx.burst(x, y, PAL.stoneLight, Math.round(10 * scale), 80, 60);
    },
    shatter(img, x, y, push, lift = 90) {
      const s = Math.max(4, Math.round(Math.max(img.width, img.height) / 4));
      for (let sy = 0; sy < img.height; sy += s) for (let sx = 0; sx < img.width; sx += s) {
        const r = rand(++n * 1.7);
        shards.push({ img, sx, sy, s, x: x + sx, y: y + sy, vx: (sx + s / 2 - img.width / 2) * 5 + push * (0.5 + r) + (r - 0.5) * 50, vy: -lift * (0.4 + rand(n * 3) * 0.9), turn: 0, spin: (rand(n * 5) - 0.5) * 22, life: SHARD_LIFE * (0.6 + r * 0.5) });
      }
      if (shards.length > MAX_SHARDS) shards.splice(0, shards.length - MAX_SHARDS);
    },
    glint(x, y, dx, dy, size, tint) {
      glints.push({ x, y, dx, dy, age: 0, size, tint });
      fx.flash(x + dx * 6, y + dy * 6, 34 + size * 11, 0.07, tint, 0.95);
    },
    shell(x, y, dir) {
      fx.particles.push({ x, y, vx: -dir * (30 + rand(++n) * 40), vy: -70 - rand(n * 2) * 40, life: 0.55, max: 0.55, color: PAL.gold, grav: 460, size: 1 });
    },
    step(land, dt) {
      fx.update(dt);
      for (const b of booms) b.age += dt;
      for (const q of glints) q.age += dt;
      for (const p of shards) {
        p.life -= dt;
        p.vy += 560 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.turn += p.spin * dt;
        if (p.vy > 0 && blocked(land, p.x + p.s / 2, p.y - 6, p.x + p.s / 2, p.y + p.s + 3)) {
          p.vy *= -0.34;
          p.vx *= 0.5;
          p.spin *= 0.4;
          if (Math.abs(p.vy) < 26) { p.vy = 0; p.vx = 0; p.spin = 0; p.y -= 560 * dt * dt; }
        }
      }
      const drop = <T>(list: T[], done: (i: T) => boolean) => { for (let i = list.length - 1; i >= 0; i--) if (done(list[i])) list.splice(i, 1); };
      drop(booms, (b) => b.age > BOOM);
      drop(glints, (q) => q.age > GLINT);
      drop(shards, (p) => p.life <= 0);
    },
    drawUnder(g, camX, camY) {
      for (const p of shards) {
        if (p.life < 0.4 && Math.floor(p.life * 24) % 2) continue;
        g.save();
        g.translate(Math.round(p.x - camX + p.s / 2), Math.round(p.y - camY + p.s / 2));
        g.rotate((Math.floor(p.turn) * Math.PI) / 2);
        g.drawImage(p.img, p.sx, p.sy, p.s, p.s, -Math.floor(p.s / 2), -Math.floor(p.s / 2), p.s, p.s);
        g.restore();
      }
    },
    drawOver(g, camX, camY) {
      for (const p of fx.particles) {
        g.fillStyle = p.color;
        g.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), p.size, p.size);
      }
      for (const b of booms) drawBoom(g, b.x - camX, b.y - camY, b.age, b.scale);
      for (const q of glints) {
        const [ink, hot] = GLINT_INK[q.tint];
        const [x, y] = [q.x - camX, q.y - camY];
        const k = 1 - q.age / GLINT;
        const long = Math.round(q.size * (0.6 + k * 0.6));
        const wide = clamp(Math.round(q.size * 0.7 * k), 1, 6);
        const rect = (along: number, across: number, l: number, w: number, c: string) => {
          g.fillStyle = c;
          const [cx, cy] = [x + q.dx * along - q.dy * across, y + q.dy * along + q.dx * across];
          const [rw, rh] = q.dx ? [l, w] : [w, l];
          g.fillRect(Math.round(cx - (q.dx < 0 ? rw : q.dx ? 0 : rw / 2)), Math.round(cy - (q.dy < 0 ? rh : q.dy ? 0 : rh / 2)), Math.round(rw), Math.round(rh));
        };
        rect(0, 0, long, wide, ink);
        rect(0, 0, Math.max(2, long - 3), Math.max(1, wide - 2), hot);
        rect(1, 0, 2, wide + 4, ink);
      }
    },
    lights: () => fx.lights(),
    clear() {
      fx.clear();
      booms.length = shards.length = glints.length = 0;
    },
  };
}
