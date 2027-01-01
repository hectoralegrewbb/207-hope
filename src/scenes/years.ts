import { ball, clamp, dot, ease, mix, rand, span, type G } from "@/core/draw";
import { drawText, drawTextCentered, textWidth } from "@/core/font";
import { createLighting, levelAt, type Light } from "@/core/lighting";
import { PAL } from "@/core/palette";
import type { GameAudio } from "@/audio";
import { createGaryView } from "@/art/gary/view";
import { drawVisitor, innerArt } from "@/art/lastArt";
import { POD_H, POD_W, drawPod } from "@/art/pod";
import { guardBody, haulerArt } from "@/art/robotArt";
import { createScenery } from "@/art/scenery";
import { emptyPod } from "@/art/under/factoryArt";
import { hunterArt } from "@/art/under/hunterArt";
import { drawAsh, drawWarSky } from "@/art/warSky";
import { createGary } from "@/game/gary";
import { stateOf } from "@/game/render";
import { STORY } from "@/game/texts";
import { FABRICA } from "@/levels/fabrica";
import type { Scene } from "@/scenes/scene";

/** La última: lo que pasa en la calle y, mucho después, en el cuarto del fondo. */

/** Cuándo pasa cada cosa, en segundos. */
const AT = {
  hook: 1.5, open: 2.3, out: 4, leave: 5.3, alone: 8.2,
  inside: 11, sweep: 14.6, words: [17.4, 21.2], visitor: 23, first: 26, lit: 29.2, clear: 31.4, eyes: 33.2, last: 34.6, black: 38, title: 39.4, end: 47,
};
const CHAPTERS = [AT.inside, AT.visitor, AT.black, AT.end];
const BASE = FABRICA.vigil!.base;
const PLACE = 430;
/** Los que miran: a cuánto de Gary, y cuándo se van. */
const WATCHERS = [{ x: -104, at: 5.5 }, { x: -72, at: 5.9 }, { x: 66, at: 5.7 }, { x: 98, at: 6.2 }];
const LAMPS = [{ x: -62, up: 92, at: 5.1 }, { x: 74, up: 104, at: 5.6 }];

