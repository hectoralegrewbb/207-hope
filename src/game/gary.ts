import { chase, clamp, goTo } from "@/core/draw";
import type { BodyPose } from "@/art/garyArt";
import { handOf, type Point } from "@/art/garyDraw";
import { muzzleOf, type Stance, type WeaponId } from "@/art/garyArt";
import type { RifleMode } from "@/game/arsenal";
import { createBody, moveBody, onLedge, type Body, type Land } from "@/game/body";

/** Cómo se mueve Gary. No dispara ni suena: devuelve lo que pasó y otro lo decora. */

const SIZE = { w: 9, h: 21, low: 14 };
/** Suelto es rápido y seco; con la cápsula a cuestas pesa, y salta menos. */
const FREE = { run: 112, accel: 1500, stop: 1900, air: 1050, jump: -250 };
const LOADED = { run: 68, accel: 620, stop: 900, air: 520, jump: -206 };
const GRAVITY = { up: 760, apex: 420, fall: 1180, max: 340 };
/** Cerca del punto más alto y con el salto apretado, flota un instante. */
const APEX_SPEED = 42;
const COYOTE = 0.09;
const BUFFER = 0.12;
const ROLL = { speed: 205, time: 0.3, safe: 0.26, rest: 0.34 };
const HURT = { safe: 1.1, push: 120, lift: -130 };
export const MAX_HEALTH = 6;
/** Cerca de la cápsula las heridas cierran: segundos sin recibir daño por cada punto. */
const MEND_EVERY = 5;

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
  /** Ángulo del caño en pantalla: llega rápido a la dirección pedida. Solo es dibujo. */
  tilt: number;
  low: boolean;
  /** Segundos de rodada que quedan, y de descanso hasta la próxima. */
  roll: number;
  rollRest: number;
  coyote: number;
  buffer: number;
  jumpCut: boolean;
  /** Camino recorrido, para el paso. */
  stride: number;
  weapon: WeaponId;
  /** Segundos que sigue con el rifle en la mano después de tirar. */
  rifleOut: number;
  kick: number;
  cool: number;
  charge: number;
  mode: RifleMode;
  loaded: boolean;
  scarf: Point[];
  /** Cayó: segundos desde entonces, o -1. */
  down: number;
  squash: number;
};

const SCARF = 6;
export const createGary = (x: number, y: number): Gary => ({
  body: createBody(x, y, SIZE.w, SIZE.h), dir: 1, health: MAX_HEALTH, mend: 0, safe: 0, sinceHurt: 99, aim: "side", tilt: 0, low: false, roll: 0, rollRest: 0, coyote: 0, buffer: 0, jumpCut: false, stride: 0,
  weapon: "pistol", rifleOut: 0, kick: 0, cool: 0, charge: 0, mode: "pierce", loaded: false, scarf: Array.from({ length: SCARF }, () => ({ x, y: y - 16 })), down: -1, squash: 0,
});

export const isSafe = (p: Gary) => p.safe > 0 || p.down >= 0;
export const AIM_VECTOR: Record<Aim, (dir: 1 | -1) => Point> = { side: (dir) => ({ x: dir, y: 0 }), up: () => ({ x: 0, y: -1 }), down: () => ({ x: 0, y: 1 }) };
const angleOf = (p: Gary) => (p.aim === "up" ? -Math.PI / 2 : p.aim === "down" ? Math.PI / 2 : p.dir > 0 ? 0 : p.tilt > 0 ? Math.PI : -Math.PI);

export function stanceOf(p: Gary): BodyPose {
  const { body } = p;
  const look = p.aim === "up" ? -1 : p.aim === "down" ? 1 : 0;
  let stance: Stance = p.loaded ? "brace" : "stand";
  if (!body.grounded) stance = body.vy < 20 ? "rise" : "fall";
  else if (p.low) stance = "kneel";
  else if (Math.abs(body.vx) > 10) stance = `run${(Math.floor(p.stride / 7) % 6) as 0}`;
  const moving = Math.abs(body.vx) > 40;
  return { stance, look, lean: p.loaded ? 2 : moving || !body.grounded ? 1 : 0 };
}

/** Dónde termina el caño ahora mismo. */
export function muzzleAt(p: Gary): Point {
  const aim = p.aim === "up" ? -Math.PI / 2 : p.aim === "down" ? Math.PI / 2 : p.dir > 0 ? 0 : Math.PI;
  const hand = handOf(stanceOf(p), p.dir, p.weapon, aim);
  const tip = muzzleOf(p.weapon, aim, p.dir < 0);
  return { x: p.body.x + hand.x + tip.x, y: p.body.y + hand.y + tip.y };
}

function steer(p: Gary, o: Orders, dt: number) {
  const { body } = p;
  const ways = p.loaded ? LOADED : FREE;
  const goal = p.low ? 0 : o.x * ways.run;
  const rate = !body.grounded ? ways.air : goal === 0 || Math.sign(goal) !== Math.sign(body.vx) ? ways.stop : ways.accel;
  body.vx = goTo(body.vx, goal, rate * dt);
}

/** Cabe parado donde está. */
const roomToStand = (body: Body, land: Land) => !land.blocks.some((r) => body.x + SIZE.w / 2 > r.x && body.x - SIZE.w / 2 < r.x + r.w && body.y > r.y + 0.1 && body.y - SIZE.h < r.y + r.h);

