import { getEngine, onEngine, setBus, unlockEngine } from "@/audio/engine";
import { createMusic } from "@/audio/music";
import { sfx } from "@/audio/sfx";
import type { SongId } from "@/audio/songs";
import { setChordSource } from "@/audio/synth";

/** Lo único del sonido que conoce el juego: los efectos por su nombre, y qué música va en cada momento. */

type Sfx = typeof sfx;
/** Entre dos iguales, para que una ráfaga no se convierta en ruido. */
const REST: Partial<Record<keyof Sfx, number>> = { ricochet: 0.07, hitMetal: 0.04, glass: 0.12, mote: 0.05, charge: 0.12, blast: 0.08, wood: 0.05, squad: 0.05, fallen: 0.1, lamp: 0.04, laser: 0.08, gate: 0.2, skitter: 0.1, joint: 0.2 };

export type Mood = {
  song: SongId;
  /** 0 lo básico, 1 segunda voz, 2 todo. */
  level: 0 | 1 | 2;
  /** 1 abierta, 0 como detrás de una puerta. */
  open: number;
};

export type GameAudio = Sfx & {
  unlock: () => void;
  sleep: (hidden: boolean) => void;
  setMusic: (on: boolean) => void;
  setSfx: (on: boolean) => void;
  mood: (m: Mood) => void;
  /** Baja la música un momento. */
  duck: (amount: number, seconds: number) => void;
};

export function createAudio(): GameAudio {
  const music = createMusic();
  setChordSource(() => music.chord());
  let musicOn = true;
  let sfxOn = true;
  const apply = () => {
    setBus("music", musicOn);
    setBus("sfx", sfxOn);
  };
  onEngine(() => {
    apply();
    music.restart();
  });
  const last = new Map<string, number>();
  const effects = Object.fromEntries((Object.keys(sfx) as (keyof Sfx)[]).map((name) => [name, (...args: unknown[]) => {
    const e = getEngine();
    if (!e || !sfxOn || e.ctx.state !== "running") return;
    const now = e.ctx.currentTime;
    if (now - (last.get(name) ?? -9) < (REST[name] ?? 0)) return;
    last.set(name, now);
    (sfx[name] as (...a: unknown[]) => void)(...args);
  }])) as Sfx;

  return {
    ...effects,
    unlock: () => void unlockEngine(),
    sleep(hidden) {
      const e = getEngine();
      if (!e) return;
      if (hidden) void e.ctx.suspend();
      else void e.ctx.resume();
      music.pause(hidden);
    },
    setMusic(on) {
      musicOn = on;
      apply();
    },
    setSfx(on) {
      sfxOn = on;
      apply();
    },
    mood(m) {
      music.play(m.song);
      music.setLevel(m.level);
      music.setOpenness(m.open);
    },
    duck: (amount, seconds) => music.duck(amount, seconds),
  };
}

/** Un sonido mudo, para probar el juego sin navegador. */
export const silentAudio = (): GameAudio => new Proxy({}, { get: () => () => undefined }) as GameAudio;
