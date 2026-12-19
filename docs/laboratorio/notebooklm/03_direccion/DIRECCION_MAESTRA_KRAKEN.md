# Direccion maestra - Eco · Protocolo Kraken

Actualizado: 2026-12-18. Este documento es la constitucion operativa del proyecto.
No cambia canon: el canon vigente vive en `AGENTS.md`. Si algo aqui contradice al
codigo o a `AGENTS.md`, gana `AGENTS.md` y se reporta la diferencia.

## 1. Que es el proyecto

Bullet hell vertical autonomo (HTML5 Canvas + JavaScript modular, sin framework).
El jugador es el invasor; KRAKEN es la defensa organica abandonada del Sector 5;
ECO es una reimpresion incompleta del piloto que reconstruye la nave. Diez Nodos,
cuatro protocolos (CONTENCION, CERCO, CERO, ABISMO), seis naves, rutas, guardianes,
reliquias, Archivo/Codex/Logros y un epilogo opcional (LA SEMILLA).

El objetivo de producto ya no es "anadir sistemas": el juego tiene mas sistemas de
los que su presentacion puede sostener. El objetivo es que **la campana se sienta
como una aventura**, con identidad visual y sonora por Nodo, historia presente y
combate caotico pero legible.

## 2. Estado de propiedad y roles

- **Propietario (Andres)**: decide canon, identidad, contenido nuevo, recompensas,
  licencias y publicacion. Es la unica persona que aprueba cambios de canon o de
  alcance creativo. Tiene la ultima palabra sobre el "que".
- **Direccion / coordinacion (este agente)**: mantiene esta documentacion, propone
  prioridades, descompone el trabajo en paquetes autocontenidos, revisa coherencia
  entre lore, diseno y codigo, coordina la produccion de arte y audita QA. No
  aprueba canon ni contenido nuevo por si sola.
- **Agentes ejecutores**: implementan paquetes de trabajo cerrados, con criterios de
  aceptacion y restricciones explicitas (ver `PAQUETES_TRABAJO_KRAKEN.md` y
  `TRASPASO_NUEVOS_AGENTES_KRAKEN.md`). No proponen canon nuevo dentro del codigo.

Regla corta: el propietario decide, direccion traduce y coordina, ejecucion hace.

## 3. Decisiones creativas vigentes del propietario

Aprobadas el 2026-12-18 (detalle y alternativas en `REGISTRO_DECISIONES_KRAKEN.md`):

1. **Identidad visual HIBRIDA**: pixel art para nave, enemigos, proyectiles,
   combate, animaciones, HUD, objetos y mejoras; ilustracion detallada para
   portadas, retratos de pilotos, escenas clave, revelaciones, finales y
   presentaciones de jefes. Fondos atmosfericos para la arquitectura biomecanica.
2. **Narrativa COMBINADA**: dialogos, intervenciones de ECO, narrativa ambiental,
   ilustraciones, eventos de campana, registros/descubrimientos e informacion
   progresiva de nave y piloto.
3. **Combate CAOTICO**: mas intenso, mas amenazas simultaneas, patrones y
   movimientos variados, combinaciones de enemigos y momentos espectaculares.
   El caos debe ser intencional y legible, no solo "mas balas" o "mas rapido".
4. **La campana es el eje principal**: se estudia y potencia la campana actual; los
   modos secundarios, naves, pilotos y registros se desbloquean de forma progresiva.
   No se reconstruye la campana innecesariamente. Primero se estudia compatibilidad
   de guardado/desbloqueos.

## 4. Problemas percibidos por el propietario (a validar con juego real)

- Fondos pobres u oscuros; poca identidad ambiental por Nodo.
- Historia poco integrada y con pocas escenas narrativas.
- Personalidad audiovisual de enemigos y jefes debil.
- Combates funcionales pero no intensos; falta de "momento".
- Presentacion de jefes simple (hoy es un rotulo de texto de ~3 s).
- Recursos artisticos incoherentes entre si.
- Progresion que no se siente como aventura.

