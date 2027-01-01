import { clamp, dot, fade, rand, type G } from "@/core/draw";
import { NEON, PAL } from "@/core/palette";
import { drawArk } from "@/art/fleet";
import { drawRow, drawVeil } from "@/art/skyline";

/** El cielo de la guerra: las ciudades aéreas tapan todo y disparan para abajo. Es el mismo de la memoria "Cien" de Iluminary. */

type View = { w: number; h: number };
const ARKS = 7;
const LOOP = 910;

function band(g: G, y: number, color: string, view: View) {
  if (y >= view.h) return;
  dot(g, 0, y, color, view.w, view.h - y);
  // tramado en la unión, como la luz del juego
  for (let j = 1; j < 10; j++) for (let x = (j * 3) % 4; x < view.w; x += j < 5 ? 2 : 4) dot(g, x, y - j, color);
}

/** `ground`: a qué altura de la pantalla está la calle. `camX`: por dónde va la cámara. */
export function drawWarSky(g: G, view: View, camX: number, ground: number, t: number) {
  // lo de lejos se mueve menos, también para arriba y para abajo
  const rest = view.h * 0.84;
  const at = (k: number) => Math.round(rest + (ground - rest) * k);
  dot(g, 0, 0, PAL.void, view.w, view.h);
  band(g, at(0.1) - 108, PAL.roomDeep, view);
  band(g, at(0.12) - 62, PAL.emberDeep, view);
  for (let i = 0; i < ARKS; i++) {
    const x = (((i * (LOOP / ARKS) * 1.3 - camX * (0.05 + (i % 3) * 0.02)) % LOOP) + LOOP) % LOOP - 190;
    const deck = at(0.15) - 128 + (i % 3) * 15;
    drawArk(g, x, deck, 220 + (i % 3) * 50, i % 4);
    // de la panza salen los disparos a la ciudad
    const k = (t * 0.45 + rand(i)) % 1;
    const gun = x + 20 * (i % 3) - 20;
    if (k < 0.13) {
      dot(g, gun, deck + 28, NEON.rose[1], 3, at(0.3) - deck);
      dot(g, gun + 1, deck + 28, PAL.bone, 1, at(0.3) - deck);
    }
    if (k > 0.08 && k < 0.28) {
      g.globalAlpha = clamp((0.28 - k) * 3, 0, 0.5);
      dot(g, gun - 16, at(0.25) - 40, PAL.emberLight, 34, 40);
      g.globalAlpha = 1;
    }
  }
  drawRow(g, 1, camX * 0.16, at(0.35) - 122, view.w);
  drawVeil(g, at(0.35) - 92, PAL.emberDark, 0.8, view.w);
  drawRow(g, 2, camX * 0.4, at(0.6) - 102, view.w);
  drawVeil(g, at(0.6) - 64, PAL.emberDeep, 0.9, view.w);
  fade(g, view.w, view.h, 0.12);
}

/** Ceniza que baja despacio, más cerca que todo lo demás. */
export function drawAsh(g: G, view: View, camX: number, camY: number, t: number) {
  for (let i = 0; i < 26; i++) {
    const depth = 0.7 + rand(i) * 0.7;
    const x = (((rand(i * 3) * 600 + Math.sin(t * 0.7 + i) * 9 - t * 7 * depth - camX * depth) % (view.w + 20)) + view.w + 20) % (view.w + 20) - 10;
    const y = (((rand(i * 5) * 400 + t * (9 + rand(i) * 12) - camY * depth) % (view.h + 10)) + view.h + 10) % (view.h + 10) - 5;
    dot(g, x, y, rand(i * 7) > 0.82 ? (Math.sin(t * 5 + i) > 0 ? PAL.ember : PAL.emberDark) : PAL.ashDark);
  }
}
