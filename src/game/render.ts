import { chase, clamp, dot, type G } from "@/core/draw";
import { createLighting, type Light } from "@/core/lighting";
import { NEON, PAL } from "@/core/palette";
import { keptCanvas } from "@/core/keptCanvas";
import { drawFire } from "@/art/fleet";
import { garyBall } from "@/art/garyArt";
import { drawGary } from "@/art/garyDraw";
import { cellArt, crateArt, drawRefuge, medkitArt } from "@/art/itemArt";
import { drawPod, podBeat } from "@/art/pod";
import { flashOf } from "@/art/robotArt";
import { roomWindows } from "@/art/roomArt";
import { createScenery, type Scenery } from "@/art/scenery";
import { walkerWreck } from "@/art/walkerArt";
import { drawAsh, drawWarSky } from "@/art/warSky";
import { MAX_CHARGE, RIFLE } from "@/game/arsenal";
import { powerOf } from "@/game/capsule";
import { stanceOf } from "@/game/gary";
import { drawCapsuleMark, glowOf, type World } from "@/game/world";
import type { LevelPlan } from "@/levels/types";

/** La escena: de atrás para adelante, después la oscuridad, y por encima lo que tiene que verse siempre. */

/** Claridad de la calle: la que dan los incendios y las naves. */
const OUTSIDE = 0.64;

export type Stage = { scenery: Scenery; draw: (g: G, w: World, t: number, dt: number) => void };

