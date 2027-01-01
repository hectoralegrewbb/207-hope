import { clamp, rand } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { NEON, packed } from "@/core/palette";

/**
 * Explosiones. Una bola de fuego hecha de bocanadas: cada una sale para su lado, se infla, se enfría del blanco al rojo, se
 * vuelve humo, sube y se deshace. Cada cuadro se dibuja la primera vez que hace falta y después es una imagen.
 */

type G = CanvasRenderingContext2D;
export type BoomSize = "small" | "mid" | "big";
/** `r`: hasta dónde llega el fuego. `time`: cuánto dura, con el humo incluido. */
const KIND: Record<BoomSize, { r: number; frames: number; time: number; puffs: number; looks: number }> = {
  small: { r: 13, frames: 16, time: 0.66, puffs: 9, looks: 3 },
  mid: { r: 21, frames: 19, time: 0.86, puffs: 13, looks: 3 },
  big: { r: 38, frames: 25, time: 1.3, puffs: 22, looks: 2 },
};
export const boomTime = (size: BoomSize) => KIND[size].time;
export const boomReach = (size: BoomSize) => KIND[size].r;

/** Del fuego apagándose al blanco, y del humo en sombra al humo con luz. */
const FIRE = ["#3b1220", "#7a2418", "#c2441c", NEON.ember[1], NEON.ember[2], NEON.gold[2], NEON.gold[3], "#ffffff"].map(packed);
const SMOKE = ["#1c1826", "#2c2638", "#453c50", "#6a5f70", "#958a90"].map(packed);
/** Pinta un píxel de la imagen que se está armando. */
type Put = (x: number, y: number, ink: number) => void;

type Puff = { x: number; y: number; r: number; heat: number };

/** Dónde está cada bocanada en el momento `k`, de 0 a 1. */
function puffsAt(size: BoomSize, look: number, k: number): Puff[] {
  const { r, puffs } = KIND[size];
  const out: Puff[] = [];
  for (let i = 0; i < puffs; i++) {
    const seed = look * 57 + i * 7.3 + (size === "big" ? 400 : size === "mid" ? 200 : 0);
    const core = i === puffs - 1;
    const late = core ? 0 : rand(seed) * 0.07;
    const go = clamp((k - late) / (1 - late), 0, 1);
    if (k < late) continue;
    const open = 1 - (1 - Math.min(1, go / 0.22)) ** 3;
    const turn = (i / (puffs - 1)) * Math.PI * 2 + (rand(seed + 1) - 0.5) * 0.9;
    const far = core ? 0 : r * (0.38 + rand(seed + 2) * 0.42);
    const fat = core ? r * 0.66 : r * (0.3 + rand(seed + 3) * 0.24);
    const fade = clamp((go - 0.3) / 0.7, 0, 1);
    const up = r * (0.55 + rand(seed + 4) * 0.75) * fade ** 1.25;
    out.push({
      x: Math.cos(turn) * far * open * (1 + fade * 0.3), y: Math.sin(turn) * far * open * 0.86 - up,
      r: fat * (0.55 + 0.45 * open) * (1 - clamp(fade * (0.82 + rand(seed + 5) * 0.5), 0, 1) ** 1.9),
      heat: 1.16 - go * (1.95 + rand(seed + 6) * 0.95) + (core ? 0.1 : 0),
    });
  }
  // lo más caliente va adelante
  return out.filter((p) => p.r > 0.6).sort((a, b) => a.heat - b.heat);
}

/** El primer golpe de luz: una estrella blanca. */
function star(put: Put, cx: number, cy: number, r: number, look: number) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const a = Math.atan2(y, x);
    const spike = 0.5 + 0.5 * Math.abs(Math.cos(a * 4 + look * 0.7)) ** 7;
    const d = Math.hypot(x, y) / (r * spike);
    if (d < 1) put(cx + x, cy + y, FIRE[d < 0.62 ? 7 : d < 0.84 ? 6 : 5]);
  }
}

/** El grano de cada píxel y las escamas en que se deshace: se calculan una vez por variante. */
type Grain = { fine: Float32Array; flake: Float32Array };
const grains = new Map<string, Grain>();
function grainOf(w: number, h: number, look: number): Grain {
  const key = `${w}:${look}`;
  let out = grains.get(key);
  if (!out) {
    out = { fine: new Float32Array(w * h), flake: new Float32Array(w * h) };
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      out.fine[i] = rand(Math.floor(x / 2) * 3.7 + Math.floor(y / 2) * 91.3 + look * 13);
      out.flake[i] = rand(Math.floor((x + y) / 4) * 17.1 + Math.floor((x - y) / 4) * 5.9 + look * 7);
    }
    grains.set(key, out);
  }
  return out;
}

