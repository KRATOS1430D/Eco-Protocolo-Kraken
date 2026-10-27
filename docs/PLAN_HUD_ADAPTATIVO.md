# Plan: HUD adaptativo movil/PC, vuelta a portada y mando

Documento de trabajo. Nace del encargo de continuacion (2026-10-26): recorte del
HUD en telefono, deteccion de modo, boton Auto/Movil/PC, vuelta a la portada y
estudio de mando. **No se ha implementado nada de este documento todavia.**

---

## 1. Diagnostico del recorte (evidencia)

Medido en Chrome de escritorio con `index.html?debug=1` cargado en iframes de
tamano CSS exacto. El iframe reproduce las media queries y el `innerWidth` que ve
el juego, pero **no** reproduce touch real, notch ni barra de Chrome. Eso queda
NO VERIFICADO hasta que el usuario lo pruebe en el telefono.

| Caso | Medicion |
|---|---|
| 412x915 | HUD 386x161.4 en (8,8); score 85.1 de alto, campaña 85.1, estado 68.4 |
| 412x915 | `boss-hud` en y=132..179.6: **solapa 37.6 px** con el HUD (termina en 169.4) |
| 412x915 | FOCO 74x62 en (14,837); EVADIR 74x62 en (324,837); AUDIO/PAUSA en (200,859) abajo al centro |
| 412x915 | 4 buffs: 189.5x56 en (12,847): **solapa FOCO** y queda pegado a EVADIR |
| 912x670 | HUD 762x97.4 en 3 columnas (layout de PC); `hud-corner` arriba a la derecha |
| 912x670 | FOCO 82x68 y EVADIR 82x68 visibles en un PC sin touch (`pointer:coarse=false`, `hover:none=false`, `maxTouchPoints=0`) |
| 915x412 | `landing-copy` empieza en y=-32.4 y mide 476.7: portada recortada arriba y abajo |
| 412x915 | Hint 206x38.4 en (103,786.8): dos lineas de texto y sin temporizador |

Causas concretas:

1. **No existe modo movil/PC.** Solo hay `touchUI()` en `interface.js:147` para
   el onboarding y `'ontouchstart' in window` para el hint en
   `interface.js:2230`. El HUD se reorganiza por ancho (`max-width:700px` y
   `max-width:860px`), no por tipo de entrada. Un telefono en horizontal
   (912x670) recibe el HUD de PC.
2. **El HUD movil es una pila de tres filas.** A 412 px mide 161.4 px y el
   `boss-hud` arranca en 132 px: se pisan.
3. **Los controles no respetan modo ni safe-area.** `showHUD()` hace visibles
   FOCO/EVADIR siempre, tambien en PC. No hay ni un `env(safe-area-inset-*)` en
   `css/` ni en `js/`, aunque el viewport lleva `viewport-fit=cover`.
4. **Los buffs crecen sin limite** y en vertical caen sobre el boton FOCO.
5. **El canvas no escala el HUD.** `NK.canvas.resize` usa `innerWidth/innerHeight`
   y dimensiona el backing store por DPR (`core.js:2115-2123`). El recorte de
   juego viene del mundo a 1.5x con camara, no de un zoom de CSS. El HUD es DOM
   fijo encima.
6. **Barra del navegador:** solo hay `resize` (`interface.js:3536`); no hay
   `visualViewport` ni `dvh`. Al ocultarse la barra de Chrome, `innerHeight`
   cambia y el canvas se redimensiona de golpe. Riesgo real, no medido en telefono.

---

## 2. Fase 2 - Plan de implementacion

### 2.1 Deteccion de modo (Auto / Movil / PC)

- Nuevo modulo pequeno `NK.layout` en `js/interface.js` (junto a `touchUI`) con
  una funcion pura `detect({ coarse, hoverNone, touchPoints }) -> 'touch'|'pc'`.
- Regla Auto: `touch = hoverNone && (coarse || touchPoints > 0)`.
  - Telefono: coarse + hover none -> `touch`.
  - PC: fine + hover -> `pc`.
  - Portatil tactil: fine + hover + maxTouchPoints>0 -> `pc` (la entrada
    primaria es raton/teclado).
  - Tablet con teclado: coarse + hover none -> `touch` (teclado sigue
    funcionando; el modo se puede cambiar a mano).
- Aplicar `document.documentElement.dataset.uiMode = 'touch'|'pc'`.
  CSS nuevo: `html[data-ui-mode="touch"] ...`. Las media queries de ancho se
  conservan para menus/paneles; el HUD deja de depender solo del ancho.
