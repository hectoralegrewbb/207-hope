import type { Vec } from "@/core/clay";
import { mix, rand, type Rect } from "@/core/draw";
import { NEON, PAL } from "@/core/palette";
import { PISTOL, PULSE, RIFLE, SHELL, type Gun } from "@/game/arsenal";
import { blocked, expel, midY, touches, type Body } from "@/game/body";
import { exposed, hurtCapsule, inPlay } from "@/game/capsule";
import { onScreen, type Foe, type Hit } from "@/game/foes/foe";
import { AIM_VECTOR, READY, hurtBox, hurtGary, isSafe, muzzleAt } from "@/game/gary";
import type { Shot } from "@/game/shots";
import type { Command, World } from "@/game/world";

/** Disparar, y quién lastima a quién. El mundo le avisa cuándo; acá están las reglas de la pelea. */

/** Lo que le saca a la cápsula cada cosa, sobre 100. */
const WEAR = { orb: 4, blast: 6, slam: 9, step: 3, ray: 9, train: 22 };
/** Entre un golpe y otro aguanta un momento: una ráfaga no la apaga de una. */
const GRACE = 0.45;
const BLAST_TO_FOES = 6;
const RIFLE_STAYS = 0.9;
/** Hasta dónde busca la bala guiada. */
const SEEK_REACH = 190;
/** A cuestas la tapa el cuerpo: es más angosta que apoyada. */
const PACKED_W = 12;

export type Combat = {
  shoot: (c: Command, dt: number) => void;
  stepShots: (dt: number) => void;
  hitGary: (amount: number, x: number) => void;
  hitCapsule: (amount: number, x: number, y: number) => void;
  /** Se rompió: explota, suelta lo suyo y cuenta. */
  fell: (f: Foe) => void;
  /** Una explosión de ellos alcanza a todos. */
  blast: (x: number, y: number, radius: number, power: number) => void;
  /** Una pata de la máquina (`hard`: un pisotón), y el rayo de las naves. */
  crush: (x: number, ground: number, reach: number, hard: boolean) => void;
  scorch: (x: number, half: number) => void;
  /** Una prensa que cae en ese lugar: golpea a todos, también a los robots, y los saca de abajo. */
  stamp: (r: Rect) => void;
  /** Un láser, de `top` a `low`. */
  burn: (x: number, top: number, low: number, half: number) => void;
  /** Un tren: se lleva puesto a todo lo que esté en la vía, menos a los que `spares`. */
  ram: (r: Rect, spares: (b: Body) => boolean) => void;
  /** Un robot que muerde con el cuerpo. Devuelve si le dio a alguien. */
  bite: (b: Body, r: number) => boolean;
  /** Algo enorme que avanza desde la izquierda, hasta `x`: lastima y empuja. */
  shove: (x: number, ground: number) => void;
};

