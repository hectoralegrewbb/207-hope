import { chase, clamp, goTo, rand } from "@/core/draw";
import { PAL } from "@/core/palette";
import { tipOf } from "@/art/gary/weapons";
import { blocked, createBody, floorAt, midY, moveBody, touches, type Body, type Land } from "@/game/body";
import { onScreen, type Foe } from "@/game/foes/foe";
import type { World } from "@/game/world";
import type { MatePlan } from "@/levels/types";

/**
 * Los compañeros del 207. Unos siguen a Gary y otros cuidan un lugar. Pelean solos, pegan poco y caen: cualquiera que esté
 * en el piso se puede levantar. Acá está lo que hacen; cómo se ven, en soldier.ts.
 */

const SIZE = { w: 9, h: 21, low: 12 };
const RUN = 116;
const JUMP = -322;
const GRAVITY = 1050;
const HEALTH = 3;
/** Dónde va cada uno de los que siguen, desde Gary y hacia donde está lo que falta. */
const SLOTS = [-32, 36, -64, 70];
/** Si hay con quién pelear, aguanta más lejos antes de correr a su lugar. */
const LOOSE = { calm: 40, fight: 124, there: 8 };
const SIGHT = { x: 178, y: 96 };
const BURST = { shots: 3, every: 0.1, rest: [0.9, 1.1], speed: 360, spread: 0.07 };
const GUN = { side: [-1.35, 0.5], low: -8 };
/** Con qué probabilidad se agacha a tiempo. */
const WARY = 0.55;
const TIME = { duck: 0.6, hurt: 0.3, rise: 0.62, cheer: 2.2, safe: 0.8 };
/** Segundos sin robots a la vista para que se levante solo. */
const RECOVER = 3.6;
const HELP_REACH = { x: 22, y: 22 };
/** Las balas que le pasa a Gary el que se levanta. */
const THANKS = 10;

export type Mood = "stand" | "duck" | "hurt" | "down" | "rise" | "cheer";
export type Mate = {
  body: Body;
  dir: 1 | -1;
  look: number;
  /** El lugar que cuida, o null si sigue a Gary. */
  post: number | null;
  mood: Mood;
  /** Segundos en lo que está haciendo. */
  clock: number;
  health: number;
  safe: number;
  walking: boolean;
  stride: number;
  /** Hacia dónde apunta respecto de donde mira, y el retroceso del último tiro. */
  angle: number;
  kick: number;
  cool: number;
  left: number;
  /** Estaba caído de antes: hasta que Gary no lo levanta, ahí se queda. */
  waits: boolean;
  /** Cayó y no se levanta más. */
  lost: boolean;
};

export type Squad = {
  list: Mate[];
  /** Desde la caída ya no se levanta nadie. */
  grim: boolean;
  /** El caído al que Gary llega con la mano. */
  within: (b: Body) => Mate | null;
  /** Lo levanta. Devuelve si había alguien. */
  help: (w: World) => boolean;
  /** Cuántos siguieron gracias a eso. */
  helped: number;
  hurt: (w: World, m: Mate, fromX: number, amount?: number) => void;
  /** A quién toca un círculo. */
  at: (x: number, y: number, r: number) => Mate | null;
  cheer: () => void;
  step: (w: World, dt: number) => void;
};

/** Está en pie: los robots lo ven y le pueden pegar. */
export const standing = (m: Mate) => m.mood !== "down" && m.mood !== "rise";

/** Lo más cerca de `x` donde hay piso firme a los dos lados: nadie elige pararse en un hueco. */
function firmNear(land: Land, x: number, y: number): number {
  for (let d = 0; d < 72; d += 8) for (const at of [x + d, x - d]) if (floorAt(land, at - 11, y) && floorAt(land, at + 11, y)) return at;
  return x;
}
/** El piso de la calle en `x`, si hay. */
function streetAt(land: Land, x: number): number | null {
  const tops = land.blocks.filter((b) => x > b.x && x < b.x + b.w).map((b) => b.y);
  return tops.length ? Math.min(...tops) : null;
}

const recruit = (p: MatePlan, ground: number): Mate => ({
  body: createBody(p.x, p.y ?? ground, SIZE.w, SIZE.h), dir: 1, look: p.look, post: p.stay ? p.x : null, mood: p.hurt ? "down" : "stand", clock: rand(p.x) * 2, health: p.hurt ? 0 : HEALTH, safe: 0,
  walking: false, stride: 0, angle: 0, kick: 0, cool: 0.3 + rand(p.x) * 0.9, left: 0, waits: !!p.hurt, lost: false,
});

