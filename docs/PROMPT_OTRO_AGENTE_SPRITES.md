PROMPT PARA OTRO AGENTE — SPRITES Y PORTADA DE FASE 6 (PROTOCOLO CERO)

Mision: implementar las imagenes y la capa visual pendiente para Fase 6. El paso de codigo basico ya esta iniciado (`js/core.js`: registro de ataque; `js/bosses.js`: `readPlayer`; `js/interface.js`: sello `.seal-cero`; `css/game.css`: `.seal-cero`; `assets/portada.jpg`: actualizado con propuesta). No toques el balance ni las reglas de juego. Solo implementa la capa visual.

Archivos que puedes tocar (solo estos):
- `assets/portada.jpg` (o crear `assets/portada-cero.jpg` / `.png` si no haces dinamica).
- `assets/sprites/atlases/ui-icons.png` (si agregas celda de sello).
- `assets/sprites/atlases/manifest-combat-effects-ui.json` (si agregas celda).
- `assets/sprites/proposals/` (propuestas de jefes/guardianes que falten).
- `assets/sprites/atlases/` (atlas activos, SOLO con visto bueno del usuario y sin reemplazar los 11 integrados actuales: VIGIA, COLMENA, TALADRO, ESPIRAL, CARROÑERO, GEMINIS, FORJA, CANCERBERO, ORACULO, LEVIATAN + 6 guardianes).
- `js/interface.js`: `drawEcosystemState()` o `archiveMarkup()` (solo para agregar referencia al sello o a la portada dinamica; NO modifiques la logica de `archiveMarkup` existente sin consultar).
- `index.html`: referencia a portada (solo si creas `assets/portada-cero.jpg`).
- `css/game.css`: estilos para portada dinamica (si creas `.seal-cero` o variantes nuevas; NO modifiques `.seal-cero` existente sin consultar).
- `docs/GUIA_SPRITES_FASE6.md`: actualiza con lo hecho.

Archivos que NO debes tocar:
- `js/config.js`, `js/core.js`, `js/bosses.js`, `js/director.js`, `js/entities.js` (el codigo de juego esta cerrado para esta fase).
- `Eco_Protocolo_Kraken.html` (lo regenero yo con `build-standalone.ps1`).
- `proyecto/` (lo sincronizo yo).
- `legacy/` (referencia historica; NO usar como fuente de mecanicas nuevas).

Canon invariable (NO inventes):
- Nombre: Eco - Protocolo Kraken.
- Sector 5 es la quinta camara de terraformacion de KRAKEN (IA defensiva abandonada).
- KRAKEN es organismo defensivo; ECO es reimpresion incompleta; jugador es invasor.
- Nodo 10 = KRAKEN - LEVIATAN (defensa terminal, NO corazon del sistema).
- 10 Nodos; fases escalonadas; Amenaza separada del score.
- Protocolo Cero: 1 vida, escudo max 1, sin vidas extra, TITAN sin escudo inicial, multiplicador x3.00, record separado, sin rescate, sin mejoras del Taller aplicadas, sin contramedidas.
- Texto en espanol natural, cercano, ASCII puro, sin tildes ni simbolos de mojibake.
- Todo sin backend, sin red, sin frameworks, sin dependencias externas.
- No agregar jefes, naves, armas ni biomas nuevos.

Contrato especifico (lo que debes entregar):

1. PORTADA (uno de los dos, confirma con el usuario antes):
   a) DINAMICA (`drawEcosystemState` en `js/interface.js`):
      - Usa `assets/portada.jpg` como base.
      - Modifica con Canvas (`getImageData` / `putImageData`) segun `NK.save.data`:
        - Nodos derrotados (`save.bosses`) = cicatrices organicas visibles en KRAKEN.
        - Rutas de presion (`state.routeHistory` o `save.milestones`) = fracturas en zonas especificas.
        - Victoria de LEVIATAN (`save.leviathanMemories`) = halo menta sutil alrededor del nucleo.
        - Protocolo Cero completado (`save.endings` incluye `final-discharge` o `cero`) = variante de color (indigo mas profundo, menta mas brillante) aplicada con Canvas (`filter` o `tint`).
      - El archivo `assets/portada.jpg` NO debe ser reemplazado; solo se modifica en Canvas antes de mostrar.
      - Archivo a modificar: `js/interface.js` (funcion `drawEcosystemState` o similar).

   b) ESTATICA (si no se hace dinamica):
      - Crea `assets/portada-cero.jpg` (o `.png`) con la variante de color para Cero.
      - Actualiza `index.html` (`landing-art`) para que apunte a esta portada cuando `NK.state.diff && NK.state.diff.cero` sea true (requiere cambio minimo en `js/core.js` o `js/interface.js` para cambiar `src`; pero NO modifiques la logica del juego sin consultar).
      - Si no sabes como hacer el cambio dinamico sin romper nada: NO toques `index.html`; solo crea el archivo `assets/portada-cero.jpg` y documentalo en `docs/GUIA_SPRITES_FASE6.md` para que otro paso lo integre.