- Escuchar cambios de `(pointer: coarse)` y `(hover: none)` con
  `matchMedia(...).addEventListener('change')`, ademas de `resize` y
  `orientationchange`, para re-evaluar Auto al rotar o al conectar raton.
- Ajuste manual en Ajustes: `Auto / Movil / PC`, guardado como
  `settings.uiMode` (`'auto'|'touch'|'pc'`). No se renombra ninguna clave.
  `core.js` lo sanea al cargar (`auto` por defecto) sin subir version: el
  `settings` ya se fusiona con los valores por defecto.
- Durante una partida, un cambio automatico de modo no debe reflowar a media
  partida: se aplica al salir de la partida o con el selector manual. Asi se
  evita que el HUD cambie de tamano mientras el jugador esquiva.

### 2.2 HUD compacto (objetivo <= 90 px)

Estructura en modo touch:

- Fila 1: PUNTOS grande (28-32 px) + nodo/dificultad y barra de amenaza.
  Ciclo y tiempo en 7 px debajo del marcador; SELLO como chip absoluto arriba a
  la derecha de la tarjeta de puntos.
- Fila 2 (26-28 px): vidas, escudo, chatarra, graze y multiplicador en una sola
  linea. Se aplana el DOM existente con `display:contents` en `.status-bottom`;
  no se duplican valores ni se crea un segundo HUD.
- MEMORIA ECO y la etiqueta de FOCO se ocultan en touch (siguen en PC). El
  estado de FOCO se lee en el boton redondo.
- `boss-hud` pasa a `top: calc(safe-top + 92px)` en touch para no pisar el HUD.
- Variante `@media (max-height:520px)` dentro de touch para horizontal de
  telefono: reduce tipografias y deja el HUD en ~74-78 px.

Criterio de aceptacion: en 412x915 y 912x670 (forzando touch) el HUD mide <=90
px, el `boss-hud` no solapa y ninguna tarjeta desborda el ancho.

### 2.3 Controles, safe-area y hint

- FOCO y EVADIR: circulos de 64x64 en las esquinas inferiores, con
  `left/right/bottom: calc(env(safe-area-inset-*) + 12px)`. En touch no muestran
  "MAYUS" ni "ESPACIO x2".
- AUDIO y PAUSA: 44x32 arriba a la derecha, dentro de safe-area. El HUD reserva
  una columna derecha para que no se pisen (`right` del HUD ~104 px en touch).
- En PC se ocultan los botones tactiles y se muestra una leyenda de teclas
  (`MAYUS / SHIFT - FOCO`, `ESPACIO x2 - EVADIR`) en una linea, sin botones
  grandes. Es el unico cambio visual de PC.
- Hint de una linea: "Arrastra para moverte", visible al empezar en touch,
  se apaga a los 6 s o al primer `touchMove`. No se muestra en PC. Temporizador
  con token para que no lo reviva un `showHUD` posterior.
- Safe-area tambien en `hud-corner`, `boss-hud`, `buffs`, `toast-stack` y
  `onboarding-hint`.
- `visualViewport` + `orientationchange`: reaplicar layout y `NK.canvas.resize`
  con debounce. Paneles con `100dvh` en vez de `100vh` donde corresponda.
- Limite conocido: el canvas sigue dibujando bajo el notch y la barra de gestos.
  El piloto se limita a 68/26 px (`core.js:2128-2130`), sin inset. Ajustar eso
  toca el campo de juego; se deja para una decision aparte.

### 2.4 Buffs y toasts

- Maximo 2 chips + chip `+N` en touch, en una sola fila. El chip `+N` lleva
  `title`/`aria-label` con los buffs ocultos. Los chips largos recortan con
  ellipsis y muestran el nombre completo en el atributo.
- En movil, buffs en la franja inferior por encima de los botones (no en la
  esquina de FOCO). En PC se conserva la fila inferior izquierda.
- Toasts en movil arriba, debajo del HUD, con ancho maximo 92vw y safe-area. En
  PC se quedan abajo a la derecha, ya sin el boton EVADIR debajo.

### 2.5 Orden de commits (uno por paso)

1. `M2g-1`: `NK.layout`, clase de modo y HUD compacto. Medicion de cajas.
2. `M2g-2`: controles redondos, safe-area, hint con temporizador y
   visualViewport. Medicion.
3. `M2g-3`: buffs 2 + `+N`, toasts y no solape con controles. Medicion con 6
   buffs y 3 toasts.
