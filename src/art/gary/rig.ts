import { mix } from "@/core/draw";
import type { Vec } from "@/core/clay";

/**
 * El esqueleto de Gary: dónde va cada articulación en una pose. Solo cuentas. Se mide desde el centro de los pies, mirando a la
 * derecha; `y` negativo es para arriba.
 */

/** Un pie: dónde está el tobillo y cuánto apunta la punta para abajo, en radianes. */
export type Foot = { x: number; y: number; pitch: number };
export type Pose = {
  hip: Vec;
  /** Inclinación del torso hacia adelante, y de la cabeza (positivo: mira para abajo). */
  lean: number;
  head: number;
  near: Foot;
  far: Foot;
  /** Las manos, desde el hombro, cuando no están apuntando. */
  nearHand: Vec;
  farHand: Vec;
  /** Cuánto se encoge la espalda, de 0 a 1. */
  curl: number;
  /** Vuelta entera del cuerpo, para rodar. */
  spin: number;
};

export const BONE = { thigh: 6.1, shin: 6.2, torso: 7.5, neck: 3.5, arm: 4.9, fore: 4.8, foot: 3 } as const;
/** Altura del tobillo con el pie apoyado. */
export const ANKLE = -2;
/** Alrededor de qué punto gira el cuerpo al rodar. */
export const CORE: Vec = { x: 0.2, y: -8 };
/** Lo que baja la suela por debajo de la punta del pie. */
const SOLE = 1.15;

export type Joints = Record<"hip" | "chest" | "neck" | "skull" | "nearHip" | "farHip" | "nearKnee" | "farKnee" | "nearAnkle" | "farAnkle" | "nearToe" | "farToe" | "nearShoulder" | "farShoulder", Vec> & { tilt: number };

const along = (from: Vec, angle: number, d: number): Vec => ({ x: from.x + Math.sin(angle) * d, y: from.y - Math.cos(angle) * d });

/** La articulación del medio entre `a` y `b`, y la punta si no llegaba. `side`: 1 dobla para atrás (codo), -1 para adelante (rodilla). */
export function bend(a: Vec, b: Vec, upper: number, lower: number, side: 1 | -1): { mid: Vec; end: Vec } {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const gap = Math.hypot(dx, dy) || 0.001;
  const d = Math.max(Math.abs(upper - lower) + 0.05, Math.min(gap, upper + lower - 0.02));
  const [ux, uy] = [dx / gap, dy / gap];
  const k = (upper * upper - lower * lower + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, upper * upper - k * k)) * side;
  return { mid: { x: a.x + ux * k - uy * out, y: a.y + uy * k + ux * out }, end: { x: a.x + ux * d, y: a.y + uy * d } };
}

const toeOf = (ankle: Vec, pitch: number): Vec => ({ x: ankle.x + Math.cos(pitch) * BONE.foot - Math.sin(pitch) * 0.7, y: ankle.y + Math.sin(pitch) * BONE.foot + Math.cos(pitch) * 0.7 });
/** Si la punta del pie se hundiría en el piso, levanta el talón. */
const grounded = (f: Foot): Foot => ({ ...f, y: f.y - Math.max(0, toeOf(f, f.pitch).y + SOLE) });

export function solve(p: Pose): Joints {
  const { hip, lean } = p;
  const long = BONE.torso * (1 - p.curl * 0.36);
  const neck = along(hip, lean, long);
  const chest = along(hip, lean, long * 0.66);
  const skull = along(neck, lean * 0.55 + p.head * 0.35 + p.curl * 0.5, BONE.neck);
  const shoulder = along(hip, lean, long - 1.5);
  const nearHip = { x: hip.x - 0.5, y: hip.y + 0.2 };
  const farHip = { x: hip.x + 0.7, y: hip.y - 0.1 };
  const near = bend(nearHip, grounded(p.near), BONE.thigh, BONE.shin, -1);
  const far = bend(farHip, grounded(p.far), BONE.thigh, BONE.shin, -1);
  const out: Joints = {
    hip, chest, neck, skull, nearHip, farHip, tilt: lean,
    nearKnee: near.mid, nearAnkle: near.end, nearToe: toeOf(near.end, p.near.pitch),
    farKnee: far.mid, farAnkle: far.end, farToe: toeOf(far.end, p.far.pitch),
    nearShoulder: { x: shoulder.x - 0.9, y: shoulder.y }, farShoulder: { x: shoulder.x + 1.5, y: shoulder.y - 0.2 },
  };
  return p.spin ? spun(out, p.spin) : out;
}

/** Gira un punto alrededor del centro del cuerpo. */
export function around(v: Vec, angle: number): Vec {
  const [dx, dy, c, s] = [v.x - CORE.x, v.y - CORE.y, Math.cos(angle), Math.sin(angle)];
  return { x: CORE.x + dx * c - dy * s, y: CORE.y + dx * s + dy * c };
}
function spun(j: Joints, angle: number): Joints {
  const out = { tilt: j.tilt + angle } as Joints;
  for (const key of Object.keys(j) as (keyof Joints)[]) if (key !== "tilt") out[key] = around(j[key], angle);
  return out;
}

const mixVec = (a: Vec, b: Vec, k: number): Vec => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
const mixFoot = (a: Foot, b: Foot, k: number): Foot => ({ ...mixVec(a, b, k), pitch: mix(a.pitch, b.pitch, k) });
/** Una pose entre dos. */
export const mixPose = (a: Pose, b: Pose, k: number): Pose => ({
  hip: mixVec(a.hip, b.hip, k), lean: mix(a.lean, b.lean, k), head: mix(a.head, b.head, k), near: mixFoot(a.near, b.near, k), far: mixFoot(a.far, b.far, k),
  nearHand: mixVec(a.nearHand, b.nearHand, k), farHand: mixVec(a.farHand, b.farHand, k), curl: mix(a.curl, b.curl, k), spin: mix(a.spin, b.spin, k),
});
