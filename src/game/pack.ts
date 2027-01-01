import { PAL } from "@/core/palette";
import { PACK } from "@/art/gary/view";
import { TRICKLE } from "@/game/arsenal";
import { floorAt, midY } from "@/game/body";
import { mendGary } from "@/game/gary";
import type { World } from "@/game/world";

/** Gary y la cápsula: cargarla, apoyarla, y lo que ella le da mientras están juntos. */

/** Hasta un cajón más arriba o más abajo: la alcanza igual. */
const PICK_REACH = { x: 21, y: 22 };
const NEAR = 46;

export type Pack = {
  /** La levanta si está al lado. */
  lift: () => void;
  setDown: () => void;
  /** A cuestas, la cápsula va adonde va su espalda. */
  sync: () => void;
  /** La tiene encima, o está al lado. */
  near: () => boolean;
  /** Lo que le da: a cuestas, unas pocas balas; cerca, salud. */
  share: (dt: number) => void;
};

/** La tiene a mano para levantarla. */
export const canReach = (w: World) => Math.abs(w.capsule.body.x - w.gary.body.x) < PICK_REACH.x && Math.abs(w.capsule.body.y - w.gary.body.y) < PICK_REACH.y;

export function createPack(w: World): Pack {
  const { gary, capsule, land, effects, audio } = w;
  let trickle = 0;

  function sync() {
    if (capsule.state !== "carried") return;
    Object.assign(capsule.body, { x: gary.body.x - gary.dir * PACK.back, y: gary.body.y - PACK.lift, vx: 0, vy: 0, grounded: false });
  }
  const near = () => gary.loaded || (capsule.state === "placed" && Math.abs(capsule.body.x - gary.body.x) < NEAR && Math.abs(capsule.body.y - gary.body.y) < NEAR);

  return {
    sync, near,
    lift() {
      const { body } = gary;
      if (!canReach(w) || (capsule.state !== "waiting" && capsule.state !== "placed") || gary.roll > 0) return;
      const first = capsule.state === "waiting";
      capsule.state = "carried";
      capsule.tug = 0;
      gary.loaded = true;
      gary.weapon = "pistol";
      gary.rifleOut = 0;
      gary.squash = 1;
      audio.lift();
      effects.fx.flash(body.x, body.y - 16, 110, 0.5, "ember");
      if (first) {
        effects.fx.burst(body.x, body.y - 16, PAL.emberLight, 24, 90, 10);
        w.found();
      }
      sync();
    },
    setDown() {
      if (!gary.loaded) return;
      gary.loaded = false;
      gary.squash = 1;
      capsule.state = "placed";
      const { body } = gary;
      // atrás suyo; si no entra, donde haya lugar
      const fits = (x: number) => !land.blocks.some((r) => x + 9 > r.x && x - 9 < r.x + r.w && body.y - 1 > r.y && body.y - 31 < r.y + r.h);
      // y que quede apoyada: recién saltado un hueco, atrás suyo está el hueco
      const firm = (x: number) => !body.grounded || floorAt(land, x, body.y);
      const spots = [-gary.dir * PACK.back, 0, gary.dir * PACK.back].map((k) => body.x + k).filter(fits);
      // si hay una toma a mano, va derecho ahí
      const socket = w.machines.socketBy(body);
      const x = socket ? socket.plan.x : spots.find(firm) ?? spots[0] ?? body.x;
      Object.assign(capsule.body, { x, y: body.y - 1, vx: socket ? 0 : body.vx * 0.3, vy: Math.max(0, body.vy * 0.4), grounded: false, drop: 0 });
      audio.setDown();
    },
    share(dt) {
      trickle = gary.loaded && capsule.light > 0 && gary.ammo < TRICKLE.upTo ? trickle + dt : 0;
      if (trickle >= TRICKLE.every) {
        trickle = 0;
        gary.ammo++;
        if (gary.ammo === TRICKLE.upTo) audio.charged();
      }
      if (!mendGary(gary, near(), dt)) return;
      audio.mend();
      effects.fx.burst(gary.body.x, midY(gary.body), PAL.emberLight, 8, 40, -40);
    },
  };
}
