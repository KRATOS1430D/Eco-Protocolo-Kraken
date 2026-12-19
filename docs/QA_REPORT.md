# QA Report - Eco · Protocolo Kraken

> **Archivo histórico.** Este cuaderno contiene resultados y checkboxes de fases antiguas; no representa el estado actual ni debe usarse como criterio vigente. Para la última pasada automatizada registrada, consulta [`SESIONES.md`](SESIONES.md); para una pasada nueva, ejecuta los comandos de [`README.md`](../README.md). Conservamos las entradas originales como historial y evidencia de decisiones.

Este archivo conserva la memoria de pruebas de las primeras fases. No reemplaza al harness y sus resultados antiguos no son evidencia de la versión actual.

## Registro de la pasada actual

```text
FASE: 5 - Accesibilidad y mando (casi cerrada; bugs de runtime detectados)
FECHA: 2026-10-23
MODELO: opencode/beam-free (implementacion) + opencode/deepseek-v4.1-flash-free (revision)
MERGE: cambios locales en la carpeta original; sin commit
HARNESS: 49 OK - 0 fallos - 0 avisos (incluye checks de Fase 3/4 y Fase 5)
NODE --CHECK: js/config.js, js/rng.js, js/entities.js, js/director.js, js/core.js, js/interface.js OK (6/6)
CONSOLA: favicon 404 esperado; avisos de AudioContext sin gesto; sin excepciones de juego
BUILD: Eco_Protocolo_Kraken.html regenerado; sin recursos externos
PROYECTO/: sincronizado; hashes raiz = proyecto/js/ (7/7)
NOTAS: Fase 3: cues final-repair/breach/echo/discharge; capas de audio por dano (partBroken, halfHealth, nave <35%); Silencio de 12 s en fase 3 del Leviatan con latido y restauracion; sala de escucha. Fase 4: seed diaria, URL seed/nave/dificultad/modo, record diario separado, boton diario y "Copiar enlace". QA manual de ambas fases reportada por el agente anterior. Fase 5 parcial: buses musicGain/sfxGain, sliders, settings migrados, reduceMotion sobre shake y pausa al perder foco; aun no cumple los criterios de Fase 5.
RIESGOS: campana completa con seeds (424242, 1, 999999) pendiente. Fase 5 casi cerrada, con bugs de runtime: `NK.input.isFiring()` usa `state` no definido; con autoFire=true lanza ReferenceError y rompe el update. El gamepad pisa `state.keys` cada frame (si esta conectado, el teclado deja de mover/disparar) y no permite iniciar partida ni navegar menus. El boton tactil de FOCO sigue siendo hold aunque focusToggle este activo. `reduceMotion` solo anula shake; `state.flash` no se renderiza. Modo asistido sin contrato. Audio 0/0.5/1 y toggles persistidos siguen OK.
SIGUIENTE PASO: corregir auto-fire (`NK.state.mode`), integrar gamepad sin pisar teclado y con inicio/menus, hacer toggle el FOCO tactil y anadir tests de auto-fire/gamepad; despues cerrar Fase 5 y preparar Fase 6.
```

## Plantilla por fase

```text
FASE:
FECHA:
MODELO:
COMMIT / DIFF:
SEEDS PROBADAS:
HARNESS: OK / FALLOS / AVISOS
NODE --CHECK:
CONSOLA DEL NAVEGADOR:
BUILD AUTONOMO:
PROYECTO/ SINCRONIZADO:
NOTAS:
RIESGOS:
SIGUIENTE PASO:
```

## Linea base

```text
FASE: 0 - Calibracion base
FECHA: 2026-10-23 (antes de Fase 1)
MODELO: opencode/deepseek-v4.1-flash-free
COMMIT / DIFF: sin commit; cambios locales
SEEDS PROBADAS: pendiente (424242, 1, 999999)
HARNESS: 19 OK - 0 fallos - 0 avisos
NODE --CHECK: js/config.js OK
CONSOLA DEL NAVEGADOR: favicon 404 esperado
BUILD AUTONOMO: Eco_Protocolo_Kraken.html regenerado
PROYECTO/ SINCRONIZADO: si
NOTAS: rescate 160 y Cero x3.00; linea base previa a la Fase 1.
RIESGOS: campana completa pendiente.
SIGUIENTE PASO: Fase 1 - Lectura cruzada.
```

### Medicion por Nodo

