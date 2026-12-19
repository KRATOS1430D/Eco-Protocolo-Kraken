# Pipeline de assets - Eco · Protocolo Kraken

Actualizado: 2026-12-18. Guia tecnica para producir, empaquetar, registrar y
validar recursos visuales/audio. Inspirada en la practica real del repo; no
sustituye a las herramientas vigentes en `tools/` y `js/assets.js`. Las
decisiones PD1-PD8 del propietario estan en `REGISTRO_DECISIONES_KRAKEN.md`; el
corte VIGIA tiene propuesta tecnica en `CONCEPTO_VISUAL_VIGIA.md` (pendiente de
aprobacion).

## 1. Estructura actual

```
assets/
  portada*.webp, nave-defensiva-abisal.png     portada/landing
  ships/                                       naves (png + webp)
  generated-imagery/                           paquete de imagenes generadas
  sprites/
    source/        fuentes maestras (54 archivos aprox.)
    frames/        frames intermedios
    atlases/       atlas empaquetados (png + webp) + manifest JSON
    cover/, frames/, effects/, hud/, buttons/, ui/   recursos por uso
```

- `assets/sprites/atlases/` es la carpeta principal de atlas de gameplay.
- Existe doble formato PNG sin perdida + WebP sin perdida en muchos atlas;
  varios FX y portadas nuevas solo tienen WebP.
- `js/assets.js` contiene el manifiesto (`manifest`) con entradas
  `{ path, type, size, frames, palette, required, fallback }` y resuelve carga y
  fallback.

## 2. Herramientas disponibles (revisar antes de crear nuevas)

- `tools/process-sprite-atlases.py`: normaliza, recorta, recolorea y empaqueta
  sprites desde `assets/sprites/source` -> `frames` -> `atlases`.
- `tools/process-guardian-atlases.py`, `tools/generate-ending-atlases.py`,
  `tools/generate-node-relic-atlas.py`, `tools/generate-cover-sprites.py`,
  `tools/generate-cover-layers.py`, `tools/generate-pilot-imprints.py`,
  `tools/process-assets.js`, `tools/process-combat-effects-ui.py`,
  `tools/make-sprite-guides.py`.
- `tools/qa-sprite-atlases.js` y `tools/check-all.js` para validar.
- Nota: las skills de herramientas de sprites pueden referirse a `exportar_atlas`
  o `dibujar_mapa`; el flujo del repo es el de `tools/` (Python + manifiesto). Si
  se usa otra herramienta, su salida debe entrar por el mismo pipeline.

## 3. Regla de formatos

- **Pixel art / gameplay**: maestro PNG sin perdida con canal alfa real ->
  WebP sin perdida. Mismo tamano, sin recompresion con perdida. Nada de
  `-webp` redundante en nombres.
- **Ilustracion / fondos**: maestro PNG alta resolucion (guardar en `source/` o
  carpeta de origen acordada) -> derivado WebP/AVIF optimizado para runtime; el
  maestro no se pierde.
- **Audio**: si es sintetizado (WebAudio/SFX), vive en `js/core.js`; si es asset,
  formato ligero documentado y declarado.

Nota para el corte VIGIA (propuesta de direccion, 2026-12-18; no aprobada aun):
- El fondo de Nodo usa un maestro PNG de trabajo **4:5** (referencia inicial
  `1600x2000` o `1440x1800`, **sin fijar** como definitivo) y derivado WebP; la
  dimension final se valida con capturas reales en los modos de pantalla.
- Las escenas narrativas de apertura/cierre usan maestro PNG de trabajo 3:2 y
  derivado WebP; el maestro vive en `assets/source-art/` (propuesta de carpeta,
  fuera de runtime y del HTML autonomo).
- Los pesos del concepto (objetivo inicial ~0.6-0.9 MB runtime, techo de trabajo
  ~1.2 MB) son objetivos de medicion, no limites aprobados.

