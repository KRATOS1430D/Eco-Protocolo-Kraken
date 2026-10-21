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

## Plantilla para los siguientes jefes

Al añadir un atlas, declarar columnas, tamaño de celda, filas por estado y velocidad de reposo en `BOSS_ATLAS_LAYOUTS` de `js/interface.js`. Conectar aviso y ataque a temporizadores reales; asignar estados de herida a umbrales de vida propios del diseño; mantener el colapso independiente. No inferir el estado por el tiempo global del jefe ni ciclar todas las celdas en una sola secuencia.
