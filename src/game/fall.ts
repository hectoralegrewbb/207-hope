import { clamp, ease, mix, rand, span } from "@/core/draw";
import type { World } from "@/game/world";
import type { LevelPlan, RobotKind } from "@/levels/types";

/**
 * Lo que pasa cuando parece que se ganó: se calla todo, las naves cierran el cielo y empiezan a caer balizas hasta que no se
 * pueden contar. La oscuridad avanza de derecha a izquierda, apaga los faroles que se habían prendido y hay que volver.
 */

/** Segundos de festejo antes de que empiece. */
const CHEER = 3;
/** Desde que empieza: cuándo se cierra el cielo, cuándo caen las balizas y cuándo avanza la oscuridad. */
const CLOSE = [0.4, 4.2];
const RAIN = { from: 1, every: 0.62, least: 0.055, faster: 0.86, most: 207 };
const RUN = 4.6;
const SPEED = 82;
/** Lo que queda de claridad adelante y atrás de la oscuridad. */
const LIGHT = { open: 0.36, shut: 0.1 };
const CHASE: RobotKind[] = ["guard", "mine", "guard", "shield", "guard", "mine"];
/** Cada cuánto uno de los que siguen a Gary se queda a cubrir. */
const STAY_EVERY = 4.2;
/** Lo que aguanta el que quedó del otro lado. */
const HOLD = 1.5;

export type Fall = {
  /** Ya empezó: no hay vuelta. */
  begun: () => boolean;
  /** Ya avanza la oscuridad. */
  running: () => boolean;
  /** Hasta dónde llegó: a la derecha de `edge` no queda luz. */
  edge: number;
  /** De 0 a 1: cuánto se cerró el cielo. */
  shut: number;
  /** Cada cuánto cae algo, mientras se corre. */
  siege: { every: number } | null;
  /** Las que se ven caer: en qué parte del ancho de la pantalla, qué tan lejos (0 a 1) y hace cuánto. */
  rain: { at: number; far: number; age: number }[];
  step: (w: World, dt: number) => void;
};

export function createFall(plan: LevelPlan): Fall {
  let age = -1;
  let nextRain = RAIN.from;
  let pause = RAIN.every;
  let nextFoe = 0.4;
  let nextSky = 2.2;
  let nextStay = 2.6;
  let turn = 0;
  let rumble = 0;

  /** Una baliza más, en algún lugar de la ciudad. Cada vez caen más seguido. */
  function rain(w: World) {
    while (age > nextRain && w.front.all < RAIN.most) {
      const many = 1 + Math.floor(w.front.all / 24);
      w.front.all = Math.min(RAIN.most, w.front.all + many);
      if (fall.rain.length < 9) fall.rain.push({ at: rand(w.front.all * 3.7), far: rand(w.front.all * 1.9), age: 0 });
      w.sky.beams = Math.min(46, w.sky.beams + 1);
      nextRain += pause;
      pause = Math.max(RAIN.least, pause * RAIN.faster);
      if (rumble <= 0) { w.audio.fallen(); w.effects.fx.shake(0.28); rumble = 0.16; }
    }
  }

  /** Los que persiguen: desde la oscuridad, y cada tanto uno del cielo, adelante. */
  function hunt(w: World, dt: number) {
    const back = Math.sign(w.gary.body.x - (plan.shelter ?? 0)) || 1;
    const alive = w.foes.filter((f) => !f.gone).length;
    if ((nextFoe -= dt) <= 0 && alive < 6) {
      nextFoe = 1.05;
      const x = back > 0 ? w.view.x + w.view.w + 20 : w.view.x - 20;
      w.spawn({ kind: CHASE[turn++ % CHASE.length], x, y: plan.ground, dir: back > 0 ? -1 : 1 });
    }
    if ((nextSky -= dt) > 0 || alive > 6) return;
    nextSky = 3.4;
    const x = w.gary.body.x - back * 120;
    if (Math.abs(x - (plan.shelter ?? 0)) > 60) w.spawn({ kind: turn % 3 ? "guard" : "drone", x, y: plan.ground - 70, dir: back > 0 ? 1 : -1, sky: true });
  }

  /** De a uno se dan vuelta y se quedan. Cuando la oscuridad los pasa, no se los ve más en pie. */
  function farewell(w: World, dt: number) {
    if ((nextStay -= dt) <= 0) {
      nextStay = STAY_EVERY;
      const last = w.squad.list.filter((m) => m.post === null && m.mood !== "down").sort((a, b) => b.body.x - a.body.x)[0];
      if (last) last.post = last.body.x;
    }
    for (const m of w.squad.list) if (m.body.x > fall.edge + SPEED * HOLD && m.mood !== "down") w.squad.hurt(w, m, m.body.x + 20, 9);
  }

  const fall: Fall = {
    begun: () => age >= 0,
    running: () => age > RUN,
    edge: plan.w + 400,
    shut: 0,
    siege: null,
    rain: [],
    step(w, dt) {
      for (const r of fall.rain) r.age += dt;
      fall.rain = fall.rain.filter((r) => r.age < 0.9);
      if (age < 0) {
        if (w.front.clear < CHEER) return;
        age = 0;
        w.squad.grim = true;
        w.audio.hush();
      }
      age += dt;
      rumble -= dt;
      fall.shut = ease(span(age, CLOSE[0], CLOSE[1]));
      w.sky.dawn = plan.sky.dawn * (1 - fall.shut);
      const dark = clamp((w.gary.body.x - fall.edge + 90) / 180, 0, 1);
      w.sky.light = mix(mix(plan.sky.light, LIGHT.open, fall.shut), LIGHT.shut, dark);
      rain(w);
      if (age < RUN) {
        // arranca a la derecha de lo que se ve
        fall.edge = Math.min(plan.w + 200, w.view.x + w.view.w + 60);
        if (age + dt >= RUN) { w.say("retreat"); w.audio.alarm(); }
        return;
      }
      fall.siege = { every: 1.9 };
      // si se escapa mucho, se apura
      const lead = fall.edge - w.gary.body.x;
      fall.edge -= SPEED * (lead > 330 ? 1.5 : 1) * dt;
      for (const l of w.front.lamps) if (l.on && l.x > fall.edge) Object.assign(l, { on: false, wait: 0.01 });
      hunt(w, dt);
      farewell(w, dt);
    },
  };
  return fall;
}
