import { keptCanvas } from "@/core/keptCanvas";
import { packed } from "@/core/palette";

/**
 * Figuras de pixel art hechas con volúmenes. Cada parte es un bulto redondeado y se juntan todas en una sola figura, que se
 * sombrea entera: las partes se separan por tonos del mismo color, sin líneas negras. Sirve para todo lo que se dobla.
 * No sabe qué está dibujando.
 */

export type Vec = { x: number; y: number };
/** Cinco tonos del mismo material, del más hondo al más claro. */
export type Ramp = readonly [string, string, string, string, string];
/** Cambia el material de un píxel: `v` va de 0 a 1 a lo largo del bulto y `u`, de -1 a 1 de lado a lado (1 queda a la derecha yendo de `a` a `b`). */
export type Skin = (u: number, v: number) => { ramp: Ramp; lift?: number } | null;
/** Qué material y qué tono es cada letra de una estampa. */
export type Inks = Record<string, readonly [Ramp, number]>;

export type Clay = {
  /** Empieza de cero. `side`: hacia dónde va a mirar la figura, para que la luz venga siempre del mismo lado del mundo. */
  clear: (side: 1 | -1) => void;
  /** Un bulto de `a` a `b`. `part` dice cuál tapa a cuál; las del mismo número se funden. `shade` lo oscurece entero. */
  limb: (a: Vec, b: Vec, ra: number, rb: number, ramp: Ramp, part: number, shade?: number, skin?: Skin) => void;
  /** Un dibujo hecho a mano, con su esquina de arriba a la izquierda en `x`, `y`. */
  stamp: (rows: readonly string[], x: number, y: number, inks: Inks, part: number) => void;
  /** Separa las partes, le da filo de luz y devuelve la imagen. Siempre es el mismo lienzo. */
  finish: () => HTMLCanvasElement;
  /** Dónde queda el 0,0 adentro de la imagen. */
  origin: Vec;
};

const LIGHT = { x: -0.5, y: -0.68, z: 0.54 };
const EMPTY = -1;

const ready = new Map<Ramp, Uint32Array>();
/** Los colores de un material, listos para escribir. */
function inksOf(ramp: Ramp): Uint32Array {
  let out = ready.get(ramp);
  if (!out) ready.set(ramp, (out = Uint32Array.from(ramp, packed)));
  return out;
}

export function createClay(w: number, h: number, origin: Vec): Clay {
  const canvas = keptCanvas(w, h);
  const g = canvas.getContext("2d")!;
  const img = g.createImageData(w, h);
  const out = new Uint32Array(img.data.buffer);
  const tone = new Int8Array(w * h);
  const part = new Int8Array(w * h);
  const ramps: (Uint32Array | null)[] = Array(w * h).fill(null);
  let lx = LIGHT.x;

  const put = (i: number, ramp: Ramp, t: number, p: number) => {
    ramps[i] = inksOf(ramp);
    tone[i] = t;
    part[i] = p;
  };

  return {
    origin,
    clear(side) {
      part.fill(EMPTY);
      ramps.fill(null);
      lx = LIGHT.x * side;
    },
    limb(a, b, ra, rb, ramp, p, shade = 0, skin) {
      const [ax, ay, bx, by] = [a.x + origin.x, a.y + origin.y, b.x + origin.x, b.y + origin.y];
      const [dx, dy] = [bx - ax, by - ay];
      const long = dx * dx + dy * dy;
      const r = Math.max(ra, rb);
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - r));
      const x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + r));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) - r));
      const y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by) + r));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const [px, py] = [x + 0.5 - ax, y + 0.5 - ay];
        const k = long ? Math.max(0, Math.min(1, (px * dx + py * dy) / long)) : 0;
        const size = ra + (rb - ra) * k;
        const [ox, oy] = [(px - dx * k) / size, (py - dy * k) / size];
        const d = ox * ox + oy * oy;
        if (d > 1) continue;
        const lit = ox * lx + oy * LIGHT.y + Math.sqrt(1 - d) * LIGHT.z;
        let t = lit > 0.84 ? 4 : lit > 0.66 ? 3 : lit > 0.16 ? 2 : lit > -0.3 ? 1 : 0;
        let use = ramp;
        if (skin) {
          const own = skin(long ? (oy * dx - ox * dy) / Math.sqrt(long) : ox, k);
          if (own) { use = own.ramp; t += own.lift ?? 0; }
        }
        put(y * w + x, use, Math.max(0, Math.min(4, t - shade)), p);
      }
    },
    stamp(rows, x, y, inks, p) {
      const [left, top] = [Math.round(x + origin.x), Math.round(y + origin.y)];
      for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
        const ink = inks[rows[j][i]];
        const [px, py] = [left + i, top + j];
        if (ink && px >= 0 && py >= 0 && px < w && py < h) put(py * w + px, ink[0], ink[1], p);
      }
    },
    finish() {
      const back = lx < 0 ? 1 : -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const own = part[i];
        if (own === EMPTY) { out[i] = 0; continue; }
        const at = (dx: number, dy: number) => (x + dx < 0 || y + dy < 0 || x + dx >= w || y + dy >= h ? EMPTY : part[i + dx + dy * w]);
        let t = tone[i];
        const [up, low, lit, dim] = [at(0, -1), at(0, 1), at(-back, 0), at(back, 0)];
        // lo que está adelante le hace sombra a lo de atrás
        if (up > own || lit > own || dim > own) t -= 1;
        // y el borde de la figura: claro de donde viene la luz, hondo del otro lado
        else if (low === EMPTY || dim === EMPTY) t -= 1;
        else if (up === EMPTY) t += 1;
        out[i] = ramps[i]![Math.max(0, Math.min(4, t))];
      }
      g.putImageData(img, 0, 0);
      return canvas;
    },
  };
}
