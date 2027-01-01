import type { Tint } from "@/core/palette";

/**
 * Las armas de Gary.
 *
 * Danger: pistola. Balas sin límite, poco daño, se usa con una mano: también con la cápsula a cuestas.
 * Danger Pitfer: rifle. Pega mucho más y su bala se adapta, pero necesita energía y las dos manos. La energía sale de
 * la cápsula: sin ella cerca, es un fierro.
 */

export type RifleMode = "pierce" | "spread" | "pulse";
export type ShotKind = "pistol" | RifleMode;

export type Gun = {
  kind: ShotKind;
  /** Segundos entre tiro y tiro. */
  every: number;
  /** Energía por disparo. */
  cost: number;
  /** Cuántas balas salen juntas y cuánto se abren, en radianes. */
  pellets: number;
  fan: number;
  speed: number;
  life: number;
  damage: number;
  /** Empujón que recibe Gary, en píxeles por segundo; tirando para abajo lo sostiene en el aire. */
  recoil: number;
  lift: number;
  shake: number;
  tint: Tint;
};

export const PISTOL: Gun = { kind: "pistol", every: 0.135, cost: 0, pellets: 1, fan: 0.03, speed: 430, life: 0.46, damage: 1, recoil: 12, lift: 62, shake: 0.06, tint: "gold" };

export const RIFLE: Record<RifleMode, Gun> = {
  // atraviesa robots y escudos
  pierce: { kind: "pierce", every: 0.34, cost: 2, pellets: 1, fan: 0, speed: 620, life: 0.5, damage: 5, recoil: 80, lift: 170, shake: 0.3, tint: "spark" },
  // de cerca, barre
  spread: { kind: "spread", every: 0.42, cost: 2, pellets: 7, fan: 0.34, speed: 380, life: 0.24, damage: 1.5, recoil: 120, lift: 210, shake: 0.38, tint: "gold" },
  // los deja fuera de combate un rato, baja escudos y suelta lo que llevan
  pulse: { kind: "pulse", every: 0.55, cost: 3, pellets: 1, fan: 0, speed: 210, life: 0.62, damage: 1, recoil: 60, lift: 130, shake: 0.24, tint: "life" },
};
export const RIFLE_MODES: RifleMode[] = ["pierce", "spread", "pulse"];
export const nextMode = (m: RifleMode): RifleMode => RIFLE_MODES[(RIFLE_MODES.indexOf(m) + 1) % RIFLE_MODES.length];

export const MAX_CHARGE = 12;
/** Energía por segundo: con la cápsula a cuestas, y con la cápsula apoyada cerca. */
export const CHARGE_RATE = { carried: 3.4, near: 1.7 };

/** El pulso: hasta dónde llega y cuánto los apaga. */
export const PULSE = { radius: 48, stun: 2.6 };
