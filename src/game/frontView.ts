import { baked, ball, clamp, dot, rand, type G } from "@/core/draw";
import { keptCanvas } from "@/core/keptCanvas";
import type { Light } from "@/core/lighting";
import { PAL } from "@/core/palette";
import { drawFarBurst } from "@/art/farWar";
import { drawBanner } from "@/art/banner";
import { beaconWreck } from "@/art/beaconArt";
import { drawSoldier, type SoldierLook } from "@/art/soldier";
import { onDuty, type Mate } from "@/game/mates";
import type { World } from "@/game/world";

/** Cómo se ve la zona por liberar: faroles, banderas, compañeros, los que caen del cielo y la oscuridad que avanza. */

const near = (w: World, x: number, r: number) => x > w.view.x - r && x < w.view.x + w.view.w + r;

// ---------- luz ----------

export function frontLights(w: World): Light[] {
  const out: Light[] = [];
  for (const l of w.front.lamps) if (l.lit > 0.05 && near(w, l.x, 110)) out.push({ x: l.x, y: l.y + 8, r: 104 * l.lit, a: 0.8 * l.lit, tint: "gold" });
  for (const r of w.refuges) if (r.made !== "fire" && r.lit && near(w, r.x, 100) && !gone(w, r.x)) out.push({ x: r.x, y: r.y - 16, r: 84 + Math.sin(w.t * 8 + r.x) * 4, a: 0.8, tint: "gold" });
  // la boca del subte queda prendida: es adonde hay que llegar
  const { shelter, ground } = w.plan;
  if (shelter !== undefined && w.fall?.begun() && near(w, shelter, 120)) out.push({ x: shelter, y: ground - 34, r: 104 + Math.sin(w.t * 6) * 3, a: 0.92, tint: "gold" });
  for (const f of w.landing) out.push({ x: f.body.x, y: f.body.y - 16, r: 46, a: 0.8, tint: "rose" });
  return out;
}
/** Ya lo pasó la oscuridad. */
const gone = (w: World, x: number) => !!w.fall?.running() && x > w.fall.edge;

export function drawLamps(g: G, w: World, camX: number, camY: number, t: number) {
  for (const l of w.front.lamps) {
    if (l.lit < 0.06 || !near(w, l.x, 20) || (l.lit < 1 && rand(Math.floor(t * 22) + l.x) > l.lit + 0.2)) continue;
    for (const s of [-8, 8]) {
      ball(g, l.x + s - camX, l.y - camY, 3.4, PAL.gold);
      ball(g, l.x + s - camX, l.y - camY, 2.2, PAL.emberHot);
    }
  }
}

// ---------- lo que queda en el lugar de una baliza ----------

export function drawFlags(g: G, w: World, camX: number, camY: number, t: number) {
  for (const r of w.refuges) {
    if (r.made === "fire" || !r.lit || !near(w, r.x, 40)) continue;
    const art = beaconWreck();
    const fallen = r.made === "beacon";
    if (fallen) g.drawImage(art.right, Math.round(r.x - camX) - Math.floor(art.w / 2), Math.round(r.y - camY) - 21);
    drawBanner(g, Math.round(r.x - camX), Math.round(r.y - camY) - (fallen ? 7 : 0), clamp((r.age - (fallen ? 0.45 : 0)) / (fallen ? 1.1 : 0.5), 0, 1), t);
  }
}

// ---------- los compañeros ----------

const STRIDE = 58;
/** Lo más iluminados que se ven: siempre un poco menos que Gary, para no perderlo entre ellos. */
const DIM = 0.7;
function lookOf(m: Mate, t: number): SoldierLook {
  const { body } = m;
  const base = { look: m.look, dir: m.dir, angle: m.angle, kick: m.kick > 0.3 };
  const slow = (Math.floor(t * 1.7 + m.look * 0.6) % 2) * 0.9;
  if (m.duty && onDuty(m)) return { ...base, clip: m.duty.pose, k: m.duty.pose === "stand" ? slow : (Math.floor(t * (m.duty.pose === "hold" ? 9 : 4)) % 2) * 0.9, angle: 0.3, kick: false };
  if (m.mood === "down") return { ...base, clip: m.clock < 0.2 ? "hurt" : m.lost ? "lost" : "down", k: slow };
  if (m.mood === "rise") return { ...base, clip: "rise", k: m.clock / 0.62 };
  if (m.mood === "cheer") return { ...base, clip: "cheer", k: (Math.floor(t * 5 + m.look) % 2) * 0.9 };
  if (m.mood === "hurt") return { ...base, clip: "hurt", k: 0 };
  if (!body.grounded) return { ...base, clip: "air", k: body.vy > 0 ? 0.9 : 0 };
  if (m.mood === "duck") return { ...base, clip: "duck", k: 0 };
  if (Math.abs(body.vx) > 14) return { ...base, clip: "run", k: (m.stride / STRIDE) % 1 };
  return { ...base, clip: "stand", k: slow };
}

