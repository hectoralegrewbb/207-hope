import type { World } from "@/game/world";
import type { Arena, LevelPlan, Spawn } from "@/levels/types";

/** Quién aparece y cuándo: lee los disparadores y las emboscadas del nivel. No sabe cómo pelea cada uno. */

export type Director = {
  step: (w: World) => void;
  /** La emboscada en curso. */
  arena: () => Arena | null;
  /** Deja como ya pasado todo lo que está antes de `x`, para empezar desde un punto de control. */
  skipTo: (x: number) => void;
};

/** Los de las emboscadas entran desde afuera de la pantalla, sea del ancho que sea. */
const OUTSIDE = 18;

export function createDirector(plan: LevelPlan): Director {
  const triggers = [...plan.triggers].sort((a, b) => a.at - b.at);
  let next = 0;
  const done = new Set<string>();
  let arena: Arena | null = null;
  let wave = 0;

  const fromOutside = (w: World, s: Spawn): Spawn => {
    const middle = (arena!.from + arena!.to) / 2;
    return { ...s, x: s.x > middle ? Math.max(s.x, w.view.x + w.view.w + OUTSIDE) : Math.min(s.x, w.view.x - OUTSIDE) };
  };

  return {
    arena: () => arena,
    skipTo(x) {
      while (next < triggers.length && triggers[next].at <= x) next++;
      for (const a of plan.arenas) if (a.at <= x) done.add(a.id);
    },
    step(w) {
      const { x } = w.gary.body;
      while (next < triggers.length && triggers[next].at <= x) {
        // entran por el borde de la pantalla, no adelante de la nariz
        for (const s of triggers[next].foes) w.spawn({ ...s, x: Math.max(s.x, w.view.x + w.view.w + OUTSIDE) });
        next++;
      }
      if (!arena) {
        const found = plan.arenas.find((a) => !done.has(a.id) && x >= a.at);
        if (!found) return;
        arena = found;
        wave = 0;
        w.bounds = { from: arena.from, to: arena.to };
        w.say(arena.boss ? "bossIn" : "ambush");
        w.audio.alarm();
      }
      const alive = w.foes.filter((f) => !f.gone).length;
      const now = arena.waves[wave];
      if (now) {
        if (alive > now.left) return;
        now.foes.forEach((s) => w.spawn(fromOutside(w, s)));
        wave++;
        return;
      }
      if (alive > 0) return;
      done.add(arena.id);
      arena = null;
      w.bounds = { from: 0, to: plan.w };
      w.say("go");
      w.audio.clear();
    },
  };
}