export function stepGary(p: Gary, o: Orders, land: Land, dt: number): Happened[] {
  const out: Happened[] = [];
  const { body } = p;
  p.safe = Math.max(0, p.safe - dt);
  p.sinceHurt += dt;
  p.cool = Math.max(0, p.cool - dt);
  p.rollRest = Math.max(0, p.rollRest - dt);
  p.rifleOut = Math.max(0, p.rifleOut - dt);
  p.kick = chase(p.kick, 0, 18, dt);
  p.squash = Math.max(0, p.squash - dt * 6);
  p.coyote = body.grounded ? COYOTE : Math.max(0, p.coyote - dt);
  p.buffer = o.jumpPressed ? BUFFER : Math.max(0, p.buffer - dt);

  const ways = p.loaded ? LOADED : FREE;
  const through = o.down && onLedge(body, land);
  if (p.roll > 0) {
    p.roll -= dt;
    body.vx = p.dir * ROLL.speed * (p.roll > 0.06 ? 1 : 0.6);
    if (p.roll <= 0) p.rollRest = ROLL.rest;
  } else if (o.rollPressed && !through && !p.loaded && body.grounded && p.rollRest <= 0) {
    if (o.x) p.dir = o.x;
    p.roll = ROLL.time;
    p.safe = Math.max(p.safe, ROLL.safe);
    p.buffer = 0;
    out.push("roll");
  } else {
    if (o.x) p.dir = o.x;
    if (p.buffer > 0 && p.coyote > 0) {
      p.buffer = 0;
      p.coyote = 0;
      body.grounded = false;
      if (through) body.drop = 0.2;
      else {
        body.vy = ways.jump;
        p.jumpCut = false;
      }
      out.push(through ? "drop" : "jump");
    }
    steer(p, o, dt);
  }

  // soltar el salto lo corta
  if (!body.grounded && body.vy < 0 && !o.jump && !p.jumpCut) {
    body.vy *= 0.5;
    p.jumpCut = true;
  }
  const floats = o.jump && Math.abs(body.vy) < APEX_SPEED;
  body.vy = Math.min(GRAVITY.max, body.vy + (floats ? GRAVITY.apex : body.vy < 0 ? GRAVITY.up : GRAVITY.fall) * dt);

  const wasUp = !body.grounded;
  const speed = body.vy;
  const before = body.x;
  const crouch = (o.down && body.grounded) || p.roll > 0;
  p.low = (crouch || (p.low && !roomToStand(body, land))) && (body.grounded || p.roll > 0);
  body.h = p.low ? SIZE.low : SIZE.h;
  moveBody(body, land, dt);
  if (wasUp && body.grounded) {
    out.push(speed > 300 ? "hardLand" : "land");
    p.squash = 1;
  }
  if (body.grounded && p.roll <= 0) {
    const was = Math.floor(p.stride / 21);
    p.stride += Math.abs(body.x - before) * (p.loaded ? 1.25 : 1);
    if (Math.floor(p.stride / 21) !== was) out.push("step");
    if (Math.abs(body.vx) < 6) p.stride = 0;
  }
  p.aim = o.up ? "up" : o.down && !body.grounded ? "down" : "side";
  const goal = angleOf(p);
  // por el camino corto
  let gap = goal - p.tilt;
  while (gap > Math.PI) gap -= Math.PI * 2;
  while (gap < -Math.PI) gap += Math.PI * 2;
  p.tilt += gap * (1 - Math.exp(-34 * dt));
  p.tilt = Math.abs(p.tilt) > Math.PI * 2 ? p.tilt % (Math.PI * 2) : p.tilt;
  return out;
}

/** Recibe un golpe desde `fromX`. Devuelve si le hizo algo. */
export function hurtGary(p: Gary, amount: number, fromX: number): boolean {
  if (isSafe(p)) return false;
  p.health = Math.max(0, p.health - amount);
  p.safe = HURT.safe;
  p.sinceHurt = 0;
  p.mend = 0;
  p.roll = 0;
  const away = Math.sign(p.body.x - fromX) || -p.dir;
  p.body.vx = away * HURT.push * (p.loaded ? 0.5 : 1);
  p.body.vy = p.loaded ? HURT.lift * 0.5 : HURT.lift;
  p.body.grounded = false;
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

/** La bufanda sigue a la nuca como una soga. */
export function stepScarf(p: Gary, nape: Point, dt: number, wind: number, t: number) {
  const s = p.scarf;
  s[0] = nape;
  const length = p.loaded ? 1.6 : 3;
  for (let i = 1; i < s.length; i++) {
    const pull = -p.dir * (16 + wind) - p.body.vx * 0.32;
    s[i].x += pull * dt * 3 + Math.sin(t * 9 + i * 1.3) * 0.12;
    s[i].y += (26 - Math.min(18, Math.abs(p.body.vx) * 0.16)) * dt * 2 + Math.sin(t * 7 + i) * 0.1 - clamp(p.body.vy, -120, 160) * dt * 0.35;
    const [dx, dy] = [s[i].x - s[i - 1].x, s[i].y - s[i - 1].y];
    const d = Math.hypot(dx, dy) || 1;
    if (d > length) { s[i].x = s[i - 1].x + (dx / d) * length; s[i].y = s[i - 1].y + (dy / d) * length; }
  }
}
