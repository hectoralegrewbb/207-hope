import { ball, dot, goTo, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { CANNON_STEPS, GUARD_ANCHOR, cannonArt, flashOf, guardBody, plateArt } from "@/art/robotArt";
import { keptCanvas } from "@/core/keptCanvas";
import { blocked, createBody, gapAhead, hopOver, midY, moveBody } from "@/game/body";
import { onScreen, takeTurn, type Foe, type Hit } from "@/game/foes/foe";
import { targetOf } from "@/game/foes/target";
import type { World } from "@/game/world";
import type { Spawn } from "@/levels/types";

/**
 * Guardia: camina hasta tenerte a tiro, junta una bola rosa en la punta del caño y la larga derecho, o para arriba si te tiene
 * encima. Escudero: el mismo, más lento y atrás de una placa; larga dos seguidas. La baja para disparar.
 */

/** `aim`: cuánto avisa. `between`: segundos entre tiro y tiro; van juntos, para que un salto alcance para los dos. */
type Style = { health: number; walk: number; aim: number; burst: number; between: number; speed: number; rest: [number, number]; near: number; far: number; plate: boolean };
const GUARD: Style = { health: 5, walk: 46, aim: 0.6, burst: 1, between: 0, speed: 122, rest: [1, 1.8], near: 60, far: 160, plate: false };
const SHIELD: Style = { health: 7, walk: 27, aim: 0.72, burst: 2, between: 0.16, speed: 114, rest: [1.5, 2.2], near: 48, far: 145, plate: true };
/** Altura del tiro sobre el piso: agachado, pasa por arriba. El brazo se dibuja apenas más abajo. */
const GUN_UP = 18;
const ARM_UP = 17;

type Phase = "walk" | "aim" | "fire" | "rest";

function createTrooper(s: Spawn, style: Style, kind: "guard" | "shield"): Foe {
  const body = createBody(s.x, s.y, 12, 22);
  let dir: 1 | -1 = s.dir ?? -1;
  let phase: Phase = "walk";
  let clock = 0;
  let cool = 0.3 + rand(s.x) * 0.6;
  let left = 0;
  let up = false;
  let stride = rand(s.x) * 20;
  let plate = style.plate;
  /** Está saltando algo: en el aire no cambia de idea. */
  let hopping = false;
  /** 1 con la placa arriba, 0 caída para tirar. */
  let guard = 1;
  const reach = style.near + rand(s.x * 3) * 34;

  const go = (next: Phase) => { phase = next; clock = 0; foe.busy = next === "aim" || next === "fire"; };
  const angle = () => (up ? -Math.PI / 2 : dir > 0 ? 0 : Math.PI);
  const muzzle = () => (up ? { x: body.x + dir * 2, y: body.y - GUN_UP - 12 } : { x: body.x + dir * 13, y: body.y - GUN_UP });

  const foe: Foe = {
    kind, body, health: style.health, flash: 0, stun: 0, busy: false, gone: false,
    step(w: World, dt) {
      clock += dt;
      cool -= dt;
      body.vy = Math.min(360, body.vy + 900 * dt);
      const aim = targetOf(w, body);
      const dx = aim.x - body.x;
      const dist = Math.abs(dx);
      let goal = 0;
      if (foe.stun > 0) {
        if (phase !== "walk") go("walk");
        cool = Math.max(cool, 0.5);
      } else if (phase === "walk") {
        if (dist > 4) dir = dx > 0 ? 1 : -1;
        // con algo en el medio no tira: se acerca
        const level = Math.abs(midY(aim) - (body.y - GUN_UP)) < 17 && (dist > style.far || !blocked(w.land, body.x, body.y - GUN_UP, aim.x, body.y - GUN_UP));
        const above = dist < 15 && aim.y < body.y - 24;
        const far = dist > reach || !level;
        // al que duerme lo pasan de largo
        const crowd = w.foes.some((f) => f !== foe && !f.gone && !f.asleep && f.kind !== "drone" && f.kind !== "hauler" && Math.sign(f.body.x - body.x) === dir && Math.abs(f.body.x - body.x) < 17 && Math.abs(f.body.y - body.y) < 20);
        if (far && !crowd && dist > 12) goal = dir * style.walk;
        else if (dist < 24 && !aim.boxed) goal = -dir * style.walk * 0.7;
        if (cool <= 0 && (level || above) && dist < style.far && body.grounded && onScreen(w, body.x) && takeTurn(w, foe, aim.mate)) {
          up = above && !level;
          go("aim");
          w.audio.charge();
        }
      } else if (phase === "aim") {
        guard = goTo(guard, 0, dt * 5);
        if (clock > style.aim) { go("fire"); left = style.burst; }
      } else if (phase === "fire") {
        if (clock > style.between || left === style.burst) {
          clock = 0;
          left--;
          const m = muzzle();
          w.shots.orb(m.x, m.y, up ? 0 : dir * style.speed, up ? -style.speed : 0);
          w.effects.glint(m.x, m.y, up ? 0 : dir, up ? -1 : 0, 6, "rose");
          w.audio.bolt();
          if (left <= 0) go("rest");
        }
      } else if (clock > 0.35) {
        up = false;
        cool = style.rest[0] + rand(w.t) * (style.rest[1] - style.rest[0]);
        go("walk");
      }
      if (phase === "walk") guard = goTo(guard, 1, dt * 4);
      // al vacío no se tira
      if (goal && (w.plan.deep || w.water.pools.length) && body.grounded && gapAhead(w.land, body, goal)) goal = body.vx = 0;
      if (body.grounded) hopping = false;
      else if (hopping) goal = dir * style.walk;
      body.vx = goTo(body.vx, goal, 420 * dt);
      // los cascotes los sube saltando
      if (body.wall && body.grounded && phase === "walk" && goal) { body.vy = hopOver(body, w.land, 900); hopping = body.vy < 0; }
      const was = body.x;
      moveBody(body, w.land, dt);
      stride += Math.abs(body.x - was);
    },
    soak(hit: Hit) {
      if (!plate || guard < 0.5 || hit.kind === "pierce" || hit.kind === "blast" || hit.kind === "pulse") return hit.damage;
      // de frente pega en la placa, también en diagonal desde abajo; de atrás y de arriba, no
      const over = hit.dy > Math.abs(hit.dx) * 0.6 || -hit.dy > Math.abs(hit.dx) * 1.6;
      return !over && Math.sign(hit.dx) === -dir ? 0 : hit.damage;
    },
    onStun(w) {
      if (!plate) return;
      plate = false;
      w.effects.shatter(plateArt(false).right, body.x + dir * 8, body.y - 21, dir * 30, 70);
      w.audio.clang();
    },
    draw(g: G, x, y, t) {
      const moving = Math.abs(body.vx) > 6;
      const art = guardBody(foe.stun > 0 ? 1 : moving ? Math.floor(stride / 6) % 4 : -1);
      const img = dir > 0 ? art.right : art.left;
      const left0 = x - (dir > 0 ? GUARD_ANCHOR.x : art.w - 1 - GUARD_ANCHOR.x);
      const slump = foe.stun > 0 ? 2 : 0;
      const shown = (c: HTMLCanvasElement) => (foe.flash > 0 ? flashOf(c, keptCanvas) : c);
      g.drawImage(shown(img), left0, y - GUARD_ANCHOR.y + slump);
      const droop = foe.stun > 0 ? dir * 0.9 : 0;
      const step = ((Math.round(((angle() + droop) / (Math.PI * 2)) * CANNON_STEPS) % CANNON_STEPS) + CANNON_STEPS) % CANNON_STEPS;
      const hot = phase === "aim" && Math.floor(t * 20) % 2 === 0;
      const gun = cannonArt(step, dir < 0, hot);
      const back = phase === "fire" && clock < 0.06 ? 2 : 0;
      g.drawImage(shown(gun.img), x + dir * (up ? 2 : 1 - back) - gun.px, y - ARM_UP + 1 + (up ? back : 0) + slump - gun.py);
      if (plate) {
        const p = plateArt(foe.flash > 0);
        g.drawImage(dir > 0 ? p.right : p.left, x + dir * 12 - Math.floor(p.w / 2), Math.round(y - 21 + (1 - guard) * 7));
      }
      if (foe.stun > 0) for (let i = 0; i < 3; i++) if (rand(i + Math.floor(t * 16)) > 0.5) dot(g, x - 6 + rand(i * 3 + Math.floor(t * 16)) * 12, y - 24 + rand(i * 5 + Math.floor(t * 16)) * 14, PAL.sparkLight, 2, 1);
    },
    drawOver(g, camX, camY, t) {
      // la bola crece en la punta del caño: cuando se pone blanca, sale
      if (phase !== "aim") return;
      const k = clock / style.aim;
      const m = muzzle();
      const [x, y] = [m.x - camX, m.y - camY];
      ball(g, x, y, 0.8 + k * 3, Math.floor(t * 22) % 2 ? PAL.roseDark : PAL.rose);
      ball(g, x, y, k * 2, k > 0.78 ? PAL.bone : PAL.rose);
    },
    picture: () => guardBody(-1)[dir > 0 ? "right" : "left"],
    lights: () => (foe.stun > 0 ? [] : [{ x: body.x + dir * 3, y: body.y - 18, r: phase === "aim" ? 34 : 24, a: 0.72, tint: "rose" }]),
  };
  return foe;
}

export const createGuard = (s: Spawn) => createTrooper(s, GUARD, "guard");
export const createShield = (s: Spawn) => createTrooper(s, SHIELD, "shield");
