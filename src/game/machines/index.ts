import { slide, type Body, type Land } from "@/game/body";
import { createGate, setGate, stepGate, type Gate } from "@/game/machines/gate";
import { createLaser, stepLaser, type Laser } from "@/game/machines/laser";
import { createPress, stepPress, type Press } from "@/game/machines/press";
import { createSocket, stepSocket, type Socket } from "@/game/machines/socket";
import type { World } from "@/game/world";
import type { BeltPlan, ConsolePlan, MachinesPlan } from "@/levels/types";

/** Las máquinas de un nivel: cintas, prensas, láseres, compuertas, consolas y tomas. Sin ninguna, no hace nada. */

type Console = { plan: ConsolePlan; used: boolean };
export type Machines = {
  belts: BeltPlan[];
  presses: Press[];
  lasers: Laser[];
  gates: Gate[];
  consoles: Console[];
  sockets: Socket[];
  gate: (id: string) => Gate | undefined;
  open: (id: string) => void;
  /** Deja como ya usado todo lo que quedó antes de `x`, para empezar desde un refugio. */
  skipTo: (x: number) => void;
  /** La consola sin usar a la que se llega con la mano, y usarla. */
  near: (b: Body) => Console | null;
  use: (w: World) => boolean;
  /** La toma sin cargar que queda a mano. */
  socketBy: (b: Body) => Socket | null;
  /** Entre `a` y `b` hay una prensa por caer o un láser prendido: lo miran los compañeros antes de pasar. */
  risky: (a: number, b: number) => boolean;
  step: (w: World, dt: number) => void;
};

const REACH = { x: 18, y: 24 };
const SOCKET_REACH = 26;
/** Lo que tiene que faltar para que un láser se prenda, para animarse a pasar. */
const LASER_CARE = 0.75;

export function createMachines(plan: MachinesPlan = {}, land: Land): Machines {
  const belts = plan.belts ?? [];
  const presses = (plan.presses ?? []).map((p) => createPress(p, land));
  const lasers = (plan.lasers ?? []).map(createLaser);
  const gates = (plan.gates ?? []).map((g) => createGate(g, land));
  const consoles: Console[] = (plan.consoles ?? []).map((c) => ({ plan: c, used: false }));
  const sockets = (plan.sockets ?? []).map(createSocket);

  /** Lo que está apoyado en una cinta se va con ella. */
  function carry(b: Body, dt: number) {
    if (!b.grounded) return;
    const belt = belts.find((q) => Math.abs(b.y - q.y) < 1.5 && b.x > q.x && b.x < q.x + q.w);
    if (belt) slide(b, land, belt.speed * dt);
  }

  const out: Machines = {
    belts, presses, lasers, gates, consoles, sockets,
    socketBy: (b) => sockets.find((s) => Math.abs(s.plan.x - b.x) < SOCKET_REACH && Math.abs(s.plan.y - b.y) < REACH.y) ?? null,
    gate: (id) => gates.find((g) => g.plan.id === id),
    open: (id) => { const g = out.gate(id); if (g) g.goal = 1; },
    skipTo(x) {
      for (const g of gates) if (g.plan.x < x) setGate(g, 1);
      for (const c of consoles) if (c.plan.x < x) { c.used = true; const g = out.gate(c.plan.opens); if (g) setGate(g, 1); }
      for (const s of sockets) if (s.plan.x < x) { s.done = true; s.charge = 1; const g = s.plan.opens && out.gate(s.plan.opens); if (g) setGate(g, 1); }
    },
    near: (b) => consoles.find((c) => !c.used && Math.abs(c.plan.x - b.x) < REACH.x && Math.abs(c.plan.y - b.y) < REACH.y) ?? null,
    use(w) {
      const c = out.near(w.gary.body);
      if (!c) return false;
      c.used = true;
      out.open(c.plan.opens);
      w.audio.console();
      w.effects.fx.flash(c.plan.x, c.plan.y - 18, 70, 0.4, "spark");
      return true;
    },
    risky(a, b) {
      const [from, to] = [Math.min(a, b), Math.max(a, b)];
      return presses.some((p) => p.risky && p.rect.x < to && p.rect.x + p.rect.w > from) || lasers.some((l) => l.plan.x > from && l.plan.x < to && (l.state !== "off" || l.plan.off - l.clock < LASER_CARE));
    },
    step(w, dt) {
      for (const p of presses) stepPress(p, w, dt);
      for (const l of lasers) stepLaser(l, w, dt);
      for (const g of gates) stepGate(g, w, dt);
      for (const s of sockets) stepSocket(s, w, dt);
      if (!belts.length) return;
      for (const b of [w.gary.body, w.capsule.body, ...w.squad.list.map((m) => m.body), ...w.foes.map((f) => f.body), ...w.items.list.map((i) => i.body), ...w.items.rounds.map((r) => r.body)]) carry(b, dt);
    },
  };
  return out;
}
