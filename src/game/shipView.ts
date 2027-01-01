import { clamp, dot, type G } from "@/core/draw";
import type { Light } from "@/core/lighting";
import { PAL } from "@/core/palette";
import { drawWisps } from "@/art/altitude";
import { drawFire } from "@/art/fleet";
import { paintGrate } from "@/art/hullArt";
import { drawBarrier, drawBelt, drawChain, drawConsole, drawDoor, drawLaserBeam, drawLaserEnds, drawPress, drawVaultBack, drawVaultDoor } from "@/art/machineArt";
import { drawPod } from "@/art/pod";
import { BOAT, LIFT_TALL, RAIL, boatArt, drawBoatSign, liftArt, railArt } from "@/art/shipArt";
import { powerOf } from "@/game/capsule";
import { gapOf } from "@/game/machines/gate";
import { LASER_HALF } from "@/game/machines/laser";
import type { World } from "@/game/world";
import type { Room } from "@/levels/types";

/** Cómo se ve lo que se mueve en la nave: máquinas, compuertas, el montacargas y la de escape. Donde no hay, no dibuja nada. */

/** Los rieles del montacargas, desde cada punta. */
const RAILS = [44, 84];
/** Lo que tarda en irse la de escape. */
const RUN = { push: 40, more: 720 };

const near = (w: World, x: number, wide = 0) => x + wide > w.view.x - 40 && x < w.view.x + w.view.w + 40;
const roomAt = (w: World, x: number): Room | undefined => w.plan.rooms.find((r) => x > r.x && x < r.x + r.w);
const roofAt = (w: World, x: number) => roomAt(w, x)?.y ?? w.plan.ground - 120;
/** Dónde está la de escape: fija, hasta que sale. */
const boatOf = (w: World) => {
  const f = w.plan.farewells?.find((q) => q.kind === "launch");
  return f?.kind === "launch" ? { x: f.pod + RUN.push * w.launched + RUN.more * w.launched ** 2, y: w.plan.ground } : null;
};

/** Los rieles y el humo que pasa: van atrás de la nave. */
export function drawClimb(g: G, w: World, camX: number, camY: number) {
  const { lift, plan } = w;
  if (!lift || !near(w, plan.lift!.from, plan.lift!.to)) return;
  const { from, to } = plan.lift!;
  const moving = !lift.arrived;
  if (moving) drawWisps(g, w.view, camX, lift.road, clamp(lift.speed, 0, 1));
  for (const x of [from + RAILS[0], to - RAILS[1]]) for (let y = Math.round(-camY + (lift.road % RAIL.every)) % RAIL.every - RAIL.every; y < w.view.h; y += RAIL.every) g.drawImage(railArt(), Math.round(x - camX), y);
}

/** Lo que va detrás de la gente. */
export function drawShip(g: G, w: World, camX: number, camY: number, t: number) {
  const { machines, land, plan } = w;
  for (const r of plan.rooms) if (r.made === "line" && near(w, r.x, r.w)) drawChain(g, r.x, r.x + r.w, camX, r.y + 20 - camY, t, w.view.w);
  for (const b of land.blocks) if ("made" in b && b.made === "lift" && near(w, b.x, b.w)) g.drawImage(liftArt(b.w, b.x > plan.lift!.from && !whole(w) ? -1 : 0), Math.round(b.x - camX), Math.round(b.y - camY));
  for (const l of land.ledges) if ("made" in l && l.made === "grate" && near(w, l.x, l.w)) paintGrate(g, Math.round(l.x - camX), Math.round(l.y - camY), l.w);
  for (const b of machines.belts) if (near(w, b.x, b.w)) drawBelt(g, b.x - camX, b.y - camY, b.w, b.speed, t);
  for (const p of machines.presses) if (near(w, p.rect.x, p.rect.w)) drawPress(g, p.plan.x - camX, p.rect.y + p.rect.h - camY, p.plan.w, roofAt(w, p.plan.x) - camY, p.plan.y - camY, p.warn, t);
  for (const l of machines.lasers) if (!l.plan.spill && near(w, l.plan.x)) drawLaserEnds(g, l.plan.x - camX, l.plan.y - l.plan.h - camY, l.plan.y - camY, l.state !== "off");
  for (const q of machines.gates) {
    const { made, x, y, w: wide, h } = q.plan;
    if (!near(w, x, wide) || made === "hatch") continue;
    // la del muelle baja con la nave
    const above = w.lift && x === plan.lift!.to ? Math.round(w.lift.above) : 0;
    if (made === "door") drawDoor(g, x - camX, y - camY - above, wide, h, gapOf(q), t);
    if (made !== "vault") continue;
    drawVaultBack(g, Math.round(x - camX), y - camY, wide, h, t);
    if (w.capsule.state === "sealed") drawPod(g, w.capsule.body.x - camX, w.capsule.body.y - camY, t, { power: powerOf(w.capsule), sinceHit: 99 });
    drawVaultDoor(g, Math.round(x - camX), y - camY, wide, h, q.open, t);
  }
  for (const c of machines.consoles) if (near(w, c.plan.x)) drawConsole(g, c.plan.x - camX, c.plan.y - camY, c.used, t);
  drawBoat(g, w, camX, camY, t);
}
/** El montacargas sigue entero. */
const whole = (w: World) => w.land.blocks.some((b) => "made" in b && b.made === "lift" && b.x === w.plan.lift!.from);

