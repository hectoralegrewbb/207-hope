# 207 Hope

Shooter 2D lateral en pixel art, en el mundo de Iluminary, durante la guerra. Gary, del escuadrón 207, tiene una última misión: proteger la última cápsula.

**Jugarlo:** https://hectoralegrewbb.github.io/207-hope/

Qué lleva la cápsula no se muestra ni se nombra hasta el final. Este repositorio es público: lo que adelante la historia no va acá.

## Probarlo

```bash
npm install
npm run dev        # http://localhost:8080
```

- `npm run build` deja la versión estática en `dist/`, y `npm run build:docs`, en `docs/`. La página sale de la rama `gh-pages`, que es una copia de `docs/`.
- `npm run probar` juega todos los niveles solo, sin dibujarlos, y dice si se pueden terminar y dónde se cae más. `npm run probar -- 30 2`: treinta partidas del nivel 2. `npm run probar -- 30 5 3`: del nivel 5, desde el refugio 3.
- Atajos en la dirección: `?nivel=3` arranca en ese nivel, `?nivel=3&refugio=2` desde ese refugio (en los niveles con balizas, con esa cantidad ya rotas) y `?tactil` fuerza los botones del celular.

## Controles

| | Teclado | Joystick | Celular |
| --- | --- | --- | --- |
| Moverse y apuntar | Flechas o WASD | Palanca o cruz | A la izquierda: palanca o botones, se elige en Opciones |
| Saltar | Espacio o Z | A | Flecha |
| Rodar | Shift, L, V o Q | B, LB o LT | Flechas dobles |
| Danger | X o J | X | Pistola (tira sola si hay uno en la línea; se apaga en Opciones) |
| Danger Pitfer | C o K | RB o RT | Rifle |
| Levantar a un compañero, usar una consola, cargar o apoyar la cápsula | E o F | Y | Mano, o cápsula |
| Pausa | Esc o P | Start | Arriba a la derecha |

Se dispara a los costados, para arriba y, solo en el aire, para abajo. Arriba y un costado tira en diagonal, a 45°; en el aire, abajo y un costado, también. Abajo es agacharse; abajo y salto sobre una tabla, bajarse.

## Niveles

| | | Qué tiene |
| --- | --- | --- |
| 1 | El barrio | La pelea ya empezó. Tres balizas en línea; acá se aprende lo básico |
| 2 | El puente | Está a pedazos y abajo hay agua. Bombardeo, escuderos y una baliza arriba de la torre |
| 3 | La plaza | Tres balizas en cualquier orden, dos con campana |
| 4 | La nave | Montacargas, cintas, prensas, láseres y consolas. Ahí está lo que fueron a buscar. Jefe: el custodio |
| 5 | La avenida | Con la cápsula a cuestas, hasta el subte. Jefe: máquina de guerra |
| 6 | El subte | Túneles a oscuras, trenes que no paran, tomas de energía y un viaje en tren. Jefe: la tuneladora |
| 7 | Las cloacas | La corriente se lleva la cápsula y hay que seguir la luz. Cazadores con reflector, agua contaminada, un desagüe y una crecida |
| 8 | La fábrica | Una planta abandonada, a oscuras y sin hacer ruido, hasta el cuarto del fondo |

Desde el inicio se puede entrar a cualquiera: es para probar mientras se arma.

## Cómo se juega

- **Liberar una zona.** Las naves clavan balizas y por ellas bajan los robots. Al romper una, vuelven los faroles de ese tramo, sube la bandera del 207 y queda como refugio. Con la última, la zona queda libre. Las que tienen campana solo se abren cuando llaman; la perforante les entra siempre.
- **El escuadrón.** Unos siguen a Gary y otros cuidan un lugar. Pelean solos, pegan poco y los robots también les tiran. Si uno cae, se lo levanta con la mano: vuelve a pelear y pasa diez balas.
- **Las máquinas de la nave.** Las prensas avisan y aplastan a todos, también a los robots. Los láseres se prenden y se apagan; rodando se cruzan igual. Las cintas arrastran. Si te caés en un hueco, volvés golpeado.
- **Bajo tierra.** No anda nada, hasta que pasa la cápsula: las luces se prenden cerca de ella, y algunos robots que parecían muertos también. Apoyada en una toma da energía: abre una compuerta o hace andar un tren, mientras hay que defenderla. Cuando suena la bocina pasa un tren: en los nichos no toca.
- **El agua.** La que tiene espuma rosa está contaminada: a Gary lo lastima, a los robots no. Un desagüe con su toma la baja. Y cuando crece, hay que subir.
- **Los reflectores.** Si la luz de un cazador agarra a Gary o a la cápsula, persigue y llama a otros. Agachado, Gary la tapa con el cuerpo y no los ve.
- **Esquivar.** Mientras rueda, a Gary le pasan los tiros; en el aire puede rodar una vez por salto. Agachado, los tiros derechos le pasan por arriba. Con la cápsula a cuestas también salta, se agacha y esquiva, con una zancada más corta.
- **La cápsula.** A cuestas da luz, cura a Gary de a poco y ella también se recupera; pero pesa: corre y salta menos, y recibe los tiros que vienen de atrás. Con ella encima se tira igual, con las dos armas, y no se suelta sola: la apoya solo su botón. Apoyada, Gary pelea suelto, pero los robots van por ella.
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
| Escudero | Lo mismo, de a dos y atrás de una placa | Perforante, explosiva, pulso, de atrás, o saltando y en diagonal por arriba del escudo |
| Vigía | Se pone arriba y tira para abajo | Tirar en diagonal o para arriba, o correrse |
| Baliza | No tira: llama robots del cielo | Darle hasta que se rompe; las minas también la lastiman |
| Cargador | Engancha la cápsula apoyada y se la lleva | Romperlo antes de que salga de la pantalla |
| Cazador | Va y viene con un reflector; si te ve, tira abanicos y trae más | Agacharse cuando pasa la luz, o tirarle en diagonal |
| Mina | Corre y explota; es baja | Agacharse para darle, saltarla o alejarse |
| Torreta | Cuelga del techo, sigue con la mira y tira cuando la línea se queda quieta | Tirar en diagonal o para arriba, o moverse cuando fija |
| Apagado | Un guardia sentado contra la pared, que se despierta con la cápsula cerca | Darle antes de que se pare |
| Rastrero | Espera pegado al techo, se suelta y salta a la altura del pecho | Agacharse: pasa por arriba, y agachado se le da |
| El custodio | Jefe: cae con las garras, barre con un rayo, tira abanicos y llama a otros | Cuando queda clavado, al ojo. El rayo se cruza rodando |
| Máquina de guerra | Jefe: tiros derechos, pisotón con onda y morteros | Al ojo, cuando lo abre |
| La tuneladora | Jefe: tandas bajas y altas, y embestidas que se comen el tren | Después de embestir queda con el ojo abierto |

