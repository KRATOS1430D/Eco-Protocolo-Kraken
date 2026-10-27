=== RESUMEN ESTUDIOS (10 LINEAS CADA UNO) ===

PANTALLAS GRANDES (Tanda 2, docs/ESTUDIO_PANTALLAS_Y_SCORE.md):
- 912x670: campo 912 px (W=912), HUD 762x97.4, jefe fuera 35,4% con camara zona muerta (simulacion M2f-fix: 60 s, jugador centrado, camX=0); con camara antigua: 0%.
- 1366x768: campo 1366 px, HUD igual (~97 px), jefe ocupa ~10% del ancho, mas espacio esquiva (~1328 px libre) que 912x670; sin solape HUD/boss-hud porque y=132 fijo.
- 1920x1080: campo 1920 px, jefe ~7,5% ancho, esquiva ~1882 px; patrones no se escalan (attacks fijas en config.js), juego no se siente mas facil, solo mas aire visual.
- 2560x1080: campo 2560 px, jefe ~7,5% ancho; zona muerta 22 px insignificante (0,86% del ancho vs 2,4% en 912); jefe casi nunca sale de cuadro con jugador en bordes.
- Recomendacion: mantener mapa completo (opcion A, sin cambios). No implementar opcion B (ancho maximo centrado) sin OK porque toca core.js (canvas centrado) y touch (getBoundingClientRect).
- NO HECHO: ninguna medicion en navegador real en estas 4 resoluciones; todo teorico (PLAN_HUD_ADAPTATIVO.md + M2f-fix + core.js/config.js).

SCORE (Tanda 3, docs/ESTUDIO_PANTALLAS_Y_SCORE.md):
- Existe: records (core.js, saveSetting), genome (core.js, snapshot/current), chatarra (core.js, state.scrap), rutas/nodos (director.js, nodeIndex), calibracion (core.js, dailyKey), graze (entities.js, 0-200+), score informativo (interface.js, title), MILESTONES (config.js, 504).
- Ideas: 1) grado S/A/B/C con barra HUD (costo medio, umbrales de datos simulados); 2) records locales (costo alto, migracion); 3) score->chatarra (costo bajo, riesgo economia); 4) hitos con MILESTONES (costo bajo); 5) copiar texto (costo bajo, sin permisos).
- Umbrales idea 1 (simulados de datos del juego): A = seal intacto + lives max + graze >= 60; B = seal roto + graze >= 20 + lives >= 1; C = lives < max + graze < 20; D = derrota (lives = 0). Basados en M2g-6 (graze hasta 200, lives 1/2, sealBroken boolean) y config.js (MILESTONES como referencia).
- Orden usuario: 5, 2, 1. 3 y 4 en espera porque tocan economia y equilibrio.
- NO requiere contenido nuevo si se limita a HUD/conversion/copiar. SI requiere contenido nuevo si se conecta al archivo/genome como rasgo (nuevos anticuerpos en genomeAntibodiesFor, ajuste en bosses.js/core.js).
