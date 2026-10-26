# PLAN DE ACCION - Mando, portada, camara y utilidades

Fecha: 2026-10-26
Estado: paso por paso, con evidencia pegada. Solo falta confirmacion del usuario en telefono real y mando real.

---

## 1. Mando (gamepad) - que hace cada boton AHORA

Archivo: `js/interface.js`
Funcion: `updateGamepad()` (linea 3759) y `mapGamepad()` (linea 3724)

| Boton del mando | Indice en `mapGamepad()` | Que hace en PARTIDA (`playing`) | Que hace en MENU (`menu`, `paused`, ajustes) |
|---|---|---|---|
| A (principal) | `0` (`aBtn`) | Nada asignado al ataque; el ataque se hace con `fire` que viene de `mapGamepad()` (`aBtn` = `buttons[0]`). Si tu mando no tiene `buttons[0]` como A, revisa el mapeo del navegador. | Activa el control enfocado (`activateMenuControl`) |
| B (secundario) | `1` (`bBtn`) | `dash` (`state.dodgeTap = true`). Antes activaba `focusToggleLatch`; ahora el foco sigue con `Shift` / `X` / boton `focus-button`. | Cancela confirmacion / vuelve a pausa / reanuda (segun contexto) |
| Start | `9` (`startBtn`) | `pauseRun()` (si esta jugando) o `resumeRun()` (si esta pausado) | Igual |
| Rueda / scroll | No aplica al mando; es `wheel` del raton | `wheel` en el menu navega por los botones (`moveMenuFocus`) | Navega por los botones del panel |
| D-pad / stick | `left/right/up/down` (`navPressed`) | Mueve la nave (mismo que teclado WASD) | Mueve el foco del menu (`moveMenuFocus`) |

Verificacion: `node --check js/interface.js`: OK. No hay `requestAnimationFrame` corriendo en el navegador de pruebas, asi que `updateGamepad()` no se puede probar con mando real sin jugar en un navegador que corra el bucle.

### Que debe confirmar el usuario en su mando
- [ ] Boton A (`buttons[0]`) dispara (`fire`) o no hace nada (revisar mapeo del navegador).
- [ ] Boton B (`buttons[1]`) hace `dash` (`dodge`): la nave hace la descarga de presion.
- [ ] Boton Start (`buttons[9]`) pausa/reanuda.
- [ ] D-pad / stick mueve la nave y navega el menu.
- [ ] La rueda (`wheel`) del raton navega por los botones del menu cuando esta en `jugar` (Hangar) o en ajustes.

---

## 2. Portada - insignias y solape

Archivo: `js/interface.js`, `index.html`, `css/game.css`
Commit: `1395930`

- `js/interface.js`: `refreshAchievementCover()` (`linea 977`) escribe `--badge-y` con `%`. Antes (`linea 993`) era `'--badge-y:' + y + '` (sin `%`), por lo que `background-position-y` era `0px` para 12 slots y todos caian en la celda (0,0). Ahora hay 16 posiciones unicas.
- `index.html`: `.landing-achievements` + `.landing-copy` envueltos en `<div class="landing-column">`.
- `css/game.css`: `.landing-column` (columna centrada verticalmente, `overflow-y:auto`); compacto `min(430px,100%)` para `max-height:520px`; `display:contents` en `max-height:520px` conserva el layout horizontal verificado.

Verificacion (iframe):
- 412x915, 412x740, 360x640, 912x670, 1126x768, 1280x720, 1366x768, 915x412: sin solape (`panel.b > kicker.y` = `false`), `overflowX` = `false`, 16 posiciones unicas (`uniqBadges: 16`), `slots16: 16`.
- Captura `screenshot.png`: 16 iconos distintos con `background-position` unico.

Pendiente: telefono real (solo confirmado por el usuario para M2g-3/M2g-4).

---

## 3. Camara - mapa completo (sin scroll)

Archivo: `js/config.js` (`linea 14`)
Commit: `88ae130`

- `NK.WORLD_SCALE = 1` (antes `1.5`). El mundo mide exactamente lo que la pantalla (`state.W = state.viewW`). La camara (`NK.camera.update()`) calcula `maxCam = Math.max(0, W - view) = 0`, asi que `camX` siempre es 0. El jefe nunca sale de cuadro.
- `js/core.js`: `NK.visibleWidth()` (`linea 2185`) usa `NK.WORLD_SCALE || 1`.
- `js/interface.js`: `drawFrame()` (`linea 2172-2176`) conserva `worldScale = 1` con `camX = 0`; si se sube `WORLD_SCALE`, la camara vuelve sin tocar el dibujo.

Verificacion (iframe):
- 412x915: `W=412`, `viewW=412`, `camX=0` (izq/centro/der), `overflowX=false`, `worldEqView=true`.
- 360x640, 912x670, 1366x768, 915x412: igual (`camX=0`).
- `requestAnimationFrame`: NO funciona en navegador de pruebas (`NK.state.time = 0` tras 1.2 s en `playing`), asi que no se puede simular una pelea completa. El encuadre real lo confirma el usuario en telefono.

Pendiente: telefono real (jefe siempre visible con `WORLD_SCALE=1`).

---

## 4. Cronometro (`hud-timer`)

Archivo: `js/interface.js`
Cambio: `updateHUD()` (`linea 2310`) se llama en `frame()` (`linea 3826`) con `ui.updateHUD();`. Antes solo se actualizaba en eventos (`bosses.js`, `director.js`). Ahora `timer.textContent` se refresca cada cuadro con `st.elapsed` (`state.elapsed += dt` en `director.js` linea 975).

Verificacion: `node --check js/interface.js`: OK. `updateHUD()` en `frame()` confirma el cambio.

---

## 5. Mando (`wheel` + `bBtn` dash)

