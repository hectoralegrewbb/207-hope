import { ball, clamp, goTo, rand, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import { flashOf } from "@/art/robotArt";
import { crawlerArt } from "@/art/under/crawlerArt";
import { createBody, hopOver, moveBody } from "@/game/body";
import type { Foe } from "@/game/foes/foe";
import { targetOf } from "@/game/foes/target";
import type { Spawn } from "@/levels/types";

/**
 * Rastrero: espera pegado al techo, apagado. Cuando Gary pasa abajo prende el ojo y se suelta. En el piso junta fuerza y salta
 * a la altura del pecho: agachado, pasa por arriba.
 */

const SIGHT = 46;
/** Cuánto avisa antes de soltarse, y antes de cada salto. */
const DROP_WARN = 0.5;
const LEAP = { warn: 0.5, slow: 120, fast: 250, vy: -172, rest: 1, from: 92 };
const RUN = 74;
const BITE = 7;

export function createCrawler(s: Spawn): Foe {
  const body = createBody(s.x, s.sky ? s.y : s.y + 9, 18, 9);
  /** Del techo cuelga si el nivel lo puso ahí; los que mandan en una emboscada caen directo. */
  let state: "hang" | "warn" | "fall" | "run" | "wind" | "leap" | "rest" = s.sky ? "fall" : "hang";
  let clock = 0;
  let run = 0;
  let dir: 1 | -1 = s.dir ?? -1;
  let bitten = false;
  /** Cuánto tiene que correr en el salto para caer un poco después de Gary. */
  let speed = 0;
  const go = (next: typeof state) => { state = next; clock = 0; };

  const foe: Foe = {
    kind: "crawler", body, health: 2, flash: 0, stun: 0, busy: false, gone: false, asleep: !s.sky,
    step(w, dt) {
      clock += dt;
      foe.asleep = state === "hang";
      const aim = targetOf(w, body);
      const dx = aim.x - body.x;
      if (foe.stun > 0) { if (state === "hang" || state === "warn") go("fall"); else if (state !== "fall" && body.grounded) { go("rest"); body.vx = goTo(body.vx, 0, 500 * dt); } }
      if (state === "hang") {
        if (Math.abs(dx) < SIGHT || foe.health < 2) { go("warn"); w.audio.skitter(); }
        return;
      }
      if (state === "warn") { if (clock > DROP_WARN) go("fall"); return; }
      body.vy = Math.min(400, body.vy + 980 * dt);
      if (state === "fall") {
        if (body.grounded) { go("run"); w.audio.clang(); w.effects.dust(body.x, body.y, 0, 5); }
      } else if (state === "run") {
        dir = dx > 0 ? 1 : -1;
        body.vx = goTo(body.vx, dir * RUN, 420 * dt);
        if (body.wall && body.grounded) body.vy = hopOver(body, w.land, 980);
        if (Math.abs(dx) < LEAP.from && Math.abs(aim.y - body.y) < 26 && body.grounded && clock > 0.3) { go("wind"); w.audio.charge(); }
      } else if (state === "wind") {
        body.vx = goTo(body.vx, 0, 600 * dt);
        if (clock > LEAP.warn) { go("leap"); dir = dx > 0 ? 1 : -1; speed = clamp(Math.abs(dx) * 3.6, LEAP.slow, LEAP.fast); body.vy = LEAP.vy; body.grounded = false; bitten = false; w.audio.skitter(); }
      } else if (state === "leap") {
        body.vx = dir * speed;
        if (!bitten && w.bite(body, BITE)) { bitten = true; body.vx *= -0.3; go("rest"); }
        else if (body.grounded && clock > 0.1) { go("rest"); w.effects.dust(body.x, body.y, 0, 4); }
      } else {
        body.vx = goTo(body.vx, 0, 360 * dt);
        if (clock > LEAP.rest + rand(s.x) * 0.3) go("run");
      }
      const was = body.x;
      moveBody(body, w.land, dt);
      run += Math.abs(body.x - was);
    },
    draw(g: G, x, y, t) {
      const hanging = state === "hang" || state === "warn";
      const art = crawlerArt(hanging ? (Math.floor(t * 20) % 2 && state === "warn" ? 1 : 0) : state === "leap" || state === "fall" ? 3 : state === "wind" ? 2 : Math.floor(run / 5) % 2, state === "hang" || foe.stun > 0);
      const img = dir > 0 ? art.right : art.left;
      const pic = foe.flash > 0 ? flashOf(img, keptCanvas) : img;
      const jolt = state === "wind" ? Math.round(Math.sin(t * 50)) : 0;
      if (!hanging) return g.drawImage(pic, x - Math.floor(art.w / 2) + jolt, y - art.h + 1);
      g.save();
      g.translate(x, y - 9);
      g.scale(1, -1);
      g.drawImage(pic, -Math.floor(art.w / 2), -art.h + 1);
      g.restore();
    },
    drawOver(g, camX, camY, t) {
      if (state !== "warn" && state !== "wind") return;
      const up = state === "warn" ? 5 : 6;
      if (Math.floor(t * 18) % 2) ball(g, body.x - camX + dir * 5, body.y - camY - (state === "warn" ? 9 - up : up), 2, PAL.rose);
    },
    picture: () => crawlerArt(0, false).right,
    lights: () => (state === "hang" || foe.stun > 0 ? [] : [{ x: body.x, y: body.y - 5, r: state === "warn" || state === "wind" ? 38 : 24, a: 0.75, tint: "rose" }]),
  };
  return foe;
}
