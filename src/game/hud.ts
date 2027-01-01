import { dot, type G, type Rect } from "@/core/draw";
import { drawText, drawTextCentered, textWidth } from "@/core/font";
import { drawHint } from "@/core/menu";
import { NEON, PAL } from "@/core/palette";
import { bake, outlined, type Sprite } from "@/core/pixelArt";
import { MAX_CHARGE, RIFLE } from "@/game/arsenal";
import { powerOf } from "@/game/capsule";
import { MAX_HEALTH } from "@/game/gary";
import { BOSSES, CARD, NOTICES, TIPS, WORDS } from "@/game/texts";
import type { World } from "@/game/world";

/** Lo que se lee mientras se juega: cómo está Gary, cómo está la cápsula, qué hay en la mano y los avisos. */

const HELMET = ["..HHhh..", ".HHyyhh.", ".Hhhhhd.", "dddddddd", "..eeee..", "..bsss..", "..bbbb.."];
const CAPSULE = [".lllls.", "llllsss", "lrrrrrs", "lryYyrs", "lrYwYrs", "lryYyrs", "lrrrrrs", "lssssss"];
const faces: { gary?: Sprite; capsule?: Sprite } = {};
const garyFace = () => (faces.gary ??= bake(outlined(HELMET), { k: PAL.void, H: PAL.metalLight, h: PAL.metal, d: PAL.metalDark, y: PAL.line, e: PAL.roomDeep, b: PAL.beard, s: PAL.skin }));
const capsuleFace = () => (faces.capsule ??= bake(outlined(CAPSULE), { k: PAL.void, l: PAL.metalLight, s: PAL.metalDark, r: PAL.emberDark, y: PAL.ember, Y: PAL.emberLight, w: PAL.emberHot }));

const TIP_IN = 0.25;
/** Lo que dura el cartel del principio. */
const CARD_TIME = 3;
const fadeOf = (age: number, last: number) => Math.min(1, age / TIP_IN, Math.max(0, (last - age) / 0.5));

