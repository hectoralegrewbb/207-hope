import { rand, type G } from "@/core/draw";

/** Cómo es un fondo de los que no tienen cielo. */

export type View = { w: number; h: number };
export type Backdrop = {
  /** Cada cuánto se repite, y el alto; `low`: a qué altura del dibujo queda el piso del nivel. */
  loop: number;
  tall: number;
  low: number;
  /** Cuánto se mueve con la cámara. */
  depth: number;
  paint: (g: G) => void;
  /** `shift`: corrimiento de la capa. `y`: dónde empieza en la pantalla. */
  live?: (g: G, view: View, shift: number, y: number, t: number) => void;
  /** Con qué se llena lo que quede arriba y abajo. */
  fill: [string, string];
};

/** Reparte cosas cada tanto a lo largo de la capa: llama a `each` con las que entran en la pantalla. */
export function spread(view: View, shift: number, every: number, pad: number, each: (x: number, i: number) => void) {
  for (let i = Math.floor((shift - pad) / every); i <= Math.ceil((shift + view.w + pad) / every); i++) each(Math.round(i * every + rand(i * 3.3) * every * 0.5 - shift), i);
}
