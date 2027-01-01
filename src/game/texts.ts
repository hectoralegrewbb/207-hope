import type { RifleMode } from "@/game/arsenal";

/** Todo lo que se lee en el juego. Son botones, avisos y nombres; los diálogos los escribe Hector y van en STORY. */

export const WORDS = {
  title: ["207", "HOPE"],
  who: "Gary · Escuadrón 207",
  level: "Nivel",
  menu: { play: "Jugar", resume: "Continuar", levels: "Niveles", options: "Opciones", back: "Volver", keepOn: "Seguir", retry: "Volver al refugio", restart: "Empezar el nivel", quit: "Salir al inicio", again: "Jugar de nuevo", next: "Siguiente", start: "Empezar" },
  /** Un nivel que todavía no está hecho. */
  missing: "Falta",
  options: { music: "Música", sfx: "Efectos", shake: "Temblor", haptics: "Vibración", auto: "Pistola sola", moves: "Moverse con", on: "Sí", off: "No" },
  /** Los controles de moverse, a elección. */
  moves: { stick: "Palanca", cross: "Botones" },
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
  bossIn: "",
  go: "¡Seguí!",
  stolen: "¡Se la llevan!",
  empty: "Sin balas",
  leash: "No la dejes sola",
  refuge: "Refugio",
  rescued: "A salvo",
  beacon: "Una menos",
  free: "¡Zona libre!",
  retreat: "¡Al subte!",
  alarm: "¡A la salida!",
  flood: "¡Subí!",
  spotted: "¡Te vieron!",
  lure: "¡Por acá!",
};

export const BOSSES: Record<string, string> = { walker: "Máquina de guerra", keeper: "El custodio", borer: "La tuneladora" };

