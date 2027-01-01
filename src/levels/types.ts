import type { Rect } from "@/core/draw";
import type { Tower } from "@/art/town/facade";

/** De qué está hecho un nivel. Son solo datos: los lee el juego, el dibujo y la prueba automática. */

/** Lo que frena por todos lados. */
export type BlockMade = "street" | "concrete" | "rubble" | "wall" | "barricade" | "deck" | "steps" | "hull" | "ceiling" | "lift" | UnderBlock;
/** Bajo tierra: andén, vía, bóveda, azulejos, y el tren de obra con su mampara. En las cloacas: piedra, techo y pared. En la fábrica: piso, techo y máquinas. */
export type UnderBlock = "platform" | "track" | "vault" | "tiles" | "car" | "bulkhead" | "stone" | "arch" | "pier" | "plate" | "plant" | "machine";
export type Block = Rect & { made: BlockMade };
/** Se pisa desde arriba y se atraviesa desde abajo. `none`: el dibujo ya lo pone otra cosa, como el techo de un colectivo. */
export type LedgeMade = "plank" | "balcony" | "floor" | "girder" | "grate" | "none" | "grille" | "duct" | "mezz";
export type Ledge = { x: number; y: number; w: number; made: LedgeMade };

export type DecorKind = "bus" | "burntBus" | "busstop" | "newsstand" | "lamppost" | "phone" | "streetclock" | "truck" | "grave" | "fallenBot" | "subway" | "column" | "flag" | "car" | "carFlip" | "tree" | "trap" | "obelisk" | "fountain" | "cargo" | "racks" | "pedestal" | "escapePod" | SubwayThing | SewerThing | FactoryThing;
export type SubwayThing = "wagon" | "turnstile" | "booth" | "netmap" | "signal" | "bench" | "table" | "cot" | "helmets";
export type SewerThing = "spout" | "bars" | "wheel" | "drum";
export type FactoryThing = "unit" | "unitOpen" | "plinth" | "robotArm" | "window" | "portal" | "fence";
export type Decor = { kind: DecorKind; x: number; y: number; flip?: boolean };
/** Un tramo del puente: el cable va de una torre a otra y de ahí cuelga la calle. `up`: altura de las torres; `sag`, a cuánto baja. */
export type Span = { from: number; to: number; up: number; sag: number };
/**
 * El cielo. `dawn`: cuánta luz del día queda entre las naves y el horizonte, de 0 a 1. `light`: la claridad de la calle.
 * `beams`: cuántas balizas se ven clavadas en el resto de la ciudad. `heart`: una de las naves lleva algo que late.
 */
export type Sky = { dawn: number; light: number; beams: number; heart?: boolean };

/** Un lugar cerrado: tapa el cielo y baja la luz. Si no dice qué es, es un departamento. */
export type HullRoom = "dock" | "hangar" | "line" | "tunnel" | "chamber" | "bay";
export type SubwayRoom = "station" | "tube" | "camp";
export type SewerRoom = "vaultway" | "pipe" | "cistern" | "shaft";
export type FactoryRoom = "hall" | "store";
export type Room = Rect & { light: number; seed: number; made?: HullRoom | SubwayRoom | SewerRoom | FactoryRoom };

// ---------- máquinas ----------

/** Cinta: arrastra lo que está apoyado encima. `speed`, en píxeles por segundo; negativo va a la izquierda. */
export type BeltPlan = { x: number; y: number; w: number; speed: number };
/** Prensa: baja de golpe una vez por vuelta. `at`: en qué parte de la vuelta arranca, de 0 a 1. */
export type PressPlan = { x: number; y: number; w: number; every: number; at: number };
/** Láser de piso a techo, que se prende y se apaga. `spill`: en vez de un láser, un chorro de agua contaminada. */
export type LaserPlan = { x: number; y: number; h: number; on: number; off: number; at: number; spill?: boolean };
/**
 * Tapa el paso. `door`: chapa. `barrier`: energía, se ve a través. Hay dos que no frenan a nadie: `vault`, la que guarda la
 * cápsula, y `hatch`, la puerta de la de escape.
 */
export type GatePlan = { id: string; made: "door" | "barrier" | "vault" | "hatch"; x: number; y: number; w: number; h: number; open?: boolean };
/** Consola: con la mano, abre la compuerta `opens`. */
export type ConsolePlan = { x: number; y: number; opens: string };
/** El montacargas: el piso que va de `from` a `to` sube durante `time` segundos como mínimo. `town`: de dónde sale. */
export type LiftPlan = { from: number; to: number; time: number; town: Tower[] };
/** Toma de energía: la cápsula apoyada ahí la carga en `time` segundos, y al terminar abre `opens`. */
export type SocketPlan = { id: string; x: number; y: number; time: number; opens?: string };
export type MachinesPlan = { belts?: BeltPlan[]; presses?: PressPlan[]; lasers?: LaserPlan[]; gates?: GatePlan[]; consoles?: ConsolePlan[]; sockets?: SocketPlan[] };

// ---------- agua ----------

