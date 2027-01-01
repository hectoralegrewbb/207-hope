import { baked, ball, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { box, type Metal } from "@/art/forge";

/** Lo que se prende cerca de la cápsula: las tomas de energía y los tubos que hacía años que no andaban. */

const IRON: Metal = [PAL.metalLight, PAL.metal, PAL.metalDark];

export const SOCKET_W = 36;
const base = () => baked("toma", SOCKET_W, 24, (g) => {
  for (const x of [0, SOCKET_W - 8]) { box(g, x, 4, 8, 20, IRON, 0.08); dot(g, x + 2, 7, PAL.void, 4, 11); }
  box(g, 5, 18, SOCKET_W - 10, 6, IRON, 0.08);
});
/** `charge`: cuánto cargó. `plugged`: la tiene puesta. Las luces de los costados suben con la carga. */
export function drawSocket(g: G, x: number, y: number, charge: number, plugged: boolean, t: number) {
  const left = Math.round(x - SOCKET_W / 2);
  g.drawImage(base(), left, y - 23);
  for (let i = 0; i < 5; i++) {
    const on = charge * 5 > i;
    const next = plugged && !on && Math.floor(charge * 5) === i && Math.floor(t * 8) % 2 === 0;
    for (const k of [2, SOCKET_W - 6]) dot(g, left + k, y - 8 - i * 2, on ? PAL.emberLight : next ? PAL.ember : PAL.stoneDark, 4, 1);
  }
  // los contactos, cuando agarra
  if (plugged && charge < 1) for (let i = 0; i < 2; i++) if (rand(Math.floor(t * 18) + i * 7) > 0.5) dot(g, left + (i ? SOCKET_W - 9 : 8), y - 6 - rand(t + i) * 10, PAL.emberHot, 1, 3);
}
/** Lo que falta, arriba de la cápsula mientras carga. */
export function drawCharge(g: G, x: number, y: number, charge: number, t: number) {
  const wide = 30;
  dot(g, x - wide / 2 - 1, y - 1, PAL.void, wide + 2, 5);
  dot(g, x - wide / 2, y, PAL.emberDeep, wide, 3);
  dot(g, x - wide / 2, y, PAL.emberLight, Math.round(wide * charge), 3);
  dot(g, x - wide / 2 + Math.round(wide * charge) - 1, y, Math.floor(t * 8) % 2 ? PAL.emberHot : PAL.emberLight, 1, 3);
}

/** Un tubo del techo. Apagado casi no se ve; prendido es de las pocas cosas claras que hay. */
export function drawTube(g: G, x: number, y: number, lit: number, t: number) {
  const flick = lit > 0.05 && lit < 0.95 && rand(Math.floor(t * 16) + x) < 0.45;
  const on = flick ? 0 : lit;
  dot(g, x - 13, y - 3, PAL.void, 26, 5);
  dot(g, x - 12, y - 2, PAL.metalDark, 24, 1);
  dot(g, x - 11, y - 1, on > 0.6 ? PAL.emberHot : on > 0.25 ? PAL.gold : PAL.tile, 22, 2);
  if (on > 0.6) dot(g, x - 8, y - 1, PAL.bone, 16, 1);
}

/** La luz verde de un nicho: ahí el tren no te toca. */
export function drawNiche(g: G, x: number, y: number, safe: boolean, warn: boolean, t: number) {
  const on = safe || (warn && Math.floor(t * 6) % 2 === 0);
  ball(g, x, y - 47, 2.6, PAL.void);
  ball(g, x, y - 47, 1.6, on ? PAL.leaf : PAL.fireflyDark);
  if (on) dot(g, x - 1, y - 48, PAL.firefly, 1, 1);
}
/** Mientras viene uno, el marco del nicho se ve aunque esté todo oscuro. */
export function drawNicheCall(g: G, x: number, y: number, safe: boolean, t: number) {
  const ink = safe ? PAL.firefly : Math.floor(t * 6) % 2 ? PAL.leaf : PAL.fireflyDark;
  for (const s of [-1, 1]) { dot(g, x + s * 14 - (s > 0 ? 0 : 1), y - 41, ink, 1, 12); dot(g, x + (s > 0 ? 7 : -15), y - 42, ink, 8, 1); dot(g, x + s * 14 - (s > 0 ? 0 : 1), y - 12, ink, 1, 11); }
  if (safe) return;
  const hop = Math.floor(t * 5) % 3;
  for (let j = 0; j < 3; j++) dot(g, x - 3 + j, y - 58 + j + hop, ink, 7 - j * 2 - 1, 1);
}
