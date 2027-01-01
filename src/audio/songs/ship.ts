import type { Song } from "@/audio/chipSong";
import { acid, asleep, claps, levelled, off8, siren } from "@/audio/instruments";

/** De Iluminary, elegidos por Hector (dic 2026): la canción de las cápsulas y Estampida, la del escape. */

const circB = "bb5:6 a5 g5:8 | a5:6 g5 f5:8 | d5:4 f5:4 bb5:8 | a5:4 c#6:4 e6:8 | d6:6 c6 bb5:8 | a5:4 d6:4 f6:8 | f6:4 d6:4 bb5:8 | c#6:4 e6:4 a5:8";
const circC = ".:4 a5:4 .:4 d6:4 | c6:8 a5:8 | g5:4 e5:4 c5:8 | d5:4 g5:4 b5:8";
const circChords = { a: "Dm | Dm | Bb | C", b: "Gm | Dm | Bb | A7 | Gm | Dm | Bb | A7", c: "Dm | F | C | G" };
const vatsB = asleep(72, ["a", "b", "c", "a2"], { a: { chords: "Dm | Dm | Bb | C", lead: "f5:4 d5:4 f5:4 a5:4 | g5:4 f5:4 d5:8 | d5:4 bb4:4 d5:4 f5:4 | e5:4 g5:4 c5:8" }, a2: { chords: "Dm | Gm | Bb | A7", lead: "f6:4 d6:4 a5:8 | bb5:4 g5:4 d5:8 | d6:4 bb5:4 f5:8 | e5:8 c#5:8" }, b: { chords: circChords.b, lead: circB }, c: { chords: circChords.c, lead: circC } });
export const capsulas = levelled(vatsB, 1.07, 0.86);

// Escape: techno duro, semicorcheas sin aire y sirenas que se deslizan.
const escapeB: Song = {
  bpm: 158, gain: 0.48, order: ["a", "a2", "b", "c", "a2", "b"], echoFeedback: 0.3, hall: 0.9, drumVolume: 0.44, drumsAt: 0,
  voices: {
    lead: { wave: "p25", volume: 0.16, env: "hold", echo: 0.25, wide: 5 },
    bass: { ...acid, volume: 0.24, dirt: 0.2, sweep: { from: 2600, to: 260, time: 0.06, q: 9 }, duck: 0.4, pattern: ". 1 1 1 . 1 1 8 . 1 1 1 . 1 8 5" },
    stab: { wave: "sawtooth", volume: 0.06, env: "pluck", octave: 4, wide: 16, pan: -0.25, duck: 0.4, hall: 0.3, pattern: "1 . . 1 . . 1 ." }, stabHigh: { wave: "sawtooth", volume: 0.05, env: "pluck", octave: 4, wide: 16, pan: 0.25, duck: 0.4, hall: 0.3, pattern: "5 . . 5 . . 5 ." },
    alarm: { ...siren, volume: 0.035, pattern: ">8:8 >5:8" },
  },
  drums: { K: "X...X...X...X...", p: claps, h: off8, z: "xxxxxxxxxxxxxxxx", s: "...............-" },
  sections: {
    a: { chords: "Dm | Dm | Bb | A7", lead: "d6 a5 f5 a5 d6 a5 e6 f6 | f6 d6 a5 d6 f6:4 e6 d6 | bb5 d6 f6 d6 bb5 d6 g6 f6 | e6 c#6 a5 c#6 e6:4 g6:4" },
    a2: { chords: "Dm | F | Bb | A7", lead: "f6 d6 a5 d6 f6 d6 g6 a6 | a6 f6 c6 f6 a6:4 g6 f6 | f6 d6 bb5 d6 f6 d6 bb6 a6 | g6 e6 c#6 e6 a6:4 e6:4" },
    b: { chords: "Gm | Dm | Eb | A7 | Gm | Dm | Eb | A7", lead: "bb5:4 d6:4 g6:6 f6 | f6 e6 d6:4 a5:8 | g5:4 bb5:4 eb6:8 | e6:4 c#6:4 a5:8 | g6:4 d6:4 bb5:4 d6:4 | a6:6 f6 d6:8 | bb5:4 eb6:4 g6:8 | a6:4 g6:4 e6:4 c#6:4" },
    c: { chords: "Dm | Eb | Dm | Eb | F | Gb | G | A7", open: "0.35>1", lead: ">a5:8 >d6:8 | >bb5:8 >eb6:8 | >a5:8 >f6:8 | >bb5:8 >g6:8 | >c6:4 >f6:4 >a6:8 | >db6:4 >gb6:4 >bb6:8 | >d6:4 >g6:4 >b6:8 | a6:8~ a6:8~", drums: { z: "xxxxxxxxxxxxxxxx", K: "................................................................x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx" } },
  },
};
export const escape = levelled(escapeB, 1.93, 0.77);
