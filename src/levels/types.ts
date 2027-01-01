import type { Rect } from "@/core/draw";
import type { Tower } from "@/art/town/facade";

/** De qué está hecho un nivel. Son solo datos: los lee el juego, el dibujo y la prueba automática. */

/** Lo que frena por todos lados. */
export type BlockMade = "street" | "concrete" | "rubble" | "wall" | "barricade" | "deck" | "steps";
export type Block = Rect & { made: BlockMade };
/** Se pisa desde arriba y se atraviesa desde abajo. `none`: el dibujo ya lo pone otra cosa, como el techo de un colectivo. */
export type LedgeMade = "plank" | "balcony" | "floor" | "girder" | "none";
export type Ledge = { x: number; y: number; w: number; made: LedgeMade };

export type DecorKind = "bus" | "burntBus" | "busstop" | "newsstand" | "lamppost" | "phone" | "streetclock" | "truck" | "grave" | "fallenBot" | "subway" | "column" | "flag" | "car" | "carFlip" | "tree" | "trap" | "obelisk" | "fountain";
export type Decor = { kind: DecorKind; x: number; y: number; flip?: boolean };
/** Un tramo del puente: el cable va de una torre a otra y de ahí cuelga la calle. `up`: altura de las torres; `sag`, a cuánto baja. */
export type Span = { from: number; to: number; up: number; sag: number };
/**
 * El cielo. `dawn`: cuánta luz del día queda entre las naves y el horizonte, de 0 a 1. `light`: la claridad de la calle.
 * `beams`: cuántas balizas se ven clavadas en el resto de la ciudad. `heart`: una de las naves lleva algo que late.
 */
export type Sky = { dawn: number; light: number; beams: number; heart?: boolean };

/** Un lugar cerrado: tapa el cielo y baja la luz. */
export type Room = Rect & { light: number; seed: number };
export type Fire = { x: number; y: number; size: number };

export type RobotKind = "guard" | "shield" | "drone" | "hauler" | "mine" | "walker";
/** La baliza también recibe tiros y se rompe, pero no camina: la clava el nivel. */
export type FoeKind = RobotKind | "beacon";
/** `x` e `y` son el piso donde se para, o el centro si vuela. Con `sky` cae desde arriba, sea cual sea `y`. */
export type Spawn = { kind: RobotKind; x: number; y: number; dir?: 1 | -1; sky?: boolean };
/** Aparece cuando Gary pasa por `at`. Entran por el borde de la pantalla, salvo que ya estuvieran ahí (`here`). */
export type Trigger = { at: number; foes: Spawn[]; here?: boolean };
/**
 * Una baliza: mientras está en pie llama robots del cielo. Al romperla queda libre la zona que va de `from` a `to`, y ahí se
 * planta un refugio. `calls`: a quién llama, en ronda; `most`, cuántos puede haber cerca a la vez; `every`, cada cuánto;
 * `dome`: una campana la cubre, y solo se abre mientras llama.
 */
export type BeaconPlan = { x: number; y: number; from: number; to: number; calls: RobotKind[]; most: number; every: number; health: number; dome?: boolean };
/** Un compañero del 207. `stay`: cuida ese lugar; si no, sigue a Gary. `hurt`: ya está caído cuando se llega. */
export type MatePlan = { x: number; y?: number; look: number; stay?: boolean; hurt?: boolean };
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
  /** Hasta dónde llega el agua, si hay: lo que cae se hunde. */
  water?: number;
  sky: Sky;
  start: { x: number; y: number };
  /** Dónde espera la cápsula; `carried`, si ya la lleva. Null: todavía no apareció. */
  capsule: { x: number; y: number; carried?: boolean } | null;
  /** Llegar hasta acá con la cápsula encima termina el nivel. Los que no lo tienen terminan al caer la última baliza. */
  exit?: number;
  /** Después de la última baliza todo se cae, y hay que volver hasta acá. */
  shelter?: number;
  beacons: BeaconPlan[];
  mates: MatePlan[];
  towers: Tower[];
  blocks: Block[];
  ledges: Ledge[];
  spans?: Span[];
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
