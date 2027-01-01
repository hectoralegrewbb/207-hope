import { dot, fade, rand, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { PAL } from "@/core/palette";
import { paintSpans } from "@/art/bridgeArt";
import { drawRubble } from "@/art/fleet";
import { isHull, paintHull } from "@/art/hullArt";
import { paintRoom } from "@/art/roomArt";
import { paintBlock, paintDecor, paintLedge } from "@/art/streetArt";
import { drawTower } from "@/art/town/facade";
import { drawShops } from "@/art/town/shops";
import { isFactory, paintFactory } from "@/art/under/factoryArt";
import { isSewer, paintSewer } from "@/art/under/sewerArt";
import { isSubway, paintSubway } from "@/art/under/subwayArt";
import type { LevelPlan, Room } from "@/levels/types";

/** Todo lo quieto del nivel, horneado de a tramos: así no hay que dibujar ladrillos en cada cuadro. */

const CHUNK = 320;
/** Lo que puede asomar de un tramo al de al lado. */
const SPILL = 60;

/** Cada lugar lo pinta quien sabe de ese lugar. */
const paintPlace = (g: G, r: Room) => (!r.made ? paintRoom(g, r) : isHull(r.made) ? paintHull(g, r) : isSubway(r.made) ? paintSubway(g, r) : isSewer(r.made) ? paintSewer(g, r) : isFactory(r.made) ? paintFactory(g, r) : undefined);

export type Scenery = {
  draw: (g: G, camX: number, camY: number, viewW: number) => void;
  /** Hornea el próximo tramo que falta entre `from` y `to`. Devuelve cuánto va, de 0 a 1: sirve para la pantalla de carga. */
  warm: (from?: number, to?: number) => number;
};

export function createScenery(plan: LevelPlan): Scenery {
  const total = Math.ceil(plan.w / CHUNK);
  const chunks: (HTMLCanvasElement | undefined)[] = Array(total).fill(undefined);

  function paint(i: number): HTMLCanvasElement {
    const c = keptCanvas(CHUNK, plan.h);
    const g = c.getContext("2d")!;
    const x0 = i * CHUNK;
    const near = (x: number, w: number) => x + w > x0 - SPILL && x < x0 + CHUNK + SPILL;
    g.translate(-x0, 0);
    const towers = plan.towers.filter((t) => near(t.x, t.w));
    towers.forEach((t) => drawTower(g, t, { ground: plan.ground, h: plan.ground + 4 }));
    drawShops(g, towers, plan.ground, 2);
    // un poco más oscuro que lo de adelante: así se lee quién está parado en la calle
    g.globalCompositeOperation = "source-atop";
    g.save();
    g.translate(x0, 0);
    fade(g, CHUNK, plan.h, 0.3);
    g.restore();
    g.globalCompositeOperation = "source-over";
    plan.rooms.filter((r) => near(r.x, r.w)).forEach((r) => paintPlace(g, r));
    if (plan.spans) paintSpans(g, plan.spans, plan.ground, x0 - 2, x0 + CHUNK + 2);
    if (!plan.under) for (let x = Math.floor((x0 - SPILL) / 97) * 97; x < x0 + CHUNK + SPILL; x += 97) {
      const at = x + rand(x) * 50;
      // los escombros, donde hay calle
      if (rand(x * 1.3) > 0.35 && (!plan.deep || plan.blocks.some((b) => b.made === "street" && at > b.x && at + 40 < b.x + b.w)) && !plan.rooms.some((r) => at > r.x - 50 && at < r.x + r.w)) drawRubble(g, Math.round(at), plan.ground, 24 + rand(x * 3) * 30, x);
    }
    // los más altos, atrás
    plan.decor.filter((d) => near(d.x - 50, 100)).sort((a, b) => Number(b.kind === "obelisk" || b.kind === "tree") - Number(a.kind === "obelisk" || a.kind === "tree")).forEach((d) => paintDecor(g, d));
    plan.ledges.filter((l) => near(l.x, l.w)).forEach((l) => paintLedge(g, l));
    plan.blocks.filter((b) => near(b.x, b.w)).forEach((b) => paintBlock(g, b));
    return c;
  }

  const chunk = (i: number) => (chunks[i] ??= paint(i));

  return {
    draw(g, camX, camY, viewW) {
      const from = Math.max(0, Math.floor(camX / CHUNK));
      const to = Math.min(total - 1, Math.floor((camX + viewW) / CHUNK));
      for (let i = from; i <= to; i++) g.drawImage(chunk(i), i * CHUNK - camX, -camY);
      // debajo del mapa no hay nada; debajo de la nave, sí
      const below = plan.h - camY;
      if (below < 400 && plan.deep?.made !== "void") dot(g, 0, below, PAL.void, viewW, 400);
    },
    warm(from = 0, to = plan.w) {
      const asked = chunks.map((_, i) => i).filter((i) => (i + 1) * CHUNK > from && i * CHUNK < to);
      const next = asked.find((i) => !chunks[i]);
      if (next !== undefined) chunk(next);
      return asked.filter((i) => chunks[i]).length / asked.length;
    },
  };
}
