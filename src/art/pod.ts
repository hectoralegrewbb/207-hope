import { baked, clamp, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { Sprite } from "@/core/pixelArt";
import { box, forge, moss, type Metal } from "@/art/forge";

/**
 * La cápsula. Qué lleva adentro no se muestra ni se nombra hasta el final del juego: detrás del vidrio solo hay bruma y una luz
 * que late. Nada de siluetas.
 */

export const POD_W = 24;
export const POD_H = 32;
const CAP = 6;
const GLASS = { x: 4, y: CAP, w: POD_W - 8, h: POD_H - CAP - 2 };
const OLD: Metal = [PAL.metal, PAL.metalDark, PAL.stoneDark];

let shell: Sprite | null = null;
const podShell = () => (shell ??= forge(POD_W, POD_H, (g) => {
  box(g, 0, CAP - 1, 4, POD_H - CAP - 2, OLD, 0.1);
  box(g, POD_W - 4, CAP - 1, 4, POD_H - CAP - 2, OLD, 0.1);
  box(g, 2, 0, POD_W - 4, CAP + 1, OLD, 0.08);
  box(g, 0, POD_H - 5, 5, 5, OLD, 0.12);
  box(g, POD_W - 5, POD_H - 5, 5, 5, OLD, 0.12);
  // respiraderos a los costados
  for (const x of [1, POD_W - 3]) for (let j = 0; j < 3; j++) dot(g, x, CAP + 6 + j * 3, PAL.void, 2, 1);
  moss(g, 4, 1, 5);
}));

export type PodLook = {
  /** Luz que le queda, 0 a 1: cuanto más baja, más rajado el vidrio. */
  power: number;
  /** Segundos desde el último golpe. */
  sinceHit: number;
  shaking?: boolean;
  /** Adentro hay una lámpara y nada más: alumbra, pero no late. */
  lamp?: boolean;
  /** Solo en la última escena: cuánto se desempañó, de 0 a 1, y lo que se ve. */
  clear?: { k: number; draw: (g: G, left: number, top: number) => void };
};

// ---------- la bruma ----------

/** La vuelta entera dura un latido, así no se nota dónde empieza. */
const FRAMES = 26;
const PER_SECOND = 11;
const LEVELS = 5;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const INK = [PAL.hullVoid, PAL.emberDeep, PAL.emberDark, PAL.ember, PAL.emberLight, PAL.emberHot];

/** Dos golpes seguidos y un silencio, como un corazón. `phase` va de 0 a 1. */
const beatAt = (phase: number) => Math.max(0, 1 - Math.abs(phase - 0.12) * 11) + 0.65 * Math.max(0, 1 - Math.abs(phase - 0.3) * 11);

/** Cuántos cuadros por segundo: con poca luz, o recién golpeada, el pulso se apura. */
const paceOf = ({ power, sinceHit }: PodLook) => PER_SECOND * (power < 0.35 ? 1.9 : sinceHit < 2 ? 1.4 : 1);
/** En qué parte del latido va, de 0 a 1, y con cuánta fuerza golpea. La luz y el sonido van con esto. */
export const podPhase = (t: number, look: PodLook) => ((t * paceOf(look)) / FRAMES) % 1;
export const podBeat = (t: number, look: PodLook) => (look.lamp ? 0 : beatAt(podPhase(t, look)));

const fog = (frame: number, level: number) => baked(`bruma${frame}:${level}`, GLASS.w, GLASS.h, (g) => {
  const a = (frame / FRAMES) * Math.PI * 2;
  const beat = beatAt(frame / FRAMES);
  const force = 0.3 + (level / (LEVELS - 1)) * 0.7;
  // la luz deriva despacio: nunca se queda quieta en un lugar
  const [cx, cy] = [GLASS.w / 2 - 0.5 + Math.sin(a) * 2.4, GLASS.h * 0.54 + Math.sin(a * 2) * 2];
  for (let j = 0; j < GLASS.h; j++) for (let i = 0; i < GLASS.w; i++) {
    const swirl = 0.5 * Math.sin(i * 0.72 + a + Math.sin(j * 0.36 + a) * 1.5) + 0.5 * Math.sin(j * 0.52 - a * 2 + i * 0.28);
    const core = 1.2 - Math.hypot(i - cx, (j - cy) * 0.72) / (4.6 + beat * 2.6);
    const low = (j / GLASS.h) * 0.55;
    const v = (Math.max(0, core) * (1.5 + beat * 0.9) + swirl * 0.7 + 0.95 + low) * force;
    const step = Math.floor(v + BAYER[(j % 4) * 4 + (i % 4)] / 16 - 0.35);
    dot(g, i, j, INK[clamp(step, 0, INK.length - 1)]);
  }
  // vidrio empañado: en los bordes la bruma se vuelve escarcha
  for (let j = 0; j < GLASS.h; j++) for (let i = 0; i < GLASS.w; i++) {
    const edge = Math.min(i, GLASS.w - 1 - i, j);
    if (edge < 3 && BAYER[(j % 4) * 4 + (i % 4)] / 16 > 0.42 + edge * 0.2) dot(g, i, j, edge < 1 ? PAL.hullLight : PAL.hull);
  }
});

/** Una lámpara de mano, atada en el medio. */
function drawLantern(g: G, x: number, y: number, t: number) {
  dot(g, x, y, PAL.void, GLASS.w, GLASS.h);
  for (const [r, c] of [[9, PAL.emberDeep], [7, PAL.emberDark], [5, PAL.ember]] as const) for (let j = -r; j <= r; j++) { const half = Math.sqrt(r * r - j * j); const a = Math.max(0, GLASS.w / 2 - half); dot(g, x + a, y + 13 + j, c, Math.min(GLASS.w, half * 2), 1); }
  dot(g, x + 7, y, PAL.metalDark, 1, 8);
  dot(g, x + 5, y + 8, PAL.metal, 6, 2);
  dot(g, x + 5, y + 10, Math.sin(t * 13) > -0.7 ? PAL.emberHot : PAL.emberLight, 6, 6);
  dot(g, x + 5, y + 16, PAL.metalDark, 6, 2);
}

/** Rajaduras que se van sumando. La primera es vieja. */
const CRACKS: [x: number, y: number][][] = [
  [[17, 8], [17, 9], [16, 10], [16, 11], [15, 12], [15, 13]],
  [[6, 24], [7, 23], [8, 23], [9, 22], [9, 21], [10, 20]],
  [[15, 14], [14, 15], [13, 16], [13, 17], [12, 18], [11, 19], [16, 15], [17, 16]],
  [[7, 9], [8, 10], [8, 11], [9, 12], [10, 13], [11, 13], [7, 12], [12, 14]],
];

/** `x` es el centro e `y`, la base. */
export function drawPod(g: G, x: number, y: number, t: number, look: PodLook) {
  const { power, sinceHit } = look;
  const jolt = look.shaking || sinceHit < 0.18 ? (Math.floor(t * 28) % 2 ? 1 : -1) : 0;
  const left = Math.round(x) - POD_W / 2 + jolt;
  const top = Math.round(y) - POD_H;
  // golpeada o con poca luz, falla
  const flicker = (sinceHit < 0.6 || power < 0.3) && rand(Math.floor(t * 17)) > 0.62 ? 2 : 0;
  const level = clamp(Math.ceil(power * (LEVELS - 1)) - flicker, 0, LEVELS - 1);
  if (look.lamp) drawLantern(g, left + GLASS.x, top + GLASS.y, t);
  else g.drawImage(fog(Math.floor(podPhase(t, look) * FRAMES), level), left + GLASS.x, top + GLASS.y);
  look.clear?.draw(g, left, top);
  if (!look.lamp) for (let i = 0; i < 5; i++) {
    const k = (t * (0.22 + rand(i) * 0.2) + rand(i * 7)) % 1;
    if (power > 0.12) dot(g, left + 6 + rand(i * 3) * (POD_W - 13) + Math.sin(t * 3 + i) * 1.2, top + POD_H - 4 - k * (GLASS.h - 3), k > 0.8 ? PAL.ember : PAL.emberHot);
  }
  // el reflejo que barre el vidrio cada tanto
  const sweep = (t * 20) % 92;
  if (sweep < GLASS.w + GLASS.h * 0.5) {
    g.globalAlpha = 0.34;
    for (let j = 0; j < GLASS.h; j++) for (const k of [0, 1, 3]) { const i = Math.round(sweep - j * 0.5) + k; if (i >= 0 && i < GLASS.w) dot(g, left + GLASS.x + i, top + GLASS.y + j, PAL.bone); }
    g.globalAlpha = 1;
  }
  g.drawImage(podShell().right, left, top);
  dot(g, left + 5, top + CAP + 3, PAL.hullEdge, 1, 7);
  const broken = power > 0.8 ? 1 : power > 0.55 ? 2 : power > 0.3 ? 3 : 4;
  CRACKS.slice(0, broken).forEach((list, i) => list.forEach(([a, b]) => dot(g, left + a, top + b, i ? PAL.bone : PAL.hullEdge)));
  if (sinceHit < 0.12) {
    g.globalAlpha = 0.55;
    dot(g, left + GLASS.x, top + GLASS.y, PAL.rose, GLASS.w, GLASS.h);
    g.globalAlpha = 1;
  }
  // los testigos de la tapa corren uno atrás del otro; en peligro, titilan todos
  const alarm = power < 0.35;
  for (let i = 0; i < 3; i++) {
    const on = alarm ? Math.floor(t * 6) % 2 === 0 : Math.floor(t * 3.2) % 4 === i;
    dot(g, left + 6 + i * 5, top + 3, on ? (alarm ? PAL.rose : PAL.emberHot) : alarm ? PAL.roseDark : PAL.emberDark, 2, 1);
  }
  // y respira: un poco de vapor por los costados
  for (const side of [0, 1]) {
    const k = (t * 0.42 + side * 0.47) % 1;
    if (k > 0.4) continue;
    for (let i = 0; i < 4; i++) {
      const go = k * 2.5;
      if (rand(i * 5 + Math.floor(t * 9)) < go * 0.7) continue;
      dot(g, left + (side ? POD_W : -1) + (side ? 1 : -1) * (go * 5 + rand(i * 3) * 3), top + CAP + 7 + i * 2 - go * 7, go < 0.5 ? PAL.metalLight : PAL.ash, go < 0.6 ? 2 : 1, 1);
    }
  }
  for (let i = 0; i < 18; i++) {
    dot(g, left + 3 + i, top + POD_H - 2, PAL.metal);
    dot(g, left + 3 + i, top + POD_H - 1, i % 4 ? PAL.metalDark : PAL.rust);
  }
}
