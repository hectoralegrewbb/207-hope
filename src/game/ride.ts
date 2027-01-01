import { chase, rand } from "@/core/draw";
import type { World } from "@/game/world";
import type { LevelPlan } from "@/levels/types";

/**
 * El tren de obra. Los coches no se mueven: lo que corre es el túnel. Arranca cuando la cápsula está en la toma, y si se la
 * sacan pierde fuerza.
 */

export type Ride = {
  started: boolean;
  /** A cuánto va, de 0 a 1, y camino hecho, en píxeles. */
  speed: number;
  road: number;
  /** Segundos desde que descarriló, o -1. */
  wreck: number;
  /** Lo que tiembla el coche, en píxeles. */
  bounce: number;
  crash: () => void;
  step: (w: World, dt: number) => void;
};

const TOP = 330;
/** Cada cuánto suena una junta de la vía, en píxeles. */
const JOINT = 210;
const CRASH = { booms: 0.16, over: 2.1 };

export function createRide(plan: LevelPlan): Ride {
  const { from, to, socket } = plan.ride!;
  let nextBoom = 0;
  const ride: Ride = {
    started: false, speed: 0, road: 0, wreck: -1, bounce: 0,
    crash: () => { if (ride.wreck < 0) ride.wreck = 0; },
    step(w, dt) {
      const plug = w.machines.sockets.find((s) => s.plan.id === socket);
      if (!ride.started && plug?.plugged) {
        ride.started = true;
        w.audio.launch();
        w.effects.fx.shake(0.5);
        // el andén queda atrás: ya no hay dónde pisar afuera del tren
        w.land.blocks = w.land.blocks.filter((b) => !("made" in b) || !["platform", "track"].includes(b.made as string) || b.x + b.w < plan.ride!.station);
      }
      if (!ride.started) return;
      const goal = ride.wreck >= 0 ? 0 : plug?.plugged ? 1 : 0.55;
      ride.speed = chase(ride.speed, goal, ride.wreck >= 0 ? 1.5 : 0.55, dt);
      const before = ride.road;
      ride.road += ride.speed * TOP * dt;
      const joint = Math.floor(ride.road / JOINT) !== Math.floor(before / JOINT);
      if (joint) w.audio.joint(ride.speed);
      ride.bounce = joint ? 1 : chase(ride.bounce, 0, 12, dt);
      // lo que se cae del tren, la vía se lo lleva
      for (const f of w.foes) if (!f.gone && !f.boss && (f.body.x < from - 3 || f.body.x > to + 3) && f.body.y > plan.ground - 8 && f.kind !== "drone" && f.kind !== "hauler") {
        f.body.vx = -TOP * ride.speed;
        if (f.body.y > plan.ground + 20) { f.health = 0; }
      }
      if (ride.wreck < 0) return;
      ride.wreck += dt;
      w.bounds = { from, to };
      nextBoom -= dt;
      if (nextBoom <= 0) {
        nextBoom = CRASH.booms;
        const x = from + rand(ride.wreck * 31) * (to - from);
        w.effects.boom(x, plan.ground - 6 - rand(ride.wreck * 17) * 60, rand(ride.wreck) > 0.5 ? "mid" : "small");
        w.effects.fx.shake(0.55);
        w.audio.blast(true);
      }
      if (ride.wreck > CRASH.over) w.win();
    },
  };
  return ride;
}
