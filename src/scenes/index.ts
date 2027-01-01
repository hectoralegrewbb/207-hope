import type { GameAudio } from "@/audio";
import type { LevelPlan } from "@/levels/types";
import { createBriefing } from "@/scenes/briefing";
import { createDescent } from "@/scenes/descent";
import { createPlunge } from "@/scenes/plunge";
import type { Scene } from "@/scenes/scene";
import { createYears } from "@/scenes/years";

/** Qué escena va después de cada nivel: el nivel dice su nombre en `after`. */
const SCENES: Record<NonNullable<LevelPlan["after"]>, (audio: GameAudio) => Scene> = { briefing: createBriefing, descent: createDescent, plunge: createPlunge, years: createYears };
export const createScene = (id: NonNullable<LevelPlan["after"]>, audio: GameAudio) => SCENES[id](audio);
export type { Scene };
