# Plan de produccion de arte - Eco · Protocolo Kraken

Actualizado: 2026-12-18. Plan de direccion. Estado: PD1/PD2/PD3 aprobadas con
matices (ver `REGISTRO_DECISIONES_KRAKEN.md` seccion 4); el paquete de concepto
`CONCEPTO_VISUAL_VIGIA.md` esta pendiente de revision y PD8 (licencias/publicacion)
sigue diferida. No borra ni regenera recursos existentes sin aprobacion del
propietario.

## 1. Inventario resumido de lo que ya hay

- `assets/sprites/atlases/`: atlas de los 10 jefes (normal y `-max` para ABISMO,
  salvo `boss-semilla` que solo tiene `-max.webp`), guardianes (8), naves y skins,
  poderes, efectos, proyectiles, HUD, iconos, botones, reliquias, portadas de
  Archivo (cover-*), sellos/emblemas, fuente en `assets/sprites/source/` (54
  archivos).
- `assets/`: `portada.webp`, `portada-fondo.webp`, `portada-fondo-abismo.webp`,
  `portada-nave.webp`, `portada-polvo.webp`, `nave-defensiva-abisal.png`.
- `assets/ships/`: las 6 naves (PNG + WebP).
- `assets/generated-imagery/`: paquete de imagenes generadas (zip + manifiesto).
- Herramientas: `tools/generate-*.py`, `tools/process-*.py`,
  `tools/make-sprite-guides.py`, `tools/qa-sprite-atlases.js`.

Lo que **falta** segun la vision hibrida: fondos/atmosfera por Nodo, ilustraciones
de presentacion de jefes, retratos de pilotos, escenas narrativas, y homogeneizar
los assets existentes a la Biblia visual.

## 2. Criterios de prioridad

1. Lo que se ve en los primeros 5 minutos (portada, apertura, Nodo 1, VIGIA).
2. Lo que refuerza la identidad por Nodo (fondo + jefe).
3. Lo que reutiliza/repara lo existente antes de crear nuevo.
4. Lo que se puede producir con especificacion cerrada y revisar rapido.

## 3. Lotes de produccion

### Lote A - Corte vertical VIGIA (prioridad maxima, F1)

| Pieza | Tipo | Uso | Estado |
|-------|------|-----|--------|
| Fondo Nodo 1 (`bg-node-01-vigia`) | ilustracion atmosferica, maestro de trabajo 4:5 (sujeto a capturas) + capas procedurales | `buildBackground`/`drawWorld` | nuevo (P0) |
| Apertura narrativa (`scene-open-vigia`) | 1 ilustracion atmosferica + texto breve | portada -> campana | nuevo (P0) |
| Cierre/transicion (`scene-close-vigia`) | 1 ilustracion atmosferica + texto breve | tras derrotar a VIGIA | nuevo (P1) |
| Presentacion de VIGIA | tarjeta hibrida con `boss-vigia`/`boss-vigia-max` (fila idle) + marco CSS; ilustracion dedicada solo opcional futura | `showBossIntro` | reutilizar/evolucionar |
| Kit de particulas/membrana VIGIA | capas procedurales en canvas (sin asset nuevo) | `drawWorld` | adaptar |
| Stinger/entrada de VIGIA | reutilizar `MUSIC_SCENES['jefe-1']` y SFX de alerta | `MUSIC_SCENES`/SFX | reutilizar |

Detalle, fallbacks y criterios: `CONCEPTO_VISUAL_VIGIA.md` secciones 9-12. El
corte VIGIA no anade assets de gameplay ni audio nuevos.

### Lote B - Los diez escenarios (F2, uno por Nodo)

Por Nodo: 1 fondo ilustrado maestro (formato a validar por capturas; no fijar
vertical 1080x1920) + capa procedural de ambiente + paleta/particulas +
(opcional) 1 detalle animado. Total 10 fondos + variantes.
Reutilizar el pipeline de canvas actual; no requiere reescribir el motor.

### Lote C - Presentaciones de jefe (F3)