| Nodo | Tiempo | Muertes | Causa | Chatarra | Ruta | Vida/Escudo final |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |
| 6 | | | | | | |
| 7 | | | | | | |
| 8 | | | | | | |
| 9 | | | | | | |
| 10 | | | | | | |

### Decisiones de calibracion

- Coste de rescate: `NK.RESCUE_COST = 160`
  - Codigo: `js/config.js`.
  - Docs: `README.md`, `docs/DECISIONES_EXPANSION.md`, `docs/TRANSICION_OTRO_AGENTE.txt`, `docs/PLAN_RUTA.md`.
  - Razon: `docs/PLAN_HUD_MUSICA_MAPA.md` identifica el rescate de 1000 como parte de la dificultad demasiado blanda; 160 es la correccion documentada.
  - Test: `tools/qa-campaign.html`, bloque "Balance: documentacion vs codigo".
- Multiplicador de Cero: `3.00`
  - Codigo: `js/config.js`.
  - Docs: `README.md`, `docs/DECISIONES_EXPANSION.md`, `docs/TRANSICION_OTRO_AGENTE.txt`, `docs/PLAN_REBALANCE_Y_DIFICULTADES.md`, `docs/PLAN_SELLO_GUARDIANES_MUSICA.md`.
  - Razon: el plan de rebalance y el plan del Sello fijan Cero en x3.0 como compensacion del modo; los documentos con x2.5 quedaron desactualizados.
  - Test: `tools/qa-campaign.html`, bloques "Protocolo Cero: inicio" y "Balance: documentacion vs codigo".

## Fase 1 - Lectura cruzada

```text
FASE: 1 - Lectura cruzada
FECHA: 2026-10-23
MODELO: opencode/beam-free (implementacion) + opencode/deepseek-v4.1-flash-free (revision)
HARNESS: 32 OK - 0 fallos - 0 avisos
NODE --CHECK: js/config.js, js/core.js, js/director.js, js/bosses.js, js/entities.js, js/interface.js OK
CONSOLA DEL NAVEGADOR: favicon 404 esperado; sin errores de sintaxis ni excepciones de juego
BUILD AUTONOMO: Eco_Protocolo_Kraken.html regenerado; sin recursos externos
PROYECTO/ SINCRONIZADO: si
NOTAS: readsPlayer universal; version de guardado 9; contramedidas purge/bait/blind; perfil de lectura en Archivo; Cero deshabilita contramedidas. Revision corrigio: startRun ya no sobrescribe el consumo; fireAimed no muta state.player; la ultima relectura no muestra "SIN REGISTRO"; la purga filtra guardianes; los Nodos invalidos se rechazan. QA manual: Taller y Archivo renderizan, el guardian no aparece en la lista de purga, y una relectura con senuelo activa mirror sin mover al jugador.
RIESGOS: la relectura de jefe no se probo en una partida completa; queda la campana con seeds 424242/1/999999 y la revision de Nodos 7-9.
SIGUIENTE PASO: Fase 2 - Rutas con anatomia.
```

Checks minimos:

- [x] Perfil de lectura visible en el Archivo.
- [x] Datos de muestra testigo y causa de muerte correctos.
- [x] Purga de muestra descuenta chatarra y persiste.
- [x] Senuelo de lectura invierte la relectura.
- [x] Ruido de ECO ciega la adaptacion del Nodo.
- [x] Contramedidas deshabilitadas en Cero.
- [x] startRun consume contramedidas en Contencion/Cerco y no en Cero.
- [x] Taller y Archivo renderizan sin errores; la purga excluye guardianes.
- [x] Guardado y migracion intactos.

## Fase 2 - Rutas con anatomia