/** Consejos: con teclas y con el dedo. Se muestran una vez, en el lugar donde hacen falta. */
export const TIPS: Record<string, { keys: string; touch: string }> = {
  first: { keys: "X o J: Danger. Arriba: tirás para arriba. Abajo, en el aire: para abajo", touch: "A la izquierda te movés: en Opciones elegís palanca o botones. La Danger tira sola si hay uno en la línea" },
  aim: { keys: "Arriba y un costado: tirás en diagonal. En el aire, también para abajo", touch: "Arriba y un costado: tirás en diagonal. En el aire, también para abajo" },
  beacon: { keys: "Las balizas llaman robots. Rompelas todas para liberar la zona", touch: "Las balizas llaman robots. Rompelas todas para liberar la zona" },
  mate: { keys: "E o F: levantar a un compañero. Vuelve a pelear y te pasa balas", touch: "Botón de la mano: levantar a un compañero. Vuelve a pelear y te pasa balas" },
  water: { keys: "Saltá los huecos. Si te caés, el agua golpea", touch: "Saltá los huecos. Si te caés, el agua golpea" },
  climb: { keys: "Está arriba de la torre: subí por las plataformas", touch: "Está arriba de la torre: subí por las plataformas" },
  dome: { keys: "Esta tiene campana: pegale cuando llama, o con la perforante", touch: "Esta tiene campana: pegale cuando llama, o con la perforante" },
  jump: { keys: "Espacio o Z: saltar. Mantené para saltar más", touch: "Flecha: saltar. Mantené para saltar más" },
  dodge: { keys: "Shift o L: rodar entre los tiros. Abajo: agacharte y que pasen por arriba", touch: "Flechas dobles: rodar entre los tiros. Abajo: agacharte y que pasen por arriba" },
  drop: { keys: "Encima te cura, pero pesa: corrés y saltás menos. E: apoyarla", touch: "Encima te cura, pero pesa: corrés y saltás menos. Su botón la apoya" },
  rifle: { keys: "C o K: Danger Pitfer. Las balas salen de los robots, hasta 100", touch: "Danger Pitfer: las balas salen de los robots, hasta 100" },
  core: { keys: "Algunos sueltan su núcleo: la bala del rifle cambia", touch: "Algunos sueltan su núcleo: la bala del rifle cambia" },
  mine: { keys: "Las minas van bajas: agachate para darles, o saltalas", touch: "Las minas van bajas: agachate para darles, o saltalas" },
  hauler: { keys: "Si la apoyás, los cargadores vienen a llevársela", touch: "Si la apoyás, los cargadores vienen a llevársela" },
  shield: { keys: "El escudo frena la pistola. Saltalo, o atravesalo con la perforante", touch: "El escudo frena la pistola. Saltalo, o atravesalo con la perforante" },
  barrage: { keys: "Lo rosa avisa dónde va a caer. No te quedes quieto", touch: "Lo rosa avisa dónde va a caer. No te quedes quieto" },
  press: { keys: "Las prensas avisan en rosa. Pasá cuando suben", touch: "Las prensas avisan en rosa. Pasá cuando suben" },
  laser: { keys: "Esperá a que se apague. Rodando también lo cruzás", touch: "Esperá a que se apague. Rodando también lo cruzás" },
  console: { keys: "E o F: usar la consola", touch: "Botón de la mano: usar la consola" },
  keeper: { keys: "Cuando cae queda clavado, con el ojo abierto: ahí. El rayo se cruza rodando", touch: "Cuando cae queda clavado, con el ojo abierto: ahí. El rayo se cruza rodando" },
  socket: { keys: "E o F, al lado de la toma: apoyarla. La cápsula da energía", touch: "Al lado de la toma, el botón de la cápsula la conecta: da energía" },
  train: { keys: "Cuando suena la bocina, metete en un nicho: el de la luz verde", touch: "Cuando suena la bocina, metete en un nicho: el de la luz verde" },
  crawler: { keys: "Los del techo se sueltan y saltan. Agachado te pasan por arriba", touch: "Los del techo se sueltan y saltan. Agachado te pasan por arriba" },
  ride: { keys: "La toma está adelante. Con la cápsula puesta, el tren anda", touch: "La toma está adelante. Con la cápsula puesta, el tren anda" },
  adrift: { keys: "Se la lleva la corriente. Seguí la luz", touch: "Se la lleva la corriente. Seguí la luz" },
  hunter: { keys: "Abajo: taparla con el cuerpo. Así el reflector no la ve", touch: "Abajo: taparla con el cuerpo. Así el reflector no la ve" },
  foul: { keys: "El agua con espuma rosa está contaminada. Los robots la cruzan; vos no", touch: "El agua con espuma rosa está contaminada. Los robots la cruzan; vos no" },
  drain: { keys: "Esta toma abre el desagüe", touch: "Esta toma abre el desagüe" },
  base: { keys: "E o F: dejarla en la base del fondo", touch: "En la base del fondo, el botón de la cápsula la deja" },
  shell: { keys: "Hay otra, vacía, con una lámpara. Que sigan esa luz", touch: "Hay otra, vacía, con una lámpara. Que sigan esa luz" },
  take: { keys: "E o F: cargarla", touch: "El botón de la cápsula la carga" },
  boss: { keys: "Pegale al ojo cuando lo abre. Los tiros, agachado; la onda, de un salto", touch: "Pegale al ojo cuando lo abre. Los tiros, agachado; la onda, de un salto" },
};

/** El resumen al terminar un nivel. */
export const SUMMARY = {
  free: "Zona libre", escaped: "Salió de la nave", next: "Continuará",
  /** Cómo terminó cada uno de los que no liberan una zona. */
  done: { avenida: "Llegaron al subte", subte: "Fin del recorrido", cloacas: "Salió a la calle" } as Record<string, string>,
  mission: "Próxima misión",
  /** Después de la misión, si el nivel que sigue todavía no está. */
  pending: "Falta hacerla. Lo que viene después ya se juega",
  end: "Fin",
  time: "Tiempo", robots: "Robots", hits: "Golpes a la cápsula", helped: "Levantados", squad: "Escuadrón 207",
};

/** La historia. Provisorio: son las palabras con las que Hector contó la misión, hasta que escriba los diálogos. */
export const STORY = {
  mission: ["Hay algo que puede ayudarnos a superar la oscuridad.", "Está en una de las naves enemigas.", "Hay que rescatarlo."],
  /** La última escena. Los renglones son los de la memoria 7 de Iluminary. */
  last: { years: "Cien inviernos después", ten: "Diez...", lit: "¡Diez prende!", alone: "Te dejaron solo.", next: "Continúa en Iluminary" },
};
