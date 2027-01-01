import { clamp, type Rect } from "@/core/draw";
import { NEON, PAL } from "@/core/palette";
import { AMMO_BOX, CORE_AMMO, CORE_EVERY, CORE_OF, MAX_AMMO, RIFLE, ROUNDS_OF, type RifleMode } from "@/game/arsenal";
import { createBody, moveBody, touches, type Body, type Land } from "@/game/body";
import { MAX_LIGHT } from "@/game/capsule";
import type { Foe } from "@/game/foes/foe";
import { MAX_HEALTH } from "@/game/gary";
import type { World } from "@/game/world";
import type { FoeKind, LevelPlan, PickupKind } from "@/levels/types";
import { crateArt } from "@/art/itemArt";

/** Cajas, botiquines, celdas, y lo que sueltan los robots al romperse: balas y, a veces, su núcleo. */

export type Crate = { rect: Rect; health: number; holds?: PickupKind; flash: number };
/** Un núcleo lleva la bala que pone en el rifle. Se agarra al tocarlo, así que también se puede esquivar. */
export type Item = { kind: PickupKind; body: Body; age: number } | { kind: "core"; mode: RifleMode; body: Body; age: number };
/** Una bala suelta: salta, rebota y, si Gary anda cerca, va hacia él. */
export type Round = { body: Body; age: number; called: boolean; spin: number };

export const CRATE = 16;
const HEAL = 2;
const CELL_LIGHT = 35;
/** Lo que dura un núcleo en el piso y cuándo empieza a titilar. */
export const CORE_LIFE = { all: 14, blink: 10.5 };
export const ROUND_LIFE = { all: 11, blink: 8.5 };
const MAX_CORES = 3;
const MAX_ROUNDS = 60;
/** Cuánto espera una bala antes de ir, y desde qué distancia va. */
const CALL = { after: 0.42, reach: 78 };

export type Items = {
  crates: Crate[];
  list: Item[];
  rounds: Round[];
  /** Golpea la caja que esté en ese punto. Devuelve si había una. */
  strike: (w: World, x: number, y: number, r: number, damage: number) => boolean;
  /** Lo que deja un robot al caer. */
  spill: (f: Foe) => void;
  /** Un puñado de balas, desde un punto. */
  pour: (x: number, y: number, n: number) => void;
  step: (w: World, dt: number) => void;
};

