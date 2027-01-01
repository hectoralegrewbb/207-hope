import { baked, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { LevelPlan } from "@/levels/types";
import type { Backdrop, View } from "@/art/under/kit";
import { FACTORY_BACK } from "@/art/under/factoryBack";
import { SEWER_BACK } from "@/art/under/sewerBack";
import { SUBWAY_BACK } from "@/art/under/subwayBack";

/**
 * Lo que se ve atrás cuando no hay cielo. Son los mismos lugares de Iluminary, cien inviernos antes: todavía anda algo. Una capa
 * quieta, que se hornea y se repite, y encima lo que se mueve.
 */

const BACKS: Record<NonNullable<LevelPlan["under"]>, Backdrop> = { subway: SUBWAY_BACK, sewer: SEWER_BACK, factory: FACTORY_BACK };

/** `ground`: a qué altura de la pantalla está el piso. */
export function drawUnder(g: G, view: View, under: NonNullable<LevelPlan["under"]>, camX: number, ground: number, t: number) {
  const b = BACKS[under];
  const rest = view.h * 0.84;
  // lo de lejos sube y baja menos que lo de cerca
  const y = Math.round(rest + (ground - rest) * 0.5 - b.low);
  const shift = camX * b.depth;
  dot(g, 0, 0, b.fill[0], view.w, Math.max(0, y));
  dot(g, 0, y + b.tall, b.fill[1], view.w, Math.max(0, view.h - y - b.tall));
  const img = baked(`fondo-${under}`, b.loop, b.tall, b.paint);
  for (let x = -Math.round(((shift % b.loop) + b.loop) % b.loop); x < view.w; x += b.loop) g.drawImage(img, x, y);
  b.live?.(g, view, shift, y, t);
}

/** Polvo que cae despacio donde no hay viento. */
export function drawDust(g: G, view: View, camX: number, camY: number, t: number, tones: [string, string]) {
  for (let i = 0; i < 20; i++) {
    const depth = 0.7 + rand(i) * 0.7;
    const x = (((rand(i * 3) * 600 + Math.sin(t * 0.5 + i) * 7 - camX * depth) % (view.w + 20)) + view.w + 20) % (view.w + 20) - 10;
    const y = (((rand(i * 5) * 400 + t * (4 + rand(i) * 6) - camY * depth) % (view.h + 10)) + view.h + 10) % (view.h + 10) - 5;
    dot(g, x, y, i % 3 ? tones[0] : tones[1]);
  }
}
export const DUST: Record<NonNullable<LevelPlan["under"]>, [string, string]> = { subway: [PAL.tileLight, PAL.ashDark], sewer: [PAL.sewLight, PAL.ashDark], factory: [PAL.hullLight, PAL.ashDark] };
