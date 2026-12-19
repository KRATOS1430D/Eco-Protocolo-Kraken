# Estado actual - Eco · Protocolo Kraken (lectura de direccion)

Actualizado: 2026-12-18. Fuente de verdad tecnica: codigo en `js/`, `css/`,
`index.html` y pruebas vigentes. El detalle tecnico resumido vive en
`docs/ESTADO_ACTUAL.md`; este documento no lo duplica: lo interpreta para decidir.

## 1. Veredicto honesto

El proyecto esta **tecnicamente maduro y creativamente a medias**. Tiene mucho mas
sistema del que aparenta en pantalla: 10 Nodos con jefes propios, 14 tipos de
enemigo, guardianes, rutas con bifurcaciones, reliquias, adaptacion de KRAKEN,
relectura en CERO, zona negada en ABISMO, seis naves, Archivo/Codex/Logros, musica
generativa por jefe y un lore escrito con identidad clara. La calidad automatizada es
amplia: `node tools/check-all.js` paso 4/4 el 2026-12-18 (9 modulos, ~50 scripts de
QA, `git diff --check`, referencias).

Pero el **producto percibido** no esta a la altura del producto construido. El
propietario lo resume bien: fondos pobres, poca identidad por Nodo, historia poco
integrada, jefes con presentacion debil, combates que no se sienten intensos, arte
incoherente y progresion que no se siente aventura. El codigo confirma esas
percepciones en su mayoria. No es un problema de cantidad de features: es un
problema de **presentacion, identidad y ritmo**.

No es un lanzamiento publicable todavia: faltan validacion manual de CERO/ABISMO,
revision movil, regenerar el HTML autonomo, licencias, capturas reales y (si se
anuncia) despliegue del CO-OP.

## 2. Que existe y funciona (confirmado por codigo y QA automatizado)

- **Campana** como modo por defecto (`runMode: 'campana'`), con prologo opcional
  LA SEMILLA (Nodo 0), 10 Nodos, oleadas, Amenaza, rutas, guardianes, reliquias,
  muertes/rescate y desbloqueos progresivos.
- **Modos**: campana, descarga (solo organos), recitados (Camara de Recitados),
  calibracion diaria y LA SEMILLA. Practicamente todos los modos de combate
  comparten el mismo motor de campana; cambian reglas y desbloqueos.
- **Protocolos**: CONTENCION, CERCO, CERO (1 vida, 1 escudo, x3.00, relectura por
  patron, record separado) y ABISMO (2 vidas, 2 escudos, zona negada, guardianes
  antes de jefe, record separado).
- **Jefes**: 10 con lore, intro de una linea, fases, patrones con tell, memoria de
  muertes ("KRAKEN RELEE"), adaptacion por genoma, tema musical generativo
  (`jefe-1`..`jefe-10`) y reliquia. Sonido por sintesis (WebAudio/SFX), sin archivos
  de audio pesados.
- **Enemigos**: 14 tipos con nombre, color, rol y afinidad; 8 guardianes menores.
- **Meta-progresion**: chatarra, Taller, naves, kits, Archivo, Codex, Bestiario,
  Logros, genoma, memoria de ECO, rutas de presion y finales.
- **Guardado**: v14 con migraciones; `records.cero` y `records.maximo` separados.
- **Multijugador**: CO-OP PvE experimental 2-4 pilotos, relay WebSocket en
  `server/`, host-autoritativo. Sin despliegue publico confirmado.
- **Arte**: atlas de sprites WebP/PNG por entidad, guardianes, reliquias, efectos,
  HUD, botones, ports de naves; portada y portada de ABISMO. ~195 PNG (112 MB) y
  ~170 WebP (7,6 MB) mas JSON de manifiesto.

## 3. Brechas reales frente a la percepcion del propietario

Estas son brechas observadas en el codigo, no solo opiniones:

1. **Fondo unico global.** `buildBackground()` construye un solo degradado
   (`#111728` -> azul oscuro) con un brillo radial que solo depende de cicatrices,
   una rejilla tenue, nebulosa procedural y estrellas. No hay fondo ni atmosfera
   propia por Nodo. `chamberWear` escala con `nodeIndex` pero es un matiz, no una
   identidad. Resultado: los 10 Nodos se ven "en la misma camara oscura".
2. **Presentacion de jefe = rotulo de texto.** `showBossIntro()` inyecta un `div`
   con "NODO XX - CONTACTO HOSTIL / nombre / intro" durante ~2,5 s y lo quita. No
   hay escena, retrato, silueta, musica dedicada de entrada ni consecuencia
   narrativa. El lore de jefes es rico pero queda en codigo/Archivo.