export function createYears(audio: GameAudio): Scene {
  let t = 0;
  let size = { w: 320, h: 180 };
  let rested = 0;
  const reached = (at: number, dt: number) => t - dt < at && t >= at;
  const scenery = createScenery(FABRICA);
  const lighting = createLighting();
  const view = createGaryView();
  const gary = createGary(0, 0);
  gary.down = 3;

  // ---------- la calle ----------

  function street(g: G, w: number, h: number, time: number, dt: number) {
    const floor = Math.round(h * 0.8);
    const [camX, camY] = [Math.round(PLACE - w * 0.5 + 8), FABRICA.ground - floor];
    const on = (x: number) => Math.round(PLACE + x - camX);
    drawWarSky(g, { w, h }, camX, floor, time, FABRICA.sky, { rise: 0 });
    scenery.draw(g, camX, camY, w);
    const lights: Light[] = [{ x: on(4), y: floor - 12, r: 60, a: 0.62, tint: "gold" }];
    const pod = on(-27);
    const opened = t > AT.open;
    const burning = t < AT.out && !(t > AT.out - 0.7 && Math.floor(time * 16) % 2);
    if (!opened) drawPod(g, pod, floor, time, { power: 0.9, sinceHit: 99, lamp: true });
    else {
      const art = emptyPod();
      g.drawImage(art.right, pod - Math.floor(art.w / 2), floor - art.h + 1);
      dot(g, pod - 3, floor - 18, PAL.metal, 6, 2);
      dot(g, pod - 3, floor - 16, burning ? PAL.emberHot : PAL.stoneDark, 6, 6);
      // la tapa, tirada
      const fly = clamp((t - AT.open) / 0.5, 0, 1);
      dot(g, pod - 20 - fly * 16, floor - 3 - Math.sin(fly * 3.14) * 22, PAL.metalDark, 14, 3);
      dot(g, pod - 20 - fly * 16, floor - 3 - Math.sin(fly * 3.14) * 22, PAL.metal, 14, 1);
    }
    if (burning) lights.push({ x: pod, y: floor - 15, r: 74, a: 0.9, tint: "ember" });
    // el que la abre
    const near = ease(span(t, 0.2, AT.hook)) - ease(span(t, AT.open + 0.4, AT.leave));
    if (t < AT.leave + 0.4) { const art = haulerArt(Math.floor(time * 24)); g.drawImage(art.right, pod - 13, mix(-30, floor - POD_H - 21, near)); lights.push({ x: pod, y: mix(-30, floor - POD_H - 14, near), r: 30, a: 0.75, tint: "rose" }); }
    for (const q of WATCHERS) {
      const go = Math.max(0, t - q.at);
      const way = q.x < 0 ? -1 : 1;
      const x = on(q.x + way * go * 46);
      const art = guardBody(go > 0 ? Math.floor(go * 7) % 4 : -1);
      const faces = go > 0 ? way : -way;
      g.drawImage(faces > 0 ? art.right : art.left, x - 9, floor - art.h + 1);
      if (go < 3) lights.push({ x: x + faces * 3, y: floor - 17, r: 24, a: 0.7, tint: "rose" });
    }
    // los reflectores: miran lo que quedó, y se apagan
    const beams: [number, number, number, number][] = [];
    for (const q of LAMPS) {
      const go = Math.max(0, t - q.at);
      const [x, y] = [on(q.x + Math.sign(q.x) * go * go * 24), floor - q.up + Math.sin(time * 1.6 + q.x) * 3 - go * go * 18];
      g.drawImage(hunterArt(Math.floor(time * 24), false).right, x - 15, y - 8);
      lights.push({ x, y, r: 28, a: 0.8, tint: "rose" });
      if (go <= 0) { beams.push([x, y, pod, floor - 14]); lights.push({ x: pod, y: floor - 14, r: 46, a: 0.6, tint: "rose" }); }
    }
    view.drawPack(g, on(0), floor, time, dt, stateOf(gary), null);
    lighting.resize(w, h);
    const ambient = mix(0.5, 0.3, span(t, AT.out, AT.alone));
    g.drawImage(lighting.render(lights, 0, 0, Math.round(ambient * 50) / 50, "ember"), 0, 0);
    gary.scarf.forEach((q, i) => Object.assign(q, { x: -i * 2.5, y: -15 + i * 0.5 + Math.sin(time * 3.4 - i * 0.9) * i * 0.5 }));
    view.drawBody(g, on(0), floor, dt, { state: stateOf(gary), cam: { x: 0, y: 0 }, level: levelAt(lights, on(0), floor - 14, ambient), faint: false });
    for (const [x, y, tx, ty] of beams) for (let k = 0.1; k < 1; k += 0.03) { g.globalAlpha = 0.24; const wide = 3 + k * 20; for (let i = -wide; i < wide; i += 2) dot(g, mix(x, tx, k) + i, mix(y, ty, k), PAL.rose, 1, 2); g.globalAlpha = 1; }
    drawAsh(g, { w, h }, camX, camY, time);
  }

  // ---------- el cuarto del fondo ----------

  function room(g: G, w: number, h: number, time: number) {
    const floor = Math.round(h * 0.78);
    const [camX, camY] = [Math.round(BASE - w * 0.56), FABRICA.ground - floor];
    const x = BASE - camX;
    dot(g, 0, 0, PAL.hullVoid, w, h);
    scenery.draw(g, camX, camY, w);
    // los años: cada vez más rápido
    const gone = span(t, AT.inside + 1.2, AT.visitor - 0.6);
    const turns = gone * gone * 15;
    const day = t > AT.visitor - 0.6 ? 0.55 : 0.5 + 0.5 * Math.sin(turns * Math.PI * 2 - 1);
    const warm = span(t, AT.lit, AT.lit + 1.6);
    const clear = ease(span(t, AT.clear, AT.clear + 1.5));
    const hole = x + 10;
    // la claridad que entra por el techo, con lo que cae
    for (let i = 0; i < 6; i++) { g.globalAlpha = 0.03 + day * 0.05; const wide = 15 + i * 4; dot(g, hole - wide, floor - 106, PAL.hullEdge, wide * 2, 106); }
    g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { const q = (time * (0.12 + rand(i) * 0.1) * (1 + (gone < 1 ? gone * 5 : 0)) + rand(i * 3)) % 1; dot(g, hole + (rand(i * 7) - 0.5) * 52 + Math.sin(time + i) * 4, floor - 104 + q * 104, i % 4 ? PAL.ash : PAL.bone); }
    const pulse = t < AT.lit ? 0.14 : mix(0.14, 1, warm);
    const inner = innerArt(t > AT.eyes);
    drawPod(g, x, floor - 5, t < AT.lit ? time * 0.45 : time, {
      power: pulse, sinceHit: 99, shaking: warm > 0.25 && warm < 0.6,
      clear: clear > 0 ? { k: clear, draw: (q, left, top) => { q.globalAlpha = clear; dot(q, left + 4, top + 6, PAL.emberDeep, POD_W - 8, POD_H - 8); dot(q, left + 6, top + 9, PAL.emberDark, POD_W - 12, POD_H - 14); q.drawImage(inner.right, left + POD_W / 2 - Math.floor(inner.w / 2), top + POD_H - 3 - inner.h); q.globalAlpha = 1; } } : undefined,
    });
    // la nieve que se fue juntando
    const heap = gone * 8;
    for (let i = -46; i < 50; i++) { const tall = heap * Math.max(0, 1 - ((i - 8) / 46) ** 2) * (0.75 + 0.25 * Math.sin(i * 0.5)); if (tall > 0.5) { dot(g, x + i, floor - tall, PAL.hullLight, 1, tall); dot(g, x + i, floor - tall, PAL.hullEdge, 1, 1); } }
    for (let i = 0; i < POD_W - 4; i++) { const tall = Math.round(gone * (2 + Math.sin(i * 0.7) * 1.2)); if (tall > 0) { dot(g, x - POD_W / 2 + 2 + i, floor - 5 - POD_H - tall, PAL.hullLight, 1, tall); dot(g, x - POD_W / 2 + 2 + i, floor - 5 - POD_H - tall, PAL.hullEdge, 1, 1); } }
    const lights: Light[] = [{ x: hole, y: floor - 64, r: 62, a: 0.25 + day * 0.4, tint: "spark" }, { x: hole, y: floor - 16, r: 54, a: 0.25 + day * 0.35, tint: "spark" }, { x, y: floor - 20, r: 24 + pulse * 82, a: 0.42 + pulse * 0.5, tint: "ember" }];
    // pasa uno con el reflector, mira, y sigue
    const look = span(t, AT.sweep, AT.sweep + 2.6);
    if (look > 0 && look < 1) { const k = look < 0.35 ? ease(look / 0.35) : look < 0.65 ? 1 : 1 - ease((look - 0.65) / 0.35); const sx = x - 170 + k * 166; lights.push({ x: sx, y: floor - 22, r: 52, a: 0.75, tint: "rose" }, { x: sx - 40, y: floor - 46, r: 30, a: 0.5, tint: "rose" }); }
    const visit = visitor(x, floor, time);
    if (visit) lights.push({ x: visit.x, y: visit.y, r: 66, a: 0.85, tint: "spark" });
    lighting.resize(w, h);
    g.drawImage(lighting.render(lights, 0, 0, 0.1, "spark"), 0, 0);
    if (visit) drawVisitor(g, visit.x, visit.y, 1, t > AT.lit + 0.6, time);
    if (clear > 0) ball(g, x, floor - 5 - POD_H + 3, 1, PAL.emberHot);
  }
  /** Por dónde anda el que llega. */
  function visitor(x: number, floor: number, time: number) {
    if (t < AT.visitor) return null;
    const k = ease(span(t, AT.visitor, AT.first - 0.3));
    return { x: mix(x - 250, x - 33, k), y: mix(floor - 74, floor - 27, k) + Math.sin(time * 2.2) * 2.4 };
  }

  // ---------- lo que se lee ----------

  function bubble(g: G, text: string, age: number, x: number, y: number, w: number) {
    const wide = textWidth(text) + 11;
    const left = Math.round(clamp(x - wide / 2, 4, w - wide - 4));
    const top = Math.round(y - 20);
    const open = clamp(age * 8, 0, 1);
    const tall = Math.max(3, Math.round(14 * open));
    dot(g, left - 1, top + 13 - tall, PAL.void, wide + 2, tall + 2);
    dot(g, left, top + 14 - tall, PAL.spark, wide, tall);
    dot(g, left + 1, top + 15 - tall, PAL.night, wide - 2, Math.max(1, tall - 2));
    for (let i = 0; i < 3; i++) dot(g, x - 2 + i, top + 13 + i, i ? PAL.spark : PAL.night, 5 - i * 2, 1);
    if (open >= 1) drawText(g, text.slice(0, Math.floor(age * 22)), left + 6, top + 5, PAL.sparkLight);
  }

  return {
    step(dt, next) {
      t += dt;
      rested += dt;
      // tocar adelanta hasta lo que sigue; recién caído no cuenta
      if (next && t > 4 && rested > 0.8) { rested = 0; t = CHAPTERS.find((c) => c > t + 0.01) ?? AT.end; return; }
      if (reached(AT.hook, dt)) audio.clang();
      if (reached(AT.open, dt)) { audio.crate(); audio.thud(); }
      if (reached(AT.out, dt)) audio.lamp(false);
      if (reached(AT.leave, dt)) audio.hush();
      if (reached(AT.sweep, dt)) audio.skitter();
      for (const at of [12.4, 15.4, 18.6, 21.6, 24.4]) if (reached(at, dt)) audio.heart(0.5);
      if (reached(AT.first, dt) || reached(AT.last, dt)) audio.ui();
      if (reached(AT.lit, dt)) audio.plug();
      if (reached(AT.lit + 0.9, dt)) audio.refuge();
      if (reached(AT.eyes, dt)) audio.mend();
      for (let k = 0; k < 6; k++) if (reached(AT.lit + 1.8 + k * 1.3, dt)) audio.heart(1);
      if (reached(AT.title, dt)) audio.win();
    },
    draw(g, w, h, time, dt) {
      size = { w, h };
      if (t < AT.inside) street(g, w, h, time, dt);
      else if (t < AT.black) room(g, w, h, time);
      else dot(g, 0, 0, PAL.void, w, h);
    },
    drawWords(g, w, h, time) {
      const scale = w / size.w;
      const caption = Math.min(span(t, AT.words[0], AT.words[0] + 0.7), 1 - span(t, AT.words[1] - 0.7, AT.words[1]));
      if (caption > 0) { g.globalAlpha = caption; drawTextCentered(g, STORY.last.years, w / 2, Math.round(h * 0.24), PAL.bone, 1, PAL.void); g.globalAlpha = 1; }
      const floor = Math.round(size.h * 0.78);
      const at = visitor(size.w * 0.56, floor, time);
      if (at && t < AT.black) for (const [from, to, text] of [[AT.first, AT.lit - 0.5, STORY.last.ten], [AT.lit + 0.7, AT.clear + 0.5, STORY.last.lit], [AT.last, AT.black - 0.6, STORY.last.alone]] as const) if (t > from && t < to) bubble(g, text, t - from, at.x * scale, (at.y - 9) * scale, w);
      if (t < AT.title) return;
      g.globalAlpha = Math.min(span(t, AT.title, AT.title + 1.4), 1 - span(t, AT.end - 1, AT.end));
      drawTextCentered(g, "207 HOPE", w / 2, Math.round(h * 0.4), PAL.line, 3, PAL.void);
      g.globalAlpha = Math.min(span(t, AT.title + 2, AT.title + 3.2), 1 - span(t, AT.end - 1, AT.end));
      drawTextCentered(g, STORY.last.next, w / 2, Math.round(h * 0.4) + 32, PAL.emberLight, 1, PAL.void);
      g.globalAlpha = 1;
    },
    dark: () => Math.max(1 - span(t, 0, 0.8), Math.min(span(t, AT.inside - 1.6, AT.inside), 1 - span(t, AT.inside, AT.inside + 1.4)), t < AT.black ? span(t, AT.black - 1.2, AT.black) : 0),
    done: () => t > AT.end,
    music: () => (t < AT.lit ? null : { level: 1, open: span(t, AT.lit, AT.lit + 4) }),
  };
}
