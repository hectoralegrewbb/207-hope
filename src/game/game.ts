import { createAudio, silentAudio } from "@/audio";
import { STEP, evenStep } from "@/core/clock";
import { chase, dot, fade, type Rect } from "@/core/draw";
import { createDisplay } from "@/core/display";
import { drawText, drawTextCentered, textWidth } from "@/core/font";
import { createInput, type Action } from "@/core/input";
import { drawMenu, drawPanel, inRect, menuHeight, type Hit, type MenuItem } from "@/core/menu";
import { PAL } from "@/core/palette";
import { LOGO, drawLogo } from "@/art/logo";
import { podPhase } from "@/art/pod";
import { createCamera, stepCamera, type Camera } from "@/game/camera";
import { powerOf } from "@/game/capsule";
import { drawHud } from "@/game/hud";
import { createStage } from "@/game/render";
import { loadSave, storeSave } from "@/game/save";
import { ENDING, LOSSES, WORDS } from "@/game/texts";
import { drawPad, layPad } from "@/game/touchPad";
import { foeInLine } from "@/game/aimHelp";
import { createWorld, type Command, type World } from "@/game/world";
import { AVENUE } from "@/levels/avenue";

/** Une todo: en qué pantalla se está, el paso del tiempo y qué se dibuja. Las reglas del juego están en world.ts. */

type Mode = "load" | "title" | "play" | "pause" | "options" | "end";

/** Segundos entre perder y volver al refugio, y entre llegar y el resumen. */
const RETRY_AFTER = 1.9;
const END_AFTER = 2.4;
/** La pelea sigue sonando un rato después del último robot. */
const CALM_AFTER = 5;
/** A qué altura de la pantalla va el piso: con el dedo, más arriba, para que los botones no tapen la calle. */
const FLOOR_AT = { keys: 0.83, touch: 0.67 };
const PLAN = AVENUE;

