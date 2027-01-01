import type { Tint } from "@/core/palette";
import type { FoeKind } from "@/levels/types";

/**
 * Las armas de Gary.
 *
 * Danger: pistola. Balas sin límite, poco daño, se usa con una mano: también con la cápsula a cuestas.
 * Danger Pitfer: rifle. Pide las dos manos y balas, que se juntan de los robots: hasta 100. La bala se adapta: cada robot, al
 * romperse, puede soltar su núcleo, y el rifle pasa a tirar como ese núcleo manda.
 */

export type RifleMode = "burst" | "pierce" | "spread" | "seek" | "blast" | "pulse";
export type ShotKind = "pistol" | RifleMode;

export type Gun = {
  kind: ShotKind;
  /** Segundos entre tiro y tiro. */
  every: number;
  /** Balas que gasta cada disparo. */
  cost: number;
  /** Cuántas salen juntas y cuánto se abren, en radianes. */
  pellets: number;
  fan: number;
  speed: number;
  life: number;
  damage: number;
  /** Empujón que recibe Gary, en píxeles por segundo, y cuánto lo levanta si tira para abajo en el aire. */
  recoil: number;
  lift: number;
  shake: number;
  tint: Tint;
};

export const PISTOL: Gun = { kind: "pistol", every: 0.135, cost: 0, pellets: 1, fan: 0.03, speed: 430, life: 0.46, damage: 1, recoil: 0, lift: 0, shake: 0.04, tint: "gold" };

export const RIFLE: Record<RifleMode, Gun> = {
  // la de siempre, sin ningún núcleo puesto
  burst: { kind: "burst", every: 0.1, cost: 1, pellets: 1, fan: 0.05, speed: 500, life: 0.44, damage: 1.5, recoil: 0, lift: 0, shake: 0.08, tint: "plain" },
  // atraviesa robots y escudos
  pierce: { kind: "pierce", every: 0.32, cost: 3, pellets: 1, fan: 0, speed: 620, life: 0.5, damage: 5, recoil: 50, lift: 80, shake: 0.26, tint: "spark" },
  // de cerca, barre
  spread: { kind: "spread", every: 0.42, cost: 4, pellets: 7, fan: 0.36, speed: 380, life: 0.26, damage: 1.6, recoil: 90, lift: 190, shake: 0.34, tint: "gold" },
  // busca sola al robot más cercano
  seek: { kind: "seek", every: 0.18, cost: 2, pellets: 1, fan: 0.9, speed: 250, life: 1.1, damage: 2, recoil: 0, lift: 0, shake: 0.1, tint: "violet" },
  // explota donde pega
  blast: { kind: "blast", every: 0.62, cost: 6, pellets: 1, fan: 0, speed: 330, life: 0.62, damage: 2, recoil: 100, lift: 210, shake: 0.34, tint: "ember" },
  // los deja fuera de combate un rato, baja escudos y suelta lo que llevan
  pulse: { kind: "pulse", every: 0.55, cost: 5, pellets: 1, fan: 0, speed: 210, life: 0.62, damage: 1, recoil: 40, lift: 90, shake: 0.24, tint: "life" },
};

export const MAX_AMMO = 100;
/** Con la cápsula a cuestas el rifle se carga solo, pero apenas: hasta `upTo`, y una bala cada `every` segundos. */
export const TRICKLE = { upTo: 20, every: 0.45 };
/** Con qué arranca, y lo mínimo que tiene al volver a un refugio. */
export const START_AMMO = 12;
export const REFUGE_AMMO = 40;
export type Kit = { ammo: number; mode: RifleMode };

/** El pulso: hasta dónde llega y cuánto los apaga. */
export const PULSE = { radius: 48, stun: 2.6 };
/** La explosiva: no lastima a Gary ni a la cápsula. */
export const SHELL = { radius: 30, damage: 5 };

// ---------- lo que sueltan los robots ----------

/** El núcleo de cada uno: la bala aprende lo que ese robot sabía hacer. */
export const CORE_OF: Partial<Record<FoeKind, RifleMode>> = { guard: "spread", shield: "pierce", drone: "seek", mine: "blast", hauler: "pulse" };
/** Lo suelta el primero de cada tipo y después uno de cada tantos: se puede aprender. */
export const CORE_EVERY = 3;
/** Balas que trae un núcleo, y las que trae si ya estaba puesto el mismo. */
export const CORE_AMMO = { fresh: 6, same: 14 };
/** Balas sueltas por robot: un poco menos de lo que cuesta romperlo con el rifle. Alcanza si se turna con la pistola. */
export const ROUNDS_OF: Partial<Record<FoeKind, number>> = { guard: 3, shield: 5, drone: 2, mine: 2, hauler: 6, beacon: 14, turret: 4 };
/** Una caja de balas. */
export const AMMO_BOX = 25;