/** Van después de la oscuridad, como Gary. `level`: cuánta luz llega a un punto. */
export function drawMates(g: G, w: World, camX: number, camY: number, t: number, level: (x: number, y: number) => number) {
  for (const m of w.squad.list) {
    const { body } = m;
    if (m.gone || !near(w, body.x, 30)) continue;
    const blink = m.safe > 0 && m.mood !== "down" && m.mood !== "rise" && Math.floor(t * 18) % 2 === 1;
    drawSoldier(g, Math.round(body.x) - camX, Math.round(body.y) - camY, lookOf(m, t), Math.min(DIM, level(body.x, body.y - 14)), blink ? 0.4 : 1);
  }
}

/** Una flecha para abajo: ahí se usa la mano. `big`: Gary ya llega. */
function drawHandMark(g: G, x: number, y: number, big: boolean, t: number) {
  const [cx, at] = [Math.round(x), Math.round(y - Math.abs(Math.sin(t * 5)) * 3)];
  const size = big ? 5 : 3;
  for (let i = 0; i <= size + 1; i++) dot(g, cx - size - 1 + i, at - 1 + i, PAL.void, (size + 1 - i) * 2 + 1, 1);
  for (let i = 0; i < size; i++) dot(g, cx - size + 1 + i, at + i, big && Math.floor(t * 9) % 2 ? PAL.emberHot : PAL.line, (size - i) * 2 - 1, 1);
}

/** Sobre cada caído que se puede levantar, sobre la que quedó colgada y sobre las consolas sin usar. */
export function drawHelpMarks(g: G, w: World, camX: number, camY: number, t: number) {
  const { body } = w.gary;
  const close = w.squad.within(body);
  if (!w.squad.grim) for (const m of w.squad.list) if (m.mood === "down" && !m.lost && !m.gone && near(w, m.body.x, 10)) drawHandMark(g, m.body.x - camX, m.body.y - camY - 24, m === close, t);
  const spot = w.farewells.spot();
  if (spot) drawHandMark(g, spot.x - camX, spot.y - camY - 17, w.farewells.reach(body), t);
  const used = w.machines.near(body);
  for (const c of w.machines.consoles) if (!c.used && near(w, c.plan.x, 10)) drawHandMark(g, c.plan.x - camX, c.plan.y - camY - 33, c === used, t);
}

// ---------- los que caen ----------

export function drawLanding(g: G, w: World, camX: number, camY: number, t: number) {
  const on = Math.floor(t * 18) % 2;
  for (const { body } of w.landing) {
    const [x, y] = [body.x - camX, body.y - camY];
    for (const [dx, long, ink] of [[-4, 20, PAL.roseDark], [0, 34, PAL.rose], [4, 24, PAL.roseDark], [1, 16, PAL.bone]] as const) dot(g, x + dx, y - 26 - long, ink, 1, long);
    // dónde va a caer
    const floor = w.plan.ground - camY;
    for (let i = -2; i <= 2; i++) dot(g, x + i * 6 - 1, floor - 3, on ? PAL.rose : PAL.roseDark, 4, 2);
  }
}

/** Las balizas que se clavan en el resto de la ciudad. Van entre el cielo y los edificios. */
export function drawRain(g: G, w: World, ground: number, viewW: number) {
  for (const r of w.fall?.rain ?? []) {
    const x = Math.round(r.at * viewW);
    const foot = Math.round(ground - 34 - r.far * 46);
    const thick = r.far < 0.4 ? 3 : 2;
    const k = Math.min(1, r.age / 0.26);
    const y = foot * k * k;
    if (k < 1) { dot(g, x - 1, y - 70, PAL.roseDark, thick + 2, 70); dot(g, x, y - 46, PAL.rose, thick, 46); dot(g, x, y - 10, PAL.bone, thick, 12); continue; }
    // el golpe, y el haz que queda
    const hit = (r.age - 0.26) / 0.64;
    dot(g, x, 0, hit < 0.3 ? PAL.bone : PAL.rose, thick, foot);
    drawFarBurst(g, x + 1, foot, hit, 17 - r.far * 7);
  }
}