export function startGame(root: HTMLElement) {
  const display = createDisplay(root);
  const input = createInput(root, display.toLogical);
  const audio = createAudio();
  const save = loadSave();
  const stage = createStage(PLAN);
  const query = new URLSearchParams(location.search);

  let mode: Mode = "load";
  let before: Mode = "title";
  let loaded = 0;
  let t = 0;
  let sel = 0;
  let hits: Hit[] = [];
  let pauseAt: Rect | null = null;
  /** Negro de 0 a 1, y hacia dónde va. */
  let dark = 1;
  let sinceFoe = 99;
  let nextBoom = 4;
  let phase = 0;
  let fit = display.resize(false);

  /** La escena del inicio: Gary y la cápsula, al lado del fuego. */
  const still = createWorld(PLAN, silentAudio(), 0);
  still.gary.dir = -1;
  let world: World = still;
  let camera: Camera = createCamera();

  const onlyFingers = query.has("tactil") || (matchMedia("(pointer: coarse)").matches && !matchMedia("(pointer: fine)").matches);
  const isTouch = () => input.device() === "touch" || (input.device() === "" && onlyFingers);
  const resize = () => { fit = display.resize(isTouch()); };

  function applyOptions() {
    audio.setMusic(save.music);
    audio.setSfx(save.sfx);
    for (const w of [world, still]) Object.assign(w.effects.fx.settings, { shake: save.shake, haptics: save.haptics });
  }

  function go(next: Mode) {
    mode = next;
    sel = 0;
  }

  function play(refuge: number) {
    world = createWorld(PLAN, audio, refuge);
    camera = createCamera();
    sinceFoe = 99;
    dark = 1;
    applyOptions();
    go("play");
  }

  function toTitle() {
    world = still;
    dark = 1;
    go("title");
  }

  const yesNo = (on: boolean) => (on ? WORDS.options.on : WORDS.options.off);
  const toggle = (label: string, key: "music" | "sfx" | "shake" | "haptics" | "auto"): MenuItem => ({ label, value: yesNo(save[key]), run: () => { save[key] = !save[key]; applyOptions(); storeSave(save); } });

  function items(): MenuItem[] {
    const m = WORDS.menu;
    const options: MenuItem = { label: m.options, run: () => { before = mode; go("options"); } };
    if (mode === "title") return [
      ...(save.refuge >= 0 ? [{ label: m.resume, run: () => play(save.refuge) }, { label: m.restart, run: () => { save.refuge = -1; storeSave(save); play(-1); } }] : [{ label: m.play, run: () => play(-1) }]),
      options,
    ];
    if (mode === "pause") return [{ label: m.keepOn, run: () => go("play") }, { label: m.retry, run: () => play(world.refuge) }, options, { label: m.quit, run: toTitle }];
    if (mode === "options") return [toggle(WORDS.options.music, "music"), toggle(WORDS.options.sfx, "sfx"), toggle(WORDS.options.shake, "shake"), toggle(WORDS.options.haptics, "haptics"), ...(isTouch() ? [toggle(WORDS.options.auto, "auto")] : []), { label: m.back, run: () => go(before) }];
    if (mode === "end") return [{ label: m.again, run: () => play(-1) }, { label: m.quit, run: toTitle }];
    return [];
  }

  function stepMenu() {
    const list = items();
    if (!list.length) return;
    const by = (input.pressed("down") ? 1 : 0) - (input.pressed("up") ? 1 : 0);
    if (by) {
      sel = (sel + by + list.length) % list.length;
      audio.ui();
    }
    const tap = input.taps.find((p) => hits.some((r) => inRect(p, r)));
    if (tap) sel = hits.find((r) => inRect(tap, r))!.index;
    if (tap || input.pressed("confirm")) {
      audio.confirm();
      list[Math.min(sel, list.length - 1)].run();
    } else if (input.pressed("back")) {
      if (mode === "options") go(before);
      else if (mode === "pause") go("play");
    }
  }

  function command(): Command {
    const held = (a: Action) => input.held(a);
    return {
      x: ((held("right") ? 1 : 0) - (held("left") ? 1 : 0)) as -1 | 0 | 1, up: held("up"), down: held("down"), jump: held("jump"), jumpPressed: input.pressed("jump"),
      // con el dedo no hay botón para rodar: es abajo y salto
      rollPressed: input.pressed("roll") || (isTouch() && held("down") && input.pressed("jump")),
      pistol: held("pistol") || (save.auto && isTouch() && foeInLine(world)), rifle: held("rifle"), riflePressed: input.pressed("rifle"), carryPressed: input.pressed("carry"), modePressed: input.pressed("mode"),
    };
  }

  function stepPlay(dt: number) {
    const tapped = pauseAt && input.taps.some((p) => inRect({ x: p.x, y: p.y - fit.bandY }, pauseAt!));
    if (input.pressed("pause") || tapped) return go("pause");
    if (world.effects.fx.frozen()) world.effects.fx.update(dt);
    else world.step(command(), dt);
    sinceFoe = world.foes.length ? 0 : sinceFoe + dt;
    if (world.refuge > save.refuge) {
      save.refuge = world.refuge;
      storeSave(save);
    }
    if (world.lost && world.lost.age > RETRY_AFTER) play(world.refuge);
    if (world.won > END_AFTER) {
      save.refuge = -1;
      storeSave(save);
      go("end");
    }
  }

  function stepSound(dt: number) {
    const playing = mode === "play" || mode === "pause" || (mode === "options" && before === "pause");
    const boss = world.foes.some((f) => f.boss);
    const fighting = playing && sinceFoe < CALM_AFTER && !world.lost && world.won < 0;
    audio.mood({ song: fighting ? (boss ? "boss" : "fight") : "calm", level: fighting ? 2 : 1, open: mode === "play" || !playing ? 1 : 0.3 });
    // el latido de la cápsula, cuando no hay nadie más haciendo ruido
    const { capsule, gary } = world;
    const now = podPhase(t, { power: powerOf(capsule), sinceHit: capsule.sinceHit });
    if (now < phase && mode === "play" && !fighting && !world.lost) audio.heart(Math.max(0, 1 - Math.abs(capsule.body.x - gary.body.x) / 150));
    phase = now;
    nextBoom -= dt;
    if (nextBoom > 0 || mode === "load") return;
    nextBoom = 4 + Math.random() * 8;
    audio.farBoom();
  }

  function step(dt: number) {
    t += dt;
    dark = chase(dark, mode === "load" ? 1 : world.lost && world.lost.age > RETRY_AFTER - 0.5 ? 1 : world.won > END_AFTER - 0.7 ? 1 : mode === "end" ? 0.72 : 0, mode === "play" ? 6 : 3, dt);
    if (mode === "load") {
      loaded = stage.scenery.warm();
      if (loaded < 1) return;
      const asked = Number(query.get("refugio") ?? NaN);
      if (Number.isNaN(asked)) go("title");
      else play(asked - 1);
      return;
    }
    if (mode === "play") stepPlay(dt);
    else {
      stepMenu();
      if (mode === "title" || (mode === "options" && before === "title")) still.step({ x: 0, up: false, down: false, jump: false, jumpPressed: false, rollPressed: false, pistol: false, rifle: false, riflePressed: false, carryPressed: false, modePressed: false }, dt);
    }
    stepSound(dt);
  }

  // ---------- dibujo ----------

  function aimCamera(dt: number) {
    if (world !== still) return stepCamera(camera, world, fit.viewW, fit.viewH, dt, isTouch() ? FLOOR_AT.touch : FLOOR_AT.keys);
    const wide = fit.viewW > fit.viewH;
    const x = Math.round(still.gary.body.x - fit.viewW * (wide ? 0.72 : 0.5));
    still.view = { x, y: Math.round(Math.min(PLAN.h - fit.viewH, PLAN.ground - fit.viewH * (wide ? 0.8 : 0.66))), w: fit.viewW, h: fit.viewH };
  }

  function drawMenus() {
    const g = display.ui;
    const { w, h } = fit;
    const list = items();
    const wide = w > h;
    if (mode === "load") {
      const bar = Math.min(120, w - 40);
      drawTextCentered(g, WORDS.loading, w / 2, h / 2 - 12, PAL.ash);
      dot(g, (w - bar) / 2, h / 2, PAL.stoneDark, bar, 3);
      dot(g, (w - bar) / 2, h / 2, PAL.line, bar * loaded, 3);
      return;
    }
    if (!list.length) return void (hits = []);
    const tall = menuHeight(list.length);
    if (mode === "title" || (mode === "options" && before === "title")) {
      const cx = wide ? Math.round(Math.max(74, w * 0.27)) : Math.round(w / 2);
      const top = wide ? Math.max(8, Math.round((h - LOGO.h - 14 - tall) / 2) - 2) : Math.round(h * 0.1);
      drawLogo(g, cx - LOGO.w / 2, top, t);
      hits = drawMenu(g, list, sel, cx, wide ? top + LOGO.h + 14 : Math.round(h * 0.74), t, 116);
      return;
    }
    const title = mode === "pause" ? WORDS.paused : mode === "options" ? WORDS.menu.options : ENDING.done;
    const extra = mode === "end" ? 62 : 0;
    const box = { x: Math.round(w / 2 - 78), y: Math.round(h / 2 - (tall + 34 + extra) / 2), w: 156, h: tall + 34 + extra };
    drawPanel(g, box, PAL.line);
    drawTextCentered(g, title, w / 2, box.y + 10, PAL.line, mode === "end" ? 1 : 2);
    if (mode === "end") {
      const { stats } = world;
      const time = `${Math.floor(stats.time / 60)}:${String(Math.floor(stats.time % 60)).padStart(2, "0")}`;
      [[ENDING.time, time], [ENDING.robots, String(stats.robots)], [ENDING.hits, String(stats.capsuleHits)]].forEach(([label, value], i) => {
        drawText(g, label, box.x + 16, box.y + 26 + i * 11, PAL.ash);
        drawText(g, value, box.x + box.w - 16 - textWidth(value), box.y + 26 + i * 11, PAL.bone);
      });
      drawTextCentered(g, ENDING.next, w / 2, box.y + 66, PAL.emberLight);
    }
    hits = drawMenu(g, list, sel, w / 2, box.y + 28 + extra, t);
  }

  function render(dt: number) {
    const ui = display.ui;
    ui.clearRect(0, 0, fit.w, fit.h);
    if (mode !== "load") {
      aimCamera(dt);
      stage.draw(display.world, world, t, dt);
      if (mode === "pause" || (mode === "options" && before === "pause")) fade(display.world, fit.viewW, fit.viewH, 0.55);
      fade(display.world, fit.viewW, fit.viewH, dark);
    }
    const touch = isTouch();
    if (mode === "play") {
      const pad = touch ? layPad(fit.w, fit.h, fit.bandY + 30, display.fullWidth()) : null;
      input.setZones(pad?.zones ?? [], pad?.stickArea ?? null);
      ui.save();
      ui.translate(0, fit.bandY);
      pauseAt = drawHud(ui, fit.w, fit.bandH, world, touch, t);
      if (world.lost && world.lost.age > 0.5) drawTextCentered(ui, LOSSES[world.lost.why], fit.w / 2, Math.round(fit.bandH * 0.4), PAL.bone, 2, PAL.void);
      ui.restore();
      if (pad) drawPad(ui, pad, input.stick, input.held, world);
      if (pad && fit.h > fit.w && t % 12 < 3) drawTextCentered(ui, WORDS.rotate, fit.w / 2, fit.h - 9, PAL.ashDark);
    } else input.setZones([], null);
    drawMenus();
    display.present(mode !== "load");
  }

  // ---------- el tiempo ----------

  let last = performance.now();
  let owed = 0;
  function frame(now: number) {
    requestAnimationFrame(frame);
    const passed = evenStep(Math.min(0.1, (now - last) / 1000));
    last = now;
    owed += passed;
    input.poll();
    for (let i = 0; owed >= STEP - 1e-6 && i < 5; i++) {
      step(STEP);
      input.endStep();
      owed -= STEP;
    }
    render(passed);
  }

  input.onFirstGesture(() => {
    audio.unlock();
    applyOptions();
    resize();
  });
  window.addEventListener("resize", resize);
  root.addEventListener("pointerdown", () => queueMicrotask(resize));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && mode === "play") go("pause");
    audio.sleep(document.hidden);
  });
  resize();
  applyOptions();
  // ?prueba deja la partida a mano para las pruebas automáticas
  if (query.has("prueba")) Object.assign(window, { hope: { world: () => world, mode: () => mode, play } });
  requestAnimationFrame(frame);
}
