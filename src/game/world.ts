import { clamp, dot, goTo, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import type { GameAudio } from "@/audio";
import { REFUGE_AMMO, START_AMMO, type Kit, type RifleMode } from "@/game/arsenal";
import { createBarrage, type Barrage } from "@/game/barrage";
import type { Land } from "@/game/body";
import { createCapsule, inPlay, powerOf, stepCapsule, MAX_LIGHT, type Capsule } from "@/game/capsule";
import { createCombat, type Combat } from "@/game/combat";
import { createDirector, type Director } from "@/game/director";
import { createEffects, type Effects } from "@/game/effects";
import { createFall, type Fall } from "@/game/fall";
import { createFarewells, endOf, settle, type Farewells } from "@/game/farewells";
import { FOES } from "@/game/foes";
import type { Foe } from "@/game/foes/foe";
import { createFront, type Front } from "@/game/front";
import { createGary, stepGary, stepScarf, type Gary, type Orders } from "@/game/gary";
import { createItems, type Items } from "@/game/items";
import { createLift, type Lift } from "@/game/lift";
import { createMachines, type Machines } from "@/game/machines";
import { createSquad, type Squad } from "@/game/mates";
import { createRide, type Ride } from "@/game/ride";
import { createPack } from "@/game/pack";
import { createShots, type Shots } from "@/game/shots";
import { createTrains, type Trains } from "@/game/trains";
import { bombsOf, createVigil, type Vigil } from "@/game/vigil";
import { createWake, type Wake } from "@/game/wake";
import { createWater, type Water } from "@/game/water";
import type { LevelPlan, Sky, Spawn } from "@/levels/types";

/** El nivel vivo: quién está y qué pasa en cada paso. La pelea está en combat.ts. No dibuja la escena ni sabe de pantallas. */

/** `carryPressed`: el botón de las manos. Carga o apoya la cápsula, y levanta a un compañero. */
export type Command = Orders & { pistol: boolean; rifle: boolean; carryPressed: boolean };
/** Las manos quietas. */
export const NOTHING: Command = { x: 0, up: false, down: false, jump: false, jumpPressed: false, rollPressed: false, pistol: false, rifle: false, carryPressed: false };
/** Por qué se pierde: cayó Gary, se apagó la cápsula o se la llevaron. */
export type Loss = "gary" | "light" | "stolen";
/** Carteles cortos; sus textos están en texts.ts. */
export type NoticeId = "ambush" | "bossIn" | "go" | "stolen" | "empty" | "leash" | "refuge" | "rescued" | "beacon" | "free" | "retreat" | "alarm" | "flood" | "spotted" | "lure";
type View = { x: number; y: number; w: number; h: number };
type WreckMade = "walker" | "keeper" | "borer";
/** Un tacho con fuego, el lugar de una baliza que ya cayó, o la bandera que clava Gary. `age`: segundos desde que se prendió. */
export type Refuge = { x: number; y: number; lit: boolean; made: "fire" | "beacon" | "banner"; age: number };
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
  /** Solo donde se sube en montacargas. */
  lift: Lift | null;
  /** Solo donde se viaja en tren. */
  ride: Ride | null;
  trains: Trains;
  wake: Wake;
  water: Water;
  /** Solo en el último nivel. */
  vigil: Vigil | null;
  machines: Machines;
  farewells: Farewells;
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
  /** Algo que pasa lejos y hay que ver: la cámara se estira hacia ahí mientras queden segundos. */
  focus: { x: number; left: number } | null;
  refuges: Refuge[];
  /** El último refugio prendido, o -1, y con qué estaba armado Gary ahí. */
  refuge: number;
  kit: Kit;
  /** Cuándo apuntó el último robot: se turnan. */
  lastAim: number;
  /** El núcleo recién levantado, para mostrar qué bala quedó puesta. */
  gained: { mode: RifleMode; age: number } | null;
  /** Máquinas de guerra que quedaron tiradas. */
  wrecks: { x: number; y: number; dir: 1 | -1; age: number; made: WreckMade }[];
  /** Segundos desde que se llevaron la cápsula de adonde estaba y suena todo, o -1. */
  alarm: number;
  /** Gary ya está adentro de la de escape, y segundos desde que salió. */
  boarded: boolean;
  launched: number;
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
  /** Recién la encontró. */
  found: () => void;
  topple: (x: number, ground: number, dir: 1 | -1, made?: WreckMade) => void;
  progress: () => Progress;
} & Pick<Combat, "blast" | "crush" | "scorch" | "stamp" | "burn" | "ram" | "bite" | "shove" | "hitGary">;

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
/** Cuánto cae antes de volver, en píxeles debajo del borde de abajo. */
const DEEP = 16;
/** Cada cuánto suena la alarma. */
const SIREN = 2.6;
const SHELTER_REACH = 15;
const HATCH_REACH = 13;