## 4. Pasos para anadir un asset de gameplay

1. Crear/actualizar el maestro en `assets/sprites/source/` segun norma pixel art
   (transparente, duro, rejilla, 2 px de separacion en atlas).
2. Ejecutar el script de proceso/empaquetado correspondiente (o anadir entrada al
   script existente; preferir extender antes que duplicar).
3. Verificar visualmente el atlas resultante (frames alineados, sin recortes, sin
   halos, sin fondo opaco).
4. Registrar/actualizar la entrada en el manifiesto de `js/assets.js` con ruta,
   tamano, frames, `palette`, `required` y `fallback`.
5. Integrar el uso en `js/interface.js` o `js/entities.js` con fallback si falta.
6. Ejecutar `node tools/check-all.js` (incluye `qa-sprite-atlases` y `qa-refs`)
   y, si existe, la QA especifica del recurso.
7. Anotar el asset y su uso en `docs/INVENTARIO_RECURSOS.md` o en la ficha de
   produccion de arte.

## 5. Pasos para un fondo/ilustracion (registro 2)

1. Producir maestro segun ficha (dimension, encuadre, zona despejada, sin texto).
2. Guardar maestro + derivado runtime (WebP) en ruta acordada (p. ej.
   `assets/backgrounds/bg-node-01-vigia.webp`; crear carpeta si no existe y
   documentarla).
3. Registrar en manifiesto o tabla de fondos; incluir fallback (fondo procedural
   actual) mientras no exista.
4. Integrar en render (`buildBackground`/`drawWorld` en `js/interface.js`) sin
   romper el modo `centered`, movil ni la legibilidad de proyectiles.
5. Captura real en navegador + revision del propietario antes de dar por bueno.

## 6. Convenciones de nombre y organizacion

- Usar minusculas y guiones; sin espacios ni acentos.
- Prefijos por uso ya vigentes: `boss-`, `guardian-`, `enemy-`, `fx-`, `ui-`,
  `hud-`, `cover-`, `ship-skins`, `ships`, `effects-`, `bullets-`.
- Fondos: `node-XX-<slug>` o `bg-node-XX-<slug>`.
- Presentaciones: `intro-boss-XX-<slug>`.
- Escenas: `scene-<ambito>-<slug>`.
- Retratos: `pilot-<clave>`.
- No duplicar un asset por variante de idioma ni por version de UI; la UI compone
  texto encima.

## 7. Fallbacks y degradacion

- Todo asset no `required` debe tener fallback (`css`, `particle`, procedural);
  el juego debe seguir siendo jugable si falta un archivo.
- Los fondos ilustrados deben degradar al fondo procedural actual si no cargan.
- No bloquear el arranque por un asset nuevo.

## 8. Validacion y QA

- `node tools/check-all.js`: sintaxis de 9 modulos, scripts QA, `git diff --check`,
  referencias (`qa-refs`) y `qa-sprite-atlases`.
- `node tools/qa-sprite-atlases.js` / `tool`/`qa` especificos cuando se toquen
  atlas o manifiesto.
- Revision manual en navegador (escritorio y movil) y captura real.
- Para publicacion: regenerar el HTML autonomo con formato
  `tools/build-standalone.ps1` (salida `dist/Eco_Protocolo_Kraken_<hash>.html`),
  recordando que `dist/` esta ignorado por Git y puede estar desactualizado.

## 9. Errores conocidos a evitar

- Trabajar directamente sobre `dist/*.html` (una regeneracion sobreescribe).
- Dejar PNG/WebP duplicados sin proposito o nombres redundantes.
- Meter pixel art escalado con filtro suave (blur/AA) al integrarlo en canvas.
- Anadir assets sin manifiesto, sin fallback o sin documentar.
- Usar `/` como separador de rutas en PowerShell con espacios; usar comillas.
- Suponer que `sync_proyecto.py` es Python: es PowerShell.
