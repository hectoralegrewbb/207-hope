import { clamp, dot, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import { flashOf, haulerArt } from "@/art/robotArt";
import { createBody } from "@/game/body";
import { exposed } from "@/game/capsule";
import type { Foe } from "@/game/foes/foe";
import type { Spawn } from "@/levels/types";

/** Cargador: no tira. Espera a que Gary apoye la cápsula, la engancha y se la lleva. Si sale de la pantalla con ella, se terminó. */

const HOOK_TIME = 0.55;
const LIFT = { up: 42, side: 50, height: 74 };
/** Cuánto cuelga la cápsula debajo. */
const ROPE = 9;

export function createHauler(s: Spawn): Foe {
  const body = createBody(s.x, s.y + 6, 25, 11);
  let t = s.x * 0.1;
  let hooking = 0;
  let holding = false;
  let exit: 1 | -1 = 1;

  const release = (w: Parameters<Foe["step"]>[0]) => {
    if (!holding) return;
    holding = false;
    w.capsule.state = "placed";
    w.capsule.tug = 0;
    w.capsule.body.vy = 0;
    w.capsule.body.grounded = false;
    // cae hasta la calle: nunca queda arriba de un balcón
    w.capsule.body.drop = 2;
    w.say("rescued");
  };

  const foe: Foe = {
    kind: "hauler", body, health: 8, flash: 0, stun: 0, busy: false, gone: false,
    step(w, dt) {
      t += dt;
      const { capsule } = w;
      const box = capsule.body;
      if (foe.stun > 0) {
        hooking = 0;
        body.vy = Math.min(150, body.vy + 300 * dt);
        body.y = Math.min(body.y + body.vy * dt, w.plan.ground - 2);
        return;
      }
      if (holding) {
        const high = body.y < w.plan.ground - LIFT.height - box.h;
        body.vy = high ? Math.sin(t * 3) * 6 : -LIFT.up;
        body.vx += (exit * (high ? LIFT.side : 10) - body.vx) * Math.min(1, dt * 3);
        body.x += body.vx * dt;
        body.y += body.vy * dt;
        box.x = body.x + Math.sin(t * 4) * 2;
        box.y = body.y + ROPE + box.h;
        capsule.tug = 1;
        if (box.x < w.view.x - 26 || box.x > w.view.x + w.view.w + 26) w.lose("stolen");
        return;
      }
      const open = exposed(capsule) && capsule.state !== "stolen";
      const side = body.x < w.gary.body.x ? -1 : 1;
      // mientras Gary la lleva encima, ronda cerca; en una emboscada, sin salirse: afuera no se le puede tirar
      const to = open ? { x: box.x, y: box.y - box.h - ROPE } : { x: clamp(w.gary.body.x + side * (58 + Math.sin(t) * 22), w.bounds.from + 20, w.bounds.to - 20), y: w.gary.body.y - 104 + Math.sin(t * 1.4) * 8 };
      const rush = open ? 1.5 : 1;
      body.vx += clamp((to.x - body.x) * 5, -130, 130) * dt * 2.6 * rush;
      body.vy += clamp((to.y - body.y) * 5, -100, 100) * dt * 2.6 * rush;
      body.vx *= Math.exp(-3 * dt);
      body.vy *= Math.exp(-3 * dt);
      const near = open && Math.abs(to.x - body.x) < 5 && Math.abs(to.y - body.y) < 6;
      if (near) {
        if (hooking === 0) w.audio.clang();
        hooking += dt;
        capsule.tug = 0.5;
        if (hooking > HOOK_TIME) {
          holding = true;
          hooking = 0;
          capsule.state = "stolen";
          // por donde tenga menos gente cerca
          exit = w.gary.body.x > box.x ? -1 : 1;
          w.audio.alarm();
          w.say("stolen");
        }
      } else hooking = Math.max(0, hooking - dt);
      body.x += body.vx * dt;
      body.y += body.vy * dt;
    },
    onStun: release,
    onEnd: release,
    draw(g: G, x, y, time) {
      const art = haulerArt(Math.floor(time * 24));
      const img = (holding ? exit : body.vx) < 0 ? art.left : art.right;
      const claw = holding || hooking > 0 ? 6 : 3;
      for (const k of [-8, 8]) {
        dot(g, x + k - 1, y - 3, PAL.void, 3, ROPE + 3);
        dot(g, x + k, y - 3, PAL.metal, 1, ROPE + 2);
        dot(g, x + k - (k < 0 ? 0 : claw - 1), y + ROPE - 2, PAL.metalLight, claw, 2);
      }
      g.drawImage(foe.flash > 0 ? flashOf(img, keptCanvas) : img, x - Math.floor(art.w / 2), y - 12);
    },
    drawOver(g, camX, camY, time) {
      if (!holding && hooking <= 0) return;
      if (Math.floor(time * 8) % 2) return;
      const [x, y] = [body.x - camX, body.y - camY - 22];
      dot(g, x - 1, y, PAL.rose, 3, 6);
      dot(g, x - 1, y + 7, PAL.rose, 3, 2);
    },
    picture: () => haulerArt(0).right,
    lights: () => (foe.stun > 0 ? [] : [{ x: body.x, y: body.y - 5, r: holding ? 44 : 32, a: 0.75, tint: "rose" }]),
  };
  return foe;
}
