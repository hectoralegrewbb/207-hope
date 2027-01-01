import { ease, span } from "@/core/draw";
import type { World } from "@/game/world";
import type { LevelPlan } from "@/levels/types";

/**
 * El montacargas que sube hasta la nave. El piso no se mueve: lo que baja es todo lo demás. Mientras queden robots no termina
 * de llegar.
 */

export type Lift = {
  /** Cuánto subió, de 0 a 1. */
  k: number;
  arrived: boolean;
  /** A qué altura está sobre la ciudad. */
  rise: number;
  /** Lo que le falta bajar a la nave para quedar en su lugar, en píxeles. */
  above: number;
  /** Camino hecho, para lo que pasa cerca, y a cuánto va, de 0 a 1. */
  road: number;
  speed: number;
  step: (w: World, dt: number) => void;
};

/** La nave se empieza a ver en el último tramo. */
const SEEN = { from: 0.84, px: 470 };
const SPEED = 190;
/** Hasta dónde llega mientras siguen peleando. */
const WAIT = 0.9;

export function createLift(plan: LevelPlan, arrived: boolean): Lift {
  const { time } = plan.lift!;
  const top = plan.altitude ?? 0;
  const lift: Lift = {
    k: arrived ? 1 : 0, arrived, rise: arrived ? top : 0, above: arrived ? 0 : SEEN.px, road: 0, speed: 0,
    step(w, dt) {
      if (lift.arrived) return;
      const fighting = !w.director.spent() || w.foes.length > 0;
      // arranca y frena despacio; si están trabados peleando, espera
      const goal = fighting && lift.k >= WAIT ? 0 : lift.k > 0.985 ? 0.35 : 1;
      lift.speed += (goal - lift.speed) * (1 - Math.exp(-1.6 * dt));
      lift.k = Math.min(1, lift.k + (lift.speed * dt) / time);
      lift.road += lift.speed * SPEED * dt;
      lift.rise = top * ease(lift.k);
      lift.above = SEEN.px * (1 - span(lift.k, SEEN.from, 1));
      if (lift.k < 1) return;
      lift.arrived = true;
      lift.speed = 0;
      w.audio.thud();
      w.audio.clang();
      w.effects.fx.shake(0.6);
      for (let x = plan.lift!.from + 20; x < plan.lift!.to; x += 60) w.effects.dust(x, plan.ground, 0, 4);
      w.machines.open("muelle");
    },
  };
  return lift;
}
