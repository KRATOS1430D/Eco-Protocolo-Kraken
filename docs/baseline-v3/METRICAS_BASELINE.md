# METRICAS BASELINE - ECO · Protocolo Kraken v3.0.0

Congelado el 2026-12-21, antes de empezar cualquier migracion a Vite / TypeScript / PixiJS.
No se modifico ningun archivo del juego para producir esta evidencia.

## 1. Artefacto medido

| Dato | Valor |
|---|---|
| Version declarada en codigo | `NK.VERSION = '3.0.0'` (`js/config.js:10`) |
| Archivo | `dist/Eco_Protocolo_Kraken_v3.0.0.html` |
| Tamano exacto | **13.056.534 bytes** (12,45 MiB) |
| SHA-256 | `078732F52E57B2F7EB8E87D7F69A196B28DE8258AB1DF4D4D57599D780665D50` |
| Variante completa | `dist/Eco_Protocolo_Kraken_v3.0.0_full.html` - 17.567.637 bytes |

> **Aviso importante sobre el artefacto.** Al comenzar la sesion el mismo archivo medía
> 12.029.443 bytes (SHA-256 `7A3C39902B29F743A92B211346C3B532782CEC7A5B7D3D8ACC7F01AFB8200C50`).
> Durante la sesion paso a 13.056.534 bytes (SHA-256 `078732F5...`), con fecha de modificacion
> 2026-12-21 09:11:45. La evidencia y las capturas se rehicieron contra la version final.
> Antes de migrar: confirma que no hay un build en curso y vuelve a comprobar el hash.

## 2. Repositorio

- `HEAD`: **8dbf263a9f61a39412122bd85db22217c8312f01** - *"Checkpoint antes del montaje de arte generado"*.
- Arbol de trabajo **sucio**: 71 archivos modificados, 80 sin seguimiento, 2 borrados
  (volcado completo en `logs/git-status.txt`). El estado de v3.0.0 vive sobre todo en esos
  cambios sin commitear, no en `HEAD`.
- No existe ningun tag `v3.0.0` ni `v3.0.0-baseline`.

## 3. Verificacion automatizada

| Comando | Salida | Resultado |
|---|---|---|
| `node tools/check-all.js` | 0 | **Total: 4/4 passed** (`node-syntax`, `qa-scripts`, `git-diff-check`, `qa-refs`) |
| `npm --prefix server test` | 0 | Todas las suites OK |

Detalle: `check-all` ejecuta la bateria de QA del cliente; todas las suites reportadas pasan
(p. ej. `qa-narrative 47/47`, `qa-abyss 30/30`, `qa-save-transfer 19/19`,
`qa-eco-memory 18/18`, `qa-pattern-identity 17/17`). Los tests de `server/` cubren relay,
2/4 pilotos, reconexion, capacidad, ancho de banda, campanas simuladas ABISMO/CERO,
hardening y soak. Salidas completas:

- `logs/check-all.log`
- `logs/server-test.log`

## 4. Rendimiento (aproximado)

Metodo: panel interno con `?debug=1` (`window.__krakenPerf`), viewport **1920x1080**, `devicePixelRatio = 1`,
Chromium de Playwright (navegador de la app). El navegador esta limitado por vsync a ~60 FPS,
asi que 16,7 ms es el suelo, no una medida de capacidad sobrante.

| Combate denso | Muestra | Frame medio | p95 | Max | FPS aprox. |
|---|---|---|---|---|---|
| **PRESAGIO** (guardian), estado estable, ultimos 200 frames | 122 balas al final de 8 s | **16,67 ms** | 17,2 ms | 17,9 ms | **~60,0** |
| **PRESAGIO** (guardian), ventana con arranque/spawn | 284 frames | 36,09 ms | 83,3 ms | 183,3 ms | 27,7 (p95: 12,0) |
| **ESPIRAL** (jefe Nodo 04), 400 frames | ~210 balas | **16,75 ms** | 17,3 ms | 33,4 ms | **~59,7** |

Notas: los picos del arranque de PRESAGIO coinciden con la carga/decodificacion inicial de assets;
el estado estable vuelve a 60 FPS. La medicion en navegador interno no sustituye una prueba
en hardware real con GPU dedicada.

## 5. Inventario JS

