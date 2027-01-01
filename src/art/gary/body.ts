import type { Clay, Inks, Ramp, Skin, Vec } from "@/core/clay";
import { CLOTH, type Tint } from "@/core/palette";
import { turned, type Pivoted } from "@/core/pixelArt";
import { bend, solve, BONE, type Joints, type Pose } from "@/art/gary/rig";
import { toFore, weaponAt, weaponInks, type WeaponId } from "@/art/gary/weapons";

/** Le pone cuerpo al esqueleto: ropa, casco, arma y bufanda, todo en una sola figura. El mismo cuerpo viste a todo el escuadrón. */

/** Quién tapa a quién, de atrás para adelante. */
const LAYER = { scarf: 1, farArm: 2, farLeg: 3, nearLeg: 4, torso: 5, collar: 6, head: 7, gun: 8, nearArm: 9, hand: 10 } as const;

const { olive, canvas, strap, leather, helmet, mustard, skin, beard, shade } = CLOTH;

// ---------- la cabeza ----------

/** Un dibujo de 10 de ancho, con el centro del cráneo siempre en el mismo lugar. */
export type Head = { id: string; rows: string[]; inks: Inks };
/** La de Gary: casco, sombra y barba. Los ojos no se ven nunca: el ala del casco les hace sombra. */
const HEAD = [
  "...HHhh...",
  "..HHhhhh..",
  ".HHhhhhhd.",
  ".HhyyyhhD.",
  ".hhhhhhhdD.",
  "DdkkkkkkkDD",
  ".BbkkkssS..",
  ".Bbbbbs....",
  "..bbbbb....",
];
const HEAD_INKS: Inks = {
  H: [helmet, 3], h: [helmet, 2], d: [helmet, 1], D: [helmet, 2], y: [mustard, 2], k: [shade, 1],
  s: [skin, 2], S: [skin, 1], b: [beard, 2], B: [beard, 1],
};
/** El centro del cráneo adentro del dibujo. */
const SKULL = [4, 5] as const;
const HEAD_STEPS = 28;
const heads = new Map<string, Pivoted>();
function headAt({ id, rows }: Head, angle: number): Pivoted {
  const step = ((Math.round((angle / (Math.PI * 2)) * HEAD_STEPS) % HEAD_STEPS) + HEAD_STEPS) % HEAD_STEPS;
  const key = `${id}${step}`;
  let out = heads.get(key);
  if (!out) heads.set(key, (out = step ? turned(rows, SKULL[0], SKULL[1], (step / HEAD_STEPS) * Math.PI * 2) : { rows, px: SKULL[0], py: SKULL[1] }));
  return out;
}

// ---------- la ropa ----------

/** Con qué se viste. `sleeve` y `cuff`: qué se ve en el brazo y en el antebrazo. */
export type Outfit = { coat: Ramp; pants: Ramp; neck: Ramp; sleeve?: Skin; cuff?: Skin; head: Head };

/** La campera: cinturón abajo y una correa cruzada. `v` va de la cadera al cuello. */
const jacket: Skin = (u, v) => {
  if (v < 0.13) return { ramp: u > 0.1 && u < 0.5 ? mustard : leather };
  const cross = u - (v - 0.5) * 1.5;
  return Math.abs(cross) < 0.24 ? { ramp: strap } : null;
};
/** La caña de la bota tapa media canilla. */
const boot: Skin = (_, v) => (v > 0.52 ? { ramp: leather } : null);
/** Manga arremangada, antebrazo al aire. */
const rolled: Skin = (_, v) => (v > 0.3 ? { ramp: skin } : null);
/** Gary. */
const OWN: Outfit = { coat: olive, pants: canvas, neck: mustard, cuff: rolled, head: { id: "gary", rows: HEAD, inks: HEAD_INKS } };

export type GunHold = { id: WeaponId; grip: Vec; angle: number; tint: Tint; charge: number };
export type Figure = { pose: Pose; gun: GunHold | null; /** Lleva la cápsula: la otra mano va a la correa, salvo que tenga el rifle. */ hauling: boolean; /** Desde el centro de los pies, mirando a la derecha. */ scarf: Vec[] };

function leg(c: Clay, { pants }: Outfit, hip: Vec, knee: Vec, ankle: Vec, toe: Vec, part: number, dark: number) {
  c.limb(hip, knee, 2.25, 1.75, pants, part, dark);
  c.limb(knee, ankle, 1.7, 1.45, pants, part, dark, boot);
  c.limb({ x: ankle.x - 0.4, y: ankle.y + 0.5 }, toe, 1.5, 1.2, leather, part, dark);
}

