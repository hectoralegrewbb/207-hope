import { RIFLE } from "@/game/arsenal";
import { blocked, floorAt, onLedge } from "@/game/body";
import type { Foe } from "@/game/foes/foe";
import { NOTHING, type Command, type World } from "@/game/world";

/**
 * Un jugador de mentira: esquiva lo que llega a ver, pelea y va a lo que sigue. Sin cápsula, eso es la baliza más cercana (y
 * volver, cuando todo se cae). Con ella, la carga, la apoya para pelear y avanza.
 */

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
  /** Saltando un hueco: para dónde iba. En el aire no se arrepiente. */
  let lunge: -1 | 0 | 1 = 0;
  /** La tabla a la que está trepando. */
  let rung: { x: number; y: number; w: number } | null = null;
  /** Cuándo vio cada tiro: recién reacciona un rato después. */
  const seen = new Map<object, { at: number; done: boolean }>();

  const nearest = (w: World): Foe | null => {
    const thief = w.foes.find((f) => f.kind === "hauler" && w.capsule.state === "stolen");
    if (thief) return thief;
    // al que quedó del otro lado de una compuerta no le hace caso
    const walled = (f: Foe) => w.machines.gates.some((q) => q.plan.made === "door" && q.open < 0.2 && (f.body.x - q.plan.x) * (w.gary.body.x - q.plan.x) < 0);
    const visible = w.foes.filter((f) => f.kind !== "beacon" && !f.asleep && f.body.x > w.view.x - 4 && f.body.x < w.view.x + w.view.w + 4 && !walled(f));
    const far = (f: Foe) => Math.abs(f.body.x - w.gary.body.x) + (f.kind === "hauler" ? 60 : 0);
    return visible.sort((a, b) => far(a) - far(b))[0] ?? null;
  };

  /** Adónde hay que ir ahora, o null si no hay que moverse. */
  const goalOf = (w: World): { x: number; y: number; beacon?: Foe } | null => {
    if (w.fall?.running()) return { x: w.plan.shelter!, y: w.plan.ground };
    const b = w.front.nearest(w.gary.body.x);
    if (b) return { x: b.body.x, y: b.body.y, beacon: b };
    if (w.capsule.state === "sealed") {
      // primero las consolas que quedaron sin usar, y después adonde la guardan
      const c = w.machines.consoles.find((q) => !q.used && q.plan.x < w.capsule.body.x);
      return { x: c?.plan.x ?? w.capsule.body.x, y: w.plan.ground };
    }
    const { vigil } = w;
    if (vigil) {
      const { base, shell, stand } = w.plan.vigil!;
      const door = w.machines.consoles.find((q) => !q.used);
      if (vigil.phase === "bring") return { x: door && door.plan.x > w.gary.body.x - 60 ? door.plan.x : base, y: w.plan.ground };
      return { x: vigil.phase === "pick" ? shell : (stand.from + stand.to) / 2, y: w.plan.ground };
    }
    if (w.capsule.state === "adrift" || w.capsule.state === "waiting") return { x: w.plan.capsule!.x, y: w.plan.capsule!.y };
    // una toma que todavía tapa el paso, o la que hace andar el tren
    const socket = w.machines.sockets.find((s) => !s.done && s.plan.x > w.gary.body.x - 200);
    if (socket && (w.plan.exit === undefined || (w.machines.gate(socket.plan.opens ?? "")?.goal ?? 1) === 0)) return { x: socket.plan.x, y: socket.plan.y };
    if (w.plan.hatch) return w.plan.hatch;
    return w.plan.exit === undefined ? null : { x: w.plan.exit + 99, y: w.plan.ground };
  };

  /** Camina, trepa de tabla en tabla si está arriba, y le tira a la baliza cuando la tiene a tiro. */
  function travel(w: World, c: Command, goal: { x: number; y: number; beacon?: Foe }, leap: (time?: number) => void, armed: boolean) {
    const { gary } = w;
    const { body } = gary;
    const dx = goal.x - body.x;
    const way = dx > 0 ? 1 : -1;
    if (goal.y < body.y - 30 && Math.abs(dx) < 150) {
      // en el aire sigue yendo a la que había elegido
      const reach = w.plan.ledges.filter((l) => l.y < body.y - 6 && body.y - l.y < 50 && Math.abs(l.x + l.w / 2 - goal.x) < 130 && l.y >= goal.y - 4);
      if (body.grounded) rung = reach.sort((a, b) => a.y - b.y)[0] ?? null;
      const next = rung;
      if (next) {
        const gap = next.x + next.w / 2 - body.x;
        if (Math.abs(gap) > next.w / 2 - 9) {
          c.x = gap > 0 ? 1 : -1;
          // la que sigue está al costado: salta desde el borde
          if (body.grounded && !floorAt(w.land, body.x + c.x * 8, body.y, 4)) leap(0.45);
        } else if (body.grounded) leap(0.45);
        if (!body.grounded) c.x = Math.abs(gap) > 8 ? (gap > 0 ? 1 : -1) : 0;
        return;
      }
    }
    const level = Math.abs(goal.y - body.y) < 30;
    if (!goal.beacon || Math.abs(dx) > 118 || !level) { c.x = Math.abs(dx) > 6 ? way : 0; return; }
    if (gary.dir !== way) c.x = way;
    else if (Math.abs(dx) < 34) c.x = way === 1 ? -1 : 1;
    else if (armed && gary.ammo > spare) c.rifle = true;
    else c.pistol = true;
  }

  /** Prensas y láseres: espera a que pasen, aunque la cinta lo arrastre; si quedó abajo, sale. */
  function mindMachines(w: World, c: Command) {
    const { body } = w.gary;
    const { presses, lasers, belts } = w.machines;
    const way = c.x || w.gary.dir;
    const belt = belts.find((b) => body.grounded && body.x > b.x && body.x < b.x + b.w);
    const hold = () => { c.x = belt && Math.sign(belt.speed) === way ? (-way as 1 | -1) : 0; c.rollPressed = false; c.jumpPressed = false; };
    const under = presses.find((p) => Math.abs(p.plan.x - body.x) < p.plan.w / 2 + 8);
    if (under) { if (under.risky) { c.x = way as 1 | -1; c.rollPressed = true; } return; }
    if (presses.some((p) => p.risky && (p.plan.x - body.x) * way > 0 && Math.abs(p.plan.x - body.x) < p.plan.w / 2 + 30)) return hold();
    const beam = lasers.find((l) => (l.plan.x - body.x) * way > 0 && Math.abs(l.plan.x - body.x) < 30);
    if (!beam) return;
    const left = beam.plan.off - beam.clock;
    if (beam.state !== "off" || left < 0.7) hold();
  }

  /** El custodio: se corre de abajo, cruza el rayo rodando y le tira cuando queda clavado. */
  let wasX = 0;
  function fightKeeper(w: World, c: Command, foe: Foe, dt: number, leap: (time?: number) => void, shoot: () => void) {
    const { body, dir } = w.gary;
    const eye = foe.weakSpot!();
    const up = w.plan.ground - eye.y;
    const v = (foe.body.x - wasX) / dt;
    wasX = foe.body.x;
    const dx = foe.body.x - body.x;
    const away = (Math.abs(body.x - w.bounds.from) < 40 ? 1 : Math.abs(body.x - w.bounds.to) < 40 ? -1 : dx > 0 ? -1 : 1) as 1 | -1;
    if (up < 40) {
      if (dir !== Math.sign(dx)) c.x = dx > 0 ? 1 : -1;
      else if (Math.abs(dx) < 52) c.x = -Math.sign(dx) as 1 | -1;
      else shoot();
    } else if (up < 64 && Math.abs(v) > 120) {
      // viene barriendo: lo cruza rodando
      if (Math.abs(dx) < 34 && Math.sign(v) !== Math.sign(dx)) { c.x = dx > 0 ? 1 : -1; c.rollPressed = true; }
    } else if (Math.abs(dx) < 44) {
      c.x = away;
      if (Math.abs(dx) < 20 && roll() > 0.9) c.rollPressed = true;
    } else if (Math.abs(dx) < 120) { c.x = 0; if (dir !== Math.sign(dx)) c.x = dx > 0 ? 1 : -1; }
    if (body.grounded && w.shots.list.some((s) => !s.mine && s.y > body.y - 9 && Math.abs(s.x - body.x) < 34 && Math.sign(s.vx) === Math.sign(body.x - s.x))) leap(0.3);
  }

  /** El pozo: de reja en reja, sin parar, hasta la tapa. */
  function climb(w: World, c: Command, leap: (time?: number) => void) {
    const { body } = w.gary;
    const { hatch } = w.plan;
    if (body.y <= hatch!.y + 2 && body.grounded) { c.x = hatch!.x > body.x ? 1 : -1; return; }
    const well = w.plan.water!.flood!;
    const steps = [...w.plan.ledges, ...w.plan.blocks.filter((b) => b.y === hatch!.y)].filter((l) => l.x >= well.from - 2 && l.x + l.w <= well.to + 2);
    if (body.grounded) rung = steps.filter((l) => l.y < body.y - 6 && body.y - l.y < 36).sort((a, b) => a.y - b.y)[0] ?? null;
    if (!rung) { c.x = 1; return; }
    const gap = Math.max(rung.x + 8 - body.x, 0) || Math.min(rung.x + rung.w - 8 - body.x, 0);
    c.x = Math.abs(gap) > 1 ? (gap > 0 ? 1 : -1) : 0;
    if (body.grounded && (Math.abs(gap) < 20 || !floorAt(w.land, body.x + c.x * 8, body.y, 4))) leap(0.45);
  }

  /** La tuneladora: lejos del filo, y todo lo que tenga cuando abre el ojo. */
  function fightBorer(w: World, c: Command, foe: Foe, dt: number, shoot: () => void, armed: boolean) {
    const { body, dir } = w.gary;
    const edge = foe.body.x + 30;
    const v = (edge - wasX) / dt;
    wasX = edge;
    const open = foe.lights()[0].r > 60;
    const gap = body.x - edge;
    const room = w.plan.ride!.to - 64 - body.x;
    if (room < -8) c.x = -1;
    else if (!open && gap < 190 && room > 6) c.x = 1;
    else if (v > 60 && room > 6) c.x = 1;
    else if (open && gap > 150) c.x = -1;
    else if (dir !== -1) c.x = -1;
    else if (open && armed) shoot();
    else c.pistol = true;
  }

  /** Por la vía se va de nicho en nicho. Devuelve si tiene que esperar o correrse. */
  function mindTrains(w: World, c: Command): boolean {
    const { body } = w.gary;
    const q = w.trains.list.find((k) => body.x > k.plan.from - 40 && body.x < k.plan.to + 6);
    if (!q) return false;
    const left = q.phase === "quiet" ? q.plan.every - q.clock + 1.2 : 0;
    const pace = w.gary.loaded ? 82 : 116;
    const near = [...q.plan.niches].sort((a, b) => Math.abs(a - body.x) - Math.abs(b - body.x))[0];
    const ahead = q.plan.niches.find((n) => n > body.x + 20) ?? q.plan.to + 20;
    const inside = Math.abs(near - body.x) < 9;
    const goTo = (x: number) => { c.x = Math.abs(x - body.x) < 5 ? 0 : x > body.x ? 1 : -1; c.rollPressed = false; c.jumpPressed = false; };
    if (body.x < q.plan.from && left < 4.5) { c.x = 0; return true; }
    if (q.phase === "pass") { if (inside) { c.x = 0; return true; } return false; }
    if ((ahead - body.x) / pace < left - 0.3 && !(inside && left < 3.6)) return false;
    goTo(near);
    return true;
  }

  return (w: World, dt: number): Command => {
    const c: Command = { ...NOTHING };
    const { gary, capsule } = w;
    const { body } = gary;
    clock += dt;
    jump -= dt;
    crouch -= dt;
    hold -= dt;
    if (w.lost || w.farewells.held()) return c;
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
      else if (s.y > body.y - 9) leap(w.ride ? 0.14 : 0.34);
      else if (roll() > 0.55) tumble = true;
      else crouch = 0.5;
    }
    for (const b of w.barrage.lights()) if (Math.abs(b.x - body.x) < 24 && b.r < 30) flee = b.x > body.x ? -1 : 1;

    // la que quedó colgada: la mayoría vuelve a darle la mano
    const spot = seed % 4 ? w.farewells.spot() : null;
    if (spot) {
      if (w.farewells.reach(body)) c.carryPressed = roll() > 0.95;
      else c.x = spot.x + 10 > body.x ? 1 : -1;
      return c;
    }
    const foe = nearest(w);
    /** Metido en un charco: de ahí se sale, no se descansa. */
    const soaked = body.y > w.plan.ground + 4 && w.water.pools.some((p) => body.x > p.plan.from && body.x < p.plan.to);
    calm = foe ? 0 : calm + dt;
    const goal = goalOf(w);
    const fleeing = !!w.fall?.running();
    const climbing = gary.loaded && !!w.water.flood && w.water.flood.age >= 0;
    // al que está en otro piso, si no lo tiene justo arriba, lo deja
    const apart = !!foe && !["drone", "hauler", "hunter", "turret", "keeper", "borer", "walker"].includes(foe.kind) && Math.abs(foe.body.y - body.y) > 24 && !(foe.body.y < body.y && Math.abs(foe.body.x - body.x) < 40);
    const fighting = !!foe && !climbing && !apart && !(fleeing && Math.sign(foe.body.x - body.x) !== Math.sign(goal!.x - body.x)) && (Math.abs(foe.body.x - body.x) < 190 || !!w.director.arena());
    const hurt = w.squad.grim ? undefined : w.squad.list.find((m) => m.mood === "down" && !m.lost && Math.abs(m.body.x - body.x) < 70 && Math.abs(m.body.y - body.y) < 20);

    if (fighting && foe) {
      // atrás de la mampara no se puede tirar: sale
      const inCab = !!w.ride?.started && body.x > w.plan.ride!.to - 58 && foe.kind !== "hauler" && foe.body.x < body.x;
      const heavy = w.foes.filter((f) => f.kind !== "drone" && f.body.x > w.view.x - 20 && f.body.x < w.view.x + w.view.w + 20).length;
      // uno de cada dos la apoya para pelear; los otros no la sueltan nunca
      if (gary.loaded && seed % 4 < 2 && (heavy > 1 || foe.boss || foe.kind === "shield") && body.grounded && hold <= 0) { c.carryPressed = true; hold = 1.5; }
      const dx = foe.body.x - body.x;
      const gunY = body.y - 16;
      const flat = gunY > foe.body.y - foe.body.h - 2 && gunY < foe.body.y + 2;
      const facing = gary.dir === Math.sign(dx);
      const shootRifle = () => { c.rifle = true; };
      if (foe.kind === "borer") fightBorer(w, c, foe, dt, shootRifle, armed);
      else if (foe.kind === "keeper") fightKeeper(w, c, foe, dt, leap, () => { if (armed) shootRifle(); else c.pistol = true; });
      else if (foe.kind === "drone" || foe.kind === "hauler" || foe.kind === "hunter") {
        if (Math.abs(dx) > 9) c.x = dx > 0 ? 1 : -1;
        if (Math.abs(dx) < (foe.kind === "hunter" ? 18 : 13) && foe.body.y < body.y - 20) { c.up = true; if (foe.kind === "hunter" && armed && !gary.loaded) shootRifle(); else c.pistol = true; }
        if (flat && Math.abs(dx) < 170) { c.up = false; c.pistol = true; c.x = dx > 0 ? 1 : -1; }
        // si lo agarra en la línea de 45°, en diagonal y caminando
        const rise = body.y - 30 - (foe.body.y - foe.body.h / 2);
        if (rise > 10 && Math.abs(Math.abs(dx) - 14 - rise) < 10) { c.up = true; c.x = dx > 0 ? 1 : -1; c.pistol = true; }
      } else if (foe.body.y < body.y - 24 || foe.body.y > body.y + 24) {
        // está en otro piso: se pone justo debajo y tira para arriba, o lo deja y sigue
        const above = foe.body.y < body.y;
        if (above && Math.abs(dx) < 40) { if (Math.abs(dx) > 5) c.x = dx > 0 ? 1 : -1; else { c.up = true; c.pistol = true; } }
        else if (goal) travel(w, c, goal, leap, armed);
      } else if (foe.kind === "mine" || foe.kind === "crawler") {
        c.x = dx > 0 ? 1 : -1;
        if (Math.abs(dx) < 120) { crouch = 0.1; c.pistol = true; }
        if (Math.abs(dx) < 26 && foe.kind === "mine") { leap(0.3); crouch = 0; }
      } else if (foe.kind === "turret") {
        // cuelga del techo: se acerca un poco y le tira en diagonal, o sigue
        if (Math.abs(dx) < 16) { c.up = true; c.pistol = true; } else c.x = dx > 0 ? 1 : -1;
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
        // con ella encima no le sirve retroceder: se da vuelta y tira para el otro lado
        else if (range < 40 && !gary.loaded && Math.floor(clock * 2) % 2) c.x = dx > 0 ? -1 : 1;
        // desde arriba de algo los tiros le pasan por encima: se acerca
        if (!flat && body.grounded && foe.body.y > body.y + 2) { if (range > 22) c.x = dx > 0 ? 1 : -1; else leap(0.3); }
        const wall = blocked(w.land, body.x, gunY, foe.body.x, gunY);
        if (wall) c.x = dx > 0 ? 1 : -1;
        if (flat && range < 185 && facing && !wall) {
          if (armed && (tough ? breaks : heavy > 1 || gary.ammo > spare) && (gary.mode !== "spread" || range < 90)) shootRifle();
          else c.pistol = true;
          // sin nada que lo atraviese, lo salta y le tira de atrás o de arriba
          if (tough && !(armed && breaks) && range < 60) { c.x = dx > 0 ? 1 : -1; leap(0.4); }
        }
        if (!body.grounded && range < 14 && foe.body.y > body.y) { c.x = range > 4 ? (dx > 0 ? 1 : -1) : 0; c.down = true; c.pistol = true; c.rifle = false; }
      }
      if (inCab) { c.x = -1; c.down = false; crouch = 0; }
      // la cápsula no se descuida
      if (!gary.loaded && Math.abs(body.x - capsule.body.x) > 120 && capsule.state === "placed") c.x = capsule.body.x > body.x ? 1 : -1;
    } else if (capsule.state === "none" || capsule.state === "sealed" || capsule.state === "adrift") {
      // sin nadie cerca: a levantar al que se cayó, y a la baliza
      if (w.machines.near(body)) c.carryPressed = true;
      else if (hurt) {
        if (w.squad.within(body)) c.carryPressed = true;
        else c.x = hurt.body.x > body.x ? 1 : -1;
      } else if (goal) travel(w, c, goal, leap, armed);
    } else {
      // sin nadie cerca: a buscarla y a caminar
      const plug = w.machines.sockets.find((s) => s.plugged && (!s.done || w.ride?.started));
      const socket = gary.loaded && goal && w.machines.socketBy(body);
      if (socket && !socket.done) { if (Math.abs(socket.plan.x - body.x) < 12 && body.grounded && hold <= 0) { c.carryPressed = true; hold = 1; } else c.x = socket.plan.x > body.x ? 1 : -1; }
      else if (w.vigil && gary.loaded && w.machines.near(body)) c.carryPressed = true;
      else if (w.vigil && gary.loaded && w.vigil.phase === "bring" && Math.abs(goal!.x - body.x) < 12 && body.grounded) { if (hold <= 0) { c.carryPressed = true; hold = 1; } }
      else if (w.vigil && w.vigil.phase === "stand") c.x = Math.abs(goal!.x - body.x) > 40 ? (goal!.x > body.x ? 1 : -1) : 0;
      else if (plug) c.x = Math.abs(body.x - plug.plan.x + 70) > 20 ? (plug.plan.x - 70 > body.x ? 1 : -1) : 0;
      else if (gary.loaded && w.plan.hatch && body.x > w.plan.water!.flood!.at - 40) climb(w, c, leap);
      else if (!gary.loaded && capsule.state !== "stolen" && (capsule.state === "placed" || capsule.body.x - body.x < 140)) {
        const gap = capsule.body.x - body.x;
        if (Math.abs(gap) > (body.grounded ? 18 : 3)) c.x = gap > 0 ? 1 : -1;
        // quedó arriba de algo: salta a buscarla
        else if (capsule.body.y < body.y - 20) { c.x = gap > 0 ? 1 : -1; leap(0.45); }
        else if (capsule.body.y > body.y + 20 && onLedge(body, w.land)) { crouch = 0; c.down = true; c.jumpPressed = true; }
        else if (hold <= 0 && body.grounded) { c.carryPressed = true; hold = 0.4; }
      } else c.x = goal && goal.x < body.x - 8 ? -1 : 1;
      // con poca vida, descansa al lado de la cápsula
      if (gary.loaded && calm > 1 && !soaked && (gary.health < 4 || capsule.light < 50) && !w.plan.barrages.some((b) => body.x > b.from - 30 && body.x < b.to)) c.x = 0;
    }

    // los huecos se saltan con envión
    if (c.x && !climbing && w.plan.deep && body.grounded && !floorAt(w.land, body.x + c.x * 9, body.y, 40)) { leap(0.42); lunge = c.x; }
    // y los charcos contaminados, también
    const wet = c.x && body.grounded && w.water.pools.find((p) => p.y < w.plan.ground + 30 && (c.x > 0 ? p.plan.from - body.x < 11 && p.plan.from > body.x - 4 : body.x - p.plan.to < 11 && p.plan.to < body.x + 4));
    if (wet) { if (wet.plan.to - wet.plan.from < 60) { leap(0.45); lunge = c.x; } else c.x = 0; }
    if (flee) c.x = flee as 1 | -1;
    if (body.grounded && !c.jumpPressed) lunge = 0;
    else if (lunge) { c.x = lunge; c.up = c.down = false; }
    if (tumble || (flee && roll() > 0.5)) c.rollPressed = true;
    mindMachines(w, c);
    mindTrains(w, c);
    if (c.x && body.wall === c.x) blockedFor += dt;
    else blockedFor = Math.max(0, blockedFor - dt * 2);
    if (body.wall && c.x === body.wall && body.grounded) leap(0.4);
    if (blockedFor > 3) c.pistol = true;
    c.jump = jump > 0;
    if (crouch > 0 && body.grounded && jump <= 0) c.down = true;
    return c;
  };
}
