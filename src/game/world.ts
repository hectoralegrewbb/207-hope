import { clamp, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { PACK } from "@/art/gary/view";
import type { GameAudio } from "@/audio";
import { REFUGE_AMMO, START_AMMO, TRICKLE, type Kit, type RifleMode } from "@/game/arsenal";
import { createBarrage, type Barrage } from "@/game/barrage";
import { midY, type Land } from "@/game/body";
import { createCapsule, powerOf, stepCapsule, MAX_LIGHT, type Capsule } from "@/game/capsule";
import { createCombat, type Combat } from "@/game/combat";
import { createDirector, type Director } from "@/game/director";
import { createEffects, type Effects } from "@/game/effects";
import { FOES } from "@/game/foes";
import type { Foe } from "@/game/foes/foe";
import { MAX_HEALTH, createGary, mendGary, stepGary, stepScarf, type Gary, type Orders } from "@/game/gary";
import { createItems, type Items } from "@/game/items";
import { createShots, type Shots } from "@/game/shots";
import type { LevelPlan, Spawn } from "@/levels/types";

/** El nivel vivo: quién está y qué pasa en cada paso. La pelea está en combat.ts. No dibuja la escena ni sabe de pantallas. */

export type Command = Orders & { pistol: boolean; rifle: boolean; riflePressed: boolean; carryPressed: boolean };
/** Las manos quietas. */
export const NOTHING: Command = { x: 0, up: false, down: false, jump: false, jumpPressed: false, rollPressed: false, pistol: false, rifle: false, riflePressed: false, carryPressed: false };
/** Por qué se pierde: cayó Gary, se apagó la cápsula o se la llevaron. */
export type Loss = "gary" | "light" | "stolen";
/** Carteles cortos; sus textos están en texts.ts. */
export type NoticeId = "ambush" | "bossIn" | "go" | "stolen" | "empty" | "leash" | "refuge" | "rescued";
type View = { x: number; y: number; w: number; h: number };

export type World = {
  plan: LevelPlan;
  land: Land;
  gary: Gary;
  capsule: Capsule;
  foes: Foe[];
  shots: Shots;
  effects: Effects;
  barrage: Barrage;
  director: Director;
  items: Items;
  audio: GameAudio;
  t: number;
  /** Lo que se ve, según la cámara. */
  view: View;
  /** Hasta dónde se puede ir: se achica en las emboscadas. */
  bounds: { from: number; to: number };
  refuges: { x: number; y: number; lit: boolean }[];
  /** El último refugio prendido, o -1, y con qué estaba armado Gary ahí. */
  refuge: number;
  kit: Kit;
  /** Cuándo apuntó el último robot: se turnan. */
  lastAim: number;
  /** El núcleo recién levantado, para mostrar qué bala quedó puesta. */
  gained: { mode: RifleMode; age: number } | null;
  /** Máquinas de guerra que quedaron tiradas. */
  wrecks: { x: number; y: number; dir: 1 | -1; age: number }[];
  notice: { id: NoticeId; age: number } | null;
  tip: { id: string; age: number } | null;
  lost: { why: Loss; age: number } | null;
  /** Segundos desde que llegó, o -1. */
  won: number;
  stats: { time: number; robots: number; capsuleHits: number };

  step: (c: Command, dt: number) => void;
  say: (id: NoticeId) => void;
  spawn: (s: Spawn) => void;
  lose: (why: Loss) => void;
  topple: (x: number, ground: number, dir: 1 | -1) => void;
} & Pick<Combat, "blast" | "crush" | "scorch">;

/** Lo que le saca a la cápsula una caída larga. */
const FALL_WEAR = 5;
/** Hasta dónde se puede alejar de la cápsula. */
const LEASH = 196;
const NEAR_CAPSULE = 46;
const PICK_REACH = { x: 21, y: 16 };
const NOTICE_TIME = 2.1;
const TIP_TIME = 6.5;
/** Lo que se lee qué hace la bala nueva. */
export const GAINED_TIME = 1.9;

/** `from`: desde qué refugio, o -1. `kit`: con qué llegó a ese refugio la vez anterior. */
export function createWorld(plan: LevelPlan, audio: GameAudio, from = -1, kit?: Kit): World {
  const land: Land = { blocks: [...plan.blocks], ledges: plan.ledges };
  const start = from >= 0 ? plan.checkpoints[from] : plan.start;
  const gary = createGary(start.x, start.y);
  const capsule = createCapsule(plan.capsule.x, plan.capsule.y);
  const effects = createEffects();
  const director = createDirector(plan);
  const tips = [...plan.tips].sort((a, b) => a.at - b.at);
  let nextTip = 0;
  let sinceLeash = 99;
  let trickle = 0;

  gary.ammo = from >= 0 ? Math.max(REFUGE_AMMO, kit?.ammo ?? 0) : START_AMMO;
  gary.mode = kit?.mode ?? "burst";

  const unready = () => { throw new Error("la pelea todavía no está armada"); };
  const w: World = {
    plan, land, gary, capsule, foes: [], shots: createShots(), effects, barrage: createBarrage(), director, items: createItems(plan, land), audio, t: 0,
    view: { x: 0, y: 0, w: 320, h: 180 }, bounds: { from: 0, to: plan.w },
    refuges: plan.checkpoints.map((c, i) => ({ ...c, lit: i <= from })), refuge: from, kit: { ammo: gary.ammo, mode: gary.mode }, lastAim: -9, gained: null, wrecks: [], notice: null, tip: null, lost: null, won: -1, stats: { time: 0, robots: 0, capsuleHits: 0 },
    step, say, spawn, lose, topple, blast: unready, crush: unready, scorch: unready,
  };
  const combat = createCombat(w, setDown);
  Object.assign(w, { blast: combat.blast, crush: combat.crush, scorch: combat.scorch });

  if (from >= 0) {
    capsule.state = "carried";
    gary.loaded = true;
    director.skipTo(start.x);
    while (nextTip < tips.length && tips[nextTip].at <= start.x) nextTip++;
  }
  syncPack();

  function say(id: NoticeId) {
    w.notice = { id, age: 0 };
  }
  function spawn(s: Spawn) {
    w.foes.push(FOES[s.kind](s));
  }
  function lose(why: Loss) {
    if (w.lost || w.won >= 0) return;
    w.lost = { why, age: 0 };
    audio.lose();
  }

  // ---------- la cápsula y Gary ----------

  /** A cuestas, la cápsula va adonde va su espalda. */
  function syncPack() {
    if (capsule.state !== "carried") return;
    Object.assign(capsule.body, { x: gary.body.x - gary.dir * PACK.back, y: gary.body.y - PACK.lift, vx: 0, vy: 0, grounded: false });
  }

  function lift() {
    const { body } = gary;
    const close = Math.abs(capsule.body.x - body.x) < PICK_REACH.x && Math.abs(capsule.body.y - body.y) < PICK_REACH.y;
    if (!close || (capsule.state !== "waiting" && capsule.state !== "placed") || gary.roll > 0) return;
    const first = capsule.state === "waiting";
    capsule.state = "carried";
    capsule.tug = 0;
    gary.loaded = true;
    gary.weapon = "pistol";
    gary.rifleOut = 0;
    gary.squash = 1;
    audio.lift();
    effects.fx.flash(body.x, body.y - 16, 110, 0.5, "ember");
    if (first) effects.fx.burst(body.x, body.y - 16, PAL.emberLight, 24, 90, 10);
    syncPack();
  }

  function setDown() {
    if (!gary.loaded) return;
    gary.loaded = false;
    gary.squash = 1;
    capsule.state = "placed";
    const { body } = gary;
    // atrás suyo; si no entra, donde haya lugar
    const fits = (x: number) => !land.blocks.some((r) => x + 9 > r.x && x - 9 < r.x + r.w && body.y - 1 > r.y && body.y - 31 < r.y + r.h);
    const x = [-gary.dir * PACK.back, 0, gary.dir * PACK.back].map((k) => body.x + k).find(fits) ?? body.x;
    Object.assign(capsule.body, { x, y: body.y - 1, vx: body.vx * 0.3, vy: Math.max(0, body.vy * 0.4), grounded: false, drop: 0 });
    audio.setDown();
  }

  function topple(x: number, ground: number, dir: 1 | -1) {
    w.wrecks.push({ x, y: ground, dir, age: 0 });
    w.shots.clear();
    w.barrage.clear();
    for (const f of w.foes) if (!f.gone && !f.boss) f.health = 0;
  }

  // ---------- un paso ----------

  function moveGary(c: Command, dt: number) {
    const happened = stepGary(gary, c, land, dt);
    const { body } = gary;
    for (const e of happened) {
      if (e === "jump") { audio.jump(gary.loaded); effects.dust(body.x, body.y, 0, 5); }
      if (e === "land" || e === "hardLand") { audio.land(e === "hardLand" || gary.loaded); effects.dust(body.x, body.y, 0, e === "hardLand" ? 10 : 6); if (gary.loaded) effects.fx.shake(0.16); }
      if (e === "step") { audio.step(gary.loaded); effects.dust(body.x - gary.dir * 3, body.y, -gary.dir, gary.loaded ? 2 : 1); }
      if (e === "roll") { audio.roll(); if (body.grounded) effects.dust(body.x, body.y, -gary.dir, 8); }
    }
    body.x = clamp(body.x, w.bounds.from + 7, w.bounds.to - 7);
    sinceLeash += dt;
    if (capsule.state === "waiting" || capsule.state === "stolen" || gary.loaded) return;
    const gap = body.x - capsule.body.x;
    if (Math.abs(gap) <= LEASH) return;
    body.x = capsule.body.x + Math.sign(gap) * LEASH;
    if (sinceLeash > 4) { say("leash"); sinceLeash = 0; }
  }

  /** La tiene encima, o está al lado. */
  const near = () => gary.loaded || (capsule.state === "placed" && Math.abs(capsule.body.x - gary.body.x) < NEAR_CAPSULE && Math.abs(capsule.body.y - gary.body.y) < NEAR_CAPSULE);

  /** Lo que le da la cápsula: a cuestas, unas pocas balas; cerca, salud. */
  function share(dt: number) {
    trickle = gary.loaded && capsule.light > 0 && gary.ammo < TRICKLE.upTo ? trickle + dt : 0;
    if (trickle >= TRICKLE.every) {
      trickle = 0;
      gary.ammo++;
      if (gary.ammo === TRICKLE.upTo) audio.charged();
    }
    if (mendGary(gary, near(), dt)) {
      audio.mend();
      effects.fx.burst(gary.body.x, midY(gary.body), PAL.emberLight, 8, 40, -40);
    }
  }

  function reachThings() {
    const { body } = gary;
    w.refuges.forEach((r, i) => {
      if (r.lit || Math.abs(r.x - body.x) > 14 || Math.abs(r.y - body.y) > 30 || capsule.state === "waiting" || Math.abs(capsule.body.x - r.x) > 60) return;
      r.lit = true;
      w.refuge = Math.max(w.refuge, i);
      w.kit = { ammo: gary.ammo, mode: gary.mode };
      gary.health = MAX_HEALTH;
      capsule.light = Math.min(MAX_LIGHT, capsule.light + 40);
      say("refuge");
      audio.refuge();
      effects.fx.flash(r.x, r.y - 16, 130, 0.6, "gold");
      effects.fx.burst(r.x, r.y - 16, PAL.gold, 18, 80, 30);
    });
    while (nextTip < tips.length && body.x >= tips[nextTip].at) w.tip = { id: tips[nextTip++].text, age: 0 };
    if (gary.loaded && body.x > plan.exit && !director.arena() && !w.lost) {
      w.won = 0;
      audio.win();
    }
  }

  function age(dt: number) {
    w.t += dt;
    if (w.notice && (w.notice.age += dt) > NOTICE_TIME) w.notice = null;
    if (w.tip && (w.tip.age += dt) > TIP_TIME) w.tip = null;
    if (w.gained && (w.gained.age += dt) > GAINED_TIME) w.gained = null;
    if (w.lost) w.lost.age += dt;
    if (w.won >= 0) w.won += dt;
    if (gary.down >= 0) gary.down += dt;
  }

  function step(c: Command, dt: number) {
    age(dt);
    const active = !w.lost && w.won < 0;
    if (active) w.stats.time += dt;
    const orders: Command = active ? c : { ...NOTHING, x: w.won >= 0 ? 1 : 0 };
    if (orders.carryPressed) {
      if (gary.loaded) setDown();
      else lift();
    }
    moveGary(orders, dt);
    if (active) combat.shoot(orders, dt);
    syncPack();
    const { landed } = stepCapsule(capsule, land, near(), dt);
    if (landed) { audio.thud(); effects.fx.shake(0.2); effects.dust(capsule.body.x, capsule.body.y, 0, 9); if (landed > 1) combat.hitCapsule(FALL_WEAR, capsule.body.x, capsule.body.y - 10); }
    if (active) {
      share(dt);
      director.step(w);
      reachThings();
    }
    for (const f of [...w.foes]) {
      if (f.gone) continue;
      f.flash = Math.max(0, f.flash - dt);
      f.stun = Math.max(0, f.stun - dt);
      f.step(w, dt);
      if (f.health <= 0 && !f.gone) combat.fell(f);
    }
    w.foes = w.foes.filter((f) => !f.gone);
    combat.stepShots(dt);
    w.barrage.step(w, active ? (plan.barrages.find((b) => gary.body.x > b.from && gary.body.x < b.to) ?? null) : null, dt);
    w.items.step(w, dt);
    for (const k of w.wrecks) stepWreck(k, dt);
    effects.step(land, dt);
    stepScarf(gary, dt, 10, w.t);
  }

  /** Mientras se desploma sigue explotando por dentro. */
  function stepWreck(k: World["wrecks"][number], dt: number) {
    const was = k.age;
    k.age += dt;
    for (const at of [0.25, 0.5, 0.72, 0.95, 1.25]) if (was < at && k.age >= at) {
      effects.boom(k.x + (rand(at * 9) - 0.5) * 46, k.y - 14 - rand(at * 5) * 34, rand(at) > 0.4 ? "mid" : "small");
      effects.fx.shake(0.5);
      audio.blast(true);
    }
  }

  return w;
}

/** Cuánta luz da la cápsula: lo usan la escena y el HUD. */
export const glowOf = (c: Capsule) => 0.25 + powerOf(c) * 0.75;
/** Una marca sobre la cápsula cuando quedó lejos o la están atacando. */
export function drawCapsuleMark(g: G, w: World, viewW: number) {
  if (w.capsule.state !== "placed" && w.capsule.state !== "stolen") return;
  const x = w.capsule.body.x - w.view.x;
  const y = w.capsule.body.y - w.view.y - 44;
  const hot = w.capsule.state === "stolen" || w.capsule.sinceHit < 1.2;
  const c = hot ? (Math.floor(w.t * 10) % 2 ? PAL.bone : PAL.rose) : PAL.emberLight;
  if (x > 8 && x < viewW - 8) for (let i = 0; i < 3; i++) dot(g, x - 2 + i, y + i, c, 5 - i * 2, 1);
  else for (let i = 0; i < 4; i++) dot(g, x <= 8 ? 4 + i : viewW - 5 - i, clamp(y + 20, 30, 999) - i, c, 1, i * 2 + 1);
}
