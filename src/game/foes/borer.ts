import { ball, clamp, dot, ease, goTo, mix, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { BORER, borerPicture, drawBorer } from "@/art/under/borerArt";
import { createBody } from "@/game/body";
import type { Foe } from "@/game/foes/foe";
import type { World } from "@/game/world";
import type { Spawn } from "@/levels/types";

/**
 * La tuneladora: viene por la misma vía, atrás del tren, y se lo va comiendo. Tira tandas de a tres, unas bajas y otras a la
 * altura del pecho. Embiste, y después queda recalentada con el ojo abierto: ahí hay que darle.
 */

const HEALTH = 86;
/** Lo que aguanta con el ojo abierto antes de volver a cerrarlo. */
const ENOUGH = 30;
/** Dónde queda el filo, desde la punta del tren: lejos, cerca y lo que avanza al embestir. */
const PLACE = { far: 26, angry: 52, lunge: 128 };
const LUNGE = { warn: 0.95, go: 0.3, hot: 2.2, back: 0.8 };
const VOLLEY = { first: 0.75, every: 0.96, shots: 3, speed: 126, low: 5, high: 17 };
const OPEN = { time: 2.1, call: 0.7 };
const EYE_REACH = 23;
const ARMOR = { shut: 0.12, pierce: 0.5 };
/** Sin la cápsula en la toma el tren se frena, y ella gana terreno. */
const GAIN = 15;

type Move = "enter" | "volley" | "lunge" | "open";
const TUNE: Move[] = ["volley", "lunge", "volley", "open", "lunge"];
const ANGRY: Move[] = ["volley", "lunge", "lunge", "open", "volley", "lunge"];

export function createBorer(s: Spawn): Foe {
  const ground = s.y;
  const centre = { x: s.x, y: ground - 34 };
  const body = createBody(s.x - 24, ground + 24, 60, 124);
  let move: Move = "enter";
  let clock = 0;
  let turn = 0;
  let fired = 0;
  let taken = 0;
  let lid = 0;
  let spin = 0;
  let pace = 1;
  /** Lo que ganó mientras el tren iba sin fuerza. */
  let gained = 0;
  /** El filo, desde la punta del tren. */
  let edge = -260;

  const angry = () => foe.health < HEALTH / 2;
  const open = () => lid > 0.5;
  const begin = (next: Move) => { move = next; clock = 0; fired = 0; taken = 0; };
  const following = () => { const list = angry() ? ANGRY : TUNE; begin(list[turn++ % list.length]); };
  const home = () => (angry() ? PLACE.angry : PLACE.far) + gained;

  function volley(w: World, dt: number) {
    lid = goTo(lid, 0, dt * 5);
    edge = goTo(edge, home(), 70 * dt);
    const many = VOLLEY.shots + (angry() ? 1 : 0);
    if (fired < many && clock > VOLLEY.first + fired * VOLLEY.every * (angry() ? 0.86 : 1)) {
      // bajo, alto, bajo... y cada tanda arranca distinto
      const low = (fired + turn) % 2 === 0;
      const y = ground - (low ? VOLLEY.low : VOLLEY.high);
      w.shots.orb(centre.x + 8, y, VOLLEY.speed, 0);
      w.effects.glint(centre.x + 8, y, 1, 0, 10, "rose");
      w.audio.bolt();
      fired++;
    }
    if (clock > VOLLEY.first + many * VOLLEY.every + 0.35) following();
  }

  function lunge(w: World, dt: number, from: number) {
    const go = clock - LUNGE.warn;
    const hot = go - LUNGE.go;
    if (go < 0) { lid = goTo(lid, 0, dt * 6); edge = goTo(edge, home() - 16, 60 * dt); pace = 3; if (!fired) { fired = 1; w.audio.grind(); } return; }
    if (hot < 0) {
      edge = mix(home() - 16, home() + PLACE.lunge, ease(go / LUNGE.go));
      w.effects.fx.shake(0.5);
      return;
    }
    if (fired === 1) { fired = 2; w.audio.stomp(1); w.effects.fx.shake(0.9); w.effects.sparks(from + edge, ground - 6, 1, 18, PAL.gold, 260); }
    if (hot < LUNGE.hot) {
      lid = goTo(lid, 1, dt * 5);
      pace = 0.12;
      if (taken >= ENOUGH) { clock = LUNGE.warn + LUNGE.go + LUNGE.hot; w.audio.ricochet(); }
      return;
    }
    lid = goTo(lid, 0, dt * 5);
    edge = mix(home() + PLACE.lunge, home(), ease(clamp((hot - LUNGE.hot) / LUNGE.back, 0, 1)));
    if (hot > LUNGE.hot + LUNGE.back) following();
  }

  const foe: Foe = {
    kind: "borer", body, health: HEALTH, flash: 0, stun: 0, busy: false, gone: false, boss: { name: "borer", full: HEALTH },
    step(w, dt) {
      const { from } = w.bounds;
      clock += dt;
      pace = 1;
      if (foe.stun > 0) { lid = goTo(lid, 1, dt * 6); pace = 0.2; clock -= dt; }
      else if (move === "enter") {
        edge = goTo(edge, home(), 130 * dt);
        if (edge > -40 && !fired) { fired = 1; w.audio.grind(); }
        w.effects.fx.shake(0.16);
        if (edge >= home() && clock > 2.6) following();
      } else if (move === "volley") volley(w, dt);
      else if (move === "lunge") lunge(w, dt, from);
      else {
        lid = goTo(lid, clock < OPEN.time ? 1 : 0, dt * 5);
        if (!fired && clock > OPEN.call) {
          fired = 1;
          w.audio.call();
          const kind = turn % 3 ? "crawler" : "mine";
          for (const k of [150, 210]) w.spawn({ kind, x: from + edge + k, y: ground, dir: -1, sky: true });
        }
        if (clock > OPEN.time + 0.3) following();
      }
      gained = clamp(gained + (w.ride?.started && w.ride.speed < 0.8 ? GAIN : -GAIN) * dt, 0, 90);
      centre.x = from + edge;
      spin += pace * dt * 0.55;
      Object.assign(body, { x: centre.x - 24, y: ground + 24 });
      // lo que toca el filo, lo lastima y lo empuja
      w.shove(centre.x + 6, ground);
      if (pace > 1 || move === "enter") w.effects.dust(centre.x + 4, ground, 1, 1);
    },
    weakSpot: () => ({ x: centre.x, y: centre.y }),
    soak(hit) {
      const onEye = Math.abs(hit.y - centre.y) < EYE_REACH || hit.kind === "blast";
      if (open() && onEye) { taken += hit.damage; return hit.damage; }
      return hit.damage * (hit.kind === "pierce" ? ARMOR.pierce : ARMOR.shut);
    },
    onEnd: (w) => { w.topple(centre.x - 40, ground, 1, "borer"); w.ride?.crash(); },
    draw(g: G, x, y, t) {
      const shake = (move === "lunge" && clock < LUNGE.warn) || foe.stun > 0 ? Math.round(Math.sin(t * 60) * 1.5) : Math.round(Math.sin(t * 34) * 0.5);
      drawBorer(g, x + 24 + shake, y - 58, spin, lid, open() && foe.flash <= 0, t);
      if (foe.flash > 0) { g.globalAlpha = 0.35; ball(g, x + 17, y - 58, BORER.hub + 3, PAL.bone); g.globalAlpha = 1; }
    },
    drawOver(g, camX, camY, t) {
      if (move !== "lunge" || clock > LUNGE.warn) return;
      // hasta dónde va a llegar
      const on = Math.floor(t * 14) % 2;
      const [a, b] = [centre.x + 12, centre.x + 16 + PLACE.lunge];
      for (let x = a; x < b; x += 9) dot(g, x - camX, ground - camY - 3, on ? PAL.rose : PAL.roseDark, 5, 2);
      for (let j = 0; j < 5; j++) dot(g, b - camX + j, ground - camY - 12 + j, on ? PAL.bone : PAL.rose, 2, 9 - j * 2 + 2);
    },
    picture: () => borerPicture(),
    lights: () => [{ x: centre.x, y: centre.y, r: open() ? 84 : 46, a: 0.88, tint: "rose" }, { x: centre.x + 10, y: ground - 8, r: 60, a: pace > 1 ? 0.8 : 0.4, tint: "gold" }],
  };
  return foe;
}
