import type { FoeMaker } from "@/game/foes/foe";
import { createBorer } from "@/game/foes/borer";
import { createCrawler } from "@/game/foes/crawler";
import { createDrone } from "@/game/foes/drone";
import { createGuard, createShield } from "@/game/foes/guard";
import { createHauler } from "@/game/foes/hauler";
import { createHunter } from "@/game/foes/hunter";
import { createKeeper } from "@/game/foes/keeper";
import { createMine } from "@/game/foes/mine";
import { createSleeper } from "@/game/foes/sleeper";
import { createTurret } from "@/game/foes/turret";
import { createWalker } from "@/game/foes/walker";
import type { RobotKind } from "@/levels/types";

/** Todos los robots. Para sumar uno: su archivo, su nombre en RobotKind y su renglón acá. Las balizas las pone front.ts. */
export const FOES: Record<RobotKind, FoeMaker> = {
  guard: createGuard,
  shield: createShield,
  drone: createDrone,
  hauler: createHauler,
  mine: createMine,
  walker: createWalker,
  turret: createTurret,
  keeper: createKeeper,
  sleeper: createSleeper,
  crawler: createCrawler,
  borer: createBorer,
  hunter: createHunter,
};