export function createItems(plan: LevelPlan, land: Land): Items {
  const crates: Crate[] = plan.crates.map((c) => ({ rect: { x: c.x - CRATE / 2, y: c.y - CRATE, w: CRATE, h: CRATE }, health: 3, holds: c.holds, flash: 0 }));
  land.blocks.push(...crates.map((c) => c.rect));
  const list: Item[] = plan.pickups.map((p) => ({ kind: p.kind, body: createBody(p.x, p.y, 10, 9), age: 0 }));
  const rounds: Round[] = [];
  const broken = new Map<FoeKind, number>();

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

  /** Devuelve si lo usó. Lo que no hace falta queda en el piso. */
  function take(w: World, it: Item): boolean {
    const { gary, capsule } = w;
    if (it.kind === "core") {
      const same = gary.mode === it.mode;
      gary.ammo = Math.min(MAX_AMMO, gary.ammo + (same ? CORE_AMMO.same : CORE_AMMO.fresh));
      gary.mode = it.mode;
      w.gained = { mode: it.mode, age: 0 };
      w.audio.mode();
      return true;
    }
    if (it.kind === "medkit") {
      if (gary.health >= MAX_HEALTH) return false;
      gary.health = Math.min(MAX_HEALTH, gary.health + HEAL);
    } else if (it.kind === "spark") {
      if (capsule.light >= MAX_LIGHT) return false;
      capsule.light = Math.min(MAX_LIGHT, capsule.light + CELL_LIGHT);
    } else {
      if (gary.ammo >= MAX_AMMO) return false;
      gary.ammo = Math.min(MAX_AMMO, gary.ammo + AMMO_BOX);
    }
    w.audio.pick();
    return true;
  }
  const LOOSE: Record<PickupKind, string> = { medkit: PAL.bone, ammo: PAL.gold, spark: PAL.emberLight };
  const inkOf = (it: Item) => (it.kind === "core" ? NEON[RIFLE[it.mode].tint][2] : LOOSE[it.kind]);

  function stepList(w: World, dt: number) {
    const { gary } = w;
    for (let i = list.length - 1; i >= 0; i--) {
      const it = list[i];
      const { body } = it;
      it.age += dt;
      body.vy = Math.min(320, body.vy + 800 * dt);
      if (body.grounded) body.vx *= Math.exp(-7 * dt);
      moveBody(body, land, dt);
      if (it.kind === "core" && it.age > CORE_LIFE.all) { list.splice(i, 1); continue; }
      if (gary.down >= 0 || it.age < 0.3 || !touches(gary.body, body.x, body.y - 5, 7) || !take(w, it)) continue;
      list.splice(i, 1);
      w.effects.fx.burst(body.x, body.y - 6, inkOf(it), it.kind === "core" ? 16 : 10, 80, 10);
      w.effects.fx.flash(body.x, body.y - 6, it.kind === "core" ? 90 : 50, 0.35, it.kind === "core" ? RIFLE[it.mode].tint : "ember");
    }
  }

  function stepRounds(w: World, dt: number) {
    const { gary } = w;
    const full = gary.ammo >= MAX_AMMO || gary.down >= 0;
    for (let i = rounds.length - 1; i >= 0; i--) {
      const q = rounds[i];
      const { body } = q;
      q.age += dt;
      const [dx, dy] = [gary.body.x - body.x, gary.body.y - 11 - body.y];
      const d = Math.hypot(dx, dy) || 1;
      q.called = !full && q.age > CALL.after && (q.called || d < CALL.reach);
      if (q.called) {
        const pull = clamp(700 + q.age * 500, 700, 2200);
        body.vx = (body.vx + (dx / d) * pull * dt) * Math.exp(-4 * dt);
        body.vy = (body.vy + (dy / d) * pull * dt) * Math.exp(-4 * dt);
        body.x += body.vx * dt;
        body.y += body.vy * dt;
        q.spin += dt * 20;
        if (d < 10) {
          gary.ammo = Math.min(MAX_AMMO, gary.ammo + 1);
          w.audio.mote();
          rounds.splice(i, 1);
        }
        continue;
      }
      const fall = body.vy;
      body.vy = Math.min(320, body.vy + 760 * dt);
      moveBody(body, land, dt);
      if (body.grounded) {
        // rebota un poco y se queda
        if (fall > 70) { body.vy = -fall * 0.38; body.grounded = false; }
        body.vx *= fall > 70 ? 0.6 : Math.exp(-12 * dt);
      } else q.spin += dt * 16;
      if (q.age > ROUND_LIFE.all) rounds.splice(i, 1);
    }
  }

  function pour(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const body = createBody(x, y, 3, 3);
      Object.assign(body, { vx: (Math.random() - 0.5) * 170, vy: -90 - Math.random() * 110, drop: 0 });
      rounds.push({ body, age: 0, called: false, spin: Math.random() * 4 });
    }
    if (rounds.length > MAX_ROUNDS) rounds.splice(0, rounds.length - MAX_ROUNDS);
  }

  return {
    crates, list, rounds, pour,
    strike(w, x, y, r, damage) {
      const c = crates.find(({ rect }) => x + r > rect.x && x - r < rect.x + rect.w && y + r > rect.y && y - r < rect.y + rect.h);
      if (!c) return false;
      c.health -= damage;
      c.flash = 0.07;
      w.audio.wood();
      if (c.health <= 0) smash(w, c);
      return true;
    },
    spill({ kind, body: at }) {
      const y = at.y - at.h / 2;
      pour(at.x, y, ROUNDS_OF[kind] ?? 0);
      const mode = CORE_OF[kind];
      const n = broken.get(kind) ?? 0;
      broken.set(kind, n + 1);
      if (!mode || n % CORE_EVERY) return;
      const body = createBody(at.x, y + 5, 9, 10);
      Object.assign(body, { vx: (Math.random() - 0.5) * 60, vy: -170 });
      list.push({ kind: "core", mode, body, age: 0 });
      const cores = list.filter((it) => it.kind === "core");
      if (cores.length > MAX_CORES) list.splice(list.indexOf(cores[0]), 1);
    },
    step(w, dt) {
      for (const c of crates) c.flash = Math.max(0, c.flash - dt);
      settle(dt);
      stepList(w, dt);
      stepRounds(w, dt);
    },
  };
}
