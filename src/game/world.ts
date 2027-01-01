import { clamp, dot, rand, type G } from "@/core/draw";
import { PAL } from "@/core/palette";
import { PACK } from "@/art/garyDraw";
import type { GameAudio } from "@/audio";
import { MAX_CHARGE, CHARGE_RATE, PISTOL, PULSE, RIFLE, nextMode, type Gun } from "@/game/arsenal";
import { createBarrage, type Barrage } from "@/game/barrage";
import { blocked, midY, touches, type Body, type Land } from "@/game/body";
import { createCapsule, exposed, hurtCapsule, powerOf, stepCapsule, MAX_LIGHT, type Capsule } from "@/game/capsule";
import { createDirector, type Director } from "@/game/director";
import { createEffects, type Effects } from "@/game/effects";
import { FOES } from "@/game/foes";
import type { Foe, Hit } from "@/game/foes/foe";
import { AIM_VECTOR, MAX_HEALTH, createGary, hurtGary, isSafe, mendGary, muzzleAt, stanceOf, stepGary, stepScarf, type Gary, type Orders } from "@/game/gary";
import { createItems, type Items } from "@/game/items";
import { createShots, type Shot, type Shots } from "@/game/shots";
import { garyBody } from "@/art/garyArt";
import type { LevelPlan, Spawn } from "@/levels/types";

/** El nivel vivo: quién está, qué pasa en cada paso y quién lastima a quién. No dibuja la escena ni sabe de pantallas. */

export type Command = Orders & { pistol: boolean; rifle: boolean; riflePressed: boolean; carryPressed: boolean; modePressed: boolean };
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
  /** El último refugio prendido, o -1. */
  refuge: number;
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
  /** Una explosión alcanza a todos. */
  blast: (x: number, y: number, radius: number, power: number) => void;
  /** Una pata de la máquina, y el rayo de las naves. */
  crush: (x: number, ground: number, reach: number) => void;
  scorch: (x: number, half: number) => void;
  topple: (x: number, ground: number, dir: 1 | -1) => void;
};

/** Lo que le saca a la cápsula cada cosa, sobre 100. */
const WEAR = { bolt: 6, blast: 11, crush: 15, ray: 13, fall: 5 };
/** Entre un golpe y otro aguanta un momento: una ráfaga no la apaga de una. */
const GRACE = 0.4;
const BLAST_TO_FOES = 6;
/** Hasta dónde se puede alejar de la cápsula. */
const LEASH = 196;
const NEAR_CAPSULE = 46;
const PICK_REACH = { x: 21, y: 16 };
const NOTICE_TIME = 2.1;
const TIP_TIME = 6.5;
const RIFLE_STAYS = 0.9;

