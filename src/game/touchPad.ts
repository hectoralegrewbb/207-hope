import { dot, type G, type Rect } from "@/core/draw";
import type { Action, Stick, Zone } from "@/core/input";
import { keptCanvas } from "@/core/keptCanvas";
import { NEON, PAL } from "@/core/palette";
import { bake, outlined, type Sprite } from "@/core/pixelArt";
import { weaponIcon } from "@/art/gary/weapons";
import { RIFLE } from "@/game/arsenal";
import type { World } from "@/game/world";

/** Los botones del teléfono: salto, pistola, rodar, rifle y las manos (la cápsula o un compañero). Son grandes y se ve a través. */

type Pad = { zones: Zone[]; stickArea: Rect; buttons: Record<"jump" | "pistol" | "roll" | "rifle" | "carry", Rect> };

/**
 * Diámetro de los botones, como parte del lado corto del teléfono. No se usa la densidad que informa el navegador: con el
 * zoom de Android o el modo escritorio da la mitad y quedan chiquitos.
 */
const PART = { big: 0.19, small: 0.165 };
const PHONE_ASPECT = 0.45;

/** `top`: desde dónde hay lugar para la palanca. `screenW`: el ancho de toda la pantalla, en píxeles de menú. */
export function layPad(w: number, h: number, top: number, screenW: number): Pad {
  const short = h > w ? w : Math.max(h, screenW * PHONE_ASPECT);
  // en pantallas muy bajas mandan los topes, para no tapar el juego
  const fit = (part: number, cap: number) => Math.round(Math.min(short * part, h * cap));
  const big = fit(PART.big, 0.24);
  const small = fit(PART.small, 0.21);
  // dos filas debajo de la calle: así no tapan a los que vienen de frente
  const low = h - (h > 300 ? 22 : 4);
  const jump = { x: w - big - 7, y: low - big, w: big, h: big };
  const pistol = { x: jump.x - big - 7, y: low - big, w: big, h: big };
  const rifle = { x: jump.x + Math.round((big - small) / 2) - 4, y: jump.y - small - 2, w: small, h: small };
  const carry = { x: rifle.x - small - 9, y: rifle.y, w: small, h: small };
  // rodar va abajo, al lado de la pistola: el pulgar llega sin soltar el resto
  const roll = { x: pistol.x - small - 8, y: low - small, w: small, h: small };
  const buttons = { jump, pistol, roll, rifle, carry };
  // se puede tocar un poco afuera del dibujo; los de adelante ganan
  const grown = (action: Action, r: Rect, by: number): Zone => ({ action, x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2 });
  const zones = [grown("jump", jump, 2), grown("pistol", pistol, 2), grown("rifle", rifle, 2), grown("carry", carry, 2), grown("roll", roll, 3), grown("rifle", rifle, 8), grown("carry", carry, 8), grown("jump", jump, 9), grown("roll", roll, 9), grown("pistol", pistol, 9)];
  // la palanca termina antes del primer botón: con el teléfono parado quedan cerca
  return { zones, stickArea: { x: 0, y: top, w: Math.floor(Math.min(w * 0.46, roll.x - 6)), h: h - top }, buttons };
}

const discs = new Map<string, HTMLCanvasElement>();
function disc(g: G, cx: number, cy: number, r: number, c: string, ring = false) {
  const key = `${r}${c}${ring}`;
  let img = discs.get(key);
  if (!img) {
    img = keptCanvas(r * 2 + 1, r * 2 + 1);
    const own = img.getContext("2d")!;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (d > r * r + r * 0.6 || (ring && d < (r - 1.4) * (r - 1.4))) continue;
      dot(own, r + x, r + y, c);
    }
    discs.set(key, img);
  }
  g.drawImage(img, Math.round(cx) - r, Math.round(cy) - r);
}

const ARROW = ["....w....", "...www...", "..wwwww..", ".wwwwwww.", "wwwwwwwww", "...www...", "...www...", "...www..."];
const DODGE = ["w..w...", ".w..w..", "..w..w.", ".w..w..", "w..w..."];
const POD = [".MMMMMM.", "MMMMMMMM", "MrrrrrrM", "MrryyrrM", "MryYYyrM", "MryYYyrM", "MrryyrrM", "MrrrrrrM", "MMMMMMMM"];
/** Una mano que levanta. */
const HAND = ["...w.w...", ".w.w.w.w.", ".w.w.w.w.", ".wwwwwww.", "wwwwwwww.", ".wwwwwww.", "..wwwww..", "..YYYYY..", "..yyyyy.."];
const icons = new Map<string, Sprite>();
const icon = (key: string, rows: string[], colors: Record<string, string>) => {
  let s = icons.get(key);
  if (!s) icons.set(key, (s = bake(outlined(rows), { k: PAL.void, ...colors })));
  return s.right;
};

