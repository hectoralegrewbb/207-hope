import { rand } from "@/core/draw";
import { styleAt, type Tower } from "@/art/town/facade";
import type { Block, Decor, Ledge, RobotKind, Spawn } from "@/levels/types";

/** Con qué se arma un nivel: las piezas que se repiten, medidas desde la calle para arriba. Solo junta datos. */

/** Una fila de edificios de `from` a `to`, menos donde la calle se abre (`gaps`). */
export type TownStyle = {
  from: number; to: number; gaps: [number, number][];
  /** Ancho y alto: lo mínimo y cuánto más puede ser. */
  wide: [number, number]; tall: [number, number];
  /** Con qué número arranca: cambia todos los dibujos. */
  seed: number; ruin: boolean; dim: number;
  /** Lugar entre uno y otro, turnándose. */
  space: [number, number];
};

export function createYard(ground: number, h: number) {
  const towers: Tower[] = [];
  const blocks: Block[] = [];
  const ledges: Ledge[] = [];
  const decor: Decor[] = [];

  const block = (made: Block["made"], x: number, tall: number, w: number, lift = 0) => void blocks.push({ x, y: ground - tall - lift, w, h: tall, made });
  const ledge = (made: Ledge["made"], x: number, up: number, w: number) => void ledges.push({ x, y: ground - up, w, made });
  const put = (kind: Decor["kind"], x: number, flip = false, up = 0) => void decor.push({ kind, x, y: ground - up, flip });
  const robot = (kind: RobotKind, x: number, up = 0, dir: 1 | -1 = -1): Spawn => ({ kind, x, y: ground - up, dir });

  return {
    towers, blocks, ledges, decor,
    block, ledge, put,
    town({ from, to, gaps, wide, tall, seed, ruin, dim, space }: TownStyle) {
      for (let x = from, i = seed; x < to; i++) {
        const w = wide[0] + Math.floor(rand(i * 4) * wide[1]);
        const gap = gaps.find(([a, b]) => x + w > a && x < b);
        if (gap) { x = gap[1]; continue; }
        towers.push({ x, w, top: ground - tall[0] - Math.floor(rand(i * 6) * tall[1]), ...styleAt(i, 2), seed: 57 + i + seed, dim, ruin, roof: true });
        x += w + space[i % 2];
      }
    },
    /** La calle, de izquierda a derecha: hasta dónde llega cada tramo y cuánto baja. */
    road(from: number, parts: [to: number, drop: number][]) {
      for (const [to, drop] of parts) {
        blocks.push({ x: from, y: ground + drop, w: to - from, h: h - ground - drop, made: "street" });
        from = to;
      }
    },
    /** Un montón de cascotes, en escalones que se suben caminando. */
    mound(x: number, w: number, steps: number) {
      for (let i = 0; i < steps; i++) blocks.push({ x: x + i * 9, y: ground - (i + 1) * 5, w: w - i * 18, h: 5, made: "rubble" });
    },
    /** Un colectivo: se pisa el techo. */
    bus(kind: "bus" | "burntBus", x: number, flip = false) {
      put(kind, x, flip);
      ledge("none", x - 36, 31, 72);
    },
    /** Un auto: también. */
    car(kind: "car" | "carFlip", x: number, flip = false) {
      put(kind, x, flip);
      ledge("none", x - 13, kind === "car" ? 18 : 16, 26);
    },
    guard: (x: number, dir: 1 | -1 = -1) => robot("guard", x, 0, dir),
    shield: (x: number, dir: 1 | -1 = -1) => robot("shield", x, 0, dir),
    mine: (x: number, dir: 1 | -1 = -1) => robot("mine", x, 0, dir),
    drone: (x: number, up: number) => robot("drone", x, up),
    hauler: (x: number, up: number) => robot("hauler", x, up),
  };
}
