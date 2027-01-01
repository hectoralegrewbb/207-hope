import type { Vec } from "@/core/clay";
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
  /** Le apunta a un compañero, no a Gary ni a la cápsula. */
  onMate?: boolean;
  gone: boolean;
  /** Todavía apagado: no cuenta para la música, la cámara ni la pistola que tira sola. Así no se delata. */
  asleep?: boolean;
  step: (w: World, dt: number) => void;
  /** Cuánto daño deja pasar. Si no está, todo. */
  soak?: (hit: Hit) => number;
  /** Adónde va la bala guiada, si no es al medio del cuerpo. */
  weakSpot?: () => Vec;
  onStun?: (w: World) => void;
  /** Vio la luz: va derecho. */
  stir?: () => void;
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

/** Cuántos pueden estar apuntando a la vez, y segundos entre uno y otro. */
const TURN = { together: 2, gap: 0.55 };
/**
 * Se turnan para tirar: pocos a la vez, nunca dos en el mismo instante, y los de a pie, de un solo lado por vez. Así siempre
 * hay para dónde esquivar. Si puede, se queda con el turno. Los que pelean con un compañero tienen turno aparte.
 */
export function takeTurn(w: World, me: Foe, onMate = false): boolean {
  me.onMate = onMate;
  const busy = w.foes.filter((f) => f.busy && !f.gone && !f.boss && !!f.onMate === onMate);
  if (onMate) return busy.length < TURN.together;
  if (busy.length >= TURN.together || w.t - w.lastAim < TURN.gap) return false;
  const sideOf = (f: Foe) => Math.sign(f.body.x - w.gary.body.x);
  if (me.kind !== "drone" && busy.some((f) => f.kind !== "drone" && sideOf(f) !== sideOf(me))) return false;
  w.lastAim = w.t;
  return true;
}
export const onScreen = (w: World, x: number, margin = 6) => x > w.view.x - margin && x < w.view.x + w.view.w + margin;
