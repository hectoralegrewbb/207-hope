import { clamp, dot, ease, goTo, mix, rand, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import { KEEPER, KEEPER_ANCHOR, drawKeeperClaw, drawKeeperTrunk, keeperBody } from "@/art/keeperArt";
import { flashOf } from "@/art/robotArt";
import { createBody } from "@/game/body";
import type { Foe } from "@/game/foes/foe";
import type { World } from "@/game/world";
import type { Spawn } from "@/levels/types";

/**
 * El custodio. Cuelga del techo y persigue a Gary desde arriba. Cuando cae con las garras queda clavado en el piso con el ojo
 * abierto: ahí hay que darle. Además barre la sala con un rayo (se lo cruza rodando), tira abanicos y llama a otros.
 */

const HEALTH = 100;
/** Lo que aguanta clavado antes de cerrar el ojo y subir: con cualquier bala hay que bajarlo varias veces. */
const ENOUGH = 27;
/** Altura del centro sobre el piso: arriba, descansando y clavado. */
const HIGH = 72;
const REST = 46;
const LOW = 24;
const CHASE = { calm: 96, angry: 124 };
/** Cuánto avisa antes de caer, cuánto tarda en caer y cuánto queda clavado. */
const SLAM = { warn: 0.66, drop: 0.11, stuck: 1.9, rise: 0.5, reach: 25 };
const FAN = { first: 0.85, every: 0.5, shots: 5, open: 0.46, speed: 104 };
const SWEEP = { place: 0.9, warn: 0.5, speed: 138, angry: 168, half: 5, high: 58 };
const WAVE = 116;
/** Qué parte del daño entra según dónde pega. */
const ARMOR = { shut: 0.1, open: 0.3, pierceShut: 0.5 };
const EYE_RADIUS = 11;

type Move = "enter" | "stalk" | "slam" | "fan" | "sweep" | "call" | "rest";
/** El orden siempre es el mismo: se le puede aprender. */
const TUNE: Move[] = ["stalk", "slam", "fan", "stalk", "slam", "sweep", "rest", "stalk", "slam", "call"];
const ANGRY: Move[] = ["sweep", "stalk", "slam", "stalk", "slam", "fan", "rest", "call", "stalk", "slam"];

export function createKeeper(s: Spawn): Foe {
  const ground = s.y;
  const body = createBody(s.x, s.y - 200, 36, 36);
  let up = 200;
  let move: Move = "enter";
  let clock = 0;
  let turn = 0;
  let fired = 0;
  /** Lo que le entró desde que quedó clavado. */
  let taken = 0;
  let lid = 0;
  let t = 0;
  let way: 1 | -1 = 1;
  let beaming = false;
  let sway = 0;

  const centre = () => ({ x: body.x, y: ground - up });
  const angry = () => foe.health < HEALTH / 2;
  const open = () => lid > 0.5;
  const begin = (next: Move) => { move = next; clock = 0; fired = 0; beaming = false; };
  const following = () => { const list = angry() ? ANGRY : TUNE; begin(list[turn++ % list.length]); };

  function slam(w: World, dt: number) {
    const fall = (clock - SLAM.warn) / SLAM.drop;
    const stuck = clock - SLAM.warn - SLAM.drop;
    if (fall < 0) { up = goTo(up, HIGH + 9, 60 * dt); lid = goTo(lid, 0, dt * 6); return; }
    if (stuck < 0) { up = mix(HIGH + 9, LOW, Math.min(1, fall)); return; }
    if (!fired) {
      fired = 1;
      taken = 0;
      up = LOW;
      w.audio.stomp(1);
      w.effects.fx.shake(0.8);
      for (const d of [-1, 1]) w.effects.dust(body.x + d * 16, ground, d, 10);
      w.effects.sparks(body.x, ground - 4, 0, 14, PAL.rose, 180);
      w.crush(body.x, ground, SLAM.reach, true);
      // enojado, además corre una onda por el piso
      if (angry()) for (const d of [-1, 1]) w.shots.orb(body.x + d * 18, ground - 5, d * WAVE, 0);
    }
    if (stuck < SLAM.stuck) {
      lid = goTo(lid, 1, dt * 5);
      if (taken < ENOUGH) return;
      clock = SLAM.warn + SLAM.drop + SLAM.stuck;
      w.audio.ricochet();
      w.effects.sparks(body.x, ground - up, 0, 10, PAL.rose, 160);
      return;
    }
    lid = goTo(lid, 0, dt * 5);
    up = mix(LOW, HIGH, ease(Math.min(1, (stuck - SLAM.stuck) / SLAM.rise)));
    if (stuck > SLAM.stuck + SLAM.rise) following();
  }

  function fan(w: World, dt: number) {
    lid = goTo(lid, 1, dt * 5);
    up = goTo(up, HIGH, 80 * dt);
    const many = angry() ? 3 : 2;
    if (fired < many && clock > FAN.first + fired * FAN.every) {
      const off = fired % 2 ? FAN.open / 2 : 0;
      for (let i = 0; i < FAN.shots; i++) {
        const a = Math.PI / 2 + (i - (FAN.shots - 1) / 2) * FAN.open + off;
        w.shots.orb(body.x + Math.cos(a) * 12, ground - up + Math.sin(a) * 12, Math.cos(a) * FAN.speed, Math.sin(a) * FAN.speed);
      }
      fired++;
      w.audio.bolt();
      w.effects.fx.shake(0.2);
      w.effects.glint(body.x, ground - up + 10, 0, 1, 14, "rose");
    }
    if (clock > FAN.first + many * FAN.every + 0.7) following();
  }

  function sweep(w: World, dt: number) {
    const { from, to } = w.bounds;
    lid = goTo(lid, 1, dt * 5);
    up = goTo(up, SWEEP.high, 70 * dt);
    if (clock < SWEEP.place) {
      if (!fired) { fired = 1; way = w.gary.body.x > (from + to) / 2 ? 1 : -1; w.audio.charge(); }
      // se va a la punta que queda más lejos de Gary
      body.x = goTo(body.x, way > 0 ? from + 34 : to - 34, 420 * dt);
      return;
    }
    if (clock < SWEEP.place + SWEEP.warn) return;
    if (!beaming) { beaming = true; w.audio.ray(); }
    body.x += way * (angry() ? SWEEP.angry : SWEEP.speed) * dt;
    w.scorch(body.x, SWEEP.half);
    w.effects.sparks(body.x, ground - 2, -way, 1, PAL.rose, 120);
    if (way > 0 ? body.x > to - 30 : body.x < from + 30) following();
  }

  const foe: Foe = {
    kind: "keeper", body, health: HEALTH, flash: 0, stun: 0, busy: false, gone: false, boss: { name: "keeper", full: HEALTH },
    step(w, dt) {
      t += dt;
      clock += dt;
      const was = body.x;
      const { from, to } = w.bounds;
      if (foe.stun > 0) { lid = goTo(lid, 1, dt * 6); beaming = false; clock -= dt; }
      else if (move === "enter") {
        up = goTo(up, HIGH, 130 * dt);
        if (up <= HIGH && clock > 1.4) following();
      } else if (move === "stalk") {
        lid = goTo(lid, 0, dt * 5);
        up = goTo(up, HIGH, 90 * dt);
        // se adelanta un poco a donde va
        const goal = clamp(w.gary.body.x + w.gary.body.vx * 0.22, from + 26, to - 26);
        body.x = goTo(body.x, goal, (angry() ? CHASE.angry : CHASE.calm) * dt);
        if (clock > (angry() ? 1.15 : 1.5)) following();
      } else if (move === "slam") slam(w, dt);
      else if (move === "fan") fan(w, dt);
      else if (move === "sweep") sweep(w, dt);
      else if (move === "call") {
        lid = goTo(lid, clock > 0.3 ? 1 : 0, dt * 5);
        if (!fired && clock > 0.8) {
          fired = 1;
          const kind = turn % 2 ? "mine" : "guard";
          for (const d of [-1, 1]) w.spawn({ kind, x: clamp(body.x + d * (70 + rand(t) * 40), from + 20, to - 20), y: ground, dir: d > 0 ? -1 : 1, sky: true });
          w.audio.call();
        }
        if (clock > 2) following();
      } else {
        lid = goTo(lid, 1, dt * 5);
        up = goTo(up, REST, 50 * dt);
        if (clock > 1.9) following();
      }
      body.y = ground - up + KEEPER.r;
      sway += ((body.x - was) / Math.max(dt, 0.001) - sway) * (1 - Math.exp(-7 * dt));
    },
    weakSpot: centre,
    soak(hit) {
      const e = centre();
      // la explosiva estalla contra la chapa: con que sea de ese lado alcanza
      const onEye = Math.hypot(hit.x - e.x, hit.y - e.y) < EYE_RADIUS + KEEPER.r * (hit.kind === "blast" ? 1.1 : 0.5);
      if (onEye && open()) {
        if (move === "slam") taken += hit.damage;
        return hit.damage;
      }
      if (hit.kind === "pierce") return hit.damage * ARMOR.pierceShut;
      return hit.damage * (open() ? ARMOR.open : ARMOR.shut);
    },
    onEnd: (w) => w.topple(body.x, ground, 1, "keeper"),
    draw(g: G, x, y, time) {
      const shake = foe.stun > 0 || (move === "slam" && clock < SLAM.warn) ? Math.round(Math.sin(time * 60) * 1.4) : 0;
      const c = { x: x + shake, y: y - KEEPER.r };
      const lean = clamp(sway * 0.05, -6, 6);
      drawKeeperTrunk(g, c.x, c.y - 18);
      const pounding = move === "slam" && clock < SLAM.warn + SLAM.drop + SLAM.stuck;
      for (const side of [-1, 1] as const) {
        const from = { x: c.x + side * KEEPER.shoulder.x, y: c.y + KEEPER.shoulder.y };
        const low = Math.min(ground - (body.y - y) - 3, c.y + (pounding ? 38 : 30 + Math.sin(time * 2.2 + side) * 2));
        drawKeeperClaw(g, from, { x: c.x + side * (pounding ? 17 : 29) - lean, y: low }, side, pounding, open());
      }
      const art = keeperBody(lid < 0.25 ? 0 : lid < 0.75 ? 1 : 2, Math.min(4, Math.floor((1 - foe.health / HEALTH) * 5)));
      const [ax, ay] = [Math.round(c.x) - KEEPER_ANCHOR.x, Math.round(c.y) - KEEPER_ANCHOR.y];
      g.drawImage(art.right, ax, ay);
      if (foe.flash <= 0) return;
      // es grande: un destello entero encandila
      g.globalAlpha = 0.38;
      g.drawImage(flashOf(art.right, keptCanvas), ax, ay);
      g.globalAlpha = 1;
    },
    drawOver(g, camX, camY, time) {
      const on = Math.floor(time * 16) % 2;
      const [x, floor] = [body.x - camX, ground - camY];
      // dónde va a caer
      if ((move === "stalk" && clock > 0.5) || (move === "slam" && clock < SLAM.warn)) {
        for (let i = -3; i <= 3; i++) dot(g, x + i * 8 - 2, floor - 3, move === "slam" && on ? PAL.bone : on ? PAL.rose : PAL.roseDark, 5, 2);
      }
      if (move !== "sweep" || clock < SWEEP.place * 0.6) return;
      const top = ground - up - camY + 8;
      if (!beaming) { for (let y = top + ((time * 50) % 7); y < floor; y += 7) dot(g, x, y, on ? PAL.rose : PAL.roseDark, 1, 4); return; }
      dot(g, x - SWEEP.half, top, PAL.roseDark, SWEEP.half * 2, floor - top);
      dot(g, x - 3, top, PAL.rose, 6, floor - top);
      dot(g, x - 1, top, PAL.bone, 2, floor - top);
      dot(g, x - 9, floor - 2, on ? PAL.bone : PAL.rose, 18, 2);
    },
    picture: () => keeperBody(2, 4).right,
    lights: () => [{ x: body.x, y: ground - up, r: open() ? 70 : 40, a: 0.88, tint: "rose" }, { x: body.x, y: ground - 20, r: beaming ? 90 : 60, a: beaming ? 0.85 : 0.35, tint: "rose" }],
  };
  return foe;
}
