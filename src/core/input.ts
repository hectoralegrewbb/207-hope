/**
 * Entrada unificada: teclado, joystick y táctil dicen lo mismo, y el juego no sabe cuál se usa.
 * Táctil: a la derecha van los botones; a la izquierda, una palanca flotante o una cruz, según lo que pida el juego.
 */

export type Action = "left" | "right" | "up" | "down" | "jump" | "roll" | "pistol" | "rifle" | "carry" | "pause" | "confirm" | "back";
/**
 * Un botón táctil. Las esquinas de la cruz valen por dos. `cross`: es de la cruz; el dedo no se desliza de ahí a los otros.
 * `direct`: hay que apoyar el dedo ahí; si llega corriéndose desde otro, no cuenta.
 */
export type Zone = { action: Action; more?: Action; cross?: boolean; direct?: boolean; x: number; y: number; w: number; h: number };
type Area = { x: number; y: number; w: number; h: number };

const KEYMAP: Record<string, Action[]> = {
  ArrowLeft: ["left"], KeyA: ["left"],
  ArrowRight: ["right"], KeyD: ["right"],
  ArrowUp: ["up"], KeyW: ["up"],
  ArrowDown: ["down"], KeyS: ["down"],
  Space: ["jump", "confirm"], KeyZ: ["jump", "confirm"],
  KeyX: ["pistol"], KeyJ: ["pistol"],
  KeyC: ["rifle"], KeyK: ["rifle"],
  KeyE: ["carry"], KeyF: ["carry"],
  ShiftLeft: ["roll"], ShiftRight: ["roll"], KeyV: ["roll"], KeyL: ["roll"], KeyQ: ["roll"],
  Enter: ["confirm"],
  Escape: ["pause", "back"], KeyP: ["pause"],
};

/** Botones del joystick, con la numeración estándar: A salta, X pistola, B y los de la izquierda ruedan, Y cápsula, los de la derecha para el rifle. */
const PAD: [button: number, actions: Action[]][] = [
  [0, ["jump", "confirm"]], [2, ["pistol"]], [1, ["roll", "back"]], [3, ["carry"]], [5, ["rifle"]], [7, ["rifle"]], [4, ["roll"]], [6, ["roll"]], [9, ["pause"]],
  [12, ["up"]], [13, ["down"]], [14, ["left"]], [15, ["right"]],
];
const PAD_DEAD = 0.45;

export type Device = "" | "touch" | "keys";
export type Stick = { active: boolean; ox: number; oy: number; x: number; y: number };
const STICK_REACH = 16;
/** Cuánto hay que correr el dedo para que cuente. Arriba y abajo piden más: sirven para apuntar. */
const STICK_SIDE = 4;
const STICK_RISE = 9;
/**
 * Qué tan de costado tiene que ir el dedo para caminar, comparado con lo que va para arriba o abajo. Una vez abajo pide mucho
 * más: así el que está agachado no se para ni se da vuelta porque se le corrió el dedo.
 */
const SIDEWAYS = { free: 0.45, down: 0.85 };
/** Lo mismo para subir la mira: entre eso y lo de arriba queda la franja de la diagonal. */
const UPWARDS = 0.65;
/** Y cuándo deja de estar abajo. */
const DOWN = { enter: 0.8, leave: 0.5, rise: 5 };

export type Input = {
  held: (a: Action) => boolean;
  pressed: (a: Action) => boolean;
  stick: Stick;
  taps: { x: number; y: number }[];
  /** Con qué se está jugando. Vacío hasta que se toca algo. */
  device: () => Device;
  setZones: (zones: Zone[], stickArea: Area | null) => void;
  /** En el aire nadie está agachado: abajo y un costado valen juntos, para tirar en diagonal. */
  setLoose: (on: boolean) => void;
  /** Leer el joystick, al empezar el cuadro. */
  poll: () => void;
  /** Olvidar lo recién apretado, al terminar cada paso. */
  endStep: () => void;
  onFirstGesture: (fn: () => void) => void;
};