function paint(put: Put, w: number, h: number, size: BoomSize, look: number, frame: number) {
  const { r, frames } = KIND[size];
  const [cx, cy] = [w / 2, h - r * 1.35];
  if (frame === 0) return star(put, Math.round(cx), Math.round(cy), Math.round(r * 1.12), look);
  const k = 0.05 + (frame / frames) * 0.95;
  const eaten = clamp((k - 0.4) / 0.6, 0, 1);
  const { fine, flake } = grainOf(w, h, look);
  const taken = new Uint8Array(w * h);
  // de adelante para atrás: cada píxel lo pinta la primera bocanada que lo tapa
  for (const p of puffsAt(size, look, k).reverse()) {
    const [px, py] = [cx + p.x, cy + p.y];
    const [x0, x1] = [Math.max(0, Math.floor(px - p.r)), Math.min(w - 1, Math.ceil(px + p.r))];
    const [y0, y1] = [Math.max(0, Math.floor(py - p.r)), Math.min(h - 1, Math.ceil(py + p.r))];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      if (taken[i]) continue;
      const [nx, ny] = [(x + 0.5 - px) / p.r, (y + 0.5 - py) / p.r];
      const d = nx * nx + ny * ny;
      // se deshace de afuera para adentro, de a pedacitos
      if (d > 1 || flake[i] * 0.7 + fine[i] * 0.3 < eaten * (0.1 + d * 0.72)) continue;
      taken[i] = 1;
      const nz = Math.sqrt(1 - d);
      if (p.heat > 0.14) {
        const v = p.heat * 0.95 + nz * 0.5 - 0.36 + (fine[i] - 0.5) * 0.07 + ny * 0.1;
        put(x, y, FIRE[clamp(Math.floor(v * FIRE.length), 0, FIRE.length - 1)]);
        continue;
      }
      // por abajo todavía lo enciende el fuego
      const ember = p.heat > -0.2 && ny > 0.42 && flake[i] > 0.25;
      const lit = -nx * 0.42 - ny * 0.62 + nz * 0.55 + (fine[i] - 0.5) * 0.1;
      put(x, y, ember ? FIRE[p.heat > -0.02 ? 2 : 1] : SMOKE[clamp(Math.floor((lit + 0.55) * 2.9), 0, SMOKE.length - 1)]);
    }
  }
}

const frames = new Map<string, HTMLCanvasElement>();
function frameOf(size: BoomSize, look: number, frame: number): HTMLCanvasElement {
  const key = `${size}${look}:${frame}`;
  let c = frames.get(key);
  if (!c) {
    const { r } = KIND[size];
    c = keptCanvas(Math.ceil(r * 3.4), Math.ceil(r * 3.9));
    const { width: w, height: h } = c;
    const g = c.getContext("2d")!;
    const img = g.createImageData(w, h);
    const pixels = new Uint32Array(img.data.buffer);
    paint((x, y, ink) => { if (x >= 0 && y >= 0 && x < w && y < h) pixels[y * w + x] = ink; }, w, h, size, look, frame);
    g.putImageData(img, 0, 0);
    frames.set(key, c);
  }
  return c;
}

/** Deja listos `n` cuadros más. Devuelve cuánto va, de 0 a 1: sirve para la pantalla de carga. */
const queue: [BoomSize, number, number][] = (Object.keys(KIND) as BoomSize[]).flatMap((size) => Array.from({ length: KIND[size].looks * KIND[size].frames }, (_, i): [BoomSize, number, number] => [size, Math.floor(i / KIND[size].frames), i % KIND[size].frames]));
const whole = queue.length;
export function warmBooms(n: number): number {
  while (n-- > 0 && queue.length) frameOf(...queue.pop()!);
  return 1 - queue.length / whole;
}

/** `age` en segundos; fuera de su tiempo no dibuja nada. `look`: cuál de las variantes. */
export function drawBoom(g: G, x: number, y: number, age: number, size: BoomSize, look: number) {
  const { r, time, frames: count, looks } = KIND[size];
  if (age < 0 || age >= time) return;
  const img = frameOf(size, look % looks, Math.floor((age / time) * count));
  g.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height + r * 1.35));
}
