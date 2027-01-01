import { baked, ball, dot, rand, type G } from "@/core/draw";
import { NEON, PAL } from "@/core/palette";
import { box, disc, forge, type Metal } from "@/art/forge";
import { hazard } from "@/art/hullArt";

/**
 * La tuneladora, de costado: la corona de dientes que gira adelante, el escudo redondo y el cuerpo que ocupa todo el túnel. En
 * el medio de la corona hay un ojo, atrás de una persiana.
 */

export const BORER = { r: 60, hub: 15, body: 190 };
const STEEL: Metal = [PAL.hullEdge, PAL.hullLight, PAL.hull];
const SHADE: Metal = [PAL.hullLight, PAL.hull, PAL.hullDark];
const DIRTY: Metal = [PAL.line, PAL.lineDark, PAL.woodDark];

/** El cuerpo: anillos de chapa con barro, que se achican hacia atrás. `x` 0 es la punta de atrás. */
const body = () => forge(BORER.body, BORER.r * 2 + 4, (g) => {
  const mid = BORER.r + 2;
  for (let x = 0; x < BORER.body; x++) {
    const half = Math.round(BORER.r * (x > BORER.body - 34 ? 1 : 0.9) - (x % 38 < 3 ? 3 : 0));
    dot(g, x, mid - half - 1, PAL.void, 1, half * 2 + 3);
    for (let y = -half; y <= half; y++) {
      const k = y / half;
      const c = k < -0.72 ? PAL.hullLight : k < -0.2 ? PAL.hull : k < 0.5 ? PAL.hullDark : PAL.hullDeep;
      dot(g, x, mid + y, rand(Math.floor(x / 2) * 3.1 + Math.floor(y / 2) * 7.7) < 0.05 + Math.max(0, k) * 0.16 ? PAL.woodDark : c);
    }
    if (x % 38 < 3) dot(g, x, mid - half, PAL.void, 1, half * 2);
  }
  hazard(g, BORER.body - 34, mid - 34, 32, 9);
  hazard(g, BORER.body - 34, mid + 26, 32, 9);
  for (let i = 0; i < 4; i++) { box(g, 14 + i * 38, mid - 20, 20, 13, SHADE, 0.1); dot(g, 17 + i * 38, mid - 17, PAL.void, 14, 7); dot(g, 18 + i * 38, mid - 15, i % 2 ? PAL.roseDark : PAL.void, 12, 2); }
  for (let y = 8; y < BORER.r * 2 - 4; y += 9) { dot(g, BORER.body - 5, y, PAL.hullEdge, 2, 2); dot(g, BORER.body - 5, y + 2, PAL.void, 2, 1); }
});

/** La corona, vista casi de canto: una elipse angosta con rayos y dientes. `turn`: de 0 a 1, lo que giró. */
const WIDE = 24;
const TURNS = 12;
const crown = (step: number) => baked(`corona${step}`, WIDE * 2 + 14, BORER.r * 2 + 18, (g) => {
  const [cx, cy] = [WIDE + 4, BORER.r + 9];
  const on = (a: number, k: number) => [cx + Math.cos(a) * WIDE * k, cy + Math.sin(a) * BORER.r * k] as const;
  // el plato
  for (let y = -BORER.r; y <= BORER.r; y++) {
    const half = WIDE * Math.sqrt(1 - (y / BORER.r) ** 2);
    dot(g, cx - half - 1, cy + y, PAL.void, half * 2 + 2, 1);
    dot(g, cx - half, cy + y, y < -BORER.r * 0.5 ? PAL.hullLight : y < BORER.r * 0.35 ? PAL.hull : PAL.hullDark, half * 2, 1);
  }
  const turn = (step / TURNS) * ((Math.PI * 2) / 6);
  // las bocas por donde traga la piedra
  for (let i = 0; i < 6; i++) { const a = turn + 0.5 + (i * Math.PI) / 3; for (let k = 0.42; k < 0.86; k += 0.03) { const [x, y] = on(a, k); ball(g, x, y, 1.5 + k * 4, PAL.void); } }
  // los rayos, con sus cuchillas
  for (let i = 0; i < 6; i++) {
    const a = turn + (i * Math.PI) / 3;
    for (let k = 0.26; k < 1; k += 0.02) { const [x, y] = on(a, k); dot(g, x - 2, y - 3, PAL.void, 5, 7); }
    for (let k = 0.26; k < 1; k += 0.02) { const [x, y] = on(a, k); dot(g, x - 1, y - 2, PAL.metal, 3, 5); dot(g, x - 1, y - 2, PAL.metalLight, 2, 1); }
    for (const k of [0.45, 0.66, 0.87]) { const [x, y] = on(a, k); disc(g, Math.round(x + 2), Math.round(y), 3, DIRTY); }
  }
  // los dientes del borde
  for (let i = 0; i < 24; i++) {
    const a = turn + (i * Math.PI) / 12;
    const [x, y] = on(a, 1.02);
    dot(g, x - 1, y - 3, PAL.void, 7, 7);
    dot(g, x, y - 2, i % 2 ? PAL.metalLight : PAL.metal, 5, 5);
    dot(g, x + 3, y - 1, PAL.bone, 2, 2);
  }
});

/** El ojo: `lid` de 0, cerrado, a 1. `harm`: cuánto daño lleva, de 0 a 1. */
function eye(g: G, x: number, y: number, lid: number, t: number, hot: boolean) {
  const { hub } = BORER;
  ball(g, x + 3, y, hub + 2, PAL.void);
  ball(g, x + 3, y, hub, STEEL[1]);
  ball(g, x + 3, y, hub - 3, PAL.void);
  const r = (hub - 4) * lid;
  if (r > 1) {
    ball(g, x + 3, y, r, hot ? NEON.rose[2] : PAL.roseDark);
    ball(g, x + 3, y, r * 0.72, PAL.rose);
    ball(g, x + 4, y - 1, r * 0.4, PAL.bone);
  }
  // la persiana, en gajos
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + lid * 0.9;
    for (let k = r + 1; k < hub - 2; k++) dot(g, x + 3 + Math.cos(a) * k, y + Math.sin(a) * k, PAL.hullLight, 2, 2);
  }
  if (lid < 0.15) dot(g, x - 4, y, Math.floor(t * 3) % 2 ? PAL.roseDark : PAL.rose, 14, 1);
}

/** `x`: el filo de adelante. `y`: el centro. */
export function drawBorer(g: G, x: number, y: number, turn: number, lid: number, hot: boolean, t: number) {
  g.drawImage(body().right, x - BORER.body - 10, y - BORER.r - 2);
  // polvo y luz entre la corona y el escudo
  g.drawImage(crown(((Math.floor(turn * TURNS) % TURNS) + TURNS) % TURNS), x - WIDE - 17, y - BORER.r - 9);
  eye(g, x - 10, y, lid, t, hot);
}
export const borerPicture = () => body().right;
