import { keptCanvas } from "@/core/keptCanvas";

/** Dibujos escritos como matrices de caracteres: cada letra es un color. */

export type ColorMap = Record<string, string>;
export type Sprite = { right: HTMLCanvasElement; left: HTMLCanvasElement; w: number; h: number };

const EMPTY = ".";

export function bake(rows: string[], colors: ColorMap): Sprite {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const right = keptCanvas(w, h);
  const g = right.getContext("2d")!;
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const c = colors[ch];
    if (!c) return;
    g.fillStyle = c;
    g.fillRect(x, y, 1, 1);
  }));
  const left = keptCanvas(w, h);
  const lg = left.getContext("2d")!;
  lg.translate(w, 0);
  lg.scale(-1, 1);
  lg.drawImage(right, 0, 0);
  return { right, left, w, h };
}

const cellOf = (rows: string[]) => (x: number, y: number) => rows[y]?.[x] ?? EMPTY;

/** Le pone un borde oscuro de un píxel, para que se lea sobre cualquier fondo. Crece uno por lado. */
export function outlined(rows: string[], ink = "k"): string[] {
  const at = cellOf(rows);
  const w = Math.max(...rows.map((r) => r.length));
  const full = (x: number, y: number) => at(x, y) !== EMPTY;
  return Array.from({ length: rows.length + 2 }, (_, j) => Array.from({ length: w + 2 }, (_, i) => {
    const [x, y] = [i - 1, j - 1];
    if (full(x, y)) return at(x, y);
    return full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1) ? ink : EMPTY;
  }).join(""));
}

/** Agranda al doble sin inventar colores (Scale2x): alisa las diagonales antes de girar. */
function doubled(rows: string[]): string[] {
  const at = cellOf(rows);
  const w = Math.max(...rows.map((r) => r.length));
  const out: string[] = [];
  for (let y = 0; y < rows.length; y++) {
    let top = "";
    let low = "";
    for (let x = 0; x < w; x++) {
      const [p, a, b, c, d] = [at(x, y), at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)];
      top += c === a && c !== d && a !== b ? a : p;
      top += a === b && a !== c && b !== d ? b : p;
      low += d === c && d !== b && c !== a ? c : p;
      low += b === d && b !== a && d !== c ? d : p;
    }
    out.push(top, low);
  }
  return out;
}

export type Pivoted = { rows: string[]; px: number; py: number };
const TIMES = 8;

/**
 * Gira un dibujo sobre su punto de apoyo (en casillas) y lo deja otra vez en píxeles enteros. Cada píxel
 * de salida toma el color que más se repite adentro: así un arma inclinada no queda deshilachada.
 */
export function turned(rows: string[], px: number, py: number, angle: number): Pivoted {
  const big = doubled(doubled(doubled(rows)));
  const at = cellOf(big);
  const w = Math.max(...rows.map((r) => r.length));
  const reach = Math.ceil(Math.hypot(Math.max(px, w - px), Math.max(py, rows.length - py))) + 1;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const out: string[] = [];
  for (let y = -reach; y <= reach; y++) {
    let line = "";
    for (let x = -reach; x <= reach; x++) {
      const votes = new Map<string, number>();
      for (const oy of [-0.33, 0, 0.33]) for (const ox of [-0.33, 0, 0.33]) {
        const [dx, dy] = [x + ox, y + oy];
        const c = at(Math.floor((px + 0.5 + dx * cos + dy * sin) * TIMES), Math.floor((py + 0.5 - dx * sin + dy * cos) * TIMES));
        votes.set(c, (votes.get(c) ?? 0) + 1);
      }
      const blank = votes.get(EMPTY) ?? 0;
      votes.delete(EMPTY);
      line += blank > 4 || !votes.size ? EMPTY : [...votes].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    }
    out.push(line);
  }
  return trimmed({ rows: out, px: reach, py: reach });
}

/** Le saca los bordes vacíos, sin perder de vista el punto de apoyo. */
function trimmed({ rows, px, py }: Pivoted): Pivoted {
  const used = rows.map((r) => /[^.]/.test(r));
  const top = used.indexOf(true);
  const low = used.lastIndexOf(true);
  const full = rows.slice(top, low + 1);
  const left = Math.min(...full.map((r) => r.search(/[^.]/)).filter((i) => i >= 0));
  const right = Math.max(...full.map((r) => r.length - 1 - [...r].reverse().findIndex((c) => c !== EMPTY)));
  return { rows: full.map((r) => r.slice(left, right + 1)), px: px - left, py: py - top };
}
