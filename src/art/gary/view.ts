import { clamp, type G } from "@/core/draw";
import { createClay } from "@/core/clay";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import { createActor, type GaryState } from "@/art/gary/actor";
import { sculpt, type Figure } from "@/art/gary/body";
import { drawPod, type PodLook } from "@/art/pod";

/** Gary en la pantalla: la cápsula a la espalda, la estela de la rodada y él. */

/** De la espalda al centro de la cápsula, y cuánto la despega del piso. */
export const PACK = { back: 14, lift: 3 };

const SIZE = { w: 76, h: 72 };
const FEET = { x: 34, y: 56 };
/** La estela: cada cuánto deja una copia y cuánto dura. Mientras se ve, no lo pueden lastimar. */
const GHOST = { every: 0.05, life: 0.18, alpha: 0.3, max: 5 };
/** Parado, para empezar. */
const STILL: GaryState = { dir: 1, vx: 0, vy: 0, grounded: true, loaded: false, low: false, roll: -1, stride: 0, sinceHurt: 99, reaching: false, down: -1, squash: 0, aiming: false, angle: 0, muzzle: { x: 16, y: -17 }, weapon: "pistol", kick: 0, tint: "plain", charge: 0, scarf: [] };
type Ghost = { img: HTMLCanvasElement; x: number; y: number; dir: 1 | -1; age: number };

export type GaryShot = {
  state: GaryState;
  /** Dónde está la cámara: deja la estela quieta en el mundo. */
  cam: { x: number; y: number };
  /** Cuánta luz le llega, de 0 a 1. Lo oscurece parejo. */
  level: number;
  /** Medio transparente. */
  faint: boolean;
};
/** En los dos, `x` es el centro e `y`, el piso, en pantalla. */
export type GaryView = {
  /** Mueve el cuerpo y dibuja lo que va detrás: la cápsula, si la lleva. Va antes de la oscuridad. */
  drawPack: (g: G, x: number, y: number, t: number, dt: number, state: GaryState, pod: PodLook | null) => void;
  /** Él. Va después de la oscuridad, para que la trama de la luz no lo raye. */
  drawBody: (g: G, x: number, y: number, dt: number, shot: GaryShot) => void;
};

/** Lo más oscuro que se pone, y el color de la sombra. */
const GLOOM = { most: 0.62, ink: PAL.hullVoid };

export function createGaryView(): GaryView {
  const clay = createClay(SIZE.w, SIZE.h, FEET);
  const actor = createActor();
  const ghosts: Ghost[] = [];
  let sinceGhost = 9;
  let figure: Figure = actor.step(STILL, 0, 0);

  const place = (g: G, img: HTMLCanvasElement, x: number, y: number, dir: 1 | -1) => {
    if (dir > 0) return void g.drawImage(img, x - FEET.x, y - FEET.y);
    g.save();
    g.translate(x, y);
    g.scale(-1, 1);
    g.drawImage(img, -FEET.x, -FEET.y);
    g.restore();
  };

  function leave(img: HTMLCanvasElement, x: number, y: number, dir: 1 | -1) {
    const old = ghosts.length >= GHOST.max ? ghosts.shift()!.img : keptCanvas(SIZE.w, SIZE.h);
    const own = old.getContext("2d")!;
    own.globalCompositeOperation = "copy";
    own.drawImage(img, 0, 0);
    own.globalCompositeOperation = "source-in";
    own.fillStyle = PAL.line;
    own.fillRect(0, 0, SIZE.w, SIZE.h);
    ghosts.push({ img: old, x, y, dir, age: 0 });
  }

  return {
    drawPack(g, x, y, t, dt, state, pod) {
      figure = actor.step(state, t, dt);
      // la cápsula sube y baja con cada paso
      if (pod) drawPod(g, x - state.dir * PACK.back, y - PACK.lift + clamp(Math.round(figure.pose.hip.y + 11.6), -1, PACK.lift), t, pod);
    },
    drawBody(g, x, y, dt, { state, cam, level, faint }) {
      const rolling = state.roll >= 0;
      const hop = rolling && !state.loaded ? Math.round(Math.sin(state.roll * Math.PI) * 2) : 0;
      sculpt(clay, state.dir, figure);
      const img = clay.finish();
      for (const q of ghosts) q.age += dt;
      while (ghosts.length && ghosts[0].age > GHOST.life) ghosts.shift();
      for (const q of ghosts) {
        g.globalAlpha = GHOST.alpha * (1 - q.age / GHOST.life);
        place(g, q.img, q.x - cam.x, q.y - cam.y, q.dir);
      }
      g.globalAlpha = 1;
      sinceGhost += dt;
      if (rolling && sinceGhost > GHOST.every) {
        sinceGhost = 0;
        leave(img, x + cam.x, y - hop + cam.y, state.dir);
      }
      // de a pasos: la luz de un fuego titila y él no tiene por qué
      const gloom = Math.round(clamp(1 - level, 0, 1) * 10) / 10;
      if (gloom > 0) {
        const own = img.getContext("2d")!;
        own.globalCompositeOperation = "source-atop";
        own.globalAlpha = gloom * GLOOM.most;
        own.fillStyle = GLOOM.ink;
        own.fillRect(0, 0, SIZE.w, SIZE.h);
        own.globalAlpha = 1;
        own.globalCompositeOperation = "source-over";
      }
      g.globalAlpha = faint ? 0.35 : 1;
      place(g, img, x, y - hop, state.dir);
      g.globalAlpha = 1;
    },
  };
}
