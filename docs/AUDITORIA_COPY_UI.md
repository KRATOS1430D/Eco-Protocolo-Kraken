# Auditoria de densidad del texto del juego

Fecha: 2026-12-18
Skill: `copywriting`
Diagnostico: **voz propia presente**. Los nombres concretos de sistemas como KRAKEN RELEE y SILENCIO aportan identidad; el efecto de texto artificial aparece cuando la misma voz dramatica, las mayusculas y varias explicaciones se apilan en cada pantalla.

## Alcance

Revision del texto que producen las plantillas actuales de `js/interface.js` y sus datos en `js/config.js`. Es una auditoria del contenido real del codigo, no una medicion de captura en navegador. No se reescribieron las pantallas en esta pasada.

## Densidad por apartado

| Apartado | Densidad | Como se acumula hoy | Prioridad |
| --- | --- | --- | --- |
| Portada y Hangar | Alta | La introduccion comparte espacio con rol y descripcion de nave, descripcion de impresion de piloto, dos modos configurables, dificultad, contrato, reglas condicionales de CERO/ABISMO, personalizacion y progreso de pintura. | Alta |
| Ajustes | Media-alta | Varias opciones tienen un parrafo propio; ancho de juego y modo de pantalla explican tambien las consecuencias de cada eleccion. | Media |
| Taller | Muy alta | Planos, mejoras, preparativos, contramedidas, pinturas y registros perdidos aparecen en una sola plantilla con explicaciones por elemento. | Alta |
| Codice de jefes | Alta | El encabezado explica cuatro registros y sus condiciones; debajo se presenta la cuadrilla de diez jefes y sus estados/poses. | Media-alta |
| Bestiario | Muy alta | Cada firma de enemigo suma conducta y tres datos; despues aparecen injertos con efecto y una lista de sinergias con explicacion propia. | Alta |
| Memoria de campo | Muy alta | Ocho guardianes y tres ecos tienen variantes conocidas y no descubiertas. Las fichas combinan lore, recuerdo, senal, ubicacion y recompensa/condicion. | Alta |
| Logros | Alta | Cada tarjeta acumula nombre, condicion, recompensa, estado de recompensa y estado obtenido/pendiente; la pagina vuelve a explicar los desbloqueos de ABISMO y las libreas. | Alta |
| Archivo | Muy alta | La vista general agrupa records, transferencia, estadisticas, reliquias, hitos, memorias del LEVIATAN, lectura de KRAKEN, registro forense, testigos, desenlaces y registros de lore. | Muy alta |
| Tutorial | Media | Cinco senales animadas, una introduccion y una franja de controles. La cantidad tiene una razon didactica, aunque puede acortarse cada tarjeta. | Media |
| CO-OP | Media | Una frase de contexto, cuatro campos de configuracion, botones y dos estados de sala. La lectura es mas funcional que narrativa. | Baja |
| Pausa y resultados | Media-alta | El resumen de la incursion combina puntuacion, estado de sistemas, mensajes de victoria/derrota y acciones posteriores. Conviene no duplicar la misma lectura en varias tarjetas. | Media |
| HUD, banners y avisos | Alta en conjunto | Las etiquetas son breves, pero se superponen abreviaturas, mayusculas, temporizadores, buffs, avisos de jefe y mensajes de memoria durante el combate. En movil se ocultan buffs tras un contador, lo que reduce lectura pero no elimina el ruido. | Alta |

## Patrones que producen el tono artificial

1. **Cada texto intenta pertenecer al lore.** Terminos como senal, memoria, camara, registro, lectura, reimpresion y organo aparecen tambien en instrucciones que podrian describir una accion concreta.
2. **Demasiadas capas por tarjeta.** Condicion, recompensa y estado de recompensa explican varias veces el mismo avance; varias fichas conocidas agregan un segundo recuerdo mas un bloque de senal/recompensa.
3. **Mayusculas en frases completas.** Sirven para nombres y etiquetas; pierden fuerza cuando tambien cubren explicaciones y mensajes largos.
4. **La voz dramatica no tiene pausas.** Encabezados, avisos, botones y descripciones compiten por ser memorables. La mayoria de las frases deberia limitarse a informar.

## Criterio de recorte propuesto

- En pantallas de preparacion: un encabezado, una instruccion breve y la decision. Mover reglas extensas a una ayuda secundaria.
- En catalogos: mostrar primero nombre y conducta/efecto; revelar lore, estado y datos adicionales al abrir una ficha.
- En Logros: conservar condicion y recompensa; quitar el texto de estado redundante cuando el mismo dato ya esta en la insignia.
- En Archivo: abrir con un resumen de la incursion y dejar cada familia de registros en su subpagina.
- En el combate: reservar el lenguaje de lore para eventos raros. Los avisos normales deben nombrar el cambio que acaba de ocurrir.
- Mantener mayusculas para nombres propios y etiquetas cortas; usar frases naturales en las explicaciones.

## Evidencia en codigo

- Hangar y configuracion: `js/interface.js`, `menuMarkup()` linea 3945 y `settingsMarkup()` linea 4019.
- Taller: `workshopMarkup()` linea 4089.
- Codice: `codexMarkup()` linea 4161.
- Bestiario: `bestiaryMarkup()` linea 4274.
- Guardianes y ecos: `encountersMarkup()` linea 4324.
- Logros: `achievementMarkup()` linea 4397.
- Archivo: `archiveMarkup()` linea 4566.
- Tutorial: `tutorialMarkup()` linea 4662.
- Resultados: `coopResultMarkup()` y `resultMarkup()` lineas 4762-4783.
- HUD temporal: armado de `activeBuffs` y `buffLayout` en `js/interface.js` lineas 3430-3462.
