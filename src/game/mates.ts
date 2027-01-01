import { chase, clamp, goTo, rand } from "@/core/draw";
import { PAL } from "@/core/palette";
import { tipOf } from "@/art/gary/weapons";
import type { SoldierClip } from "@/art/soldier";
import { blocked, createBody, floorAt, midY, moveBody, touches, type Body } from "@/game/body";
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
const APART = 40;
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
/**
 * Algo que tiene que hacer sí o sí: ir a `x` y quedarse en esa pose. Mientras tanto no pelea ni lo lastiman. `led`: lo mueve
 * otro. `haste`: cuánto más rápido que siempre corre.
 */
export type Duty = { x: number; pose: SoldierClip; dir?: 1 | -1; led?: boolean; haste?: number };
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
  /** Saltando algo que tiene adelante: hacia dónde empuja hasta pasarlo. */
  hop: -1 | 0 | 1;
  stride: number;
  /** Hacia dónde apunta respecto de donde mira, y el retroceso del último tiro. */
  angle: number;
  kick: number;
  cool: number;
  left: number;
  /** Estaba caído de antes: hasta que Gary no lo levanta, ahí se queda. */
  waits: boolean;
  duty: Duty | null;
  /** Ya no hay quien lo levante: la próxima caída es la última. */
  doomed: boolean;
  /** Cayó y no se levanta más. */
  lost: boolean;
  /** Ya no está en el nivel. */
  gone: boolean;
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
  /** El que tiene esa cara, si sigue estando. */
  who: (look: number) => Mate | undefined;
  /** Lo pone en pie, esté como esté. */
  rouse: (m: Mate) => void;
  /** Nadie va más a la izquierda que esto. */
  least: number;
  step: (w: World, dt: number) => void;
};

/** Colgado o cayendo: ya no está apoyado en nada. */
const adrift = (m: Mate) => m.duty?.led || m.duty?.pose === "fall";
/** Está en pie: los robots lo ven y le pueden pegar. */
export const standing = (m: Mate) => !m.gone && m.mood !== "down" && m.mood !== "rise" && !adrift(m);
/** Llegó adonde tenía que ir. */
export const onDuty = (m: Mate) => !!m.duty && (adrift(m) || Math.abs(m.duty.x - m.body.x) < 5);

/** Lo más cerca de `x` donde hay piso firme a los dos lados y nada que aplaste: nadie elige pararse en un hueco. */
function firmNear({ land, machines }: World, x: number, y: number): number {
  const pressed = (at: number) => machines.presses.some((p) => at > p.rect.x - 9 && at < p.rect.x + p.rect.w + 9) || machines.lasers.some((l) => Math.abs(l.plan.x - at) < 22);
  for (let d = 0; d < 96; d += 8) for (const at of [x + d, x - d]) if (floorAt(land, at - 11, y) && floorAt(land, at + 11, y) && !pressed(at)) return at;
  return x;
}
/** Lo que sobresale hasta acá arriba de la calle todavía es calle; más alto son techos y paredes. */
const TALL = 70;
/** El piso de la calle en `x`, si hay. */
function streetAt({ land, plan }: World, x: number): number | null {
  const tops = land.blocks.filter((b) => x > b.x && x < b.x + b.w && b.y > plan.ground - TALL).map((b) => b.y);
  return tops.length ? Math.min(...tops) : null;
}

