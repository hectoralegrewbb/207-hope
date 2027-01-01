import { clamp, dot, rand, type G } from "@/core/draw";
import { createFx, type Fx } from "@/core/fx";
import type { Light } from "@/core/lighting";
import { NEON, PAL, type Tint } from "@/core/palette";
import { boomReach, boomTime, drawBoom, type BoomSize } from "@/art/boom";
import { blocked, type Land } from "@/game/body";

/** Lo que pasa y se va: explosiones, chispas, polvo, pedazos que vuelan, casquillos y fogonazos. No cambia el juego. */

type Boom = { x: number; y: number; age: number; size: BoomSize; look: number };
/** Un pedazo de un dibujo, que gira de a cuartos, rebota y larga humo mientras vuela. */
type Shard = { img: HTMLCanvasElement; sx: number; sy: number; s: number; x: number; y: number; vx: number; vy: number; turn: number; spin: number; life: number; smoke: number };
type Glint = { x: number; y: number; dx: number; dy: number; age: number; size: number; tint: Tint };
/** Una chispa se dibuja como un trazo: más larga cuanto más rápido va. */
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; cool: string };
type Ring = { x: number; y: number; r: number; age: number; life: number; ink: string; edge: string };
type Puff = { x: number; y: number; vx: number; vy: number; age: number; life: number; r: number; ink: string };

const SHARD_LIFE = 1.5;
const MAX = { shards: 90, sparks: 150, puffs: 90 };
const GLINT = 0.055;
const BLOW: Record<BoomSize, { sparks: number; speed: number; light: number; ring: number }> = {
  small: { sparks: 9, speed: 190, light: 88, ring: 20 },
  mid: { sparks: 15, speed: 250, light: 140, ring: 36 },
  big: { sparks: 34, speed: 340, light: 260, ring: 74 },
};

