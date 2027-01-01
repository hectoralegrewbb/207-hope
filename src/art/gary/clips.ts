import { clamp, mix } from "@/core/draw";
import { ANKLE, mixPose, type Foot, type Pose } from "@/art/gary/rig";

/** Cómo se mueve el cuerpo en cada acción. Cada función devuelve una pose; no saben de teclas ni de dibujo. */

const TAU = Math.PI * 2;
const planted = (x: number): Foot => ({ x, y: ANKLE, pitch: 0 });
const lifted = (x: number, lift: number, pitch: number): Foot => ({ x, y: ANKLE - lift, pitch });

// ---------- correr ----------

/** La vuelta de un pie: momento del paso, lugar, cuánto se levanta y hacia dónde apunta. Apoya en 0 y despega cerca de 0,3. */
type Key = [at: number, x: number, lift: number, pitch: number];
const SPRINT: Key[] = [[0, 5.4, 0.2, -0.3], [0.08, 2.6, 0, 0], [0.17, -1.6, 0, 0.05], [0.25, -5.4, 0.8, 0.5], [0.32, -7.6, 2.6, 0.95], [0.43, -7.6, 6.2, 1.45], [0.55, -2.4, 7.6, 1.15], [0.67, 3.6, 6.6, 0.5], [0.8, 7.4, 4, 0.05], [0.91, 7.6, 1.5, -0.3]];
/** Con la cápsula encima los pasos son cortos y pegados al piso. */
const HAUL: Key[] = [[0, 5, 0.1, -0.2], [0.12, 2.6, 0, 0], [0.26, -1.4, 0, 0], [0.4, -4.8, 0.3, 0.3], [0.5, -6.6, 1.5, 0.7], [0.62, -5, 3.2, 0.8], [0.75, 0.2, 3.4, 0.4], [0.88, 5, 1.8, -0.1]];

/** Pasa por todas las claves sin esquinas, y cierra la vuelta. */
function footAt(keys: Key[], at: number): Foot {
  const p = ((at % 1) + 1) % 1;
  const n = keys.length;
  let i = n - 1;
  while (i > 0 && keys[i][0] > p) i--;
  const key = (k: number) => keys[((k % n) + n) % n];
  const from = key(i)[0];
  const long = (i + 1 < n ? keys[i + 1][0] : 1) - from;
  const k = (p - from) / long;
  const smooth = (c: 1 | 2 | 3) => {
    const [a, b, d, e] = [key(i - 1)[c], key(i)[c], key(i + 1)[c], key(i + 2)[c]];
    return b + 0.5 * k * (d - a + k * (2 * a - 5 * b + 4 * d - e + k * (3 * (b - d) + e - a)));
  };
  return lifted(smooth(1), Math.max(0, smooth(2)), smooth(3));
}

/** `phase` de 0 a 1 es un paso con cada pie. */
export function sprint(phase: number): Pose {
  const bob = Math.cos((phase - 0.1) * 2 * TAU);
  const swing = Math.cos((phase - 0.42) * TAU);
  return {
    hip: { x: 0.2, y: -12.9 + bob * 0.95 }, lean: 0.3 + bob * 0.03, head: -0.12,
    near: footAt(SPRINT, phase), far: footAt(SPRINT, phase + 0.5),
    nearHand: { x: mix(-4.6, 5.4, (swing + 1) / 2), y: 3.6 + (1 - swing * swing) * 2.4 - Math.max(0, swing) * 1.6 },
    farHand: { x: mix(-4.2, 5.6, (1 - swing) / 2), y: 3.6 + (1 - swing * swing) * 2.4 - Math.max(0, -swing) * 1.6 },
    curl: 0, spin: 0,
  };
}

export function haul(phase: number): Pose {
  const bob = Math.cos((phase - 0.16) * 2 * TAU);
  return { hip: { x: 1.2, y: -11.7 + bob * 0.8 }, lean: 0.52 + bob * 0.04, head: -0.34, near: footAt(HAUL, phase), far: footAt(HAUL, phase + 0.5), nearHand: { x: 3.4 + Math.sin(phase * TAU) * 1.2, y: 6.4 }, farHand: { x: 1.6, y: 2.4 }, curl: 0, spin: 0 };
}

// ---------- quieto ----------

/** Respira. `ready`: en guardia, con las piernas abiertas. */
export function idle(t: number, ready: boolean): Pose {
  const breath = Math.sin(t * 2.3);
  return {
    hip: { x: -0.4, y: (ready ? -12 : -12.9) + breath * 0.22 }, lean: (ready ? 0.16 : 0.06) + breath * 0.018, head: ready ? -0.04 : 0.04 + Math.sin(t * 0.7) * 0.05,
    near: planted(ready ? 3 : 1.6), far: planted(ready ? -4.4 : -3),
    nearHand: { x: 2.6, y: 7.2 + breath * 0.25 }, farHand: { x: 1.4, y: 8 + breath * 0.25 }, curl: 0, spin: 0,
  };
}
export function haulIdle(t: number): Pose {
  const breath = Math.sin(t * 3.1);
  return { hip: { x: 0.8, y: -11.2 + breath * 0.35 }, lean: 0.46 + breath * 0.02, head: -0.3, near: planted(4.4), far: planted(-3.6), nearHand: { x: 3.4, y: 6.6 }, farHand: { x: 1.6, y: 2.4 }, curl: 0, spin: 0 };
}

// ---------- en el aire ----------