| Archivo | Lineas aprox. |
|---|---:|
| `js/assets.js` | 212 |
| `js/bosses.js` | 2.777 |
| `js/config.js` | 1.663 |
| `js/core.js` | 2.843 |
| `js/director.js` | 1.359 |
| `js/entities.js` | 3.355 |
| `js/interface.js` | 7.246 |
| `js/multiplayer.js` | 985 |
| `js/narrative-data.js` | 4.576 |
| `js/narrative.js` | 455 |
| `js/relics.js` | 144 |
| `js/rng.js` | 106 |
| `js/scenes-data.js` | 5 (lineas muy largas, datos) |
| `js/scenes.js` | 152 |
| **Total** | **~25.878** |

`js/bosses.js.diff_orig` (92.998 bytes) es un respaldo de diff, no un modulo cargado.

## 6. Assets

- `assets/`: **790 archivos**, **141,34 MB** en total (520 `.webp` = 25,3 MB, 257 `.png` = 113,5 MB,
  8 `.json`, 3 `.jpg`, 2 `.zip`).
- El HTML autonomo incrusta los recursos como URIs de datos: 284 ocurrencias `data:image`
  en `dist/Eco_Protocolo_Kraken_v3.0.0.html`.

## 7. Capturas generadas

Todas en `capturas/`, tomadas en el navegador real (Playwright Chromium) contra el HTML autonomo.

| Archivo | Resolucion | Contenido |
|---|---|---|
| `01-titulo-1280.png` | 1280x720 | Portada/titulo despejado con logo, nave y resumen de insignias |
| `02-hangar-1920.png` | 1920x1080 | Hangar: 6 naves, MK-II equipada y pinturas |
| `03-fondos-1920.png` | 1920x1080 | Galeria de Fondos previsualizando el Nodo 05 - Carronero |
| `04-tutorial-1920.png` | 1920x1080 | Pestana Tutorial (controles, mecanicas, lectura de peligros) |
| `05-combate-forja-1920.png` | 1920x1080 | Forja: calibracion con carriles menta "SEGURO" y lineas coral |
| `06-combate-carronero-1920.png` | 1920x1080 | Carronero: 180 proyectiles, campo de drenaje y capacitor |
| `07-combate-presagio-1920.png` | 1920x1080 | Guardian PRESAGIO denso + capsula abierta en fragmentos |
| `08-combate-espiral-1920.png` | 1920x1080 | Jefe ESPIRAL en plena salva (260 balas) |
| `09-dialogo-furia-1920.png` | 1920x1080 | Retrato `presagio_furia` en combate con HUD completo |

Para 02-09 se inyectaron desbloqueos y se llevo el estado a los jefes/guardianes concretos
mediante el estado en memoria del navegador; no se edito ningun archivo del juego.
Las capturas 05-09 se congelaron en el frame exacto indicado para que la evidencia sea reproducible.

## 8. Tag / rama de respaldo (sugerido, no ejecutado)

No se creo el tag porque el arbol tiene cambios sin commitear y etiquetar `HEAD` no capturaria
el estado real de v3.0.0. Secuencia sugerida una vez revisado `git status`:

```powershell
# 1) Guardar el estado real de v3.0.0 en una rama de respaldo
git switch -c v3-baseline
git add -A
git commit -m "Baseline v3.0.0 congelada antes de la migracion"
git tag -a v3.0.0-baseline -m "v3.0.0 baseline: dist 13.056.534 bytes SHA-256 078732F5..."

# 2) Arrancar la migracion sin tocar la version estable
git switch -c v4-ts-pixi
```

Antes de `git add -A`, revisa `.gitignore`: hoy aparecen como no rastreados zips grandes,
`_archivo/`, `assets/assets/` y varios PNG sueltos de capturas antiguas.

## 9. Pendiente / riesgos

1. **El artefacto cambio durante la sesion** (12,0 MB -> 13,1 MB). Confirmar que no hay un build
   concurrente y re-verificar el SHA-256 antes de migrar.
2. El arbol de trabajo esta sucio: el tag sobre `HEAD` no representa v3.0.0.
3. Las capturas de combate usan estado inyectado en memoria (jefes, guardianes, balas y
   desbloqueos). Sirven como referencia visual, no como prueba de una partida manual.
4. La medicion de FPS es del navegador interno a 60 Hz; falta una pasada en hardware real y en movil.
