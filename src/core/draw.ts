import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";

/** Lo mínimo para dibujar y animar. Lo usa todo el arte del juego. */

export type G = CanvasRenderingContext2D;
export type Rect = { x: number; y: number; w: number; h: number };

export const dot = (g: G, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** Un círculo lleno, de a filas. */
export function ball(g: G, x: number, y: number, r: number, c: string) {
  const [cx, cy, size] = [Math.round(x), Math.round(y), Math.floor(r)];
  for (let j = -size; j <= size; j++) {
    const half = Math.round(Math.sqrt(r * r - j * j));
    dot(g, cx - half, cy + j, c, half * 2 + 1, 1);
  }
}

/** Azar que siempre da lo mismo para el mismo número: el arte no cambia de una partida a otra. */
export const rand = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const ease = (k: number) => k * k * (3 - 2 * k);
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Se acerca a `to` sin pasarse, siempre al mismo ritmo. */
export const goTo = (at: number, to: number, step: number) => at + Math.sign(to - at) * Math.min(Math.abs(to - at), step);
/** Acercamiento suave que no depende de los cuadros por segundo. */
export const chase = (at: number, to: number, speed: number, dt: number) => at + (to - at) * (1 - Math.exp(-speed * dt));

export function fade(g: G, w: number, h: number, a: number, color: string = PAL.void) {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  dot(g, 0, 0, color, w, h);
  g.globalAlpha = 1;
}

const cache = new Map<string, HTMLCanvasElement>();
const MAX_BAKED = 90;

/** Un dibujo que se hace una sola vez y después es una imagen. Se tira primero el que hace más que no se usa. */
export function baked(key: string, w: number, h: number, paint: (g: G) => void): HTMLCanvasElement {
  const id = `${key}:${w}x${h}`;
  let c = cache.get(id);
  if (!c) {
    c = keptCanvas(Math.max(1, w), Math.max(1, h));
    paint(c.getContext("2d")!);
    if (cache.size >= MAX_BAKED) cache.delete(cache.keys().next().value!);
  } else cache.delete(id);
  cache.set(id, c);
  return c;
}