export function createInput(area: HTMLElement, toLogical: (clientX: number, clientY: number) => { x: number; y: number }): Input {
  const keys = new Set<Action>();
  const pad = new Set<Action>();
  const fingers = new Map<number, Zone>();
  const fresh = new Set<Action>();
  const taps: { x: number; y: number }[] = [];
  const stick: Stick = { active: false, ox: 0, oy: 0, x: 0, y: 0 };
  let zones: Zone[] = [];
  let stickArea: Area | null = null;
  let stickId: number | null = null;
  /** La palanca está para abajo. */
  let low = false;
  let loose = false;
  let device: Device = "";
  const gestures: (() => void)[] = [];

  const held = (a: Action) => keys.has(a) || pad.has(a) || byStick(a) || [...fingers.values()].some((z) => z.action === a || z.more === a);
  /** Apoya el dedo en un botón. Lo que ya venía apretado no cuenta como nuevo. */
  function press(id: number, zone: Zone) {
    for (const a of [zone.action, zone.more]) if (a && !held(a)) fresh.add(a);
    fingers.set(id, zone);
  }
  const gesture = () => { while (gestures.length) gestures.shift()!(); };
  const inside = (p: { x: number; y: number }, a: Area) => p.x >= a.x && p.y >= a.y && p.x < a.x + a.w && p.y < a.y + a.h;

  window.addEventListener("keydown", (e) => {
    const actions = KEYMAP[e.code];
    if (!actions) return;
    e.preventDefault();
    gesture();
    device = "keys";
    for (const a of actions) {
      if (!keys.has(a)) fresh.add(a);
      keys.add(a);
    }
  });
  window.addEventListener("keyup", (e) => KEYMAP[e.code]?.forEach((a) => keys.delete(a)));
  window.addEventListener("blur", () => {
    keys.clear();
    fingers.clear();
    stickId = null;
    stick.active = false;
  });

  area.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    // adentro de otra página, el preventDefault evita también que el clic traiga el teclado al juego
    window.focus();
    gesture();
    if (e.pointerType === "touch") device = "touch";
    const p = toLogical(e.clientX, e.clientY);
    area.setPointerCapture?.(e.pointerId);
    const zone = zones.find((z) => inside(p, z));
    if (zone) press(e.pointerId, zone);
    else if (stickId === null && stickArea && inside(p, stickArea)) {
      stickId = e.pointerId;
      low = false;
      Object.assign(stick, { active: true, ox: p.x, oy: p.y, x: p.x, y: p.y });
    } else taps.push(p);
  });
  area.addEventListener("pointermove", (e) => {
    const p = toLogical(e.clientX, e.clientY);
    if (e.pointerId === stickId) {
      const [dx, dy] = [p.x - stick.ox, p.y - stick.oy];
      const d = Math.hypot(dx, dy);
      // si el dedo se va lejos, la base lo sigue
      if (d > STICK_REACH) {
        stick.ox += (dx / d) * (d - STICK_REACH);
        stick.oy += (dy / d) * (d - STICK_REACH);
      }
      Object.assign(stick, p);
      const [sx, sy] = [Math.abs(stick.x - stick.ox), stick.y - stick.oy];
      low = low ? sy > DOWN.rise && sy > sx * DOWN.leave : sy > STICK_RISE && sy > sx * DOWN.enter;
      // abajo, la base acompaña al dedo de costado: los corrimientos chicos no se van sumando
      if (low && !loose && sx < sy * 0.6) stick.ox += (stick.x - stick.ox) * 0.3;
      return;
    }
    // deslizar de un botón a otro sin levantar el dedo
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const zone = zones.find((z) => inside(p, z) && !!z.cross === !!was.cross);
    if (zone && zone !== was && !zone.direct) press(e.pointerId, zone);
  });
  const lift = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (e.pointerId !== stickId) return;
    stickId = null;
    stick.active = false;
  };
  area.addEventListener("pointerup", lift);
  area.addEventListener("pointercancel", lift);
  area.addEventListener("contextmenu", (e) => e.preventDefault());

  const byStick = (a: Action) => {
    if (!stick.active) return false;
    const [dx, dy] = [stick.x - stick.ox, stick.y - stick.oy];
    const aside = Math.abs(dx) > STICK_SIDE && Math.abs(dx) > Math.abs(dy) * (low && !loose ? SIDEWAYS.down : SIDEWAYS.free);
    if (a === "left") return aside && dx < 0;
    if (a === "right") return aside && dx > 0;
    if (a === "up") return dy < -STICK_RISE && Math.abs(dy) > Math.abs(dx) * UPWARDS;
    if (a === "down") return low;
    return false;
  };

  return {
    held,
    pressed: (a) => fresh.has(a),
    stick,
    taps,
    device: () => device,
    setZones(list, at) {
      zones = list;
      stickArea = at;
    },
    setLoose: (on) => { loose = on; },
    poll() {
      const now = new Set<Action>();
      for (const gp of navigator.getGamepads?.() ?? []) {
        if (!gp) continue;
        const [ax, ay] = [gp.axes[0] ?? 0, gp.axes[1] ?? 0];
        if (ax < -PAD_DEAD) now.add("left");
        if (ax > PAD_DEAD) now.add("right");
        if (ay < -PAD_DEAD) now.add("up");
        if (ay > PAD_DEAD) now.add("down");
        for (const [button, actions] of PAD) if (gp.buttons[button]?.pressed) actions.forEach((a) => now.add(a));
      }
      if (now.size) device = "keys";
      for (const a of now) if (!pad.has(a)) fresh.add(a);
      pad.clear();
      now.forEach((a) => pad.add(a));
    },
    endStep() {
      fresh.clear();
      taps.length = 0;
    },
    onFirstGesture: (fn) => void gestures.push(fn),
  };
}
