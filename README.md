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
| Rodar | Shift, L, V o Q | B, LB o LT | Flechas dobles |
| Danger | X o J | X | Pistola (tira sola si hay uno en la línea; se apaga en Opciones) |
| Danger Pitfer | C o K | RB o RT | Rifle |
| Cargar o apoyar la cápsula | E o F | Y | Cápsula |
| Pausa | Esc o P | Start | Arriba a la derecha |

Se dispara a los costados, para arriba y, solo en el aire, para abajo. Abajo es agacharse; abajo y salto sobre una tabla, bajarse.

## Cómo se juega

- **Esquivar.** Mientras rueda, a Gary le pasan los tiros; en el aire puede rodar una vez por salto. Agachado, los tiros derechos le pasan por arriba. Con la cápsula a cuestas también salta, se agacha y esquiva, con una zancada más corta.
- **La cápsula.** A cuestas da luz, cura a Gary de a poco y ella también se recupera; pero pesa, y solo queda una mano libre, la de la Danger. Apoyada, Gary pelea suelto y con el rifle, pero los robots van por ella. A cuestas recibe los tiros que vienen de atrás.
- **Danger:** pistola, balas sin límite, poco daño.
- **Danger Pitfer:** rifle de hasta 100 balas, que se juntan de los robots rotos y de las cajas. Con la cápsula a cuestas se carga solo, pero apenas hasta 20.
- **La bala se adapta.** Algunos robots, al romperse, sueltan su núcleo: el que se levanta cambia la bala del rifle. Lo suelta el primero de cada tipo y después uno de cada tres.
- **Se pierde** si cae Gary, si se apaga la cápsula o si un cargador se la lleva. Se vuelve al último refugio, con la bala que tenía puesta ahí.
- **El rosa lastima,** como en Iluminary: todo lo que va a hacer daño avisa en rosa.

| Bala | De quién sale | Gasta | Qué hace |
| --- | --- | --- | --- |
| Ráfaga | Es la de siempre | 1 | Rápida y pareja |
| Abierta | Guardia | 4 | Siete balas juntas, de cerca |
| Perforante | Escudero | 3 | Atraviesa robots y escudos |
| Guiada | Vigía | 2 | Busca sola al más cercano |
| Explosiva | Mina | 6 | Estalla donde pega; a Gary y a la cápsula no les hace nada |
| Pulso | Cargador | 5 | Los apaga un rato, baja escudos, suelta lo que llevan y corta sus tiros |

| Robot | Qué hace | Cómo se le gana |
| --- | --- | --- |
| Guardia | Camina hasta tenerte a tiro, junta una bola rosa y la larga derecho | Agacharse, saltar, rodar |
| Escudero | Lo mismo, de a dos y atrás de una placa | Perforante, explosiva, pulso, de atrás o de arriba |
| Vigía | Se pone arriba y tira para abajo | Tirar para arriba o correrse |
| Cargador | Engancha la cápsula apoyada y se la lleva | Romperlo antes de que salga de la pantalla |
| Mina | Corre y explota; es baja | Agacharse para darle, saltarla o alejarse |
| Máquina de guerra | Jefe: tiros derechos, pisotón con onda y morteros | Al ojo, cuando lo abre |

## Código

TypeScript, Vite y Canvas 2D, con el núcleo de Iluminary: la misma paleta, la luz en bandas, la fuente, la pantalla y el sonido por código.

- `src/core/`: lo que no sabe de este juego. `input.ts` (teclado, joystick y táctil dicen lo mismo), `display.ts`, `lighting.ts`, `pixelArt.ts` (dibujos como matrices de letras, contorno y giro), `palette.ts` (**todo color sale de acá**), `font.ts`, `fx.ts`, `menu.ts` y `clay.ts` (figuras hechas con volúmenes, que se sombrean enteras y sin contorno).
- `src/art/gary/`: Gary. `rig.ts` (el esqueleto), `clips.ts` (**las poses de cada movimiento**), `actor.ts` (elige qué está haciendo y pasa de una pose a otra), `body.ts` (ropa, casco y cabeza; los ojos no se ven nunca), `weapons.ts` y `view.ts`.
- `src/art/`: el resto de los dibujos, sin reglas. `boom.ts` (explosiones), `pod.ts` (la cápsula), `robotArt.ts`, `walkerArt.ts`, `warSky.ts`, `streetArt.ts`, `roomArt.ts`, `scenery.ts` (hornea el fondo por tramos) y `town/` (los edificios de Iluminary).
- `src/game/`: las reglas. `world.ts` (un paso del juego), `combat.ts` (disparar y quién lastima a quién), `gary.ts` (**movimiento y salto**), `capsule.ts`, `arsenal.ts` (**las armas, las balas y qué suelta cada robot**), `shots.ts`, `items.ts` (lo que se levanta), `barrage.ts` (lo que cae del cielo), `director.ts` (quién aparece y cuándo), `camera.ts`, `render.ts`, `hud.ts`, `touchPad.ts` y `game.ts` (pantallas y bucle). `world.ts` no dibuja la escena: por eso se puede probar sin navegador.
- `src/game/foes/`: un archivo por robot. Para sumar uno: su archivo, su nombre en `FoeKind` y su renglón en `index.ts`.
- `src/levels/`: los niveles son datos (`types.ts`). `avenue.ts` es el primero: calle, tablas, adornos, disparadores, emboscadas y refugios.
- `src/game/texts.ts`: **todo lo que se lee.** Por ahora son botones, consejos y avisos; los diálogos los escribe Hector.
- `src/audio/`: efectos en `sfx.ts`; en `songs/`, tres temas prestados de Iluminary hasta que estén los propios. Para usar un archivo, `FILES` en `music.ts`.
