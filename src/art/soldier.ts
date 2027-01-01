import { createClay, type Inks, type Ramp, type Skin, type Vec } from "@/core/clay";
import { clamp, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import { CLOTH, PAL } from "@/core/palette";
import { sculpt, type GunHold, type Head, type Outfit } from "@/art/gary/body";
import { CROUCH, HURT, airborne, idle, sprint } from "@/art/gary/clips";
import { ANKLE, mixPose, type Pose } from "@/art/gary/rig";
import { tipOf, toMuzzle } from "@/art/gary/weapons";

/**
 * Los demás del 207. Es el mismo cuerpo de Gary con otra ropa y otra cabeza. Como son varios, cada cuadro se dibuja una sola vez
 * y se guarda. A ellos tampoco se les ven los ojos.
 */

export type SoldierClip = "stand" | "run" | "air" | "duck" | "hurt" | "down" | "rise" | "cheer" | "lost" | "talk" | "type" | "hold" | "hang" | "fall" | "salute";
export type SoldierLook = {
  /** Quién es: ropa y cabeza. */
  look: number;
  clip: SoldierClip;
  /** Cuánto va del movimiento, de 0 a 1. */
  k: number;
  dir: 1 | -1;
  /** Hacia dónde apunta, respecto de donde mira. Negativo es para arriba. */
  angle: number;
  kick: boolean;
};

const { leather, mustard, skin, umber, shade, navy, earth, ashen, fern, auburn, silver, beard, helmet, canvas, strap } = CLOTH;

// ---------- cabezas ----------

const face = (tone: Ramp): Inks => ({ k: [shade, 1], s: [tone, 2], S: [tone, 1], y: [mustard, 2], z: [mustard, 3] });
/** Casco y pasamontañas. */
const HOODED: Head = { id: "hooded", rows: ["...HHhh...", "..HHhhhh..", ".HHhhhhhd.", ".HhhhhhhD.", ".hyyhhhhdD", ".DkkkkkkkD", ".Cccccccc.", ".Ccccccc..", "..Ccccc..."], inks: { ...face(skin), H: [ashen, 3], h: [ashen, 2], d: [ashen, 1], D: [ashen, 2], c: [earth, 2], C: [earth, 1] } };
/** Gorro de lana, auriculares y una colita. */
const RADIO: Head = { id: "radio", rows: ["...WWww...", "..WWwwwww.", ".WwwwwwwV.", ".VwVwVwVw.", "qPLkkkkkk.", "qqLLkkksS.", ".qqLsssS..", ".qq.sss...", "..q......."], inks: { ...face(umber), W: [mustard, 3], w: [mustard, 2], V: [mustard, 1], P: [auburn, 1], q: [auburn, 2], L: [ashen, 1] } };
/** El más viejo: gorra con visera y barba blanca. */
const VETERAN: Head = { id: "veteran", rows: ["...HHhh...", "..HHhhhh..", ".HhyyhhhD.", ".hhhhhhDDD", ".BkkkkkkDD", ".BkkkkssS.", ".Bbbkbsss.", "..bbbbbb..", "..BbbbB..."], inks: { ...face(skin), H: [fern, 3], h: [fern, 2], D: [fern, 1], b: [silver, 3], B: [silver, 2] } };
/** Casco cerrado. */
const SHELL: Head = { id: "shell", rows: ["...HHhh...", "..HHhhhh..", ".HHhhhhhd.", ".Hhyhhhhhd", ".hhkkkkkkk", ".hkkkLkkkk", ".dhkkkkkkd", ".ddhhhhhd.", "..ddddd..."], inks: { ...face(skin), H: [helmet, 3], h: [helmet, 2], d: [helmet, 1], L: [navy, 2] } };

/** El brazalete del escuadrón. */
const band: Skin = (_, v) => (v > 0.34 && v < 0.78 ? { ramp: mustard } : null);
const bare = (tone: Ramp): Skin => (_, v) => (v > 0.34 ? { ramp: tone } : null);
const glove: Skin = (_, v) => (v > 0.62 ? { ramp: leather } : null);

const OUTFITS: Outfit[] = [
  { coat: navy, pants: canvas, neck: earth, sleeve: band, cuff: glove, head: HOODED },
  { coat: earth, pants: ashen, neck: auburn, sleeve: band, cuff: bare(umber), head: RADIO },
  { coat: fern, pants: earth, neck: strap, sleeve: band, cuff: bare(skin), head: VETERAN },
  { coat: ashen, pants: navy, neck: beard, sleeve: band, cuff: glove, head: SHELL },
];
const LOOKS = OUTFITS.length;

// ---------- poses propias ----------

/** Sentado en el piso, agarrándose la panza. */
const SITTING: Pose = { hip: { x: -3.4, y: -2.9 }, lean: -0.1, head: 0.75, near: { x: 4.6, y: ANKLE, pitch: 0 }, far: { x: 8.4, y: ANKLE + 0.2, pitch: -0.5 }, nearHand: { x: 3, y: 5.6 }, farHand: { x: 2.4, y: 6.6 }, curl: 0.3, spin: 0 };
/** Tirado: no se levanta más. */
const LYING: Pose = { hip: { x: 0, y: -12.6 }, lean: 0.1, head: -0.3, near: { x: 2.6, y: ANKLE - 1.4, pitch: 0.4 }, far: { x: -1.4, y: ANKLE, pitch: 0.2 }, nearHand: { x: 5.4, y: 4.4 }, farHand: { x: -2, y: 7 }, curl: 0, spin: -Math.PI / 2 + 0.06 };
/** Sin arma, señalando algo adelante y arriba. */
const TALKING: Pose = { ...idle(0, false), nearHand: { x: 7.4, y: -3.4 }, farHand: { x: 1.4, y: 7.6 }, head: -0.12 };
/** Las manos en una consola. */
const TYPING: Pose = { ...idle(0, false), lean: 0.2, head: 0.2, nearHand: { x: 7.6, y: 3.4 }, farHand: { x: 6.8, y: 4.4 } };
/** Aguantando algo muy pesado arriba de la cabeza, con las piernas abiertas. */
const HOLDING: Pose = { hip: { x: -0.4, y: -10.8 }, lean: 0.1, head: 0.5, near: { x: 4.8, y: ANKLE, pitch: 0 }, far: { x: -5.4, y: ANKLE, pitch: 0 }, nearHand: { x: 2.6, y: -8.8 }, farHand: { x: -0.6, y: -8.8 }, curl: 0, spin: 0 };
/** Colgando de las manos. */
const HANGING: Pose = { hip: { x: -0.6, y: -13.2 }, lean: 0.04, head: -0.5, near: { x: 0.8, y: -1.4, pitch: 1 }, far: { x: -2.6, y: -2.4, pitch: 1.2 }, nearHand: { x: 3.4, y: -9 }, farHand: { x: 1.4, y: -9 }, curl: 0, spin: 0 };
/** Cayendo de espaldas. */
const FALLING: Pose = { hip: { x: 0, y: -12.4 }, lean: -0.3, head: -0.5, near: { x: 6.4, y: -8.6, pitch: -0.3 }, far: { x: 3.6, y: -4.2, pitch: 0.2 }, nearHand: { x: 5.6, y: -6.4 }, farHand: { x: 3.4, y: -8 }, curl: 0, spin: -0.5 };
/** La mano en la frente, derecho. */
const SALUTE: Pose = { ...idle(0, false), lean: 0.02, head: 0, near: { x: 1, y: ANKLE, pitch: 0 }, far: { x: -1.4, y: ANKLE, pitch: 0 }, nearHand: { x: 3.9, y: -4.2 }, farHand: { x: 1, y: 8.4 } };
/** Los que tienen las dos manos ocupadas, o no les sirve de nada el rifle. */
const BARE: SoldierClip[] = ["down", "lost", "talk", "hurt", "type", "hold", "hang", "fall", "salute"];
/** Lo que baja la figura acostada para tocar el piso. */
const LYING_DROP = 5;

const CLAY = { w: 58, h: 54 };
const FEET = { x: 28, y: 46 };
/** Cuántos cuadros tiene cada movimiento. */
const FRAMES: Record<SoldierClip, number> = { stand: 2, run: 10, air: 2, duck: 1, hurt: 1, down: 2, rise: 4, cheer: 2, lost: 1, talk: 2, type: 2, hold: 2, hang: 2, fall: 2, salute: 1 };
/** Posiciones del arma en una vuelta entera. */
const TURN = 40;

function poseOf(clip: SoldierClip, n: number): Pose {
  if (clip === "run") return sprint(n / FRAMES.run);
  if (clip === "air") return airborne(n ? 160 : -160, false);
  if (clip === "duck") return CROUCH;
  if (clip === "hurt") return HURT;
  if (clip === "down") return { ...SITTING, lean: SITTING.lean + n * 0.07, head: SITTING.head + n * 0.08 };
  if (clip === "rise") return mixPose(mixPose(SITTING, CROUCH, clamp(n / 1.5, 0, 1)), idle(0, true), clamp((n - 1) / 2.4, 0, 1));
  if (clip === "lost") return LYING;
  if (clip === "type") return { ...TYPING, nearHand: { x: 7.6, y: 3.4 + n * 1.2 } };
  if (clip === "hold") return { ...HOLDING, hip: { x: HOLDING.hip.x, y: HOLDING.hip.y + n * 0.9 } };
  if (clip === "hang") return { ...HANGING, near: { ...HANGING.near, x: 0.8 - n * 2.4 }, far: { ...HANGING.far, x: -2.6 + n * 3 } };
  if (clip === "fall") return { ...FALLING, near: { ...FALLING.near, y: -8.6 + n * 3 }, nearHand: { x: 5.6, y: -6.4 - n * 2 } };
  if (clip === "salute") return SALUTE;
  if (clip === "talk") return { ...TALKING, nearHand: { x: 7.4, y: -3.4 + n * 1.6 } };
  return idle(n * 1.36, true);
}

function gunOf(clip: SoldierClip, n: number, angle: number, kick: boolean): GunHold | null {
  const hold = (grip: Vec, a: number): GunHold => ({ id: "rifle", grip, angle: a, tint: "plain", charge: 0 });
  if (BARE.includes(clip) || (clip === "rise" && n < 2)) return null;
  // el rifle en alto, con las dos manos
  if (clip === "cheer") return hold({ x: 0.4, y: -25.4 - n * 1.8 }, -0.16);
  if (clip === "run" || clip === "air" || clip === "rise") return hold({ x: 2.6, y: -14.6 }, 0.3);
  const tip = tipOf("rifle", angle, clip === "duck");
  const grip = toMuzzle("rifle", angle);
  const back = kick ? 2 : 0;
  return hold({ x: tip.x - grip.x - Math.cos(angle) * back, y: tip.y - grip.y - Math.sin(angle) * back }, angle);
}

// ---------- cuadros guardados ----------

type Frame = { img: HTMLCanvasElement; /** La misma silueta, en sombra. */ dark: HTMLCanvasElement };
const frames = new Map<string, Frame>();
const clay = () => (sharedClay ??= createClay(CLAY.w, CLAY.h, FEET));
let sharedClay: ReturnType<typeof createClay> | undefined;

function frameOf(s: SoldierLook): Frame {
  const n = Math.min(FRAMES[s.clip] - 1, Math.floor(s.k * FRAMES[s.clip]));
  const aims = s.clip === "stand" || s.clip === "duck";
  const turn = aims ? Math.round((s.angle / (Math.PI * 2)) * TURN) : 0;
  const key = `${s.look}|${s.clip}|${n}|${turn}|${aims && s.kick}|${s.dir}`;
  let f = frames.get(key);
  if (f) return f;
  const c = clay();
  sculpt(c, s.dir, { pose: poseOf(s.clip, n), gun: gunOf(s.clip, n, (turn / TURN) * Math.PI * 2, s.kick), hauling: false, scarf: [] }, OUTFITS[s.look % LOOKS]);
  const made = c.finish();
  const img = keptCanvas(CLAY.w, CLAY.h);
  const g = img.getContext("2d")!;
  if (s.dir < 0) { g.translate(CLAY.w, 0); g.scale(-1, 1); }
  g.drawImage(made, 0, 0);
  const dark = keptCanvas(CLAY.w, CLAY.h);
  const d = dark.getContext("2d")!;
  d.drawImage(img, 0, 0);
  d.globalCompositeOperation = "source-in";
  d.fillStyle = PAL.hullVoid;
  d.fillRect(0, 0, CLAY.w, CLAY.h);
  frames.set(key, (f = { img, dark }));
  return f;
}

/** Lo más oscuro que se pone: igual que Gary. */
const GLOOM = 0.62;
/** `x` es el centro e `y`, el piso, en pantalla. `level`: cuánta luz le llega, de 0 a 1. */
export function drawSoldier(g: G, x: number, y: number, s: SoldierLook, level: number, alpha = 1) {
  const { img, dark } = frameOf(s);
  const left = x - (s.dir > 0 ? FEET.x : CLAY.w - FEET.x);
  const top = y - FEET.y + (s.clip === "lost" ? LYING_DROP : 0);
  g.globalAlpha = alpha;
  g.drawImage(img, left, top);
  const gloom = Math.round(clamp(1 - level, 0, 1) * 10) / 10;
  if (gloom > 0) {
    g.globalAlpha = alpha * gloom * GLOOM;
    g.drawImage(dark, left, top);
  }
  g.globalAlpha = 1;
}

/** Deja listos los cuadros que más se usan de estos soldados. */
export function warmSoldiers(looks: number[]) {
  for (const look of looks) for (const dir of [1, -1] as const) {
    for (let i = 0; i < FRAMES.run; i++) frameOf({ look, clip: "run", k: i / FRAMES.run, dir, angle: 0, kick: false });
    for (const kick of [true, false]) frameOf({ look, clip: "stand", k: 0, dir, angle: 0, kick });
  }
}
