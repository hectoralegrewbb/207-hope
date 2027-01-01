import type { G } from "@/core/draw";

/** Una escena: pasa sola entre dos niveles. */
export type Scene = {
  /** `next`: tocaron para seguir. */
  step: (dt: number, next: boolean) => void;
  draw: (g: G, w: number, h: number, t: number, dt: number) => void;
  /** Los renglones, en la capa de los textos. */
  drawWords: (g: G, w: number, h: number, t: number) => void;
  /** De 0 a 1: cuánto se fue a negro. */
  dark: () => number;
  done: () => boolean;
  /** Cuánta música lleva. Si no dice nada, apenas se oye. */
  music?: () => { level: 0 | 1 | 2; open: number } | null;
};
