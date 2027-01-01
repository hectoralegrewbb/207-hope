import { chordTone, noise, tone, vary } from "@/audio/synth";
import type { RifleMode } from "@/game/arsenal";

/** Los efectos del juego, todos sintetizados: onda cuadrada y triangular, ruido filtrado y un poco de eco. */

export const sfx = {
  // ---------- Gary ----------
  step(heavy: boolean) {
    noise(heavy ? 0.06 : 0.03, { gain: heavy ? 0.05 : 0.02, freq: vary(heavy ? 300 : 620, 200), type: "bandpass", q: 1.4 });
  },
  jump(heavy: boolean) {
    tone(vary(heavy ? 150 : 210), 0.09, { type: "p50", gain: 0.03, slide: heavy ? 60 : 150, filter: 1500 });
    noise(0.05, { gain: 0.03, freq: 900, type: "bandpass" });
  },
  land(hard: boolean) {
    noise(hard ? 0.13 : 0.07, { gain: hard ? 0.2 : 0.1, freq: hard ? 240 : 420, type: "lowpass", brown: true });
    tone(hard ? 68 : 95, hard ? 0.13 : 0.07, { type: "sine", gain: hard ? 0.15 : 0.06, slide: -25 });
  },
  roll() {
    noise(0.2, { gain: 0.06, freq: 500, sweep: 700, type: "bandpass", q: 0.9 });
    noise(0.05, { gain: 0.05, freq: 300, type: "lowpass", brown: true, at: 0.1 });
  },
  /** Un tiro le pasó rodando. */
  dodge() {
    noise(0.1, { gain: 0.05, freq: 2600, sweep: -1700, type: "bandpass", q: 1.4 });
    tone(chordTone(4, 5), 0.1, { type: "triangle", gain: 0.03, echo: 0.4 });
  },
  hurt() {
    tone(vary(220), 0.16, { type: "p25", gain: 0.06, slide: -110, filter: 1500 });
    noise(0.12, { gain: 0.14, freq: 700, sweep: -400, type: "lowpass" });
  },
  mend() {
    tone(chordTone(1, 4), 0.3, { type: "triangle", gain: 0.05, attack: 0.03, echo: 0.4 });
    tone(chordTone(3, 4), 0.34, { type: "triangle", gain: 0.04, at: 0.1, attack: 0.03, echo: 0.4 });
  },
  // ---------- armas ----------
  /** Danger: seca y corta. */
  pistol() {
    noise(0.05, { gain: 0.12, freq: vary(1900, 250), type: "bandpass", q: 0.7 });
    tone(vary(310, 60), 0.055, { type: "p50", gain: 0.045, slide: -190, filter: 2600 });
    noise(0.09, { gain: 0.06, freq: 320, type: "lowpass", brown: true });
  },
  /** Danger Pitfer: la misma pólvora, con la energía cantando por encima. */
  rifle(mode: RifleMode) {
    // las de a una van secas: salen muchas por segundo
    if (mode === "burst") {
      noise(0.045, { gain: 0.13, freq: vary(1500, 200), type: "bandpass", q: 0.7 });
      noise(0.08, { gain: 0.1, freq: 260, type: "lowpass", brown: true });
      return tone(vary(230, 30), 0.05, { type: "p50", gain: 0.045, slide: -130, filter: 1900 });
    }
    if (mode === "seek") {
      noise(0.05, { gain: 0.07, freq: 2400, type: "bandpass", q: 1.2 });
      return tone(vary(560, 60), 0.16, { type: "triangle", gain: 0.06, slide: 620, vibrato: 0.04, echo: 0.3 });
    }
    noise(0.2, { gain: 0.16, freq: 380, sweep: -240, type: "lowpass", brown: true, echo: 0.25 });
    if (mode === "blast") {
      tone(128, 0.2, { type: "sine", gain: 0.16, slide: -66 });
      noise(0.1, { gain: 0.1, freq: 900, sweep: -500, type: "bandpass", q: 0.8 });
    } else if (mode === "pierce") {
      tone(1480, 0.16, { type: "p25", gain: 0.05, slide: -1180, filter: 5200, echo: 0.3 });
      noise(0.07, { gain: 0.12, freq: 3200, type: "bandpass", q: 0.8 });
    } else if (mode === "spread") {
      noise(0.16, { gain: 0.2, freq: 1300, sweep: -800, type: "bandpass", q: 0.5, echo: 0.2 });
      tone(vary(130), 0.16, { type: "p50", gain: 0.06, slide: -70, filter: 900 });
    } else {
      tone(190, 0.3, { type: "triangle", gain: 0.1, slide: 420, vibrato: 0.05, echo: 0.4 });
      noise(0.18, { gain: 0.05, freq: 900, sweep: 1400, type: "bandpass", q: 2 });
    }
  },
  pulse() {
    [0, 2, 4].forEach((i, k) => tone(chordTone(i, 4), 0.34, { type: "sine", gain: 0.06, at: k * 0.02, slide: 90, echo: 0.5 }));
    noise(0.34, { gain: 0.14, freq: 260, sweep: 2600, type: "bandpass", q: 0.9, echo: 0.3 });
  },
  dry() {
    noise(0.02, { gain: 0.1, freq: 2400, type: "bandpass", q: 3 });
    tone(150, 0.07, { type: "p50", gain: 0.03, slide: -40, at: 0.04, filter: 700 });
  },
  /** El rifle se adapta al núcleo que levantó: encastra y afina. */
  mode() {
    noise(0.03, { gain: 0.11, freq: 1700, type: "bandpass", q: 3 });
    [0, 2, 4].forEach((i, k) => tone(chordTone(i, 5), 0.13, { type: "p25", gain: 0.028, at: 0.04 + k * 0.05, filter: 3800, echo: 0.3 }));
  },
  charged() {
    tone(chordTone(0, 5), 0.09, { type: "p25", gain: 0.022, filter: 3600 });
    tone(chordTone(2, 5), 0.16, { type: "triangle", gain: 0.035, at: 0.06, echo: 0.4 });
  },
  mote() {
    tone(chordTone(Math.floor(Math.random() * 4), 6), 0.09, { type: "triangle", gain: 0.026, echo: 0.35 });
  },
  // ---------- la cápsula ----------
  /** Algo late ahí adentro. Muy bajo: se nota cuando todo lo demás se calla. */
  heart(near: number) {
    for (const [at, k] of [[0, 1], [0.27, 0.65]]) tone(56, 0.13, { type: "sine", gain: 0.11 * near * k, slide: -14, at });
  },
  lift() {
    noise(0.08, { gain: 0.12, freq: 420, type: "bandpass", q: 2 });
    [0, 1, 2].forEach((i) => tone(chordTone(i, 3), 0.5, { type: "sine", gain: 0.06, at: 0.04 + i * 0.07, attack: 0.04, echo: 0.45 }));
  },
  setDown() {
    noise(0.09, { gain: 0.16, freq: 300, type: "lowpass", brown: true });
    tone(chordTone(1, 3), 0.24, { type: "sine", gain: 0.05, slide: -30, echo: 0.3 });
  },
  thud() {
    noise(0.16, { gain: 0.22, freq: 210, type: "lowpass", brown: true });
    tone(82, 0.16, { type: "sine", gain: 0.14, slide: -26 });
    tone(vary(1130, 90), 0.12, { type: "triangle", gain: 0.02, echo: 0.4 });
  },
  glass() {
    noise(0.2, { gain: 0.1, freq: 4200, sweep: -1800, type: "highpass", echo: 0.3 });
    for (let i = 0; i < 4; i++) tone(vary(2600, 900), 0.13, { type: "triangle", gain: 0.026, at: 0.02 + i * 0.03, echo: 0.4 });
  },
  // ---------- robots ----------
  hitMetal() {
    tone(vary(520, 90), 0.05, { type: "triangle", gain: 0.035, slide: -90 });
    noise(0.03, { gain: 0.07, freq: 2300, type: "bandpass", q: 1.6 });
  },
  ricochet() {
    tone(vary(1900, 400), 0.13, { type: "triangle", gain: 0.022, slide: 700, echo: 0.35 });
    noise(0.02, { gain: 0.06, freq: 5000, type: "highpass" });
  },
  clang() {
    tone(vary(410, 50), 0.28, { type: "triangle", gain: 0.05, slide: -20, echo: 0.35 });
    tone(vary(1130, 90), 0.16, { type: "triangle", gain: 0.022, echo: 0.4 });
    noise(0.05, { gain: 0.1, freq: 900, type: "bandpass", q: 2 });
  },
  /** Está por tirar: el mismo aviso en todos, y sube hasta que sale. */
  charge() {
    tone(430, 0.56, { type: "p12", gain: 0.02, slide: 820, attack: 0.08, filter: 4200 });
  },
  bolt() {
    tone(vary(620, 40), 0.17, { type: "p25", gain: 0.034, slide: -330, filter: 2600, echo: 0.2 });
    noise(0.04, { gain: 0.05, freq: 1900, type: "bandpass" });
  },
  fuse() {
    for (let i = 0; i < 4; i++) tone(1240, 0.035, { type: "p50", gain: 0.03, at: i * 0.08, filter: 4000 });
  },
  robotDown(big: boolean) {
    tone(vary(330, 40), big ? 0.9 : 0.24, { type: "p25", gain: 0.045, slide: -250, filter: 1900, vibrato: 0.05 });
    noise(big ? 0.9 : 0.34, { gain: big ? 0.3 : 0.17, freq: 420, sweep: -300, type: "lowpass", brown: true, echo: 0.25 });
    noise(0.1, { gain: 0.1, freq: 1700, type: "bandpass", q: 0.8 });
  },
  stomp(power: number) {
    tone(62, 0.24, { type: "sine", gain: 0.2 * power, slide: -34 });
    noise(0.22, { gain: 0.14 * power, freq: 190, sweep: -120, type: "lowpass", brown: true });
  },
  thump() {
    tone(96, 0.2, { type: "sine", gain: 0.16, slide: -50 });
    noise(0.14, { gain: 0.13, freq: 500, sweep: -300, type: "lowpass" });
  },
  // ---------- la zona ----------
  /** Una baliza que se despierta. */
  beacon() {
    tone(62, 1.1, { type: "sawtooth", gain: 0.05, slide: 46, filter: 520, attack: 0.1, echo: 0.4 });
    tone(930, 0.5, { type: "p25", gain: 0.018, slide: 320, at: 0.3, filter: 2600, echo: 0.5 });
  },
  /** Está llamando: sube, y cuando termina cae uno. */
  call() {
    tone(180, 0.95, { type: "p50", gain: 0.035, slide: 560, filter: 1700, attack: 0.05, echo: 0.3 });
    noise(0.95, { gain: 0.05, freq: 500, sweep: 1900, type: "bandpass", q: 1.6, attack: 0.3 });
  },
  /** Otra que se clava, en algún lugar de la ciudad. */
  fallen() {
    tone(vary(74, 300), 0.5, { type: "sine", gain: 0.16, slide: -40, echo: 0.3 });
    noise(0.5, { gain: 0.11, freq: 240, sweep: -170, type: "lowpass", brown: true, echo: 0.4 });
  },
  lamp(on: boolean) {
    noise(0.025, { gain: 0.07, freq: on ? 2600 : 1100, type: "bandpass", q: 3 });
    tone(on ? 620 : 210, on ? 0.22 : 0.3, { type: on ? "triangle" : "p50", gain: on ? 0.028 : 0.03, slide: on ? 130 : -150, filter: 2400, echo: 0.3 });
  },
  /** Le da la mano a uno que estaba en el piso. */
  help() {
    noise(0.07, { gain: 0.09, freq: 520, type: "bandpass", q: 1.6 });
    [0, 2, 3].forEach((i, k) => tone(chordTone(i, 4), 0.26, { type: "triangle", gain: 0.05, at: 0.05 + k * 0.08, attack: 0.01, echo: 0.4 }));
  },
  mateHurt(down: boolean) {
    noise(0.1, { gain: 0.07, freq: 620, sweep: -360, type: "lowpass" });
    if (down) tone(190, 0.3, { type: "p25", gain: 0.035, slide: -90, filter: 1200 });
  },
  /** Los rifles de los compañeros: se oyen atrás de los de Gary, y menos cuanto más lejos. */
  squad(far: number) {
    const near = Math.max(0.15, 1 - far / 260);
    noise(0.04, { gain: 0.055 * near, freq: vary(1250, 260), type: "bandpass", q: 0.7 });
    noise(0.07, { gain: 0.04 * near, freq: 300, type: "lowpass", brown: true });
  },
  splash() {
    noise(0.5, { gain: 0.16, freq: 900, sweep: -600, type: "bandpass", q: 0.6, echo: 0.25 });
    noise(0.3, { gain: 0.12, freq: 260, type: "lowpass", brown: true });
  },
  /** Se cierra el cielo: un rugido que no termina de llegar. */
  hush() {
    noise(5.5, { gain: 0.16, freq: 70, sweep: 120, type: "lowpass", brown: true, attack: 2.4 });
    tone(41, 5, { type: "sine", gain: 0.13, slide: 14, attack: 1.8 });
  },
  // ---------- la nave ----------
  /** Una compuerta que se mueve. */
  gate() {
    noise(0.9, { gain: 0.11, freq: 180, sweep: 90, type: "lowpass", brown: true, attack: 0.05 });
    tone(74, 0.8, { type: "sawtooth", gain: 0.035, slide: 18, filter: 420 });
  },
  console() {
    [0, 2, 1, 4].forEach((i, k) => tone(chordTone(i, 5), 0.08, { type: "p25", gain: 0.03, at: k * 0.07, filter: 3600, echo: 0.3 }));
  },
  laser() {
    tone(1250, 0.14, { type: "p25", gain: 0.022, slide: -420, filter: 4200 });
    noise(0.16, { gain: 0.04, freq: 3000, type: "bandpass", q: 1.4 });
  },
  /** Se le fue de la mano. */
  slip() {
    noise(0.14, { gain: 0.1, freq: 1100, sweep: -700, type: "bandpass", q: 1.2 });
    tone(392, 1.5, { type: "triangle", gain: 0.06, slide: -250, at: 0.06, attack: 0.02, echo: 0.55 });
  },
  /** La alarma de adentro: lejos y todo el tiempo. */
  siren() {
    tone(392, 0.9, { type: "p50", gain: 0.022, slide: 130, filter: 1300, attack: 0.08, echo: 0.4 });
    tone(330, 0.9, { type: "p50", gain: 0.018, slide: 110, at: 0.9, filter: 1100, echo: 0.4 });
  },
  launch() {
    noise(2.6, { gain: 0.34, freq: 320, sweep: -230, type: "lowpass", brown: true, attack: 0.02, echo: 0.3 });
    tone(58, 1.8, { type: "sine", gain: 0.18, slide: -22 });
    tone(880, 1.2, { type: "sawtooth", gain: 0.03, slide: -700, filter: 2400, echo: 0.3 });
  },
  // ---------- bajo tierra ----------
  /** La cápsula entra en una toma. */
  plug() {
    noise(0.05, { gain: 0.14, freq: 1500, type: "bandpass", q: 2 });
    tone(98, 0.6, { type: "sawtooth", gain: 0.05, slide: 98, filter: 700, attack: 0.04, echo: 0.3 });
    tone(chordTone(0, 4), 0.5, { type: "triangle", gain: 0.05, at: 0.1, echo: 0.5 });
  },
  /** Sube un escalón la carga. `k`, de 0 a 1. */
  surge(k: number) {
    tone(chordTone(Math.round(k * 5), 4), 0.24, { type: "triangle", gain: 0.05, echo: 0.45 });
    tone(110 + k * 130, 0.3, { type: "sawtooth", gain: 0.03, slide: 40, filter: 800 });
  },
  /** La bocina, lejos: viene uno. */
  horn() {
    for (const f of [277, 349]) tone(f, 1.1, { type: "p50", gain: 0.032, slide: 6, filter: 1200, attack: 0.05, echo: 0.55 });
    noise(1.9, { gain: 0.14, freq: 90, sweep: 130, type: "lowpass", brown: true, attack: 1.1 });
  },
  /** Pasa de largo. */
  express() {
    noise(1.5, { gain: 0.34, freq: 420, sweep: -260, type: "lowpass", brown: true, attack: 0.04, echo: 0.2 });
    noise(1.1, { gain: 0.08, freq: 2400, sweep: -1500, type: "bandpass", q: 0.8 });
    for (let i = 0; i < 8; i++) noise(0.05, { gain: 0.13, freq: vary(700, 200), type: "bandpass", q: 1.2, at: i * 0.11 });
  },
  /** Una junta de la vía, debajo del tren. */
  joint(speed: number) {
    for (const at of [0, 0.085]) { noise(0.05, { gain: 0.07 * speed, freq: 520, type: "bandpass", q: 1.4, at }); tone(74, 0.07, { type: "sine", gain: 0.07 * speed, slide: -20, at }); }
  },
  /** La crecida: un rugido de agua que se acerca. */
  surf() {
    noise(2.6, { gain: 0.24, freq: 180, sweep: 260, type: "lowpass", brown: true, attack: 0.5, echo: 0.3 });
    noise(2.2, { gain: 0.05, freq: 1400, sweep: -600, type: "bandpass", q: 0.5, attack: 0.6 });
  },
  /** Patas de chapa contra el cemento. */
  skitter() {
    for (let i = 0; i < 6; i++) noise(0.018, { gain: 0.06, freq: vary(3200, 500), type: "bandpass", q: 4, at: i * 0.045 });
  },
  /** La tuneladora toma envión. */
  grind() {
    tone(52, 1.2, { type: "sawtooth", gain: 0.08, slide: 74, filter: 460, attack: 0.1 });
    noise(1.2, { gain: 0.2, freq: 260, sweep: 520, type: "bandpass", q: 0.7, brown: true, attack: 0.2 });
  },
  // ---------- alrededor ----------
  blast(near: boolean) {
    noise(0.8, { gain: near ? 0.3 : 0.12, freq: 260, sweep: -200, type: "lowpass", brown: true, echo: 0.25 });
    noise(0.14, { gain: near ? 0.13 : 0.03, freq: 1300, type: "bandpass", q: 0.7 });
    if (near) tone(70, 0.35, { type: "sine", gain: 0.14, slide: -36 });
  },
  /** Bombas lejos, para que la guerra no se olvide. */
  farBoom() {
    noise(1.5, { gain: 0.07, freq: 130, sweep: -70, type: "lowpass", brown: true, attack: 0.06, echo: 0.5 });
  },
  ray() {
    tone(1700, 0.4, { type: "sawtooth", gain: 0.05, slide: -1500, filter: 3800, echo: 0.3 });
    noise(0.5, { gain: 0.2, freq: 900, sweep: -700, type: "bandpass", q: 0.6, echo: 0.3 });
  },
  wood() {
    noise(0.04, { gain: 0.1, freq: vary(900, 200), type: "bandpass", q: 2 });
  },
  crate() {
    for (let i = 0; i < 4; i++) noise(0.05, { gain: 0.1, freq: vary(1100, 400), type: "bandpass", q: 1.6, at: i * 0.03 });
    noise(0.16, { gain: 0.14, freq: 420, type: "lowpass", brown: true });
  },
  pick() {
    [0, 1, 3].forEach((i, k) => tone(chordTone(i, 5), 0.2, { type: k % 2 ? "p25" : "triangle", gain: k % 2 ? 0.028 : 0.05, at: k * 0.06, filter: 3600, echo: 0.4 }));
  },
  refuge() {
    [0, 1, 2, 3].forEach((i) => tone(chordTone(i, 4), 0.34, { type: i % 2 ? "p25" : "triangle", gain: i % 2 ? 0.03 : 0.055, at: i * 0.08, filter: 3200, echo: 0.45 }));
    noise(0.5, { gain: 0.05, freq: 700, sweep: 900, type: "bandpass", attack: 0.08 });
  },
  alarm() {
    for (const at of [0, 0.34]) tone(460, 0.28, { type: "p50", gain: 0.04, slide: 210, at, filter: 1900, echo: 0.3 });
  },
  clear() {
    [0, 2, 3].forEach((i, k) => tone(chordTone(i, 4), 0.3, { type: "p25", gain: 0.035, at: k * 0.09, filter: 3000, echo: 0.4 }));
  },
  lose() {
    tone(294, 0.3, { type: "p50", gain: 0.05, slide: -130, filter: 1700 });
    tone(196, 0.9, { type: "triangle", gain: 0.1, slide: -110, at: 0.16, echo: 0.45 });
    noise(0.7, { gain: 0.12, freq: 380, sweep: -280, type: "lowpass", at: 0.05, brown: true });
  },
  win() {
    [0, 1, 2, 3, 5].forEach((i, k) => tone(chordTone(i, 4), 0.5, { type: "p25", gain: 0.04, at: k * 0.12, filter: 3200, echo: 0.45 }));
    [0, 1, 2].forEach((i) => tone(chordTone(i, 3), 1.6, { type: "triangle", gain: 0.06, at: 0.4, attack: 0.08, echo: 0.3 }));
  },
  ui() {
    tone(660, 0.04, { type: "p50", gain: 0.025, filter: 3000 });
  },
  confirm() {
    tone(523, 0.06, { type: "p50", gain: 0.03, filter: 3000 });
    tone(784, 0.1, { type: "p50", gain: 0.03, at: 0.05, filter: 3000, echo: 0.2 });
  },
};
