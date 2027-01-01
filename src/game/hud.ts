import { dot, type G, type Rect } from "@/core/draw";
import { drawText, drawTextCentered, textWidth } from "@/core/font";
import { drawHint } from "@/core/menu";
import { NEON, PAL } from "@/core/palette";
import { bake, outlined, type Sprite } from "@/core/pixelArt";
import { signArt } from "@/art/itemArt";
import { MAX_AMMO, RIFLE } from "@/game/arsenal";
import { inPlay, powerOf } from "@/game/capsule";
import { MAX_HEALTH } from "@/game/gary";
import { BOSSES, NOTICES, ROUNDS, TIPS, WORDS } from "@/game/texts";
import { GAINED_TIME, type World } from "@/game/world";

/** Lo que se lee mientras se juega: cómo está Gary, cómo está la cápsula, qué hay en la mano y los avisos. */

const HELMET = ["..HHhh..", ".HHyyhh.", ".Hhhhhd.", "dddddddd", "..eeee..", "..bsss..", "..bbbb.."];
const CAPSULE = [".lllls.", "llllsss", "lrrrrrs", "lryYyrs", "lrYwYrs", "lryYyrs", "lrrrrrs", "lssssss"];
const BEACON = ["...ll...", "..llhh..", ".lhrrhd.", ".lrRRrd.", ".lhrrhd.", "..lhhd..", ".ll..hd.", "l......d"];
const HAT = [".Hhh.", "Hhhhd", "ddddd"];
const faces: { gary?: Sprite; capsule?: Sprite; beacon?: Sprite; hat?: Sprite; hatOff?: Sprite } = {};
const garyFace = () => (faces.gary ??= bake(outlined(HELMET), { k: PAL.void, H: PAL.metalLight, h: PAL.metal, d: PAL.metalDark, y: PAL.line, e: PAL.roomDeep, b: PAL.beard, s: PAL.skin }));
const beaconFace = () => (faces.beacon ??= bake(outlined(BEACON), { k: PAL.void, l: PAL.hullEdge, h: PAL.hullLight, d: PAL.hull, r: PAL.rose, R: PAL.bone }));
const hat = (up: boolean) => (up ? (faces.hat ??= bake(outlined(HAT), { k: PAL.void, H: PAL.emberHot, h: PAL.line, d: PAL.lineDark })) : (faces.hatOff ??= bake(outlined(HAT), { k: PAL.void, H: PAL.stoneLight, h: PAL.stone, d: PAL.stoneDark })));
const capsuleFace = () => (faces.capsule ??= bake(outlined(CAPSULE), { k: PAL.void, l: PAL.metalLight, s: PAL.metalDark, r: PAL.emberDark, y: PAL.ember, Y: PAL.emberLight, w: PAL.emberHot }));

const TIP_IN = 0.25;
/** Lo que dura el cartel del principio. */
const CARD_TIME = 3;
const fadeOf = (age: number, last: number) => Math.min(1, age / TIP_IN, Math.max(0, (last - age) / 0.5));

/** A la derecha, las armas: la pistola, el rifle, qué bala tiene puesta y cuántas quedan. `right`: dónde termina todo. */
function drawArms(g: G, right: number, { gary, gained }: World, t: number) {
  const gun = RIFLE[gary.mode];
  const [, base, light, white] = NEON[gun.tint];
  const held = gary.weapon === "rifle";
  const empty = gary.ammo < gun.cost;
  const put = (text: string, x: number, y: number, c: string, size = 1) => drawText(g, text, x - textWidth(text, size), y, c, size, PAL.void);
  put(`${WORDS.weapons.pistol} ∞`, right, 5, held ? PAL.ash : PAL.bone);
  put(WORDS.weapons.rifle, right, 13, empty ? PAL.ashDark : held ? PAL.bone : PAL.ash);
  // las que quedan, en grande: en rosa si no alcanza para un tiro
  const count = String(Math.floor(gary.ammo));
  put(count, right, 22, empty ? (Math.floor(t * 6) % 2 ? PAL.rose : PAL.roseDark) : gary.ammo >= MAX_AMMO ? PAL.line : PAL.bone, 2);
  // recién cambiada, parpadea
  const fresh = gained && gained.age < 0.5 && Math.floor(t * 16) % 2 === 0;
  const name = ROUNDS[gary.mode].name;
  const edge = right - textWidth("100", 2) - 5;
  put(name, edge, 25, fresh ? white : empty ? base : light);
  g.drawImage(signArt(gary.mode, fresh ? white : light), edge - textWidth(name) - 8, 25);
  const bar = 62;
  dot(g, right - bar - 1, 35, PAL.void, bar + 2, 4);
  dot(g, right - bar, 36, PAL.stoneDark, bar, 2);
  const full = Math.round((gary.ammo / MAX_AMMO) * bar);
  dot(g, right - full, 36, empty ? PAL.roseDark : base, full, 2);
  dot(g, right - full, 36, empty ? PAL.roseDark : light, full, 1);
}