Estos puntos son el brief de direccion, no una verdad medida. La primera tarea de
campo es que el propietario juegue una campana CONTENCION y confirme cuales pesan
mas, en que Nodo y en que momento.

## 5. Principios de trabajo

1. **Mejorar antes que ampliar.** Priorizar lo que ya existe (10 jefes, 15 enemigos,
   rutas, reliquias, lore) antes de crear contenido nuevo.
2. **Canon intocable sin aprobacion.** Toda propuesta que roce canon se eleva al
   propietario con opciones y consecuencias.
3. **Legibilidad primero.** El caos se disena para poder leerse: tell, color, silueta,
   sonido y ritmo. Si no se entiende, no es caos, es ruido.
4. **Coherencia audiovisual por Nodo.** Cada Nodo debe tener huella visual y sonora
   reconocible (fondo, paleta, particulas, tema musical, presentacion de jefe).
5. **Pipeline limpio.** PNG sin perdida -> WebP sin perdida para pixel art; nada de
   sufijos WebP redundantes ni assets huerfanos; todo lo que entra al juego se
   documenta y se valida con las herramientas existentes.
6. **Sin dependencias no declaradas.** Toda dependencia o servicio externo se anota
   con coste, hosting, licencia y plan de caida.
7. **Evidencia antes que afirmacion.** Lo que no se ejecuto no se reporta como hecho.
8. **Documentacion util, no acumulativa.** Un dato vive en un solo documento; el
   resto enlaza.

## 6. Como trabaja la direccion

- Punto de entrada: `docs/README.md` -> este documento -> `ESTADO_ACTUAL_KRAKEN.md`.
- Antes de proponer trabajo: leer `ROADMAP_KRAKEN.md` y `BIBLIA_VISUAL_KRAKEN.md`.
- Cada encargo se entrega como paquete autocontenido en `PAQUETES_TRABAJO_KRAKEN.md`
  (o variante fechada), sin nombrar agentes ni proveedores.
- Cada sesion deja reporte **Cambios / Verificacion / Pendiente / Riesgos** y una
  entrada en `docs/SESIONES.md`.
- Decisiones: se registran en `REGISTRO_DECISIONES_KRAKEN.md` con fecha, quien
  aprueba, alternativas y como revertir.

## 7. Prioridad cuando falten recursos o tiempo

1. Entender canon, reglas y codigo real.
2. Conocer el estado tecnico real (que funciona y que no).
3. Direccion creativa y decisiones aprobadas por el propietario.
4. Problemas y oportunidades principales del producto.
5. Plan de trabajo priorizado.
6. Continuidad documental.

Si hay que sacrificar algo, se sacrifica lo de abajo.

## 8. Que debe hacer el propietario personalmente

- Validar jugando: una campana CONTENCION completa, luego CERO y ABISMO manuales.
- Aprobar o rechazar la interpretacion de la identidad visual (Biblia visual).
- Decidir licencia de codigo, arte y audio.
- Aprobar nombres, textos y presentaciones de jefes que toquen lore visible.
- Decidir si y cuando se publica el repositorio, la portada y el CO-OP.

## 9. Que coordina la direccion

- Roadmap, paquetes de trabajo, criterios de aceptacion y orden de dependencias.
- Coherencia entre lore aprobado, Biblia visual y codigo implementado.
- Produccion de arte: listas de assets, especificaciones, revision de resultados.
- QA: que se ejecuta, cuando y con que evidencia; separar automatizado de manual.
- Este sistema documental y el traspaso a nuevos agentes.

## 10. Que se delega a ejecucion

- Implementacion de codigo acotada a un paquete (archivos listados, criterios claros).
- Produccion de assets segun ficha (pixel art, ilustracion, fondos, audio).
- Redaccion de textos dentro del tono y canon aprobados.
- Ejecucion de QA y reporte con salida literal de comandos.
