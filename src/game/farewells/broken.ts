import type { Debris, Farewell, FarewellMaker } from "@/game/farewells";

/**
 * El primero. Cuida la punta del montacargas. Un rayo lo va a partir: corre hacia los demás y le falta un paso. Esa mitad se
 * inclina, se suelta y se lo lleva.
 */

/** Lo que avisa el rayo, lo que tarda en soltarse, lo que se queda mirando la cámara, y desde cuándo ya no se lo ve. */
const TIME = { warn: 1.05, tilt: 0.75, watch: 3.4 };
const DEPTH = 300;
/** A cuánto del corte llega. */
const SHORT = 13;

export const createBroken: FarewellMaker<"broken"> = (plan, level): Farewell => {
  let clock = -1;
  let piece: Debris | null = null;
  /** Dónde está parado él, desde el medio del pedazo. */
  let stand = 0;

  const own: Farewell = {
    done: false,
    step(w, dt) {
      const m = w.squad.who(plan.look);
      if (clock < 0) {
        if (!w.lift || w.lift.k < plan.at) return;
        clock = 0;
        w.squad.least = plan.cut + 26;
        w.focus = { x: plan.cut - 30, left: TIME.watch };
        if (m) {
          w.squad.rouse(m);
          m.post = plan.cut - 70;
        }
        w.barrage.beam(plan.cut);
        w.audio.alarm();
        return;
      }
      clock += dt;
      // el rayo ya se ve: corre para el lado de los demás
      if (m && !piece && clock > TIME.warn * 0.45) m.duty ??= { x: plan.cut - SHORT, pose: "stand", dir: 1, haste: 1.1 };
      if (!piece && clock >= TIME.warn) {
        const { blocks } = w.land;
        const at = blocks.findIndex((b) => "made" in b && b.made === "lift" && b.x < plan.cut);
        if (at >= 0) blocks.splice(at, 1);
        const long = plan.cut - level.lift!.from;
        piece = { x: plan.cut - long / 2, y: level.ground, w: long, made: "lift", vx: -9, vy: 2, turn: 0, spin: -0.13, slow: TIME.tilt };
        w.farewells.debris.push(piece);
        w.effects.boom(plan.cut + 4, level.ground + 20, "mid");
        w.effects.boom(plan.cut - long * 0.8, level.ground + 8, "big");
        w.effects.fx.shake(1);
        w.effects.fx.hitstop(0.1);
        w.audio.blast(true);
        w.audio.clang();
        if (m) {
          stand = m.body.x - piece.x;
          m.duty = { x: m.body.x, pose: "fall", dir: 1, led: true };
          m.dir = 1;
        }
      }
      if (!piece) return;
      if (piece.slow < 0) piece.spin = -0.5;
      if (!m) { own.done = true; return; }
      // va parado en el pedazo, hasta que lo pierde
      m.body.x = piece.x + Math.cos(piece.turn) * stand;
      m.body.y = piece.y + Math.sin(piece.turn) * stand;
      if (m.body.y < level.ground + DEPTH) return;
      m.gone = m.lost = true;
      own.done = true;
    },
  };
  return own;
};
