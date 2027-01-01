import { clamp } from "@/core/draw";
import { createBody, moveBody, type Body, type Land } from "@/game/body";

/** La última cápsula. Gary la carga o la apoya; los robots la rompen o se la llevan. */

/** `none`: en este nivel todavía no apareció. `sealed`: está encerrada. `adrift`: se la lleva el agua. */
export type CapsuleState = "none" | "sealed" | "adrift" | "waiting" | "carried" | "placed" | "stolen";
export type Capsule = {
  body: Body;
  state: CapsuleState;
  /** De 0 a 100. En cero se apaga. */
  light: number;
  sinceHit: number;
  /** Se la están llevando: cuánto tironean, para el temblor. */
  tug: number;
};

export const MAX_LIGHT = 100;
/** Con Gary cerca se calma y la luz vuelve sola: rápido a cuestas, más despacio si está al lado. */
const HEAL = { after: 2.4, carried: 5.5, near: 2.2 };
const GRAVITY = 900;
/** Caída de la que sale golpeada, en píxeles por segundo. */
const HARD_FALL = 340;

const NOWHERE = { x: -999, y: -999 };
export const createCapsule = (at: { x: number; y: number; carried?: boolean; sealed?: string; adrift?: boolean } | null): Capsule => ({ body: createBody(at?.x ?? NOWHERE.x, at?.y ?? NOWHERE.y, 18, 31), state: !at ? "none" : at.carried ? "carried" : at.sealed ? "sealed" : at.adrift ? "adrift" : "waiting", light: MAX_LIGHT, sinceHit: 99, tug: 0 });
export const powerOf = (c: Capsule) => c.light / MAX_LIGHT;
/** Ya la encontró: cuenta para la pelea, para el tablero y para los refugios. */
export const inPlay = (c: Capsule) => c.state === "carried" || c.state === "placed" || c.state === "stolen";
/** Está en el piso y la pueden atacar. */
export const exposed = (c: Capsule) => c.state === "placed" || c.state === "stolen";

export function stepCapsule(c: Capsule, land: Land, garyNear: boolean, dt: number): { landed: number } {
  c.sinceHit += dt;
  if (garyNear && c.light > 0 && c.sinceHit > HEAL.after) c.light = Math.min(MAX_LIGHT, c.light + (c.state === "carried" ? HEAL.carried : HEAL.near) * dt);
  if (c.state === "none" || c.state === "sealed" || c.state === "adrift" || c.state === "carried" || c.state === "stolen") return { landed: 0 };
  const { body } = c;
  const was = body.grounded;
  body.vy = Math.min(420, body.vy + GRAVITY * dt);
  body.vx *= Math.exp(-8 * dt);
  const speed = body.vy;
  moveBody(body, land, dt);
  return { landed: !was && body.grounded ? clamp(speed / HARD_FALL, 0, 2) : 0 };
}

/** Devuelve si con este golpe se apagó. */
export function hurtCapsule(c: Capsule, amount: number): boolean {
  if (c.light <= 0) return false;
  c.light = Math.max(0, c.light - amount);
  c.sinceHit = 0;
  return c.light <= 0;
}
