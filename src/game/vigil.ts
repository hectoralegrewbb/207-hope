import { chase, clamp, rand } from "@/core/draw";
import { PAL } from "@/core/palette";
import { MAX_LIGHT } from "@/game/capsule";
import type { Loss, World } from "@/game/world";
import type { LevelPlan, RobotKind, Spawn } from "@/levels/types";

/**
 * Lo que solo pasa en el último nivel: lo que Gary deja, lo que se lleva y hasta dónde llega. `bring`: la lleva. `rest`: la
 * deja. `pick`: levanta la otra. `run`: vuelve, con todos atrás. `stand`: hasta acá. `end`: se terminó.
 */
export type Phase = "bring" | "rest" | "pick" | "run" | "stand" | "end";
export type Vigil = {
  phase: Phase;
  clock: number;
  /** La luz de la que quedó en su base, de 0 a 1; -1 si todavía no está. */
  kept: number;
  /** Cuánto se ve el tablero: al final ya no importa. */
  hud: number;
  held: () => boolean;
  /** La apoya en la base. Devuelve si era ahí. */
  settle: (w: World) => boolean;
  /** Lo que en otro nivel sería perder. Devuelve si acá es otra cosa. */
  fall: (why: Loss) => boolean;
  /** Ya lleva la otra. */
  swapped: () => boolean;
  step: (w: World, dt: number) => void;
};

const REACH = 24;
const REST = { down: 0.6, up: 5.2, over: 6, dim: 0.2, hearts: [1.1, 2.5, 4.2] };
/** Los que persiguen ven la luz: cada tanto se acuerdan. */
const STIR = 1.4;
/** Al principio vienen de a poco. Después, cada vez más seguido, y al final caen también las bombas. */
const STAND = { every: [4.6, 1.7], over: 62, most: 9, barrage: 34, last: 92, fade: [14, 26] };
const KINDS: RobotKind[] = ["guard", "guard", "mine", "drone", "crawler", "guard", "shield", "mine", "drone", "hunter", "guard", "crawler", "shield", "guard", "mine", "mine"];
const END = 3.6;

