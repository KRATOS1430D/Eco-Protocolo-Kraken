# Relevo actual de arte: Eco - Protocolo Kraken

Fecha: 2026-10-24

## Estado aprobado e integrado

- Las seis naves jugables usan la hoja 3x2 `assets/sprites/atlases/ships.png` (480x320, celdas de 160 px), en este orden: VEGA, TITAN, ESPECTRO, AURORA, QUASAR y NOVA.
- Los colores y siluetas siguen la procedencia y el rol del lore. La hoja fuente aprobada se conserva en `assets/sprites/proposals/ships-enemies-v1/ships-3x2-v2.png`.
- Estan integrados los 10 atlas de jefes, 6 atlas de guardianes y 3 atlas de enemigos (`common`, `resistant`, `special`) en `assets/sprites/atlases/`.
- `Eco_Protocolo_Kraken.html` contiene los atlas y scripts necesarios sin enlaces externos. Sigue funcionando sin conexion como objetivo de entrega.
- `docs/DIRECCION_VISUAL_Y_BESTIARIO.md` es la guia vigente de correspondencias entre canon, lore, identidad de naves, enemigos, guardianes y jefes. `docs/REGISTRO_SESIONES.md` conserva la cronologia.

## Mapeo importante de naves

`ships.png` tiene 3 columnas x 2 filas. El indice de `SHIP_ATLAS_INDEX` va de 0 a 5 en el orden de la tabla anterior. `paintedShipFrame()` y `drawShip()` deben calcular columna/fila con `% 3` y `/ 3`; un calculo de cuatro columnas selecciona las celdas equivocadas. `tools/process-sprite-atlases.py` ya define el atlas 3x2.

El pintado usa las rampas `color`/`color2` de `NK.SHIPS`. Las seis rampas deben conservar los acentos individuales de VEGA, TITAN, ESPECTRO, AURORA, QUASAR y NOVA.

## Verificacion realizada

- `node --check js/interface.js` paso.
- El atlas activo mide 480x320 y sus seis celdas tienen imagen.
- El PNG incrustado en el HTML autonomo coincide byte por byte con `assets/sprites/atlases/ships.png`.
- Los dos lectores del atlas en el HTML usan coordenadas 3x2; el documento no contiene etiquetas de script ni hojas CSS externas.
- `git diff --check` paso.
- No se hizo una pasada de juego en navegador; queda pendiente revisar el arte dentro del Hangar y en partida, y abrir el HTML autonomo sin conexion.

## Continuacion

1. Leer `AGENTS.md`, la ultima entrada de `docs/REGISTRO_SESIONES.md`, `docs/PLAN_RUTA.md` y `docs/QA_REPORT.md` antes de elegir el siguiente paso.
2. Hacer QA visual en navegador de las seis naves: seleccion, vista del Hangar, combate, colores estandar y pinturas del Taller. Revisar tambien la lectura de jefes, guardianes y enemigos a tamano real.
3. Abrir `Eco_Protocolo_Kraken.html` sin conexion y comprobar que no solicita recursos externos.
4. Continuar la ruta activa que indiquen `PLAN_RUTA.md` y el registro. Este relevo cubre la direccion visual y los atlas; no cambia el canon: Sector 5 es la quinta camara de terraformacion de KRAKEN, el jugador es invasor, ECO es la reimpresion incompleta del piloto y Nodo 10 es KRAKEN - LEVIATAN, defensa terminal, no el corazon del sistema.

## Cuidado con el arbol de trabajo

Ya existian cambios sin commit en varios archivos antes de esta integracion, incluidos `js/interface.js`, `index.html`, `docs/PLAN_RUTA.md` y `docs/TRANSICION_OTRO_AGENTE.txt`. Se conservaron. No limpiar ni restablecer el arbol; revisar `git status --short` y separar esos cambios de los commits de esta tarea.

El antiguo `docs/HANDOFF_PRINCIPAL.md` conserva una instantanea fechada 2026-10-23 y contiene detalles que pueden estar obsoletos. Usar `AGENTS.md`, `docs/REGISTRO_SESIONES.md`, `docs/PLAN_RUTA.md` y este relevo para establecer el estado actual.