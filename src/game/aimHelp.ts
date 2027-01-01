import { blocked, midY } from "@/game/body";
import { onScreen } from "@/game/foes/foe";
import { muzzleAt } from "@/game/gary";
import type { World } from "@/game/world";

/** Hay un robot justo donde apunta Gary, sin nada en el medio. */

const REACH = 180;

export function foeInLine(w: World): boolean {
  const { body, dir, aim } = w.gary;
  const { x: gunX, y: gunY } = muzzleAt(w.gary);
  return w.foes.some(({ body: f, gone, asleep }) => {
    if (gone || asleep || !onScreen(w, f.x, 0)) return false;
    const dx = f.x - body.x;
    if (aim === "side") return Math.sign(dx) === dir && Math.abs(dx) < REACH && gunY > f.y - f.h - 2 && gunY < f.y + 2 && !blocked(w.land, body.x, gunY, f.x, gunY);
    const ahead = aim === "up" ? f.y < body.y - 16 : f.y > body.y;
    return ahead && Math.abs(f.x - gunX) < f.w / 2 + 3 && Math.abs(f.y - body.y) < REACH && !blocked(w.land, body.x, body.y - 12, body.x, midY(f));
  });
}
