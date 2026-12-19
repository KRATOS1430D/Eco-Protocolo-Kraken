# Handoff para Claude - Tarea 4: arco de aperturas de los 10 Nodos

Fecha: 2026-12-18.
Para: Claude web (rol de editor de lore y coherencia).
Estado de todo lo que propongas: **PROPUESTA**, no canon.

## 0. Antes de pegar este documento

Sube a la conversación de Claude estos tres archivos, que ya son la versión
actualizada (no la anterior):

- `docs/laboratorio/lore-web/01_CANON_CORTO.md`
- `docs/laboratorio/lore-web/02_ESTADO_Y_PROBLEMA_CAMPANA.md`
- `docs/laboratorio/lore-web/03_LORE_EXISTENTE.md`

Cambios respecto a la versión vieja que tenías: ECO definido en dos niveles
(núcleo de impresión; lo impreso es una reimpresión incompleta del piloto),
Nodo 0 documentado como PRÓLOGO - LA SEMILLA, 8 guardianes, glosario de términos
parecidos y barrido de tildes pendiente.

Después pega el resto de este documento.

---

## 1. Textos exactos de ECO (fuente: `js/config.js`, `ECO_LOGS`)

Son las únicas piezas largas de ECO que existen hoy. Úsalas para fijar su voz.

| Clave | Nombre | Condición | Texto |
|---|---|---|---|
| `chamber` | CAMARA CINCO | 90 chatarra en el Taller | Registro de destino: quinta camara de terraformacion. El mapa exterior no describe lo que hay dentro de KRAKEN. |
| `directive` | ORDEN INCOMPLETA | 150 chatarra | Fragmento de directiva: conservar el ecosistema. Contener cualquier senal que altere el ciclo. La orden no distingue entre intrusion y rescate. |
| `echo` | PATRON REPETIDO | 210 chatarra | ECO encuentra trazas de una trayectoria parecida en impresiones danadas. No puede confirmar quien dejo esos registros. |
| `quiet` | CUANDO CALLE EL LEVIATAN | 280, requiere Nodo 10 | Si la defensa terminal cae, la camara no sabe si debe sanar, cerrarse o esperar. La senal de terraformacion continua, debil, bajo el silencio. |

## 2. Frases cortas de ECO ya presentes en el código

Registro exacto (los textos visibles aún son ASCII):

- `ECO REGISTRA - [nombre de la ruta]`
- `ECO RECUERDA - [memoria del jefe]`
- `ECO IMPRIME - [nombre del kit]`
- `ECO ARCHIVA - [memoria del LEVIATÁN]`
- `ECO PREPARO SENUELO / RUIDO`
- `KRAKEN RELEE - REPITE TU MUERTE`
- `ECO REIMPRIME - ULTIMA OPORTUNIDAD`
- `ECO - ELECCION DE RUTA - NODO 02 > 03`

## 3. Memorias del LEVIATÁN (fuente: `js/config.js`)

- **MEMORIA DE REFUGIO - "La salida que evitaste":** El LEVIATAN conserva la ruta de mantenimiento. En la ultima camara desplaza las salidas hacia los corredores que evitaste; ECO marca cada apertura antes del cierre.
- **MEMORIA DE PRESION - "La ruta que atravesaste":** El LEVIATAN recuerda los conductos de alta presion. Su secuencia de cierre comienza por el carril opuesto al nervio que atravesaste; el aviso senala siempre el hueco seguro.
- **MEMORIA DE FRACTURA - "Los organos que abriste":** Las piezas rotas de otros Nodos dejaron una senal anatomica. El LEVIATAN alterna la salida para proteger el manto abierto, pero anuncia cada carril libre.

## 4. Memoria de KRAKEN por Nodo (fuente: `js/config.js`)

No es voz de ECO: es lo que KRAKEN conserva de cada órgano. Sirve como tema del Nodo, no como línea de ECO.

| Nodo | Memoria de KRAKEN |
|---|---|
| 1 VIGÍA | La senal insiste en llamarse rescate. KRAKEN la clasifica como contaminacion. |
| 2 COLMENA | Reposicion aprobada. Cada unidad perdida sera reconstruida. |
| 3 TALADRO | Conducto de terraformacion abierto. Mantener la presion del anillo. |
| 4 ESPIRAL | Redistribuir energia entre anillos. No detener el pulso. |
| 5 CARROÑERO | Los restos de la flota aun conservan calor. Reutilizarlos para sostener el sector. |
| 6 GÉMINIS | Dos nucleos activos. Una sola respuesta: contener. |
| 7 FORJA | Las placas nuevas llevan marcas de naves que ya no responden. |
| 8 CANCERBERO | La senal intenta escapar. Interceptar antes de que alcance la superficie. |
| 9 ORÁCULO | Prediccion revisada: la intrusion volvera despues de cada perdida. |
| 10 LEVIATÁN | La camara queda en silencio. ECO registra una forma de defensa que no estaba en los planos. |

---

## 5. Tarea 4 (pegable)

```
Tarea: arco de aperturas de los 10 Nodos.

Contexto: la campaña ya tiene jefes, textos de intro, memoria y cierres, pero no
una voz de ECO que acompañe la entrada a cada Nodo. Quiero un arco: que la voz
cambie del Nodo 1 al 10 sin revelar el final.

Reglas:
- Una línea de apertura por Nodo, de ECO, máximo 12 palabras.
- ECO observa, registra y a veces duda; no consuela, no bromea y no explica
  mecánicas. No usa "yo".
- No repitas ni parafrasees la frase de intro del jefe (esa la dice otra capa).
- Cada línea debe poder sostenerse con el lore existente: cita qué material la
  respalda.
- Sin spoilers de jefes posteriores ni del desenlace.
- Todo es PROPUESTA, no canon.

Formato de salida:
| Nodo | Línea de apertura | Canon que la respeta | Riesgo |
|---|---|---|---|
| 1 | ... | ... | ... |

Al final:
1. Nota del arco completo en 5 líneas: qué cambia y por qué.
2. Las 3 líneas más débiles y una alternativa para cada una.
3. Las 2 líneas que podrían contradecir el lore existente y por qué.
```

Si te sobra margen en el mismo mensaje, pide también el prompt 6 de
`07_PROMPTS_CLAUDE.md` (voz de KRAKEN sin voz), pero la Tarea 4 es la prioridad.

## 6. Qué NO debe inventar

- Pilotos, familias, planetas ni pasado de la Navecitas.
- Una voz humana para KRAKEN.
- Números de protocolos, orden de Nodos o nombres de jefes nuevos.
- Textos largos: si una línea no cabe en el HUD, no sirve.

## 7. Cómo guardar la respuesta

En `docs/laboratorio/lore-web/SALIDAS/` con el nombre
`AAAA-MM-DD_claude_arco-aperturas.md`, incluyendo el prompt usado y tu veredicto
(útil / dudoso / descartar). Después tráela al agente del repositorio para
contrastarla con el código.