// ---------- la oscuridad ----------

const SHADE = { w: 72, h: 420 };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** El borde: cada vez más espeso, con el mismo tramado que la luz. */
const shade = () => baked("sombra", SHADE.w, SHADE.h, (g) => {
  for (let y = 0; y < SHADE.h; y++) for (let x = 0; x < SHADE.w; x++) if (BAYER[(y % 4) * 4 + (x % 4)] / 16 < (x / SHADE.w) ** 1.4) dot(g, x, y, PAL.void);
});
const EYES = 22;
/** El agujero que hace una luz en la oscuridad, también tramado. De a pasos de ocho: son pocos tamaños. */
const hole = (r: number) => baked(`hueco${r}`, r * 2, r * 2, (g) => {
  for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) if (Math.hypot(x - r + 0.5, y - r + 0.5) / r < 0.5 + (BAYER[(y % 4) * 4 + (x % 4)] / 16) * 0.5) dot(g, x, y, PAL.void);
});
let veil: HTMLCanvasElement | undefined;

/** Todo lo que quedó a la derecha del borde. Ahí adentro solo se ve lo que alumbra algo: Gary, los tiros, las explosiones. */
export function drawDark(g: G, w: World, camX: number, camY: number, t: number, lights: Light[]) {
  if (!w.fall?.running()) return;
  const x = Math.round(w.fall.edge - camX);
  if (x > w.view.w) return;
  veil ??= keptCanvas();
  if (veil.width !== w.view.w || veil.height !== w.view.h) Object.assign(veil, { width: w.view.w, height: w.view.h });
  const own = veil.getContext("2d")!;
  own.globalCompositeOperation = "copy";
  own.drawImage(shade(), x - SHADE.w, 0);
  own.globalCompositeOperation = "source-over";
  dot(own, Math.max(0, x), 0, PAL.void, w.view.w - Math.max(0, x), w.view.h);
  own.globalCompositeOperation = "destination-out";
  for (const l of lights) {
    const r = Math.min(96, Math.round((l.r * (0.6 + l.a * 0.4)) / 8) * 8);
    if (r > 8 && l.x + r > camX && l.x - r < camX + w.view.w && l.x + r > w.fall.edge - SHADE.w) own.drawImage(hole(r), Math.round(l.x - camX) - r, Math.round(l.y - camY) - r);
  }
  own.globalCompositeOperation = "source-over";
  g.globalAlpha = 0.94;
  g.drawImage(veil, 0, 0);
  g.globalAlpha = 1;
  const floor = w.plan.ground - camY;
  for (let i = 0; i < EYES; i++) {
    const at = x + 6 + rand(i * 3.3) * 300 + Math.sin(t * 0.8 + i * 2) * 7;
    if (at > w.view.w || rand(Math.floor(t * 2.4 + i * 0.37) + i * 9) < 0.16) continue;
    const high = i % 7 === 0 ? 44 + rand(i) * 16 : 14 + rand(i * 5) * 9;
    const big = i % 7 === 0 ? 5 : 3;
    dot(g, at, floor - high, PAL.roseDark, big + 1, big > 3 ? 4 : 2);
    dot(g, at, floor - high, PAL.rose, big, big > 3 ? 3 : 1);
  }
}

/** Una flecha en el borde de la pantalla: para dónde queda la baliza más cercana. */
export function drawBeaconMark(g: G, w: World, viewW: number, viewH: number, t: number) {
  const running = w.fall?.running();
  const goal = running ? w.plan.shelter : w.front.nearest(w.gary.body.x)?.body.x;
  if (goal === undefined || w.lost) return;
  const x = goal - w.view.x;
  if (x > 6 && x < viewW - 6) return;
  const right = x > viewW / 2;
  const at = Math.round((right ? viewW - 9 : 9) + Math.sin(t * 6) * 1.5);
  const y = Math.round(viewH * 0.46);
  const ink = running ? PAL.line : Math.floor(t * 4) % 2 ? PAL.rose : PAL.roseDark;
  for (let i = 0; i < 6; i++) { dot(g, at + (right ? -i : i), y - i - 1, PAL.void, 1, i * 2 + 3); dot(g, at + (right ? -i : i), y - i, ink, 1, i * 2 + 1); }
}
