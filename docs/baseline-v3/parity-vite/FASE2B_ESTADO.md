# Fase 2b - estado medido y plan

Fecha: 2026-12-21. Rama `v4-ts-pixi`, base `5ee6521`.

## Resumen honesto

La Fase 2a (capas 1-2: atmosfera del Nodo + atlas canon de 16 proyectiles) esta
implementada y verificada. La Fase 2b completa (entidades, jefes, guardianes,
rayos, drenaje, particulas y una sola pasada WebGL con el canvas de Pixi visible)
**no esta completada**.

El motivo es tecnico, no de tiempo: el orden real de dibujo mezcla capas
migradas y no migradas (`atmósfera -> ... -> proyectiles -> ... -> jefes -> nave`).
Mientras una parte siga en Canvas 2D, cada capa migrada obliga a un render WebGL
extra y a un `drawImage` de vuelta al lienzo 2D. Migrar "un poco mas" hoy empeora
el rendimiento en vez de mejorarlo, y no se puede reordenar sin portar todas las
entidades a la vez.

## Mediciones (1920x1080, `?renderer=webgl&debug=1`, `window.__krakenPerf`)

| Escenario | Balas | Frame medio | p95 | FPS |
|---|---:|---:|---:|---:|
| ESPIRAL, WebGL hibrido 2a | ~217 | 18,83 ms | 33,4 ms | **53,1** |
| CARROÑERO, WebGL hibrido 2a | ~217 | 20,67 ms | 33,4 ms | **48,4** |
| ESPIRAL, Canvas 2D (referencia Fase 1) | ~210 | 16,75 ms | 17,3 ms | **59,7** |
| ESPIRAL, WebGL Fase 2a previa (referencia) | ~200 | 17,96 ms | 33,2 ms | **55,7** |

Conclusion: el hibrido rinde entre 48 y 53 FPS, por debajo de los 59,7 FPS de
Canvas 2D y lejos del objetivo de ~60 clavados. Las optimizaciones ya aplicadas
(`autoStart: false` para quitar el ticker propio de Pixi y descarte de proyectiles
fuera de pantalla) no compensan los dos pases WebGL extra.

## Plan para completar 2b

1. **Describir el frame sin cambiar el dibujo.** En `js/interface.js`, separar
   `drawWorld()` en fases nombradas (fondo, hazards inferiores, proyectiles,
   entidades, efectos superiores) conservando el orden exacto actual.
2. **Escena unica en Pixi.** `src/render/pixiRenderer.ts` con contenedores por
   capa y una sola llamada a `renderer.render()` por frame.
3. **Entidades.** Portar nave (atlas `ships`), drones/enemigos, jefes y
   guardianes (atlas `4x4`) reutilizando los mismos frames y `b.r`. Sin tocar
   `entities.js`, `bosses.js`, `director.js` ni `multiplayer.js`.
4. **Haz/calibracion/drenaje.** FORJA (carril menta discontinuo + chevron
   `SEGURO`, coral activo, gris senuelo) y CARROÑERO (anillo de drenaje y
   segmentos de capacitor) usando las geometrias que ya expone `NK.bosses`
   (`dischargeGeometryFor`, `capacitorSegments`, `carroneroFieldRadius`).
5. **Particulas.** Preset por bioma (`mote`/`flake`/`streak`/`ember`) con pooling
   en Pixi; misma matematica determinista que `drawAmbientParticles`.
6. **Cierre.** Mostrar el canvas Pixi directamente, eliminar los `drawImage`
   del canvas Pixi al lienzo 2D y dejar Canvas 2D solo como fallback.
7. **Verificacion.** `npm run typecheck`, `npm run build`, `check-all` 4/4,
   comparacion pixel a pixel y de hitboxes en CARROÑERO, FORJA y PRESAGIO.

## Riesgos conocidos

- Muchos efectos usan `globalCompositeOperation` y degradados propios de Canvas
  2D; Pixi necesita equivalentes (blend modes, `Graphics`/filtros) que pueden
  cambiar el resultado pixel a pixel.
- Los hitboxes viven en la logica (`b.r`, radios de jefe/guardian). La migracion
  es solo de dibujo, pero cualquier divergencia de tamano/posicion cambia la
  lectura visual aunque el dano sea identico.
- La verificacion de paridad exige capturas frescas de los tres combates en
  ambos modos; hoy solo hay pares completos de FORJA.
