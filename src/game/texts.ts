/**
 * Todo lo que se lee en el juego. Son solo botones, avisos y nombres: los diálogos y la historia los escribe Hector, y
 * van en STORY cuando estén.
 */

export const WORDS = {
  title: ["207", "HOPE"],
  menu: { play: "Jugar", resume: "Continuar", restart: "Empezar de nuevo", options: "Opciones", back: "Volver", keepOn: "Seguir", retry: "Volver al refugio", quit: "Salir al inicio", again: "Jugar de nuevo" },
  options: { music: "Música", sfx: "Efectos", shake: "Temblor", haptics: "Vibración", auto: "Pistola sola", on: "Sí", off: "No" },
  weapons: { pistol: "Danger", rifle: "Danger Pitfer", pierce: "Perforante", spread: "Abierta", pulse: "Pulso" },
  paused: "Pausa",
  loading: "Cargando",
  rotate: "Acostado se ve mejor",
};

/** Por qué se perdió. */
export const LOSSES = { gary: "Gary cayó", light: "La cápsula se apagó", stolen: "Se la llevaron" };

export const NOTICES = {
  ambush: "¡Emboscada!",
  bossIn: "Máquina de guerra",
  go: "¡Seguí!",
  stolen: "¡Se la llevan!",
  empty: "Sin energía",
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
  crouch: { keys: "Abajo: agacharte. Shift: rodar", touch: "Palanca abajo: agacharte. Abajo y salto: rodar" },
  carry: { keys: "E o F: cargar la cápsula", touch: "Botón de la cápsula: cargarla" },
  drop: { keys: "Encima te cura y carga el rifle, pero pesa. E: apoyarla", touch: "Encima te cura y carga el rifle, pero pesa. El mismo botón la apoya" },
  rifle: { keys: "C o K: Danger Pitfer. Pide las dos manos y energía. V o Q: otra bala", touch: "Danger Pitfer: pide las dos manos y energía. El botón chico cambia la bala" },
  hauler: { keys: "Si la apoyás, los cargadores vienen a llevársela", touch: "Si la apoyás, los cargadores vienen a llevársela" },
  shield: { keys: "El escudo frena la pistola. Saltalo, o probá otra bala", touch: "El escudo frena la pistola. Saltalo, o probá otra bala" },
  barrage: { keys: "Lo rosa avisa dónde va a caer. No te quedes quieto", touch: "Lo rosa avisa dónde va a caer. No te quedes quieto" },
  boss: { keys: "Pegale al ojo cuando lo abre. El pulso se lo abre a la fuerza", touch: "Pegale al ojo cuando lo abre. El pulso se lo abre a la fuerza" },
};

/** Al empezar: dónde y quién. */
export const CARD = { place: "La avenida", who: "Gary · Escuadrón 207" };

export const ENDING = { done: "Llegaron al subte", next: "Continuará", time: "Tiempo", robots: "Robots", hits: "Golpes a la cápsula" };