/** Cuántas balizas quedan y cómo está el grupo. En la caída, la cuenta no para de subir. */
function drawZone(g: G, { front, plan, squad, fall }: World, t: number) {
  const blink = Math.floor(t * 5) % 2;
  g.drawImage(beaconFace().right, 3, 14);
  if (front.all > plan.beacons.length) {
    const jolt = fall && fall.shut < 1 && Math.floor(t * 30) % 2 ? 1 : 0;
    drawText(g, `${front.down}/${front.all}`, 17 + jolt, 16, blink ? PAL.bone : PAL.rose, 1, PAL.void);
  } else front.beacons.forEach((b, i) => {
    dot(g, 17 + i * 9, 16, PAL.void, 9, 7);
    dot(g, 18 + i * 9, 17, b.gone ? PAL.line : blink ? PAL.rose : PAL.roseDark, 7, 5);
    dot(g, 18 + i * 9, 17, b.gone ? PAL.emberHot : PAL.rose, 7, 1);
  });
  squad.list.filter((m) => m.post === null || m.lost).slice(0, 5).forEach((m, i) => g.drawImage(hat(m.mood !== "down").right, 3 + i * 8, 26));
}

/** Dibuja el tablero y devuelve dónde quedó el botón de pausa. `chapter`: qué nivel es, para el cartel del principio. */
export function drawHud(g: G, w: number, h: number, world: World, touch: boolean, t: number, chapter = ""): Rect {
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
  if (world.front.beacons.length) drawZone(g, world, t);
  // la cápsula: una barra
  if (inPlay(capsule)) {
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

  drawArms(g, w - 22, world, t);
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

  const { notice, tip, gained } = world;
  if (world.refuge < 0 && world.t < CARD_TIME) {
    const a = fadeOf(world.t - 0.4, CARD_TIME - 0.4);
    if (a >= 1 || (a > 0 && Math.floor(a * 16) % 2)) {
      if (chapter) drawTextCentered(g, chapter, w / 2, Math.round(h * 0.3) - 12, PAL.bone, 1, PAL.void);
      drawTextCentered(g, world.plan.name, w / 2, Math.round(h * 0.3), PAL.emberHot, 2, PAL.void);
      drawTextCentered(g, WORDS.who, w / 2, Math.round(h * 0.3) + 16, PAL.line, 1, PAL.void);
    }
  }
  // los consejos van arriba, entre los dos tableros, para no tapar la pelea; en una pantalla angosta, debajo
  if (tip && TIPS[tip.id] && world.t > (world.refuge < 0 ? CARD_TIME : 0)) {
    const text = TIPS[tip.id][touch ? "touch" : "keys"];
    const a = fadeOf(tip.age, 6.5);
    // recién empezado, el cartel del nivel ocupa el medio
    if (w >= 300) drawHint(g, (62 + w - 104) / 2, touch && boss ? 20 : 4, w - 168, text, a);
    else drawHint(g, w / 2, 42, w, text, a);
  }
  // al levantar un núcleo: qué bala quedó puesta
  if (gained && !world.lost && !(notice && notice.age < 1.2)) {
    const ink = NEON[RIFLE[gained.mode].tint];
    const a = fadeOf(gained.age, GAINED_TIME);
    const { name, does } = ROUNDS[gained.mode];
    const y = Math.round(h * 0.3);
    if (a >= 1 || Math.floor(a * 16) % 2) {
      drawTextCentered(g, name, w / 2, y, gained.age < 0.16 ? ink[3] : ink[2], 2, PAL.void);
      drawTextCentered(g, does, w / 2, y + 15, PAL.bone, 1, PAL.void);
    }
  } else if (notice && !world.lost) {
    const a = fadeOf(notice.age, 2.1);
    const alert = notice.id === "ambush" || notice.id === "bossIn" || notice.id === "stolen" || notice.id === "retreat" || notice.id === "alarm";
    if (a >= 1 || Math.floor(a * 16) % 2) {
      // el jefe entra con su nombre
      const text = notice.id === "bossIn" ? BOSSES[world.plan.arenas.find((a) => a.boss)!.waves[0].foes[0].kind] : NOTICES[notice.id];
      const big = alert || notice.id === "go" || notice.id === "free";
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
