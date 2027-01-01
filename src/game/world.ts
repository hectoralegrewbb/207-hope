import { clamp, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { GameAudio } from "@/audio";
import { REFUGE_AMMO, START_AMMO, type Kit, type RifleMode } from "@/game/arsenal";
import { createBarrage, type Barrage } from "@/game/barrage";
import type { Land } from "@/game/body";
import { createCapsule, powerOf, stepCapsule, MAX_LIGHT, type Capsule } from "@/game/capsule";
import { createCombat, type Combat } from "@/game/combat";
import { createDirector, type Director } from "@/game/director";
import { createEffects, type Effects } from "@/game/effects";
import { createFall, type Fall } from "@/game/fall";
import { FOES } from "@/game/foes";
import type { Foe } from "@/game/foes/foe";
import { createFront, type Front } from "@/game/front";
import { MAX_HEALTH, createGary, stepGary, stepScarf, type Gary, type Orders } from "@/game/gary";
import { createItems, type Items } from "@/game/items";
import { createSquad, type Squad } from "@/game/mates";
import { createPack } from "@/game/pack";
import { createShots, type Shots } from "@/game/shots";
import type { LevelPlan, Sky, Spawn } from "@/levels/types";

/** El nivel vivo: quién está y qué pasa en cada paso. La pelea está en combat.ts. No dibuja la escena ni sabe de pantallas. */

/** `carryPressed`: el botón de las manos. Carga o apoya la cápsula, y levanta a un compañero. */
export type Command = Orders & { pistol: boolean; rifle: boolean; riflePressed: boolean; carryPressed: boolean };
/** Las manos quietas. */
export const NOTHING: Command = { x: 0, up: false, down: false, jump: false, jumpPressed: false, rollPressed: false, pistol: false, rifle: false, riflePressed: false, carryPressed: false };
/** Por qué se pierde: cayó Gary, se apagó la cápsula o se la llevaron. */
export type Loss = "gary" | "light" | "stolen";
/** Carteles cortos; sus textos están en texts.ts. */
export type NoticeId = "ambush" | "bossIn" | "go" | "stolen" | "empty" | "leash" | "refuge" | "rescued" | "beacon" | "free" | "retreat";
type View = { x: number; y: number; w: number; h: number };
/** Un refugio, o el lugar de una baliza que ya cayó (`flag`). `age`: segundos desde que se prendió. */
export type Refuge = { x: number; y: number; lit: boolean; flag: boolean; age: number };
/** Desde dónde se sigue un nivel: el último refugio, todos los que estaban prendidos y con qué estaba armado Gary. */
export type Progress = { last: number; lit: number[]; kit?: Kit };
export const FROM_START: Progress = { last: -1, lit: [] };

export type World = {
  plan: LevelPlan;
  land: Land;
  gary: Gary;
  capsule: Capsule;
  squad: Squad;
  front: Front;
  /** Solo en el nivel donde todo se cae. */
  fall: Fall | null;
  foes: Foe[];
  /** Los que todavía vienen cayendo del cielo. */
  landing: Foe[];
  shots: Shots;
  effects: Effects;
  barrage: Barrage;
  director: Director;
  items: Items;
  audio: GameAudio;
  t: number;
  /** El cielo de ahora: en la caída cambia. */
  sky: Sky;
  /** Lo que se ve, según la cámara. */
  view: View;
  /** Hasta dónde se puede ir: se achica en las emboscadas. */
  bounds: { from: number; to: number };
  refuges: Refuge[];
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
  spawn: (s: Spawn) => Foe;
  /** Prende un refugio: cura a Gary y queda como punto de vuelta. */
  rest: (i: number) => void;
  win: () => void;
  lose: (why: Loss) => void;
  topple: (x: number, ground: number, dir: 1 | -1) => void;
  progress: () => Progress;
} & Pick<Combat, "blast" | "crush" | "scorch">;

/** Lo que le saca a la cápsula una caída larga. */
const FALL_WEAR = 5;
/** Hasta dónde se puede alejar de la cápsula. */
const LEASH = 196;
const NOTICE_TIME = 2.1;
const TIP_TIME = 6.5;
/** Lo que se lee qué hace la bala nueva. */
export const GAINED_TIME = 1.9;
/** Después de la última baliza se puede mirar un rato cómo quedó. */
const ADMIRE = 3.4;
/** Cuánto se hunde antes de salir, en píxeles debajo del agua. */
const DEEP = 16;
const SHELTER_REACH = 15;

/** `from`: desde qué refugio se sigue y con qué llegó Gary. */
export function createWorld(plan: LevelPlan, audio: GameAudio, from: Progress = FROM_START): World {
  const land: Land = { blocks: [...plan.blocks], ledges: plan.ledges };
  // las balizas caídas también son refugios
  const refuges: Refuge[] = [...plan.checkpoints.map((c) => ({ ...c, flag: false })), ...plan.beacons.map(({ x, y }) => ({ x, y, flag: true }))].map((r, i) => ({ ...r, lit: from.lit.includes(i), age: 99 }));
  const start = refuges[from.last] ?? plan.start;
  const gary = createGary(start.x, start.y);
  const capsule = createCapsule(plan.capsule);
  const effects = createEffects();
  const director = createDirector(plan);
  const tips = [...plan.tips].sort((a, b) => a.at - b.at);
  let nextTip = 0;
  let sinceLeash = 99;
  /** El último piso firme, para volver si cae al agua. */
  let dry = { x: start.x, y: start.y };

  gary.ammo = from.kit ? Math.max(REFUGE_AMMO, from.kit.ammo) : from.last >= 0 ? REFUGE_AMMO : START_AMMO;
  gary.mode = from.kit?.mode ?? "burst";

  const unready = () => { throw new Error("la pelea todavía no está armada"); };
  const w: World = {
    plan, land, gary, capsule, squad: createSquad(plan.mates, plan.ground), front: createFront(plan, (i) => refuges[plan.checkpoints.length + i].lit), fall: plan.shelter === undefined ? null : createFall(plan),
    foes: [], landing: [], shots: createShots(), effects, barrage: createBarrage(), director, items: createItems(plan, land), audio, t: 0, sky: { ...plan.sky },
    view: { x: 0, y: 0, w: 320, h: 180 }, bounds: { from: 0, to: plan.w },
    refuges, refuge: from.last, kit: { ammo: gary.ammo, mode: gary.mode }, lastAim: -9, gained: null, wrecks: [], notice: null, tip: null, lost: null, won: -1, stats: { time: 0, robots: 0, capsuleHits: 0 },
    step, say, spawn, rest, win, lose, topple, progress: () => ({ last: w.refuge, lit: refuges.flatMap((r, i) => (r.lit ? [i] : [])), kit: w.kit }), blast: unready, crush: unready, scorch: unready,
  };
  const pack = createPack(w);
  const combat = createCombat(w, pack.setDown);
  Object.assign(w, { blast: combat.blast, crush: combat.crush, scorch: combat.scorch });
  w.foes.push(...w.front.beacons.filter((b) => !b.gone));

  if (from.last >= 0) {
    if (plan.capsule) capsule.state = "carried";
    director.skipTo(start.x);
    while (nextTip < tips.length && tips[nextTip].at <= start.x) nextTip++;
    // los que siguen a Gary arrancan con él
    w.squad.list.filter((m) => m.post === null).forEach((m, i) => Object.assign(m.body, { x: start.x + (i % 2 ? 1 : -1) * (26 + i * 12), y: start.y }));
  }
  gary.loaded = capsule.state === "carried";
  pack.sync();

  function say(id: NoticeId) {
    w.notice = { id, age: 0 };
  }
  function spawn(s: Spawn): Foe {
    const flies = s.kind === "drone" || s.kind === "hauler";
    const f = FOES[s.kind](s.sky ? { ...s, y: w.view.y - 24 } : s);
    w.foes.push(f);
    if (s.sky && !flies) {
      f.body.vy = 250;
      w.landing.push(f);
    }
    return f;
  }
  function lose(why: Loss) {
    if (w.lost || w.won >= 0) return;
    w.lost = { why, age: 0 };
    audio.lose();
  }
  function win() {
    if (w.lost || w.won >= 0) return;
    w.won = 0;
    audio.win();
  }
  function rest(i: number) {
    const r = refuges[i];
    r.lit = true;
    r.age = 0;
    w.refuge = plan.checkpoints.length ? Math.max(w.refuge, i) : i;
    w.kit = { ammo: gary.ammo, mode: gary.mode };
    if (gary.down < 0) gary.health = MAX_HEALTH;
    capsule.light = Math.min(MAX_LIGHT, capsule.light + 40);
    audio.refuge();
    effects.fx.flash(r.x, r.y - 16, 130, 0.6, "gold");
    effects.fx.burst(r.x, r.y - 16, PAL.gold, 18, 80, 30);
  }

  function topple(x: number, ground: number, dir: 1 | -1) {
    w.wrecks.push({ x, y: ground, dir, age: 0 });
    w.shots.clear();
    w.barrage.clear();
    for (const f of w.foes) if (!f.gone && !f.boss && f.kind !== "beacon") f.health = 0;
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
    if (capsule.state !== "placed") return;
    const gap = body.x - capsule.body.x;
    if (Math.abs(gap) <= LEASH) return;
    body.x = capsule.body.x + Math.sign(gap) * LEASH;
    if (sinceLeash > 4) { say("leash"); sinceLeash = 0; }
  }

  function reachThings() {
    const { body } = gary;
    refuges.forEach((r, i) => {
      if (r.lit || r.flag || Math.abs(r.x - body.x) > 14 || Math.abs(r.y - body.y) > 30 || capsule.state === "waiting" || Math.abs(capsule.body.x - r.x) > 60) return;
      rest(i);
      say("refuge");
    });
    while (nextTip < tips.length && body.x >= tips[nextTip].at) w.tip = { id: tips[nextTip++].text, age: 0 };
    if (plan.exit !== undefined && gary.loaded && body.x > plan.exit && !director.arena()) win();
    else if (plan.shelter !== undefined) { if (w.fall?.running() && body.grounded && Math.abs(body.x - plan.shelter) < SHELTER_REACH) win(); }
    else if (w.front.clear > ADMIRE) win();
  }

  function age(dt: number) {
    w.t += dt;
    if (w.notice && (w.notice.age += dt) > NOTICE_TIME) w.notice = null;
    if (w.tip && (w.tip.age += dt) > TIP_TIME) w.tip = null;
    if (w.gained && (w.gained.age += dt) > GAINED_TIME) w.gained = null;
    if (w.lost) w.lost.age += dt;
    if (w.won >= 0) w.won += dt;
    if (gary.down >= 0) gary.down += dt;
    for (const r of refuges) r.age += dt;
  }

  /** El agua no mata, pero cuesta: Gary vuelve al último piso firme y los robots no salen más. */
  function sink() {
    const { water } = plan;
    if (water === undefined) return;
    const splash = (x: number) => {
      effects.fx.burst(x, water, PAL.waterLight, 16, 120, 90);
      effects.dust(x, water, 0, 8);
      audio.splash();
    };
    const { body } = gary;
    if (body.grounded && land.blocks.some((b) => Math.abs(b.y - body.y) < 1 && body.x - 11 > b.x && body.x + 11 < b.x + b.w)) dry = { x: body.x, y: body.y };
    if (body.y > water + DEEP && gary.down < 0) {
      splash(body.x);
      gary.safe = gary.roll = 0;
      combat.hitGary(1, body.x);
      Object.assign(body, { x: dry.x, y: dry.y, vx: 0, vy: 0 });
      gary.safe = Math.max(gary.safe, 1.5);
    }
    for (const f of w.foes) {
      if (f.gone || f.body.y < water + DEEP || f.kind === "drone" || f.kind === "hauler") continue;
      splash(f.body.x);
      f.gone = true;
      w.stats.robots++;
    }
  }

  /** Los que llegan del cielo: al tocar el piso se siente. */
  function touchDown() {
    w.landing = w.landing.filter((f) => {
      if (f.gone) return false;
      if (!f.body.grounded) return true;
      audio.stomp(0.6);
      effects.fx.shake(0.22);
      for (const d of [-1, 1]) effects.dust(f.body.x + d * 5, f.body.y, d, 6);
      return false;
    });
  }

  function step(c: Command, dt: number) {
    age(dt);
    const active = !w.lost && w.won < 0;
    if (active) w.stats.time += dt;
    // con la cápsula encima, al llegar sigue caminando solo
    const orders: Command = active ? c : { ...NOTHING, x: w.won >= 0 && plan.exit !== undefined ? 1 : 0 };
    if (orders.carryPressed && !w.squad.help(w)) {
      if (gary.loaded) pack.setDown();
      else pack.lift();
    }
    moveGary(orders, dt);
    if (active) combat.shoot(orders, dt);
    pack.sync();
    const { landed } = stepCapsule(capsule, land, pack.near(), dt);
    if (landed) { audio.thud(); effects.fx.shake(0.2); effects.dust(capsule.body.x, capsule.body.y, 0, 9); if (landed > 1) combat.hitCapsule(FALL_WEAR, capsule.body.x, capsule.body.y - 10); }
    if (active) {
      pack.share(dt);
      director.step(w, dt);
      reachThings();
    }
    for (const f of [...w.foes]) {
      if (f.gone) continue;
      f.flash = Math.max(0, f.flash - dt);
      f.stun = Math.max(0, f.stun - dt);
      f.step(w, dt);
      if (f.health <= 0 && !f.gone) combat.fell(f);
    }
    touchDown();
    sink();
    w.foes = w.foes.filter((f) => !f.gone);
    w.squad.step(w, dt);
    w.front.step(w, dt);
    if (active) w.fall?.step(w, dt);
    combat.stepShots(dt);
    w.barrage.step(w, active ? (w.fall?.siege ?? plan.barrages.find((b) => gary.body.x > b.from && gary.body.x < b.to) ?? null) : null, dt);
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
