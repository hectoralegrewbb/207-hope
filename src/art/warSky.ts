import { baked, ball, clamp, dot, fade, rand, type G } from "@/core/draw";
import { NEON, PAL } from "@/core/palette";
import { drawFarWar } from "@/art/farWar";
import { drawArk } from "@/art/fleet";
import { drawRow, drawVeil } from "@/art/skyline";
import type { Sky } from "@/levels/types";

/**
 * El cielo de la guerra: las ciudades aéreas tapan todo y disparan para abajo. Mientras queda algo de día, se ve una franja
 * de luz entre ellas y el horizonte; cuando el cielo se cierra, queda como el de la memoria "Cien" de Iluminary.
 */

type View = { w: number; h: number };
const ARKS = 7;
const LOOP = 910;
/** Cuánto suben las naves cuando todavía hay día, y cuál lleva algo que late. */
const RISE = 34;
const WARM_ARK = 4;

/** El tramado de la unión entre dos tonos, como la luz del juego. Va horneado: son muchos puntos. */
const SEAM = 256;
const seam = (color: string) => baked(`union-${color}`, SEAM, 9, (g) => { for (let j = 1; j < 10; j++) for (let x = (j * 3) % 4; x < SEAM; x += j < 5 ? 2 : 4) dot(g, x, 9 - j, color); });
function band(g: G, y: number, color: string, view: View) {
  if (y >= view.h) return;
  dot(g, 0, y, color, view.w, view.h - y);
  for (let x = 0; x < view.w; x += SEAM) g.drawImage(seam(color), x, Math.round(y) - 9);
}

/** La luz del día que queda, de arriba para abajo: dónde empieza cada tono. */
const DAWN: [part: number, color: string][] = [[1, PAL.emberDark], [0.74, "#c4562a"], [0.52, PAL.ember], [0.34, PAL.emberLight], [0.17, PAL.skyWarm]];
function drawDawn(g: G, view: View, horizon: number, dawn: number, camX: number) {
  const tall = 10 + dawn * 78;
  for (const [part, color] of DAWN) band(g, horizon - Math.round(tall * part), color, view);
  // el sol, a medio hundir, cortado en franjas
  if (dawn < 0.25) return;
  const x = Math.round(view.w * 0.66 - camX * 0.012);
  const r = 15;
  const y = horizon - Math.round(4 + dawn * 9);
  ball(g, x, y, r, PAL.emberHot);
  ball(g, x, y, r - 2, PAL.sun);
  for (let j = 2; j < r; j += 4) dot(g, x - r, y + j, PAL.skyWarm, r * 2, 1 + Math.floor(j / 6));
}

/** Las balizas del resto de la ciudad: hilos rosas que bajan de las naves. */
function drawFarBeams(g: G, n: number, camX: number, top: number, low: number, view: View, t: number) {
  for (let i = 0; i < n; i++) {
    const x = ((rand(i * 7.3 + 2) * 1000 - camX * 0.13) % 1000 + 1000) % 1000 - 40;
    if (x < -4 || x > view.w + 4) continue;
    const foot = low - rand(i * 3.1) * 22;
    dot(g, x, top, Math.floor(t * 20 + i * 5) % 9 ? PAL.roseDark : PAL.rose, 1, foot - top);
    dot(g, x, top + ((t * (34 + rand(i) * 26) + i * 31) % Math.max(1, foot - top)), PAL.bone, 1, 3);
    dot(g, x - 2, foot - 1, PAL.rose, 5, 2);
  }
}