export function drawPad(g: G, pad: Pad, stick: Stick, held: (a: Action) => boolean, w: World) {
  const { gary, capsule } = w;
  const gun = RIFLE[gary.mode];
  const ready = gary.ammo >= gun.cost;
  const near = Math.abs(capsule.body.x - gary.body.x) < 22 && Math.abs(capsule.body.y - gary.body.y) < 18;
  const knob = (action: keyof Pad["buttons"], fill: [string, string], edge: string, img: HTMLCanvasElement, scale = 1, dim = false) => {
    const r = pad.buttons[action];
    const [cx, cy, radius] = [Math.round(r.x + r.w / 2), Math.round(r.y + r.h / 2), Math.floor(r.w / 2) - 1];
    const on = held(action);
    g.globalAlpha = on ? 0.82 : 0.4;
    disc(g, cx, cy, radius, on ? fill[1] : fill[0]);
    g.globalAlpha = dim ? 0.4 : 0.9;
    disc(g, cx, cy, radius, edge, true);
    g.imageSmoothingEnabled = false;
    const [iw, ih] = [img.width * scale, img.height * scale];
    g.drawImage(img, Math.round(cx - iw / 2), Math.round(cy - ih / 2), iw, ih);
    g.globalAlpha = 1;
  };
  /** El dibujo ocupa como mucho esta parte del botón, siempre a escala entera. */
  const size = (r: Rect, wide: number, part = 0.72) => Math.max(1, Math.floor((r.w * part) / wide));
  knob("jump", [PAL.emberDeep, PAL.ember], PAL.emberLight, icon("arrow", ARROW, { w: PAL.emberHot }), size(pad.buttons.jump, 11, 0.6));
  const pistol = weaponIcon("pistol", "gold", 1);
  knob("pistol", [PAL.oliveDark, PAL.olive], PAL.line, pistol, size(pad.buttons.pistol, pistol.width));
  const rifle = weaponIcon("rifle", gun.tint, gary.ammo);
  knob("rifle", [PAL.sparkDark, PAL.spark], ready ? NEON[gun.tint][2] : PAL.stoneLight, rifle, size(pad.buttons.rifle, rifle.width, 0.86), !ready);
  if (capsule.state === "none") {
    // todavía no hay cápsula: las manos son para el que se cayó
    const reach = !!w.squad.within(gary.body);
    knob("carry", [PAL.lineDark, PAL.line], reach ? (Math.floor(w.t * 7) % 2 ? PAL.emberHot : PAL.line) : PAL.stoneLight, icon("hand", HAND, { w: PAL.skin, y: PAL.lineDark, Y: PAL.line }), size(pad.buttons.carry, 11, 0.76), !reach);
  } else {
    const useful = gary.loaded || (near && capsule.state !== "stolen");
    knob("carry", [PAL.emberDeep, PAL.emberDark], useful ? PAL.emberLight : PAL.stoneLight, icon("pod", POD, { M: PAL.metalLight, r: PAL.emberDark, y: PAL.ember, Y: PAL.emberHot }), size(pad.buttons.carry, 10, 0.7), !useful);
  }
  const rested = gary.rollRest <= 0 && gary.roll <= 0;
  knob("roll", [PAL.night, PAL.stone], rested ? PAL.hullEdge : PAL.stoneLight, icon("dodge", DODGE, { w: PAL.bone }), size(pad.buttons.roll, 8, 0.74), !rested);
  if (!stick.active) return;
  g.globalAlpha = 0.75;
  disc(g, stick.ox, stick.oy, 17, PAL.stone, true);
  const clampTo = (v: number) => Math.max(-14, Math.min(14, v));
  disc(g, stick.ox + clampTo(stick.x - stick.ox), stick.oy + clampTo(stick.y - stick.oy), 7, PAL.stoneLight);
  g.globalAlpha = 1;
}
