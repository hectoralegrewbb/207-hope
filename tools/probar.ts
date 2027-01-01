/**
 * Juega un nivel sin dibujarlo, con las mismas reglas, y dice si se puede terminar. El jugador es torpe a propósito: ve con
 * retraso y a veces no esquiva. Sirve para ver si un cambio rompió algo o si un tramo quedó imposible.
 *
 *   npm run probar            diez partidas de cada nivel
 *   npm run probar -- 30 2    treinta partidas del nivel 2
 *   npm run probar -- 30 5 3  treinta partidas del nivel 5, desde el refugio 3
 */
import { silentAudio } from "@/audio";
import { createCamera, stepCamera } from "@/game/camera";
import { FROM_START, createWorld, type Progress, type World } from "@/game/world";
import { CAMPAIGN } from "@/levels";
import type { LevelPlan } from "@/levels/types";
import { createPilot } from "./piloto";

// en Node no hay pantalla: los dibujos se piden igual, pero no van a ningún lado
const pen = new Proxy({}, { get: (_, key) => (key === "createImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : () => undefined), set: () => true });
Object.assign(globalThis, { OffscreenCanvas: class { constructor(public width: number, public height: number) {} getContext() { return pen; } } });

const STEP = 1 / 60;
const LIMIT = 15 * 60;
const [runs = 10, only = 0, from = 0] = process.argv.slice(2).map(Number);

type Result = { won: boolean; time: number; deaths: Record<string, number>; where: number[]; stuck: number | null };
/** Cómo anduvo: balas en promedio, parte del tiempo sin ninguna y parte del tiempo lleno, golpes y compañeros levantados. */
type Tally = { sum: number; dry: number; full: number; n: number; hits: number; helped: number; falls: number };

let shown = false;
/** El camino hecho. Cuando hay que volver, cuenta lo que desanda, y al final, lo que aguanta. */
const road = (w: World) => {
  const { x } = w.gary.body;
  if (w.fall?.running()) return 5e4 + w.plan.w - x;
  const phase = w.vigil?.phase ?? "bring";
  return phase === "bring" ? x : phase === "run" ? 1e4 + w.plan.w - x : phase === "stand" ? 2e4 + w.vigil!.clock * 10 : 9e3;
};
/** Lo que avanzó: balizas caídas, robots, daño al jefe y camino hecho. Si no cambia en mucho tiempo, está trabado. */
const headway = (w: World) => w.stats.robots * 40 + w.foes.reduce((n, f) => n + (f.boss ? (f.boss.full - f.health) * 8 : 0), 0) + w.front.down * 1e5 + road(w);

function playOnce(plan: LevelPlan, seed: number, tally: Tally): Result {
  const deaths: Record<string, number> = {};
  const where: number[] = [];
  let progress: Progress = from ? { last: from - 1, lit: Array.from({ length: from }, (_, i) => i) } : FROM_START;
  let world = createWorld(plan, silentAudio(), progress);
  let camera = createCamera();
  // uno de cada dos gasta sin cuidar
  const spare = seed % 2 ? 30 : 0;
  let pilot = createPilot(seed, spare);
  let time = 0;
  let best = 0;
  let since = 0;
  while (time < LIMIT) {
    time += STEP;
    stepCamera(camera, world, 320, 180, STEP);
    const health = world.gary.health;
    world.step(pilot(world, STEP), STEP);
    if (world.gary.health < health) tally.hits++;
    tally.n++;
    tally.sum += world.gary.ammo;
    if (world.gary.ammo < 1) tally.dry++;
    if (world.gary.ammo >= 99) tally.full++;
    if (world.won >= 0) { tally.helped += world.squad.helped; return { won: true, time, deaths, where, stuck: null }; }
    if (headway(world) > best + 4) { best = headway(world); since = 0; } else since += STEP;
    if (since > 120) {
      // con ver una alcanza
      if (!shown) console.log("  quedaban:", world.foes.map((f) => `${f.kind} x${Math.round(f.body.x)} y${Math.round(f.body.y)} vida ${f.health.toFixed(1)}`).join(", "), "| cápsula", world.capsule.state, Math.round(world.capsule.body.x), "| Gary", Math.round(world.gary.body.x), Math.round(world.gary.body.y), world.gary.loaded);
      shown = true;
      return { won: false, time, deaths, where, stuck: Math.round(world.gary.body.x) };
    }
    if (!world.lost || world.lost.age < 0.1) continue;
    deaths[world.lost.why] = (deaths[world.lost.why] ?? 0) + 1;
    where.push(Math.round(world.gary.body.x));
    tally.falls++;
    since = 0;
    best = 0;
    progress = world.progress();
    world = createWorld(plan, silentAudio(), progress);
    camera = createCamera();
    pilot = createPilot(seed + where.length * 31, spare);
  }
  return { won: false, time, deaths, where, stuck: Math.round(world.gary.body.x) };
}

CAMPAIGN.forEach(({ plan, name }, i) => {
  if (!plan || (only && i !== only - 1)) return;
  const tally: Tally = { sum: 0, dry: 0, full: 0, n: 0, hits: 0, helped: 0, falls: 0 };
  const results = Array.from({ length: runs }, (_, k) => playOnce(plan, k * 17 + 1, tally));
  const won = results.filter((r) => r.won);
  console.log(`\n${i + 1}. ${name}: ${won.length} de ${runs} llegaron, ${Math.round(won.reduce((n, r) => n + r.time, 0) / Math.max(1, won.length))} s de media (${Math.round(Math.min(...won.map((r) => r.time)))} a ${Math.round(Math.max(...won.map((r) => r.time)))}).`);
  console.log(`   Por partida: ${(tally.falls / runs).toFixed(1)} caídas, ${(tally.hits / runs).toFixed(1)} golpes, ${(tally.helped / runs).toFixed(1)} levantados. Balas: ${Math.round(tally.sum / tally.n)} en promedio, ${Math.round((tally.dry / tally.n) * 100)} % del tiempo sin ninguna, ${Math.round((tally.full / tally.n) * 100)} % lleno.`);
  // juntas de a cien píxeles
  const spots = new Map<number, number>();
  for (const x of results.flatMap((r) => r.where)) spots.set(Math.floor(x / 100) * 100, (spots.get(Math.floor(x / 100) * 100) ?? 0) + 1);
  if (spots.size) console.log(`   Dónde cae: ${[...spots].sort((a, b) => a[0] - b[0]).map(([x, n]) => `${x}: ${n}`).join(", ")}. Por qué: ${JSON.stringify(results.reduce<Record<string, number>>((all, r) => { for (const [why, n] of Object.entries(r.deaths)) all[why] = (all[why] ?? 0) + n; return all; }, {}))}`);
  const stuck = results.filter((r) => !r.won);
  if (stuck.length) console.log(`   Trabado en: ${stuck.map((r) => r.stuck).join(" ")}`);
  if (won.length < runs) process.exitCode = 1;
});
