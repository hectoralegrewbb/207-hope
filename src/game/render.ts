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
import { roomWindows } from "@/art/roomArt";
import { createScenery, type Scenery } from "@/art/scenery";
import { walkerWreck } from "@/art/walkerArt";
import { drawAsh, drawWarSky } from "@/art/warSky";
import { RIFLE } from "@/game/arsenal";
import { powerOf } from "@/game/capsule";
import { muzzleOf, type Gary } from "@/game/gary";
import { drawBeaconMark, drawDark, drawFlags, drawHelpMarks, drawLamps, drawLanding, drawMates, drawRain, frontLights } from "@/game/frontView";
import { CORE_LIFE, ROUND_LIFE } from "@/game/items";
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
    dir, vx: body.vx * dir, vy: body.vy, grounded: body.grounded, loaded: p.loaded, low: p.low, roll: p.roll > 0 ? 1 - p.roll / p.rollTime : -1, stride: p.stride, sinceHurt: p.sinceHurt, down: p.down, squash: p.squash,
    aiming: p.ready > 0 || p.aim !== "side" || (p.low && p.roll <= 0), angle: p.angle, muzzle: muzzleOf(p, p.angle), weapon: p.weapon, kick: p.kick, tint: RIFLE[p.mode].tint, charge: p.ammo >= RIFLE[p.mode].cost ? 1 : 0,
    scarf: p.scarf.map((q) => ({ x: (q.x - body.x) * dir, y: q.y - body.y })),
  };
}

export type Stage = { scenery: Scenery; draw: (g: G, w: World, t: number, dt: number) => void };