4. `M2g-4`: selector Auto/Movil/PC persistente, leyenda de teclas en PC y
   paneles con `dvh`. Medicion en PC y en telefono simulado.
5. `M2g-5`: Fase 3 (portada, confirmacion, limpieza, mando/teclado/tactil).
6. `M2g-6`: registro en `docs/SESIONES.md` y verificacion final.

Cada commit: `node --check` de los JS tocados, `node tools/qa-touch-screen.js`,
`node tools/qa-touch-reach.js` y tabla de cajas en 412x915 / 912x670 / 915x412.
Se anade `tools/qa-layout.js` para probar la deteccion pura y el recorte a 2
buffs sin navegador.

---

## 3. Camara antigua en PC y zona muerta en movil (evaluacion)

La idea es **viable**, pero con una condicion: la camara debe seguir a la
**ultima entrada real**, no al layout. Si se ata al layout, un portatil tactil en
modo PC que use el dedo vuelve al fallo que motivo `NK.camera`.

- PC con teclado/raton: camara antigua (centro entre piloto y jefe, suavizada)
  encuadra mejor al jefe y evita la flecha la mayor parte del tiempo.
- Movil: `NK.camera` con zona muerta, que da seguimiento 1:1 al dedo.
- Hibridos:
  - Portatil tactil: Auto lo clasifica PC (puntero primario fino). Si el jugador
    toca la pantalla, la camara puede pasar a zona muerta al detectar
    `pointerType === 'touch'`, pero el HUD no deberia cambiar a media partida.
    Alternativa recomendada: aviso "Toque detectado; puedes cambiar a Movil en
    Ajustes" y que el jugador decida.
  - Tablet con teclado: Auto lo clasifica touch. El teclado funciona, pero la
    camara de zona muerta deja al jefe fuera mas a menudo; el selector manual
    "PC" resuelve el caso.
  - Convertible: al girar o separar el teclado, `pointer`/`hover` pueden cambiar.
    Re-evaluar solo fuera de partida evita reflows y saltos de camara.
- Al cambiar de camara en caliente hay que reiniciar `camInit` o interpolar,
  porque la camara antigua y la de zona muerta tienen targets distintos.
- La camara antigua puede devolver movimiento de fondo con el jefe; si molesta,
  se puede reducir el suavizado o respetar "Reducir movimiento".

Conclusion: se puede hacer, pero como paso aparte despues del HUD, con pruebas
de encuadre y sin mezclarlo con el layout. No se implementa en esta fase.

**Decision (2026-10-26):** el usuario descarta A/B y elige el **mapa completo**
(opcion A de la tabla): `NK.WORLD_SCALE = 1`, mundo = pantalla, camara fija en 0.
Implementado y verificado en el commit "camara: mapa completo"; la dificultad
en telefono queda pendiente de su prueba. Si se quiere volver atras, basta
subir `WORLD_SCALE` (la camara y `NK.visibleWidth()` siguen en el codigo).

---

## 4. Fase 3 - Volver a la portada (investigacion y plan)

### 4.1 Como esta hoy

- La portada es `#landing-screen` en `index.html:41-61`; los logros se pintan
  con `refreshAchievementCover()` (`interface.js:920`) y `drawGenomeCover()`.
- Al arrancar se llama `openMenu('jugar')` (`interface.js:3670`), pero la
  portada no se oculta: queda encima del overlay. `startRun()` la oculta
  (`interface.js:3305`).
- No existe `showLanding` ni `returnToLanding`. `openMenu()` solo muestra el
  Hangar y no toca la portada.
- `director.startRun()` reinicia casi todo el estado de la incursion
  (`director.js:23-160`), asi que una partida nueva no arrastra la anterior.
- Guardado: logros, records, chatarra y ajustes se persisten durante la partida;
  no hay guardado de la partida en curso. Volver a la portada pierde la
  incursion, no el progreso meta.
- Timers/listeners: el bucle `requestAnimationFrame` es unico y sigue vivo; los
  toasts/banners usan `setTimeout` propios; el audio de combate/jefe tiene que
  volver a `portada`.

### 4.2 Plan

- Funcion `returnToLanding()` en `interface.js`:
  1. `state.mode = 'menu'`, `state.focusTouch = false`, `state.dodgeTap = false`,
     `lastSpaceTap = -Infinity`, `state.keys = Object.create(null)`.
  2. `hideOnboardingHint()`, `ui.showHUD(false)`, `hideBossBar()`,
     `hideBossIntro()`, `hideThreat(false)`, limpiar toasts/buffs/banner y
     cancelar la animacion de score.
  3. `overlay.hidden = true`, `landing.hidden = false`,
     `refreshAchievementCover()` y `drawGenomeCover()`.
  4. `NK.audio.focusMusic(false)` y `NK.audio.musicScene('portada')`.
  5. No borrar ni reescribir `NK.save`; los logros y ajustes ya persistidos se
     conservan.