const RISE: Pose = { hip: { x: 0, y: -13.4 }, lean: 0.24, head: -0.16, near: lifted(4.4, 5.4, 0.35), far: lifted(-5.6, 1.6, 1.05), nearHand: { x: 4.4, y: 2.6 }, farHand: { x: -3.6, y: 3.6 }, curl: 0, spin: 0 };
const APEX: Pose = { hip: { x: 0, y: -13.6 }, lean: 0.14, head: 0, near: lifted(4, 6, 0.25), far: lifted(-3.2, 5.6, 1.15), nearHand: { x: 5.2, y: 0.8 }, farHand: { x: -4.4, y: 0.8 }, curl: 0, spin: 0 };
const FALL: Pose = { hip: { x: -0.4, y: -13.6 }, lean: 0.06, head: 0.14, near: lifted(4.2, 2.4, -0.12), far: lifted(-3.8, 3.4, 0.75), nearHand: { x: 4.6, y: -2.6 }, farHand: { x: -4.6, y: -2 }, curl: 0, spin: 0 };
const HAUL_AIR: Pose = { hip: { x: 1, y: -12.6 }, lean: 0.42, head: -0.24, near: lifted(4.6, 3.4, 0.1), far: lifted(-3.4, 2.4, 0.8), nearHand: { x: 3.6, y: 5.6 }, farHand: { x: 1.6, y: 2.4 }, curl: 0, spin: 0 };

/** Sube con la rodilla adelante, se recoge arriba y estira las piernas para caer. */
export function airborne(vy: number, loaded: boolean): Pose {
  if (loaded) return HAUL_AIR;
  return vy < 0 ? mixPose(APEX, RISE, clamp(-vy / 210, 0, 1)) : mixPose(APEX, FALL, clamp(vy / 190, 0, 1));
}

// ---------- abajo ----------

export const CROUCH: Pose = { hip: { x: -3.6, y: -6 }, lean: 0.9, head: -0.66, near: planted(3.2), far: lifted(-5.4, 1.6, 1.1), nearHand: { x: 4, y: 4 }, farHand: { x: 4, y: 4 }, curl: 0, spin: 0 };
export const HAUL_CROUCH: Pose = { hip: { x: -1.6, y: -6.2 }, lean: 0.9, head: -0.66, near: planted(4.8), far: lifted(-3.6, 1.6, 1.1), nearHand: { x: 4, y: 4 }, farHand: { x: 1.6, y: 2.4 }, curl: 0, spin: 0 };

/** De rodillas en el borde: una mano apoyada y la otra estirada para abajo. */
export const REACHING: Pose = { hip: { x: -4.4, y: -5.2 }, lean: 1.28, head: -0.2, near: planted(0.6), far: lifted(-7.4, 1.2, 1.2), nearHand: { x: 6.8, y: 7 }, farHand: { x: 0.4, y: 5.4 }, curl: 0, spin: 0 };

/** Hecho un bollo. `k` va de 0 a 1 en toda la rodada: entra, da la vuelta y se abre. */
const TUCK: Pose = { hip: { x: -3.2, y: -6.4 }, lean: 0.95, head: 0.8, near: lifted(2.6, 1.6, 0.35), far: lifted(1.4, 1.2, 0.35), nearHand: { x: 2.4, y: 5.2 }, farHand: { x: 2, y: 5.2 }, curl: 1, spin: 0 };
export function tumble(k: number): Pose {
  const open = k < 0.12 ? 1 - k / 0.12 : k > 0.86 ? (k - 0.86) / 0.14 : 0;
  return { ...mixPose(TUCK, CROUCH, open * 0.7), spin: clamp((k - 0.04) / 0.9, 0, 1) * TAU };
}
/** Con la cápsula encima no rueda: se agacha y mete una zancada larga. */
export function lunge(k: number): Pose {
  const reach = Math.sin(clamp(k, 0, 1) * Math.PI);
  return { hip: { x: 1.6, y: -11.4 + reach * 3.4 }, lean: 0.52 + reach * 0.42, head: -0.34 - reach * 0.2, near: lifted(mix(4.4, 7.6, reach), reach * 0.3, -0.1), far: lifted(mix(-3.6, -8.6, reach), reach, 0.2 + reach * 0.7), nearHand: { x: 3.6, y: 5.4 }, farHand: { x: 1.6, y: 2.4 }, curl: 0, spin: 0 };
}

// ---------- golpes ----------

export const HURT: Pose = { hip: { x: -1.6, y: -12 }, lean: -0.36, head: -0.5, near: lifted(4.6, 1.4, -0.35), far: lifted(-2.6, 0.4, 0.3), nearHand: { x: 3.4, y: -3.4 }, farHand: { x: -4.6, y: -1 }, curl: 0, spin: 0 };

const KNEES: Pose = { hip: { x: -1.6, y: -8.5 }, lean: 0.16, head: 0.5, near: lifted(-6.4, 0.6, 1.3), far: lifted(-5.2, 0.6, 1.3), nearHand: { x: 1.4, y: 8.4 }, farHand: { x: 1, y: 8.4 }, curl: 0, spin: 0 };
const SLUMP: Pose = { hip: { x: -3, y: -8 }, lean: 0.92, head: 1, near: lifted(-7.6, 0.4, 1.35), far: lifted(-6.4, 0.4, 1.35), nearHand: { x: 2.6, y: 7.4 }, farHand: { x: 1.4, y: 7.6 }, curl: 0, spin: 0 };
/** Cae de rodillas y ahí se queda, con la cabeza gacha. `age`: segundos desde que cayó. */
export const fallen = (age: number): Pose => (age < 0.34 ? mixPose(HURT, KNEES, clamp(age / 0.3, 0, 1)) : mixPose(KNEES, SLUMP, clamp((age - 0.5) / 0.55, 0, 1)));

/** Aplasta la pose contra el piso: al caer, al agarrar envión. */
export const squashed = (p: Pose, by: number): Pose => ({ ...p, hip: { x: p.hip.x - by * 0.12, y: p.hip.y + by }, lean: p.lean + by * 0.05 });
