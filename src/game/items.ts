import { clamp } from "@/core/draw";
import type { Rect } from "@/core/draw";
import { PAL } from "@/core/palette";
import { MAX_CHARGE } from "@/game/arsenal";
import { createBody, moveBody, touches, type Body, type Land } from "@/game/body";
import { MAX_LIGHT } from "@/game/capsule";
import { MAX_HEALTH } from "@/game/gary";
import type { World } from "@/game/world";
import type { LevelPlan, PickupKind } from "@/levels/types";
import { crateArt } from "@/art/itemArt";

/** Cajas, botiquines, celdas y la energía que sueltan los robots al romperse. */

export type Crate = { rect: Rect; health: number; holds?: PickupKind; flash: number };
export type Item = { kind: PickupKind; body: Body; age: number };
/** Una chispa de energía: sale volando y busca a Gary. Le da carga al rifle. */
export type Mote = { x: number; y: number; vx: number; vy: number; age: number };

export const CRATE = 16;
const HEAL = 2;
const CELL = { light: 35, charge: 6 };
const MOTE = { wait: 0.35, reach: 150, charge: 1, life: 7 };

export type Items = {
  crates: Crate[];
  list: Item[];
  motes: Mote[];
  /** Golpea la caja que esté en ese punto. Devuelve si había una. */
  strike: (w: World, x: number, y: number, r: number, damage: number) => boolean;
  scatter: (x: number, y: number, n: number) => void;
  step: (w: World, dt: number) => void;
};

export function createItems(plan: LevelPlan, land: Land): Items {
  const crates: Crate[] = plan.crates.map((c) => ({ rect: { x: c.x - CRATE / 2, y: c.y - CRATE, w: CRATE, h: CRATE }, health: 3, holds: c.holds, flash: 0 }));
  land.blocks.push(...crates.map((c) => c.rect));
  const list: Item[] = plan.pickups.map((p) => ({ kind: p.kind, body: createBody(p.x, p.y, 10, 9), age: 0 }));
  const motes: Mote[] = [];

  function smash(w: World, c: Crate) {
    crates.splice(crates.indexOf(c), 1);
    land.blocks.splice(land.blocks.indexOf(c.rect), 1);
    w.effects.shatter(crateArt().right, c.rect.x, c.rect.y, 0, 110);
    w.audio.crate();
    if (!c.holds) return;
    const body = createBody(c.rect.x + CRATE / 2, c.rect.y + CRATE, 10, 9);
    body.vy = -150;
    list.push({ kind: c.holds, body, age: 0 });
  }

  /** Las que estaban apoyadas en otra que se rompió, caen. */
  function settle(dt: number) {
    for (const c of crates) {
      const r = c.rect;
      const under = land.blocks.some((b) => b !== r && b.x < r.x + r.w - 1 && b.x + b.w > r.x + 1 && Math.abs(b.y - (r.y + r.h)) < 2);
      if (!under) r.y += 150 * dt;
    }
  }

  return {
    crates, list, motes,
    strike(w, x, y, r, damage) {
      const c = crates.find(({ rect }) => x + r > rect.x && x - r < rect.x + rect.w && y + r > rect.y && y - r < rect.y + rect.h);
      if (!c) return false;
      c.health -= damage;
      c.flash = 0.07;
      w.audio.wood();
      if (c.health <= 0) smash(w, c);
      return true;
    },
    scatter(x, y, n) {
      for (let i = 0; i < n; i++) motes.push({ x, y, vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90, age: 0 });
    },
    step(w, dt) {
      settle(dt);
      const { gary, capsule } = w;
      for (const c of crates) c.flash = Math.max(0, c.flash - dt);
      for (let i = list.length - 1; i >= 0; i--) {
        const it = list[i];
        it.age += dt;
        it.body.vy = Math.min(320, it.body.vy + 800 * dt);
        moveBody(it.body, land, dt);
        if (gary.down >= 0 || it.age < 0.25 || !touches(gary.body, it.body.x, it.body.y - 4, 7)) continue;
        // no se gasta si no hace falta
        if (it.kind === "medkit" && gary.health >= MAX_HEALTH) continue;
        if (it.kind === "spark" && capsule.light >= MAX_LIGHT && gary.charge >= MAX_CHARGE) continue;
        if (it.kind === "medkit") gary.health = Math.min(MAX_HEALTH, gary.health + HEAL);
        else {
          capsule.light = Math.min(MAX_LIGHT, capsule.light + CELL.light);
          gary.charge = Math.min(MAX_CHARGE, gary.charge + CELL.charge);
        }
        list.splice(i, 1);
        w.audio.pick();
        w.effects.fx.burst(it.body.x, it.body.y - 5, it.kind === "medkit" ? PAL.bone : PAL.emberLight, 10, 70, 20);
        w.effects.fx.flash(it.body.x, it.body.y - 5, 50, 0.3, "ember");
      }
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i];
        m.age += dt;
        const [dx, dy] = [gary.body.x - m.x, gary.body.y - 12 - m.y];
        const d = Math.hypot(dx, dy) || 1;
        if (m.age > MOTE.wait && d < MOTE.reach) {
          const pull = clamp(m.age * 900, 300, 1400);
          m.vx += (dx / d) * pull * dt;
          m.vy += (dy / d) * pull * dt;
          m.vx *= Math.exp(-3.4 * dt);
          m.vy *= Math.exp(-3.4 * dt);
        } else {
          m.vx *= Math.exp(-2.6 * dt);
          m.vy = m.vy * Math.exp(-2.6 * dt) + Math.sin(m.age * 4 + i) * 14 * dt;
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (d < 9 && m.age > MOTE.wait) {
          gary.charge = Math.min(MAX_CHARGE, gary.charge + MOTE.charge);
          motes.splice(i, 1);
          w.audio.mote();
        } else if (m.age > MOTE.life) motes.splice(i, 1);
      }
    },
  };
}
