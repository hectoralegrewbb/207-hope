import { baked, ball, chase, clamp, dot, ease, rand, span, type G } from "@/core/draw";
import { LINE_H, drawTextCentered, textWidth, wrapText } from "@/core/font";
import { createLighting, levelAt, type Light } from "@/core/lighting";
import { drawPanel } from "@/core/menu";
import { PAL } from "@/core/palette";
import { crateArt } from "@/art/itemArt";
import { drawArk } from "@/art/fleet";
import { createGaryView } from "@/art/gary/view";
import { drawSoldier, type SoldierClip } from "@/art/soldier";
import { paintRefuge, REFUGE } from "@/art/refugeArt";
import type { GameAudio } from "@/audio";
import { createGary, stepGary, stepScarf } from "@/game/gary";
import { stateOf } from "@/game/render";
import { STORY } from "@/game/texts";
import { NOTHING } from "@/game/world";

/**
 * La misión: abajo, en el subte, con los que quedaron. Gary entra, alguien prende un proyector y se ve una nave con algo
 * tibio adentro. No se dice qué es. Los renglones están en texts.ts.
 */

export type Scene = {
  /** `next`: tocaron para seguir. */
  step: (dt: number, next: boolean) => void;
  draw: (g: G, w: number, h: number, t: number, dt: number) => void;
  /** Los renglones, en la capa de los textos. */
  drawWords: (g: G, w: number, h: number, t: number) => void;
  /** De 0 a 1: cuánto se fue a negro. */
  dark: () => number;
  done: () => boolean;
};

const { w: W, floor: FLOOR } = REFUGE;
/** Dónde está cada cosa, de izquierda a derecha. */
const SPOT = { enter: 96, gary: 262, table: 320, lamp: 320 };
const PEOPLE: { x: number; look: number; clip: SoldierClip; dir: 1 | -1 }[] = [
  { x: 176, look: 1, clip: "down", dir: 1 }, { x: 214, look: 3, clip: "stand", dir: 1 }, { x: 384, look: 2, clip: "talk", dir: -1 }, { x: 424, look: 0, clip: "down", dir: -1 },
];
const TYPE_SPEED = 32;
const WALK_IN = 2.5;
const HOLO = { w: 176, h: 96 };

/** La nave, en luz: el mismo dibujo del cielo, teñido y rayado. */
const hologram = () => baked("holograma", HOLO.w, HOLO.h, (g) => {
  drawArk(g, HOLO.w / 2, 60, 170, 2);
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = 0.72;
  dot(g, 0, 0, PAL.spark, HOLO.w, HOLO.h);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "destination-out";
  for (let y = 0; y < HOLO.h; y += 3) dot(g, 0, y, "#000000", HOLO.w, 1);
  g.globalCompositeOperation = "source-over";
});