## Código

TypeScript, Vite y Canvas 2D, con el núcleo de Iluminary: la misma paleta, la luz en bandas, la fuente, la pantalla y el sonido por código.

- `src/core/`: lo que no sabe de este juego. `input.ts` (teclado, joystick y táctil dicen lo mismo), `display.ts`, `lighting.ts`, `pixelArt.ts` (dibujos como matrices de letras, contorno y giro), `palette.ts` (**todo color sale de acá**), `font.ts`, `fx.ts`, `menu.ts` y `clay.ts` (figuras hechas con volúmenes, que se sombrean enteras y sin contorno).
- `src/art/gary/`: Gary. `rig.ts` (el esqueleto), `clips.ts` (**las poses de cada movimiento**), `actor.ts` (elige qué está haciendo y pasa de una pose a otra), `body.ts` (ropa y cabeza; los ojos no se ven nunca), `weapons.ts` y `view.ts`. El mismo cuerpo, con otra ropa, viste a los demás: `src/art/soldier.ts`.
- `src/art/`: el resto de los dibujos, sin reglas. `warSky.ts` (el cielo y cuánto día queda), `farWar.ts` (los que pelean atrás), `skyline.ts`, `scenery.ts` (hornea el fondo por tramos), `streetArt.ts`, `cityArt.ts`, `bridgeArt.ts`, `roomArt.ts`, `town/` (los edificios de Iluminary), `boom.ts` (explosiones), `beaconArt.ts`, `robotArt.ts`, `walkerArt.ts`, `keeperArt.ts` y `pod.ts` (la cápsula). De la nave: `hullArt.ts` (paredes, piso y luces), `shipArt.ts` (lo suelto), `machineArt.ts` (lo que se mueve) y `altitude.ts` (lo que se ve desde arriba). En `under/`, lo de abajo: los fondos sin cielo, el subte, los trenes, las cloacas, el agua y las tomas.
- `src/game/`: las reglas.
  - `world.ts` (un paso del juego), `combat.ts` (disparar y quién lastima a quién), `gary.ts` (**movimiento y salto**), `arsenal.ts` (**las armas, las balas y qué suelta cada robot**), `shots.ts`, `items.ts`, `director.ts` (quién aparece y cuándo), `barrage.ts` (lo que cae del cielo) y `camera.ts` (**cuánto se mueve la cámara peleando y caminando**).
  - `front.ts` (balizas y faroles), `mates.ts` (**cómo pelean los compañeros**), `capsule.ts` y `pack.ts` (la cápsula y Gary), `fall.ts` (el final del nivel 3).
  - `machines/` (cintas, prensas, láseres, compuertas, consolas y tomas), `wake.ts` (las luces que se prenden con la cápsula), `trains.ts` (los trenes que pasan), `water.ts` (el canal, lo contaminado y la crecida), `ride.ts` (el que se maneja), `lift.ts` (el montacargas), `vigil.ts` (lo que solo pasa en el último nivel) y `farewells/` (lo que le pasa al escuadrón en la nave, un archivo por cada uno).
  - `render.ts`, `frontView.ts`, `shipView.ts`, `underView.ts`, `hud.ts`, `touchPad.ts` (**los botones del celular**) y `screens.ts` dibujan; `game.ts` une todo: pantallas, niveles y bucle. `world.ts` no dibuja la escena: por eso se puede probar sin navegador.
- `src/game/foes/`: un archivo por robot. Para sumar uno: su archivo, su nombre en `RobotKind` y su renglón en `index.ts`.
- `src/levels/`: los niveles son datos (`types.ts`). Se arman con las piezas de `yard.ts` y el orden está en `index.ts`. Para sumar uno: su archivo y su renglón ahí.
- `src/scenes/`: lo que se mira y no se juega. Cada nivel dice en `after` cuál va después.
- `src/game/texts.ts`: **todo lo que se lee.** Los diálogos los escribe Hector y van en `STORY`; los que hay ahora son provisorios.
- `src/audio/`: efectos en `sfx.ts`; en `songs/`, tres temas prestados de Iluminary hasta que estén los propios. Para usar un archivo, `FILES` en `music.ts`.