- Boton "Volver a la portada" en la pausa y en Ajustes, con confirmacion en el
  mismo panel: "Se perdera la partida actual" + "Volver a la portada" /
  "Seguir jugando". Nada de `window.confirm`: en Android con mando el dialogo
  nativo no se maneja bien.
- Teclado: Enter activa el boton enfocado; Escape cancela la confirmacion (no
  reanuda la partida por accidente).
- Mando: extender la navegacion de menu a cualquier overlay (`state.mode !==
  'playing'` y overlay visible), no solo `menu`; A confirma, B cancela/atras,
  Start sigue siendo pausa/reanudar.
- Prueba: iniciar partida, pausar, cancelar confirmacion (sigue en pausa),
  confirmar (portada visible, HUD oculto, audio de portada), empezar otra
  partida (score 0, sin enemigos residuales) y comprobar que logros/ajustes
  siguen. Consola limpia.
- Limite: si el jugador vuelve a la portada en mitad de una incursion, no se
  actualiza el record de esa incursion. Es coherente con "se perdera la
  partida actual"; se avisa en la confirmacion.

---

## 5. Fase 4 - Mando (solo estudio)

### 5.1 Lo que ya hay

- `NK.input.movement()` (`core.js:2071-2100`) suma teclado, `state.gamepad` y
  touch. El mando se mueve con ejes y D-pad; el vector se normaliza, asi que la
  velocidad es fija, no analogica.
- `mapGamepad()` (`interface.js:3541-3548`): deadzone **por eje** de 0.22;
  A (0) o RB (5) disparan; B (1) o LB (4) dan FOCO.
- **Evasion con mando:** `B` (1) activa `state.dodgeTap` (dash); `state.dodgeTap` ya se activa con `B`. No requiere doble pulsacion.
- `updateGamepad()` (`interface.js:3576-3611`) navega con D-pad solo en
  `state.mode === 'menu'`; A activa el control enfocado; B vuelve al Hangar;
  Start pausa/reanuda. En pausa, ajustes, ruta y resultados no hay navegacion.
- `gamepadconnected` / `gamepaddisconnected` existen, pero al desconectar solo
  se limpia el estado: **no se pausa la partida**.
- No hay icono ni indicador de mando conectado.

### 5.2 Plan propuesto (sin implementar)

- Mapeo: stick/D-pad mover; A o RT disparar; B o RB evadir; X o LB FOCO;
  Start pausa. Mantener compatibilidad con A/RB de disparo si no choca.
- Deadzone radial 0.15-0.2 (`atan2`, magnitud); direccion normalizada, velocidad
  fija. Si se quiere matiz analogico, aplicarlo solo al movimiento, nunca a la
  evasion.
- Evasion por flanco de B/RB con `state.dodgeTap = true`; respeta el cooldown
  existente. No doble pulsacion.
- Navegacion de menus en todos los overlays, foco visible (`:focus-visible`) y
  A/B/Start con confirmacion/cancelacion.
- `gamepadconnected`: toast "MANDO CONECTADO", clase `gamepad-connected` e
  iconos/leyenda solo entonces. `gamepaddisconnected`: si se juega, pausar y
  avisar; al reconectar, no reanudar solo.
- Indicador de mando en el HUD solo si `state.gamepad.connected`; en touch no
  cambia el layout.
- Pruebas: mapeo puro con `ui.mapGamepad`, navegacion con un gamepad falso
  inyectado en `navigator.getGamepads`, y prueba real en PC y Android Bluetooth.
  Android y `file://` quedan NO VERIFICADOS hasta que el usuario los pruebe.

---

## 6. Decisiones que necesitan OK

1. HUD movil: ocultar MEMORIA ECO y la etiqueta de FOCO, y dejar SELLO como chip
   pequeno. Es lo que permite bajar de 161 a <=90 px.
2. En PC: ocultar los botones tactiles y mostrar solo la leyenda de teclas.
3. Safe-area del campo de juego: el canvas sigue bajo el notch; ajustar el
   limite del piloto toca juego. Se puede dejar para otro paso.
4. Camara antigua en PC: se hara como paso aparte, atada a la ultima entrada,
   no al layout.
