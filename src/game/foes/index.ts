import type { FoeMaker } from "@/game/foes/foe";
import { createDrone } from "@/game/foes/drone";
import { createGuard, createShield } from "@/game/foes/guard";
import { createHauler } from "@/game/foes/hauler";
import { createMine } from "@/game/foes/mine";
import { createWalker } from "@/game/foes/walker";
import type { FoeKind } from "@/levels/types";

/** Todos los enemigos. Para sumar uno: su archivo, su nombre en FoeKind y su renglón acá. */
export const FOES: Record<FoeKind, FoeMaker> = {
  guard: createGuard,
  shield: createShield,
  drone: createDrone,
  hauler: createHauler,
  mine: createMine,
  walker: createWalker,
};
