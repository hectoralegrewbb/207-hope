import { dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { spread, type Backdrop } from "@/art/under/kit";

/** El subte: la bóveda de una estación, las vías, formaciones paradas y, cada tanto, un tren que no para. */

const WALL = "#0b1719";
const RIB = "#13282b";
const RIB_EDGE = "#234244";
const DARK = "#050b0d";
const LOOP = 1020;
const TALL = 300;
/** Dónde está la vía del fondo, en el dibujo. */
const RAIL = 212;
const EVERY = 170;
/** Segundos entre un tren y el siguiente. */
const LAP = 15;

/** Una formación parada: coches a oscuras, alguno con la luz de emergencia. */
function cars(g: G, x: number, y: number, n: number, seed: number) {
  for (let c = 0; c < n; c++) {
    const cx = x + c * 84;
    const sunk = rand(c * 3.1 + seed) > 0.72 ? 4 : 0;
    dot(g, cx, y - 34 + sunk, "#182f33", 80, 32);
    dot(g, cx + 3, y - 36 + sunk, "#1f3b3f", 74, 2);
    dot(g, cx, y - 14 + sunk, "#234a49", 80, 3);
    for (let k = 0; k < 5; k++) {
      dot(g, cx + 5 + k * 15, y - 30 + sunk, rand(c * 7 + k + seed) > 0.86 ? "#55542f" : "#070f11", 10, 12);
      if (k % 2) dot(g, cx + 5 + k * 15, y - 30 + sunk, "#0c191b", 10, 26);
    }
    dot(g, cx + 80, y - 26 + sunk, DARK, 4, 20);
    for (const o of [10, 62]) dot(g, cx + o, y - 3, DARK, 12, 5);
  }
}

function paint(g: G) {
  dot(g, 0, 0, DARK, LOOP, TALL);
  const top = 92;
  dot(g, 0, top, WALL, LOOP, RAIL - top);
  // azulejos, con huecos
  for (let y = top; y < RAIL - 6; y += 6) for (let x = ((y / 6) % 2) * 5; x < LOOP; x += 10) {
    const v = rand(x * 1.7 + y * 3.1);
    if (v > 0.35) dot(g, x, y, v > 0.86 ? "#1a3234" : "#102022", 9, 5);
  }
  dot(g, 0, top + 10, "#17433f", LOOP, 5);
  // los avisos que nadie lee más
  for (let x = 62; x < LOOP; x += 255) {
    dot(g, x, top + 22, RIB_EDGE, 62, 30);
    dot(g, x + 2, top + 24, DARK, 58, 26);
    for (let k = 0; k < 9; k++) if (rand(k * 2.3 + x) > 0.4) dot(g, x + 4 + k * 6, top + 28 + (k % 3) * 5, "#1d2f2d", 5, 11);
  }
  // costillas de la bóveda: arcos de lado a lado
  for (let x = 0; x < LOOP; x += EVERY) {
    for (let i = 0; i < EVERY / 2; i++) {
      const y = Math.round(20 + (1 - Math.sqrt(1 - (1 - i / (EVERY / 2)) ** 2)) * (top - 12));
      for (const s of [-1, 1]) {
        const cx = x + EVERY / 2 + s * (EVERY / 2 - i);
        dot(g, cx, y - 9, RIB, 1, 9);
        dot(g, cx, y, RIB_EDGE);
      }
    }
    dot(g, x - 7, top - 4, RIB, 14, RAIL - top + 4);
    dot(g, x - 7, top - 4, RIB_EDGE, 1, RAIL - top + 4);
    dot(g, x - 10, top - 6, RIB_EDGE, 20, 3);
  }
  // balasto, durmientes y rieles
  dot(g, 0, RAIL, "#0a1314", LOOP, TALL - RAIL);
  for (let x = 0; x < LOOP; x += 9) dot(g, x, RAIL + 2, "#1c130e", 6, 4);
  for (const o of [0, 9]) dot(g, 0, RAIL + o, "#456464", LOOP, 1);
  for (let x = 0; x < LOOP; x += 3) if (rand(x * 1.9) > 0.5) dot(g, x, RAIL + 11 + rand(x * 2.7) * 60, "#142224", 2, 1);
  cars(g, 130, RAIL, 3, 5);
  cars(g, 690, RAIL, 2, 11);
}

export const SUBWAY_BACK: Backdrop = {
  loop: LOOP, tall: TALL, low: 236, depth: 0.38, paint, fill: [DARK, "#0a1314"],
  live(g, view, shift, y, t) {
    const rail = y + RAIL;
    const k = (t % LAP) / LAP;
    // el que nunca para: pasa entero, con las luces prendidas y nadie adentro
    if (k < 0.3) {
      const long = 520;
      const x = Math.round(view.w + 40 - (k / 0.3) * (view.w + long + 80));
      dot(g, x, rail - 36, "#1d3a3d", long, 34);
      dot(g, x, rail - 15, "#2b615c", long, 3);
      for (let c = 0; c < long - 12; c += 15) dot(g, x + 4 + c, rail - 31, Math.floor(t * 12 + c) % 23 ? "#9c8f58" : "#2a3326", 10, 12);
      for (let c = 84; c < long; c += 84) dot(g, x + c, rail - 32, DARK, 3, 30);
      if (Math.floor(t * 20) % 5 === 0) dot(g, x + 40 + (Math.floor(t * 170) % (long - 80)), rail + 1, "#bfe8ff", 3, 2);
    }
    // señales de vía: cambian cuando el tren pasó
    spread(view, shift, 340, 20, (x) => {
      const s = rail - 52;
      dot(g, x, s, DARK, 6, 14);
      dot(g, x + 2, s + 14, DARK, 2, 38);
      dot(g, x + 2, s + 2, k < 0.36 ? "#a83a2e" : "#241012", 2, 3);
      dot(g, x + 2, s + 8, k < 0.36 ? "#0d1f1c" : "#2f9c83", 2, 3);
    });
    // tubos que titilan
    spread(view, shift, 290, 30, (x, i) => {
      const on = rand(i + Math.floor(t * 9)) > (rand(i * 1.7) > 0.5 ? 0.12 : 0.75);
      dot(g, x - 12, y + 88, on ? "#a9c4b4" : "#182c2d", 24, 2);
      if (!on) return;
      g.globalAlpha = 0.07;
      for (let j = 0; j < 9; j++) dot(g, x - 12 - j * 2.6, y + 91 + j * 11, PAL.tileEdge, 24 + j * 5.2, 11);
      g.globalAlpha = 1;
    });
  },
};
