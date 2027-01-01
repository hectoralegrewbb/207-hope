import { chase, clamp, ease, mix } from "@/core/draw";
import type { Vec } from "@/core/clay";
import type { Tint } from "@/core/palette";
import type { Figure, GunHold } from "@/art/gary/body";
import { CROUCH, HAUL_CROUCH, HURT, REACHING, airborne, fallen, haul, haulIdle, idle, lunge, sprint, squashed, tumble } from "@/art/gary/clips";
import { BONE, bend, mixPose, solve, type Pose } from "@/art/gary/rig";
import { toMuzzle, type WeaponId } from "@/art/gary/weapons";

/** Elige qué está haciendo el cuerpo y pasa de una pose a otra sin saltos. */

/** Lo que el juego cuenta de Gary para poder dibujarlo. Los puntos van desde el centro de los pies, mirando a la derecha. */
export type GaryState = {
  dir: 1 | -1;
  /** Hacia donde mira es positivo. */
  vx: number;
  vy: number;
  grounded: boolean;
  loaded: boolean;
  low: boolean;
  /** De 0 a 1 mientras rueda; si no, -1. */
  roll: number;
  /** Píxeles caminados. */
  stride: number;
  sinceHurt: number;
  /** Arrodillado en un borde, estirando la mano para abajo. */
  reaching: boolean;
  /** Segundos desde que cayó, o -1. */
  down: number;
  /** Recién tocó el piso: va de 1 a 0. */
  squash: number;
  /** Tiene el arma en alto: apunta a `angle`, con la punta en `muzzle`. */
  aiming: boolean;
  angle: number;
  muzzle: Vec;
  weapon: WeaponId;
  kick: number;
  tint: Tint;
  charge: number;
  scarf: Vec[];
};

type Clip = "down" | "reach" | "roll" | "hurt" | "air" | "low" | "run" | "idle";
/** Cuánto tarda en llegar a cada pose. */
const INTO: Record<Clip, number> = { down: 0.06, reach: 0.14, roll: 0.04, hurt: 0.03, air: 0.06, low: 0.07, run: 0.08, idle: 0.1 };
/** Píxeles que avanza en una vuelta entera de las dos piernas. */
const STRIDE = { free: 58, loaded: 40 };
/** Cuadros por vuelta: pocos y siempre los mismos, como un dibujo animado. Más, y los bordes tiemblan. */
const DRAWN = 14;
const HURT_TIME = 0.24;
const RAISE = { up: 42, down: 9 };

const clipOf = (s: GaryState): Clip => (s.down >= 0 ? "down" : s.reaching ? "reach" : s.roll >= 0 ? "roll" : s.sinceHurt < HURT_TIME ? "hurt" : !s.grounded ? "air" : s.low ? "low" : Math.abs(s.vx) > 12 ? "run" : "idle");

function poseOf(clip: Clip, s: GaryState, t: number): Pose {
  const slow = Math.floor(t * 9) / 9;
  if (clip === "down") return fallen(s.down);
  if (clip === "reach") return REACHING;
  if (clip === "roll") return s.loaded ? lunge(s.roll) : tumble(Math.floor(s.roll * 12) / 12);
  if (clip === "hurt") return HURT;
  if (clip === "air") return airborne(Math.round(s.vy / 24) * 24, s.loaded);
  if (clip === "low") return s.loaded ? HAUL_CROUCH : CROUCH;
  if (clip === "idle") return s.loaded ? haulIdle(slow) : idle(slow, s.aiming);
  const phase = Math.floor((s.stride / (s.loaded ? STRIDE.loaded : STRIDE.free)) * DRAWN) / DRAWN;
  const p = s.loaded ? haul(phase) : sprint(phase);
  // frena: el cuerpo se va para atrás
  return s.vx < -20 ? { ...p, lean: p.lean - 0.5, hip: { x: p.hip.x - 1.4, y: p.hip.y + 1 } } : p;
}

/** El arma baja, siguiendo al brazo. */
function atRest(pose: Pose, id: WeaponId): { grip: Vec; angle: number } {
  const j = solve(pose);
  if (id === "rifle") return { grip: { x: j.hip.x + 2, y: j.hip.y - 2.6 }, angle: 0.42 };
  const hand = { x: j.nearShoulder.x + pose.nearHand.x, y: j.nearShoulder.y + pose.nearHand.y };
  const { mid, end } = bend(j.nearShoulder, hand, BONE.arm, BONE.fore, 1);
  return { grip: end, angle: clamp(Math.atan2(end.y - mid.y, end.x - mid.x) - 0.2, -0.2, 1.9) };
}

export type Actor = { step: (s: GaryState, t: number, dt: number) => Figure };

export function createActor(): Actor {
  let clip: Clip | null = null;
  let was = false;
  let from: Pose = idle(0, false);
  let now = from;
  let since = 9;
  let raise = 0;

  return {
    step(s, t, dt) {
      const next = clipOf(s);
      if (next !== clip || s.loaded !== was) {
        from = now;
        since = clip === null ? 9 : 0;
        clip = next;
        was = s.loaded;
      }
      since += dt;
      const goal = poseOf(clip, s, t);
      const k = ease(clamp(since / INTO[clip], 0, 1));
      // la vuelta de la rodada no se mezcla: entra girando
      now = k < 1 ? { ...mixPose(from.spin ? { ...from, spin: 0 } : from, goal, k), spin: goal.spin } : goal;
      const shown = s.squash > 0 && s.grounded ? squashed(now, s.squash * s.squash * (clip === "low" ? 0.6 : 3)) : now;

      raise = clip === "down" || clip === "roll" || clip === "reach" ? 0 : chase(raise, s.aiming ? 1 : 0, s.aiming ? RAISE.up : RAISE.down, dt);
      let gun: GunHold | null = null;
      if (clip !== "roll" && clip !== "reach" && !(clip === "down" && s.down > 0.16)) {
        const rest = atRest(shown, s.weapon);
        const tip = toMuzzle(s.weapon, s.angle);
        const [cos, sin] = [Math.cos(s.angle) * s.kick, Math.sin(s.angle) * s.kick];
        const aimed = { x: s.muzzle.x - tip.x - cos, y: s.muzzle.y - tip.y - sin };
        gun = { id: s.weapon, tint: s.tint, charge: s.charge, angle: mix(rest.angle, s.angle, raise), grip: { x: mix(rest.grip.x, aimed.x, raise), y: mix(rest.grip.y, aimed.y, raise) } };
      }
      // la cabeza acompaña a la mira, y el retroceso sacude el torso
      const look = s.angle * 0.42 * raise;
      return { pose: { ...shown, head: shown.head + look, lean: shown.lean - s.kick * 0.022 }, gun, hauling: s.loaded, scarf: s.scarf };
    },
  };
}