/** Dibuja el tablero y devuelve dónde quedó el botón de pausa. */
export function drawHud(g: G, w: number, h: number, world: World, touch: boolean, t: number): Rect {
  const { gary, capsule } = world;
  // Gary: seis puntos
  const low = gary.health <= 2 && Math.floor(t * 8) % 2 === 0;
  g.drawImage(garyFace().right, 4, 4);
  for (let i = 0; i < MAX_HEALTH; i++) {
    const on = i < gary.health;
    dot(g, 17 + i * 7, 6, PAL.void, 7, 7);
    dot(g, 18 + i * 7, 7, on ? (low ? PAL.rose : PAL.line) : PAL.stoneDark, 5, 5);
    if (on) dot(g, 18 + i * 7, 7, low ? PAL.bone : PAL.emberHot, 5, 1);
  }
  // la cápsula: una barra
  if (capsule.state !== "waiting") {
    const power = powerOf(capsule);
    const hit = capsule.sinceHit < 0.3;
    const bar = 42;
    const jolt = hit ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0;
    g.drawImage(capsuleFace().right, 4 + jolt, 14);
    dot(g, 17, 18, PAL.void, bar, 5);
    dot(g, 18, 19, PAL.emberDeep, bar - 2, 3);
    const color = power < 0.35 ? (Math.floor(t * 8) % 2 ? PAL.rose : PAL.ember) : hit ? PAL.bone : PAL.ember;
    dot(g, 18, 19, color, (bar - 2) * power, 3);
    dot(g, 18, 19, power < 0.35 ? color : PAL.emberLight, (bar - 2) * power, 1);
  }

  // a la derecha, las armas
  const gun = RIFLE[gary.mode];
  const neon = NEON[gun.tint];
  const right = w - 22;
  const held = gary.weapon === "rifle";
  const first = `${WORDS.weapons.pistol} ∞`;
  drawText(g, first, right - textWidth(first), 5, held ? PAL.ashDark : PAL.bone, 1, PAL.void);
  const empty = gary.charge < gun.cost;
  const name = WORDS.weapons.rifle;
  drawText(g, name, right - textWidth(name), 13, empty ? PAL.ashDark : held ? PAL.bone : PAL.ash, 1, PAL.void);
  const seg = 4;
  const left = right - MAX_CHARGE * seg;
  dot(g, left - 1, 20, PAL.void, MAX_CHARGE * seg + 1, 6);
  for (let i = 0; i < MAX_CHARGE; i++) {
    const k = gary.charge - i;
    dot(g, left + i * seg, 21, k >= 1 ? neon[2] : k > 0 ? neon[1] : PAL.stoneDark, seg - 1, 4);
    if (k >= 1) dot(g, left + i * seg, 21, neon[3], seg - 1, 1);
  }
  const mode = WORDS.weapons[gary.mode];
  drawText(g, mode, right - textWidth(mode), 29, neon[empty ? 1 : 2], 1, PAL.void);
  const pause = { x: w - 18, y: 2, w: 18, h: 18 };
  dot(g, w - 13, 6, PAL.void, 9, 10);
  for (const k of [0, 4]) dot(g, w - 12 + k, 7, PAL.bone, 3, 8);

  // el jefe, abajo; con los dedos en la pantalla, arriba
  const boss = world.foes.find((f) => f.boss);
  if (boss?.boss) {
    const bw = Math.min(170, w - 130);
    const y = touch ? 9 : h - 15;
    const x = Math.round(w / 2 - bw / 2);
    drawTextCentered(g, BOSSES[boss.boss.name], w / 2, y - 7, PAL.bone, 1, PAL.void);
    dot(g, x, y, PAL.void, bw, 6);
    dot(g, x + 1, y + 1, PAL.roseDark, bw - 2, 4);
    dot(g, x + 1, y + 1, boss.flash > 0 ? PAL.bone : PAL.rose, (bw - 2) * Math.max(0, boss.health / boss.boss.full), 4);
  }

  const { notice, tip } = world;
  if (world.refuge < 0 && world.t < CARD_TIME) {
    const a = fadeOf(world.t - 0.4, CARD_TIME - 0.4);
    if (a >= 1 || (a > 0 && Math.floor(a * 16) % 2)) {
      drawTextCentered(g, CARD.place, w / 2, Math.round(h * 0.3), PAL.emberHot, 2, PAL.void);
      drawTextCentered(g, CARD.who, w / 2, Math.round(h * 0.3) + 16, PAL.line, 1, PAL.void);
    }
  }
  // los consejos van arriba, entre los dos tableros, para no tapar la pelea; en una pantalla angosta, debajo
  if (tip && TIPS[tip.id] && world.t > (world.refuge < 0 ? CARD_TIME : 0)) {
    const text = TIPS[tip.id][touch ? "touch" : "keys"];
    const a = fadeOf(tip.age, 6.5);
    if (w >= 300) drawHint(g, (64 + w - 78) / 2, touch && boss ? 20 : 4, w - 138, text, a);
    else drawHint(g, w / 2, 42, w, text, a);
  }
  if (notice && !world.lost) {
    const a = fadeOf(notice.age, 2.1);
    const alert = notice.id === "ambush" || notice.id === "bossIn" || notice.id === "stolen";
    if (a >= 1 || Math.floor(a * 16) % 2) {
      const text = NOTICES[notice.id];
      const big = alert || notice.id === "go";
      const y = Math.round(h * 0.34);
      drawTextCentered(g, text, w / 2, y, alert ? (Math.floor(t * 8) % 2 ? PAL.rose : PAL.bone) : PAL.emberHot, big ? 2 : 1, PAL.void);
      if (notice.id === "go") {
        const x = Math.round(w / 2 + textWidth(text, 2) / 2 + 8 + Math.sin(t * 9) * 2);
        for (let i = 0; i < 6; i++) dot(g, x + i, y + 5 - (5 - i), PAL.line, 1, (5 - i) * 2 + 1);
      }
    }
  }
  return pause;
}
