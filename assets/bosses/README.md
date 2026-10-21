# Contrato de atlas de jefes

## VIGÍA

`vigia_atlas.png` es una cuadrícula de 4 × 4 celdas de 128 × 128 px. Cada fila representa un estado distinto; no se deben reproducir las 16 celdas como una animación continua.

| Fila | Estado | Cuándo se usa |
| --- | --- | --- |
| 1 | Latido | Reposo. Recorre sus cuatro cuadros a 2,1 fps. |
| 2 | Aviso | Mientras `tellTimer` cuenta hacia cero. El progreso del aviso selecciona el cuadro. |
| 3 | Ataque | Mientras `spriteAttackTimer` está activo. El progreso del ataque selecciona el cuadro. |
| 4 | Herida | Solo con 50 % de vida o menos. Sus cuatro cuadros corresponden a tramos: 50–37,5 %, 37,5–25 %, 25–12,5 % y 12,5–0 %. Cada cuadro queda fijo dentro de su tramo. |

El colapso usa el desprendimiento procedural de `interface.js`; no se confunde con los cuadros de herida. El Códice presenta latido, herida, aviso/ataque y colapso en cuatro vistas separadas.

## LEVIATÁN (Nodo 10) — atlas v2

`boss-leviatan.png` se genera desde `leviatan_atlas_v2.png` (1254 × 1254, magenta uniforme, sin rótulos ni rejilla). Al ser una hoja limpia ya no usa el parche de celdas con escenario oscuro de la v1. Sigue el contrato del renderizador genérico `drawBossAtlasFrame`:

| Fila | Estado | Cuándo se usa |
| --- | --- | --- |
| 1 | Latido | Reposo. Recorre sus cuatro cuadros a 2,2 fps. |
| 2 | Aviso (columnas 1–2) y descarga (columnas 3–4) | Mientras `tellTimer` o `spriteAttackTimer` están activos. |
| 3 | Herida | Con 50 % de vida o menos; cada cuadro cubre un tramo (50, 37,5, 25 y 12,5 %). |
| 4 | Colapso | Muerte. Desprendimiento de placas en cuatro pasos. |

La versión anterior del atlas quedó archivada en `backup-leviatan-20261021/`.

## Jefes regenerados (2026-10-21)

`boss-geminis`, `boss-forja` y `boss-taladro` se regeneraron desde hojas limpias de 1254 × 1254 y siguen el mismo contrato de cuatro filas que el LEVIATÁN. Se conectan en `BOSS_ATLAS_KEYS` (`js/interface.js`) y no necesitan un layout propio.

| Nodo | Fuente | Nota |
| --- | --- | --- |
| 3 | `taladro_atlas_v3.png` | Broca cenital hacia abajo en los dieciséis cuadros. |
| 6 | `geminis_atlas_v2.png` | Órgano doble simétrico; aviso en columnas 1–2 y descarga en 3–4. |
| 7 | `forja_atlas_v2.png` | Corona de placas cenital; sin torso humano ni rótulos. |

Las hojas anteriores (`taladro_atlas_v2.png`, `geminis_atlas.jpg`, `forja_atlas.jpg`) quedan como archivo y ya no las usa el pipeline.

## Plantilla para los siguientes jefes

Al añadir un atlas, declarar columnas, tamaño de celda, filas por estado y velocidad de reposo en `BOSS_ATLAS_LAYOUTS` de `js/interface.js`. Conectar aviso y ataque a temporizadores reales; asignar estados de herida a umbrales de vida propios del diseño; mantener el colapso independiente. No inferir el estado por el tiempo global del jefe ni ciclar todas las celdas en una sola secuencia.