/** `from`: desde qué refugio se sigue y con qué llegó Gary. */
export function createWorld(plan: LevelPlan, audio: GameAudio, from: Progress = FROM_START): World {
  // copias: lo que se rompe en una partida no se rompe en la siguiente
  const land: Land = { blocks: [...plan.blocks], ledges: [...plan.ledges] };
  // las balizas caídas también son refugios
  const spots = [...plan.checkpoints.map(({ x, y, banner }) => ({ x, y, made: banner ? ("banner" as const) : ("fire" as const) })), ...plan.beacons.map(({ x, y }) => ({ x, y, made: "beacon" as const }))];
  const refuges: Refuge[] = spots.map((r, i) => ({ ...r, lit: from.lit.includes(i), age: 99 }));
  const start = refuges[from.last] ?? plan.start;
  /** Sigue desde la vuelta: ya dejó lo que tenía que dejar. */
  const turned = !!plan.checkpoints[from.last]?.back;
  // los que ya se quedaron más atrás
  const passed = (plan.farewells ?? []).filter((f) => endOf(f, plan) <= start.x);
  const gary = createGary(start.x, start.y, plan.health);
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
    plan, land, gary, capsule, squad: createSquad(plan.mates.filter((m) => !passed.some((f) => f.look === m.look)), plan.ground), front: createFront(plan, (i) => refuges[plan.checkpoints.length + i].lit), fall: plan.shelter === undefined ? null : createFall(plan),
    lift: plan.lift ? createLift(plan, start.x > plan.lift.to) : null, ride: plan.ride ? createRide(plan) : null, trains: createTrains(plan.trains), wake: createWake(plan), water: createWater(plan), vigil: plan.vigil ? createVigil(plan, turned) : null, machines: createMachines(plan.machines, land), farewells: createFarewells(plan, start.x),
    foes: [], landing: [], shots: createShots(), effects, barrage: createBarrage(), director, items: createItems(plan, land), audio, t: 0, sky: { ...plan.sky },
    view: { x: 0, y: 0, w: 320, h: 180 }, bounds: { from: 0, to: plan.w }, focus: null,
    refuges, refuge: from.last, kit: { ammo: gary.ammo, mode: gary.mode }, lastAim: -9, gained: null, wrecks: [], alarm: -1, boarded: false, launched: 0, notice: null, tip: null, lost: null, won: -1, stats: { time: 0, robots: 0, capsuleHits: 0 },
    step, say, spawn, rest, win, lose, found, topple, progress: () => ({ last: w.refuge, lit: refuges.flatMap((r, i) => (r.lit ? [i] : [])), kit: w.kit }), blast: unready, crush: unready, scorch: unready, stamp: unready, burn: unready, ram: unready, bite: unready, shove: unready, hitGary: unready,
  };
  const pack = createPack(w);
  const combat = createCombat(w, pack.setDown);
  Object.assign(w, { blast: combat.blast, crush: combat.crush, scorch: combat.scorch, stamp: combat.stamp, burn: combat.burn, ram: combat.ram, bite: combat.bite, shove: combat.shove, hitGary: combat.hitGary });
  w.foes.push(...w.front.beacons.filter((b) => !b.gone));

  if (from.last >= 0) {
    // si se sigue desde más adelante de donde estaba, ya la tiene
    if (plan.capsule && (plan.capsule.carried || start.x > plan.capsule.x)) {
      capsule.state = "carried";
      if (plan.capsule.opens) { w.machines.open(plan.capsule.opens); w.alarm = 0; }
    }
    w.machines.skipTo(start.x);
    for (const f of passed) settle(f, land, w.machines);
    director.skipTo(turned ? Infinity : start.x);
    if (turned) gary.dir = -1;
    while (nextTip < tips.length && tips[nextTip].at <= start.x) nextTip++;
    // los que siguen a Gary arrancan con él
    w.squad.list.filter((m) => m.post === null).forEach((m, i) => Object.assign(m.body, { x: start.x + (i % 2 ? 1 : -1) * (26 + i * 12), y: start.y }));
  }
  // el agua siempre la lleva un poco más adelante
  if (capsule.state === "adrift") capsule.body.x = start.x + 90;
  gary.loaded = capsule.state === "carried";
  pack.sync();

  function say(id: NoticeId) {
    w.notice = { id, age: 0 };
  }
  function spawn(s: Spawn): Foe {
    const flies = s.kind === "drone" || s.kind === "hauler";
    // si hay techo, se descuelgan de ahí
    const roof = Math.max(-999, ...land.blocks.filter((b) => "made" in b && (b.made === "ceiling" || b.made === "vault") && s.x > b.x && s.x < b.x + b.w).map((b) => b.y + b.h));
    const f = FOES[s.kind](s.sky ? { ...s, y: Math.max(w.view.y - 24, roof + 26) } : s);
    w.foes.push(f);
    if (s.sky && !flies) {
      f.body.vy = 250;
      w.landing.push(f);
    }
    return f;
  }
  function lose(why: Loss) {
    if (w.lost || w.won >= 0 || w.vigil?.fall(why)) return;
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
    if (gary.down < 0) gary.health = gary.full;
    capsule.light = Math.min(MAX_LIGHT, capsule.light + 40);
    audio.refuge();
    effects.fx.flash(r.x, r.y - 16, 130, 0.6, "gold");
    effects.fx.burst(r.x, r.y - 16, PAL.gold, 18, 80, 30);
  }

  function found() {
    const opens = plan.capsule?.opens;
    if (!opens) return;
    w.machines.open(opens);
    w.alarm = 0;
    say("alarm");
    audio.alarm();
  }

  function topple(x: number, ground: number, dir: 1 | -1, made: WreckMade = "walker") {
    w.wrecks.push({ x, y: ground, dir, age: 0, made });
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
      if (r.lit || r.made === "beacon" || plan.checkpoints[i]?.back || Math.abs(r.x - body.x) > 14 || Math.abs(r.y - body.y) > 30 || (inPlay(capsule) && Math.abs(capsule.body.x - r.x) > 60)) return;
      rest(i);
      say("refuge");
    });
    while (nextTip < tips.length && body.x >= tips[nextTip].at) w.tip = { id: tips[nextTip++].text, age: 0 };
    if (plan.hatch && gary.loaded && body.grounded && Math.abs(body.x - plan.hatch.x) < HATCH_REACH && Math.abs(body.y - plan.hatch.y) < 12) return win();
    if (plan.exit !== undefined && gary.loaded && body.x > plan.exit && !director.arena()) { if (w.farewells.leave(w)) win(); }
    else if (plan.shelter !== undefined) { if (w.fall?.running() && body.grounded && Math.abs(body.x - plan.shelter) < SHELTER_REACH) win(); }
    else if (w.front.clear > ADMIRE) win();
  }

  function age(dt: number) {
    w.t += dt;
    if (w.notice && (w.notice.age += dt) > NOTICE_TIME) w.notice = null;
    if (w.tip && (w.tip.age += dt) > TIP_TIME) w.tip = null;
    if (w.gained && (w.gained.age += dt) > GAINED_TIME) w.gained = null;
    if (w.focus && (w.focus.left -= dt) <= 0) w.focus = null;
    if (w.lost) w.lost.age += dt;
    if (w.won >= 0) w.won += dt;
    if (gary.down >= 0) gary.down += dt;
    for (const r of refuges) r.age += dt;
    if (w.alarm < 0) return;
    if (Math.floor((w.alarm + dt) / SIREN) !== Math.floor(w.alarm / SIREN)) audio.siren();
    w.alarm += dt;
  }

  /** Hay piso firme a los dos lados de `x`, a esa altura. */
  const firm = (x: number, y: number) => land.blocks.some((b) => Math.abs(b.y - y) < 1 && x - 11 > b.x && x + 11 < b.x + b.w);
  /** El último lugar firme, o el más cercano si ese ya no está. */
  function shore(): { x: number; y: number } {
    for (let d = 0; d < 420; d += 12) for (const x of [dry.x + d, dry.x - d]) if (firm(x, dry.y)) return { x, y: dry.y };
    return dry;
  }

  /** Los huecos no matan, pero cuestan: Gary y la cápsula vuelven al último piso firme, y los robots no salen más. */
  function sink() {
    const { deep } = plan;
    const splash = (x: number, y: number, ink: string) => {
      effects.fx.burst(x, y, ink, 16, 120, 90);
      effects.dust(x, y, 0, 8);
      audio.splash();
    };
    const lost = (b: { y: number }) => b.y > (deep ? deep.y + DEEP : plan.h + 30);
    const { body } = gary;
    if (body.grounded && firm(body.x, body.y)) dry = { x: body.x, y: body.y };
    const foul = w.water.foul(body);
    if ((lost(body) || foul !== null) && gary.down < 0) {
      if (foul !== null) splash(body.x, foul, PAL.rose);
      else if (deep?.made === "water") splash(body.x, deep.y, PAL.waterLight);
      gary.safe = gary.roll = 0;
      // si ahí no había un hueco, se salió del mapa: vuelve, y no le cuesta nada
      if (deep || foul !== null) combat.hitGary(1, body.x);
      Object.assign(body, { ...shore(), vx: 0, vy: 0 });
      gary.safe = Math.max(gary.safe, 1.5);
    }
    // la cápsula nunca se pierde en un pozo
    if (capsule.state === "placed" && lost(capsule.body)) {
      if (deep?.made === "water") splash(capsule.body.x, deep.y, PAL.waterLight);
      Object.assign(capsule.body, { ...shore(), vx: 0, vy: 0, grounded: false });
      combat.hitCapsule(FALL_WEAR, capsule.body.x, capsule.body.y - 10);
    }
    for (const f of w.foes) {
      if (f.gone || !lost(f.body) || f.kind === "drone" || f.kind === "hauler") continue;
      if (deep?.made === "water") splash(f.body.x, deep.y, PAL.waterLight);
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
    w.machines.step(w, dt);
    // con la cápsula encima, al llegar sigue caminando solo
    const orders: Command = active ? (w.farewells.held() || w.vigil?.held() ? NOTHING : c) : { ...NOTHING, x: w.won >= 0 && plan.exit !== undefined && !w.boarded ? 1 : 0 };
    if (orders.carryPressed && !w.squad.help(w) && !w.farewells.grab(w) && !w.machines.use(w) && !w.vigil?.settle(w)) {
      if (gary.loaded) pack.setDown();
      else pack.lift();
    }
    moveGary(orders, dt);
    // por la escalera, a la calle
    if (w.won >= 0 && plan.hatch) Object.assign(gary.body, { x: goTo(gary.body.x, plan.hatch.x - gary.dir * 4, 40 * dt), y: plan.hatch.y - w.won * 34, vy: 0, grounded: false });
    if (active) combat.shoot(orders, dt);
    pack.sync();
    const { landed } = stepCapsule(capsule, land, pack.near(), dt);
    if (landed) { audio.thud(); effects.fx.shake(0.2); effects.dust(capsule.body.x, capsule.body.y, 0, 9); if (landed > 1) combat.hitCapsule(FALL_WEAR, capsule.body.x, capsule.body.y - 10); }
    if (active) {
      // al final ya nada lo cura
      if (w.vigil?.phase !== "stand") pack.share(dt);
      director.step(w, dt);
      reachThings();
    }
    // cuando cae, se quedan todos quietos
    if (w.vigil?.phase !== "end") for (const f of [...w.foes]) {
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
    w.lift?.step(w, dt);
    w.ride?.step(w, dt);
    w.trains.step(w, dt);
    w.wake.step(w, dt);
    w.water.step(w, dt);
    if (active) w.vigil?.step(w, dt);
    w.farewells.step(w, dt);
    if (capsule.state === "sealed" && (w.machines.gate(plan.capsule!.sealed!)?.open ?? 1) > 0.9) {
      capsule.state = "waiting";
      w.tip = { id: "take", age: 0 };
    }
    combat.stepShots(dt);
    const bombs = w.vigil ? bombsOf(w.vigil) : 0;
    w.barrage.step(w, active ? (bombs ? { every: bombs } : w.fall?.siege ?? plan.barrages.find((b) => gary.body.x > b.from && gary.body.x < b.to) ?? null) : null, dt);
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
