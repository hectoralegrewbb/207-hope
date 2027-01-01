import { blocked, midY } from "@/game/body";
import { onScreen } from "@/game/foes/foe";
import type { World } from "@/game/world";

/** Hay un robot justo donde apunta Gary, sin nada en el medio. */

const REACH = 180;
const GUN_UP = 14;

export function foeInLine(w: World): boolean {
  const { body, dir, aim, low } = w.gary;
  const gunY = body.y - (low ? 8 : GUN_UP);
  return w.foes.some(({ body: f, gone }) => {
    if (gone || !onScreen(w, f.x, 0)) return false;
    const dx = f.x - body.x;
    if (aim === "side") return Math.sign(dx) === dir && Math.abs(dx) < REACH && gunY > f.y - f.h - 2 && gunY < f.y + 2 && !blocked(w.land, body.x, gunY, f.x, gunY);
    const ahead = aim === "up" ? f.y < body.y - 16 : f.y > body.y;
    return ahead && Math.abs(dx - dir * 4) < f.w / 2 + 3 && Math.abs(f.y - body.y) < REACH && !blocked(w.land, body.x, body.y - 12, body.x, midY(f));
  });
}
