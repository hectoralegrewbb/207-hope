import type { Body } from "@/game/body";
import { exposed } from "@/game/capsule";
import { standing } from "@/game/mates";
import type { World } from "@/game/world";

/** A quién van: a Gary, a un compañero, o a la cápsula si quedó en el piso. */

export type Target = Body & { /** Es la cápsula. */ boxed: boolean; /** Es un compañero. */ mate: boolean };
/** La cápsula les tira más: cuenta como si estuviera más cerca. Un compañero, menos. */
const PULL = { capsule: 0.62, mate: 1.25 };

export function targetOf(w: World, from: Body): Target {
  const { gary, capsule, squad } = w;
  const far = (b: Body) => Math.hypot(b.x - from.x, (b.y - from.y) * 1.4);
  let best: Target = { ...gary.body, boxed: false, mate: false };
  let least = gary.down >= 0 ? Infinity : far(gary.body);
  if (exposed(capsule) && far(capsule.body) * PULL.capsule < least) {
    best = { ...capsule.body, boxed: true, mate: false };
    least = far(capsule.body) * PULL.capsule;
  }
  for (const m of squad.list) {
    if (!standing(m) || far(m.body) * PULL.mate >= least) continue;
    best = { ...m.body, boxed: false, mate: true };
    least = far(m.body) * PULL.mate;
  }
  return best;
}
