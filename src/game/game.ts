import { createAudio, silentAudio } from "@/audio";
import { STEP, evenStep } from "@/core/clock";
import { chase, fade, type Rect } from "@/core/draw";
import { createDisplay } from "@/core/display";
import { drawTextCentered } from "@/core/font";
import { createInput, type Action } from "@/core/input";
import { inRect, type Hit, type MenuItem } from "@/core/menu";
import { PAL } from "@/core/palette";
import { warmBooms } from "@/art/boom";
import { podPhase } from "@/art/pod";
import { warmSoldiers } from "@/art/soldier";
import { foeInLine } from "@/game/aimHelp";
import { createCamera, stepCamera, type Camera } from "@/game/camera";
import { inPlay, powerOf } from "@/game/capsule";
import { drawHud } from "@/game/hud";
import { createStage, type Stage } from "@/game/render";
import { loadSave, storeSave } from "@/game/save";
import { drawHome, drawLoading, drawSheet, type Sheet } from "@/game/screens";
import { LOSSES, SUMMARY, WORDS } from "@/game/texts";
import { drawPad, layPad } from "@/game/touchPad";
import { FROM_START, NOTHING, createWorld, type Command, type Progress, type World } from "@/game/world";
import { CAMPAIGN, nextPlayable } from "@/levels";
import { AVENUE } from "@/levels/avenue";
import { createScene, type Scene } from "@/scenes";

/** Une todo: en qué pantalla se está, el paso del tiempo y qué se dibuja. Las reglas del juego están en world.ts. */

type Mode = "load" | "title" | "levels" | "options" | "play" | "pause" | "clear" | "scene" | "mission";

/** Segundos entre perder y volver al refugio, y entre llegar y el resumen. */
const RETRY_AFTER = 1.9;
const END_AFTER = { walk: 2.4, free: 0.9, launched: 1.5 };
/** La pelea sigue sonando un rato después del último robot. */
const CALM_AFTER = 5;
/** A qué altura de la pantalla va el piso: con el dedo, más arriba, para que los botones no tapen la calle. */
const FLOOR_AT = { keys: 0.83, touch: 0.67 };
/** Y en las emboscadas, lo que la cámara se corre para el lado de los botones. */
const SPARE = 72;
/** El inicio se ve con la avenida de fondo, y solo ese pedazo. */
const HOME = CAMPAIGN.findIndex((c) => c.plan === AVENUE);
const HOME_VIEW = [320, 1400] as const;

const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const titleOf = (i: number) => `${i + 1} · ${CAMPAIGN[i].name}`;