export function createCombat(w: World, setDown: () => void): Combat {
  const { gary, capsule, land, effects, shots, audio } = w;
  let dry = 0;

  // ---------- golpes ----------

  function hitCapsule(amount: number, x: number, y: number) {
    if (capsule.light <= 0 || w.won >= 0 || capsule.sinceHit < GRACE) return;
    w.stats.capsuleHits++;
    audio.glass();
    effects.fx.burst(x, y, PAL.emberLight, 7, 80);
    effects.fx.flash(x, y, 40, 0.2, "ember");
    if (hurtCapsule(capsule, amount)) w.lose("light");
  }

  function hitGary(amount: number, x: number) {
    if (!hurtGary(gary, amount, x)) return;
    audio.hurt();
    effects.fx.shake(0.45);
    effects.fx.hitstop(0.07);
    effects.fx.haptic(40);
    effects.fx.burst(gary.body.x, midY(gary.body), PAL.paint, 9, 90);
    if (gary.health > 0) return;
    if (gary.loaded) setDown();
    w.lose("gary");
  }

  function fell(f: Foe) {
    f.gone = true;
    if (f.kind !== "beacon") w.stats.robots++;
    const pic = f.picture();
    const big = !!f.boss || f.kind === "beacon";
    if (pic && !f.boss) effects.shatter(pic, f.body.x - pic.width / 2, f.body.y - pic.height, f.body.vx * 0.4);
    effects.boom(f.body.x, midY(f.body), big ? "big" : f.kind === "mine" ? "mid" : "small");
    effects.fx.hitstop(big ? 0.25 : 0.045);
    effects.fx.shake(big ? 1 : 0.3);
    audio.robotDown(big);
    w.items.spill(f);
    f.onEnd?.(w);
  }

  /** `quiet`: los tiros de los compañeros no suenan ni destellan al pegar. Así, lo que se nota es lo que pega Gary. */
  function hitFoe(f: Foe, hit: Hit, quiet = false) {
    const damage = f.soak ? f.soak(hit) : hit.damage;
    if (damage <= 0) {
      if (!quiet) audio.ricochet();
      effects.fx.burst(hit.x, hit.y, PAL.gold, 3, 110);
      return;
    }
    f.health -= damage;
    if (!quiet) f.flash = 0.07;
    const glances = damage < hit.damage * 0.5;
    effects.sparks(hit.x, hit.y, Math.sign(hit.dx), quiet ? 1 : damage >= 4 ? 7 : 3, glances ? PAL.metalLight : PAL.gold);
    if (!f.boss) f.body.vx += Math.sign(hit.dx) * Math.min(60, damage * 14);
    if (f.health <= 0) fell(f);
    else if (quiet) return;
    else if (glances) audio.ricochet();
    else audio.hitMetal();
  }

  // ---------- las balas que hacen algo más que pegar ----------

  function pulse(x: number, y: number) {
    audio.pulse();
    effects.fx.flash(x, y, PULSE.radius * 2, 0.4, "life", 1);
    effects.fx.shake(0.3);
    effects.ring(x, y, PULSE.radius, NEON.life[2], NEON.life[3]);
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

  /** La explosiva de Gary: a él y a la cápsula no les hace nada. */
  function shell(x: number, y: number) {
    effects.boom(x, y, "mid");
    effects.fx.shake(0.4);
    audio.blast(true);
    for (const f of [...w.foes]) if (!f.gone && touches(f.body, x, y, SHELL.radius)) hitFoe(f, { damage: SHELL.damage, kind: "blast", x: f.boss ? x : f.body.x, y: f.boss ? y : midY(f.body), dx: f.body.x - x, dy: 0 });
    breakCrates(x, y, SHELL.radius);
  }
  function breakCrates(x: number, y: number, radius: number) {
    for (const c of [...w.items.crates]) if (Math.hypot(c.rect.x + 8 - x, c.rect.y + 8 - y) < radius + 8) w.items.strike(w, c.rect.x + 8, c.rect.y + 8, 1, 9);
  }
  /** El tiro se acabó ahí, haya pegado o no. Devuelve si además hizo lo suyo. */
  function burstAt(s: Shot): boolean {
    if (s.kind === "pulse") pulse(s.x, s.y);
    else if (s.kind === "blast") shell(s.x, s.y);
    else return false;
    return true;
  }

  /** El robot más cercano a la vista, para la guiada. */
  function prey(s: Shot): Vec | null {
    let best: Vec | null = null;
    let least = SEEK_REACH;
    for (const f of w.foes) {
      if (f.gone || !onScreen(w, f.body.x)) continue;
      const at = f.weakSpot?.() ?? { x: f.body.x, y: midY(f.body) };
      const d = Math.hypot(at.x - s.x, at.y - s.y);
      // lo que quedó atrás no cuenta: no da la vuelta
      if (d < least && (s.age > 0.3 || (at.x - s.x) * s.vx + (at.y - s.y) * s.vy > 0)) { best = at; least = d; }
    }
    return best;
  }

  // ---------- disparar ----------

  function fire(gun: Gun) {
    const { body } = gary;
    const way = AIM_VECTOR[gary.aim](gary.dir);
    let tip = muzzleAt(gary);
    // contra una pared, el tiro sale del cuerpo
    if (blocked(land, body.x, tip.y, tip.x, tip.y)) tip = { x: body.x, y: tip.y };
    // al que tiene pegado también le da: si no, nacería atrás de él. A los jefes no: ahí importa llegar al ojo
    const chest = { x: body.x, y: gary.aim === "side" ? tip.y : body.y - 15 };
    for (let k = 0.25; k < 1; k += 0.25) {
      const at = { x: mix(chest.x, tip.x, k), y: mix(chest.y, tip.y, k) };
      if (w.foes.some((f) => !f.gone && !f.boss && touches(f.body, at.x, at.y, 2))) { tip = at; break; }
    }
    shots.fire(gun, tip.x, tip.y, way.x, way.y);
    const pistol = gun.kind === "pistol";
    effects.glint(tip.x, tip.y, way.x, way.y, pistol ? 7 : gun.cost > 2 ? 14 : 9, gun.tint);
    effects.fx.shake(gun.shake);
    gary.cool = gun.every;
    gary.ready = READY;
    gary.kick = pistol ? 2 : gun.cost > 2 ? 5 : 2.5;
    // el culatazo va para el otro lado: en diagonal, un poco para cada uno
    if (way.x) body.vx -= way.x * gun.recoil * (body.grounded ? 0.5 : 1);
    if (way.y > 0 && gun.lift) body.vy = Math.min(body.vy, 0) * 0.4 - gun.lift * way.y;
    effects.shell(body.x + gary.dir * 4, body.y + (gary.low ? -8 : -16), gary.dir);
  }

  function shoot(c: Command, dt: number) {
    dry = Math.max(0, dry - dt);
    const gun = RIFLE[gary.mode];
    const enough = gary.ammo >= gun.cost;
    if (gary.roll > 0 || gary.cool > 0) return;
    // la cápsula va en la espalda: tirar, con lo que sea, no la suelta nunca
    if (c.rifle) {
      gary.weapon = "rifle";
      gary.rifleOut = RIFLE_STAYS;
      if (enough) {
        gary.ammo -= gun.cost;
        fire(gun);
        audio.rifle(gary.mode);
      } else if (dry <= 0) {
        dry = 0.45;
        audio.dry();
        w.say("empty");
      }
      return;
    }
    if (c.pistol) {
      gary.weapon = "pistol";
      gary.rifleOut = 0;
      fire(PISTOL);
      audio.pistol();
    } else if (gary.rifleOut <= 0) gary.weapon = "pistol";
  }

  // ---------- a quién le pega cada tiro ----------

  const inWall = (s: Shot) => land.blocks.some((r) => s.x > r.x && s.x < r.x + r.w && s.y > r.y && s.y < r.y + r.h);

  function mineHits(s: Shot): boolean {
    for (const f of w.foes) {
      if (f.gone || s.through.has(f) || !touches(f.body, s.x, s.y, s.r)) continue;
      if (s.kind === "pulse") { pulse(s.x, s.y); return true; }
      s.through.add(f);
      hitFoe(f, { damage: s.damage, kind: s.kind as Gun["kind"], x: s.x, y: s.y, dx: s.vx, dy: s.vy }, s.kind === "squad");
      if (s.kind === "blast") shell(s.x, s.y);
      if (s.kind !== "pierce") return true;
    }
    if (s.kind === "squad" || !w.items.strike(w, s.x, s.y, s.r, s.damage)) return false;
    burstAt(s);
    return s.kind !== "pierce";
  }

  /**
   * De frente solo cuenta Gary: si el tiro no lo toca, pasa. La cápsula a cuestas recibe lo que viene de atrás o de arriba. Y
   * mientras rueda no les pega nada a ninguno de los dos.
   */
  function theirsHits(s: Shot): boolean {
    // pasó rodando entre medio: que se note que funcionó
    if (gary.roll > 0 && !s.dodged && touches(gary.body, s.x, s.y, s.r + 3)) {
      s.dodged = true;
      effects.ring(s.x, s.y, 11, PAL.line, PAL.emberHot, 0.18);
      audio.dodge();
    }
    if (!isSafe(gary) && touches(hurtBox(gary), s.x, s.y, s.r)) {
      hitGary(s.damage, s.x - s.vx);
      return true;
    }
    const mate = w.squad.at(s.x, s.y, s.r);
    if (mate) {
      w.squad.hurt(w, mate, s.x - s.vx);
      return true;
    }
    const carried = capsule.state === "carried";
    const open = carried ? !isSafe(gary) && Math.sign(s.vx) !== -gary.dir : exposed(capsule);
    if (!open || !touches(carried ? { ...capsule.body, w: PACKED_W } : capsule.body, s.x, s.y, s.r)) return false;
    hitCapsule(WEAR.orb, s.x, s.y);
    return true;
  }

  function shotHits(s: Shot): boolean {
    if (s.mine ? mineHits(s) : theirsHits(s)) return true;
    if (!inWall(s)) return false;
    if (burstAt(s)) return true;
    effects.fx.burst(s.x, s.y, s.mine ? PAL.gold : PAL.rose, s.kind === "pierce" ? 10 : s.mine ? 3 : 6, 90);
    if (s.mine && s.kind === "pistol" && rand(s.x) > 0.6) audio.ricochet();
    return true;
  }

  // ---------- lo que alcanza a todos ----------

  const under = (b: Body, x: number, reach: number) => Math.abs(b.x - x) < reach + b.w / 2;
  const mates = (hit: (b: Body) => boolean, x: number) => { for (const m of w.squad.list) if (hit(m.body)) w.squad.hurt(w, m, x); };

  function stamp({ x, w: wide, y, h }: Rect) {
    const middle = x + wide / 2;
    const ground = y + h;
    const full = { x, y, w: wide, h: h + 90 };
    const under = (b: Body) => Math.abs(b.x - middle) < (b.w + wide) / 2 - 1 && b.y > ground && b.y < ground + 90;
    if (under(gary.body)) { hitGary(1, middle); expel(gary.body, full); }
    if (exposed(capsule) && under(capsule.body)) { hitCapsule(WEAR.slam, capsule.body.x, midY(capsule.body)); expel(capsule.body, full); }
    for (const m of w.squad.list) if (under(m.body)) { w.squad.hurt(w, m, middle); expel(m.body, full); }
    for (const f of [...w.foes]) if (!f.gone && !f.boss && under(f.body)) hitFoe(f, { damage: 20, kind: "blast", x: f.body.x, y: midY(f.body), dx: 0, dy: 1 });
  }

  return {
    shoot, hitGary, hitCapsule, fell, stamp,
    burn(x, top, low, half) {
      const box = hurtBox(gary);
      if (!isSafe(gary) && Math.abs(box.x - x) < half + box.w / 2 && box.y > top && box.y - box.h < low) hitGary(1, x);
    },
    ram(r, spares) {
      const hit = (b: Body) => b.x + b.w / 2 > r.x && b.x - b.w / 2 < r.x + r.w && b.y > r.y + 2 && b.y - b.h < r.y + r.h && !spares(b);
      if (hit(hurtBox(gary)) && !isSafe(gary)) hitGary(1, r.x + r.w);
      if (exposed(capsule) && hit(capsule.body)) hitCapsule(WEAR.train, capsule.body.x, midY(capsule.body));
      for (const f of [...w.foes]) if (!f.gone && !f.boss && hit(f.body)) { f.body.vx = -260; fell(f); }
    },
    bite(b, r) {
      const [x, y] = [b.x, midY(b)];
      // salta a la altura del pecho: agachado, pasa por arriba
      if (!isSafe(gary) && !gary.low && touches(hurtBox(gary), x, y, r)) { hitGary(1, x); return true; }
      const mate = w.squad.at(x, y, r);
      if (mate) { w.squad.hurt(w, mate, x); return true; }
      if (!inPlay(capsule) || capsule.state === "carried" || !touches(capsule.body, x, y, r)) return false;
      hitCapsule(WEAR.blast, x, y);
      return true;
    },
    shove(x, ground) {
      const { body } = gary;
      if (body.x - body.w / 2 < x && body.y > ground - 92) { hitGary(1, x - 30); body.x = x + body.w / 2 + 1; body.vx = Math.max(body.vx, 190); }
      for (const f of [...w.foes]) if (!f.gone && !f.boss && f.body.x < x && f.body.y > ground - 92 && f.kind !== "drone" && f.kind !== "hauler") fell(f);
    },
    stepShots: (dt) => shots.step(dt, shotHits, (s) => void burstAt(s), prey),
    blast(x, y, radius, power) {
      effects.boom(x, y, "mid");
      effects.fx.shake(0.5);
      audio.blast(Math.abs(x - gary.body.x) < 130);
      const safe = isSafe(gary);
      if (!safe && touches(hurtBox(gary), x, y, radius)) hitGary(power, x);
      if ((exposed(capsule) || (capsule.state === "carried" && !safe)) && touches(capsule.body, x, y, radius)) hitCapsule(WEAR.blast, capsule.body.x, midY(capsule.body));
      for (const f of [...w.foes]) if (!f.gone && touches(f.body, x, y, radius)) hitFoe(f, { damage: BLAST_TO_FOES, kind: "blast", x: f.body.x, y: midY(f.body), dx: f.body.x - x, dy: 0 });
      mates((b) => touches(b, x, y, radius), x);
      breakCrates(x, y, radius);
    },
    crush(x, ground, reach, hard) {
      if (under(hurtBox(gary), x, reach) && gary.body.y > ground - 8) hitGary(1, x);
      if (exposed(capsule) && under(capsule.body, x, reach) && capsule.body.y > ground - 10) hitCapsule(hard ? WEAR.slam : WEAR.step, capsule.body.x, midY(capsule.body));
      mates((b) => under(b, x, reach) && b.y > ground - 8, x);
    },
    scorch(x, half) {
      if (under(hurtBox(gary), x, half - 2)) hitGary(1, x);
      mates((b) => under(b, x, half - 2), x);
      if ((exposed(capsule) || (capsule.state === "carried" && !isSafe(gary))) && under(capsule.body, x, half - 4)) hitCapsule(WEAR.ray, capsule.body.x, midY(capsule.body));
      for (const f of [...w.foes]) if (!f.gone && !f.boss && f.kind !== "beacon" && under(f.body, x, half)) hitFoe(f, { damage: 9, kind: "blast", x: f.body.x, y: midY(f.body), dx: 0, dy: 1 });
    },
  };
}
