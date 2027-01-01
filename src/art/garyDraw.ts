import { dot, type G } from "@/core/draw";
import { PAL, type Tint } from "@/core/palette";
import { AIM_STEPS, BODY_ANCHOR, garyBody, weaponArt, type BodyPose, type WeaponId } from "@/art/garyArt";
import { drawPod, type PodLook } from "@/art/pod";

/** Gary entero: la cápsula a la espalda, la bufanda, el cuerpo, el arma y el brazo que la sostiene. */

export type Point = { x: number; y: number };
export type GaryLook = BodyPose & {
  dir: 1 | -1;
  weapon: WeaponId;
  /** Ángulo del caño, en radianes: 0 a la derecha, positivo para abajo. */
  aim: number;
  /** Cuánto retrocede el arma, en píxeles. */
  kick: number;
  charge: number;
  tint: Tint;
  /** Puntos de la bufanda, en las mismas medidas que `x` e `y`. */
  scarf: Point[];
  pod: PodLook | null;
};

/** De la espalda al centro de la cápsula, y cuánto la despega del piso. */
export const PACK = { back: 14, lift: 3 };

/** Un brazo corto, con contorno. */
function limb(g: G, a: Point, b: Point, light: string, mid: string) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
  const each = (fn: (x: number, y: number) => void) => {
    for (let i = 0; i <= n; i++) fn(Math.round(a.x + ((b.x - a.x) * i) / n), Math.round(a.y + ((b.y - a.y) * i) / n));
  };
  each((x, y) => dot(g, x - 2, y - 2, PAL.void, 5, 5));
  each((x, y) => dot(g, x - 1, y - 1, mid, 3, 3));
  each((x, y) => dot(g, x - 1, y - 1, light, 2, 1));
}

/** Hasta dónde estira el brazo con cada arma. */
const REACH: Record<WeaponId, number> = { pistol: 7, rifle: 4 };
const turnOf = (aim: number) => ((Math.round((aim / (Math.PI * 2)) * AIM_STEPS) % AIM_STEPS) + AIM_STEPS) % AIM_STEPS;

/** Dónde queda la mano que dispara, contando desde los pies. De ahí sale también el tiro. */
export function handOf(pose: BodyPose, dir: 1 | -1, weapon: WeaponId, aim: number, kick = 0): Point {
  const { shoulder } = garyBody(pose);
  const reach = REACH[weapon] - kick;
  // para arriba y para abajo el arma va por delante del cuerpo, no atravesándolo
  const front = Math.abs(Math.sin(aim)) * 5 * dir;
  return { x: shoulder.x * dir + front + Math.cos(aim) * reach, y: shoulder.y + Math.sin(aim) * reach };
}

/** `x` es el centro e `y`, el piso. */
export function drawGary(g: G, x: number, y: number, t: number, look: GaryLook) {
  const [fx, fy] = [Math.round(x), Math.round(y)];
  const { dir, weapon, aim } = look;
  const body = garyBody(look);
  const shoulder = { x: fx + body.shoulder.x * dir, y: fy + body.shoulder.y };
  if (look.pod) drawPod(g, fx - dir * PACK.back, fy - PACK.lift, t, look.pod);
  look.scarf.forEach((p, i) => {
    if (!i) return;
    const q = look.scarf[i - 1];
    const n = Math.max(1, Math.ceil(Math.hypot(p.x - q.x, p.y - q.y)));
    for (let k = 0; k <= n; k++) {
      const [sx, sy] = [q.x + ((p.x - q.x) * k) / n, q.y + ((p.y - q.y) * k) / n];
      dot(g, sx - 1, sy - 1, PAL.void, 3, 4);
    }
  });
  look.scarf.forEach((p, i) => {
    if (!i) return;
    const q = look.scarf[i - 1];
    const n = Math.max(1, Math.ceil(Math.hypot(p.x - q.x, p.y - q.y)));
    for (let k = 0; k <= n; k++) {
      const [sx, sy] = [q.x + ((p.x - q.x) * k) / n, q.y + ((p.y - q.y) * k) / n];
      dot(g, sx, sy, PAL.line, 1, 2);
      if ((i + k) % 3 === 0) dot(g, sx, sy + 1, PAL.lineDark);
    }
  });
  const img = dir > 0 ? body.right : body.left;
  g.drawImage(img, fx - (dir > 0 ? BODY_ANCHOR.x : body.w - 1 - BODY_ANCHOR.x), fy - BODY_ANCHOR.y);
  if (look.pod) {
    // la correa: del hombro a la cápsula, y la mano libre que la sostiene
    for (let i = 0; i < 6; i++) dot(g, shoulder.x - dir * (i + 1), shoulder.y - 3 - Math.floor(i / 3), i % 3 === 1 ? PAL.lineDark : PAL.canvasDark, 1, 2);
  }
  const hand = handOf(look, dir, weapon, aim, look.kick);
  const grip = { x: fx + hand.x, y: fy + hand.y };
  const art = weaponArt(weapon, turnOf(aim), Math.cos(aim) < -0.01 || (Math.abs(Math.cos(aim)) <= 0.01 && dir < 0), look.tint, look.charge);
  const arm = () => {
    limb(g, shoulder, { x: shoulder.x + (grip.x - shoulder.x) * 0.75, y: shoulder.y + (grip.y - shoulder.y) * 0.75 + (weapon === "rifle" ? 1 : 0) }, PAL.oliveLight, PAL.olive);
  };
  // la pistola va en la punta del brazo; el rifle, pegado al cuerpo y con el brazo por delante
  if (weapon === "pistol") arm();
  g.drawImage(art.img, Math.round(grip.x) - art.px, Math.round(grip.y) - art.py);
  if (weapon === "rifle") arm();
  dot(g, grip.x - 1, grip.y - 1, PAL.canvasLight, 2, 2);
}