/** Agua contaminada, de `y` para abajo. `drain`: con esa toma cargada, baja hasta ahí. */
export type PoolPlan = { from: number; to: number; y: number; drain?: { socket: string; y: number } };
/** El canal que corre por delante y se lleva la cápsula. `shore`: dónde encalla. */
export type CanalPlan = { from: number; to: number; y: number; shore: number };
/** La crecida: cuando Gary pasa `at`, el agua sube de `y` a `top`, entre `from` y `to`. `gate` se cierra atrás. `up`: a qué altura del piso aparece cada grupo. */
export type FloodPlan = { at: number; from: number; to: number; y: number; top: number; gate?: string; foes: { up: number; foes: Spawn[] }[] };
export type WaterPlan = { pools?: PoolPlan[]; canal?: CanalPlan; flood?: FloodPlan };

// ---------- el último nivel ----------

/**
 * `base`: dónde se apoya. `shell`: dónde está la otra. `gate`: la compuerta del cuarto, que está en `turn`. `back`: quiénes
 * aparecen a la vuelta, cuando Gary pasa para la izquierda por `at`. `stand`: hasta dónde llega. Lo que pasa está en game/vigil.ts.
 */
export type VigilPlan = { base: number; shell: number; gate: string; turn: number; back: Trigger[]; stand: { from: number; to: number } };

// ---------- trenes ----------

/** Una vía por donde pasa uno cada `every` segundos mientras Gary ande ahí. En un nicho, `niches`, no lo toca. */
export type TrainPlan = { from: number; to: number; y: number; every: number; niches: number[] };
/** El tren de obra: los coches van de `from` a `to`. Arranca con la toma `socket`, y lo que hay desde `station` queda atrás. */
export type RidePlan = { station: number; from: number; to: number; socket: string };

/**
 * Cómo se queda cada compañero; `look` dice quién. Lo que pasa está en game/farewells/.
 * `broken`: el piso se parte en `cut` cuando el montacargas va por `at`. `door`: sostiene la compuerta `gate` cuando Gary pasa
 * por `at`. `hand`: se corta la pasarela que va de `from` a `to`. `launch`: se queda en la consola para que salga la otra.
 */
export type FarewellPlan =
  | { kind: "broken"; look: number; at: number; cut: number }
  | { kind: "door"; look: number; at: number; gate: string }
  | { kind: "hand"; look: number; from: number; to: number }
  | { kind: "launch"; look: number; console: number; pod: number };
export type Fire = { x: number; y: number; size: number };

export type RobotKind = "guard" | "shield" | "drone" | "hauler" | "mine" | "walker" | "turret" | "keeper" | "sleeper" | "crawler" | "borer" | "hunter";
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
/**
 * La cámara se traba entre `from` y `to` hasta que no queda nadie. Cada oleada entra cuando quedan `left` o menos, y no antes de
 * `wait` segundos de la anterior. `opens`: la compuerta que se abre al terminar. `quiet`: empieza sin cartel. `plug`: no empieza
 * al pasar, sino al apoyar la cápsula en esa toma, y no termina hasta que se cargue.
 */
export type Arena = { id: string; at: number; plug?: string; from: number; to: number; waves: { left: number; wait?: number; foes: Spawn[] }[]; boss?: boolean; opens?: string; quiet?: boolean };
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
  /** Qué hay abajo de los huecos: lo que pasa de `y` no vuelve, y Gary vuelve golpeado. */
  deep?: { y: number; made: "water" | "void" | "pit" };
  /** Bajo tierra, o adentro: lo que se ve atrás en vez del cielo. */
  under?: "subway" | "sewer" | "factory";
  /** Si el nivel empieza afuera: desde dónde es adentro. */
  underFrom?: number;
  /** Cuánta vida tiene Gary, si es menos que la de siempre: viene de muchas. */
  health?: number;
  sky: Sky;
  /** A qué altura está el nivel sobre la ciudad, en píxeles. */
  altitude?: number;
  start: { x: number; y: number };
  /**
   * Dónde espera la cápsula. `carried`: ya la lleva. `sealed`: está atrás de esa compuerta. `opens`: lo que se abre al
   * levantarla. `adrift`: se la lleva el canal, y ahí es donde encalla. Null: todavía no apareció.
   */
  capsule: { x: number; y: number; carried?: boolean; sealed?: string; opens?: string; adrift?: boolean } | null;
  /** Llegar hasta acá con la cápsula encima termina el nivel. Los que no lo tienen terminan al caer la última baliza. */
  exit?: number;
  /** Lo mismo, pero hacia arriba: la tapa por donde se sale. */
  hatch?: { x: number; y: number };
  /** Después de la última baliza todo se cae, y hay que volver hasta acá. */
  shelter?: number;
  beacons: BeaconPlan[];
  mates: MatePlan[];
  farewells?: FarewellPlan[];
  lift?: LiftPlan;
  water?: WaterPlan;
  trains?: TrainPlan[];
  ride?: RidePlan;
  vigil?: VigilPlan;
  machines?: MachinesPlan;
  /** La escena que va después. */
  after?: "briefing" | "descent" | "plunge" | "years";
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
  /** `banner`: en vez del tacho con fuego, Gary clava la bandera al pasar. `back`: no se ve; es para seguir desde la vuelta. */
  checkpoints: { x: number; y: number; banner?: boolean; back?: boolean }[];
  tips: Tip[];
};
