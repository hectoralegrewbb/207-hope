import { ball, dot, rand, type G } from "@/core/draw";
import { spread, type Backdrop } from "@/art/under/kit";

/** Las cloacas: bóvedas de ladrillo y bocas de desagüe que siguen tirando agua. */

const BRICK = "#171329";
const JOINT = "#0e0b1b";
const EDGE = "#262041";
const DARK = "#080612";
const LOOP = 950;
const TALL = 340;
/** Dónde está el espejo de agua del fondo, en el dibujo. */
const SEA = 246;
const EVERY = 190;
const mouthAt = (i: number) => { const n = ((i % 5) + 5) % 5; return { x: i * EVERY + 60 + Math.floor(rand(n * 5.1) * 50), y: Math.floor(112 + rand(n * 6.3) * 60), r: 17 + Math.floor(rand(n * 7.7) * 9), n }; };

/** Boca redonda con su aro de ladrillos. Algunas perdieron un pedazo. */
function mouth(g: G, x: number, y: number, r: number, n: number) {
  ball(g, x, y, r + 7, EDGE);
  ball(g, x, y, r + 5, BRICK);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (rand(i * 1.3 + n) > 0.84) ball(g, x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), 4, JOINT);
    else dot(g, x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3), JOINT, 2, 2);
  }
  ball(g, x, y, r, DARK);
  // barrotes vencidos
  for (let k = -1; k <= 1; k++) if (rand(n * 3.7 + k) > 0.3) for (let j = -r + 2; j < r - 1; j++) if (Math.abs(j) < Math.sqrt(r * r - (k * r * 0.5) ** 2)) dot(g, x + k * r * 0.5 + Math.sin(j * 0.2 + n) * (rand(k + n * 2) > 0.7 ? 3 : 0), y + j, "#1d1a30", 2, 1);
}

function paint(g: G) {
  ["#0a0814", "#120f22", "#161a30", "#132038"].forEach((c, k) => dot(g, 0, (SEA * k) / 4, c, LOOP, SEA / 4 + 1));
  for (let y = 6; y < SEA; y += 9) for (let x = ((y / 9) % 2) * 9; x < LOOP; x += 18) {
    const v = rand(x * 1.1 + y * 2.9);
    if (v < 0.62) continue;
    dot(g, x, y, BRICK, 16, 7);
    dot(g, x, y, v > 0.92 ? EDGE : BRICK, 16, 1);
  }
  // arcos de la bóveda, con su pilar
  for (let x = 0; x <= LOOP; x += EVERY) {
    for (let i = 0; i < 95; i++) {
      const top = Math.round(40 + (1 - Math.sin((i / 95) * Math.PI * 0.5)) * 92);
      for (const s of [-1, 1]) { dot(g, x + s * (95 - i), top - 12, DARK, 1, 12); dot(g, x + s * (95 - i), top, EDGE); }
    }
    for (let y = 126; y < SEA; y++) { const w = 13 + ((y - 126) / 120) * 4; dot(g, x + 95 - w / 2, y, DARK, w, 1); }
    dot(g, x + 88, 126, EDGE, 1, SEA - 126);
  }
  dot(g, 0, 0, DARK, LOOP, 24);
  for (let i = 0; i < 5; i++) { const m = mouthAt(i); mouth(g, m.x, m.y, m.r, m.n); }
  ["#10203a", "#0d1a31", "#0a1428", "#070e1d"].forEach((c, k) => dot(g, 0, SEA + ((TALL - SEA) * k) / 4, c, LOOP, (TALL - SEA) / 4 + 1));
}

export const SEWER_BACK: Backdrop = {
  loop: LOOP, tall: TALL, low: 262, depth: 0.36, paint, fill: [DARK, "#070e1d"],
  live(g, view, shift, y, t) {
    const sea = y + SEA;
    for (let i = Math.floor((shift - 120) / EVERY); i * EVERY < shift + view.w + 60; i++) {
      const m = mouthAt(i);
      if (rand(m.n * 9.1) < 0.3) continue;
      const x = m.x - shift;
      const top = y + m.y + m.r - 2;
      const wide = 5 + Math.floor(rand(m.n * 8.3) * 8);
      g.globalAlpha = 0.5;
      dot(g, x - wide / 2, top, "#152c4c", wide, Math.max(0, sea - top));
      g.globalAlpha = 1;
      for (let k = 0; k < wide; k += 3) for (let j = (t * (60 + rand(k + m.n) * 40) + rand(m.n * 3 + k) * 30) % 30; j < sea - top; j += 30) dot(g, x - wide / 2 + k, top + j, "#27507e", 1, 8);
      for (let k = 0; k < 5; k++) dot(g, x + Math.sin(t * 3 + k * 2) * wide * 0.9, sea - (Math.floor(t * 8 + k) % 3), "#2f5f92", 2, 1);
    }
    for (let i = 0; i < 26; i++) {
      const at = sea + Math.round(rand(i * 1.3) ** 1.4 * (TALL - SEA));
      const x = (((rand(i * 2.1) * 1100 - shift + Math.sin(t * 0.4 + i) * 10) % (view.w + 60)) + view.w + 60) % (view.w + 60) - 30;
      const k = Math.sin(t * 1.1 + i * 2);
      if (k > 0) dot(g, x, at, "#21466f", 4 + k * 13, 1);
    }
    // la luz de las tapas de la calle
    spread(view, shift, 270, 60, (x, i) => {
      g.globalAlpha = 0.07 + Math.sin(t * 0.4 + i * 2) * 0.025;
      for (let j = 0; j < 10; j++) dot(g, x - 2 + j * 1.4 - j, y + j * 24, "#786a96", 5 + j * 2, 24);
      g.globalAlpha = 1;
    });
  },
};
