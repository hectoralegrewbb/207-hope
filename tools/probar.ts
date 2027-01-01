/**
 * Juega el nivel sin dibujarlo, con las mismas reglas, y dice si se puede terminar. El jugador es torpe a propósito: ve con
 * retraso y a veces no esquiva. Sirve para ver si un cambio rompió algo o si un tramo quedó imposible.
 *
 *   npm run probar            diez partidas desde el principio
 *   npm run probar -- 30 3    treinta partidas desde el refugio 3
 */
import { silentAudio } from "@/audio";
import { createCamera, stepCamera } from "@/game/camera";
import { createWorld, type World } from "@/game/world";
import { AVENUE } from "@/levels/avenue";
import { createPilot } from "./piloto";

// en Node no hay pantalla: los dibujos se piden igual, pero no van a ningún lado
const pen = new Proxy({}, { get: (_, key) => (key === "createImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : () => undefined), set: () => true });
Object.assign(globalThis, { OffscreenCanvas: class { constructor(public width: number, public height: number) {} getContext() { return pen; } } });

const STEP = 1 / 60;
const LIMIT = 15 * 60;
const [runs = 10, from = 0] = process.argv.slice(2).map(Number);

type Result = { won: boolean; time: number; deaths: Record<string, number>; where: number[]; stuck: number | null };
/** Cómo anduvo de balas: promedio, parte del tiempo sin ninguna y parte del tiempo lleno. */
const usage = () => ({ sum: 0, dry: 0, full: 0, n: 0, modes: new Map<string, number>() });
const thrifty = usage();
const lavish = usage();
let hits = 0;

function playOnce(seed: number): Result {
  const deaths: Record<string, number> = {};
  const where: number[] = [];
  let refuge = from - 1;
  let world: World = createWorld(AVENUE, silentAudio(), refuge);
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
    if (world.gary.health < health) hits++;
    const { ammo: left, mode } = world.gary;
    const ammo = spare ? thrifty : lavish;
    ammo.n++;
    ammo.sum += left;
    if (left < 1) ammo.dry++;
    if (left >= 99) ammo.full++;
    ammo.modes.set(mode, (ammo.modes.get(mode) ?? 0) + 1);
    if (world.won >= 0) return { won: true, time, deaths, where, stuck: null };
    if (world.gary.body.x > best + 4) { best = world.gary.body.x; since = 0; } else since += STEP;
    if (since > 150) {
      console.log("  quedaban:", world.foes.map((f) => `${f.kind} x${Math.round(f.body.x)} y${Math.round(f.body.y)} vida ${f.health.toFixed(1)}`).join(", "), "| cápsula", world.capsule.state, Math.round(world.capsule.body.x), "| Gary", Math.round(world.gary.body.x), Math.round(world.gary.body.y), world.gary.loaded);
      return { won: false, time, deaths, where, stuck: Math.round(world.gary.body.x) };
    }
    if (!world.lost || world.lost.age < 0.1) continue;
    deaths[world.lost.why] = (deaths[world.lost.why] ?? 0) + 1;
    where.push(Math.round(world.gary.body.x));
    since = 0;
    refuge = world.refuge;
    world = createWorld(AVENUE, silentAudio(), refuge, world.kit);
    camera = createCamera();
    pilot = createPilot(seed + where.length * 31, spare);
  }
  return { won: false, time, deaths, where, stuck: Math.round(world.gary.body.x) };
}

const results = Array.from({ length: runs }, (_, i) => playOnce(i * 17 + 1));
results.forEach((r, i) => console.log(`${String(i + 1).padStart(2)}. ${r.won ? "llegó" : `trabado en ${r.stuck}`} en ${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, "0")}  caídas ${r.where.length} ${JSON.stringify(r.deaths)} ${r.where.join(" ")}`));
const won = results.filter((r) => r.won);
console.log(`\n${won.length} de ${runs} llegaron. Caídas por partida: ${(results.reduce((n, r) => n + r.where.length, 0) / runs).toFixed(1)}. Tiempo medio: ${Math.round(won.reduce((n, r) => n + r.time, 0) / Math.max(1, won.length))} s`);
console.log(`Golpes a Gary por partida: ${(hits / runs).toFixed(1)}`);
for (const [who, a] of [["el que cuida", thrifty], ["el que gasta", lavish]] as const) if (a.n) console.log(`Balas, ${who}: ${Math.round(a.sum / a.n)} en promedio, ${Math.round((a.dry / a.n) * 100)} % del tiempo sin ninguna y ${Math.round((a.full / a.n) * 100)} % lleno. ${[...a.modes].map(([m, n]) => `${m} ${Math.round((n / a.n) * 100)} %`).join(", ")}`);
if (won.length < runs) process.exitCode = 1;