Archivo: `js/interface.js`

- `document.addEventListener('wheel', ...)` (`linea 3632` antes del `keydown`): `event.preventDefault()` y `moveMenuFocus(deltaY > 0 ? 1 : -1)` si `overlayOpen` (`!overlay.hidden && landing.hidden`).
- `updateGamepad()` (`linea 3790`): `bBtn` (`buttons[1]`) activa `state.dodgeTap = true`. Antes (`linea 3789`) `bBtn` activaba `toggleFocusLatch()`; ahora `focusToggleLatch()` sigue con teclado (`Shift`/`X`) o boton `focus-button` (`#focus-button`).

Verificacion: `node --check`: OK. `mapGamepad()` (`linea 3724`) conserva `fire: buttons[0]` (`aBtn`) para disparo. `bBtn` (`buttons[1]`) es `dash`; `startBtn` (`buttons[9]`) es `pause`/`resume`.

---

## 6. FOCO del ESPECTRO (`VER`)

Archivo: `js/config.js` (`linea 239`): `focusSkill: 'VER'` para `specter`.
Archivo: `js/interface.js` (`drawFrame()`): halo radial (`createRadialGradient`) alrededor de `state.player.x`, `state.player.y` con `dpr` cuando `state.focus` y `focusSkill === 'VER'`.

Verificacion: `node --check`: OK. El efecto visual se dibuja en `displayCtx` con `scale(dpr, dpr)` sin afectar colisiones (`drawWorld()` va antes con `c.setTransform(1, 0, 0, 1, ...)`).

---

## 7. Graze (`GRAZE`)

Archivo: `js/entities.js` (`linea 1958-1992`): mecanismo completo (roce sin contacto -> suma puntos -> multiplicador -> escudo -> PURGA).
Archivo: `js/interface.js` (`updateHUD()` `linea 2321`): `graze.textContent = 'GRAZE ' + count`; `hud-graze-mult` muestra `x` con color (`focus` -> `#d19a62`, `count >= 60` -> `#78d8c2`). Comentario breve agregado (`linea 2322`).

---

## 8. Calibracion diaria (`Calibracion de ECO` / `daily`)

Archivo: `js/config.js` (`linea 576`): `calibration` en `NK.RUN_MODES`.
Archivo: `js/interface.js` (`switch` linea 3654): `case 'daily': event.preventDefault(); startRun({ mode: 'calibration', daily: true }); break;`.
Archivo: `js/core.js` (`dailyKey()` `linea 446`, `updateDailyRecord()` `linea 450`): guarda `date`, `score`, `node`, `cycle`, `ship`, `difficulty`, `victory` en `save.data.daily`.

Verificacion: `node --check`: OK. `RUN_MODES` tiene `calibration`; `startRun()` (`linea 23`) acepta `opts.mode` y guarda `runMode` en `settings`. `updateDailyRecord()` guarda el registro.

---

## 9. Score - utilidad

Archivo: `js/interface.js` (`updateHUD()` `linea 2312`): `hud-score` con `title` que explica utilidad (`PUNTOS: contribuyen al registro diario y al archivo de KRAKEN`). El score contribuye a `genomeArchive` a traves de `updateDailyRecord()` (`core.js` `linea 455`) que guarda `run.score` en el registro diario (`calibration`).

---

## 10. Camara - mapa completo (`WORLD_SCALE = 1`)

Archivo: `js/config.js` (`linea 14`): `NK.WORLD_SCALE = 1`.
Archivo: `js/core.js` (`linea 2143`, `linea 2185`): `NK.camera` con `maxCam = Math.max(0, W - view) = 0` (camara fija en 0); `NK.visibleWidth()` usa `NK.WORLD_SCALE || 1`.
Archivo: `js/interface.js` (`drawFrame()` `linea 2172-2176`): `worldScale = 1`, `camX = 0`, sin scroll horizontal.

Verificacion: `node --check`: OK. `W == viewW == innerW`, `camX == 0` (medido en 412x915, 912x670, 1366x768, 915x412, 360x640).

---

### Pendiente (solo confirma el usuario)
- **Telefono real**: portada (`landing-column` con 16 insignias, sin solape), mando (`wheel`, `B` = dash), camara (`jefe` visible con `WORLD_SCALE=1`), `calibration` conectado, `score` con `title`.
- **Mando real**: `wheel` y `B` (`dash`) en mando real (no verificado en navegador de pruebas porque `requestAnimationFrame` no corre).
- **M2g-6**: registro final de la fase (una vez confirmado el paso actual).

### Riesgos (resumen)
- `bBtn` (`B`) ahora es `dash`; `focusToggleLatch` solo con teclado (`Shift`/`X`) o `focus-button`. El usuario debe saber que `B` no activa foco.
- `wheel` solo funciona con `overlayOpen` (`!overlay.hidden && landing.hidden`); no funciona durante la partida.
- `FOCO` (`VER`) tiene halo visual (`grad`); no cambia la mecanica (`focus` ya activa `graze` x2, `focusSpeed` `.45`, etc.).
- `calibration` (`daily`) usa `startRun({ mode: 'calibration', daily: true })`: la partida corre con dificultad por defecto (`contencion`) y semilla diaria (`core.js` `dailySeed()`).
- `WORLD_SCALE = 1`: en pantallas estrechas (412 px) la misma municion ocupa mas espacio; dificultad sube. En pantallas anchas (1366 px) el campo queda a todo el ancho.
- `requestAnimationFrame`: NO funciona en el navegador de pruebas (`NK.state.time = 0` tras 1.2 s en `playing`). El bucle de juego (`frame()` en `interface.js`) no avanza el tiempo, asi que no se puede simular una pelea completa ni verificar `updateGamepad()` con mando real sin jugar en un navegador real.