3. **Historia fragmentada.** EL lore existe en `docs/LORE_COMPLETO.txt` y en el
   Archivo/Codex/Recitados, pero durante la campana la historia llega en toasts
   ("KRAKEN ADAPTA...", "ECO REIMPRIME..."), lineas de intro y banners. No hay
   escenas entre Nodos ni momentos narrativos con peso visual.
4. **Enemigos con identidad desigual.** Tienen nombre, color y tipo, pero la
   diferenciacion visual/audiovisual depende de siluetas pixel y SFX sinteticos
   compartidos; el "tell" de jefe esta muy trabajado, el de enemigo comun mucho
   menos. El caos existe (oleadas + patrones) pero la lectura en pantalla no.
5. **Recursos artisticos incoherentes.** Conviven atlas pixel, portadas de alta
   definicion, fondos procedurales y UI CSS; no hay una guia de estilo aplicada que
   los una. Faltan piezas de ilustracion (retratos, escenas, presentaciones) que la
   direccion hibrida ya definio.
6. **Progresion con poca narrativa de aventura.** Desbloqueos y mejoras son
   numeros y listas; no hay celebracion escenica del avance (llegada a un Nodo,
   victoria, descubrimiento) que conecte mecanica con relato.

## 4. Oportunidades de alto impacto y bajo riesgo

- **Capa atmosferica por Nodo** (fondo/tinte/particulas/vineta) reutilizando el
  canvas actual: no exige reescribir el motor de juego.
- **Presentacion de jefe hibrida**: escena de entrada con ilustracion/silueta +
  nombre + frase, una vez por Nodo; el combate no cambia.
- **Primera impresion de VIGIA**: portada -> apertura -> primer Nodo con una
  senal narrativa clara de que KRAKEN te observa.
- **Escenas narrativas entre Nodos** con las ilustraciones ya previstas (1-2 por
  Nodo) y texto breve, saltables.
- **Ritmo de oleadas/rutas** para que el caos sea legible y tenga "momentos"
  (oleada firma, mini-climax antes de jefe).
- **Aplicar la Biblia visual** a los assets existentes antes de generar nuevos.

## 5. Contradicciones y deudas documentales detectadas

- `docs/HANDOFF_PRINCIPAL.md` y otros handoffs estan desactualizados frente al
  codigo actual; no usarlos como fuente de estado.
- `js/assets.js` conserva un comentario obsoleto sobre "placeholders" pese a que
  existen atlas de ABISMO y reliquias.
- `dist/Eco_Protocolo_Kraken_v3.0.0.html` es del 2026-12-16 y no refleja el codigo
  del 2026-12-18; ademas esta ignorado por Git. Regenerar antes de distribuir.
- `opencode.json` sigue rastreado por Git aunque `.gitignore` ya lo excluye; hay
  rutas locales del perfil en el historial. No publicar antes de resolverlo.
- `sync_proyecto.py` es PowerShell con extension `.py` y no forma parte del flujo
  activo; no tratarlo como script Python.
- `server/protocol.js` conserva un protocolo antiguo de dos pilotos; la
  implementacion vigente es `server/relay.js` + host autoritativo.
- Documentos historicos (`ROADMAP_V3_1.md`, `PLAN_ACCION.md`, `DECISIONES_*.md`,
  `VISION_RETOMA.md`) mezclan decisiones superadas; se conservan como archivo.
- La rama `feature/colmena-redesign` esta muy por delante de `main`; el trabajo de
  direccion no debe perder ese historial.

## 6. Evidencia de esta sesion (2026-12-18)

- Ejecutado: `node tools/check-all.js` -> `Total: 4/4 passed` (9 modulos OK,
  scripts QA OK, `git diff --check` OK, referencias OK).
- NO ejecutado en esta sesion: `npm --prefix server test`, pruebas manuales en
  navegador/movil, partida jugada. La ultima pasada del servidor registrada en
  `docs/SESIONES.md` dio salida 0; no se re-ejecuto aqui.
- Contexto: HEAD `4016bad` (2026-12-18 01:08 -0500), rama
  `feature/colmena-redesign`; arbol de trabajo con cambios de documentacion sin
  commitear.

## 7. Lo que falta antes de publicar (heredado, vigente)

1. Campana manual completa de CERO y de ABISMO; revision en movil.
2. Regenerar y verificar el HTML autonomo.
3. Licencias de codigo, arte y audio.
4. Si se anuncia CO-OP por Internet: desplegar y probar el relay real.
5. Capturas reales y portada del repositorio acordes a la version actual.
