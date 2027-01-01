import type { Vec } from "@/core/clay";
import { chase, clamp, goTo, mix } from "@/core/draw";
import type { WeaponId } from "@/art/gary/weapons";
import type { RifleMode } from "@/game/arsenal";
import { createBody, moveBody, onLedge, type Body, type Land } from "@/game/body";

/** Cómo se mueve Gary. No dispara, no suena ni se dibuja: devuelve lo que pasó y otro lo decora. */

const SIZE = { w: 9, h: 21, low: 13 };
/** Con la cápsula a cuestas pesa: corre y salta menos, pero salta. */
const FREE = { run: 124, accel: 1500, stop: 1900, air: 1250, jump: -346 };
const LOADED = { run: 90, accel: 950, stop: 1300, air: 820, jump: -302 };
/**
 * La curva del salto es una sola, sin escalones: la gravedad pasa de `up` a `fall` de a poco. Soltar el botón la corta, pero
 * nunca antes de `least`: hasta un toque alcanza para pasar por arriba de un tiro.
 */
const GRAVITY = { up: 1010, fall: 1330, cut: 2400, ease: 130, max: 390 };
const LEAST = 0.075;
const COYOTE = 0.1;
const BUFFER = 0.13;
/** La rodada pasa entre los tiros. En el aire se puede una vez por salto; con la cápsula es una zancada, más corta. */
const ROLL = { speed: 225, time: 0.34, rest: 0.2 };
const LUNGE = { speed: 178, time: 0.3, rest: 0.42 };
/** Un resto de invulnerabilidad al terminar: que no lo agarre justo al pararse. */
const AFTER_ROLL = 0.07;
const HURT = { safe: 1.35, push: 95, lift: -115 };
export const MAX_HEALTH = 6;
/** Cerca de la cápsula las heridas cierran: segundos sin recibir daño por cada punto. */
const MEND_EVERY = 5;
/** Cuánto sigue con el arma en alto después de tirar. */
export const READY = 0.7;

/** A los costados siempre; para arriba siempre; para abajo, solo en el aire. */
export type Aim = "side" | "up" | "down";
export type Orders = { x: -1 | 0 | 1; up: boolean; down: boolean; jump: boolean; jumpPressed: boolean; rollPressed: boolean };
export type Happened = "jump" | "land" | "hardLand" | "step" | "roll" | "drop";

export type Gary = {
  body: Body;
  dir: 1 | -1;
  health: number;
  mend: number;
  /** Segundos que le quedan sin poder recibir daño. */
  safe: number;
  sinceHurt: number;
  aim: Aim;
  /** Ángulo del caño respecto de donde mira: -90° arriba, 90° abajo. Llega rápido, pero llega; solo es dibujo. */
  angle: number;
  low: boolean;
  /** Segundos de rodada que quedan, y de descanso hasta la próxima. */
  roll: number;
  rollTime: number;
  rollRest: number;
  rollBuffer: number;
  /** Ya rodó en este salto. */
  airRolled: boolean;
  coyote: number;
  buffer: number;
  /** Segundos desde que saltó. */
  sinceJump: number;
  /** Camino recorrido, para el paso. */
  stride: number;
  weapon: WeaponId;
  /** Segundos que sigue con el rifle en la mano, y con el arma en alto, después de tirar. */
  rifleOut: number;
  ready: number;
  kick: number;
  cool: number;
  ammo: number;
  mode: RifleMode;
  loaded: boolean;
  scarf: Vec[];
  /** Cayó: segundos desde entonces, o -1. */
  down: number;
  squash: number;
};

const SCARF = 7;
export const createGary = (x: number, y: number): Gary => ({
  body: createBody(x, y, SIZE.w, SIZE.h), dir: 1, health: MAX_HEALTH, mend: 0, safe: 0, sinceHurt: 99, aim: "side", angle: 0, low: false, roll: 0, rollTime: ROLL.time, rollRest: 0, rollBuffer: 0, airRolled: false, coyote: 0, buffer: 0, sinceJump: 9, stride: 0,
  weapon: "pistol", rifleOut: 0, ready: 0, kick: 0, cool: 0, ammo: 0, mode: "burst", loaded: false, scarf: Array.from({ length: SCARF }, () => ({ x, y: y - 19 })), down: -1, squash: 0,
});

