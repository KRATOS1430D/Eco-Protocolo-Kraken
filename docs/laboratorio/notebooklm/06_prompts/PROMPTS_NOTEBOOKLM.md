# Prompts para NotebookLM - Eco · Protocolo Kraken

Pega el bloque de reglas una vez al inicio de cada conversación del cuaderno y
luego el prompt que quieras.

## Bloque de reglas (pegar primero)

```
Trabajas como asistente de dirección del proyecto Eco · Protocolo Kraken usando
solo las fuentes de este cuaderno. Reglas:
1. Cita siempre el documento y la sección de donde sale cada afirmación.
2. Separa lo que es CANON, lo que está IMPLEMENTADO y lo que es PROPUESTA.
3. Si dos fuentes se contradicen, dilo y muestra ambas; no elijas en silencio.
4. No inventes biografías de pilotos, no conviertas a ECO en una asistente
   humana y no cambies los números de los protocolos (CERO, ABISMO, rescate).
5. Si no hay respuesta en las fuentes, escribe "no está en las fuentes".
6. Responde en español, breve y estructurado.
```

## 1. Briefing de una página

```
Haz un briefing de una página del proyecto: qué es el juego, quién es KRAKEN,
quién es ECO, qué implementa hoy la campaña y qué arquitectura de experiencia se
propone. Separa canon, implementado y propuesto.
```

## 2. Mapa de la campaña Nodo a Nodo

```
Construye una tabla de los diez Nodos con: nombre, título, módulo, HP, fases,
guardián previo, ruta posterior, recompensa (reliquia) y una línea de contexto
narrativo existente. Marca qué datos vienen del código documentado y cuáles son
propuesta.
```

## 3. Contradicciones entre fuentes

```
Compara todas las fuentes y lista las contradicciones o discrepancias:
guardianes, nombres con tilde, Nodo 0, estados de decisión, datos de protocolos.
Para cada una indica las fuentes que chocan y cuál parece más reciente.
```

## 4. Separar canon / implementado / propuesto

```
Toma la sección de campana y narrativa y reclasifica cada elemento en tres
columnas: CANON (AGENTS.md), IMPLEMENTADO (código descrito) y PROPUESTA (texto
marcado como [PROP]). Señala cualquier elemento que no se pueda clasificar.
```

## 5. Diálogos de ECO anclados en el estilo existente

```
Usando solo los textos existentes de ECO (LORE, ECO_LOGS, banners, mensajes),
describe su voz en 5 reglas: longitud, tono, vocabulario, lo que nunca dice y
cómo habla de KRAKEN. Luego escribe 3 líneas nuevas de ejemplo de máximo 12
palabras cada una, marcadas como propuesta.
```

## 6. Ficha de presentación de jefe

```
Diseña la ficha breve de presentación del jefe Nodo XX (elige uno): kicker,
nombre, título, frase de intro (reutiliza def.intro si existe), duración máxima y
qué se muestra en un reintento. Usa solo campos existentes y marca lo nuevo.
```

## 7. Ideas para profundizar sin añadir Nodos

```
Propón 5 formas de dar más identidad a un Nodo sin añadir Nodos ni cambiar
balance: variantes de oleada, eventos de ECO, cambios de escenario, mensajes,
secretos. Para cada idea indica qué sistema existente reutiliza y qué riesgo
tiene.
```

## 8. FAQ para un agente nuevo

```
Genera un FAQ de 12 preguntas para un agente que llega nuevo al proyecto:
dónde está la verdad, qué no tocar, qué está aprobado, qué está pendiente y cómo
reportar. Respuestas de máximo 4 líneas, con fuente.
```

## 9. Riesgos del roadmap

```
Revisa el roadmap Fase 0-7 y lista los 8 riesgos más importantes ordenados por
impacto, con mitigación sugerida y la decisión que los desbloquearía.
```

## 10. Plan de pruebas de guardado

```
Diseña un plan de pruebas para añadir campos opcionales al guardado v14:
casos (guardado nuevo, v14 actual, pre-14, export/import, campo desconocido,
corrupción), resultado esperado y qué se considera fallo bloqueante.
```
