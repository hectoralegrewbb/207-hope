import type { G } from "@/core/draw";
import type { Light } from "@/core/lighting";
import type { Body } from "@/game/body";
import type { ShotKind } from "@/game/arsenal";
import type { World } from "@/game/world";
import type { FoeKind, Spawn } from "@/levels/types";

/** Lo que tiene en común cualquier enemigo. Cada uno vive en su archivo y se anota en foes/index.ts. */

export type Hit = { damage: number; kind: ShotKind | "blast"; x: number; y: number; /** Hacia dónde iba. */ dx: number; dy: number };

export type Foe = {
  kind: FoeKind;
  body: Body;
  health: number;
  /** Segundos de destello por el último golpe, y de quedar fuera de combate por un pulso. */
  flash: number;
  stun: number;
  /** Está apuntando o tirando: no lo hacen muchos a la vez. */
  busy: boolean;
  gone: boolean;
  step: (w: World, dt: number) => void;
  /** Cuánto daño deja pasar. Si no está, todo. */
  soak?: (hit: Hit) => number;
  onStun?: (w: World) => void;
  /** Lo que hace al caer, además de romperse. */
  onEnd?: (w: World) => void;
  /** `x` e `y`, en pantalla, son el centro de los pies. */
  draw: (g: G, x: number, y: number, t: number) => void;
  /** Lo que tiene que verse siempre, por encima de la oscuridad. */
  drawOver?: (g: G, camX: number, camY: number, t: number) => void;
  /** Para romperlo en pedazos. */
  picture: () => HTMLCanvasElement | null;
  lights: () => Light[];
  /** Solo los jefes: su nombre en texts.ts y cuánto les queda. */
  boss?: { name: string; full: number };
};

export type FoeMaker = (s: Spawn) => Foe;

/** Cuántos pueden estar apuntando a la vez. */
const MAX_BUSY = 2;
export const mayAim = (w: World) => w.foes.filter((f) => f.busy && !f.gone).length < MAX_BUSY;
export const onScreen = (w: World, x: number, margin = 6) => x > w.view.x - margin && x < w.view.x + w.view.w + margin;
