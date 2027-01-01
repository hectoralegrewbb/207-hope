import type { Body } from "@/game/body";
import { exposed } from "@/game/capsule";
import type { World } from "@/game/world";

/** A quién van: a Gary, o a la cápsula si quedó en el piso. Ellos vinieron por ella. */

export type Target = Body & { boxed: boolean };
/** La cápsula les tira más: cuenta como si estuviera más cerca. */
const PULL = 0.62;

export function targetOf(w: World, from: Body): Target {
  const { gary, capsule } = w;
  const toGary = Math.hypot(gary.body.x - from.x, (gary.body.y - from.y) * 1.4);
  const toCapsule = exposed(capsule) ? Math.hypot(capsule.body.x - from.x, (capsule.body.y - from.y) * 1.4) * PULL : Infinity;
  return toCapsule < toGary || gary.down >= 0 ? { ...capsule.body, boxed: true } : { ...gary.body, boxed: false };
}