export function createBriefing(audio: GameAudio): Scene {
  const gary = createGary(SPOT.enter, FLOOR);
  const view = createGaryView();
  const lighting = createLighting();
  const land = { blocks: [{ x: -200, y: FLOOR, w: W + 400, h: 60 }], ledges: [] };
  const lines = STORY.mission;
  let t = 0;
  /** Qué renglón va, cuántas letras se leen y hace cuánto empezó. */
  let line = -1;
  let typed = 0;
  let since = 0;
  let leaving = -1;
  let glow = 0;
  let warmth = 0;
  let quake = 0;
  let nextQuake = 3.4;
  let beat = 0;

  const lights = (): Light[] => [
    { x: SPOT.lamp + Math.sin(t * 1.1) * 9, y: FLOOR - 92, r: 150, a: 0.8, tint: "ember" },
    { x: SPOT.table, y: FLOOR - 74, r: 124 * glow, a: 0.72 * glow, tint: "spark" },
    { x: 84, y: FLOOR - 70, r: 74, a: 0.42 + Math.sin(t * 7) * 0.05, tint: "ember" },
    { x: 488, y: FLOOR - 14, r: 72 + Math.sin(t * 9) * 2, a: 0.66, tint: "ember" },
    // al final la que alumbra es la de adentro
    { x: SPOT.table - 8, y: FLOOR - 78, r: 96 * warmth, a: 0.8 * warmth, tint: "ember" },
    { x: gary.body.x, y: FLOOR - 14, r: 34, a: 0.4, tint: "gold" },
  ];

  /** La luz tibia de adentro, con sus ondas. */
  function drawHeart(g: G, x: number, y: number) {
    const k = (beat % 1.4) / 1.4;
    for (const from of [0, 0.24]) {
      const q = k - from;
      if (q < 0) continue;
      const r = 6 + q * 46;
      const n = 20 + Math.floor(r);
      for (let i = 0; i < n; i++) if (rand(i * 1.7 + from) > q * 1.25) dot(g, x + Math.cos((i / n) * 6.283) * r, y + Math.sin((i / n) * 6.283) * r, q < 0.3 ? PAL.emberHot : PAL.emberLight);
    }
    const big = k < 0.16 || (k > 0.24 && k < 0.34) ? 1.6 : 0;
    ball(g, x, y, 5 + big, PAL.emberDark);
    ball(g, x, y, 3.8 + big, PAL.ember);
    ball(g, x, y, 2.4 + big, PAL.emberLight);
    ball(g, x, y, 1.2 + big * 0.6, PAL.emberHot);
  }

  function drawHologram(g: G, x: number, y: number) {
    if (glow < 0.05 || rand(Math.floor(t * 24)) > glow + 0.4) return;
    // el cono de luz que sale de la caja
    for (let j = 0; j < 30; j += 2) { const half = 6 + j * 1.5; for (let i = (j / 2) % 4; i < half * 2; i += 4) dot(g, x - half + i, FLOOR - 26 - j, PAL.sparkDark); }
    const img = hologram();
    const near = clamp(line >= 2 ? 1 : line === 1 ? 0.6 + since * 0.2 : 0, 0, 1);
    const bob = Math.round(Math.sin(t * 1.3) * 1.6);
    g.imageSmoothingEnabled = false;
    g.globalAlpha = 0.9 * glow;
    // al principio son varias; después queda una sola, y se acerca
    if (near < 1) for (const [dx, dy] of [[-62, 4], [62, -4]] as const) {
      g.globalAlpha = (1 - near) * 0.8 * glow;
      g.drawImage(img, Math.round(x + dx - HOLO.w / 6), Math.round(y + dy - HOLO.h / 6 + bob), Math.round(HOLO.w / 3), Math.round(HOLO.h / 3));
    }
    const size = line < 1 ? 0.34 : 0.34 + ease(near) * 0.66;
    g.globalAlpha = glow * (1 - warmth * 0.45);
    const [iw, ih] = [Math.round(HOLO.w * size), Math.round(HOLO.h * size)];
    g.drawImage(img, Math.round(x - iw / 2), Math.round(y - 12 - ih / 2 + bob), iw, ih);
    g.globalAlpha = 1;
    if (line >= 2) drawHeart(g, x - 8, y + 2 + bob);
    if (line !== 1) return;
    // los corchetes que la eligen
    const [hw, hh] = [iw / 2 + 5, ih / 2 + 3];
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { dot(g, x + sx * hw - (sx > 0 ? 6 : 0), y - 12 + bob + sy * hh, PAL.sparkLight, 7, 1); dot(g, x + sx * hw, y - 12 + bob + sy * hh - (sy > 0 ? 5 : 0), PAL.sparkLight, 1, 6); }
  }

  return {
    step(dt, next) {
      t += dt;
      since += dt;
      beat += dt;
      quake = Math.max(0, quake - dt);
      if ((nextQuake -= dt) < 0) { nextQuake = 4 + rand(t) * 5; quake = 0.5; audio.farBoom(); }
      const gap = SPOT.gary - gary.body.x;
      for (const e of stepGary(gary, { ...NOTHING, x: gap > 3 && t > 0.5 ? 1 : 0 }, land, dt)) if (e === "step") audio.step(false);
      // entra caminando, no corriendo
      gary.body.vx = clamp(gary.body.vx, -70, 70);
      stepScarf(gary, dt, 2, t);
      glow = chase(glow, t > WALK_IN - 0.2 && leaving < 0 ? 1 : 0, 3.4, dt);
      warmth = chase(warmth, line >= 2 ? 1 : 0, 1.6, dt);
      if (leaving >= 0) return void (leaving += dt);
      if (line < 0) {
        if (t < WALK_IN + 0.5) return;
        line = 0;
        typed = since = 0;
        audio.mode();
      }
      const full = lines[line].length;
      const was = Math.floor(typed);
      typed = Math.min(full, typed + dt * TYPE_SPEED);
      if (Math.floor(typed) !== was && Math.floor(typed) % 3 === 0) audio.ui();
      if (line === 2 && Math.floor(beat / 1.4) !== Math.floor((beat - dt) / 1.4)) audio.heart(1);
      if (!next) return;
      if (typed < full) { typed = full; return; }
      if (line + 1 < lines.length) {
        line++;
        typed = since = 0;
        if (line === 2) beat = 0;
        audio.confirm();
      } else leaving = 0;
    },
    draw(g, w, h, time, dt) {
      const jolt = quake > 0 ? Math.round(Math.sin(time * 60) * quake * 3) : 0;
      const camX = Math.round(W / 2 - w / 2);
      const camY = Math.round(FLOOR - h * (w > h ? 0.78 : 0.62)) + jolt;
      dot(g, 0, 0, PAL.void, w, h);
      paintRefuge(g, -camX, -camY, time, SPOT.lamp);
      const crate = crateArt().right;
      for (const [dx, dy] of [[-17, 0], [1, 0], [-8, 16]]) g.drawImage(crate, SPOT.table + dx - camX, FLOOR - 16 - dy - camY);
      const list = lights();
      // polvo del techo, con cada bomba
      if (quake > 0) for (let i = 0; i < 26; i++) dot(g, rand(i * 3) * w, (rand(i * 7) * h * 0.5 + (0.5 - quake) * 150) % h, PAL.ashDark, 1, 2);
      lighting.resize(w, h);
      g.drawImage(lighting.render(list, camX, camY, 0.3), 0, 0);
      drawHologram(g, SPOT.table - camX, FLOOR - 80 - camY);
      for (const p of PEOPLE) drawSoldier(g, p.x - camX, FLOOR - camY, { look: p.look, clip: p.clip, k: (Math.floor(time * 1.6 + p.look * 0.7) % 2) * 0.9, dir: p.dir, angle: 0.44, kick: false }, levelAt(list, p.x, FLOOR - 14, 0.3));
      const at = { x: Math.round(gary.body.x) - camX, y: FLOOR - camY };
      view.drawPack(g, at.x, at.y, time, dt, stateOf(gary), null);
      view.drawBody(g, at.x, at.y, dt, { state: stateOf(gary), cam: { x: camX, y: camY }, level: levelAt(list, gary.body.x, FLOOR - 16, 0.3), faint: false });
    },
    drawWords(g, w, h, time) {
      if (line < 0 || leaving >= 0) return;
      const text = lines[line];
      const rows = wrapText(text, Math.min(w - 40, 250));
      const box = { w: Math.min(w - 16, Math.max(...rows.map((r) => textWidth(r))) + 28), h: rows.length * LINE_H + 16 };
      const [x, y] = [Math.round(w / 2 - box.w / 2), Math.round(h - box.h - (w > h ? 8 : h * 0.2))];
      drawPanel(g, { x, y, ...box }, PAL.line);
      let left = Math.floor(typed);
      rows.forEach((row, i) => {
        // se centra el renglón entero, para que no se corra mientras se escribe
        const shown = row.slice(0, Math.max(0, left));
        if (shown) drawTextCentered(g, shown, w / 2 - (textWidth(row) - textWidth(shown)) / 2, y + 8 + i * LINE_H, PAL.bone);
        left -= row.length + 1;
      });
      if (typed >= text.length && Math.floor(time * 3) % 2) for (let i = 0; i < 3; i++) dot(g, x + box.w - 10 + i, y + box.h - 7 + i, PAL.line, 5 - i * 2, 1);
    },
    dark: () => (leaving >= 0 ? span(leaving, 0, 1) : 1 - span(t, 0, 0.9)),
    done: () => leaving > 1.15,
  };
}
