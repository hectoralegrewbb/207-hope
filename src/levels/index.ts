import { AVENUE } from "@/levels/avenue";
import { BARRIO } from "@/levels/barrio";
import { CLOACAS } from "@/levels/cloacas";
import { FABRICA } from "@/levels/fabrica";
import { NAVE } from "@/levels/nave";
import { PLAZA } from "@/levels/plaza";
import { PUENTE } from "@/levels/puente";
import { SUBTE } from "@/levels/subte";
import type { LevelPlan } from "@/levels/types";

/** La campaña, en orden. Sin `plan`, todavía falta hacerlo: se ve en la lista, pero no se entra. */
export type Chapter = { name: string; plan?: LevelPlan };

export const CAMPAIGN: Chapter[] = [
  { name: BARRIO.name, plan: BARRIO },
  { name: PUENTE.name, plan: PUENTE },
  { name: PLAZA.name, plan: PLAZA },
  { name: NAVE.name, plan: NAVE },
  { name: AVENUE.name, plan: AVENUE },
  { name: SUBTE.name, plan: SUBTE },
  { name: CLOACAS.name, plan: CLOACAS },
  { name: FABRICA.name, plan: FABRICA },
];

/** El próximo nivel que ya se puede jugar, o -1. */
export const nextPlayable = (from: number) => CAMPAIGN.findIndex((c, i) => i > from && !!c.plan);
