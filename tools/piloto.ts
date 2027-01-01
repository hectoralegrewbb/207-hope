import { RIFLE } from "@/game/arsenal";
import { midY } from "@/game/body";
import type { Foe } from "@/game/foes/foe";
import type { Command, World } from "@/game/world";

/** Un jugador de mentira: carga la cápsula, la apoya para pelear, esquiva lo que llega a ver y sigue. */

const IDLE: Command = { x: 0, up: false, down: false, jump: false, jumpPressed: false, rollPressed: false, pistol: false, rifle: false, riflePressed: false, carryPressed: false, modePressed: false };
/** Cuánto tarda en reaccionar, y cuántas veces de cada diez se acuerda de esquivar. */
const REACTION = 0.16;
const CARE = 0.72;

export function createPilot(seed: number) {
  let n = seed;
  const roll = () => { n = (n * 16807 + 7) % 2147483647; return n / 2147483647; };
  let jump = 0;
  let crouch = 0;
  let thought = 0;
  let calm = 0;
  let blockedFor = 0;
  let hold = 0;
  const seen = new WeakSet<object>();

  const nearest = (w: World): Foe | null => {
    const thief = w.foes.find((f) => f.kind === "hauler" && w.capsule.state === "stolen");
    if (thief) return thief;
    const visible = w.foes.filter((f) => f.body.x > w.view.x - 4 && f.body.x < w.view.x + w.view.w + 4);
    return visible.sort((a, b) => Math.abs(a.body.x - w.gary.body.x) - Math.abs(b.body.x - w.gary.body.x) + (a.kind === "hauler" ? 60 : 0) - (b.kind === "hauler" ? 60 : 0))[0] ?? null;
  };

  return (w: World, dt: number): Command => {
    const c: Command = { ...IDLE };
    const { gary, capsule } = w;
    const { body } = gary;
    thought += dt;
    jump -= dt;
    crouch -= dt;
    hold -= dt;
    if (w.lost) return c;
    const leap = (time = 0.3) => { if (body.grounded) { c.jumpPressed = true; c.down = false; } jump = time; };

    // esquivar: los tiros a la altura del pecho, agachado; los del piso, saltando; los de arriba, corriéndose
    let flee = 0;
    for (const s of w.shots.list) {
      if (s.mine || seen.has(s)) continue;
      const eta = s.vx ? (body.x - s.x) / s.vx : 9;
      const over = !s.vx && Math.abs(s.x - body.x) < 9 && s.vy > 0 && s.y < body.y;
      if (!(eta > 0 && eta < 0.42) && !over) continue;
      if (thought < REACTION) continue;
      seen.add(s);
      if (roll() > CARE) continue;
      if (over) flee = roll() > 0.5 ? 1 : -1;
      else if (s.y > body.y - 9) leap(0.34);
      else if (s.y < body.y - 12 && body.grounded) crouch = 0.45;
    }
    for (const b of w.barrage.lights()) if (Math.abs(b.x - body.x) < 24 && b.r < 30) flee = b.x > body.x ? -1 : 1;

    const foe = nearest(w);
    calm = foe ? 0 : calm + dt;
    const fighting = !!foe && (Math.abs(foe.body.x - body.x) < 190 || !!w.director.arena());

    if (fighting && foe) {
      const heavy = w.foes.filter((f) => f.kind !== "drone" && f.body.x > w.view.x - 20 && f.body.x < w.view.x + w.view.w + 20).length;
      if (gary.loaded && (heavy > 1 || foe.boss || foe.kind === "shield") && body.grounded && hold <= 0) { c.carryPressed = true; hold = 1.5; }
      const dx = foe.body.x - body.x;
      const gunY = body.y - 14;
      const flat = gunY > foe.body.y - foe.body.h - 2 && gunY < foe.body.y + 2;
      const flying = foe.kind === "drone" || foe.kind === "hauler";
      if (flying) {
        if (Math.abs(dx) > 7) c.x = dx > 0 ? 1 : -1;
        else { c.up = true; c.pistol = true; }
        if (Math.abs(dx) < 12 && foe.body.y < body.y - 20) { c.up = true; c.pistol = true; }
        if (flat && Math.abs(dx) < 170) { c.up = false; c.pistol = true; c.x = dx > 0 ? 1 : -1; }
      } else if (foe.kind === "mine") {
        c.x = dx > 0 ? 1 : -1;
        if (Math.abs(dx) < 120) { crouch = 0.1; c.pistol = true; }
        if (Math.abs(dx) < 24) leap(0.3);
      } else if (foe.boss) {
        const eyeY = foe.body.y - 17;
        const range = Math.abs(dx);
        c.x = range > 120 ? (dx > 0 ? 1 : -1) : range < 62 ? (dx > 0 ? -1 : 1) : 0;
        if (gary.dir !== Math.sign(dx)) c.x = dx > 0 ? 1 : -1;
        const mode = foe.stun > 0 ? "pierce" : gary.charge >= 9 ? "pulse" : "pierce";
        if (gary.mode !== mode) c.modePressed = true;
        if (body.grounded && jump <= 0 && roll() > 0.96) leap(0.42);
        if (Math.abs(body.y - 14 - eyeY) < 12 && gary.dir === Math.sign(dx)) { if (gary.charge >= RIFLE[gary.mode].cost) { c.rifle = true; c.riflePressed = !gary.loaded; } else c.pistol = true; }
      } else {
        const range = Math.abs(dx);
        if (gary.dir !== Math.sign(dx)) c.x = dx > 0 ? 1 : -1;
        else if (range > 150) c.x = dx > 0 ? 1 : -1;
        else if (range < 40) c.x = dx > 0 ? -1 : 1;
        if (flat && range < 185 && gary.dir === Math.sign(dx)) {
          const tough = foe.kind === "shield";
          if (!gary.loaded && gary.charge >= 2 && (tough || heavy > 1)) { if (gary.mode !== "pierce") c.modePressed = true; else { c.rifle = true; c.riflePressed = true; } }
          else if (tough) {
            // sin energía, lo salta y le tira de atrás o de arriba
            c.pistol = true;
            if (range < 60) { c.x = dx > 0 ? 1 : -1; leap(0.4); }
          } else c.pistol = true;
        }
        if (!body.grounded && range < 12 && foe.body.y > body.y) { c.down = true; c.pistol = true; }
      }
      // la cápsula no se descuida
      if (!gary.loaded && Math.abs(body.x - capsule.body.x) > 120 && capsule.state === "placed") c.x = capsule.body.x > body.x ? 1 : -1;
    } else {
      // sin nadie cerca: a buscarla y a caminar
      if (!gary.loaded && capsule.state !== "stolen" && (capsule.state === "placed" || capsule.body.x - body.x < 140)) {
        const gap = capsule.body.x - body.x;
        if (Math.abs(gap) > 12) c.x = gap > 0 ? 1 : -1;
        else if (hold <= 0 && body.grounded) { c.carryPressed = true; hold = 0.4; }
      } else c.x = 1;
      // con poca vida, descansa al lado de la cápsula
      if (gary.loaded && calm > 1 && (gary.health < 4 || capsule.light < 50) && !w.plan.barrages.some((b) => body.x > b.from - 30 && body.x < b.to)) c.x = 0;
    }

    if (flee) { c.x = flee as 1 | -1; if (!gary.loaded && body.grounded && gary.rollRest <= 0) c.rollPressed = true; }
    if (c.x && body.wall === c.x) blockedFor += dt;
    else blockedFor = Math.max(0, blockedFor - dt * 2);
    if (body.wall && c.x === body.wall && body.grounded) leap(0.4);
    if (blockedFor > 3) { c.pistol = true; }
    c.jump = jump > 0;
    if (crouch > 0 && body.grounded && jump <= 0) { c.down = true; }
    if (thought > REACTION) thought = 0;
    void midY;
    return c;
  };
}
