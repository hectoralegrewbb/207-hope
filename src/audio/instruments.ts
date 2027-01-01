import type { Song, VoiceSpec } from "@/audio/chipSong";

/** Instrumentos y arreglos que comparten las canciones nuevas (songs/ y tapes/). */

/** Ajusta el volumen de la melodia y el del tema entero, medidos para que suenen parejos con el resto. */
export const levelled = (song: Song, lead: number, gain: number): Song => ({ ...song, mix: { ...song.mix, lead }, gain: Math.round((song.gain ?? 1) * gain * 1000) / 1000 });

export const claps = "....x.......x...";
export const off8 = "..x...x...x...x.";

// ---------- instrumentos ----------
export const synthPad = (degree: number, pan: number, volume: number, more: Partial<VoiceSpec> = {}): VoiceSpec => ({ wave: "sawtooth", volume, env: "pad", octave: 3, pan, gate: 1, filter: 1100, wide: 13, duck: 0.75, pattern: `${degree}:16`, ...more });
export const synthPads = (volume: number, more: Partial<VoiceSpec> = {}) => ({ padA: synthPad(1, -0.35, volume, more), padB: synthPad(3, 0.05, volume, more), padC: synthPad(5, 0.35, volume, more) });
export const glassPad = (degree: number, pan: number, volume: number, steps: number): VoiceSpec => ({ wave: "triangle", volume, env: "pad", octave: 4, pan, gate: 1, wide: 9, vibrato: 9, hall: 0.8, pattern: `${degree}:${steps}` });
export const glassPads = (volume: number, steps: number) => ({ padA: glassPad(1, -0.5, volume, steps), padB: glassPad(3, 0.1, volume, steps), padC: glassPad(5, 0.5, volume, steps) });
/** Campana de cristal: la voz del bosque. */
export const crystal: VoiceSpec = { wave: "sine", volume: 0.27, env: "bell", shape: { decay: 0.7, sustain: 0.05, release: 0.5 }, fm: { ratio: 3.5, depth: 1.5, decay: 0.16 }, echo: 0.4, hall: 0.85 };
export const acid: VoiceSpec = { wave: "sawtooth", volume: 0.2, env: "pluck", shape: { decay: 0.16, sustain: 0.35 }, octave: 2, unit: 1, sub: 0.7, gate: 0.8 };
export const heart: VoiceSpec = { wave: "triangle", volume: 0.26, env: "soft", octave: 2, pattern: "1:14 ." };

export const siren: VoiceSpec = { wave: "p50", volume: 0.05, env: "hold", octave: 5, filter: 1700, pan: 0.3, echo: 0.2, glide: 0.05 };
/** Las capsulas: la misma melodia, casi quieta, con el latido de los que duermen. */
export const asleep = (bpm: number, order: string[], sections: Song["sections"]): Song => ({
  bpm, gain: 0.55, order, echoFeedback: 0.5, hall: 1.7, drumVolume: 0.26, drumsAt: { k: 0, z: 2 },
  voices: {
    lead: { ...crystal, volume: 0.25, fm: { ratio: 2, depth: 1.1, decay: 0.2 } },
    hum: { wave: "p50", volume: 0.03, env: "pad", octave: 3, filter: 700, wide: 8, hall: 0.6, pattern: "5:8 3:8" },
    drip: { wave: "p12", volume: 0.03, env: "short", octave: 6, unit: 1, at: 1, pan: 0.5, echo: 0.7, pattern: ".:5 8 .:6 5 .:3" },
    bass: heart, ...glassPads(0.05, 16),
  },
  drums: { k: "x..-............", z: "........-......." },
  sections,
});
