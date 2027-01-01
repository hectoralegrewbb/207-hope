import { dot, type G } from "@/core/draw";
import { drawCrown, drawDetails, drawMural, drawRoofline, muralOf } from "@/art/town/details";
import { breakTower } from "@/art/town/ruin";
import { drawWall, type Material } from "@/art/town/walls";
import { drawPane, layPanes, type Pane } from "@/art/town/windows";
import { PAL } from "@/core/palette";

/**
 * Los edificios de la ciudad. Cada uno junta un color (`paint`) y un material (`made`), y de ahí salen la pared
 * (walls.ts), las ventanas (windows.ts), el remate y los detalles (details.ts) y la ruina (ruin.ts). Los choques
 * no dependen de nada de esto: son el rectángulo de siempre.
 */

/** Hasta dónde baja la pared y a qué altura está la vereda. */
export type Street = { ground: number; h: number };
export type Paint = { wall: string; hi: string; lo: string; trim: string };
export type Tower = {
  x: number; w: number; top: number; paint: Paint; seed: number;
  /** Si no se dice, sale del número. */
  made?: Material;
  /** Cuántas ventanas están apagadas, de 0 a 1. */
  dim?: number;
  /** La guerra le pasó por encima. */
  ruin?: boolean;
  /** Se ve entero y de lejos: lleva cosas arriba del techo y escalera de incendio. */
  roof?: boolean;
};
export const BRICK: Paint = { wall: PAL.room, hi: PAL.roomLight, lo: PAL.roomDark, trim: PAL.creamDark };
export const TEAL: Paint = { wall: PAL.kioskDark, hi: PAL.kiosk, lo: PAL.tileDark, trim: PAL.tileEdge };
export const SLATE: Paint = { wall: PAL.road, hi: PAL.roadLight, lo: PAL.roadDark, trim: PAL.roadEdge };
export const PLUM: Paint = { wall: PAL.cobble, hi: PAL.cobbleLight, lo: PAL.roomDark, trim: PAL.creamDark };
export const OCHRE: Paint = { wall: PAL.woodDark, hi: PAL.wood, lo: PAL.roomDark, trim: PAL.paper };
export const NAVY: Paint = { wall: PAL.roof, hi: PAL.roofLight, lo: PAL.roofDark, trim: PAL.roofEdge };
export const SAGE: Paint = { wall: PAL.sew, hi: PAL.sewLight, lo: PAL.sewDark, trim: PAL.lime };
export const CLAY: Paint = { wall: PAL.brick, hi: PAL.brickLight, lo: PAL.roomDark, trim: PAL.cream };
/** Sale de una pared: `x` es el borde izquierdo e `y`, el piso. */
export type Balcony = { x: number; y: number; w: number };
export type Slab = { x: number; y: number; w: number; h: number };

const MATERIALS: Material[] = ["brick", "panel", "stucco", "deco", "works", "glass"];
const PAINTS = [BRICK, SLATE, OCHRE, TEAL, PLUM, NAVY, CLAY, SAGE];
/** Material y color para una cuadra larga: nunca dos iguales seguidos. */
export const styleAt = (i: number, seed = 0) => ({ made: MATERIALS[(i * 5 + seed) % MATERIALS.length], paint: PAINTS[(i * 3 + seed) % PAINTS.length] });
const madeOf = (t: Tower): Material => t.made ?? MATERIALS[t.seed % MATERIALS.length];

export const windowsOf = (t: Tower, ground: number): Pane[] => layPanes(t, madeOf(t), ground, muralOf(t, ground, madeOf(t)));

export function drawTower(g: G, t: Tower, { ground, h: bottom }: Street) {
  const made = madeOf(t);
  const h = bottom - t.top;
  // si le arrancaron la esquina, arriba ya no queda nada en pie
  if (t.roof && !(t.ruin && t.seed % 3)) drawRoofline(g, t);
  dot(g, t.x - 1, t.top, PAL.void, t.w + 2, h);
  drawWall(g, made, { x: t.x, y: t.top, w: t.w, h }, t.paint, t.seed);
  const mural = muralOf(t, ground, made);
  if (mural) drawMural(g, mural, t.seed);
  drawCrown(g, t, made);
  windowsOf(t, ground).forEach((q) => drawPane(g, made, q, t.paint));
  drawDetails(g, t, made, ground);
  if (t.ruin) breakTower(g, t, ground);
}