function drawBoat(g: G, w: World, camX: number, camY: number, t: number) {
  const at = boatOf(w);
  if (!at || !near(w, at.x - 60, 120)) return;
  const hatch = w.machines.gate("bote");
  const art = boatArt((hatch?.open ?? 0) > 0.5);
  const [x, y] = [Math.round(at.x - camX), Math.round(at.y - camY)];
  const jolt = w.boarded && !w.launched ? Math.round(Math.sin(t * 50) * 0.6) : 0;
  g.drawImage(art.right, x - BOAT.w / 2, y - BOAT.h + jolt - Math.min(8, w.launched * 40));
  drawBoatSign(g, x + BOAT.door, y - BOAT.h - 16, !!hatch?.goal);
  // desde acá la sueltan
  const from = w.plan.farewells!.find((q) => q.kind === "launch")!;
  drawConsole(g, from.console + 14 - camX, at.y - camY, w.launched > 0, t);
  if (!w.launched) return;
  // la llama, cada vez más larga
  for (let i = 0; i < 40 + w.launched * 260; i += 3) { const k = i / (40 + w.launched * 260); const r = (1 - k) * 9 * (0.7 + 0.5 * Math.sin(i * 1.7 + t * 60)); dot(g, x - 36 - i, y - 26 - r, k < 0.2 ? PAL.emberHot : k < 0.5 ? PAL.emberLight : PAL.ember, 3, r * 2 + 1); }
}

/** Lo que va por encima de la oscuridad: rayos, energía y lo que se cae. */
export function drawShipOver(g: G, w: World, camX: number, camY: number, t: number) {
  const { machines, farewells } = w;
  for (const l of machines.lasers) if (!l.plan.spill && l.state !== "off" && near(w, l.plan.x)) drawLaserBeam(g, Math.round(l.plan.x - camX), l.plan.y - l.plan.h + 6 - camY, l.plan.y - 6 - camY, LASER_HALF, l.state === "warn", t);
  for (const q of machines.gates) if (q.plan.made === "barrier" && near(w, q.plan.x)) drawBarrier(g, q.plan.x - camX, q.plan.y - camY, q.plan.w, q.plan.h, q.open, t);
  for (const d of farewells.debris) {
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(Math.round(d.x - camX), Math.round(d.y - camY));
    g.rotate(d.turn);
    if (d.made === "lift") g.drawImage(liftArt(d.w, 1), -Math.round(d.w / 2), 0);
    else paintGrate(g, -Math.round(d.w / 2), 0, d.w);
    g.restore();
    if (d.made === "lift") drawFire(g, d.x - Math.cos(d.turn) * d.w * 0.3 - camX, d.y - Math.sin(d.turn) * d.w * 0.3 - camY, 16, t);
  }
}

/** Una luz roja que da vueltas: cuánto alumbra en este momento. */
const alarmOf = (w: World) => (w.alarm < 0 ? 0 : 0.5 + 0.5 * Math.sin(w.alarm * 4.8));

export function shipLights(w: World): Light[] {
  const { machines, view, lift } = w;
  const out: Light[] = [];
  for (const l of machines.lasers) if (l.state !== "off" && near(w, l.plan.x)) for (const k of l.state === "on" ? [0.2, 0.7] : [0.1]) out.push({ x: l.plan.x, y: l.plan.y - l.plan.h * k, r: l.state === "on" ? 58 : 22, a: 0.75, tint: "rose" });
  for (const p of machines.presses) if (p.warn && near(w, p.rect.x, p.rect.w)) out.push({ x: p.plan.x, y: p.plan.y - 20, r: 44, a: 0.7, tint: "rose" });
  for (const q of machines.gates) {
    if (!near(w, q.plan.x, q.plan.w)) continue;
    const x = q.plan.x + q.plan.w / 2;
    if (q.plan.made === "vault") out.push({ x, y: q.plan.y - 24, r: 42 + q.open * 190 + Math.sin(w.t * 2.6) * 4, a: 0.55 + q.open * 0.35, tint: "ember" });
    else if (q.plan.made === "barrier" && q.open < 0.5) out.push({ x, y: q.plan.y - q.plan.h / 2, r: 62, a: 0.7, tint: "spark" });
    else if (!lift?.above || q.plan.x !== w.plan.lift!.to) out.push({ x, y: q.plan.y - q.plan.h, r: 26, a: 0.6, tint: q.open > 0.9 ? "spark" : "rose" });
  }
  for (const c of machines.consoles) if (near(w, c.plan.x)) out.push({ x: c.plan.x, y: c.plan.y - 18, r: 42, a: 0.75, tint: c.used ? "life" : "spark" });
  if (lift) for (const b of w.land.blocks) if ("made" in b && b.made === "lift") for (let x = b.x + 24; x < b.x + b.w - 20; x += 94) if (near(w, x)) out.push({ x, y: b.y + LIFT_TALL, r: 40, a: 0.6, tint: "spark" });
  const boat = boatOf(w);
  if (boat && near(w, boat.x)) {
    out.push({ x: boat.x + 18, y: boat.y - 26, r: 54, a: 0.7, tint: "spark" });
    if (w.launched) out.push({ x: boat.x - 50, y: boat.y - 24, r: 190, a: 0.95, tint: "gold" });
  }
  // la alarma: barre todos los pasillos
  const beat = alarmOf(w);
  if (beat > 0.05) for (let x = Math.floor(view.x / 150) * 150 - 75; x < view.x + view.w + 150; x += 150) { const r = roomAt(w, x); if (r) out.push({ x, y: r.y + 12, r: 116, a: 0.12 + beat * 0.5, tint: "rose" }); }
  for (const d of w.farewells.debris) if (d.made === "lift") out.push({ x: d.x + d.w * 0.3, y: d.y - 8, r: 80, a: 0.8, tint: "ember" });
  return out;
}
