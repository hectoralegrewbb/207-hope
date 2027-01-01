import { ball, clamp, dot, ease, mix, rand, span, type G } from "@/core/draw";
import { createLighting, type Light } from "@/core/lighting";
import { PAL } from "@/core/palette";
import type { GameAudio } from "@/audio";
import { createGaryView } from "@/art/gary/view";
import { drawPod } from "@/art/pod";
import { paintCar } from "@/art/under/trainArt";
import { createGary } from "@/game/gary";
import { stateOf } from "@/game/render";
import type { Scene } from "@/scenes/scene";

/** El tren cae. Abajo hay agua: la corriente se lleva la luz, y Gary se queda a oscuras. Sin una palabra. */

const AT = { water: 1.9, splash: 2.05, part: 4.6, lost: 8.4, end: 10.2 };

export function createPlunge(audio: GameAudio): Scene {
  let t = 0;
  let skipped = -1;
  const reached = (at: number, dt: number) => t - dt < at && t >= at;
  const lighting = createLighting();
  const view = createGaryView();
  const gary = createGary(0, 0);
  gary.sinceHurt = 0;

  /** El piso que cede: cascotes y el coche que se va de punta. */
  function collapse(g: G, w: number, h: number) {
    dot(g, 0, 0, PAL.tileVoid, w, h);
    for (let x = 0; x < w; x += 24) dot(g, x, 0, PAL.tileDeep, 22, h);
    const k = t / AT.water;
    for (const [x0, lag, turn] of [[-0.08, 0, 0.5], [0.36, 0.1, 0.9], [0.74, 0.22, -0.4]]) {
      const q = Math.max(0, k - lag);
      g.save();
      g.imageSmoothingEnabled = false;
      g.translate(Math.round(w * x0 + 60), Math.round(h * 0.36 + q * q * h * 1.3));
      g.rotate(turn * q * 1.5);
      paintCar(g, { x: -69, y: 0, w: 138, h: 12, made: "car" });
      g.restore();
    }
    for (let i = 0; i < 46; i++) {
      const s = 3 + rand(i * 3) * 13;
      const y = ((rand(i) * 1.6 - 0.9) + k * (1.2 + rand(i * 7) * 1.3)) * h;
      const x = rand(i * 5) * w;
      dot(g, x - 1, y - 1, PAL.void, s + 2, s * 0.8 + 2);
      dot(g, x, y, i % 3 ? PAL.tileDark : PAL.tile, s, s * 0.8);
      dot(g, x, y, PAL.tileLight, s, 1);
    }
  }

  /** Bajo el agua: se hunden los dos, y a ella se la lleva la corriente. */
  function under(g: G, w: number, h: number, time: number, dt: number) {
    ["#1b4877", "#15396a", "#10294c", "#0b1c38", "#071226"].forEach((c, i) => dot(g, 0, (h * i) / 5, c, w, h / 5 + 1));
    const s = t - AT.water;
    const surface = h * 0.1 - s * 5;
    for (let x = 0; x < w; x += 3) dot(g, x, surface + Math.sin(x * 0.07 + time * 2) * 2, PAL.waterLight, 3, 2);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { g.globalAlpha = 0.05; dot(g, w * (0.1 + i * 0.17) + j * 5 + Math.sin(time * 0.5 + i) * 8, surface + j * h * 0.1, PAL.sparkLight, 9, h * 0.1); g.globalAlpha = 1; }
    const away = span(t, AT.part, AT.lost);
    const sink = 1 - Math.exp(-s * 1.1);
    const pod = { x: mix(w * 0.54, w * 1.12, ease(away) * 0.6 + away * 0.4), y: mix(-h * 0.1, h * 0.52, sink) + Math.sin(time * 1.3) * 4 - away * h * 0.08 };
    const him = { x: w * 0.4 + away * 14, y: mix(-h * 0.2, h * 0.56, sink) + away * h * 0.16 };
    // burbujas
    for (let i = 0; i < 40; i++) {
      const q = (s * (0.24 + rand(i) * 0.3) + rand(i * 3)) % 1;
      const from = i % 2 ? pod : him;
      if (s < 0.3 + rand(i * 5) * 2 || q > 0.96) continue;
      const r = 0.5 + rand(i * 7) * 1.6 * Math.max(0.2, 1.4 - s * 0.2);
      ball(g, from.x + (rand(i * 9) - 0.5) * 34 + Math.sin(q * 9 + i) * 3, from.y - q * h * 0.6, r, PAL.waterLight);
    }
    const turned = (at: { x: number; y: number }, a: number, draw: () => void) => { g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(at.x), Math.round(at.y)); g.rotate(a); draw(); g.restore(); };
    turned(pod, Math.sin(time * 0.9) * 0.16 + 0.2 + away * 0.5, () => drawPod(g, 0, 16, time, { power: 1, sinceHit: 99 }));
    gary.body.vy = 30;
    gary.scarf.forEach((q, i) => Object.assign(q, { x: -i * 2.4, y: -19 - i * 1.4 + Math.sin(time * 2 + i) * 1.4 }));
    const lights: Light[] = [{ x: pod.x, y: pod.y, r: 104 + Math.sin(time * 2.4) * 6, a: 0.95, tint: "ember" }];
    const gap = Math.hypot(pod.x - him.x, pod.y - him.y);
    turned(him, -0.5 - s * 0.07, () => view.drawBody(g, 0, 12, dt, { state: { ...stateOf(gary), sinceHurt: 0, grounded: false }, cam: { x: 0, y: 0 }, level: clamp(1.1 - gap / 130, 0.1, 1), faint: false }));
    lighting.resize(w, h);
    g.drawImage(lighting.render(lights, 0, 0, 0.22 * (1 - away), "spark"), 0, 0);
  }

  return {
    step(dt, next) {
      t += dt;
      if (skipped >= 0) { skipped += dt; return; }
      if (next && t > 1) { skipped = 0; return; }
      if (reached(0.1, dt)) audio.blast(true);
      if (reached(0.9, dt)) audio.thud();
      if (reached(AT.splash, dt)) { audio.splash(); audio.thud(); }
      if (reached(AT.part, dt)) audio.hush();
      for (const at of [3.2, 4.4, 5.6, 6.8, 8]) if (reached(at, dt)) audio.heart(clamp(1.2 - (at - 3) / 6, 0.1, 1));
    },
    draw(g, w, h, time, dt) {
      if (t < AT.water) collapse(g, w, h);
      else under(g, w, h, time, dt);
      const flash = t > AT.water - 0.08 ? 1 - span(t, AT.water, AT.water + 0.5) : 0;
      if (flash <= 0) return;
      g.globalAlpha = flash;
      dot(g, 0, 0, PAL.sparkLight, w, h);
      g.globalAlpha = 1;
    },
    drawWords: () => undefined,
    dark: () => (skipped >= 0 ? span(skipped, 0, 0.5) : Math.max(1 - span(t, 0, 0.3), span(t, AT.lost, AT.end - 0.3))),
    done: () => skipped > 0.6 || t > AT.end,
  };
}