function arm(c: Clay, { coat, sleeve, cuff }: Outfit, shoulder: Vec, hand: Vec, part: number, dark: number) {
  const { mid, end } = bend(shoulder, hand, BONE.arm, BONE.fore, 1);
  c.limb(shoulder, mid, 1.85, 1.5, coat, part, dark, sleeve);
  c.limb(mid, end, 1.5, 1.2, coat, part, dark, cuff);
  return end;
}
const fist = (c: Clay, at: Vec, part: number, dark: number) => c.limb(at, at, 1.45, 1.45, leather, part, dark);

function tail(c: Clay, points: Vec[]) {
  for (let i = points.length - 1; i > 0; i--) {
    const k = i / (points.length - 1);
    c.limb(points[i - 1], points[i], 1.7 - k * 0.7, 1.55 - k * 0.7, mustard, LAYER.scarf, i % 2);
  }
}

export function sculpt(c: Clay, side: 1 | -1, { pose, gun, hauling, scarf }: Figure, wear: Outfit = OWN): Joints {
  const j = solve(pose);
  c.clear(side);
  tail(c, scarf);
  // la mano de atrás: en el guardamano, en la correa o suelta. La cápsula la sostiene el arnés
  const fore = gun?.id === "rifle" ? toFore("rifle", gun.angle) : null;
  const onStrap = hauling && !fore;
  const farHand = onStrap ? { x: j.neck.x + 3.4, y: j.neck.y + 4 } : fore && gun ? { x: gun.grip.x + fore.x, y: gun.grip.y + fore.y } : { x: j.farShoulder.x + pose.farHand.x, y: j.farShoulder.y + pose.farHand.y };
  // el arnés: del hombro y del cinturón a la cápsula
  if (hauling) for (const from of [{ x: j.neck.x - 1, y: j.neck.y + 1.6 }, { x: j.hip.x - 2, y: j.hip.y - 1 }]) c.limb(from, { x: -3.6, y: from.y + 0.6 }, 0.75, 0.75, strap, LAYER.scarf, 1);
  const held = arm(c, wear, j.farShoulder, farHand, onStrap ? LAYER.collar : LAYER.farArm, 1);
  if (!fore) fist(c, held, onStrap ? LAYER.collar : LAYER.farArm, 1);
  leg(c, wear, j.farHip, j.farKnee, j.farAnkle, j.farToe, LAYER.farLeg, 1);
  leg(c, wear, j.nearHip, j.nearKnee, j.nearAnkle, j.nearToe, LAYER.nearLeg, 0);
  // el torso: la cadera, la cintura y el pecho se funden en una sola campera
  c.limb({ x: j.hip.x - 0.6, y: j.hip.y + 0.5 }, { x: j.hip.x + 0.9, y: j.hip.y + 0.5 }, 2.7, 2.6, wear.coat, LAYER.torso);
  c.limb(j.hip, { x: (j.neck.x + j.chest.x) / 2, y: (j.neck.y + j.chest.y) / 2 }, 2.85, 3.75, wear.coat, LAYER.torso, 0, jacket);
  c.limb({ x: j.neck.x - 1.7, y: j.neck.y + 0.5 }, { x: j.neck.x + 2, y: j.neck.y + 0.9 }, 1.9, 1.7, wear.neck, LAYER.collar);
  const head = headAt(wear.head, pose.spin + pose.head + pose.lean * 0.35);
  c.stamp(head.rows, j.skull.x - head.px - 0.5, j.skull.y - head.py - 0.5, wear.head.inks, LAYER.head);
  if (gun) {
    const art = weaponAt(gun.id, gun.angle);
    c.stamp(art.rows, gun.grip.x - art.px - 0.5, gun.grip.y - art.py - 0.5, weaponInks(gun.tint, gun.charge), LAYER.gun);
    if (fore) fist(c, held, LAYER.hand, 0);
  }
  const hand = gun?.grip ?? { x: j.nearShoulder.x + pose.nearHand.x, y: j.nearShoulder.y + pose.nearHand.y };
  fist(c, arm(c, wear, j.nearShoulder, hand, LAYER.nearArm, 0), LAYER.hand, 0);
  return j;
}

