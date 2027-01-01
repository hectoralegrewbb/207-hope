import type { World } from "@/game/world";
import type { Arena, LevelPlan, Spawn } from "@/levels/types";

/** Quién aparece y cuándo: lee los disparadores y las emboscadas del nivel. No sabe cómo pelea cada uno. */

export type Director = {
  step: (w: World, dt: number) => void;
  /** La emboscada en curso. */
  arena: () => Arena | null;
  /** Ya entraron todos los que tenían que entrar. */
  spent: () => boolean;
  /** Deja como ya pasado todo lo que está antes de `x`, para empezar desde un punto de control. */
  skipTo: (x: number) => void;
};

/** Los de las emboscadas entran desde afuera de la pantalla, sea del ancho que sea. */
const OUTSIDE = 18;
/** Cuenta para la emboscada el que está a esta distancia de sus límites: los que quedaron peleando lejos, no. */
const AROUND = 70;
/** Si en tantos segundos no cae nadie, sigue igual: que nunca quede trabada. */
const PATIENCE = 22;

export function createDirector(plan: LevelPlan): Director {
  const triggers = [...plan.triggers].sort((a, b) => a.at - b.at);
  let next = 0;
  const done = new Set<string>();
  let arena: Arena | null = null;
  let wave = 0;
  let least = Infinity;
  let waited = 0;
  /** Segundos desde la última oleada. */
  let since = 0;

  const fromOutside = (w: World, s: Spawn): Spawn => {
    const middle = (arena!.from + arena!.to) / 2;
    // el custodio baja del techo, en el medio; la tuneladora ya viene de lejos
    if (s.sky || s.kind === "keeper" || s.kind === "borer") return s;
    return { ...s, x: s.x > middle ? Math.max(s.x, w.view.x + w.view.w + OUTSIDE) : Math.min(s.x, w.view.x - OUTSIDE) };
  };
  const release = (w: World) => {
    arena = null;
    w.bounds = { from: 0, to: plan.w };
  };

  function stepTriggers(w: World) {
    while (next < triggers.length && triggers[next].at <= w.gary.body.x) {
      // entran por el borde de la pantalla, no adelante de la nariz
      const { foes, here } = triggers[next++];
      for (const s of foes) w.spawn(here || s.sky ? s : { ...s, x: Math.max(s.x, w.view.x + w.view.w + OUTSIDE) });
    }
  }

  function begin(w: World, a: Arena) {
    arena = a;
    wave = 0;
    since = 0;
    least = Infinity;
    w.bounds = { from: a.from, to: a.to };
    if (a.quiet) return;
    w.say(a.boss ? "bossIn" : "ambush");
    w.audio.alarm();
  }

  /** Cuántos quedan, o 0 si hace mucho que no cae ninguno. */
  function remaining(w: World, a: Arena, dt: number): number {
    const alive = w.foes.filter((f) => !f.gone && f.kind !== "beacon" && !f.asleep && (f.boss || (f.body.x > a.from - AROUND && f.body.x < a.to + AROUND))).length;
    if (alive < least || w.foes.some((f) => f.boss)) { least = alive; waited = 0; }
    waited += dt;
    return waited > PATIENCE ? 0 : alive;
  }

  return {
    arena: () => arena,
    spent: () => !arena || wave >= arena.waves.length,
    skipTo(x) {
      while (next < triggers.length && triggers[next].at <= x) next++;
      for (const a of plan.arenas) if (a.at <= x) done.add(a.id);
    },
    step(w, dt) {
      // con la zona libre ya no entra nadie más
      if (w.front.clear >= 0) return release(w);
      if (!arena) {
        stepTriggers(w);
        const found = plan.arenas.find((a) => !done.has(a.id) && (a.plug ? w.machines.sockets.some((q) => q.plan.id === a.plug && q.plugged) : w.gary.body.x >= a.at));
        if (!found) return;
        begin(w, found);
      }
      const a = arena!;
      const alive = remaining(w, a, dt);
      const now = a.waves[wave];
      since += dt;
      if (now) {
        if (alive > now.left || since < (now.wait ?? 0)) return;
        now.foes.forEach((s) => w.spawn(fromOutside(w, s)));
        wave++;
        since = 0;
        least = Infinity;
        return;
      }
      // el montacargas no suelta a nadie antes de llegar
      if (alive > 0 || (w.lift && !w.lift.arrived) || (a.plug && !w.machines.sockets.some((q) => q.plan.id === a.plug && q.done))) return;
      done.add(a.id);
      release(w);
      if (a.opens) w.machines.open(a.opens);
      if (w.ride && w.ride.wreck >= 0) return;
      w.say("go");
      w.audio.clear();
    },
  };
}
