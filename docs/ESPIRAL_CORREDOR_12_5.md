FASE 12.5 - CORREDOR CURVO DE DOS CORRIENTES (ESPIRAL)
=======================================================

Causa raiz del rechazo de 12.4
------------------------------
La costura angular se dibujaba como un triangulo relleno desde la boca del
jefe hasta el fondo, y su anchura real era `refDepth * tan(half)`: crecia con
la distancia al jefe. Dos bordes rectos saliendo de un mismo apex mas un
relleno translucido producian una cuna enorme, no un canal. La implementacion
anterior (12.3) ademas calculaba la profundidad con `player.y`, por lo que el
hueco se movia con el jugador. Fase 2 anadia un senuelo con cortinas propias.

Cambio implementado
-------------------
- Dos corrientes de proyectiles que nacen en `boss.x +/- hw` y descienden con
  la misma `vy`. La `vx` compartida es `V*sin(fase)` con `V = A*vy/dRef`.
- El muro es la envolvente de las balas: `centro(d) = boss.x + (A/dRef)*d*
  sin(faseHistorica(t - d/vy))`. Se guarda historial de fase y de anchura para
  que la curva siga a las balas aunque la direccion cambie suavemente.
- Anchura en pixeles, constante en toda la profundidad: `hw =
  clamp(W*0.052, 45, 66)`. 92 px a 390 px de ancho y 132 px a 1280 px.
- Dibujo sin relleno: dos guias discontinuas sobre los bordes reales, marcas
  de direccion y brillo del nucleo solo cuando el canal esta alineado.
- Fase 1: una sola corriente lenta (omega 0.85), sin aimed ni Archivo.
- Fase 2: mismo canal, inversion con aviso de 0.9 s y giro continuo de `dir`
  de +1 a -1; `curva_cerrada` estrecha con rampa de 0.35 s hasta 116.16 px y
  vuelve a 132 px sin escalon.
- La geometria (centro, anchura, alineacion) NO depende de la posicion del
  jugador. `playerInSeam` y el bonus de punto debil si usan su fila real.
- Se desactiva `armArchivo` solo para ESPIRAL (id 4): el Archivo dispara en
  puntos fijos y puede caer dentro del canal. El sistema sigue intacto en el
  resto de Nodos. La despedida del 50 % de vida se conserva: es una salva
  unica y ascendente, no un segundo corredor.

Archivos tocados
----------------
- js/bosses.js: bloque M4 reescrito (seamParams, seamRef, seamPhaseAt,
  seamCenterAt, seamHalfAt, makeSeam, initSeam, seamGeometry, updateSeam,
  emitSeamCurtains), hitTest, cadencia del canal, armArchivo, comentarios.
- js/config.js: ataques de ESPIRAL y deriva con balanceo de 1 px.
- js/interface.js: drawSpiralSeam sin triangulo ni relleno.
- tools/qa-espiral.js: arnes reescrito, 26 pruebas.
- docs/SESIONES.md y este documento.

Verificacion
------------
- node --check: bosses.js, config.js, interface.js y qa-espiral.js = 0.
- qa-espiral 26/26 (curvatura, anchura fija, balas sobre el muro, fases, seis
  naves, limpieza, sin Archivo en ESPIRAL).
- qa-sprite-atlases 11/11; qa-colmena 6/6; qa-vigia 5/5; qa-taladro 29/29;
  qa-boss-economy 28/28; check-all 4/4; git diff --check OK.
- Navegador Playwright, escena completa 1280x720, servidor local temporal:
  fase 1 durante 9.1 s reales: ancho 132 px constante en tres profundidades,
  centro 565.41..719.96 px, salto maximo 7.84 px/100 ms, error bala-muro
  1.856 px, 23 muestras con nucleo abierto, 0 balas ajenas a la costura.
  fase 2 durante 13.0 s reales: ancho 132 -> 116.16 px, avisos `reverse` y
  `narrow`, direccion de -1 a 1, salto maximo 9.78 px/100 ms, error bala-muro
  3.541 px, 26 muestras con nucleo abierto. Unica salva ajena: la despedida
  del 50 %, 20 balas ascendentes que desaparecen en 1 s.
- Capturas (escena completa, jefe y nave):
  espiral-12.5-fase1-alineada.png
  espiral-12.5-fase2-aviso.png
  espiral-12.5-fase2-estrecha.png
  espiral-12.5-fase2-alineada.png
- Compilacion temporal: scratch/ESPIRAL_costura_temp_12.5.html (reescrita
  tras el ultimo cambio). dist/Eco_Protocolo_Kraken_v3.0.0.html intacta
  (24/11/2026).

Pendiente / limitaciones
------------------------
- Prueba manual del usuario en ventana visible; no se afirma que el combate
  sea divertido ni aprobado.
- El navegador integrado no permite ver la captura en pantalla; las imagenes
  se revisaron con el lector de archivos.
- Se observo un error de renderizado preexistente (`b.homing` de bala
  indefinida en updateEnemyBullets) al observar con invulnervalor 999 y nave
  inmovil con invulnerabilidad 999: la purga por 200 roces vacia el array
  durante la iteracion. No
  procede del corredor y no se toco entities.js en este paso.
- Queda sin jugar una campana completa de CERO o ABISMO con este codigo.
- Sin commit, sin push, sin cambios en SAVE_VERSION, economia, naves ni otros
  jefes.