10 piezas de presentacion (VIGIA..LEVIATAN) + 1 para LA SEMILLA, con formato
comun: imagen evocative + nombre + frase + marco UI sobrio. Revisar primero los
atlas de jefe existentes (`boss-*`): en VIGIA se propone reutilizar
`boss-vigia`/`boss-vigia-max` como hero de la ficha; una ilustracion dedicada
solo se anade si el propietario la aprueba tras ver la ficha.

### Lote D - Ilustraciones narrativas (F4/F5)

- Retratos de los 6 pilotos/naves (coherentes con `assets/ships/`).
- 10-12 escenas narrativas clave (llegada, descubrimiento de ECO, revelaciones,
  guardianes, finales).
- Portada del repositorio y capturas reales para publicacion.
- Ilustraciones de Archivo/Codex que acompanen los registros existentes.

### Lote E - Pixel art de gameplay restante (F5)

Auditar atlas actuales contra la norma pixel art (seccion 3 de la Biblia):
- homogeneizar paleta y tamano de pixel entre atlas;
- enemigos con tell/animacion clara por tipo;
- iconos de mejoras/reliquias/logros legibles a tamano real;
- HUD consistente (sin mezclar estilos).

### Lote F - Efectos y audio (F6)

- Efectos de impacto/muerte/escudo/sello/dash/adaptacion legibles.
- SFX diferenciados por tipo de enemigo y por impacto de jefe.
- Ambientacion por Nodo y revisar el paso 8 opcional de audio.

## 4. Especificaciones minimas por tipo de asset

- **Pixel art (gameplay)**: PNG sin perdida con alfa real -> WebP sin perdida;
  escala entera; sin AA/blur/texto; rejilla uniforme; 2 px de separacion en atlas.
- **Fondo de Nodo**: maestro PNG de alta resolucion; para VIGIA se propone
  formato de trabajo 4:5 (sin fijar dimension definitiva hasta capturas reales),
  zona central despejada para accion, sin texto; derivado WebP optimizado;
  documentar punto de anclaje y si es fijo/por capas. Los pesos son objetivos
  iniciales de medicion, no limites aprobados.
- **Presentacion de jefe**: maestro PNG (horizontal o vertical segun formato
  acordado), sin texto incrustado; el texto se compone en UI. Fallback: sprite de
  jefe existente.
- **Ilustracion narrativa**: maestro PNG alta resolucion; derivado WebP; ficha con
  titulo, Nodo, momento del lore y texto asociado.
- **Audio**: formato y peso acordados; preferir sintesis cuando aplique; si es
  archivo, declarar licencia y origen.

## 5. Convencion de nombres (propuesta)

- Fondos de Nodo: `bg-node-01-vigia.webp` (maestro `.png` en `source/`).
- Presentacion de jefe: `intro-boss-01-vigia.webp`.
- Escenas: `scene-node-01-<slug>.webp` o `scene-archivo-<slug>.webp`.
- Retratos: `pilot-<clave>.webp`.
- Pixel art: mantener convencion actual de atlas (`boss-*`, `enemy-*`,
  `guardian-*`, `ui-*`, `fx-*`); evitar sufijos redundantes tipo `-webp`.
- Todo asset nuevo se registra en `docs/direccion/PIPELINE_ASSETS_KRAKEN.md` o en
  el manifiesto correspondiente y en `docs/INVENTARIO_RECURSOS.md` si sigue vigente.

## 6. Control de calidad de arte

Checklist de la Biblia visual (seccion 8) + revision de coherencia con el Nodo y
con el lore aprobado. Ningun asset se integra sin: ficha (uso, dimensiones,
formato, peso), fallback, y validacion en el juego (captura real).

## 7. Presupuesto y dependencias

- Sin coste de licencia definido aun: el propietario debe decidir licencia de arte
  y codigo en la preparacion de publicacion, que esta diferida (PD8). Hasta
  entonces, investigar condiciones y evitar generar assets en masa con
  herramientas cuyos terminos comprometan la licencia final; los assets existentes
  se reutilizan sin regenerar.
- Toda herramienta o servicio de generacion se declara con coste, hosting,
  licencia y plan de caida antes de usarse en produccion.
- Prioridad si el presupuesto es corto: Lote A (VIGIA) y Lote B (fondos 1-3);
  el resto puede usar placeholders declarados (no silenciosos).