/** El agua, desde `y` para abajo: refleja la franja de luz y se mueve. */
function drawRiver(g: G, view: View, y: number, camX: number, dawn: number, t: number) {
  dot(g, 0, y, PAL.waterDeep, view.w, view.h - y);
  dot(g, 0, y, PAL.water, view.w, 2);
  for (let j = 2, n = 0; y + j < view.h; n++) {
    // las líneas se separan y se alargan a medida que se acercan
    const near = j / Math.max(1, view.h - y);
    const long = 8 + near * 30;
    const step = long * 2.2;
    const shift = camX * (0.2 + near * 0.55) + t * (4 + near * 9) * (n % 2 ? 1 : -1);
    const ink = dawn > 0.05 && rand(n * 3.7) < 0.35 + dawn * 0.5 ? (near < 0.25 ? PAL.emberLight : near < 0.55 ? PAL.ember : PAL.emberDark) : n % 3 ? PAL.water : PAL.waterLight;
    for (let x = -(((shift % step) + step) % step); x < view.w; x += step) if (rand(Math.floor((x + shift) / step) * 5.1 + n) > 0.3) dot(g, x, y + j, ink, long * (0.5 + rand(n + x) * 0.5), near > 0.5 ? 2 : 1);
    j += 2 + Math.floor(near * 5);
  }
}

/** Lo que bajan las naves al subir: poco, porque se está yendo hacia ellas. Lo de más abajo baja mucho más. */
const CLIMB = { fleet: 0.05, city: 1 };
/**
 * `ground`: a qué altura de la pantalla está la calle. `camX`: por dónde va la cámara. `river`: debajo de la ciudad hay agua.
 * `rise`: a cuánto de la calle se está.
 */
export function drawWarSky(g: G, view: View, camX: number, ground: number, t: number, sky: Sky, { river = false, rise = 0 } = {}) {
  // lo de lejos se mueve menos, también para arriba y para abajo
  const rest = view.h * 0.84;
  const at = (k: number) => Math.round(rest + (ground - rest) * k + rise * (k < 0.2 ? CLIMB.fleet : k * CLIMB.city));
  const { dawn } = sky;
  const lift = Math.round(Math.min(1, dawn * 1.15) * RISE);
  dot(g, 0, 0, PAL.void, view.w, view.h);
  band(g, at(0.1) - 108 - lift, PAL.roomDeep, view);
  band(g, at(0.12) - 62 - lift, PAL.emberDeep, view);
  if (dawn > 0.01) drawDawn(g, view, at(0.3) - 46, dawn, camX);
  for (let i = 0; i < ARKS; i++) {
    const x = (((i * (LOOP / ARKS) * 1.3 - camX * (0.05 + (i % 3) * 0.02)) % LOOP) + LOOP) % LOOP - 190;
    const deck = at(0.15) - 128 + (i % 3) * 15 - lift;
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
    if (sky.heart && i === WARM_ARK) drawHeart(g, x - 34, deck + 16, t);
  }
  const roofs = at(0.35) - 78;
  drawFarBeams(g, sky.beams, camX, at(0.15) - 104 - lift, roofs + 30, view, t);
  drawRow(g, 1, camX * 0.16, at(0.35) - 122, view.w);
  drawVeil(g, at(0.35) - 92, PAL.emberDark, 0.8, view.w);
  if (river) drawRiver(g, view, at(0.5) - 30, camX, dawn, t);
  drawFarWar(g, view, camX, at(0.5), t, sky, river);
  if (!river) {
    // con luz de día, los de adelante son más bajos y la dejan ver
    const low = Math.round(Math.min(1, dawn * 1.4) * 36);
    drawRow(g, 2, camX * 0.4, at(0.6) - 102 + low, view.w);
    drawVeil(g, at(0.6) - 64 + low, PAL.emberDeep, 0.9, view.w);
  }
  fade(g, view.w, view.h, 0.12);
}

/** Una sola luz cálida entre tantas naves, que late despacio. */
function drawHeart(g: G, x: number, y: number, t: number) {
  const k = (t * 0.72) % 1;
  const beat = Math.max(0, 1 - k * 6) + Math.max(0, 1 - Math.abs(k - 0.24) * 8) * 0.6;
  dot(g, x - 3, y - 2, PAL.emberDeep, 8, 5);
  dot(g, x - 2, y - 1, beat > 0.3 ? PAL.ember : PAL.emberDark, 6, 3);
  dot(g, x - 1, y - 1, beat > 0.45 ? PAL.emberHot : PAL.emberLight, 4, 2);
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
