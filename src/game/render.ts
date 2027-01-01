import { chase, clamp, dot, type G } from "@/core/draw";
import { createLighting, levelAt, type Light } from "@/core/lighting";
import { PAL } from "@/core/palette";
import { keptCanvas } from "@/core/keptCanvas";
import { drawFire } from "@/art/fleet";
import type { GaryState } from "@/art/gary/actor";
import { createGaryView } from "@/art/gary/view";
import { ammoArt, cellArt, crateArt, drawCore, drawRefuge, drawRound, medkitArt } from "@/art/itemArt";
import { drawPod, podBeat } from "@/art/pod";
import { flashOf } from "@/art/robotArt";
import { isHull, lampsOf } from "@/art/hullArt";
import { DUST, drawDust, drawUnder } from "@/art/under/backdrop";
import { drawBelow } from "@/art/altitude";
import { roomWindows } from "@/art/roomArt";
import { createScenery, type Scenery } from "@/art/scenery";
import { drawBorer } from "@/art/under/borerArt";
import { keeperWreck } from "@/art/keeperArt";
import { walkerWreck } from "@/art/walkerArt";
import { drawAsh, drawWarSky } from "@/art/warSky";
import { RIFLE } from "@/game/arsenal";
import { inPlay, powerOf, type Capsule } from "@/game/capsule";
import { muzzleOf, type Gary } from "@/game/gary";
import { drawBeaconMark, drawDark, drawFlags, drawHelpMarks, drawLamps, drawLanding, drawMates, drawRain, frontLights } from "@/game/frontView";
import { CORE_LIFE, ROUND_LIFE } from "@/game/items";
import { drawClimb, drawShip, drawShipOver, shipLights } from "@/game/shipView";
import { drawFront, drawPools, drawRun, drawUnderOver, drawUnderThings, underLights } from "@/game/underView";
import { drawCapsuleMark, glowOf, type World } from "@/game/world";
import type { LevelPlan } from "@/levels/types";

/** La escena: de atrás para adelante, después la oscuridad, y por encima lo que tiene que verse siempre. */

/** Lo que alumbra Gary: con la cápsula cerca alcanza con poco. */
const OWN_LIGHT = { alone: { r: 62, a: 0.56 }, paired: { r: 36, a: 0.5 } };

/** Lo que queda poco tiempo en el piso, titila. */
const shown = (age: number, life: { all: number; blink: number }, t: number) => age < life.blink || Math.floor(t * 12) % 2 === 0;

/** Gary, contado para el dibujo: todo visto desde sus pies y mirando a la derecha. */
export function stateOf(p: Gary): GaryState {
  const { body, dir } = p;
  return {
    dir, vx: body.vx * dir, vy: body.vy, grounded: body.grounded, loaded: p.loaded, low: p.low, roll: p.roll > 0 ? 1 - p.roll / p.rollTime : -1, stride: p.stride, sinceHurt: p.sinceHurt, reaching: p.reaching, down: p.down, squash: p.squash,
    aiming: p.ready > 0 || p.aim !== "side" || (p.low && p.roll <= 0), angle: p.angle, muzzle: muzzleOf(p, p.angle), weapon: p.weapon, kick: p.kick, tint: RIFLE[p.mode].tint, charge: p.ammo >= RIFLE[p.mode].cost ? 1 : 0,
    scarf: p.scarf.map((q) => ({ x: (q.x - body.x) * dir, y: q.y - body.y })),
  };
}

/** Está a la vista, la lleven o no. */
const shownCapsule = (c: Capsule) => inPlay(c) || c.state === "waiting" || c.state === "adrift";

export type Stage = { scenery: Scenery; draw: (g: G, w: World, t: number, dt: number) => void };

