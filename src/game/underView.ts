import { dot, type G } from "@/core/draw";
import type { Light } from "@/core/lighting";
import { PAL } from "@/core/palette";
import { drawCharge, drawNiche, drawNicheCall, drawSocket, drawTube } from "@/art/under/powerArt";
import { EXPRESS, RUN_LAMP_UP, drawTunnelRun, expressArt, runLamps } from "@/art/under/trainArt";
import { TRAIN, closeness, type Train } from "@/game/trains";
import type { World } from "@/game/world";

/** Cómo se ve lo que se mueve bajo tierra: tubos, tomas, trenes. Donde no hay, no dibuja nada. */

const near = (w: World, x: number, wide = 0) => x + wide > w.view.x - 60 && x < w.view.x + w.view.w + 60;

/** El túnel que corre: va atrás de todo lo quieto. */
export function drawRun(g: G, w: World, camX: number, camY: number) {
  const { ride, plan } = w;
  if (!ride?.started || camX + w.view.w < plan.ride!.station) return;
  drawTunnelRun(g, w.view.w, w.view.h, camX, plan.ground - camY, ride.road, ride.speed);
}

/** Lo que va detrás de la gente. */
export function drawUnderThings(g: G, w: World, camX: number, camY: number, t: number) {
  for (const q of w.wake.tubes) if (near(w, q.x) && !gone(w, q.x)) drawTube(g, Math.round(q.x - camX), Math.round(q.y - camY), q.lit, t);
  for (const s of w.machines.sockets) if (near(w, s.plan.x)) drawSocket(g, Math.round(s.plan.x - camX), Math.round(s.plan.y - camY), s.charge, s.plugged, t);
  for (const q of w.trains.list) for (const n of q.plan.niches) if (near(w, n)) drawNiche(g, Math.round(n - camX), Math.round(q.plan.y - camY), Math.abs(w.gary.body.x - n) < 14, q.phase !== "quiet", t);
}
/** Con el tren andando, la estación ya no está. */
const gone = (w: World, x: number) => !!w.ride?.started && x > w.plan.ride!.station;

/** Lo que va por encima de la oscuridad. */
export function drawUnderOver(g: G, w: World, camX: number, camY: number, t: number) {
  for (const q of w.trains.list) {
    if (q.phase !== "quiet") for (const n of q.plan.niches) if (near(w, n)) drawNicheCall(g, Math.round(n - camX), Math.round(q.plan.y - camY), Math.abs(w.gary.body.x - n) < 14, t);
    drawTrain(g, w, q, camX, camY, t);
  }
  for (const s of w.machines.sockets) if (s.charge > 0 && !s.done && near(w, s.plan.x)) drawCharge(g, Math.round(s.plan.x - camX), Math.round(s.plan.y - camY) - 42, s.charge, t);
}

function drawTrain(g: G, w: World, q: Train, camX: number, camY: number, t: number) {
  const k = closeness(q);
  if (k <= 0) return;
  const { from, to, y } = q.plan;
  const rail = Math.round(y - camY);
  // los rieles brillan antes de que llegue
  if (q.phase === "warn") {
    const on = Math.floor(t * (6 + k * 12)) % 2;
    const [a, b] = [Math.max(from, w.view.x) - camX, Math.min(to, w.view.x + w.view.w) - camX];
    for (let x = a; x < b; x += 13) dot(g, x, rail, on ? PAL.rose : PAL.roseDark, 7, 1);
    if (b > w.view.w - 30) for (let j = 0; j < 6; j++) dot(g, w.view.w - 12 + Math.abs(j - 2.5) * 1.6, rail - 30 + j * 2, on ? PAL.bone : PAL.rose, 3, 2);
    return;
  }
  g.save();
  g.beginPath();
  g.rect(from - camX, rail - 70, to - from, 76);
  g.clip();
  for (let i = 0; i * EXPRESS.w < TRAIN.long; i++) { const x = Math.round(q.x + i * EXPRESS.w - camX); if (x < w.view.w + 10 && x + EXPRESS.w > -10) g.drawImage(expressArt(i === 0).right, x, rail - EXPRESS.h + 2); }
  g.restore();
}

export function underLights(w: World): Light[] {
  const out: Light[] = [...w.trains.lights()];
  for (const q of w.wake.tubes) if (q.lit > 0.08 && near(w, q.x, 0) && !gone(w, q.x)) out.push({ x: q.x, y: q.y + 20, r: 60 + q.lit * 52, a: 0.2 + q.lit * 0.5, tint: "gold" });
  for (const s of w.machines.sockets) if (near(w, s.plan.x)) out.push({ x: s.plan.x, y: s.plan.y - 12, r: 34 + s.charge * 40, a: 0.55 + s.charge * 0.3, tint: s.charge > 0 ? "ember" : "spark" });
  const { ride, plan } = w;
  if (ride?.started) for (const x of runLamps(w.view.x - 120, w.view.x + w.view.w + 120, ride.road)) out.push({ x, y: plan.ground - RUN_LAMP_UP + 30, r: 120, a: 0.62, tint: "gold" });
  return out;
}
