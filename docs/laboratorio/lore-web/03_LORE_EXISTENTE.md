# Lore existente (resumen verificado)

Cada bloque indica su fuente. Es un resumen para dar contexto a una IA web, no
una reescritura. La fuente completa de la premisa está en
`docs/LORE_COMPLETO.txt`.

## Premisa (fuente: LORE_COMPLETO.txt)

- El Sector 5 es la quinta cámara de terraformación dentro de KRAKEN, una
  inteligencia abandonada que trabaja para devolver un mundo muerto a la vida.
  El número indica el orden de la cámara dentro del organismo.
- La Navecitas irrumpe en la cámara. KRAKEN interpreta la flota como
  contaminación y activa su defensa; el jugador es el invasor.
- ECO, el núcleo de impresión de la Navecitas, conserva el patrón del piloto y
  reconstruye su nave cuando cae. Las reimpresiones explican los intentos
  repetidos.
- Los 10 Nodos son órganos y procesos de contención; cada uno protege una
  función y deja tecnología recuperable.
- El Nodo 10, KRAKEN · LEVIATÁN, es la defensa terminal: forma cefalópoda
  colosal, blindada. **No es el corazón ni el núcleo vital**.

## Daño anatómico de los Nodos (fuente: LORE_COMPLETO.txt)

Al debilitarse cada Nodo: VIGÍA desarrolla vasos finos sobre la esclerótica
seca; COLMENA pierde el brillo de su ooteca reina; TALADRO parte el pico y
expone el núcleo; ESPIRAL rompe un brazo y desenrolla otro; CARROÑERO pierde el
anillo magnético; GÉMINIS deja un gemelo apagado y al otro sobrecargado; FORJA
abre sus placas; CANCERBERO fractura una mandíbula y apaga un ojo; ORÁCULO
desajusta sus aros y expone la pupila; el Leviatán abre sus placas y deja ver el
núcleo bajo su manto.

## Los diez Nodos (fuente: js/config.js)

| Nodo | Nombre | Título | Frase de intro |
|---|---|---|---|
| 1 | VIGÍA | El ojo que abre el sector | VIGÍA ha fijado su mirada en ti. |
| 2 | COLMENA | La nodriza de los zánganos | Los panales de COLMENA se están abriendo. |
| 3 | TALADRO | La perforadora del anillo | TALADRO está cargando el haz de perforación. |
| 4 | ESPIRAL | La geometría que no termina | ESPIRAL está dibujando una trampa a tu alrededor. |
| 5 | CARROÑERO | El que recoge lo que dejas | CARROÑERO ha activado el campo tractor. |
| 6 | GÉMINIS | Dos núcleos, una sola voluntad | GÉMINIS ha sincronizado sus dos núcleos. |
| 7 | FORJA | El yunque de los anillos | FORJA está templando su blindaje. |
| 8 | CANCERBERO | El perro que caza señales | CANCERBERO ha detectado tu firma térmica. |
| 9 | ORÁCULO | El que ya sabe dónde estarás | ORÁCULO ya ha visto el final de esta pelea. |
| 10 | KRAKEN - LEVIATÁN | La forma que guarda la cámara | La defensa terminal de KRAKEN emerge de la cámara. |

## Guardianes y ecos (fuente: js/config.js)

