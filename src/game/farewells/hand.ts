import type { Farewell, FarewellMaker } from "@/game/farewells";
import type { World } from "@/game/world";

/**
 * La tercera. Se corta la pasarela y queda colgada del borde. Gary la puede agarrar de la mano, como a todos los que levantó
 * hasta ahora. Esta vez no alcanza.
 */

/** De las manos a los pies. */
const HANG = 29;
/** Lo que se la espera, cuánto aguanta sola, cuánto la sostiene él y cuánto se queda ahí después. */
const TIME = { cross: 1.8, alone: 7.5, grab: 2.1, after: 1.5 };
const REACH = 26;
const DEPTH = 360;
/** Cruza pegada a él, y mientras está colgada Gary no se aleja más que esto. */
const HEEL = 30;
const STAY = 88;

export const createHand: FarewellMaker<"hand"> = (plan, level): Farewell => {
  let phase: "wait" | "cross" | "hang" | "grab" | "slip" = "wait";
  let clock = 0;
  let held = false;
  const edge = plan.to;
  const go = (next: typeof phase) => { phase = next; clock = 0; };

  function snap(w: World) {
    const { ledges } = w.land;
    const i = ledges.findIndex((l) => l.x === plan.from);
    if (i >= 0) ledges.splice(i, 1);
    w.farewells.debris.push({ x: (plan.from + plan.to) / 2, y: level.ground, w: plan.to - plan.from, made: "grate", vx: 6, vy: 20, turn: 0, spin: 0.9, slow: 0 });
    w.effects.sparks(plan.from, level.ground, 0, 12, "#ffd25e", 150);
    w.effects.sparks(plan.to, level.ground, 0, 12, "#ffd25e", 150);
    w.effects.fx.shake(0.5);
    w.audio.clang();
    w.audio.crate();
    w.audio.duck(0.85, 7);
    w.focus = { x: edge - 10, left: TIME.alone };
    w.bounds = { from: 0, to: edge + STAY };
  }

  function slip(w: World) {
    const m = w.squad.who(plan.look);
    go("slip");
    w.audio.slip();
    w.focus = { x: edge - 10, left: TIME.after };
    w.bounds = { from: 0, to: level.w };
    if (!m) return;
    m.duty = { x: m.body.x, pose: "fall", dir: 1 };
    Object.assign(m.body, { vx: -6, vy: 10 });
    w.effects.dust(edge, level.ground, -1, 5);
  }

  const own: Farewell = {
    done: false,
    held: () => phase === "grab" || (phase === "slip" && held && clock < TIME.after),
    spot: () => (phase === "hang" ? { x: edge - 2, y: level.ground } : null),
    reach: (b) => phase === "hang" && Math.abs(b.x - (edge + 8)) < REACH && Math.abs(b.y - level.ground) < 12,
    grab(w) {
      go("grab");
      held = true;
      const { gary } = w;
      Object.assign(gary.body, { x: edge + 10, vx: 0, vy: 0 });
      Object.assign(gary, { dir: -1, reaching: true, squash: 1, roll: 0, safe: TIME.grab + TIME.after + 0.6 });
      w.audio.help();
    },
    step(w, dt) {
      const m = w.squad.who(plan.look);
      clock += dt;
      if (phase === "wait") {
        const { body } = w.gary;
        if (!m) { own.done = body.x > edge; return; }
        if (body.x < plan.from - HEEL) return;
        // desde que él pisa la pasarela, viene pegada
        if (!m.duty) {
          w.squad.rouse(m);
          if (m.body.x < w.view.x - 20) Object.assign(m.body, { x: Math.min(w.view.x - 10, plan.from - 20), y: level.ground });
        }
        m.duty = { x: Math.min(body.x - HEEL, edge - 13), pose: "stand", dir: 1 };
        if (body.x < edge + 12 || !body.grounded) return;
        go("cross");
        m.duty = { x: edge - 13, pose: "stand", dir: 1 };
        return;
      }
      if (!m) { w.gary.reaching = false; own.done = true; return; }
      if (phase === "cross") {
        // los demás pasan antes que ella
        const late = w.squad.list.filter((q) => q !== m && !q.gone && !q.lost && q.body.x < edge + 8);
        if (Math.abs(m.body.x - (edge - 13)) > 5 && clock < TIME.cross) return;
        for (const q of late) { w.squad.rouse(q); Object.assign(q.body, { x: edge + 34, y: level.ground }); }
        snap(w);
        go("hang");
        w.squad.least = edge + 14;
        m.duty = { x: edge - 4, pose: "hang", dir: 1, led: true };
        m.dir = 1;
        Object.assign(m.body, { x: edge - 4, y: level.ground + HANG, vx: 0, vy: 0, grounded: false });
      } else if (phase === "hang") {
        if (Math.floor(clock * 2) !== Math.floor((clock - dt) * 2)) w.effects.dust(edge, level.ground + 3, -1, 1);
        if (clock > TIME.alone || w.gary.body.x > edge + 190) slip(w);
      } else if (phase === "grab") {
        // la sube un poco, y se le va
        const up = Math.min(5, clock * 5);
        m.body.y = level.ground + HANG - up + (clock > 1.1 ? Math.sin(clock * 46) * 0.8 + (clock - 1.1) * 4 : 0);
        if (clock > 1.1) w.effects.fx.shake(0.02);
        if (clock > TIME.grab) slip(w);
      } else {
        if (w.gary.reaching && clock > TIME.after) w.gary.reaching = false;
        if (m.body.y < level.ground + DEPTH || w.gary.reaching) return;
        m.gone = m.lost = true;
        own.done = true;
      }
    },
  };
  return own;
};
