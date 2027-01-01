import type { Body, Land } from "@/game/body";
import { createBroken } from "@/game/farewells/broken";
import { createDoor } from "@/game/farewells/door";
import { createHand } from "@/game/farewells/hand";
import { createLaunch } from "@/game/farewells/launch";
import type { Machines } from "@/game/machines";
import { setGate } from "@/game/machines/gate";
import type { World } from "@/game/world";
import type { FarewellPlan, LevelPlan } from "@/levels/types";

/** Cómo se va quedando cada compañero. Pasa jugando y sin texto; cada una en su archivo. */

/** Un pedazo de piso que se viene abajo. `slow`: segundos que tarda en soltarse del todo; mientras tanto se inclina. */
export type Debris = { x: number; y: number; w: number; made: "lift" | "grate"; vx: number; vy: number; turn: number; spin: number; slow: number };

export type Farewell = {
  /** Ya pasó. */
  done: boolean;
  step: (w: World, dt: number) => void;
  /** Gary no se puede mover mientras tanto. */
  held?: () => boolean;
  /** Gary llega con la mano, y se la da. */
  reach?: (b: Body) => boolean;
  /** Dónde va la flecha que pide esa mano. */
  spot?: () => { x: number; y: number } | null;
  grab?: (w: World) => void;
  /** Gary quiere salir del nivel: `false`, si todavía no. */
  leave?: (w: World) => boolean;
};
export type FarewellMaker<K extends FarewellPlan["kind"]> = (plan: Extract<FarewellPlan, { kind: K }>, level: LevelPlan) => Farewell;

export type Farewells = {
  debris: Debris[];
  step: (w: World, dt: number) => void;
  held: () => boolean;
  reach: (b: Body) => boolean;
  spot: () => { x: number; y: number } | null;
  grab: (w: World) => boolean;
  leave: (w: World) => boolean;
};

/** Desde dónde ya no hace falta que pase: se empezó más adelante. */
export function endOf(f: FarewellPlan, level: LevelPlan): number {
  if (f.kind === "broken") return level.lift?.to ?? 0;
  if (f.kind === "door") return level.machines?.gates?.find((g) => g.id === f.gate)?.x ?? 0;
  return f.kind === "hand" ? f.to : Infinity;
}

/** Deja todo como quedó después de que pasó, para empezar desde más adelante. */
export function settle(f: FarewellPlan, land: Land, machines: Machines) {
  const lost = (list: { x: number }[], x: number) => { const i = list.findIndex((q) => q.x === x); if (i >= 0) list.splice(i, 1); };
  if (f.kind === "broken") land.blocks = land.blocks.filter((b) => !("made" in b && b.made === "lift" && b.x < f.cut));
  else if (f.kind === "door") setGate(machines.gate(f.gate)!, 0);
  else if (f.kind === "hand") lost(land.ledges, f.from);
}

const make = (f: FarewellPlan, level: LevelPlan): Farewell => {
  if (f.kind === "broken") return createBroken(f, level);
  if (f.kind === "door") return createDoor(f, level);
  return f.kind === "hand" ? createHand(f, level) : createLaunch(f, level);
};

export function createFarewells(level: LevelPlan, startX: number): Farewells {
  const list = (level.farewells ?? []).filter((f) => endOf(f, level) > startX).map((f) => make(f, level));
  const out: Farewells = {
    debris: [],
    step(w, dt) {
      for (const f of list) if (!f.done) f.step(w, dt);
      for (const d of out.debris) {
        d.slow -= dt;
        d.vy = Math.min(460, d.vy + (d.slow > 0 ? 26 : 420) * dt);
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.turn += d.spin * dt;
      }
      out.debris = out.debris.filter((d) => d.y < level.ground + 420);
    },
    held: () => list.some((f) => !f.done && f.held?.()),
    reach: (b) => list.some((f) => !f.done && f.reach?.(b)),
    spot: () => list.map((f) => (f.done ? null : f.spot?.() ?? null)).find((q) => q) ?? null,
    grab(w) {
      const f = list.find((q) => !q.done && q.reach?.(w.gary.body));
      f?.grab?.(w);
      return !!f;
    },
    leave: (w) => list.every((f) => f.leave?.(w) ?? true),
  };
  return out;
}