2. VARIANTES DE HUD / SELLO (`.seal-cero`):
   - `assets/sprites/atlases/ui-icons.png` ya tiene una rejilla 4x4. Si quieres agregar un icono para el sello de Cero, agrega una celda nueva en la rejilla y actualiza `assets/sprites/atlases/manifest-combat-effects-ui.json` con la posicion de la celda.
   - NO reemplaces el atlas existente sin hacer una copia de seguridad primero.
   - `css/game.css` ya tiene `.seal-cero`. NO modifiques ese estilo sin consultar.

3. VARIANTES DE JEFES / GUARDIANES (`assets/sprites/proposals/`):
   - Segun `docs/DIRECCION_VISUAL_Y_BESTIARIO.md`: los jefes tienen 3 estados graficos: intacto, tejido abierto al 50% de vida, desintegracion pixelada al ser derrotado (3,4 s de animacion).
   - Si faltan hojas de propuestas para alguno de los 10 jefes (`assets/sprites/proposals/bosses-v3/`), completa la hoja 4x4 (16 poses) para ese jefe. Cada celda debe ser 313 px (segun `docs/REGISTRO_SESIONES.md`).
   - Para los 6 guardianes (`ALVEOLO`, `REVERSO`, `SINCRO`, `BASTION`, `PRESAGIO`, `CAMARA VESTIGIAL`): si faltan variantes de dano (50%) o colapso, agrega las hojas correspondientes en `assets/sprites/proposals/guardians-v1/`.
   - NO integres los atlas nuevos en `assets/sprites/atlases/` sin visto bueno del usuario. Solo crea las propuestas y actualiza `docs/GUIA_SPRITES_FASE6.md` con el estado.

4. DOCUMENTACION:
   - Al terminar, actualiza `docs/GUIA_SPRITES_FASE6.md` con: archivos tocados, cambios realizados, comandos ejecutados (`node --check`, `git diff --check`, `build-standalone.ps1`), resultado de la verificacion, y lo que queda pendiente.
   - No hagas commit; deja los cambios locales para que el usuario los revise.

Verificacion obligatoria antes de entregar:
- `node --check` en cualquier archivo `.js` que toques.
- `git diff --check` limpio (sin errores de espacios o lineas en blanco).
- `assets/portada.jpg` intacto (no reemplazado por imagen rota) a menos que crees `assets/portada-cero.jpg`.
- `Eco_Protocolo_Kraken.html` sin recursos locales rotos (no enlaces a archivos que no existan).
- No uses `Math.random()` para nuevas decisiones; usa `NK.rng`.

Restricciones duras:
- NO agregues nuevos jefes, naves ni armas.
- NO toques `js/config.js` (ya esta revertido; cualquier cambio a reglas requiere visto bueno).
- NO toques `js/core.js`, `js/bosses.js`, `js/director.js`, `js/entities.js` sin consultar primero; solo puedes agregar funciones auxiliares (`drawEcosystemState`) sin modificar la logica del juego.
- Si creas nuevos sprites, manten la paleta: abismo indigo, hueso, coral vascular, cobre, bioluminiscencia menta.
- Todo en espanol, ASCII puro, sin tildes combinadas.

Estado actual de los archivos (para referencia):
- Directorio de trabajo: `C:\Users\ANDRES ESTEBAN\OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken - copia`.
- `assets/portada.jpg`: ya actualizado con propuesta (`portada-propuesta-v2.png`).
- `assets/sprites/atlases/`: 10 jefes + 6 guardianes integrados (segun registro 2026-10-24).
- `assets/sprites/proposals/bosses-v3/`, `assets/sprites/proposals/guardians-v1/`, `assets/sprites/proposals/ships-enemies-v1/`: propuestas sin integrar.
- `docs/PROPUESTA_ECOSISTEMA_VIVO.md`: propuesta de portada dinamica pendiente.
- `docs/GUIA_SPRITES_FASE6.md`: esta guia.

Si una decision es ambigua, DETENTE y pregunta al usuario. No inventes balance ni cambies nombres de archivo sin consultar.