export type Effects = {
  fx: Fx;
  boom: (x: number, y: number, size: BoomSize) => void;
  /** Chispas de un golpe. `dir`: hacia dónde saltan, o 0 para todos lados. */
  sparks: (x: number, y: number, dir: number, n: number, ink: string, speed?: number) => void;
  /** Una onda que se abre hasta `r`. */
  ring: (x: number, y: number, r: number, ink: string, edge: string, life?: number) => void;
  /** Polvo a ras del piso. `dir`: hacia dónde sale, o 0 para los dos lados. */
  dust: (x: number, y: number, dir: number, n: number) => void;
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

const drop = <T,>(list: T[], done: (i: T) => boolean) => { for (let i = list.length - 1; i >= 0; i--) if (done(list[i])) list.splice(i, 1); };
const trim = (list: unknown[], most: number) => { if (list.length > most) list.splice(0, list.length - most); };

/** Una bolita de polvo o de humo. */
function blob(g: G, x: number, y: number, r: number, ink: string) {
  const size = Math.round(r);
  if (size < 1) return dot(g, x, y, ink);
  dot(g, x - size, y - size + 1, ink, size * 2 + 1, Math.max(1, size * 2 - 1));
  dot(g, x - size + 1, y - size, ink, Math.max(1, size * 2 - 1), size * 2 + 1);
}

export function createEffects(): Effects {
  const fx = createFx();
  const booms: Boom[] = [];
  const shards: Shard[] = [];
  const glints: Glint[] = [];
  const sparks: Spark[] = [];
  const rings: Ring[] = [];
  const puffs: Puff[] = [];
  let n = 0;
  const any = () => rand(++n * 1.37);

  const out: Effects = {
    fx,
    boom(x, y, size) {
      const blow = BLOW[size];
      booms.push({ x, y, age: 0, size, look: Math.floor(any() * 97) });
      fx.flash(x, y, blow.light, 0.34, "ember", 1);
      fx.flash(x, y, blow.light * 0.6, 0.1, "gold", 1);
      out.ring(x, y, blow.ring, PAL.emberLight, PAL.emberHot, size === "big" ? 0.3 : 0.17);
      out.sparks(x, y, 0, blow.sparks, PAL.ember, blow.speed);
      for (const d of [-1, 1]) out.dust(x + d * boomReach(size) * 0.5, y + boomReach(size) * 0.6, d, size === "small" ? 2 : 5);
    },
    sparks(x, y, dir, count, ink, speed = 150) {
      for (let i = 0; i < count; i++) {
        // con dirección saltan hacia atrás, en abanico; sin dirección, en ronda y más para arriba
        const a = dir ? (dir > 0 ? Math.PI : 0) + (any() - 0.5) * 2.1 : ((i + any() * 0.8) / count) * Math.PI * 2;
        const v = speed * (0.4 + any() * 0.8);
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.22, age: 0, life: 0.22 + any() * 0.34 + speed * 0.0006, cool: ink });
      }
      trim(sparks, MAX.sparks);
    },
    ring: (x, y, r, ink, edge, life = 0.22) => void rings.push({ x, y, r, age: 0, life, ink, edge }),
    dust(x, y, dir, count) {
      for (let i = 0; i < count; i++) {
        const side = dir || (i % 2 ? 1 : -1);
        puffs.push({ x: x + (any() - 0.5) * 5, y: y - 1 - any() * 2, vx: side * (14 + any() * 46), vy: -4 - any() * 16, age: 0, life: 0.26 + any() * 0.26, r: 0.7 + any() * 1.3, ink: any() > 0.5 ? PAL.ashDark : PAL.cobbleLight });
      }
      trim(puffs, MAX.puffs);
    },
    shatter(img, x, y, push, lift = 90) {
      const s = Math.max(4, Math.round(Math.max(img.width, img.height) / 4));
      for (let sy = 0; sy < img.height; sy += s) for (let sx = 0; sx < img.width; sx += s) {
        const r = any();
        shards.push({ img, sx, sy, s, x: x + sx, y: y + sy, vx: (sx + s / 2 - img.width / 2) * 7 + push * (0.5 + r) + (r - 0.5) * 70, vy: -lift * (0.5 + any() * 1.1), turn: 0, spin: (any() - 0.5) * 26, life: SHARD_LIFE * (0.6 + r * 0.5), smoke: any() > 0.6 ? 0.5 : 0 });
      }
      trim(shards, MAX.shards);
    },
    glint(x, y, dx, dy, size, tint) {
      glints.push({ x, y, dx, dy, age: 0, size, tint });
      fx.flash(x + dx * 6, y + dy * 6, 34 + size * 11, 0.07, tint, 0.95);
    },
    shell(x, y, dir) {
      fx.particles.push({ x, y, vx: -dir * (30 + any() * 40), vy: -70 - any() * 40, life: 0.55, max: 0.55, color: PAL.gold, grav: 460, size: 1 });
    },
    step(land, dt) {
      fx.update(dt);
      for (const list of [booms, glints, sparks, rings, puffs]) for (const i of list) i.age += dt;
      for (const s of sparks) {
        s.vy += 420 * dt;
        s.vx *= Math.exp(-2.2 * dt);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.vy > 0 && blocked(land, s.x, s.y - 4, s.x, s.y + 3)) { s.vy *= -0.42; s.vx *= 0.7; }
      }
      for (const p of puffs) {
        p.vx *= Math.exp(-5 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (const p of shards) {
        p.life -= dt;
        p.vy += 560 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.turn += p.spin * dt;
        if (p.smoke > 0) {
          p.smoke -= dt;
          if (any() > 0.62) puffs.push({ x: p.x + p.s / 2, y: p.y + p.s / 2, vx: 0, vy: -12, age: 0, life: 0.4, r: 1.8, ink: p.smoke > 0.34 ? PAL.emberDark : PAL.ashDark });
        }
        if (p.vy > 0 && blocked(land, p.x + p.s / 2, p.y - 6, p.x + p.s / 2, p.y + p.s + 3)) {
          p.vy *= -0.34;
          p.vx *= 0.5;
          p.spin *= 0.4;
          if (Math.abs(p.vy) < 26) { p.vy = 0; p.vx = 0; p.spin = 0; p.y -= 560 * dt * dt; }
        }
      }
      trim(puffs, MAX.puffs);
      drop(booms, (b) => b.age > boomTime(b.size));
      drop(glints, (q) => q.age > GLINT);
      drop(sparks, (s) => s.age > s.life);
      drop(rings, (r) => r.age > r.life);
      drop(puffs, (p) => p.age > p.life);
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
      // el polvo crece al salir y se achica al irse
      for (const p of puffs) blob(g, p.x - camX, p.y - camY, p.r * Math.sin(Math.min(1, 0.25 + (p.age / p.life) * 0.75) * Math.PI), p.ink);
    },
    drawOver(g, camX, camY) {
      for (const p of fx.particles) {
        g.fillStyle = p.color;
        g.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), p.size, p.size);
      }
      for (const b of booms) drawBoom(g, b.x - camX, b.y - camY, b.age, b.size, b.look);
      for (const r of rings) {
        const k = r.age / r.life;
        const at = r.r * (1 - (1 - k) ** 2);
        const steps = Math.ceil(at * 6);
        for (let i = 0; i < steps; i++) {
          // se va cortando a medida que se abre
          if (k > 0.4 && rand(i + r.r) < (k - 0.4) * 1.6) continue;
          const a = (i / steps) * Math.PI * 2;
          dot(g, r.x - camX + Math.cos(a) * at, r.y - camY + Math.sin(a) * at, k < 0.45 ? r.edge : r.ink);
        }
      }
      for (const s of sparks) {
        const k = s.age / s.life;
        const ink = k < 0.25 ? "#ffffff" : k < 0.5 ? NEON.gold[2] : k < 0.78 ? s.cool : PAL.emberDark;
        const long = clamp(Math.hypot(s.vx, s.vy) * 0.022, 0, 6);
        const v = Math.hypot(s.vx, s.vy) || 1;
        for (let i = 0; i <= long; i++) dot(g, s.x - camX - (s.vx / v) * i, s.y - camY - (s.vy / v) * i, ink);
      }
      for (const q of glints) {
        const [, ink, , hot] = NEON[q.tint];
        const [x, y] = [q.x - camX, q.y - camY];
        const k = 1 - q.age / GLINT;
        const long = Math.round(q.size * (0.6 + k * 0.6));
        const wide = clamp(Math.round(q.size * 0.7 * k), 1, 6);
        if (q.dx && q.dy) {
          // en diagonal, de a cuadraditos
          const line = (to: number, thick: number, c: string) => { for (let i = 0; i <= to; i += Math.SQRT1_2) dot(g, x + q.dx * i - thick / 2, y + q.dy * i - thick / 2, c, thick, thick); };
          for (let i = -wide / 2 - 2; i <= wide / 2 + 2; i += Math.SQRT1_2) dot(g, x + q.dx * 2 - q.dy * i - 1, y + q.dy * 2 + q.dx * i - 1, ink, 2, 2);
          line(long, wide, ink);
          line(Math.max(2, long - 3), Math.max(1, wide - 2), hot);
          continue;
        }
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
    lights: () => [...fx.lights(), ...booms.map((b): Light => ({ x: b.x, y: b.y, r: BLOW[b.size].light * 0.8, a: Math.max(0, 0.9 * (1 - (b.age / boomTime(b.size)) * 1.5)), tint: "ember" }))],
    clear() {
      fx.clear();
      for (const list of [booms, glints, sparks, rings, puffs, shards]) list.length = 0;
    },
  };
  return out;
}
