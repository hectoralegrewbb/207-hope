import type { RifleMode } from "@/game/arsenal";

/**
 * Todo lo que se lee en el juego. Son solo botones, avisos y nombres: los diálogos y la historia los escribe Hector, y
 * van en STORY cuando estén.
 */

export const WORDS = {
  title: ["207", "HOPE"],
  menu: { play: "Jugar", resume: "Continuar", restart: "Empezar de nuevo", options: "Opciones", back: "Volver", keepOn: "Seguir", retry: "Volver al refugio", quit: "Salir al inicio", again: "Jugar de nuevo" },
  options: { music: "Música", sfx: "Efectos", shake: "Temblor", haptics: "Vibración", auto: "Pistola sola", on: "Sí", off: "No" },
  weapons: { pistol: "Danger", rifle: "Danger Pitfer" },
  paused: "Pausa",
  loading: "Cargando",
  rotate: "Acostado se ve mejor",
};

/** Las balas del rifle: cómo se llama cada una y qué hace. */
export const ROUNDS: Record<RifleMode, { name: string; does: string }> = {
  burst: { name: "Ráfaga", does: "Rápida y pareja" },
  pierce: { name: "Perforante", does: "Atraviesa robots y escudos" },
  spread: { name: "Abierta", does: "Siete de una, bien de cerca" },
  seek: { name: "Guiada", does: "Busca sola al más cercano" },
  blast: { name: "Explosiva", does: "Estalla donde pega" },
  pulse: { name: "Pulso", does: "Los apaga y corta sus tiros" },
};

/** Por qué se perdió. */
export const LOSSES = { gary: "Gary cayó", light: "La cápsula se apagó", stolen: "Se la llevaron" };

export const NOTICES = {
  ambush: "¡Emboscada!",
  bossIn: "Máquina de guerra",
  go: "¡Seguí!",
  stolen: "¡Se la llevan!",
  empty: "Sin balas",
  leash: "No la dejes sola",
  refuge: "Refugio",
  rescued: "A salvo",
};

export const BOSSES: Record<string, string> = { walker: "Máquina de guerra" };

/** Consejos: con teclas y con el dedo. Se muestran una vez, en el lugar donde hacen falta. */
export const TIPS: Record<string, { keys: string; touch: string }> = {
  move: { keys: "Flechas o WASD: moverte", touch: "Arrastrá el dedo a la izquierda para moverte" },
  jump: { keys: "Espacio o Z: saltar. Mantené para saltar más", touch: "Flecha: saltar. Mantené para saltar más" },
  shoot: { keys: "X o J: Danger. Arriba: tirás para arriba. Abajo, en el aire: para abajo", touch: "La Danger tira sola si hay uno en la línea. Palanca arriba o, en el aire, abajo" },
  dodge: { keys: "Shift o L: rodar entre los tiros. Abajo: agacharte y que pasen por arriba", touch: "Flechas dobles: rodar entre los tiros. Palanca abajo: agacharte y que pasen por arriba" },
  carry: { keys: "E o F: cargar la cápsula", touch: "Botón de la cápsula: cargarla" },
  drop: { keys: "Encima te cura, pero pesa. E: apoyarla para pelear", touch: "Encima te cura, pero pesa. El mismo botón la apoya para pelear" },
  rifle: { keys: "C o K: Danger Pitfer. Las balas salen de los robots, hasta 100", touch: "Danger Pitfer: las balas salen de los robots, hasta 100" },
  core: { keys: "Algunos sueltan su núcleo: la bala del rifle cambia", touch: "Algunos sueltan su núcleo: la bala del rifle cambia" },
  hands: { keys: "El rifle pide las dos manos: si la llevás encima, la apoya", touch: "El rifle pide las dos manos: si la llevás encima, la apoya" },
  mine: { keys: "Las minas van bajas: agachate para darles, o saltalas", touch: "Las minas van bajas: agachate para darles, o saltalas" },
  hauler: { keys: "Si la apoyás, los cargadores vienen a llevársela", touch: "Si la apoyás, los cargadores vienen a llevársela" },
  shield: { keys: "El escudo frena la pistola. Saltalo, o atravesalo con la perforante", touch: "El escudo frena la pistola. Saltalo, o atravesalo con la perforante" },
  barrage: { keys: "Lo rosa avisa dónde va a caer. No te quedes quieto", touch: "Lo rosa avisa dónde va a caer. No te quedes quieto" },
  boss: { keys: "Pegale al ojo cuando lo abre. Los tiros, agachado; la onda, de un salto", touch: "Pegale al ojo cuando lo abre. Los tiros, agachado; la onda, de un salto" },
};

/** Al empezar: dónde y quién. */
export const CARD = { place: "La avenida", who: "Gary · Escuadrón 207" };

export const ENDING = { done: "Llegaron al subte", next: "Continuará", time: "Tiempo", robots: "Robots", hits: "Golpes a la cápsula" };