/** `turned`: se sigue desde la vuelta. */
export function createVigil(plan: LevelPlan, turned: boolean): Vigil {
  const { base, shell, gate, turn, stand, back } = plan.vigil!;
  const coming = [...back].sort((a, b) => b.at - a.at);
  let next = 0;
  let stir = 0;
  let wave = 0;
  let sent = 0;

  const go = (phase: Phase) => { v.phase = phase; v.clock = 0; };
  /** Entran por el borde de la pantalla que les toque. */
  const enter = (w: World, s: Spawn) => {
    const f = w.spawn(s.sky ? s : { ...s, x: s.x < w.gary.body.x ? Math.min(s.x, w.view.x - 18) : Math.max(s.x, w.view.x + w.view.w + 18), dir: s.x < w.gary.body.x ? 1 : -1 });
    f.stir?.();
  };
  function offer(w: World) {
    const { capsule } = w;
    Object.assign(capsule.body, { x: shell, y: plan.ground, vx: 0, vy: 0, grounded: true });
    Object.assign(capsule, { state: "waiting", light: MAX_LIGHT, sinceHit: 99, tug: 0 });
  }

  function rest(w: World, dt: number) {
    const was = v.clock - dt;
    for (const at of REST.hearts) if (was < at && v.clock >= at) w.audio.heart(1);
    w.gary.reaching = v.clock > REST.down && v.clock < REST.up;
    w.gary.dir = base > w.gary.body.x ? 1 : -1;
    v.kept = chase(v.kept, REST.dim, 0.55, dt);
    v.hud = chase(v.hud, 0, 3, dt);
    if (v.clock < REST.over) return;
    go("pick");
    offer(w);
    w.tip = { id: "shell", age: 0 };
    w.effects.fx.flash(shell, plan.ground - 14, 80, 0.4, "ember");
    w.audio.lamp(true);
  }

  function run(w: World, dt: number) {
    v.hud = chase(v.hud, 1, 2.5, dt);
    const { x } = w.gary.body;
    const door = w.machines.gate(gate);
    if (door && door.goal === 1 && x < turn - 34) { door.goal = 0; w.audio.gate(); }
    while (next < coming.length && coming[next].at >= x) for (const s of coming[next++].foes) enter(w, s);
    stir -= dt;
    if (stir <= 0) { stir = STIR; for (const f of w.foes) if (Math.abs(f.body.x - x) < 260) f.stir?.(); }
    if (x > stand.to - 60 || w.director.arena()) return;
    go("stand");
    w.bounds = { from: stand.from, to: stand.to };
    w.audio.hush();
  }

  function last(w: World, dt: number) {
    w.bounds = { from: stand.from, to: stand.to };
    const k = clamp(v.clock / STAND.over, 0, 1);
    v.hud = 1 - clamp((v.clock - STAND.fade[0]) / (STAND.fade[1] - STAND.fade[0]), 0, 1);
    wave -= dt;
    stir -= dt;
    if (stir <= 0) { stir = STIR; for (const f of w.foes) f.stir?.(); }
    if (wave <= 0 && w.foes.length < STAND.most) {
      wave = STAND.every[0] + (STAND.every[1] - STAND.every[0]) * k;
      for (let i = 0; i < (k > 0.4 ? 2 : 1); i++) {
        const kind = KINDS[sent++ % KINDS.length];
        const x = stand.from + 30 + rand(sent * 7.3) * (stand.to - stand.from - 60);
        const walks = kind === "guard" || kind === "crawler" || kind === "shield";
        enter(w, { kind, x: walks ? x : sent % 2 ? stand.from - 30 : stand.to + 30, y: plan.ground - (kind === "drone" || kind === "hunter" ? 96 : 0), sky: walks && sent % 3 !== 0 });
      }
    }
    // nadie aguanta para siempre
    if (v.clock > STAND.last) { w.effects.boom(w.gary.body.x, w.gary.body.y - 12, "big"); w.audio.blast(true); w.gary.health = 0; w.gary.down = 0; v.fall("gary"); }
  }

  const v: Vigil = {
    phase: turned ? "run" : "bring", clock: 0, kept: turned ? REST.dim : -1, hud: 1,
    held: () => v.phase === "rest" || v.phase === "end",
    swapped: () => v.phase !== "bring" && v.phase !== "rest",
    settle(w) {
      const { gary, capsule } = w;
      if (v.phase !== "bring" || !gary.loaded || !gary.body.grounded || Math.abs(gary.body.x - base) > REACH) return false;
      gary.loaded = false;
      gary.squash = 1;
      gary.body.x = base - 17;
      gary.body.vx = 0;
      capsule.state = "none";
      Object.assign(capsule.body, { x: -999, y: -999 });
      v.kept = 1;
      w.tip = null;
      go("rest");
      w.shots.clear();
      w.foes.forEach((f) => { f.gone = true; });
      w.audio.setDown();
      w.effects.fx.burst(base, plan.ground - 14, PAL.emberLight, 14, 50, 10);
      return true;
    },
    fall(why) {
      if (v.phase === "end") return true;
      if (v.phase !== "stand") return false;
      // lo demás ya no es perder: no hay nada adentro
      if (why === "gary") go("end");
      return true;
    },
    step(w, dt) {
      v.clock += dt;
      if (v.phase === "rest") rest(w, dt);
      else if (v.phase === "pick") {
        v.hud = chase(v.hud, 1, 2.5, dt);
        w.bounds = { from: turn + 14, to: plan.w };
        if (!w.gary.loaded) return;
        go("run");
        w.bounds = { from: 0, to: plan.w };
        w.alarm = 0;
        w.say("lure");
        w.audio.alarm();
        w.rest(plan.checkpoints.findIndex((c) => c.back));
      } else if (v.phase === "run") run(w, dt);
      else if (v.phase === "stand") last(w, dt);
      else if (v.phase === "end") {
        v.hud = 0;
        w.shots.clear();
        if (v.clock > END && w.won < 0) w.won = 0;
      }
    },
  };
  return v;
}
/** Cada cuánto caen bombas mientras aguanta, o 0. */
export const bombsOf = (v: Vigil) => (v.phase === "stand" && v.clock > STAND.barrage ? Math.max(0.42, 1.5 - (v.clock - STAND.barrage) * 0.024) : 0);
