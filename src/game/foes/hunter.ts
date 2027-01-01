import { clamp, dot, goTo, rand, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import { flashOf } from "@/art/robotArt";
import { hunterArt } from "@/art/under/hunterArt";
import { blocked, createBody, midY } from "@/game/body";
import { exposed, inPlay } from "@/game/capsule";
import { onScreen, takeTurn, type Foe } from "@/game/foes/foe";
import type { World } from "@/game/world";
import type { RobotKind, Spawn } from "@/levels/types";

/**
 * Cazador: va y viene con un reflector. Si la luz agarra a Gary o a la cápsula, los persigue, tira abanicos y llama a otros.
 * Agachado, Gary la tapa con el cuerpo y no los ve.
 */

const HEALTH = 7;
const PATROL = { range: 84, speed: 30, rest: 1.1, sweep: 0.62, pace: 0.85 };
/** El cono: largo y medio ancho, en radianes. */
const CONE = { long: 150, half: 0.25 };
/** Segundos en la luz para que lo note, y cuánto sigue buscando después de perderlo. */
const NOTICE = 0.5;
const HUNT = 4.5;
const CALL = { first: 0.6, every: 12 };
const FAN = { aim: 0.78, shots: 3, open: 0.26, speed: 110, rest: 2.3 };
/** A quién llama, en ronda. */
const PACK: RobotKind[][] = [["guard", "mine"], ["guard", "guard"], ["mine", "mine"]];

export function createHunter(s: Spawn): Foe {
  const body = createBody(s.x, s.y + 7, 27, 12);
  let t = rand(s.x) * 9;
  let way: 1 | -1 = s.dir ?? 1;
  let rest = 0;
  let angle = Math.PI / 2;
  let noticed = 0;
  let hunting = 0;
  let calling: number = CALL.first;
  let calls = 0;
  let aiming = 0;
  let cool = 1;

  const lamp = () => ({ x: body.x, y: body.y - 2 });
  /** A quién agarra la luz ahora: a Gary, o a la cápsula si quedó apoyada. */
  function caught(w: World) {
    const { gary, capsule } = w;
    const from = lamp();
    const covered = gary.low && (gary.loaded || !inPlay(capsule) || Math.abs(capsule.body.x - gary.body.x) < 24);
    const list = [...(gary.down < 0 && !covered ? [{ x: gary.body.x, y: midY(gary.body) }] : []), ...(exposed(capsule) && !covered ? [{ x: capsule.body.x, y: midY(capsule.body) }] : [])];
    return list.find((p) => {
      const far = Math.hypot(p.x - from.x, p.y - from.y);
      const off = Math.abs(Math.atan2(p.y - from.y, p.x - from.x) - angle);
      return far < CONE.long && off < CONE.half + 6 / Math.max(20, far) && !blocked(w.land, from.x, from.y, p.x, p.y);
    });
  }

  function patrol(dt: number) {
    rest -= dt;
    body.vx = goTo(body.vx, rest > 0 ? 0 : way * PATROL.speed, 60 * dt);
    if ((body.x - s.x) * way > PATROL.range && rest <= 0) { way = way > 0 ? -1 : 1; rest = PATROL.rest; }
    body.vy = (s.y + 7 + Math.sin(t * 1.5) * 3 - body.y) * 2;
    angle += (Math.PI / 2 + Math.sin(t * PATROL.pace) * PATROL.sweep - angle) * (1 - Math.exp(-4 * dt));
  }

  function chaseDown(w: World, dt: number) {
    const aim = w.gary.body;
    const from = lamp();
    // va y viene por encima: cada tanto queda justo arriba, y ahí se le da
    const to = { x: aim.x + Math.sin(t * 1.15) * 58, y: Math.min(s.y + 7, aim.y - 84) + Math.sin(t * 2) * 5 };
    body.vx += clamp((to.x - body.x) * 4, -130, 130) * dt * 2.2;
    body.vx *= Math.exp(-2.4 * dt);
    body.vy = clamp((to.y - body.y) * 2.4, -80, 80);
    const goal = Math.atan2(midY(aim) - from.y, aim.x - from.x);
    if (aiming <= 0 || aiming > FAN.aim * 0.35) angle += (goal - angle) * (1 - Math.exp(-7 * dt));
    calling -= dt;
    if (calling <= 0 && onScreen(w, body.x, 40) && w.foes.length < 6) {
      calling = CALL.every;
      w.audio.call();
      PACK[calls++ % PACK.length].forEach((kind, i) => { const right = i % 2 === 0; w.spawn({ kind, x: right ? w.view.x + w.view.w + 18 : w.view.x - 18, y: aim.y, dir: right ? -1 : 1 }); });
    }
    cool -= dt;
    if (aiming > 0) {
      aiming -= dt;
      if (aiming > 0) return;
      for (let i = 0; i < FAN.shots; i++) { const a = angle + (i - (FAN.shots - 1) / 2) * FAN.open; w.shots.orb(from.x + Math.cos(a) * 8, from.y + Math.sin(a) * 8, Math.cos(a) * FAN.speed, Math.sin(a) * FAN.speed); }
      w.audio.bolt();
      foe.busy = false;
      cool = FAN.rest;
    } else if (cool <= 0 && onScreen(w, body.x) && takeTurn(w, foe)) { aiming = FAN.aim; foe.busy = true; w.audio.charge(); }
  }

  const foe: Foe = {
    kind: "hunter", body, health: HEALTH, flash: 0, stun: 0, busy: false, gone: false, asleep: true,
    step(w, dt) {
      t += dt;
      if (foe.stun > 0) { aiming = 0; foe.busy = false; body.vx *= Math.exp(-3 * dt); body.vy = 26; body.x += body.vx * dt; body.y = Math.min(body.y + body.vy * dt, w.plan.ground - 30); return; }
      const prey = caught(w);
      if (foe.health < HEALTH && hunting <= 0) noticed = 1;
      if (hunting > 0) {
        hunting = prey ? HUNT : hunting - dt;
        if (hunting <= 0) { noticed = 0; aiming = 0; foe.busy = false; }
        chaseDown(w, dt);
      } else {
        noticed = clamp(noticed + (prey ? dt / NOTICE : -dt * 1.2), 0, 1);
        patrol(dt);
        if (noticed >= 1) { hunting = HUNT; calling = Math.max(calling, CALL.first); w.say("spotted"); w.audio.alarm(); }
      }
      foe.asleep = hunting <= 0;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
    },
    stir() { noticed = 1; hunting = HUNT; },
    draw(g: G, x, y, time) {
      const art = hunterArt(Math.floor(time * 24), foe.stun > 0);
      const img = body.vx < 0 ? art.left : art.right;
      g.drawImage(foe.flash > 0 ? flashOf(img, keptCanvas) : img, x - Math.floor(art.w / 2), y - art.h + 2);
    },
    drawOver(g, camX, camY, time) {
      if (foe.stun > 0) return;
      const from = lamp();
      const hot = hunting > 0;
      const on = Math.floor(time * 12) % 2;
      // el cono, en franjas que se abren
      g.globalAlpha = hot ? 0.3 : 0.17 + noticed * 0.14;
      for (let d = 6; d < CONE.long; d += 3) {
        const wide = Math.tan(CONE.half) * d;
        const [cx, cy] = [from.x + Math.cos(angle) * d, from.y + Math.sin(angle) * d];
        for (let k = -wide; k <= wide; k += 2) if (d < CONE.long * 0.7 || (Math.round(k) + d) % 4 === 0) dot(g, cx - Math.sin(angle) * k - camX, cy + Math.cos(angle) * k - camY, hot ? PAL.rose : PAL.roseDark, 2, 2);
      }
      g.globalAlpha = 1;
      for (const e of [-1, 1]) for (let d = 8; d < CONE.long; d += 5) { const a = angle + e * CONE.half; dot(g, from.x + Math.cos(a) * d - camX, from.y + Math.sin(a) * d - camY, hot && on ? PAL.bone : PAL.rose, 1, 2); }
      dot(g, from.x - 2 - camX, from.y - 1 - camY, PAL.bone, 4, 3);
      if (aiming > 0) for (let i = 0; i < FAN.shots; i++) { const a = angle + (i - 1) * FAN.open; for (let d = 10; d < 90; d += 8) dot(g, from.x + Math.cos(a) * d - camX, from.y + Math.sin(a) * d - camY, on ? PAL.bone : PAL.rose, 2, 2); }
      if (noticed <= 0.05) return;
      // se está dando cuenta
      const [mx, my] = [Math.round(body.x - camX), Math.round(body.y - camY) - 26];
      if (hot) { if (on) { dot(g, mx - 1, my, PAL.rose, 3, 6); dot(g, mx - 1, my + 7, PAL.rose, 3, 2); } return; }
      dot(g, mx - 7, my + 4, PAL.void, 15, 4);
      dot(g, mx - 6, my + 5, PAL.rose, Math.round(13 * noticed), 2);
    },
    picture: () => hunterArt(0, true).right,
    lights: () => {
      if (foe.stun > 0) return [];
      const from = lamp();
      return [{ ...from, r: 30, a: 0.8, tint: "rose" }, ...[0.35, 0.65, 0.95].map((k) => ({ x: from.x + Math.cos(angle) * CONE.long * k, y: from.y + Math.sin(angle) * CONE.long * k, r: 14 + k * 34, a: hunting > 0 ? 0.7 : 0.48, tint: "rose" as const }))];
    },
  };
  return foe;
}