export function createWorld(plan: LevelPlan, audio: GameAudio, from = -1): World {
  const land: Land = { blocks: [...plan.blocks], ledges: plan.ledges };
  const start = from >= 0 ? plan.checkpoints[from] : plan.start;
  const gary = createGary(start.x, start.y);
  const capsule = createCapsule(plan.capsule.x, plan.capsule.y);
  const effects = createEffects();
  const shots = createShots();
  const director = createDirector(plan);
  const tips = [...plan.tips].sort((a, b) => a.at - b.at);
  let nextTip = 0;
  let sinceLeash = 99;
  let dry = 0;

  const w: World = {
    plan, land, gary, capsule, foes: [], shots, effects, barrage: createBarrage(), director, items: createItems(plan, land), audio, t: 0,
    view: { x: 0, y: 0, w: 320, h: 180 }, bounds: { from: 0, to: plan.w },
    refuges: plan.checkpoints.map((c, i) => ({ ...c, lit: i <= from })), refuge: from, wrecks: [], notice: null, tip: null, lost: null, won: -1, stats: { time: 0, robots: 0, capsuleHits: 0 },
    step, say, spawn, lose, blast, crush, scorch, topple,
  };

  if (from >= 0) {
    capsule.state = "carried";
    gary.loaded = true;
    gary.charge = MAX_CHARGE;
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
    audio.lift();
    effects.fx.flash(body.x, body.y - 16, 110, 0.5, "ember");
    if (first) effects.fx.burst(body.x, body.y - 16, PAL.emberLight, 24, 90, 10);
    syncPack();
  }

  function setDown() {
    if (!gary.loaded) return;
    gary.loaded = false;
    capsule.state = "placed";
    const { body } = gary;
    // atrás suyo; si no entra, donde haya lugar
    const fits = (x: number) => !land.blocks.some((r) => x + 9 > r.x && x - 9 < r.x + r.w && body.y - 1 > r.y && body.y - 31 < r.y + r.h);
    const x = [-gary.dir * PACK.back, 0, gary.dir * PACK.back].map((k) => body.x + k).find(fits) ?? body.x;
    Object.assign(capsule.body, { x, y: body.y - 1, vx: body.vx * 0.3, vy: Math.max(0, body.vy * 0.4), grounded: false, drop: 0 });
    audio.setDown();
  }

  function hitCapsule(amount: number, x: number, y: number) {
    if (capsule.light <= 0 || w.won >= 0 || capsule.sinceHit < GRACE) return;
    w.stats.capsuleHits++;
    audio.glass();
    effects.fx.burst(x, y, PAL.emberLight, 7, 80);
    effects.fx.flash(x, y, 40, 0.2, "ember");
    if (hurtCapsule(capsule, amount)) lose("light");
  }

  function hitGary(amount: number, x: number) {
    if (!hurtGary(gary, amount, x)) return false;
    audio.hurt();
    effects.fx.shake(0.45);
    effects.fx.hitstop(0.06);
    effects.fx.haptic(40);
    effects.fx.burst(gary.body.x, midY(gary.body), PAL.paint, 9, 90);
    if (gary.health <= 0) {
      if (gary.loaded) setDown();
      lose("gary");
    }
    return true;
  }

  // ---------- disparar ----------

  function fire(gun: Gun) {
    const { body } = gary;
    const way = AIM_VECTOR[gary.aim](gary.dir);
    let tip = muzzleAt(gary);
    // contra una pared, el tiro sale del cuerpo
    if (blocked(land, body.x, tip.y, tip.x, tip.y)) tip = { x: body.x, y: tip.y };
    shots.fire(gun, tip.x, tip.y, way.x, way.y);
    effects.glint(tip.x, tip.y, way.x, way.y, gun.kind === "pistol" ? 7 : 13, gun.tint);
    effects.fx.shake(gun.shake);
    gary.cool = gun.every;
    gary.kick = gun.kind === "pistol" ? 2 : 4;
    if (gary.aim === "side") body.vx -= gary.dir * gun.recoil * (body.grounded ? 0.5 : 1);
    else if (gary.aim === "down") body.vy = gun.kind === "pistol" ? Math.max(-40, body.vy - gun.lift * (gary.loaded ? 0.5 : 1)) : Math.min(body.vy, 0) * 0.4 - gun.lift;
    effects.shell(body.x + gary.dir * 3, body.y - 14, gary.dir);
  }

  function shoot(c: Command, dt: number) {
    dry = Math.max(0, dry - dt);
    if (c.modePressed) {
      gary.mode = nextMode(gary.mode);
      audio.mode();
    }
    // el rifle pide las dos manos: si la lleva encima, primero la apoya
    if (c.riflePressed && gary.loaded && gary.charge >= RIFLE[gary.mode].cost) setDown();
    if (gary.roll > 0 || gary.cool > 0) return;
    if (c.rifle && !gary.loaded) {
      const gun = RIFLE[gary.mode];
      gary.weapon = "rifle";
      gary.rifleOut = RIFLE_STAYS;
      if (gary.charge >= gun.cost) {
        gary.charge -= gun.cost;
        fire(gun);
        audio.rifle(gary.mode);
      } else if (dry <= 0) {
        dry = 0.45;
        audio.dry();
        say("empty");
      }
      return;
    }
    if (c.riflePressed && gary.loaded) { audio.dry(); say("empty"); }
    if (c.pistol) {
      gary.weapon = "pistol";
      gary.rifleOut = 0;
      fire(PISTOL);
      audio.pistol();
    } else if (gary.rifleOut <= 0) gary.weapon = "pistol";
  }

  // ---------- quién lastima a quién ----------

  function fell(f: Foe) {
    f.gone = true;
    w.stats.robots++;
    const pic = f.picture();
    const big = !!f.boss;
    if (pic && !big) effects.shatter(pic, f.body.x - pic.width / 2, f.body.y - pic.height, f.body.vx * 0.4);
    effects.boom(f.body.x, midY(f.body), big ? 1.6 : 0.62);
    effects.fx.hitstop(big ? 0.25 : 0.035);
    effects.fx.shake(big ? 1 : 0.28);
    audio.robotDown(big);
    w.items.scatter(f.body.x, midY(f.body), big ? 10 : f.kind === "mine" ? 0 : f.kind === "drone" ? 1 : 2);
    f.onEnd?.(w);
  }

  function hitFoe(f: Foe, hit: Hit): "through" | "stopped" | "bounced" {
    const damage = f.soak ? f.soak(hit) : hit.damage;
    if (damage <= 0) {
      audio.ricochet();
      effects.fx.burst(hit.x, hit.y, PAL.gold, 3, 110);
      return "bounced";
    }
    f.health -= damage;
    f.flash = 0.07;
    effects.fx.burst(hit.x, hit.y, damage < hit.damage * 0.5 ? PAL.metalLight : PAL.gold, damage >= 4 ? 8 : 3, 120);
    if (!f.boss) f.body.vx += Math.sign(hit.dx) * Math.min(60, damage * 14);
    if (f.health <= 0) fell(f);
    else if (damage < hit.damage * 0.5) audio.ricochet();
    else audio.hitMetal();
    return "stopped";
  }

  function pulse(x: number, y: number) {
    audio.pulse();
    effects.fx.flash(x, y, PULSE.radius * 2, 0.4, "life", 1);
    effects.fx.shake(0.3);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      effects.fx.particles.push({ x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 8, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, life: 0.3, max: 0.3, color: i % 3 ? "#5dffa8" : PAL.bone, grav: 0, size: 2 });
    }
    for (const f of w.foes) {
      if (f.gone || !touches(f.body, x, y, PULSE.radius)) continue;
      hitFoe(f, { damage: 1, kind: "pulse", x: f.body.x, y: midY(f.body), dx: 0, dy: 0 });
      if (f.gone) continue;
      f.stun = f.boss ? PULSE.stun * 0.6 : PULSE.stun;
      f.busy = false;
      f.onStun?.(w);
    }
    // también corta los tiros que vienen
    for (const s of shots.list) if (!s.mine && Math.hypot(s.x - x, s.y - y) < PULSE.radius) s.gone = true;
  }

  const inWall = (s: Shot) => land.blocks.some((r) => s.x > r.x && s.x < r.x + r.w && s.y > r.y && s.y < r.y + r.h);

  /** Devuelve si el tiro se termina ahí. */
  function shotHits(s: Shot): boolean {
    if (s.mine) {
      for (const f of w.foes) {
        if (f.gone || s.through.has(f) || !touches(f.body, s.x, s.y, s.r)) continue;
        if (s.kind === "pulse") { pulse(s.x, s.y); return true; }
        s.through.add(f);
        hitFoe(f, { damage: s.damage, kind: s.kind as Gun["kind"], x: s.x, y: s.y, dx: s.vx, dy: Math.abs(s.vy) > Math.abs(s.vx) ? s.vy : 0 });
        if (s.kind !== "pierce") return true;
      }
      if (w.items.strike(w, s.x, s.y, s.r, s.damage)) {
        if (s.kind === "pulse") pulse(s.x, s.y);
        if (s.kind !== "pierce") return true;
      }
    } else {
      if (gary.down < 0 && !isSafe(gary) && touches(gary.body, s.x, s.y, s.r)) {
        hitGary(s.damage, s.x - s.vx);
        return true;
      }
      const boxed = exposed(capsule) || capsule.state === "carried";
      if (boxed && !(capsule.state === "carried" && isSafe(gary)) && touches(capsule.body, s.x, s.y, s.r)) {
        hitCapsule(WEAR.bolt, s.x, s.y);
        return true;
      }
    }
    if (!inWall(s)) return false;
    if (s.kind === "pulse") pulse(s.x, s.y);
    else {
      effects.fx.burst(s.x, s.y, s.mine ? PAL.gold : PAL.rose, s.kind === "pierce" ? 10 : 3, 90);
      if (s.mine && s.kind === "pistol" && rand(s.x) > 0.6) audio.ricochet();
    }
    return true;
  }

  function blast(x: number, y: number, radius: number, power: number) {
    effects.boom(x, y, radius / 26);
    effects.fx.shake(0.5);
    audio.blast(Math.abs(x - gary.body.x) < 130);
    if (touches(gary.body, x, y, radius)) hitGary(power, x);
    if ((exposed(capsule) || (capsule.state === "carried" && !isSafe(gary))) && touches(capsule.body, x, y, radius)) hitCapsule(WEAR.blast, capsule.body.x, midY(capsule.body));
    for (const f of [...w.foes]) if (!f.gone && touches(f.body, x, y, radius)) hitFoe(f, { damage: BLAST_TO_FOES, kind: "blast", x: f.body.x, y: midY(f.body), dx: f.body.x - x, dy: 0 });
    for (const c of [...w.items.crates]) if (Math.hypot(c.rect.x + 8 - x, c.rect.y + 8 - y) < radius + 8) w.items.strike(w, c.rect.x + 8, c.rect.y + 8, 1, 9);
  }

  const under = (b: Body, x: number, reach: number) => Math.abs(b.x - x) < reach + b.w / 2;
  function crush(x: number, ground: number, reach: number) {
    if (under(gary.body, x, reach) && gary.body.y > ground - 8) hitGary(1, x);
    if (exposed(capsule) && under(capsule.body, x, reach) && capsule.body.y > ground - 10) hitCapsule(WEAR.crush, capsule.body.x, midY(capsule.body));
  }
  function scorch(x: number, half: number) {
    if (under(gary.body, x, half - 2)) hitGary(1, x);
    if (capsule.state !== "waiting" && !(capsule.state === "carried" && gary.safe > 0) && under(capsule.body, x, half - 4)) hitCapsule(WEAR.ray, capsule.body.x, midY(capsule.body));
    for (const f of [...w.foes]) if (!f.gone && !f.boss && under(f.body, x, half)) hitFoe(f, { damage: 9, kind: "blast", x: f.body.x, y: midY(f.body), dx: 0, dy: 1 });
  }
  function topple(x: number, ground: number, dir: 1 | -1) {
    w.wrecks.push({ x, y: ground, dir, age: 0 });
    shots.clear();
    w.barrage.clear();
    for (const f of w.foes) if (!f.gone && !f.boss) f.health = 0;
  }

  // ---------- un paso ----------

  function moveGary(c: Command, dt: number) {
    const happened = stepGary(gary, c, land, dt);
    const { body } = gary;
    for (const e of happened) {
      if (e === "jump") { audio.jump(gary.loaded); effects.fx.puff(body.x, body.y, PAL.ash, 4, 50); }
      if (e === "land" || e === "hardLand") { audio.land(e === "hardLand" || gary.loaded); effects.fx.puff(body.x, body.y, PAL.ash, e === "hardLand" ? 8 : 4, 70); if (gary.loaded) effects.fx.shake(0.16); }
      if (e === "step") { audio.step(gary.loaded); if (gary.loaded) effects.fx.puff(body.x, body.y, PAL.ashDark, 1, 20); }
      if (e === "roll") { audio.roll(); effects.fx.puff(body.x, body.y, PAL.ash, 6, 60); }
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

  function share(dt: number) {
    if (near() && capsule.light > 0) {
      const was = gary.charge;
      gary.charge = Math.min(MAX_CHARGE, gary.charge + (gary.loaded ? CHARGE_RATE.carried : CHARGE_RATE.near) * dt);
      if (was < MAX_CHARGE && gary.charge >= MAX_CHARGE) audio.charged();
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

  function step(c: Command, dt: number) {
    w.t += dt;
    if (w.notice && (w.notice.age += dt) > NOTICE_TIME) w.notice = null;
    if (w.tip && (w.tip.age += dt) > TIP_TIME) w.tip = null;
    if (w.lost) w.lost.age += dt;
    if (w.won >= 0) w.won += dt;
    if (gary.down >= 0) gary.down += dt;
    const active = !w.lost && w.won < 0;
    if (active) w.stats.time += dt;
    const orders: Command = active ? c : { x: w.won >= 0 ? 1 : 0, up: false, down: false, jump: false, jumpPressed: false, rollPressed: false, pistol: false, rifle: false, riflePressed: false, carryPressed: false, modePressed: false };
    if (orders.carryPressed) {
      if (gary.loaded) setDown();
      else lift();
    }
    moveGary(orders, dt);
    if (active) shoot(orders, dt);
    syncPack();
    const { landed } = stepCapsule(capsule, land, near(), dt);
    if (landed) { audio.thud(); effects.fx.shake(0.2); effects.fx.puff(capsule.body.x, capsule.body.y, PAL.ash, 8, 70); if (landed > 1) hitCapsule(WEAR.fall, capsule.body.x, capsule.body.y - 10); }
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
      if (f.health <= 0 && !f.gone) fell(f);
    }
    w.foes = w.foes.filter((f) => !f.gone);
    shots.step(dt, shotHits, (s) => { if (s.kind === "pulse") pulse(s.x, s.y); });
    w.barrage.step(w, active ? (plan.barrages.find((b) => gary.body.x > b.from && gary.body.x < b.to) ?? null) : null, dt);
    w.items.step(w, dt);
    for (const k of w.wrecks) stepWreck(k, dt);
    effects.step(land, dt);
    const pose = garyBody(stanceOf(gary));
    stepScarf(gary, { x: gary.body.x + pose.nape.x * gary.dir, y: gary.body.y + pose.nape.y }, dt, 10, w.t);
  }

  /** Mientras se desploma sigue explotando por dentro. */
  function stepWreck(k: World["wrecks"][number], dt: number) {
    const was = k.age;
    k.age += dt;
    for (const at of [0.25, 0.5, 0.72, 0.95, 1.25]) if (was < at && k.age >= at) {
      effects.boom(k.x + (rand(at * 9) - 0.5) * 46, k.y - 14 - rand(at * 5) * 34, 0.5 + rand(at) * 0.5);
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
