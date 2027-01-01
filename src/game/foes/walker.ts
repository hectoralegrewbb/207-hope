import { clamp, dot, ease, goTo, mix, rand, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import { flashOf } from "@/art/robotArt";
import { TORSO_ANCHOR, WALKER, drawWalkerGun, drawWalkerLeg, walkerTorso, type Spot } from "@/art/walkerArt";
import { createBody } from "@/game/body";
import type { Foe } from "@/game/foes/foe";
import { exposed } from "@/game/capsule";
import type { World } from "@/game/world";
import type { Spawn } from "@/levels/types";

/**
 * La máquina de guerra. El casco casi no siente la pistola: hay que pegarle al ojo, que se abre para atacar. El pulso se lo
 * abre a la fuerza y el perforante entra siempre. Persigue a Gary y, cada tanto, va por la cápsula: no le importa lo que pise.
 */

const HEALTH = 72;
/** Una de cada tantas marchas va hacia la cápsula, si quedó en el piso. */
const HUNT_EVERY = 4;
/** Altura del centro del torso. */
const TALL = 45;
const STEP = { long: 27, time: 0.46, up: 9 };
/** El pisotón: sube despacio, para que se vea venir, y cae de golpe. */
const SLAM = { up: 26, rise: 0.78, hold: 0.16, drop: 0.1 };
const EYE_RADIUS = 10;
/** Los tiros derechos: cuántos (y cuántos enojada), cada cuánto y a qué velocidad. Y la onda del pisotón. */
const GUN = { shots: 2, angry: 3, every: 0.17, speed: 146, up: 18 };
const WAVE = 122;
/** Qué parte del daño entra según dónde pega. */
const ARMOR = { shut: 0.1, open: 0.3, pierceShut: 0.5 };

type Move = "enter" | "march" | "shoot" | "stomp" | "mortar" | "hatch" | "rest";
/** El orden siempre es el mismo: se le puede aprender. */
const TUNE: Move[] = ["march", "shoot", "march", "stomp", "rest", "mortar", "march", "stomp", "shoot", "rest"];
const ANGRY: Move[] = ["hatch", "march", "shoot", "stomp", "mortar", "rest", "march", "stomp", "shoot", "mortar", "rest"];

export function createWalker(s: Spawn): Foe {
  const body = createBody(s.x, s.y - 29, 38, 34);
  const ground = s.y;
  let dir: 1 | -1 = s.dir ?? -1;
  const feet: Spot[] = [{ x: s.x - 8, y: ground }, { x: s.x + 10, y: ground }];
  let moving: { foot: 0 | 1; from: number; to: number; k: number } | null = null;
  let slam: { foot: 0 | 1; clock: number } | null = null;
  let lastFoot: 0 | 1 = 1;
  let move: Move = "enter";
  let clock = 0;
  let turn = 0;
  let marches = 0;
  let hunting = false;
  let steps = 0;
  let lid = 0;
  let dip = 0;
  let gun: { side: "side" | "up"; hot: boolean } = { side: "side", hot: false };
  let fired = 0;
  let worn = 0;
  let t = 0;

  const centre = (): Spot => ({ x: body.x, y: ground - TALL + dip });
  const eye = (): Spot => ({ x: body.x + dir * WALKER.eye.x, y: centre().y + WALKER.eye.y });
  const muzzle = (): Spot => ({ x: body.x + dir * 34, y: ground - GUN.up });
  const open = () => lid > 0.5;

  function begin(next: Move) {
    move = next;
    clock = 0;
    fired = 0;
    steps = next === "march" ? 2 : next === "enter" ? 5 : 0;
    if (next === "march") hunting = ++marches % HUNT_EVERY === 0;
    gun = { side: next === "mortar" ? "up" : "side", hot: false };
  }
  const following = () => {
    const list = foe.health < HEALTH / 2 ? ANGRY : TUNE;
    begin(list[turn++ % list.length]);
  };

  const other = (): 0 | 1 => (lastFoot === 0 ? 1 : 0);

  function land(w: World, foot: 0 | 1, hard: boolean) {
    const f = feet[foot];
    lastFoot = foot;
    f.y = ground;
    w.audio.stomp(hard ? 1 : 0.7);
    w.effects.fx.shake(hard ? 0.75 : 0.34);
    for (const side of [-1, 1]) w.effects.dust(f.x + side * 8, ground, side, hard ? 9 : 4);
    w.crush(f.x, ground, hard ? 15 : 10, hard);
    if (!hard) return;
    // la onda corre por el piso hacia los dos lados: se salta
    w.effects.sparks(f.x, ground - 3, 0, 14, PAL.rose, 190);
    for (const d of [-1, 1]) w.shots.orb(f.x + d * 12, ground - 5, d * WAVE, 0);
  }

  function stepFeet(w: World, dt: number, eager: number) {
    if (moving) {
      moving.k = Math.min(1, moving.k + dt / (STEP.time * eager));
      const f = feet[moving.foot];
      f.x = mix(moving.from, moving.to, ease(moving.k));
      f.y = ground - Math.sin(moving.k * Math.PI) * STEP.up;
      if (moving.k >= 1) {
        land(w, moving.foot, false);
        moving = null;
      }
    }
    if (slam) {
      slam.clock += dt;
      const rise = SLAM.rise * eager;
      const falling = (slam.clock - rise - SLAM.hold) / SLAM.drop;
      feet[slam.foot].y = ground - SLAM.up * (falling > 0 ? 1 - Math.min(1, falling) : ease(Math.min(1, slam.clock / rise)));
      if (falling >= 1) {
        land(w, slam.foot, true);
        slam = null;
      }
    }
  }

  const foe: Foe = {
    kind: "walker", body, health: HEALTH, flash: 0, stun: 0, busy: false, gone: false, boss: { name: "walker", full: HEALTH },
    step(w, dt) {
      t += dt;
      clock += dt;
      worn = Math.min(4, Math.floor((1 - foe.health / HEALTH) * 5));
      const eager = foe.health < HEALTH / 2 ? 0.78 : 1;
      stepFeet(w, dt, eager);
      // el torso va en el medio de las dos patas y se hunde un poco con cada paso
      body.x += ((feet[0].x + feet[1].x) / 2 - body.x) * (1 - Math.exp(-9 * dt));
      dip += ((moving || slam ? -2 : 1.5 + Math.sin(t * 2)) - dip) * (1 - Math.exp(-8 * dt));
      body.y = ground - 29 + dip;
      if (foe.stun > 0) { lid = goTo(lid, 1, dt * 6); gun.hot = false; return; }
      const aim = hunting && move === "march" && exposed(w.capsule) ? w.capsule.body : w.gary.body;

      if (move === "enter" || move === "march") {
        lid = goTo(lid, 0, dt * 5);
        if (!moving) {
          if (steps-- <= 0) return following();
          if (move === "march" && Math.abs(aim.x - body.x) > 12) dir = aim.x > body.x ? 1 : -1;
          const ahead = feet[lastFoot].x + dir * STEP.long;
          const foot = other();
          moving = { foot, from: feet[foot].x, to: move === "enter" ? ahead : clamp(ahead, w.bounds.from + 20, w.bounds.to - 20), k: 0 };
        }
      } else if (move === "shoot") {
        // tres tiros a la altura del pecho: agacharse
        lid = goTo(lid, 1, dt * 7);
        if (clock < 0.1 && Math.abs(aim.x - body.x) > 12) dir = aim.x > body.x ? 1 : -1;
        gun.hot = clock < 0.75 * eager && Math.floor(t * 18) % 2 === 0;
        if (clock > 0.75 * eager + fired * GUN.every && fired < (foe.health < HEALTH / 2 ? GUN.angry : GUN.shots)) {
          fired++;
          const m = muzzle();
          w.shots.orb(m.x, m.y, dir * GUN.speed, 0);
          w.effects.glint(m.x, m.y, dir, 0, 12, "rose");
          w.effects.fx.shake(0.2);
          w.audio.bolt();
        }
        if (clock > 2.4 * eager) following();
      } else if (move === "stomp") {
        lid = goTo(lid, slam ? 0 : 1, dt * 6);
        if (fired === 0) {
          fired = 1;
          // pisa con la pata de adelante
          slam = { foot: feet[0].x * dir > feet[1].x * dir ? 0 : 1, clock: 0 };
        }
        if (!slam && clock > 2.3 * eager) following();
      } else if (move === "mortar") {
        lid = goTo(lid, clock > 0.3 ? 1 : 0, dt * 6);
        gun.hot = clock < 0.7 && Math.floor(t * 18) % 2 === 0;
        if (clock > 0.7 + fired * 0.24 && fired < 4) {
          // uno a la cápsula y los demás a Gary: donde está, donde va a estar y a un costado
          const { body: g } = w.gary;
          const spot = [g.x, exposed(w.capsule) ? w.capsule.body.x : g.x, g.x + g.vx * 0.9, g.x + (rand(t) > 0.5 ? 46 : -46)][fired++];
          w.barrage.flak(clamp(spot, w.bounds.from + 8, w.bounds.to - 8), ground - 14);
          const from = { x: body.x + dir * 22, y: centre().y - 22 };
          w.effects.glint(from.x, from.y, 0, -1, 13, "rose");
          w.effects.dust(from.x, from.y, 0, 6);
          w.audio.thump();
        }
        if (clock > 2.9 * eager) following();
      } else if (move === "hatch") {
        lid = goTo(lid, 1, dt * 6);
        if (fired === 0 && clock > 0.5) {
          fired = 1;
          const { x } = centre();
          w.spawn({ kind: "mine", x: x - 12, y: ground - 62, dir: -1 });
          w.spawn({ kind: "mine", x: x + 12, y: ground - 62, dir: 1 });
          w.audio.clang();
        }
        if (clock > 1.5) following();
      } else {
        // descansa con el ojo a medio cerrar: la mejor oportunidad
        lid = goTo(lid, 1, dt * 6);
        if (clock > 1.7 * eager) following();
      }
    },
    weakSpot: eye,
    soak(hit) {
      const e = eye();
      const onEye = Math.hypot(hit.x - e.x, hit.y - e.y) < EYE_RADIUS + (hit.kind === "pierce" ? 4 : 0);
      if (onEye && open()) return hit.damage;
      if (hit.kind === "pierce") return hit.damage * ARMOR.pierceShut;
      return hit.damage * (open() ? ARMOR.open : ARMOR.shut);
    },
    onEnd(w) {
      w.topple(body.x, ground, dir);
    },
    draw(g: G, x, _y, time) {
      const camX = x - Math.round(body.x);
      const camY = _y - Math.round(body.y);
      const c = centre();
      const at = (p: Spot): Spot => ({ x: p.x + camX, y: p.y + camY });
      const hip = (k: number): Spot => at({ x: body.x + dir * k, y: c.y + WALKER.hip.y });
      const torso = at(c);
      drawWalkerLeg(g, hip(WALKER.hip.far), at(feet[1]), dir, false);
      const art = walkerTorso(lid < 0.25 ? 0 : lid < 0.75 ? 1 : 2, worn);
      const img = dir > 0 ? art.right : art.left;
      const shake = foe.stun > 0 ? Math.round(Math.sin(time * 50)) : 0;
      g.drawImage(foe.flash > 0 ? flashOf(img, keptCanvas) : img, Math.round(torso.x) - (dir > 0 ? TORSO_ANCHOR.x : art.w - 1 - TORSO_ANCHOR.x) + shake, Math.round(torso.y) - TORSO_ANCHOR.y);
      drawWalkerLeg(g, hip(WALKER.hip.near), at(feet[0]), dir, true);
      const shoulder = { x: torso.x + dir * WALKER.shoulder.x, y: torso.y + WALKER.shoulder.y };
      const kick = move === "shoot" && fired > 0 && clock - 0.75 - (fired - 1) * GUN.every < 0.06 ? 3 : 0;
      const hand = gun.side === "side" ? at({ x: body.x + dir * (21 - kick), y: ground - 17 }) : at({ x: body.x + dir * 22, y: c.y - 8 });
      drawWalkerGun(g, shoulder, hand, gun.side, dir, gun.hot);
    },
    drawOver(g, camX, camY, time) {
      // dónde va a caer la pata
      if (!slam) return;
      const x = feet[slam.foot].x - camX;
      const on = Math.floor(time * 16) % 2 ? PAL.rose : PAL.roseDark;
      for (let i = -2; i <= 2; i++) dot(g, x + i * 6 - 1, ground - camY - 3, on, 4, 2);
    },
    picture: () => walkerTorso(2, 4)[dir > 0 ? "right" : "left"],
    lights: () => [{ x: eye().x, y: eye().y, r: open() ? 62 : 34, a: 0.85, tint: "rose" }, { x: body.x, y: ground - 30, r: 74, a: 0.4, tint: "rose" }],
  };
  return foe;
}
