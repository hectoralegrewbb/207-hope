import type { Farewell, FarewellMaker } from "@/game/farewells";

/**
 * El último. La de escape se suelta desde afuera: alguien se tiene que quedar en la consola. Cuando Gary entra con la cápsula,
 * él cierra, se despide y se da vuelta.
 */

/** Desde que Gary entra: cierra, lo mira, pelea y la suelta. */
const TIME = { shut: 0.5, salute: 1, turn: 2.5, off: 4.6, end: 5.5 };

export const createLaunch: FarewellMaker<"launch"> = (plan, level): Farewell => {
  let clock = -1;
  let nextRobot = 0;
  let off = false;

  const own: Farewell = {
    done: false,
    held: () => clock >= 0,
    step(w, dt) {
      const m = w.squad.who(plan.look);
      const hatch = w.machines.gate("bote");
      if (clock < 0) {
        // terminada la pelea, va solo a la consola y espera
        if (!m || !hatch?.goal || w.director.arena()) return;
        if (m.duty) return;
        w.squad.rouse(m);
        m.duty = { x: plan.console, pose: "type", dir: 1 };
        return;
      }
      const was = clock;
      clock += dt;
      const reached = (at: number) => was < at && clock >= at;
      if (reached(TIME.shut) && hatch) { hatch.speed = 2.4; hatch.goal = 0; }
      if (m && reached(TIME.salute)) m.duty = { x: m.body.x, pose: "salute", dir: 1 };
      if (clock > TIME.salute && (nextRobot -= dt) <= 0 && clock < TIME.off) {
        nextRobot = 0.5;
        w.spawn({ kind: "guard", x: w.view.x - 18 - Math.random() * 30, y: level.ground, dir: 1 });
      }
      if (m && reached(TIME.turn)) {
        m.duty = null;
        m.doomed = true;
        m.post = plan.console - 14;
        m.safe = 3;
        m.dir = -1;
      }
      if (reached(TIME.off)) {
        off = true;
        w.audio.launch();
        w.effects.fx.shake(1);
        w.effects.fx.flash(plan.pod, level.ground - 20, 220, 0.9, "gold", 1);
        w.effects.boom(plan.pod, level.ground - 8, "big");
      }
      if (clock > TIME.off) w.launched += dt;
    },
    leave(w) {
      if (clock < 0) {
        clock = 0;
        w.boarded = true;
        w.gary.safe = 99;
        w.focus = { x: (plan.console + plan.pod) / 2, left: 99 };
        w.audio.gate();
      }
      return off && clock > TIME.end;
    },
  };
  return own;
};