```text
FASE: 2 - Rutas con anatomia (Incubacion)
FECHA: 2026-10-23
MODELO: opencode/beam-free (implementacion) + opencode/deepseek-v4.1-flash-free (revision)
COMMIT / DIFF: sin commit; diff .playwright-mcp/fase2.diff revisado en copia aislada; 8 archivos mergeados en la carpeta original
SEEDS PROBADAS: harness con RNG 0xC0FFEE; campana completa pendiente (424242, 1, 999999)
HARNESS: 37 OK - 0 fallos - 0 avisos
NODE --CHECK: js/config.js, js/director.js, js/entities.js, js/interface.js OK
CONSOLA DEL NAVEGADOR: favicon 404 esperado; avisos de AudioContext sin gesto; sin excepciones de juego
BUILD AUTONOMO: Eco_Protocolo_Kraken.html regenerado; sin recursos externos
PROYECTO/ SINCRONIZADO: si
VERIFICACION ORIGINAL: node --check OK; harness 37 OK; standalone carga e inicia partida; proyecto/ carga offline; QA manual repetido con camara al maximo (saco visible en fase2-saco-original.png).
NOTAS: NK.ROUTE_ANATOMY.incubator (120 HP, 20 s, 80 chatarra, add tank no elite). spawnRouteAnatomy elige x con camX + viewW * 0.18 para que el saco nazca dentro del encuadre actual aunque la camara este desplazada. state.anatomy guarda enemyUid/timer; el timer usa sdt y la pausa lo detiene. Eclosion: saco fuera, add tank en la posicion del saco con vy 20. Destruccion: +80 en runScrap y save.scrap, una sola vez, sin drop normal. Limpieza en onBossDefeated/playerDied/startRun; activeRoute se cierra tras el Nodo 3 y el Nodo 4 no repite. UI: anillo #c66c68, barra de tiempo y banners. Texto de ruta incubator actualizado. 5 checks nuevos en el harness. QA manual repetido en la carpeta original con la camara al maximo: saco visible, pausa 20 -> 20 y 0.5 s -> 19.5, +80 una vez, eclosion exacta, limpieza y Cero sin contramedidas.
RIESGOS: no se probo una campana completa con seeds; el add tank puede presionar y no se limpia automaticamente porque el juego no borra enemigos normales al cerrar el Nodo; el EMP puede danar el saco y pagar la recompensa; falta una pausa manual sostenida en una partida real.
SIGUIENTE PASO: Fase 3 - Musica que responde al organo.
```

Checks minimos:

- [x] La ruta elegida genera el objeto correcto.
- [x] El temporizador funciona con pausa.
- [x] El add aparece y se puede matar.
- [x] La recompensa se entrega una sola vez.
- [x] No hay softlock si no se interactua.
- [x] No se tapan balas ni areas seguras.

Verificacion manual:

- [x] Saco visible con la camara al maximo (`fase2-saco-original.png`); anillo y barra legibles.
- [x] Pausa: 20 s se mantiene en 20 s; al reanudar, 0.5 s lo deja en 19.5 s.
- [x] Destruccion: +80 en `runScrap` y `save.scrap`; un segundo golpe suma 0.
- [x] Eclosion: saco fuera, `anatomy.resolved=true`, add `tank` en la posicion del saco, `vy=20`, no elite.
- [x] Limpieza: `onBossDefeated` quita el saco y `state.anatomy`; tras los Nodos 3 y 4 no reaparece.
- [x] Cero: saco de 120 HP, sin `bait`/`blindNode`, mejoras en 0 y una sola vida.

## Fase 3 - Musica de organo y finales

```text
FASE: 3 - Musica que responde al organo
FECHA: 2026-10-23
MODELO: opencode/beam-free (implementacion) + opencode/deepseek-v4.1-flash-free (revision)
COMMIT / DIFF: sin commit; cambios locales
SEEDS PROBADAS: harness con RNG 0xC0FFEE; campana completa pendiente (424242, 1, 999999)
HARNESS: 37 OK - 0 fallos - 0 avisos (verificado 2026-10-23)
NODE --CHECK: js/config.js, js/core.js, js/director.js, js/entities.js, js/bosses.js, js/interface.js OK (verificado 2026-10-23)
CONSOLA DEL NAVEGADOR: favicon 404 esperado; avisos de AudioContext sin gesto; sin excepciones de juego
BUILD AUTONOMO: Eco_Protocolo_Kraken.html regenerado (11.781 KB); sin recursos externos
PROYECTO/ SINCRONIZADO: si (hashes coinciden, verificado 2026-10-23)
NOTAS: Cues de final final-repair/breach/echo/discharge en MUSIC_SCENES; endRunVictory llama musicScene('final-'+endingKey). Capas: partBroken apaga hit y baja filtro; halfHealth anade contrapulso; nave baja (<35%) baja filtro y anade latido. Silencio de 12 s en fase 3 del Leviatan con latido y restauracion del tema; otorga registro quiet. Sala de escucha en Archivo con 18 temas, bloqueo por boss/ending, reproduccion por clic y parada al cambiar de pestana.
RIESGOS: Silencio usa setTimeout/setInterval no ligados al tiempo de juego; la pausa no detiene el temporizador del Silencio. Capas musicales son heuristicas. QA manual de campana completa pendiente.
SIGUIENTE PASO: Fase 4 - Calibracion diaria (completada).
```