export function createStage(plan: LevelPlan): Stage {
  const scenery = createScenery(plan);
  const lighting = createLighting();
  const windows = plan.rooms.flatMap(roomWindows);
  let ambient = OUTSIDE;

  function lightsOf(w: World, t: number): Light[] {
    const { x, w: vw } = w.view;
    const near = (at: number, r: number) => at > x - r && at < x + vw + r;
    const { gary, capsule } = w;
    const glow = glowOf(capsule) * (w.lost?.why === "light" ? Math.max(0, 1 - w.lost.age * 2) : 1);
    const out: Light[] = [
      { x: capsule.body.x, y: capsule.body.y - 15, r: 34 + glow * 60 + podBeat(t, { power: powerOf(capsule), sinceHit: capsule.sinceHit }) * 9, a: 0.5 + glow * 0.42, tint: "ember" },
      { x: gary.body.x + gary.dir * 4, y: gary.body.y - 14, r: 36, a: 0.5, tint: "gold" },
      ...w.shots.lights(), ...w.barrage.lights(), ...w.effects.lights(),
    ];
    for (const f of w.foes) out.push(...f.lights());
    for (const f of plan.fires) if (near(f.x, 70)) out.push({ x: f.x, y: f.y - 6, r: 44 + f.size * 1.6 + Math.sin(t * 9 + f.x) * 4, a: 0.78, tint: "ember" });
    for (const r of w.refuges) if (near(r.x, 100)) out.push(r.lit ? { x: r.x, y: r.y - 16, r: 86 + Math.sin(t * 8 + r.x) * 4, a: 0.85, tint: "gold" } : { x: r.x, y: r.y - 16, r: 26, a: 0.5, tint: "gold" });
    for (const q of windows) if (near(q.x, 60)) out.push({ x: q.x + 13, y: q.y + 20, r: 52, a: 0.5, tint: "ember" });
    for (const it of w.items.list) out.push({ x: it.body.x, y: it.body.y - 5, r: 26, a: 0.7, tint: "ember" });
    for (const m of w.items.motes) out.push({ x: m.x, y: m.y, r: 14, a: 0.7, tint: "spark" });
    for (const k of w.wrecks) if (k.age < 6) out.push({ x: k.x, y: k.y - 20, r: 70, a: 0.7 * (1 - k.age / 6), tint: "ember" });
    return out;
  }

  function drawPeople(g: G, w: World, camX: number, camY: number, t: number) {
    const { gary, capsule } = w;
    const pod = { power: powerOf(capsule), sinceHit: capsule.sinceHit, shaking: capsule.tug > 0 && capsule.state !== "carried" };
    if (capsule.state !== "carried") drawPod(g, capsule.body.x - camX, capsule.body.y - camY, t, pod);
    for (const f of w.foes) if (f.body.x > camX - 50 && f.body.x < camX + w.view.w + 50) f.draw(g, Math.round(f.body.x) - camX, Math.round(f.body.y) - camY, t);
    const [x, y] = [Math.round(gary.body.x) - camX, Math.round(gary.body.y) - camY];
    // titila mientras no lo pueden lastimar
    if (gary.safe > 0 && gary.roll <= 0 && gary.down < 0 && Math.floor(t * 20) % 2) return;
    if (gary.roll > 0) {
      const ball = garyBall(Math.floor((0.3 - gary.roll) / 0.05) * gary.dir);
      g.drawImage(gary.dir > 0 ? ball.right : ball.left, x - Math.floor(ball.w / 2), y - ball.h + 7);
      return;
    }
    if (gary.down >= 0) {
      // cae de rodillas, y ahí se queda
      const pose = { stance: "kneel" as const, lean: 2 as const, look: 1 as const };
      drawGary(g, x, y, t, { ...pose, dir: gary.dir, weapon: "pistol", aim: gary.dir > 0 ? 1.2 : Math.PI - 1.2, kick: 0, charge: 0, tint: "spark", scarf: gary.scarf.map((p) => ({ x: p.x - camX, y: p.y - camY })), pod: null });
      return;
    }
    drawGary(g, x, y, t, {
      ...stanceOf(gary), dir: gary.dir, weapon: gary.weapon, aim: gary.tilt, kick: gary.kick, charge: gary.charge / MAX_CHARGE, tint: RIFLE[gary.mode].tint,
      scarf: gary.scarf.map((p) => ({ x: p.x - camX, y: p.y - camY })), pod: capsule.state === "carried" ? pod : null,
    });
  }

  function drawThings(g: G, w: World, camX: number, camY: number, t: number) {
    const near = (x: number) => x > camX - 40 && x < camX + w.view.w + 40;
    for (const f of plan.fires) if (near(f.x)) drawFire(g, f.x - camX, f.y - camY, f.size, t);
    for (const r of w.refuges) if (near(r.x)) drawRefuge(g, r.x - camX, r.y - camY, r.lit, t);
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
      const art = it.kind === "medkit" ? medkitArt() : cellArt();
      g.drawImage(art.right, Math.round(it.body.x - art.w / 2) - camX, Math.round(it.body.y - art.h - 1.5 + Math.sin(t * 3.4 + it.body.x) * 1.5) - camY);
    }
  }

  /** Cuando algo anda mal, los bordes laten en rosa. */
  function drawDanger(g: G, w: World, t: number) {
    const worst = Math.min(w.gary.health / 2.4, w.capsule.state === "waiting" ? 9 : powerOf(w.capsule) / 0.34);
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
      ambient = chase(ambient, room ? room.light : OUTSIDE, 4, dt);

      drawWarSky(g, view, camX, plan.ground - camY, t);
      scenery.draw(g, camX, camY, view.w);
      drawThings(g, w, camX, camY, t);
      drawPeople(g, w, camX, camY, t);
      w.effects.drawUnder(g, camX, camY);
      lighting.resize(view.w, view.h);
      g.drawImage(lighting.render(lightsOf(w, t), camX, camY, Math.round(ambient * 100) / 100), 0, 0);

      w.barrage.draw(g, camX, camY, view.h, t);
      for (const f of w.foes) f.drawOver?.(g, camX, camY, t);
      for (const m of w.items.motes) {
        dot(g, m.x - camX - 1, m.y - camY - 1, NEON.spark[1], 3, 3);
        dot(g, m.x - camX, m.y - camY, NEON.spark[3]);
      }
      w.shots.draw(g, camX, camY, t);
      w.effects.drawOver(g, camX, camY);
      drawAsh(g, view, camX, camY, t);
      drawCapsuleMark(g, w, view.w);
      drawDanger(g, w, t);
    },
  };
}
