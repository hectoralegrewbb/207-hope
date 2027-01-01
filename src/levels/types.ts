import type { Rect } from "@/core/draw";
import type { Tower } from "@/art/town/facade";

/** De qué está hecho un nivel. Son solo datos: los lee el juego, el dibujo y la prueba automática. */

/** Lo que frena por todos lados. */
export type BlockMade = "street" | "concrete" | "rubble" | "wall" | "barricade";
export type Block = Rect & { made: BlockMade };
/** Se pisa desde arriba y se atraviesa desde abajo. `none`: el dibujo ya lo pone otra cosa, como el techo de un colectivo. */
export type LedgeMade = "plank" | "balcony" | "floor" | "none";
export type Ledge = { x: number; y: number; w: number; made: LedgeMade };

export type DecorKind = "bus" | "burntBus" | "busstop" | "newsstand" | "lamppost" | "phone" | "streetclock" | "truck" | "grave" | "fallenBot" | "subway" | "column" | "flag";
export type Decor = { kind: DecorKind; x: number; y: number; flip?: boolean };

/** Un lugar cerrado: tapa el cielo y baja la luz. */
export type Room = Rect & { light: number; seed: number };
export type Fire = { x: number; y: number; size: number };

export type FoeKind = "guard" | "shield" | "drone" | "hauler" | "mine" | "walker";
/** `x` e `y` son el piso donde se para, o el centro si vuela. */
export type Spawn = { kind: FoeKind; x: number; y: number; dir?: 1 | -1 };
/** Aparece cuando Gary pasa por `at`. */
export type Trigger = { at: number; foes: Spawn[] };
/** La cámara se traba entre `from` y `to` hasta que no queda nadie. Cada oleada entra cuando quedan `left` o menos. */
export type Arena = { id: string; at: number; from: number; to: number; waves: { left: number; foes: Spawn[] }[]; boss?: boolean };
/** Las naves bombardean mientras Gary esté en este tramo. */
export type Barrage = { from: number; to: number; every: number };

/** Botiquín, celda para la cápsula y caja de balas. */
export type PickupKind = "medkit" | "spark" | "ammo";
export type Crate = { x: number; y: number; holds?: PickupKind };
export type Pickup = { kind: PickupKind; x: number; y: number };
/** Un consejo que se muestra al pasar; `text` es su nombre en texts.ts. */
export type Tip = { at: number; text: string };

export type LevelPlan = {
  id: string;
  name: string;
  w: number;
  h: number;
  /** Altura de la calle. */
  ground: number;
  start: { x: number; y: number };
  capsule: { x: number; y: number };
  /** Llegar hasta acá con la cápsula encima termina el nivel. */
  exit: number;
  towers: Tower[];
  blocks: Block[];
  ledges: Ledge[];
  decor: Decor[];
  rooms: Room[];
  fires: Fire[];
  triggers: Trigger[];
  arenas: Arena[];
  barrages: Barrage[];
  crates: Crate[];
  pickups: Pickup[];
  checkpoints: { x: number; y: number }[];
  tips: Tip[];
};
