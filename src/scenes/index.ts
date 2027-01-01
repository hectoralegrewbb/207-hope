import type { GameAudio } from "@/audio";
import type { LevelPlan } from "@/levels/types";
import { createBriefing } from "@/scenes/briefing";
import { createDescent } from "@/scenes/descent";
import type { Scene } from "@/scenes/scene";

/** Qué escena va después de cada nivel: el nivel dice su nombre en `after`. */
const SCENES: Record<NonNullable<LevelPlan["after"]>, (audio: GameAudio) => Scene> = { briefing: createBriefing, descent: createDescent };
export const createScene = (id: NonNullable<LevelPlan["after"]>, audio: GameAudio) => SCENES[id](audio);
export type { Scene };