const recruit = (p: MatePlan, ground: number): Mate => ({
  body: createBody(p.x, p.y ?? ground, SIZE.w, SIZE.h), dir: 1, look: p.look, post: p.stay ? p.x : null, mood: p.hurt ? "down" : "stand", clock: rand(p.x) * 2, health: p.hurt ? 0 : HEALTH, safe: 0,
  walking: false, hop: 0, stride: 0, angle: 0, kick: 0, cool: 0.3 + rand(p.x) * 0.9, left: 0, waits: !!p.hurt, duty: null, doomed: false, lost: false, gone: false,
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
  function walk(w: World, m: Mate, goal: number, dt: number, hurry = 1) {
    const { body } = m;
    // saltando un hueco no se arrepiente; saltando un cajón, empuja hasta quedar arriba
    if (!body.grounded && w.plan.deep) {
      if (m.hop) body.vx = m.hop * RUN;
      return;
    }
    const gap = goal - body.x;
    const way = Math.sign(gap) as -1 | 0 | 1;
    m.hop = 0;
    m.dir = way < 0 ? -1 : 1;
    m.angle = 0;
    m.left = 0;
    let speed = way * RUN * hurry;
    if (body.grounded) {
      // delante de una prensa o de un láser, espera
      if (!m.duty && w.machines.risky(body.x + way * 8, body.x + way * 26) && !w.machines.risky(body.x - 6, body.x + 6)) speed = 0;
      else if (way && body.wall === way) { body.vy = JUMP; m.hop = way; }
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
    const y = streetAt(w, x);
    if (y === null || x < squad.least) return;
    Object.assign(body, { x, y, vx: 0, vy: 0, drop: 0 });
    if (!standing(m)) { become(m, "stand"); m.health = HEALTH; }
  }

  /** Se cayó en un hueco: sale trepando por el borde más cercano. */
  function climbOut(w: World, m: Mate) {
    const { deep } = w.plan;
    const { body } = m;
    if (!deep || body.y < deep.y + 14) return;
    if (deep.made === "water") {
      w.effects.fx.burst(body.x, deep.y, PAL.waterLight, 14, 110, 90);
      w.audio.splash();
    }
    const shore = [14, 30, 46, 62, 78, 110, 150, 200].flatMap((d) => [body.x + d, body.x - d]).find((x) => x > squad.least && streetAt(w, x) !== null);
    Object.assign(body, { x: shore ?? w.gary.body.x, y: streetAt(w, shore ?? w.gary.body.x) ?? w.plan.ground, vx: 0, vy: -150, grounded: false });
  }

  /** Va adonde tiene que ir, a las corridas, y se queda en la pose. Colgado no se mueve, y cayendo nada lo frena. */
  function serve(w: World, m: Mate, duty: Duty, dt: number) {
    const { body } = m;
    if (duty.led) return;
    body.vy = Math.min(420, body.vy + GRAVITY * dt);
    if (duty.pose === "fall") {
      body.x += body.vx * dt;
      body.y += body.vy * dt;
      return;
    }
    if (Math.abs(duty.x - body.x) > 4) walk(w, m, duty.x, dt, duty.haste ?? 1.3);
    else {
      body.vx = 0;
      body.x = goTo(body.x, duty.x, 50 * dt);
      if (duty.dir) m.dir = duty.dir;
    }
    moveBody(body, w.land, dt);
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

  /** Adentro de los límites, y nunca encima de Gary. */
  function placeFor(w: World, x: number): number {
    const from = Math.max(squad.least, w.bounds.from + 12);
    const to = w.bounds.to - 12;
    const at = clamp(x, from, to);
    const gary = w.gary.body.x;
    if (Math.abs(at - gary) > APART * 0.6) return at;
    return gary + APART < to ? gary + APART : Math.max(from, gary - APART);
  }

  function stepMate(w: World, m: Mate, slot: number, dt: number) {
    const { body } = m;
    m.clock += dt;
    m.safe = Math.max(0, m.safe - dt);
    m.kick = Math.max(0, m.kick - dt * 14);
    if (m.duty) return serve(w, m, m.duty, dt);
    body.vy = Math.min(380, body.vy + GRAVITY * dt);
    const ahead = w.fall?.begun() ? Math.sign((w.plan.shelter ?? 0) - w.gary.body.x) : Math.sign((w.front.nearest(w.gary.body.x)?.body.x ?? Infinity) - w.gary.body.x) || 1;
    const spot = m.post ?? placeFor(w, w.gary.body.x + ahead * SLOTS[slot % SLOTS.length]);
    const goal = w.plan.deep ? firmNear(w, spot, w.plan.ground) : spot;
    const gap = Math.abs(goal - body.x);
    const foe = m.mood === "stand" || m.mood === "duck" ? prey(w, m) : null;
    dodge(w, m);

    if (m.mood === "duck" && m.clock > TIME.duck) become(m, "stand");
    if (m.mood === "hurt" && m.clock > TIME.hurt) become(m, "stand");
    if (m.mood === "cheer" && m.clock > TIME.cheer) become(m, "stand");
    if (m.mood === "rise" && m.clock > TIME.rise) { become(m, "stand"); m.cool = 0.5; }
    if (m.mood === "down" && !m.lost && !m.waits && !m.doomed && !w.squad.grim && calm > RECOVER + slot * 0.4) { become(m, "rise"); m.health = HEALTH; }

    m.walking = m.mood === "stand" && gap > (m.walking ? LOOSE.there : foe ? LOOSE.fight : LOOSE.calm);
    if (m.walking) walk(w, m, goal, dt);
    else {
      // en el aire no frena: si estaba saltando un hueco, lo termina
      if (body.grounded || !w.plan.deep) body.vx = goTo(body.vx, 0, (m.mood === "hurt" ? 260 : 900) * dt);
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
    list, grim: false, helped: 0, least: -Infinity,
    who: (look) => list.find((m) => m.look === look && !m.gone && !m.lost),
    rouse(m) {
      if (!standing(m)) become(m, "stand");
      m.health = HEALTH;
    },
    within: (b) => (squad.grim ? null : list.find((m) => m.mood === "down" && !m.lost && !m.doomed && !m.gone && Math.abs(m.body.x - b.x) < HELP_REACH.x && Math.abs(m.body.y - b.y) < HELP_REACH.y) ?? null),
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
      if (!standing(m) || m.safe > 0 || m.duty) return;
      m.health -= amount;
      m.safe = TIME.safe;
      m.left = 0;
      m.body.vx = (Math.sign(m.body.x - fromX) || 1) * 70;
      m.body.vy = -80;
      become(m, m.health > 0 ? "hurt" : "down");
      m.lost = (squad.grim || m.doomed) && m.health <= 0;
      w.audio.mateHurt(m.health <= 0);
      w.effects.fx.burst(m.body.x, midY(m.body), PAL.paint, 5, 70);
    },
    at: (x, y, r) => list.find((m) => standing(m) && m.safe <= 0 && touches({ ...m.body, w: 7, h: m.mood === "duck" ? 10 : 18 }, x, y, r)) ?? null,
    cheer: () => { for (const m of list) if (standing(m)) become(m, "cheer"); },
    step(w, dt) {
      calm = w.foes.some((f) => f.kind !== "beacon" && onScreen(w, f.body.x, 30)) ? 0 : calm + dt;
      let slot = 0;
      for (const m of list) if (!m.gone) stepMate(w, m, m.post === null && !m.duty ? slot++ : 0, dt);
    },
  };
  return squad;
}