export function createSquad(plans: MatePlan[], ground: number): Squad {
  const list = plans.map((p) => recruit(p, ground));
  const seen = new WeakSet<object>();
  let n = 0;
  let calm = 0;
  const roll = () => rand(++n * 1.91);
  const become = (m: Mate, mood: Mood) => { m.mood = mood; m.clock = 0; };

  /** El robot más cercano que tiene a la vista. Las balizas, si no hay nadie más. */
  function prey(w: World, m: Mate): Foe | null {
    let best: Foe | null = null;
    let least = Infinity;
    for (const f of w.foes) {
      const dx = Math.abs(f.body.x - m.body.x);
      if (f.gone || dx > SIGHT.x || Math.abs(midY(f.body) - m.body.y + 16) > SIGHT.y || !onScreen(w, f.body.x, 20)) continue;
      const d = dx + (f.kind === "beacon" ? 130 : 0);
      if (d < least) { best = f; least = d; }
    }
    return best;
  }

  /** Apunta derecho al robot y tira de a tres. */
  function fight(w: World, m: Mate, f: Foe, dt: number) {
    const { body } = m;
    const low = m.mood === "duck";
    const dx = f.body.x - body.x;
    if (Math.abs(dx) > 4) m.dir = dx > 0 ? 1 : -1;
    const from = body.y - 16;
    m.angle = low ? 0 : chase(m.angle, clamp(Math.atan2(midY(f.body) - from, Math.abs(dx) - 6), GUN.side[0], GUN.side[1]), 15, dt);
    m.cool -= dt;
    if (m.cool > 0) return;
    const tip = tipOf("rifle", m.angle, low);
    const [x, y] = [body.x + tip.x * m.dir, body.y + tip.y];
    if (m.left <= 0) {
      // con una pared en el medio, espera
      if (blocked(w.land, x, y, f.body.x, midY(f.body))) { m.cool = 0.4; return; }
      m.left = BURST.shots;
    }
    const a = m.angle + (roll() - 0.5) * BURST.spread;
    w.shots.squad(x, y, Math.cos(a) * m.dir * BURST.speed, Math.sin(a) * BURST.speed);
    w.effects.glint(x, y, m.dir, 0, 5, "gold");
    w.audio.squad(Math.abs(body.x - w.gary.body.x));
    m.kick = 1;
    m.left--;
    m.cool = m.left > 0 ? BURST.every : BURST.rest[0] + roll() * BURST.rest[1];
  }

  /** Va a su lugar: sube lo que se sube, salta lo que se salta, y no se tira al vacío. */
  function walk(w: World, m: Mate, goal: number, dt: number) {
    const { body } = m;
    // saltando un hueco no se arrepiente
    if (!body.grounded && w.plan.water !== undefined) return;
    const gap = goal - body.x;
    const way = Math.sign(gap);
    m.dir = way < 0 ? -1 : 1;
    m.angle = 0;
    m.left = 0;
    let speed = way * RUN;
    if (body.grounded) {
      if (body.wall === way) body.vy = JUMP;
      else if (!floorAt(w.land, body.x + way * 9, body.y)) {
        // toma envión en el momento: con poca carrera no llegaba
        if (floorAt(w.land, body.x + way * 74, body.y)) Object.assign(body, { vy: JUMP, vx: way * RUN });
        else speed = 0;
      }
    }
    body.vx = goTo(body.vx, speed, 1100 * dt);
    const was = m.stride;
    m.stride += Math.abs(body.vx) * dt;
    if (body.grounded && Math.floor(m.stride / 29) !== Math.floor(was / 29)) w.effects.dust(body.x - way * 3, body.y, -way, 1);
  }

  /** Se quedó muy atrás: aparece por el borde de la pantalla. */
  function catchUp(w: World, m: Mate) {
    const { body } = m;
    const { view, gary } = w;
    if (m.post !== null || m.waits || onScreen(w, body.x, 50) || Math.abs(gary.body.x - body.x) < view.w * 0.5 + 110) return;
    const x = gary.body.x > body.x ? view.x - 16 : view.x + view.w + 16;
    const y = streetAt(w.land, x);
    if (y === null || (w.plan.water !== undefined && y > w.plan.water)) return;
    Object.assign(body, { x, y, vx: 0, vy: 0, drop: 0 });
    if (!standing(m)) { become(m, "stand"); m.health = HEALTH; }
  }

  /** Se cayó al agua: sale trepando por el borde más cercano. */
  function climbOut(w: World, m: Mate) {
    const { water } = w.plan;
    const { body } = m;
    if (water === undefined || body.y < water + 14) return;
    w.effects.fx.burst(body.x, water, PAL.waterLight, 14, 110, 90);
    w.audio.splash();
    const shore = [14, 30, 46, 62, 78].flatMap((d) => [body.x + d, body.x - d]).find((x) => (streetAt(w.land, x) ?? Infinity) < water);
    Object.assign(body, { x: shore ?? w.gary.body.x, y: streetAt(w.land, shore ?? w.gary.body.x) ?? w.plan.ground, vx: 0, vy: -150, grounded: false });
  }

  function dodge(w: World, m: Mate) {
    const { body } = m;
    if (m.mood !== "stand" || !body.grounded) return;
    for (const s of w.shots.list) {
      if (s.mine || seen.has(s) || Math.abs(s.y - (body.y - 17)) > 8 || !s.vx) continue;
      const eta = (body.x - s.x) / s.vx;
      if (eta < 0 || eta > 0.3) continue;
      seen.add(s);
      if (roll() < WARY) become(m, "duck");
    }
  }

  function stepMate(w: World, m: Mate, slot: number, dt: number) {
    const { body } = m;
    m.clock += dt;
    m.safe = Math.max(0, m.safe - dt);
    m.kick = Math.max(0, m.kick - dt * 14);
    body.vy = Math.min(380, body.vy + GRAVITY * dt);
    const ahead = w.fall?.begun() ? Math.sign((w.plan.shelter ?? 0) - w.gary.body.x) : Math.sign((w.front.nearest(w.gary.body.x)?.body.x ?? Infinity) - w.gary.body.x) || 1;
    const spot = m.post ?? w.gary.body.x + ahead * SLOTS[slot % SLOTS.length];
    const goal = w.plan.water === undefined ? spot : firmNear(w.land, spot, w.plan.ground);
    const gap = Math.abs(goal - body.x);
    const foe = m.mood === "stand" || m.mood === "duck" ? prey(w, m) : null;
    dodge(w, m);

    if (m.mood === "duck" && m.clock > TIME.duck) become(m, "stand");
    if (m.mood === "hurt" && m.clock > TIME.hurt) become(m, "stand");
    if (m.mood === "cheer" && m.clock > TIME.cheer) become(m, "stand");
    if (m.mood === "rise" && m.clock > TIME.rise) { become(m, "stand"); m.cool = 0.5; }
    if (m.mood === "down" && !m.lost && !m.waits && !w.squad.grim && calm > RECOVER + slot * 0.4) { become(m, "rise"); m.health = HEALTH; }

    m.walking = m.mood === "stand" && gap > (m.walking ? LOOSE.there : foe ? LOOSE.fight : LOOSE.calm);
    if (m.walking) walk(w, m, goal, dt);
    else {
      // en el aire no frena: si estaba saltando un hueco, lo termina
      if (body.grounded || w.plan.water === undefined) body.vx = goTo(body.vx, 0, (m.mood === "hurt" ? 260 : 900) * dt);
      if (foe) fight(w, m, foe, dt);
      else {
        m.angle = chase(m.angle, 0.24, 5, dt);
        if (m.mood === "stand" && body.grounded && m.post === null) m.dir = ahead < 0 ? -1 : 1;
      }
    }
    body.h = standing(m) && m.mood !== "duck" ? SIZE.h : SIZE.low;
    moveBody(body, w.land, dt);
    climbOut(w, m);
    catchUp(w, m);
  }

  const squad: Squad = {
    list, grim: false, helped: 0,
    within: (b) => (squad.grim ? null : list.find((m) => m.mood === "down" && !m.lost && Math.abs(m.body.x - b.x) < HELP_REACH.x && Math.abs(m.body.y - b.y) < HELP_REACH.y) ?? null),
    help(w) {
      const m = squad.within(w.gary.body);
      if (!m) return false;
      become(m, "rise");
      m.waits = false;
      m.health = HEALTH;
      m.safe = 1.2;
      m.dir = w.gary.body.x > m.body.x ? 1 : -1;
      squad.helped++;
      w.gary.squash = 1;
      w.items.pour(m.body.x, m.body.y - 12, THANKS);
      w.audio.help();
      w.effects.fx.flash(m.body.x, m.body.y - 12, 60, 0.35, "gold");
      return true;
    },
    hurt(w, m, fromX, amount = 1) {
      if (!standing(m) || m.safe > 0) return;
      m.health -= amount;
      m.safe = TIME.safe;
      m.left = 0;
      m.body.vx = (Math.sign(m.body.x - fromX) || 1) * 70;
      m.body.vy = -80;
      become(m, m.health > 0 ? "hurt" : "down");
      m.lost = squad.grim && m.health <= 0;
      w.audio.mateHurt(m.health <= 0);
      w.effects.fx.burst(m.body.x, midY(m.body), PAL.paint, 5, 70);
    },
    at: (x, y, r) => list.find((m) => standing(m) && m.safe <= 0 && touches({ ...m.body, w: 7, h: m.mood === "duck" ? 10 : 18 }, x, y, r)) ?? null,
    cheer: () => { for (const m of list) if (standing(m)) become(m, "cheer"); },
    step(w, dt) {
      calm = w.foes.some((f) => f.kind !== "beacon" && onScreen(w, f.body.x, 30)) ? 0 : calm + dt;
      let slot = 0;
      for (const m of list) stepMate(w, m, m.post === null ? slot++ : 0, dt);
    },
  };
  return squad;
}