export function createStage(plan: LevelPlan): Stage {
  const scenery = createScenery(plan);
  const lighting = createLighting();
  const garyView = createGaryView();
  const windows = plan.rooms.flatMap(roomWindows);
  let ambient = plan.sky.light;

  function lightsOf(w: World, t: number): Light[] {
    const { x, w: vw } = w.view;
    const near = (at: number, r: number) => at > x - r && at < x + vw + r;
    const { gary, capsule } = w;
    const glow = glowOf(capsule) * (w.lost?.why === "light" ? Math.max(0, 1 - w.lost.age * 2) : 1);
    const own = capsule.state === "none" ? OWN_LIGHT.alone : OWN_LIGHT.paired;
    const out: Light[] = [{ x: gary.body.x + gary.dir * 4, y: gary.body.y - 14, ...own, tint: "gold" }, ...w.shots.lights(), ...w.barrage.lights(), ...w.effects.lights(), ...frontLights(w)];
    if (capsule.state !== "none") out.push({ x: capsule.body.x, y: capsule.body.y - 15, r: 34 + glow * 60 + podBeat(t, { power: powerOf(capsule), sinceHit: capsule.sinceHit }) * 9, a: 0.5 + glow * 0.42, tint: "ember" });
    for (const f of w.foes) out.push(...f.lights());
    for (const f of plan.fires) if (near(f.x, 70)) out.push({ x: f.x, y: f.y - 6, r: 44 + f.size * 1.6 + Math.sin(t * 9 + f.x) * 4, a: 0.78, tint: "ember" });
    for (const r of w.refuges) if (!r.flag && near(r.x, 100)) out.push(r.lit ? { x: r.x, y: r.y - 16, r: 86 + Math.sin(t * 8 + r.x) * 4, a: 0.85, tint: "gold" } : { x: r.x, y: r.y - 16, r: 26, a: 0.5, tint: "gold" });
    for (const q of windows) if (near(q.x, 60)) out.push({ x: q.x + 13, y: q.y + 20, r: 52, a: 0.5, tint: "ember" });
    for (const it of w.items.list) out.push(it.kind === "core" ? { x: it.body.x, y: it.body.y - 9, r: 44, a: 0.85, tint: RIFLE[it.mode].tint } : { x: it.body.x, y: it.body.y - 5, r: 26, a: 0.7, tint: "ember" });
    for (const q of w.items.rounds) out.push({ x: q.body.x, y: q.body.y - 2, r: 12, a: 0.7, tint: "gold" });
    for (const k of w.wrecks) if (k.age < 6) out.push({ x: k.x, y: k.y - 20, r: 70, a: 0.7 * (1 - k.age / 6), tint: "ember" });
    return out;
  }

  function drawPeople(g: G, w: World, camX: number, camY: number, t: number, dt: number) {
    const { gary, capsule } = w;
    const pod = { power: powerOf(capsule), sinceHit: capsule.sinceHit, shaking: capsule.tug > 0 && capsule.state !== "carried" };
    if (capsule.state !== "carried" && capsule.state !== "none") drawPod(g, capsule.body.x - camX, capsule.body.y - camY, t, pod);
    for (const f of w.foes) if (f.body.x > camX - 50 && f.body.x < camX + w.view.w + 50) f.draw(g, Math.round(f.body.x) - camX, Math.round(f.body.y) - camY, t);
    garyView.drawPack(g, Math.round(gary.body.x) - camX, Math.round(gary.body.y) - camY, t, dt, stateOf(gary), capsule.state === "carried" ? pod : null);
  }

  function drawThings(g: G, w: World, camX: number, camY: number, t: number) {
    const near = (x: number) => x > camX - 40 && x < camX + w.view.w + 40;
    for (const f of plan.fires) if (near(f.x)) drawFire(g, f.x - camX, f.y - camY, f.size, t);
    for (const r of w.refuges) if (!r.flag && near(r.x)) drawRefuge(g, r.x - camX, r.y - camY, r.lit, t);
    drawFlags(g, w, camX, camY, t);
    drawLamps(g, w, camX, camY, t);
    for (const k of w.wrecks) {
      const art = walkerWreck();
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
    const worst = Math.min(w.gary.health / 2.4, w.capsule.state === "waiting" || w.capsule.state === "none" ? 9 : powerOf(w.capsule) / 0.34);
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
    scenery,
    draw(g, w, t, dt) {
      const shake = w.effects.fx.offset();
      const camX = w.view.x + shake.x;
      const camY = w.view.y + shake.y;
      const view = { w: w.view.w, h: w.view.h };
      const { body } = w.gary;
      const room = plan.rooms.find((r) => body.x > r.x && body.x < r.x + r.w && body.y > r.y && body.y <= r.y + r.h + 4);
      ambient = chase(ambient, room ? room.light : w.sky.light, 4, dt);

      drawWarSky(g, view, camX, plan.ground - camY, t, w.sky, plan.water !== undefined);
      drawRain(g, w, plan.ground - camY, view.w);
      scenery.draw(g, camX, camY, view.w);
      drawThings(g, w, camX, camY, t);
      drawPeople(g, w, camX, camY, t, dt);
      w.effects.drawUnder(g, camX, camY);
      lighting.resize(view.w, view.h);
      const lights = lightsOf(w, t);
      g.drawImage(lighting.render(lights, camX, camY, Math.round(ambient * 100) / 100), 0, 0);
      drawMates(g, w, camX, camY, t, (x, y) => levelAt(lights, x, y, ambient));
      drawDark(g, w, camX, camY, t, lights);
      const { gary } = w;
      // recién golpeado titila: no lo pueden lastimar
      const faint = gary.sinceHurt < 2 && gary.safe > 0 && gary.roll <= 0 && gary.down < 0 && Math.floor(t * 18) % 2 === 1;
      garyView.drawBody(g, Math.round(body.x) - camX, Math.round(body.y) - camY, dt, { state: stateOf(gary), cam: { x: camX, y: camY }, level: levelAt(lights, body.x, body.y - 16, ambient), faint });

      w.barrage.draw(g, camX, camY, view.h, t);
      drawLanding(g, w, camX, camY, t);
      for (const f of w.foes) if (f.body.x > camX - 60 && f.body.x < camX + view.w + 60) f.drawOver?.(g, camX, camY, t);
      for (const q of w.items.rounds) if (shown(q.age, ROUND_LIFE, t)) drawRound(g, Math.round(q.body.x) - camX, Math.round(q.body.y) - camY, q.spin);
      w.shots.draw(g, camX, camY, t);
      w.effects.drawOver(g, camX, camY);
      drawAsh(g, view, camX, camY, t);
      drawHelpMarks(g, w, camX, camY, t);
      drawBeaconMark(g, w, view.w, view.h, t);
      drawCapsuleMark(g, w, view.w);
      drawDanger(g, w, t);
    },
  };
}