- Guardianes (8): ALVÉOLO ("la cuna que no cierra"), REVERSO ("la curva que
  recuerda"), SINCRO ("el pulso doble"), BASTIÓN ("la compuerta móvil"),
  PRESAGIO ("la pupila anterior"), CÁMARA VESTIGIAL ("el archivo que respira"),
  CRISOL ("el molde que se cierra"), ANTÍFONA ("la respuesta que llega antes").
- Ecos (3): deriva de la primera señal, salva que llegó tarde, última señal.
  Reimprimen una trayectoria guardada, sin cuerpo ni daño.
- Discrepancia resuelta: `LORE_COMPLETO.txt` ya menciona los 8 guardianes. El
  código y el Bestiario muestran los mismos 8.

## Naves (fuente: js/config.js y LORE_COMPLETO.txt)

VEGA (equilibrada, LECTURA), TITÁN (fortaleza, YUNQUE), ESPECTRO (cazador,
VER), AURORA (soporte, VIGÍA), QUÁSAR (artillería, ASEDIO), NOVA (asalto,
PREDICT). Son cascos de la flota invasora con tecnología recuperada; se
desbloquean al avanzar la campaña.

## Reliquias (fuente: js/config.js)

Una por Nodo: OJO DE VIGÍA, ALVÉOLO DE COLMENA, BROCA DE TALADRO, HÉLICE DE
ESPIRAL, GARRA DE CARROÑERO, NÚCLEOS DE GÉMINIS, CRISOL DE FORJA, FAUCES DE
CANCERBERO, PRISMA DE ORÁCULO, TENTÁCULO DE LEVIATÁN. Sus efectos duran solo la
incursión; el Archivo conserva cuáles se recogieron.

## Impresiones de piloto (fuente: js/config.js)

Cuatro `PILOT_IMPRINTS`, elegibles en el Hangar y mostradas en el HUD:

| Clave | Nombre visible | Descripción |
|---|---|---|
| `base` | Impresión Cero-5 | Sin modificadores: conserva la experiencia y los récords puros. |
| `vigia` | Impresión Vigía | En FOCO, ralentiza 15% las balas cercanas. DASH recarga 15% más lento. |
| `carronera` | Impresión Carroñera | GRAZE cercano da chatarra extra y DASH recarga 15% más rápido. -1 escudo máximo, mínimo 1. |
| `fractura` | Impresión Fractura | Al romper SELLO o perder escudo, limpia balas cercanas y aumenta la cadencia durante 3 s. |

`Cero-5`: **sin origen documentado**. Solo aparece en `js/config.js`, `index.html` y `tools/PROMPTS_ARTE_ECO_KRAKEN.md`; el código no explica el nombre.

## Glosario de términos parecidos

| Término | Definición de una línea | Fuente |
|---|---|---|
| ECO | Núcleo de impresión de la Navecitas; lo que imprime cada vez es una reimpresión incompleta del piloto, no una asistente humana. | `docs/LORE_COMPLETO.txt:4`; `01_CANON_CORTO.md` |
| Memorias de ECO (Taller) | Los cuatro textos comprables en el Taller: `chamber`, `directive`, `echo` y `quiet` (este último requiere vencer el Nodo 10). | `js/config.js` (`ECO_LOGS`) |
| Memorias del LEVIATÁN | Las tres memorias que ECO archiva del LEVIATÁN: REFUGIO, PRESIÓN y FRACTURA. | `js/config.js` (`LEVIATHAN_MEMORIES`) |
| Huella del HUD (`MEMORIA ECO N/12`) | Contador de la huella acumulada de incursiones en `genomeArchive.summary.total`, con tope 12. | `js/interface.js` |
| Ecos | Los tres registros de reimpresión sin cuerpo ni daño que reproducen una trayectoria de una incursión anterior. | `js/config.js` (`ECHO_RECORDS`) |
| Desenlace `echo` | Final “ECO ELIGE ESPERAR” de la Ruta de la memoria: las tres memorias del LEVIATÁN y el registro del silencio permiten a ECO interrumpir la orden de cierre; no borra la defensa ni decide por el piloto. | `js/config.js`; `js/director.js` |

## Desenlaces (fuente: js/config.js)

- `repair`: "LA CÁMARA VUELVE A RESPIRAR".
- `breach`: "UNA SEÑAL ATRAVIESA EL MANTO".
- `echo`: "ECO ELIGE ESPERAR".
- `discharge`: "LA CÁMARA SE VACÍA".
- Además, CERO registra su propia marca al vencer.

Cómo se alcanzan (fuente: js/director.js): `repair` por defecto (o mayoría de
rutas protegidas), `breach` con al menos 2 rutas de presión, `echo` con el
registro `quiet` y todas las memorias del LEVIATÁN, `discharge` en el modo
descarga.

## Memorias de ECO (fuente: js/config.js, ECO_LOGS)

Cuatro textos comprables en el Taller: `chamber`, `directive`, `echo` y `quiet`
(este último requiere vencer el Nodo 10). No se reproducen aquí enteros para no
descontextualizarlos; están en el código y el Archivo.

## Archivo (fuente: js/interface.js)

Subpáginas: RESUMEN, DIARIO, MAPA DE PRESIÓN, ATLAS DE CICATRICES, ANATOMÍA
TERMINAL, REGISTRO DE PROTOCOLOS. Pliegues: reliquias, hitos, memorias del
LEVIATÁN, lectura de KRAKEN, registro forense, muestras testigo, desenlaces,
memorias recuperadas y sala de escucha.