export const isSafe = (p: Gary) => p.safe > 0 || p.roll > 0 || p.down >= 0;
export const AIM_VECTOR: Record<Aim, (dir: 1 | -1) => Vec> = { side: (dir) => ({ x: dir, y: 0 }), up: () => ({ x: 0, y: -1 }), down: () => ({ x: 0, y: 1 }) };
const ANGLE_OF: Record<Aim, number> = { side: 0, up: -Math.PI / 2, down: Math.PI / 2 };

// ---------- de dónde salen los tiros y dónde le pegan ----------

/** La punta del caño: el centro del arco y cuánto se estira hacia cada lado, desde los pies. */
const MUZZLE: Record<WeaponId, { x: number; y: number; low: number; side: number; up: number; down: number }> = {
  pistol: { x: 6, y: -17, low: -8, side: 10, up: 18, down: 13 },
  rifle: { x: 6, y: -16, low: -8, side: 13, up: 21, down: 17 },
};
/** Mirando a la derecha. La usan el tiro y el dibujo: salen siempre del mismo lugar. */
export function muzzleOf(p: Gary, angle: number): Vec {
  const m = MUZZLE[p.weapon];
  const sin = Math.sin(angle);
  return { x: m.x + Math.cos(angle) * m.side, y: (p.low ? m.low : m.y) + sin * (sin < 0 ? m.up : m.down) };
}
export function muzzleAt(p: Gary): Vec {
  const m = muzzleOf(p, ANGLE_OF[p.aim]);
  return { x: p.body.x + m.x * p.dir, y: p.body.y + m.y };
}

/** Donde cuenta un golpe: más chico que el dibujo, y en el aire sin las piernas. */
export function hurtBox(p: Gary): Body {
  const { body } = p;
  if (p.low) return { ...body, w: 7, h: 10 };
  return body.grounded ? { ...body, w: 7, h: 18 } : { ...body, y: body.y - 5, w: 6, h: 14 };
}

// ---------- un paso ----------

function steer(p: Gary, o: Orders, dt: number) {
  const { body } = p;
  const ways = p.loaded ? LOADED : FREE;
  const goal = p.low ? 0 : o.x * ways.run;
  const rate = !body.grounded ? ways.air : goal === 0 || Math.sign(goal) !== Math.sign(body.vx) ? ways.stop : ways.accel;
  body.vx = goTo(body.vx, goal, rate * dt);
}

/** Cabe parado donde está. */
const roomToStand = (body: Body, land: Land) => !land.blocks.some((r) => body.x + SIZE.w / 2 > r.x && body.x - SIZE.w / 2 < r.x + r.w && body.y > r.y + 0.1 && body.y - SIZE.h < r.y + r.h);

function startRoll(p: Gary, o: Orders) {
  if (o.x) p.dir = o.x;
  p.rollTime = p.roll = (p.loaded ? LUNGE : ROLL).time;
  p.buffer = p.rollBuffer = 0;
  if (p.body.grounded) return;
  p.airRolled = true;
  // en el aire frena la caída: da tiempo
  p.body.vy = clamp(p.body.vy, -140, 20);
}

