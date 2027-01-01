import type { Farewell, FarewellMaker } from "@/game/farewells";
import { gapOf } from "@/game/machines/gate";
import { onDuty } from "@/game/mates";
import type { World } from "@/game/world";

/**
 * El segundo. La compuerta se cierra, él corre y la aguanta con los brazos mientras pasan los demás. Cuando no da más, queda
 * del otro lado: se lo ve pelear hasta que no se lo ve más.
 */

/** Lo que queda abierto mientras la aguanta: entra uno parado. */
const HELD = 31;
/** Segundos que tardaría en cerrarse sola, lo que espera a los demás, lo que aguanta después, y cada cuánto llega un robot. */
const TIME = { shut: 2.6, wait: 5, strain: 1.3, robot: 1.15 };
/** Si en tantos segundos algo no lo dejó llegar, ya está ahí: sin él no se puede pasar. */
const LATE = 7;
/** Cuántos llegan, como mucho, hasta que Gary pasa: si se queda a pelear, en algún momento se terminan. */
const CROWD = 8;
/** Lo que aguanta solo, como mínimo, y lo que se lo mira. */
const STAND = 2.6;
const WATCH = 2.2;

export const createDoor: FarewellMaker<"door"> = (plan, level): Farewell => {
  let phase: "wait" | "closing" | "held" | "shut" = "wait";
  let clock = 0;
  let nextRobot = 0.8;
  let sent = 0;

  function robots(w: World, dt: number, most: number, all = CROWD) {
    if (sent >= all) return;
    const behind = w.foes.filter((f) => !f.gone && f.body.x < w.gary.body.x).length;
    if ((nextRobot -= dt) > 0 || behind >= most) return;
    nextRobot = TIME.robot;
    w.spawn({ kind: sent++ % 3 === 2 ? "shield" : "guard", x: w.view.x - 18, y: level.ground, dir: 1 });
  }

  const own: Farewell = {
    done: false,
    step(w, dt) {
      const gate = w.machines.gate(plan.gate)!;
      const middle = gate.plan.x + gate.plan.w / 2;
      const m = w.squad.who(plan.look);
      const through = w.gary.body.x > middle + 26;
      clock += dt;
      if (phase === "wait") {
        if (w.gary.body.x < plan.at || w.director.arena()) return;
        phase = "closing";
        clock = 0;
        gate.speed = 1 / TIME.shut;
        gate.goal = m ? 0 : HELD / gate.plan.h;
        w.audio.alarm();
        w.audio.gate();
        if (!m) return;
        w.squad.rouse(m);
        m.duty = { x: middle, pose: "hold", dir: -1, haste: 1.75 };
        // si quedó lejos, entra corriendo por el borde
        if (m.body.x < w.view.x - 30) Object.assign(m.body, { x: w.view.x - 10, y: level.ground });
      } else if (phase === "closing") {
        robots(w, dt, 3);
        if (m && clock > LATE && Math.abs(m.body.x - middle) > 24) Object.assign(m.body, { x: middle - 20, y: level.ground, vx: 0, vy: 0 });
        // llega, y si ya había bajado de más la vuelve a levantar
        const there = m && Math.abs(m.body.x - middle) < 24;
        if (there) { gate.goal = HELD / gate.plan.h; gate.speed = gapOf(gate) < HELD ? 0.9 : 1 / TIME.shut; }
        else if (m && gapOf(gate) < 14) gate.goal = gate.open;
        if (Math.abs(gapOf(gate) - HELD) > 0.5 || (m && !onDuty(m))) return;
        phase = "held";
        clock = 0;
        w.effects.fx.shake(0.3);
        w.audio.clang();
        if (!through) w.say("go");
      } else if (phase === "held") {
        robots(w, dt, 5);
        if (!through) clock = 0;
        // mientras aguanta, se lo ve
        else if (m) w.focus = { x: middle, left: WATCH };
        const behind = w.squad.list.filter((q) => q !== m && !q.gone && !q.lost && q.body.x < middle + 12);
        if (!through || (behind.length && clock < TIME.wait) || clock < TIME.strain) return;
        for (const q of behind) { w.squad.rouse(q); q.body.x = middle + 20 + Math.random() * 14; }
        phase = "shut";
        clock = 0;
        gate.speed = 5;
        gate.goal = 0;
        w.squad.least = middle + 22;
        if (!m) return;
        // se corre para el lado de ellos y se da vuelta a pelear
        m.duty = null;
        m.doomed = true;
        m.post = middle - 40;
        m.safe = STAND;
        m.dir = -1;
        m.body.x = middle - 16;
      } else {
        if (m) robots(w, dt, 6, Infinity);
        // lo que quedó atrás deja de existir cuando ya no se ve
        if (w.gary.body.x < middle + 300) return;
        for (const f of w.foes) if (f.body.x < middle) f.gone = true;
        if (m) m.gone = m.lost = true;
        own.done = true;
      }
    },
  };
  return own;
};