export function createStage(plan: LevelPlan): Stage {
  // en el nivel del tren, lo que hay desde la última estación se va corriendo para atrás
  const moves = (x: number, made?: string) => !!plan.ride && x >= plan.ride.station && made !== "car" && made !== "bulkhead";
  const scenery = createScenery(!plan.ride ? plan : { ...plan, blocks: plan.blocks.filter((b) => !moves(b.x, b.made)), ledges: plan.ledges.filter((l) => !moves(l.x)), rooms: plan.rooms.filter((r) => !moves(r.x)), decor: plan.decor.filter((d) => !moves(d.x)) });
  const station = plan.ride && createScenery({ ...plan, towers: [], blocks: plan.blocks.filter((b) => moves(b.x, b.made)), ledges: plan.ledges.filter((l) => moves(l.x)), rooms: plan.rooms.filter((r) => moves(r.x)), decor: plan.decor.filter((d) => moves(d.x)) });
  /** De donde sale el montacargas: se queda abajo. */
  const town = plan.lift && createScenery({ ...plan, towers: plan.lift.town, rooms: [], ledges: [], decor: [], deep: undefined, blocks: [{ x: plan.lift.from - 80, y: plan.ground + 34, w: plan.lift.to + 400, h: plan.h - plan.ground - 34, made: "street" }] });
  const lighting = createLighting();
  const garyView = createGaryView();
  const windows = plan.rooms.filter((r) => !r.made).flatMap(roomWindows);
  const lamps = plan.rooms.filter((r) => isHull(r.made)).flatMap(lampsOf);
  let ambient = plan.sky.light;
  /** Cuánto la tapa con el cuerpo. */
  let cover = 0;

  function lightsOf(w: World, t: number): Light[] {
    const { x, w: vw } = w.view;
    const near = (at: number, r: number) => at > x - r && at < x + vw + r;
    const { gary, capsule } = w;
    const glow = glowOf(capsule) * (w.lost?.why === "light" ? Math.max(0, 1 - w.lost.age * 2) : 1);
    const own = inPlay(capsule) ? OWN_LIGHT.paired : OWN_LIGHT.alone;
    const out: Light[] = [{ x: gary.body.x + gary.dir * 4, y: gary.body.y - 14, ...own, tint: "gold" }, ...w.shots.lights(), ...w.barrage.lights(), ...w.effects.lights(), ...frontLights(w), ...shipLights(w), ...underLights(w)];
    const above = w.lift?.above ?? 0;
    for (const q of lamps) if (near(q.x, q.r)) out.push(above ? { ...q, y: q.y - above } : q);
    const open = 1 - cover * 0.62;
    if (shownCapsule(capsule)) out.push({ x: capsule.body.x, y: capsule.body.y - 15, r: (34 + glow * 60) * open + (w.vigil?.swapped() ? 0 : podBeat(t, { power: powerOf(capsule), sinceHit: capsule.sinceHit })) * 9, a: (0.5 + glow * 0.42) * (1 - cover * 0.3), tint: "ember" });
    for (const f of w.foes) out.push(...f.lights());
    for (const f of plan.fires) if (near(f.x, 70)) out.push({ x: f.x, y: f.y - 6, r: 44 + f.size * 1.6 + Math.sin(t * 9 + f.x) * 4, a: 0.78, tint: "ember" });
    for (const [i, r] of w.refuges.entries()) if (r.made === "fire" && !plan.checkpoints[i]?.back && near(r.x, 100)) out.push(r.lit ? { x: r.x, y: r.y - 16, r: 86 + Math.sin(t * 8 + r.x) * 4, a: 0.85, tint: "gold" } : { x: r.x, y: r.y - 16, r: 26, a: 0.5, tint: "gold" });
    for (const q of windows) if (near(q.x, 60)) out.push({ x: q.x + 13, y: q.y + 20, r: 52, a: 0.5, tint: "ember" });
    for (const it of w.items.list) out.push(it.kind === "core" ? { x: it.body.x, y: it.body.y - 9, r: 44, a: 0.85, tint: RIFLE[it.mode].tint } : { x: it.body.x, y: it.body.y - 5, r: 26, a: 0.7, tint: "ember" });
    for (const q of w.items.rounds) out.push({ x: q.body.x, y: q.body.y - 2, r: 12, a: 0.7, tint: "gold" });
    for (const k of w.wrecks) if (k.age < 6) out.push({ x: k.x, y: k.y - 20, r: 70, a: 0.7 * (1 - k.age / 6), tint: "ember" });
    return out;
  }

  function drawPeople(g: G, w: World, camX: number, camY: number, t: number, dt: number) {
    const { gary, capsule } = w;
    const pod = { power: powerOf(capsule), sinceHit: capsule.sinceHit, shaking: capsule.tug > 0 && capsule.state !== "carried", lamp: !!w.vigil?.swapped() };
    if (capsule.state !== "carried" && shownCapsule(capsule)) drawPod(g, capsule.body.x - camX, capsule.body.y - camY, t, pod);
    for (const f of w.foes) if (f.body.x > camX - 50 && f.body.x < camX + w.view.w + 50) f.draw(g, Math.round(f.body.x) - camX, Math.round(f.body.y) - camY, t);
    // adentro de la de escape ya no se lo ve
    if (!w.boarded) garyView.drawPack(g, Math.round(gary.body.x) - camX, Math.round(gary.body.y) - camY, t, dt, stateOf(gary), capsule.state === "carried" ? pod : null);
  }

  function drawThings(g: G, w: World, camX: number, camY: number, t: number) {
    const near = (x: number) => x > camX - 40 && x < camX + w.view.w + 40;
    for (const f of plan.fires) if (near(f.x)) drawFire(g, f.x - camX, f.y - camY, f.size, t);
    for (const [i, r] of w.refuges.entries()) if (r.made === "fire" && !plan.checkpoints[i]?.back && near(r.x)) drawRefuge(g, r.x - camX, r.y - camY, r.lit, t);
    drawFlags(g, w, camX, camY, t);
    drawLamps(g, w, camX, camY, t);
    for (const k of w.wrecks) {
      // a la tuneladora se la lleva el derrumbe
      if (k.made === "borer") { if (k.age < 1.6) drawBorer(g, k.x + 40 - k.age * 46 - camX, k.y - 38 + k.age * k.age * 26 - camY, 0.2, 1, false, t); continue; }
      const art = k.made === "keeper" ? keeperWreck() : walkerWreck();
      const fall = Math.max(0, 1 - k.age / 0.28) ** 2 * 20;
      g.drawImage(k.dir > 0 ? art.right : art.left, Math.round(k.x - art.w / 2) - camX, Math.round(k.y - art.h + 2 - fall) - camY);
      if (k.age > 1) drawFire(g, k.x - camX - 8 * k.dir, k.y - camY - 30, 12, t);
    }
    for (const c of w.items.crates) if (near(c.rect.x)) {
      const img = crateArt().right;
      g.drawImage(c.flash > 0 ? flashOf(img, keptCanvas) : img, Math.round(c.rect.x) - camX, Math.round(c.rect.y) - camY);
    }
    for (const it of w.items.list) {
      if (it.kind === "core") {
        if (shown(it.age, CORE_LIFE, t)) drawCore(g, Math.round(it.body.x) - camX, Math.round(it.body.y) - camY, it.mode, RIFLE[it.mode].tint, t);
        continue;
      }
      const art = it.kind === "medkit" ? medkitArt() : it.kind === "ammo" ? ammoArt() : cellArt();
      g.drawImage(art.right, Math.round(it.body.x - art.w / 2) - camX, Math.round(it.body.y - art.h - 1.5 + Math.sin(t * 3.4 + it.body.x) * 1.5) - camY);
    }
  }

  /** Cuando algo anda mal, los bordes laten en rosa. */
  function drawDanger(g: G, w: World, t: number) {
    const worst = Math.min(w.gary.health / 2.4, inPlay(w.capsule) ? powerOf(w.capsule) / 0.34 : 9);
    const hurt = Math.max(0, 1 - w.gary.sinceHurt / 0.35);
    const a = Math.max(hurt * 0.55, worst < 1 && !w.lost ? 0.16 + 0.12 * Math.sin(t * 6) : 0);
    if (a <= 0) return;
    g.globalAlpha = clamp(a, 0, 0.6);
    for (let i = 0; i < 7; i++) {
      const gap = i < 3 ? 1 : 2;
      for (let y = i % gap; y < w.view.h; y += gap) { dot(g, i, y, PAL.rose); dot(g, w.view.w - 1 - i, y, PAL.rose); }
    }
    g.globalAlpha = 1;
  }

  return {
    scenery: town ? { draw: scenery.draw, warm: (from, to) => (scenery.warm(from, to) + town.warm(0, plan.lift!.to)) / 2 } : station ? { draw: scenery.draw, warm: (from, to) => (scenery.warm(from, to) + station.warm(plan.ride!.station, plan.w)) / 2 } : scenery,
    draw(g, w, t, dt) {
      const shake = w.effects.fx.offset();
      const camX = w.view.x + shake.x;
      const camY = w.view.y + shake.y;
      const view = { w: w.view.w, h: w.view.h };
      const { body } = w.gary;
      // la nave recién está ahí cuando el montacargas llega; y adentro, caerse en un hueco no cambia la luz
      const room = w.lift && !w.lift.arrived ? undefined : plan.rooms.find((r) => body.x >= r.x && body.x < r.x + r.w && (r.made || (body.y > r.y && body.y <= r.y + r.h + 4)));
      cover = chase(cover, w.gary.low && w.gary.loaded ? 1 : 0, 8, dt);
      ambient = chase(ambient, room ? room.light : w.sky.light, 4, dt);

      const rise = Math.round(w.lift?.rise ?? plan.altitude ?? 0);
      const indoors = !!plan.under && body.x > (plan.underFrom ?? -Infinity);
      const edge = Math.round((plan.underFrom ?? -Infinity) - camX);
      if (!plan.under || edge > 0) {
        drawWarSky(g, view, camX, plan.ground - camY, t, w.sky, { river: plan.deep?.made === "water", rise });
        drawBelow(g, view, camX, rise, t);
        drawRain(g, w, plan.ground - camY, view.w);
      }
      if (plan.under && edge < view.w) {
        g.save();
        g.beginPath();
        g.rect(Math.max(0, edge), 0, view.w, view.h);
        g.clip();
        drawUnder(g, view, plan.under, camX, plan.ground - camY, t);
        g.restore();
      }
      drawRun(g, w, camX, camY);
      drawPools(g, w, camX, camY, t);
      if (town && w.lift!.road < 520 && !w.lift!.arrived) town.draw(g, camX, camY - Math.round(w.lift!.road), view.w);
      drawClimb(g, w, camX, camY);
      if (station && w.ride!.road < 1400) station.draw(g, camX + Math.round(w.ride!.road), camY, view.w);
      scenery.draw(g, camX, camY + Math.round(w.lift?.above ?? 0), view.w);
      drawUnderThings(g, w, camX, camY, t);
      drawShip(g, w, camX, camY, t);
      drawThings(g, w, camX, camY, t);
      drawPeople(g, w, camX, camY, t, dt);
      drawFront(g, w, camX, camY, t);
      w.effects.drawUnder(g, camX, camY);
      lighting.resize(view.w, view.h);
      const lights = lightsOf(w, t);
      g.drawImage(lighting.render(lights, camX, camY, Math.round(ambient * 100) / 100, room?.made ? "spark" : "ember"), 0, 0);
      drawMates(g, w, camX, camY, t, (x, y) => levelAt(lights, x, y, ambient));
      drawDark(g, w, camX, camY, t, lights);
      const { gary } = w;
      // recién golpeado titila: no lo pueden lastimar
      const faint = gary.sinceHurt < 2 && gary.safe > 0 && gary.roll <= 0 && gary.down < 0 && Math.floor(t * 18) % 2 === 1;
      if (!w.boarded) garyView.drawBody(g, Math.round(body.x) - camX, Math.round(body.y) - camY, dt, { state: stateOf(gary), cam: { x: camX, y: camY }, level: levelAt(lights, body.x, body.y - 16, ambient), faint });

      drawShipOver(g, w, camX, camY, t);
      drawUnderOver(g, w, camX, camY, t);
      w.barrage.draw(g, camX, camY, view.h, t);
      drawLanding(g, w, camX, camY, t);
      for (const f of w.foes) if (f.body.x > camX - 60 && f.body.x < camX + view.w + 60) f.drawOver?.(g, camX, camY, t);
      for (const q of w.items.rounds) if (shown(q.age, ROUND_LIFE, t)) drawRound(g, Math.round(q.body.x) - camX, Math.round(q.body.y) - camY, q.spin);
      w.shots.draw(g, camX, camY, t);
      w.effects.drawOver(g, camX, camY);
      if (indoors) drawDust(g, view, camX, camY, t, DUST[plan.under!]);
      else drawAsh(g, view, camX, camY, t);
      drawHelpMarks(g, w, camX, camY, t);
      drawBeaconMark(g, w, view.w, view.h, t);
      drawCapsuleMark(g, w, view.w);
      drawDanger(g, w, t);
    },
  };
}