export function stepGary(p: Gary, o: Orders, land: Land, dt: number): Happened[] {
  const out: Happened[] = [];
  const { body } = p;
  const less = (v: number) => Math.max(0, v - dt);
  p.safe = less(p.safe);
  p.cool = less(p.cool);
  p.rollRest = less(p.rollRest);
  p.rifleOut = less(p.rifleOut);
  p.ready = less(p.ready);
  p.sinceHurt += dt;
  p.sinceJump += dt;
  p.kick = chase(p.kick, 0, 20, dt);
  p.squash = Math.max(0, p.squash - dt * 5.5);
  p.coyote = body.grounded ? COYOTE : less(p.coyote);
  p.buffer = o.jumpPressed ? BUFFER : less(p.buffer);
  p.rollBuffer = o.rollPressed ? BUFFER : less(p.rollBuffer);
  if (body.grounded) p.airRolled = false;

  const ways = p.loaded ? LOADED : FREE;
  const through = o.down && onLedge(body, land);
  const mayRoll = body.grounded || (!p.loaded && !p.airRolled);
  if (p.roll > 0) {
    p.roll = less(p.roll);
    const way = p.loaded ? LUNGE : ROLL;
    body.vx = p.dir * way.speed * (p.roll > 0.07 ? 1 : 0.62);
    if (p.roll <= 0) { p.rollRest = way.rest; p.safe = Math.max(p.safe, AFTER_ROLL); }
  } else if (p.rollBuffer > 0 && mayRoll && p.rollRest <= 0) {
    startRoll(p, o);
    out.push("roll");
  } else {
    if (o.x) p.dir = o.x;
    if (p.buffer > 0 && p.coyote > 0) {
      p.buffer = p.coyote = 0;
      body.grounded = false;
      if (through) body.drop = 0.2;
      else { body.vy = ways.jump; p.sinceJump = 0; }
      out.push(through ? "drop" : "jump");
    }
    steer(p, o, dt);
  }

  const cut = body.vy < 0 && !o.jump && p.sinceJump > LEAST && p.sinceJump < 1;
  const pull = cut ? GRAVITY.cut : mix(GRAVITY.up, GRAVITY.fall, clamp(body.vy / GRAVITY.ease, 0, 1));
  body.vy = Math.min(GRAVITY.max, body.vy + pull * (p.roll > 0 && !body.grounded ? 0.55 : 1) * dt);

  const wasUp = !body.grounded;
  const speed = body.vy;
  const before = body.x;
  const rolling = p.roll > 0 && !p.loaded;
  p.low = ((o.down && body.grounded) || rolling || (p.low && !roomToStand(body, land))) && (body.grounded || rolling);
  body.h = p.low ? SIZE.low : SIZE.h;
  moveBody(body, land, dt);
  if (wasUp && body.grounded) {
    out.push(speed > 340 ? "hardLand" : "land");
    p.squash = 1;
  }
  if (body.grounded && p.roll <= 0) {
    const half = p.loaded ? 20 : 29;
    const was = Math.floor(p.stride / half);
    p.stride += Math.abs(body.x - before);
    if (Math.floor(p.stride / half) !== was) out.push("step");
    if (Math.abs(body.vx) < 6) p.stride = 0;
  }
  p.aim = o.up ? "up" : o.down && !body.grounded ? "down" : "side";
  p.angle = chase(p.angle, ANGLE_OF[p.aim], 36, dt);
  return out;
}

/** Recibe un golpe desde `fromX`. Devuelve si le hizo algo. */
export function hurtGary(p: Gary, amount: number, fromX: number): boolean {
  if (isSafe(p)) return false;
  p.health = Math.max(0, p.health - amount);
  p.safe = HURT.safe;
  p.sinceHurt = 0;
  p.mend = 0;
  const away = Math.sign(p.body.x - fromX) || -p.dir;
  p.body.vx = away * HURT.push * (p.loaded ? 0.5 : 1);
  p.body.vy = p.loaded ? HURT.lift * 0.5 : HURT.lift;
  p.body.grounded = false;
  p.sinceJump = 9;
  if (p.health <= 0) p.down = 0;
  return true;
}

/** Al lado de la cápsula se va curando. Devuelve si recuperó un punto. */
export function mendGary(p: Gary, near: boolean, dt: number): boolean {
  if (!near || p.health >= MAX_HEALTH || p.health <= 0 || p.sinceHurt < 2.5) {
    p.mend = 0;
    return false;
  }
  p.mend += dt;
  if (p.mend < MEND_EVERY) return false;
  p.mend = 0;
  p.health++;
  return true;
}

/** La nuca, de donde sale la bufanda, desde los pies. */
const nape = (p: Gary): Vec => (p.low ? { x: 0, y: -9 } : { x: p.loaded ? 3 : Math.abs(p.body.vx) > 30 ? 1.4 : -0.6, y: p.loaded ? -18 : -19.5 });

/** La bufanda sigue a la nuca como una soga: cada tramo con su peso, su viento y su largo. */
export function stepScarf(p: Gary, dt: number, wind: number, t: number) {
  const s = p.scarf;
  const { body } = p;
  const from = nape(p);
  s[0] = { x: body.x + from.x * p.dir, y: body.y + from.y };
  const long = p.loaded ? 1.1 : 2.7;
  for (let i = 1; i < s.length; i++) {
    const loose = i / (s.length - 1);
    const fast = Math.min(1, Math.abs(body.vx) / 110);
    const gust = Math.sin(t * (6 + fast * 9) - i * 1.05) * (14 + fast * 74) * (0.35 + loose);
    s[i].x += -p.dir * (wind + fast * 12) * dt * 2.4;
    s[i].y += (78 - fast * 64 + gust - clamp(body.vy, -200, 220) * 0.5) * dt;
    const [dx, dy] = [s[i].x - s[i - 1].x, s[i].y - s[i - 1].y];
    const d = Math.hypot(dx, dy) || 1;
    if (d > long) { s[i].x = s[i - 1].x + (dx / d) * long; s[i].y = s[i - 1].y + (dy / d) * long; }
  }
}
