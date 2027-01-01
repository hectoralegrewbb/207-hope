# 207 Hope

Shooter 2D lateral en pixel art, en el mundo de Iluminary, durante la guerra. Gary, del escuadrón 207, tiene una última misión: proteger la última cápsula.

Qué lleva la cápsula no se muestra ni se nombra hasta el final. Este repositorio es público: lo que adelante la historia no va acá.

## Probarlo

```bash
npm install
npm run dev        # http://localhost:8080
```

- `npm run build` deja la versión estática en `dist/`, y `npm run build:docs`, en `docs/` para GitHub Pages.
- `npm run probar` juega el nivel solo, sin dibujarlo, y dice si se puede terminar y dónde se cae más. `npm run probar -- 30 3`: treinta partidas desde el refugio 3.
- Atajos en la dirección: `?refugio=5` arranca desde ese refugio (el 5 es el jefe) y `?tactil` fuerza los botones del celular.

## Controles

| | Teclado | Joystick | Celular |
| --- | --- | --- | --- |
| Moverse y apuntar | Flechas o WASD | Palanca o cruz | Palanca, a la izquierda |
| Saltar | Espacio o Z | A | Flecha |
| Danger | X o J | X | Pistola (tira sola si hay uno en la línea; se apaga en Opciones) |
| Danger Pitfer | C o K | RB o RT | Rifle |
| Cambiar la bala | V, Q o L | LB o LT | Botón chico |
| Cargar o apoyar la cápsula | E o F | Y | Cápsula |
| Rodar | Shift | B | Abajo y salto |
| Pausa | Esc o P | Start | Arriba a la derecha |

Se dispara a los costados, para arriba y, solo en el aire, para abajo. Abajo y salto sobre una tabla: bajarse.

## Cómo se juega

- **La cápsula.** A cuestas da luz, cura a Gary de a poco y carga el rifle, y ella también se recupera; pero pesa: se corre menos, se salta menos y solo queda una mano libre, la de la Danger. Apoyada, Gary pelea suelto y con el rifle, pero los robots van por ella. De espaldas, los tiros le pegan a la cápsula.
- **Danger:** pistola, balas sin límite, poco daño.
- **Danger Pitfer:** rifle de doce cargas. Sin energía no anda: sale de la cápsula, de las celdas y de los robots que se rompen. La bala se adapta: **perforante** (atraviesa robots y escudos), **abierta** (barre de cerca) y **pulso** (los apaga un rato, baja escudos, suelta lo que llevan y corta los tiros).
- **Se pierde** si cae Gary, si se apaga la cápsula o si un cargador se la lleva. Se vuelve al último refugio.
- **El rosa lastima,** como en Iluminary: todo lo que va a hacer daño avisa en rosa.

| Robot | Qué hace | Cómo se le gana |
| --- | --- | --- |
| Guardia | Camina hasta tenerte a tiro y dispara derecho | Agacharse, saltar, rodar |
| Escudero | Lo mismo, atrás de una placa | Perforante, pulso, de atrás o de arriba |
| Vigía | Se pone arriba y tira para abajo | Tirar para arriba o saltar |
| Cargador | Engancha la cápsula apoyada y se la lleva | Romperlo antes de que salga de la pantalla |
| Mina | Corre y explota; es baja | Agacharse, o tirar para abajo en el aire |
| Máquina de guerra | Jefe: ráfaga, pisotón con onda y morteros | Al ojo, cuando lo abre |

## Código

TypeScript, Vite y Canvas 2D, con el núcleo de Iluminary: la misma paleta, la luz en bandas, la fuente, la pantalla y el sonido por código.

- `src/core/`: lo que no sabe de este juego. `input.ts` (teclado, joystick y táctil dicen lo mismo), `display.ts`, `lighting.ts`, `pixelArt.ts` (dibujos como matrices de letras, contorno y giro), `palette.ts` (**todo color sale de acá**), `font.ts`, `fx.ts` y `menu.ts`.
- `src/art/`: dibujos, sin reglas. `garyArt.ts` y `garyDraw.ts` (Gary por partes; los ojos no se ven nunca), `pod.ts` (la cápsula), `robotArt.ts`, `walkerArt.ts`, `warSky.ts`, `streetArt.ts`, `roomArt.ts`, `scenery.ts` (hornea el fondo por tramos) y `town/` (los edificios de Iluminary).
- `src/game/`: las reglas. `world.ts` (un paso del juego y quién lastima a quién), `gary.ts` (movimiento), `capsule.ts`, `arsenal.ts` (**los números de las armas**), `shots.ts`, `barrage.ts` (lo que cae del cielo), `items.ts`, `director.ts` (quién aparece y cuándo), `camera.ts`, `render.ts`, `hud.ts`, `touchPad.ts` y `game.ts` (pantallas y bucle). `world.ts` no dibuja la escena: por eso se puede probar sin navegador.
- `src/game/foes/`: un archivo por robot. Para sumar uno: su archivo, su nombre en `FoeKind` y su renglón en `index.ts`.
- `src/levels/`: los niveles son datos (`types.ts`). `avenue.ts` es el primero: calle, tablas, adornos, disparadores, emboscadas y refugios.
- `src/game/texts.ts`: **todo lo que se lee.** Por ahora son botones, consejos y avisos; los diálogos los escribe Hector.
- `src/audio/`: efectos en `sfx.ts`; en `songs/`, tres temas prestados de Iluminary hasta que estén los propios. Para usar un archivo, `FILES` en `music.ts`.
