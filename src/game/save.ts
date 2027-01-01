/** La partida: hasta qué refugio se llegó y las opciones. Si el navegador no deja guardar, se juega igual. */

export type Save = { refuge: number; music: boolean; sfx: boolean; shake: boolean; haptics: boolean; /** Con el dedo: la pistola tira sola si hay un robot en la línea. */ auto: boolean };
const KEY = "207-hope";
const FRESH: Save = { refuge: -1, music: true, sfx: true, shake: true, haptics: true, auto: true };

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
