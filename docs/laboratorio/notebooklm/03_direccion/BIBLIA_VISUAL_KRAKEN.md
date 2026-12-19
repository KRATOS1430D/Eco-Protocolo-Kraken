# Biblia visual - Eco · Protocolo Kraken

Actualizado: 2026-12-18. Documento de direccion creativa. Estado: principios e
identidad hibrida aprobados por el propietario (PD2, 2026-12-18); el estilo
definitivo se valida con piezas de concepto reales y las asignaciones por Nodo
siguen siendo propuesta de direccion hasta esa validacion. No sustituye al canon
ni a `docs/DIRECCION_VISUAL_Y_BESTIARIO.md` (que queda como referencia historica
de bestiario; si hay conflicto, decide el propietario).

## 1. Idea visual

KRAKEN es un organismo defensivo biomecanico que terraforma una camara entera.
No es un dungeon: es el interior vivo de una maquina-organo abandonada. El jugador
es un intruso pequeno frente a una arquitectura que lo detecta, lo registra y
cambia. ECO es una reimpresion incompleta: su presencia visual es precaria,
reconstruida, con senales de fallo y memoria.

La estetica **hibrida** separa dos registros y los hace convivir:

- **Registro 1 - Pixel art arcade**: todo lo que se juega (nave, enemigos,
  proyectiles, impactos, objetos, mejoras, HUD, iconos). Legible, duro, con
  silueta clara y color funcional.
- **Registro 2 - Ilustracion atmosferica**: todo lo que se contempla y narra
  (portadas, retratos, escenas clave, revelaciones, finales, presentaciones de
  jefe, fondos de Nodo). Pintura digital con profundidad, luz y materia organica.
- **Puente**: el HUD y la interfaz usan tipografia y marcos sobrios (CSS) que
  enlazan ambos registros; los fondos pueden llevar encima capas pixel/particulas
  para que la accion no parezca pegada sobre una imagen fija.

Regla de oro: **el gameplay nunca se ve borroso; la atmosfera nunca se ve plana.**

## 2. Paleta

Paleta base historica (se conserva su espiritu; no es dogma cerrado):

| Uso | Color | Hex |
|-----|-------|-----|
| Fondo profundo / noche de camara | azul-carbon | `#111728` |
| Texto, hueso, luz neutra | hueso calido | `#e8e2d2` |
| Acento organico / ECO / calor | ambar | `#d19a62` |
| Acento tecnologico / escudo / lectura | turquesa | `#78d8c2` |
| Peligro / tejido / herida | granate | `#a84e58` |

Tonos oscuros ligados a **LA SEMILLA** (prologo): tierra humeda, verde-negro,
ambar apagado. Tonos gris-azulados para **naves** (casco humano/industrial) que
contrasten con el interior organico de KRAKEN.

Reglas de color:
- Cada Nodo tiene **un color dominante** y un acento, derivados de la paleta, con
  su lectura de peligro coherente (los proyectiles enemigos deben leerse siempre
  como amenaza, sin mezclarse con el fondo).
- El jugador y sus proyectiles son siempre los mas luminosos/legibles del cuadro.
- El turquesa `#78d8c2` es la senal de ECO/escudo/lectura; el ambar `#d19a62` es
  ECO/memoria/recompensa; el granate `#a84e58` es herida/peligro organico.
- Evitar veteranias de un solo color que borren la paleta; el contraste es
  funcional (gameplay) y atmosferico (fondo).

## 3. Norma de pixel art (registro 1)

Obligatorio para todo asset de gameplay:
- Fondo transparente real (alfa 0), sin marcos ni cajas.
- Bordes pixel duros; sin antialiasing, sin blur, sin degradados sucios, sin
  sombras suaves, sin texto incrustado, sin marcas de agua.
- Rejilla uniforme y escala entera (sin reescalados fraccionarios).
- Silueta reconocible a tamano real; lectura en 1-2 colores de valor.
- Separacion transparente de al menos 2 px entre celdas de atlas cuando aplique.
- Export: PNG sin perdida -> WebP sin perdida. Mismo tamano, sin recompresion con
  perdida. El WebP no debe anadir sufijos redundantes en el nombre.
- Los atlas se empaquetan con las herramientas del proyecto
  (`tools/process-sprite-atlases.py` u equivalente vigente) y se validan.

No aplica a ilustraciones ni fondos: esos usan su propio registro.

## 4. Norma de ilustracion y fondos (registro 2)

- Pintura digital atmosferica: profundidad por capas, luz direccional, materia
  organica (tejido, hueso, membrana, metal corroido, fluidos), niebla/vapor,
  particulas. Evitar fondos planos o degradados vacios.
- Fondos de Nodo: composicion vertical pensada para jugador abajo y jefe arriba;
  zona central despejada para que la accion se lea; detalle en bordes y fondo.
