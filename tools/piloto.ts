import { RIFLE } from "@/game/arsenal";
import type { Foe } from "@/game/foes/foe";
import { NOTHING, type Command, type World } from "@/game/world";

/** Un jugador de mentira: carga la cápsula, la apoya para pelear, esquiva lo que llega a ver y sigue. */

/** Cuánto tarda en reaccionar, y cuántas veces de cada diez se acuerda de esquivar. */
const REACTION = 0.25;
const CARE = 0.7;

/** `spare`: cuántas balas se guarda. Con 0 usa el rifle para todo. */
export function createPilot(seed: number, spare = 30) {
  let n = seed;
  const roll = () => { n = (n * 16807 + 7) % 2147483647; return n / 2147483647; };
  let clock = 0;
  let jump = 0;
  let crouch = 0;
  let calm = 0;
  let blockedFor = 0;
  let hold = 0;
  /** Cuándo vio cada tiro: recién reacciona un rato después. */
  const seen = new Map<object, { at: number; done: boolean }>();

  const nearest = (w: World): Foe | null => {
    const thief = w.foes.find((f) => f.kind === "hauler" && w.capsule.state === "stolen");
    if (thief) return thief;
    const visible = w.foes.filter((f) => f.body.x > w.view.x - 4 && f.body.x < w.view.x + w.view.w + 4);
    const far = (f: Foe) => Math.abs(f.body.x - w.gary.body.x) + (f.kind === "hauler" ? 60 : 0);
    return visible.sort((a, b) => far(a) - far(b))[0] ?? null;
  };

  return (w: World, dt: number): Command => {
    const c: Command = { ...NOTHING };
    const { gary, capsule } = w;
    const { body } = gary;
    clock += dt;
    jump -= dt;
    crouch -= dt;
    hold -= dt;
    if (w.lost) return c;
    const leap = (time = 0.3) => { if (body.grounded) { c.jumpPressed = true; c.down = false; } jump = time; };
    const gun = RIFLE[gary.mode];
    const armed = gary.ammo >= gun.cost;

    // esquivar: los tiros a la altura del pecho, agachado o rodando; los del piso, saltando; los de arriba, corriéndose
    let flee = 0;
    let tumble = false;
    for (const s of w.shots.list) {
      if (s.mine) continue;
      let note = seen.get(s);
      if (!note) seen.set(s, (note = { at: clock, done: false }));
      if (note.done || clock - note.at < REACTION) continue;
      const eta = s.vx ? (body.x - s.x) / s.vx : 9;
      const over = !s.vx && Math.abs(s.x - body.x) < 10 && s.vy > 0 && s.y < body.y;
      if (!(eta > 0 && eta < 0.34) && !over) continue;
      note.done = true;
      if (roll() > CARE) continue;
      if (over) flee = roll() > 0.5 ? 1 : -1;
      else if (s.y > body.y - 9) leap(0.34);
      else if (roll() > 0.55) tumble = true;
      else crouch = 0.5;
    }
    for (const b of w.barrage.lights()) if (Math.abs(b.x - body.x) < 24 && b.r < 30) flee = b.x > body.x ? -1 : 1;

    const foe = nearest(w);
    calm = foe ? 0 : calm + dt;
    const fighting = !!foe && (Math.abs(foe.body.x - body.x) < 190 || !!w.director.arena());

    if (fighting && foe) {
      const heavy = w.foes.filter((f) => f.kind !== "drone" && f.body.x > w.view.x - 20 && f.body.x < w.view.x + w.view.w + 20).length;
      if (gary.loaded && (heavy > 1 || foe.boss || foe.kind === "shield") && body.grounded && hold <= 0) { c.carryPressed = true; hold = 1.5; }
      const dx = foe.body.x - body.x;
      const gunY = body.y - 16;
      const flat = gunY > foe.body.y - foe.body.h - 2 && gunY < foe.body.y + 2;
      const facing = gary.dir === Math.sign(dx);
      const shootRifle = () => { c.rifle = true; c.riflePressed = !gary.loaded; };
      if (foe.kind === "drone" || foe.kind === "hauler") {
        if (Math.abs(dx) > 9) c.x = dx > 0 ? 1 : -1;
        if (Math.abs(dx) < 13 && foe.body.y < body.y - 20) { c.up = true; c.pistol = true; }
        if (flat && Math.abs(dx) < 170) { c.up = false; c.pistol = true; c.x = dx > 0 ? 1 : -1; }
      } else if (foe.kind === "mine") {
        c.x = dx > 0 ? 1 : -1;
        if (Math.abs(dx) < 120) { crouch = 0.1; c.pistol = true; }
        if (Math.abs(dx) < 26) { leap(0.3); crouch = 0; }
      } else if (foe.boss) {
        const eye = foe.weakSpot!();
        const range = Math.abs(dx);
        c.x = range > 120 ? (dx > 0 ? 1 : -1) : range < 62 ? (dx > 0 ? -1 : 1) : 0;
        if (!facing) c.x = dx > 0 ? 1 : -1;
        if (body.grounded && jump <= 0 && roll() > 0.955) leap(0.42);
        if (Math.abs(body.y - 16 - eye.y) < 11 && facing) { if (armed) shootRifle(); else c.pistol = true; }
      } else {
        const range = Math.abs(dx);
        const tough = foe.kind === "shield";
        const breaks = gary.mode === "pierce" || gary.mode === "blast" || gary.mode === "pulse";
        if (!facing) c.x = dx > 0 ? 1 : -1;
        else if (range > 150) c.x = dx > 0 ? 1 : -1;
        else if (range < 40) c.x = dx > 0 ? -1 : 1;
        if (flat && range < 185 && facing) {
          if (!gary.loaded && armed && (tough ? breaks : heavy > 1 || gary.ammo > spare) && (gary.mode !== "spread" || range < 90)) shootRifle();
          else c.pistol = true;
          // sin nada que lo atraviese, lo salta y le tira de atrás o de arriba
          if (tough && !(armed && breaks) && range < 60) { c.x = dx > 0 ? 1 : -1; leap(0.4); }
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

    if (flee) c.x = flee as 1 | -1;
    if (tumble || (flee && roll() > 0.5)) c.rollPressed = true;
    if (c.x && body.wall === c.x) blockedFor += dt;
    else blockedFor = Math.max(0, blockedFor - dt * 2);
    if (body.wall && c.x === body.wall && body.grounded) leap(0.4);
    if (blockedFor > 3) c.pistol = true;
    c.jump = jump > 0;
    if (crouch > 0 && body.grounded && jump <= 0) c.down = true;
    return c;
  };
}
