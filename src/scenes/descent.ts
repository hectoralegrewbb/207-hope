import { ball, clamp, dot, ease, mix, rand, span, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { GameAudio } from "@/audio";
import { drawBank, drawWisps } from "@/art/altitude";
import { drawBoom, type BoomSize } from "@/art/boom";
import { drawArk } from "@/art/fleet";
import { boatArt } from "@/art/shipArt";
import { drawWarSky } from "@/art/warSky";
import type { Scene } from "@/scenes/scene";

/**
 * La caída. Sin una palabra: la de escape sale de la nave, cruza la flota, atraviesa el humo y se clava en la ciudad. Atrás, la
 * nave revienta. Al final no se ve nada, pero algo sigue latiendo.
 */

/** Cuándo pasa cada cosa, en segundos. */
const AT = { follow: 2.5, doom: 5.1, smoke: 5.6, city: 6.5, crash: 8.7, black: 9.1, beats: [10, 11.05], end: 12.2 };
const SKY = { dawn: 0, light: 1, beams: 9 };
/** La misma nave que se vio en la misión. */
const SHIP = { w: 430, look: 2 };

type Boom = { x: number; y: number; at: number; size: BoomSize };
/** Lo que revienta: lugar en la nave, de -1 a 1, y cuándo. */
const BOOMS: Boom[] = [
  { x: 0.66, y: 10, at: 0.15, size: "small" }, { x: 0.3, y: -14, at: 1.5, size: "small" }, { x: -0.2, y: 6, at: 1.9, size: "mid" }, { x: 0.5, y: -6, at: 2.2, size: "small" },
  { x: -0.5, y: -10, at: 2.9, size: "mid" }, { x: 0.1, y: 8, at: 3.4, size: "small" }, { x: 0.6, y: -12, at: 3.8, size: "mid" }, { x: -0.3, y: 0, at: 4.3, size: "mid" }, { x: 0.35, y: 4, at: 4.7, size: "mid" },
  { x: 0, y: -6, at: 5.1, size: "big" }, { x: -0.55, y: 0, at: 5.22, size: "big" }, { x: 0.55, y: -4, at: 5.3, size: "big" },
];
/** Tiros que le pasan cerca: a cuánto de ella, y cuándo. */
const RAYS = [{ x: 64, at: 3.1 }, { x: -58, at: 3.9 }, { x: 46, at: 4.6 }];

export function createDescent(audio: GameAudio): Scene {
  let t = 0;
  let skipped = -1;
  const reached = (at: number, dt: number) => t - dt < at && t >= at;

  /** La de escape, entera y en su ángulo, con la llama atrás. */
  function drawBoat(g: G, x: number, y: number, turn: number, size: number, time: number) {
    const art = boatArt(false);
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(Math.round(x), Math.round(y));
    g.rotate(turn);
    g.scale(size, size);
    for (let i = 0; i < 70; i += 3) { const k = i / 70; const r = (1 - k) * 9 * (0.65 + 0.5 * Math.sin(i * 1.7 + time * 50)); dot(g, -38 - i, -3 - r, k < 0.2 ? PAL.emberHot : k < 0.5 ? PAL.emberLight : PAL.ember, 3, r * 2 + 1); }
    g.drawImage(art.right, -art.w / 2, -art.h / 2);
    g.restore();
  }

  /** La nave que quedó atrás. `k`: cuánto se alejó. */
  function drawShip(g: G, x: number, y: number, k: number, time: number) {
    const size = mix(1, 0.34, k);
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(Math.round(x), Math.round(y));
    if (t > AT.doom) g.rotate((t - AT.doom) * 0.12);
    g.scale(size, size);
    drawArk(g, 0, 0, SHIP.w, SHIP.look);
    g.restore();
    for (const b of BOOMS) drawBoom(g, x + b.x * (SHIP.w / 2) * size, y + b.y * size, t - b.at, b.size, Math.floor(b.at * 7));
    // ya partida, se prende entera
    if (t > AT.doom) for (let i = 0; i < 26; i++) { const q = (time * 0.9 + rand(i)) % 1; dot(g, x + (rand(i * 3) - 0.5) * SHIP.w * size, y - q * 40, q < 0.4 ? PAL.emberLight : PAL.emberDark, 2, 3); }
  }

  /** De lejos: la nave entera y una chispa que sale. */
  function wide(g: G, w: number, h: number, time: number) {
    const view = { w, h };
    drawWarSky(g, view, 380 + t * 9, h * 0.84, time, SKY, { rise: 640 });
    const [x, y] = [w * 0.4 - t * 4, h * 0.5];
    drawShip(g, x, y, 0, time);
    for (let n = 0; n < 3; n++) drawBank(g, view, n, 400 * (0.07 + n * 0.09) + t * 6, h - 40 + n * 26);
    const k = t / AT.follow;
    const [px, py] = [x + 142 + k * k * 190, y + 16 + k ** 3 * h * 0.34];
    for (let i = 0; i < 16; i++) { const q = Math.max(0, k - i * 0.012); dot(g, x + 142 + q * q * 190, y + 16 + q ** 3 * h * 0.34, i < 4 ? PAL.emberHot : i < 9 ? PAL.emberLight : PAL.ember, 2, 2); }
    dot(g, px - 3, py - 3, PAL.void, 9, 6);
    dot(g, px - 2, py - 2, PAL.roofLight, 7, 4);
    dot(g, px - 1, py - 2, PAL.roofEdge, 5, 1);
  }

  /** De cerca, cayendo con ella. */
  function close(g: G, w: number, h: number, time: number) {
    const view = { w, h };
    const down = span(t, AT.follow, AT.crash);
    const inCity = t > AT.city;
    const jolt = t < AT.city ? 1.2 : 2.2;
    const camX = 700 + t * 90;
    const sink = span(t, AT.city, AT.crash);
    drawWarSky(g, view, camX, h * 0.84, time, SKY, { rise: inCity ? 300 * (1 - sink) ** 1.6 : 640 - 200 * down });
    if (!inCity) {
      const far = ease(span(t, AT.follow, AT.smoke));
      drawShip(g, w * 0.34 - far * w * 0.16, h * 0.36 - far * h * 0.14, 0.25 + far * 0.75, time);
    }
    drawWisps(g, view, camX, -t * 420, 1);
    for (const r of RAYS) {
      const age = t - r.at;
      if (age < -0.3 || age > 0.35) continue;
      const at = w * 0.5 + r.x;
      if (age < 0) { for (let y = (time * 90) % 9; y < h; y += 9) dot(g, at, y, PAL.rose, 1, 4); continue; }
      const thick = 12 * (1 - age / 0.35);
      dot(g, at - thick / 2, 0, PAL.rose, thick, h);
      dot(g, at - thick / 5, 0, PAL.bone, thick * 0.4, h);
    }
    const x = w * 0.5 + Math.sin(t * 2.1) * 7 + Math.sin(t * 31) * jolt;
    const y = h * mix(0.4, 0.5, down) + Math.cos(t * 1.7) * 5 + Math.sin(t * 37) * jolt;
    drawBoat(g, x, y, mix(0.5, 0.95, ease(down)) + Math.sin(t * 2.6) * 0.06, 1, time);
    // el calor en la trompa
    if (t > AT.smoke) for (let i = 0; i < 18; i++) { const q = (time * 2.4 + rand(i * 3)) % 1; const a = 0.9 + (rand(i) - 0.5) * 1.3; dot(g, x + Math.cos(a) * (34 - q * 60), y + Math.sin(a) * (34 - q * 60), q < 0.4 ? PAL.emberHot : PAL.ember, 2, 2); }
    // el humo sube, tapa todo y queda arriba
    const through = (t - AT.smoke) / (AT.city - AT.smoke);
    if (t < AT.smoke) for (let n = 0; n < 3; n++) drawBank(g, view, n, camX * (0.07 + n * 0.09), h * (1.02 - span(t, AT.follow, AT.smoke) * 0.16) + n * 24);
    if (through > 0 && through < 2) for (let n = 0; n < 5; n++) drawBank(g, view, n % 3, camX * 0.3 + n * 130, h * (1.1 + n * 0.5 - through * 2.15), 90);
    // y al final, la calle que se viene
    if (sink > 0.55) for (let i = 0; i < 9; i++) { const k = ease((sink - 0.55) / 0.45); const tall = 40 + rand(i * 5) * 50; dot(g, i * w / 8 - 30, h + 90 - k * (tall + 70), PAL.void, w / 9, 200); }
  }

  /** Nada, y un latido. */
  function black(g: G, w: number, h: number) {
    dot(g, 0, 0, PAL.void, w, h);
    for (const at of AT.beats) for (const [lag, big] of [[0, 1], [0.24, 0.7]]) {
      const k = (t - at - lag) / 0.55;
      if (k < 0 || k > 1) continue;
      const r = (1 - k) * 15 * big;
      const [cx, cy] = [w / 2, h * 0.52];
      ball(g, cx, cy, r + 5, PAL.emberDeep);
      ball(g, cx, cy, r, PAL.emberDark);
      if (k < 0.5) { ball(g, cx, cy, r * 0.6, PAL.ember); ball(g, cx, cy, r * 0.28, PAL.emberHot); }
    }
  }

  return {
    step(dt, next) {
      t += dt;
      if (skipped >= 0) { skipped += dt; return; }
      if (next && t > 1) { skipped = 0; return; }
      for (const b of BOOMS) if (reached(b.at, dt)) audio.blast(b.size !== "small" && t > AT.doom - 0.1);
      for (const r of RAYS) if (reached(r.at, dt)) audio.ray();
      if (reached(AT.smoke, dt)) audio.hush();
      if (reached(AT.crash, dt)) { audio.blast(true); audio.launch(); audio.thud(); }
      for (const at of AT.beats) if (reached(at, dt)) audio.heart(1);
    },
    draw(g, w, h, time) {
      if (t < AT.follow) wide(g, w, h, time);
      else if (t < AT.black) close(g, w, h, time);
      else black(g, w, h);
      // el cambio de plano y el golpe, en blanco
      const flash = Math.max(1 - Math.abs(t - AT.follow) / 0.1, t > AT.crash ? 1 - span(t, AT.crash + 0.12, AT.black + 0.5) : 0, t > AT.doom && t < AT.doom + 0.3 ? 0.55 * (1 - (t - AT.doom) / 0.3) : 0);
      if (flash <= 0) return;
      g.globalAlpha = clamp(flash, 0, 1);
      dot(g, 0, 0, t > AT.crash ? PAL.emberHot : PAL.bone, w, h);
      g.globalAlpha = 1;
    },
    drawWords: () => undefined,
    dark: () => (skipped >= 0 ? span(skipped, 0, 0.5) : Math.max(1 - span(t, 0, 0.5), span(t, AT.end - 0.3, AT.end))),
    done: () => skipped > 0.6 || t > AT.end,
  };
}