Checks minimos:

- [x] Cada final dispara su cue.
- [x] Romper una parte cambia la musica.
- [x] El Silencio dura lo previsto y restaura el tema.
- [x] La sala de escucha no deja audio huerfano.
- [x] Sin errores de AudioContext (solo avisos sin gesto, esperados).

## Fase 4 - Calibracion diaria

```text
FASE: 4 - Calibracion diaria
FECHA: 2026-10-23
MODELO: opencode/beam-free (implementacion) + opencode/deepseek-v4.1-flash-free (revision)
COMMIT / DIFF: sin commit; cambios locales
SEEDS PROBADAS: harness con RNG 0xC0FFEE; campana completa pendiente (424242, 1, 999999)
HARNESS: 37 OK - 0 fallos - 0 avisos
NODE --CHECK: js/config.js, js/core.js, js/director.js, js/entities.js, js/interface.js, js/rng.js OK
CONSOLA DEL NAVEGADOR: favicon 404 esperado; avisos de AudioContext sin gesto; sin excepciones de juego
BUILD AUTONOMO: Eco_Protocolo_Kraken.html regenerado; sin recursos externos
PROYECTO/ SINCRONIZADO: si (hashes coinciden)
NOTAS: dailySeed derivada de fecha YYYYMMDD; URL params seed/nave/dificultad/modo; record diario separado de records normales; boton "Calibracion diaria" en menu; "Copiar enlace" en pantalla de resultados. Verificado: misma fecha produce misma semilla; record diario no contamina records normales.
RIESGOS: "Copiar enlace" requiere HTTPS o localhost para clipboard API; en file:// puede fallar. Campana completa con seeds pendiente.
SIGUIENTE PASO: Fase 5 - Accesibilidad y mando.
```

Checks minimos:

- [x] Misma fecha, misma semilla.
- [x] Record diario separado.
- [x] Enlace reproduce la incursion.
- [x] Todo offline.

## Fase 5 - Accesibilidad y mando

```text
FASE: 5 - Accesibilidad y mando
FECHA:
MODELO:
COMMIT / DIFF:
SEEDS PROBADAS:
HARNESS:
NODE --CHECK:
CONSOLA DEL NAVEGADOR:
BUILD AUTONOMO:
PROYECTO/ SINCRONIZADO:
NOTAS:
RIESGOS:
SIGUIENTE PASO:
```

Checks minimos:

- [ ] Ajustes persisten y migran.
- [ ] Volumenes de musica y SFX independientes.
- [ ] Reduccion de shake/flash visible.
- [ ] Gamepad en menu y juego (manual).
- [ ] Pausa al perder foco.

## Fase 6 - Cero con identidad

```text
FASE: 6 - Cero con identidad
FECHA:
MODELO:
COMMIT / DIFF:
SEEDS PROBADAS:
HARNESS:
NODE --CHECK:
CONSOLA DEL NAVEGADOR:
BUILD AUTONOMO:
PROYECTO/ SINCRONIZADO:
NOTAS:
RIESGOS:
SIGUIENTE PASO:
```

Checks minimos:

- [ ] Intro/outro propio.
- [ ] Variante musical desnuda.
- [ ] Record de Cero muestra la lectura exacta.
- [ ] Sello por jefe vencido en Cero.
- [ ] Rescate, mejoras y contramedidas desactivados.

## Fase 7 - QA final

```text
FASE: 7 - QA final
FECHA:
MODELO:
COMMIT / DIFF:
SEEDS PROBADAS:
HARNESS:
NODE --CHECK:
CONSOLA DEL NAVEGADOR:
BUILD AUTONOMO:
PROYECTO/ SINCRONIZADO:
NOTAS:
RIESGOS:
SIGUIENTE PASO:
```

Checks minimos:

- [ ] Campaña completa con 424242, 1 y 999999.
- [ ] Harness 0 fallos, 0 avisos.
- [ ] Consola sin errores.
- [ ] HTML autonomo sin requests externos.
- [ ] Docs actualizados.
- [ ] Build y sincronizacion final.
