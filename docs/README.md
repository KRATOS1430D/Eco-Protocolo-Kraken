# Guía de documentos

Usa el código y las pruebas actuales como referencia técnica. Los informes fechados describen el estado de su fecha, aunque no tengan un aviso repetido en cada página.

## Direccion y continuidad (empezar aqui para trabajo creativo)

Documentos creados el 2026-12-18 para que cualquier agente pueda asumir la
direccion sin la conversacion original. Leer en este orden:

1. [`direccion/DIRECCION_MAESTRA_KRAKEN.md`](direccion/DIRECCION_MAESTRA_KRAKEN.md): mision, roles, principios, decisiones creativas vigentes.
2. [`direccion/ESTADO_ACTUAL_KRAKEN.md`](direccion/ESTADO_ACTUAL_KRAKEN.md): veredicto honesto, brechas reales y oportunidades.
3. [`direccion/REGISTRO_DECISIONES_KRAKEN.md`](direccion/REGISTRO_DECISIONES_KRAKEN.md): que esta aprobado (incluidas las respuestas PD1-PD8), que no, y como revertir.
4. [`direccion/ROADMAP_KRAKEN.md`](direccion/ROADMAP_KRAKEN.md): fases F0-F7 y orden recomendado.
5. [`direccion/BIBLIA_VISUAL_KRAKEN.md`](direccion/BIBLIA_VISUAL_KRAKEN.md): identidad hibrida aprobada en principios; estilo a validar con piezas de concepto; identidad por Nodo sujeta a validacion visual.
6. [`direccion/PLAN_PRODUCCION_ARTE_KRAKEN.md`](direccion/PLAN_PRODUCCION_ARTE_KRAKEN.md): lotes de arte priorizados (Lote A alineado al concepto VIGIA).
7. [`direccion/PIPELINE_ASSETS_KRAKEN.md`](direccion/PIPELINE_ASSETS_KRAKEN.md): como producir, registrar y validar assets; notas de formato del corte VIGIA.
8. [`direccion/PAQUETES_TRABAJO_KRAKEN.md`](direccion/PAQUETES_TRABAJO_KRAKEN.md): paquetes autocontenidos WP-01 a WP-14.
9. [`direccion/TRASPASO_NUEVOS_AGENTES_KRAKEN.md`](direccion/TRASPASO_NUEVOS_AGENTES_KRAKEN.md): onboarding corto para un agente nuevo.
10. [`direccion/PRESENTACION_DIRECCION_ETAPA_1.md`](direccion/PRESENTACION_DIRECCION_ETAPA_1.md): presentacion ejecutiva de PD1-PD8, clasificacion P/D, formato de fondos, alcance del corte VIGIA y criterios de aceptacion (revisada por el propietario; respuesta en el Registro).
11. [`direccion/CONCEPTO_VISUAL_VIGIA.md`](direccion/CONCEPTO_VISUAL_VIGIA.md): paquete de concepto del corte VIGIA (Nodo 1) pendiente de aprobacion del propietario: ambiente, fondo/capas, zonas seguras, luz, apertura, presentacion, cierre, auditoria de recursos, 3 assets nuevos, especificaciones tecnicas y criterios de aceptacion.
12. [`direccion/EXPERIENCIA_Y_NAVEGACION_KRAKEN.md`](direccion/EXPERIENCIA_Y_NAVEGACION_KRAKEN.md): inventario de pantallas/estados con clasificacion 1-5, mapa de experiencia, viaje del jugador, arquitectura de navegacion propuesta y wireframes de baja fidelidad.
13. [`direccion/CAMPANA_Y_NARRATIVA_KRAKEN.md`](direccion/CAMPANA_Y_NARRATIVA_KRAKEN.md): sistema narrativo propuesto, matriz de los diez Nodos (canon / implementado / propuesto), plantilla de estructura de Nodo, presentacion progresiva de naves y re-evaluacion de VIGIA.
14. [`direccion/PROGRESION_TECNICA_Y_ROADMAP_KRAKEN.md`](direccion/PROGRESION_TECNICA_Y_ROADMAP_KRAKEN.md): sistema de progresion/desbloqueos, analisis de compatibilidad v14, arquitectura tecnica (existe/reutilizar/modificar/nuevo), matriz de necesidades visuales y roadmap por fases con puertas de aprobacion.

## Para continuar el proyecto (estado tecnico)

1. [`ESTADO_ACTUAL.md`](ESTADO_ACTUAL.md): alcance implementado, evidencia automatizada y pendientes antes de publicar.
2. [`RUTA_2.md`](RUTA_2.md): entregables y estado de cada paso.
3. [`SESIONES.md`](SESIONES.md): registro cronológico reciente, con comandos y resultados.
4. [`DESPLIEGUE_F3.md`](DESPLIEGUE_F3.md): opciones y requisitos para alojar el relay CO-OP.
5. [`INVENTARIO_RECURSOS.md`](INVENTARIO_RECURSOS.md): recursos visuales registrados.

## Informes y material de referencia

Estos documentos son útiles como evidencia, análisis o contexto de diseño, pero no prueban por sí solos el estado actual del código:

- Auditorías: `AUDITORIA_*.md`, `PROJECT_WIDE_AUDIT.md`, `CORE_BOSSES_PATTERN_AUDIT.md` y `REGLAS_OBSOLETAS.md`.
- Propuestas y planes: `PLAN_*.md`, `ROADMAP_V3_1.md`, `PROPUESTA_*.md`, `ESPIRAL_*DISENO*.md`.
- Transferencias y prompts: `HANDOFF_*.md`, `TRASPASO_*.md`, `TRANSICION_OTRO_AGENTE.txt`, `PROMPT_*.md` y `PRONT_COMPLETO.txt`.
- Registros antiguos: `REGISTRO_SESIONES.md`, `expediente/` y `_archivo/`.
- Multijugador: `MULTIJUGADOR_ARQUITECTURA.md` y `MULTIJUGADOR_PROTOCOLO.md` guardan propuestas previas de diseño/protocolo. La implementación actual está en `js/multiplayer.js` y `server/`; contrasta siempre esos archivos y las pruebas vigentes.
- `QA_REPORT.md` es un cuaderno de fases de 2026, no el tablero de QA actual. Para el último resultado registrado, ve a `SESIONES.md` y ejecuta los comandos del README cuando necesites una pasada nueva.

No se eliminó el historial: se conserva para rastrear decisiones y evidencia. Antes de reutilizar una propuesta, confirma que sigue aprobada y no contradice `AGENTS.md` ni el código.

## Archivo local pendiente de excluir

`opencode.json` contiene configuración local de herramientas y rutas del perfil del equipo. Está incluido en el historial rastreado de Git; `.gitignore` ya lo excluye para el futuro, pero Git seguirá versionándolo hasta que se retire del índice. No publiques el repositorio antes de resolverlo y revisar el historial que ya existe.

## PWA y Service Worker local

- `sw.js` se registra solo en HTTPS del mismo origen. En `localhost`/`127.0.0.1` queda apagado por defecto.
- Prueba local: `http://localhost:8000/?sw=1` registra `./sw.js`; `...?sw=0` lo desregistra. Si hace falta limpiar la caché, bórrala desde DevTools.
- Sube `CACHE_VERSION` en `sw.js` cuando cambien `index.html`, el manifest, el shell o cualquier asset que deba invalidarse. Al activarse, el SW borra las cachés `eco-kraken-*` anteriores.
