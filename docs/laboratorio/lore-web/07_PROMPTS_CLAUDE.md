# Prompts para Claude free - crítica, coherencia y diálogo fino

Claude free se recarga cada 5 horas: agrupa el trabajo en mensajes largos.
Pega primero el canon corto y el estado del problema; después uno de estos
prompts.

## Contexto (pegar una vez)

```
Vamos a trabajar el lore y la campaña de Eco · Protocolo Kraken con criterio
editorial. No inventes canon: marca todo como PROPUESTA y justifica con las
fuentes.
[Pega aquí 01_CANON_CORTO.md]
[Pega aquí 02_ESTADO_Y_PROBLEMA_CAMPANA.md]
[Pega aquí 03_LORE_EXISTENTE.md]
```

## 1. Revisión de coherencia

```
Revisa estas líneas propuestas contra el canon y el lore existente. Para cada
una: ¿contradice algo? ¿inventa? ¿le da voz humana a KRAKEN o emociones de
asistente a ECO? Clasifícala en VÁLIDA / CORREGIR / DESCARTAR y explica por qué.
[Pega las líneas]
```

## 2. Pulir diálogo

```
Mejora estas 5 líneas de ECO sin cambiar su sentido: más cortas, más concretas,
sin adjetivos decorativos. Máximo 12 palabras. Da la versión original, la
corregida y una justificación de una línea.
```

## 3. Tres registros

```
Reescribe esta idea en 3 registros de ECO: (a) registro técnico seco,
(b) observación casi poética, (c) memoria fragmentada. Todos dentro del canon,
máximo 3 líneas cada uno. Recomienda uno y explica por qué.
```

## 4. Arco de diez aperturas

```
Propón un arco para las aperturas de los 10 Nodos: qué cambia en la voz de ECO
del Nodo 1 al 10 sin revelar el final. Una línea por Nodo, más una nota del arco
completo. PROPUESTA.
```

## 5. Detectar errores en un documento

```
Audita este documento: contradicciones internas, datos que no cuadran con el
canon, afirmaciones sin fuente, ideas que suenan bien pero rompen el lore.
Devuelve una tabla: problema, gravedad (alta/media/baja), corrección sugerida.
[Pega el documento]
```

## 6. Voz de KRAKEN sin voz

```
KRAKEN no habla. Propón 8 formas de que el juego comunique su "respuesta" al
jugador (marcas, patrones, textos de ECO que la interpretan, cambios de HUD) sin
darle diálogo. Marca cuáles ya existen y cuáles son nuevas.
```

## 7. Del texto al sistema

```
Para esta idea narrativa [IDEA], propón la implementación mínima reutilizando
sistemas existentes (banner, toast, overlay de pausa, Archivo, guardado v14 con
campos opcionales). Separa: texto, UI, datos, arte. Señala qué NO haría falta.
```

## 8. Abogado del diablo

```
Ataca esta propuesta: los 3 motivos por los que podría debilitar la campaña, la
identidad o la legibilidad. Después propón la versión corregida. No seas
complaciente.
[Pega la propuesta]
```

## 9. Comparar dos borradores

```
Compara estos dos borradores de [APERTURA/CIERRE] de Nodo: criterio de voz,
coherencia con el canon, longitud, gancho, riesgo de repetición. Elige uno o
combina lo mejor y entrega una versión final PROPUESTA.
```