export function startGame(root: HTMLElement) {
  const display = createDisplay(root);
  const input = createInput(root, display.toLogical);
  const audio = createAudio();
  const save = loadSave();
  const query = new URLSearchParams(location.search);

  /** Los fondos ya preparados: el del inicio y el del nivel que se está jugando. */
  const stages = new Map<number, Stage>();
  function stageOf(i: number): Stage {
    let s = stages.get(i);
    if (!s) {
      for (const k of [...stages.keys()]) if (k !== HOME) stages.delete(k);
      stages.set(i, (s = createStage(CAMPAIGN[i].plan!)));
    }
    return s;
  }

  let mode: Mode = "load";
  let before: Mode = "title";
  let loaded = 0;
  /** Qué hacer cuando termina de cargar. */
  let ready: (() => void) | null = null;
  let level = HOME;
  let scene: Scene | null = null;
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
  const still = createWorld(AVENUE, silentAudio(), { last: 0, lit: [0] });
  still.gary.dir = -1;
  let world: World = still;
  let camera: Camera = createCamera();

  const onlyFingers = query.has("tactil") || (matchMedia("(pointer: coarse)").matches && !matchMedia("(pointer: fine)").matches);
  const isTouch = () => input.device() === "touch" || (input.device() === "" && onlyFingers);
  // en la misión no hay botones: la cámara no hace falta que se acerque
  const resize = () => { fit = display.resize(isTouch() && !scene); };

  function applyOptions() {
    audio.setMusic(save.music);
    audio.setSfx(save.sfx);
    for (const w of [world, still]) Object.assign(w.effects.fx.settings, { shake: save.shake, haptics: save.haptics });
  }

  function go(next: Mode) {
    mode = next;
    sel = 0;
  }

  // ---------- entrar y salir de un nivel ----------

  function play(progress: Progress) {
    world = createWorld(CAMPAIGN[level].plan!, audio, progress);
    camera = createCamera();
    sinceFoe = 99;
    dark = 1;
    applyOptions();
    go("play");
  }

  /** Prepara el fondo del nivel y arranca. */
  function enter(i: number, progress: Progress = FROM_START) {
    level = i;
    save.level = i;
    save.progress = progress;
    storeSave(save);
    closeScene();
    stageOf(i);
    loaded = 0;
    ready = () => {
      warmSoldiers([...new Set(CAMPAIGN[i].plan!.mates.map((m) => m.look))]);
      play(progress);
    };
    go("load");
  }

  function closeScene() {
    if (!scene) return;
    scene = null;
    resize();
  }

  function toTitle() {
    closeScene();
    world = still;
    level = HOME;
    dark = 1;
    go("title");
  }

  /** Terminó el nivel: lo que sigue queda guardado, con las balas que tenía. */
  function finish() {
    const next = nextPlayable(level);
    save.level = next;
    save.progress = { last: -1, lit: [], kit: { ammo: world.gary.ammo, mode: world.gary.mode } };
    storeSave(save);
    dark = 1;
    if (!world.plan.after) return go("clear");
    scene = createScene(world.plan.after, audio);
    resize();
    go("scene");
  }

  // ---------- botones ----------

  const yesNo = (on: boolean) => (on ? WORDS.options.on : WORDS.options.off);
  const toggle = (label: string, key: "music" | "sfx" | "shake" | "haptics" | "auto"): MenuItem => ({ label, value: yesNo(save[key]), run: () => { save[key] = !save[key]; applyOptions(); storeSave(save); } });

  function items(): MenuItem[] {
    const m = WORDS.menu;
    const open = (next: Mode) => () => { before = mode; go(next); };
    const quit: MenuItem = { label: m.quit, run: toTitle };
    const back: MenuItem = { label: m.back, run: () => go(before) };
    const moves: MenuItem = { label: WORDS.options.moves, value: WORDS.moves[save.moves], run: () => { save.moves = save.moves === "stick" ? "cross" : "stick"; storeSave(save); } };
    const next = nextPlayable(level);
    const onward = (label: string): MenuItem[] => (next < 0 ? [] : [{ label, run: () => enter(next, save.progress) }]);
    if (mode === "title") return [
      save.level >= 0 && CAMPAIGN[save.level]?.plan ? { label: m.resume, value: CAMPAIGN[save.level].name, run: () => enter(save.level, save.progress) } : { label: m.play, run: () => enter(nextPlayable(-1)) },
      { label: m.levels, run: open("levels") }, { label: m.options, run: open("options") },
    ];
    if (mode === "levels") return [...CAMPAIGN.map((c, i): MenuItem => ({ label: titleOf(i), value: c.plan ? "" : WORDS.missing, run: () => { if (c.plan) enter(i); } })), { ...back, run: () => go("title") }];
    if (mode === "pause") return [{ label: m.keepOn, run: () => go("play") }, { label: world.refuge < 0 ? m.restart : m.retry, run: () => play(world.progress()) }, { label: m.options, run: open("options") }, quit];
    if (mode === "options") return [toggle(WORDS.options.music, "music"), toggle(WORDS.options.sfx, "sfx"), toggle(WORDS.options.shake, "shake"), toggle(WORDS.options.haptics, "haptics"), ...(isTouch() ? [moves, toggle(WORDS.options.auto, "auto")] : []), back];
    if (mode === "clear") return [...onward(m.next), { label: m.again, run: () => enter(level) }, quit];
    if (mode === "mission") return [...onward(next === level + 1 ? m.start : (CAMPAIGN[next]?.name ?? "")), quit];
    return [];
  }

  function sheet(): Sheet {
    if (mode === "pause") return { title: WORDS.paused };
    if (mode === "options") return { title: WORDS.menu.options };
    if (mode === "levels") return { title: WORDS.menu.levels };
    if (mode === "mission") return { title: SUMMARY.mission, big: CAMPAIGN[level + 1].name, note: CAMPAIGN[level + 1].plan ? undefined : SUMMARY.pending };
    const { stats, squad, plan } = world;
    const rows: [string, string][] = [[SUMMARY.time, clockOf(stats.time)], [SUMMARY.robots, String(stats.robots)], plan.capsule ? [SUMMARY.hits, String(stats.capsuleHits)] : [SUMMARY.helped, String(squad.helped)]];
    if (plan.vigil) return { title: SUMMARY.end, rows: rows.slice(0, 2) };
    if (plan.beacons.length) return { title: SUMMARY.free, big: plan.name, rows };
    // de la nave sale uno solo
    if (plan.farewells) return { title: SUMMARY.escaped, rows: [...rows, [SUMMARY.squad, `1/${plan.mates.length + 1}`]] };
    return { title: SUMMARY.done[plan.id], rows, note: nextPlayable(level) < 0 ? SUMMARY.next : undefined };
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
      else if (mode === "levels") go("title");
      else if (mode === "pause") go("play");
    }
  }

  // ---------- un paso ----------

  function command(): Command {
    input.setLoose(!world.gary.body.grounded);
    const held = (a: Action) => input.held(a);
    return {
      x: ((held("right") ? 1 : 0) - (held("left") ? 1 : 0)) as -1 | 0 | 1, up: held("up"), down: held("down"), jump: held("jump"), jumpPressed: input.pressed("jump"),
      rollPressed: input.pressed("roll"),
      pistol: held("pistol") || (save.auto && isTouch() && foeInLine(world)), rifle: held("rifle"), carryPressed: input.pressed("carry"),
    };
  }

  function stepPlay(dt: number) {
    const tapped = pauseAt && input.taps.some((p) => inRect({ x: p.x, y: p.y - fit.bandY }, pauseAt!));
    if (input.pressed("pause") || tapped) return go("pause");
    if (world.effects.fx.frozen()) world.effects.fx.update(dt);
    else world.step(command(), dt);
    sinceFoe = world.foes.some((f) => f.kind !== "beacon" && !f.asleep) ? 0 : sinceFoe + dt;
    if (world.refuge !== save.progress.last) {
      save.progress = world.progress();
      storeSave(save);
    }
    if (world.lost && world.lost.age > RETRY_AFTER) play(world.progress());
    else if (world.won > endAfter()) finish();
  }
  const endAfter = () => (world.boarded ? END_AFTER.launched : world.plan.exit === undefined && !world.plan.hatch ? END_AFTER.free : END_AFTER.walk);

  function stepScene(dt: number) {
    const s = scene!;
    s.step(dt, input.pressed("confirm") || input.pressed("pistol") || input.taps.length > 0);
    if (s.done() || input.pressed("back")) {
      dark = 1;
      // la misión deja paso al próximo nivel; las demás, al resumen
      if (world.plan.after === "briefing") return go("mission");
      closeScene();
      go("clear");
    }
  }

  function stepSound(dt: number) {
    const playing = mode === "play" || mode === "pause" || (mode === "options" && before === "pause");
    const { fall } = world;
    // cuando se cierra el cielo no queda música
    const hushed = playing && !!fall?.begun() && !fall.running();
    const boss = world.foes.some((f) => f.boss) || !!fall?.running();
    const fighting = playing && !hushed && sinceFoe < CALM_AFTER && !world.lost && world.won < 0;
    // en el cuarto del fondo, silencio; y al final, la tranquila, aunque estén todos tirando
    const { vigil } = world;
    const part = playing && vigil ? vigil.phase : null;
    const quiet = hushed || part === "rest" || part === "pick" || part === "end";
    const own = scene?.music?.();
    const song = part === "stand" ? "calm" : fighting ? (boss ? "boss" : "fight") : "calm";
    audio.mood({ song, level: own ? own.level : quiet || scene ? 0 : fighting || part === "stand" ? 2 : 1, open: own ? own.open : quiet ? 0 : scene ? 0.4 : mode === "play" || !playing ? 1 : 0.3 });
    // el latido de la cápsula, cuando no hay nadie más haciendo ruido
    const { capsule, gary } = world;
    const now = podPhase(t, { power: powerOf(capsule), sinceHit: capsule.sinceHit });
    if (now < phase && mode === "play" && !fighting && !world.lost && !world.vigil?.swapped() && (inPlay(capsule) || capsule.state === "waiting")) audio.heart(Math.max(0, 1 - Math.abs(capsule.body.x - gary.body.x) / 150));
    phase = now;
    nextBoom -= dt;
    if (nextBoom > 0 || mode === "load" || scene) return;
    // mientras la ciudad pelea, las bombas son muchas más
    const busy = playing && world.sky.dawn > 0;
    nextBoom = busy ? 1.4 + Math.random() * 3 : 4 + Math.random() * 8;
    audio.farBoom();
  }

  function darkGoal() {
    if (mode === "load") return 1;
    if (mode === "clear") return 0.72;
    if (mode === "scene") return scene!.dark();
    if (mode === "mission") return 0.8;
    return (world.lost && world.lost.age > RETRY_AFTER - 0.5) || world.won > endAfter() - 0.7 ? 1 : 0;
  }

  function step(dt: number) {
    t += dt;
    dark = mode === "scene" ? scene!.dark() : chase(dark, darkGoal(), mode === "play" ? 6 : 3, dt);
    if (mode === "load") {
      const { scenery } = stageOf(level);
      loaded = ((ready ? scenery.warm() : scenery.warm(...HOME_VIEW)) + warmBooms(9)) / 2;
      if (loaded < 1) return;
      if (ready) return void ready();
      const asked = Number(query.get("nivel") ?? NaN) - 1;
      const refuge = Number(query.get("refugio") ?? 0) - 1;
      if (CAMPAIGN[asked]?.plan) enter(asked, refuge < 0 ? FROM_START : { last: refuge, lit: Array.from({ length: refuge + 1 }, (_, i) => i) });
      else go("title");
      return;
    }
    if (mode === "play") stepPlay(dt);
    else if (mode === "scene") stepScene(dt);
    else {
      stepMenu();
      if (world === still) still.step(NOTHING, dt);
    }
    stepSound(dt);
  }

  // ---------- dibujo ----------

  function aimCamera(dt: number) {
    if (world !== still) return stepCamera(camera, world, fit.viewW, fit.viewH, dt, isTouch() ? FLOOR_AT.touch : FLOOR_AT.keys, isTouch() ? SPARE : 0);
    const wide = fit.viewW > fit.viewH;
    const x = Math.round(still.gary.body.x - fit.viewW * (wide ? 0.72 : 0.5));
    still.view = { x, y: Math.round(Math.min(AVENUE.h - fit.viewH, AVENUE.ground - fit.viewH * (wide ? 0.8 : 0.66))), w: fit.viewW, h: fit.viewH };
  }

  function drawMenus() {
    const g = display.ui;
    if (mode === "load") return drawLoading(g, fit, ready ? titleOf(level) : "", loaded);
    const list = items();
    hits = !list.length ? [] : mode === "title" ? drawHome(g, fit, list, sel, t) : drawSheet(g, fit, sheet(), list, sel, t);
  }

  function drawPlay(ui: typeof display.ui, touch: boolean) {
    // cuando no hay nada que hacer, los botones tampoco están
    const pad = touch && !world.vigil?.held() ? layPad(fit.w, fit.h, fit.bandY + 30, display.fullWidth(), save.moves) : null;
    input.setZones(pad?.zones ?? [], pad?.stickArea ?? null);
    ui.save();
    ui.translate(0, fit.bandY);
    ui.globalAlpha = world.vigil?.hud ?? 1;
    pauseAt = drawHud(ui, fit.w, fit.bandH, world, touch, t, `${WORDS.level} ${level + 1}`);
    ui.globalAlpha = 1;
    if (world.lost && world.lost.age > 0.5) drawTextCentered(ui, LOSSES[world.lost.why], fit.w / 2, Math.round(fit.bandH * 0.4), PAL.bone, 2, PAL.void);
    ui.restore();
    if (pad) drawPad(ui, pad, input.stick, input.held, world);
    if (pad && fit.h > fit.w && t % 12 < 3) drawTextCentered(ui, WORDS.rotate, fit.w / 2, fit.h - 9, PAL.ashDark);
  }

  function render(dt: number) {
    const ui = display.ui;
    ui.clearRect(0, 0, fit.w, fit.h);
    if (mode !== "load") {
      if (scene) scene.draw(display.world, fit.viewW, fit.viewH, t, dt);
      else {
        aimCamera(dt);
        stageOf(level).draw(display.world, world, t, dt);
      }
      if (mode === "pause" || ((mode === "options" || mode === "levels") && (before === "pause" || mode === "levels"))) fade(display.world, fit.viewW, fit.viewH, 0.55);
      fade(display.world, fit.viewW, fit.viewH, dark);
    }
    if (mode === "play") drawPlay(ui, isTouch());
    else input.setZones([], null);
    if (mode === "scene") scene!.drawWords(ui, fit.w, fit.h, t);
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
  if (query.has("prueba")) Object.assign(window, { hope: { world: () => world, mode: () => mode, enter, scene: () => scene } });
  requestAnimationFrame(frame);
}
