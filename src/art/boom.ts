import { dot, rand } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { NEON, PAL } from "@/core/palette";

/** Las explosiones, dibujadas una vez y después mostradas como imágenes. */

type G = CanvasRenderingContext2D;

function bake(w: number, h: number, paint: (g: G) => void): HTMLCanvasElement {
  const c = keptCanvas(w, h);
  paint(c.getContext("2d")!);
  return c;
}

const lazy = <T,>(make: () => T) => {
  let v: T | undefined;
  return () => (v ??= make());
};

const FRAMES = 9;
const SIZE = 60;
/** Estallido por capas: blanco, amarillo, naranja y humo que se abre. */
const booms = lazy(() => Array.from({ length: FRAMES }, (_, f) => bake(SIZE, SIZE, (g) => {
  const k = f / (FRAMES - 1);
  const c = SIZE / 2;
  const r = 7 + Math.sqrt(k) * 21;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const a = Math.atan2(y - c, x - c);
    const edge = r * (0.8 + 0.2 * Math.sin(a * 5 + 1) * Math.sin(a * 3 + f * 0.4)) + (rand(Math.floor(a * 9)) - 0.5) * 4;
    const d = Math.hypot(x - c, y - c) / edge;
    if (d > 1) continue;
    // se vacía desde el centro, con trama
    const grain = ((x + y * 2) % 4) / 4;
    if (k > 0.35 && d < (k - 0.35) * 1.5 + grain * 0.25) continue;
    if (k > 0.7 && grain < (k - 0.7) * 3) continue;
    const heat = d + k * 1.15 + grain * 0.12;
    dot(g, x, y, heat < 0.4 ? NEON.gold[3] : heat < 0.75 ? NEON.gold[2] : heat < 1.05 ? NEON.ember[2] : heat < 1.35 ? NEON.ember[1] : heat < 1.6 ? PAL.emberDark : PAL.stoneDark);
  }
})));

export const BOOM = 0.62;
/** `age` en segundos; fuera de su tiempo no dibuja nada. */
export function drawBoom(g: G, x: number, y: number, age: number, scale = 1) {
  if (age < 0 || age >= BOOM) return;
  const s = SIZE * scale;
  g.drawImage(booms()[Math.floor((age / BOOM) * FRAMES)], Math.round(x - s / 2), Math.round(y - s / 2), s, s);
}
