import type { Moves } from "@/game/touchPad";
import { FROM_START, type Progress } from "@/game/world";

/** La partida: en qué nivel se quedó, desde dónde sigue y las opciones. Si el navegador no deja guardar, se juega igual. */

export type Save = { /** El número de nivel en la campaña, o -1. */ level: number; progress: Progress; music: boolean; sfx: boolean; shake: boolean; haptics: boolean; /** Con el dedo: la pistola tira sola si hay un robot en la línea. */ auto: boolean; /** Con el dedo: con qué se mueve. */ moves: Moves };
const KEY = "207-hope";
const FRESH: Save = { level: -1, progress: FROM_START, music: true, sfx: true, shake: true, haptics: true, auto: true, moves: "stick" };

export function loadSave(): Save {
  try {
    return { ...FRESH, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Save>) };
  } catch {
    return { ...FRESH };
  }
}

export function storeSave(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // modo privado o sin lugar: no pasa nada
  }
}