- Ilustraciones de jefe: presencia, escala y actitud; el jefe debe sentirse un
  organo con funcion, no un monstruo generico. Pueden incluir vegetacion organica
  del Nodo, pero sin texto ni UI incrustada.
- Retratos de piloto: seis naves/pilotos con caracter propio, vestuario y paleta
  coherentes con el registro de naves gris-azul.
- Escenas narrativas: momentos concretos del lore aprobado; nada que contradiga
  `AGENTS.md`.
- Formato: alta resolucion, sin perdida (PNG maestro), derivados WebP/AVIF segun
  peso y uso; documentar dimensiones y punto de uso.

## 5. Identidad por Nodo (propuesta de direccion, sujeta a validacion visual)

Cada Nodo = un organo/funcion de la camara con huella propia en fondo, color,
particulas, sonido y presentacion de jefe. Los temas musicales ya existen
(`jefe-1`..`jefe-10`); esta propuesta alinea lo visual. El primer corte es VIGIA
(Nodo 1); su concrecion vive en `CONCEPTO_VISUAL_VIGIA.md` y no modifica canon.

| Nodo | Jefe | Funcion / tema | Atmosfera visual | Dominante + acento |
|------|------|----------------|------------------|--------------------|
| 0 | LA SEMILLA (prologo) | origen, raiz | tierra humeda, raiz, luz ambigua | verde-negro + ambar |
| 1 | VIGIA | sensor que te detecta | camara de lentes y membranas, "mirada" | azul-carbon + turquesa |
| 2 | COLMENA | enjambre / incubacion | panales, celdas, sacos palpitantes | ambar + granate |
| 3 | TALADRO | perforacion / mineria organica | tuneles, barrenas, chispas, polvo | gris-oxido + ambar |
| 4 | ESPIRAL | membrana de navegacion | anillos, helix, corrientes | turquesa + azul |
| 5 | CARRONERO | chatarra / reciclaje | desguace, imanes, restos flotantes | oxido + granate |
| 6 | GEMINIS | dos nucleos sincronizados | simetria doble, valvulas, pulso | hueso + turquesa |
| 7 | FORJA | templado / blindaje | hornos, metal al rojo, yunque | granate + ambar |
| 8 | CANCERBERO | guardian de puertas | compuertas, sellos, tres cabezas | azul-carbon + hueso |
| 9 | ORACULO | prevision / vision | ojos, espejos, profecia | turquesa + hueso |
| 10 | KRAKEN - LEVIATAN | defensa terminal | mole biomecanica, profundidad abisal | azul profundo + granate |
| - | ABISMO (`maximo`) | archivo de invasores | capa de "zona negada" y guardianes | oscuro + turquesa |

Nota: la asignacion tematica es una propuesta de direccion basada en el lore y los
nombres existentes; debe validarse contra `docs/LORE_COMPLETO.txt` y el propietario
antes de producir assets en masa.

## 6. Enemigos y jefes - personalidad

- **Enemigos**: cada tipo debe tener silueta, color y "tell" de ataque propios;
  son organos/defensas de KRAKEN, no naves genericas. Al aparecer en grupo deben
  leerse roles (acuñador, castigador, tanque...). El jugador debe poder anticipar
  el ataque por color/forma/animacion/sonido.
- **Jefes**: un organo con funcion y caracter. La presentacion debe decir quien es,
  que hace y por que esta ahi, en una imagen + una frase. Fases con transicion
  visible; la relectura de KRAKEN (CERO) debe hacer visible que el jefe "te leyo".
- **Guardianes**: versiones menores y mas simples de un tema de Nodo; no deben
  confundirse con jefes ni con enemigos comunes.
- **ECO**: presencia recurrente (reimpresion, memoria, chatarra, silencio cuando
  falla); su voz visual y sonora debe ser consistente.

## 7. Anti-patrones (evitar)

- Fondo global identico en todos los Nodos; "misma camara oscura".
- Rotulo de jefe como unica presentacion.
- Ilustracion generica de monstruo sin lectura de organo/funcion.
- Pixel art con blur, antialiasing, gradientes sucios, texto o marcos.
- Mezclar pixel art y pintura en el mismo elemento de gameplay.
- Saturación de balas que tapa al jugador o a los proyectiles enemigos.
- Assets huerfanos, duplicados, con nombres redundantes o sin registrar.
- Texto de lore que no apoya lo que se ve; escenas que interrumpen el ritmo.
- Dependencias o servicios no declarados.

## 8. Criterios de revision de arte (checklist)

1. Registro correcto (pixel art vs ilustracion) y coherencia con el Nodo.
2. Paleta: respeta dominante/acento; legible sobre el fondo.
3. Silueta y lectura a tamano real.
4. Sin artefactos (antialiasing, blur, texto, marcas de agua, recortes).
5. Formato, peso, nombre y dimension documentados.
6. Uso previsto en codigo y fallback si falta.
7. No contradice canon ni ilustraciones ya aprobadas.
