# Paquete para crear un cuaderno de NotebookLM - Eco · Protocolo Kraken

Fecha del paquete: 2026-12-18.
Origen: copia curada del repositorio local (HEAD `4016bad`, rama
`feature/colmena-redesign`). **No es la fuente de verdad**: el repositorio lo es.
Si el proyecto cambia, vuelve a generar esta carpeta.

## Qué es

Esta carpeta reúne, en un solo lugar, las fuentes que necesita un cuaderno de
NotebookLM para entender el proyecto sin la conversación original: canon,
lore, arquitectura de experiencia de los tres documentos nuevos, decisiones de
dirección, estado técnico y las preguntas abiertas.

NotebookLM funciona bien para **organizar, resumir, comparar, citar fuentes y
redactar borradores** anclados en documentos. No ejecuta código ni sustituye al
agente que implementa.

## Cómo crear el cuaderno

1. Abre NotebookLM y crea un cuaderno nuevo.
2. Sube los archivos **en este orden** (o arrastra las subcarpetas en orden):
   1. `01_canon/` → identidad y lore que no cambia.
   2. `02_experiencia/` → la arquitectura de experiencia propuesta.
   3. `03_direccion/` → decisiones, estado, roadmap, concepto VIGÍA.
   4. `04_estado_tecnico/` → estado técnico, auditorías recientes, recursos.
   5. `05_preguntas/` → lo que falta decidir.
   6. `07_imagenes/` → imágenes opcionales, al final y con su `LEEME.md`.
3. Usa `06_prompts/PROMPTS_NOTEBOOKLM.md` para pedirle cosas concretas.
4. Cuando una respuesta cite una fuente, ábrela: si dos documentos se
   contradicen, gana el que marca canon (`01_canon/CANON.md`, `AGENTS.md` en el
   repo) y el código real por encima de cualquier informe.

## Qué contiene

| Carpeta | Archivos | Para qué |
|---|---|---|
| `01_canon/` | `CANON.md`, `LORE_COMPLETO.txt`, `NOMBRES_PROPUESTOS.txt` | Reglas invariable y lore establecido |
| `02_experiencia/` | Experiencia y navegación, Campaña y narrativa, Progresión/técnica/roadmap | La arquitectura completa de experiencia |
| `03_direccion/` | Dirección maestra, estado actual, registro de decisiones, roadmap, biblia visual, concepto VIGÍA | Contexto de dirección y aprobaciones |
| `04_estado_tecnico/` | `ESTADO_ACTUAL.md`, `RUTA_2.md`, `README_DOCS.md`, `AUDITORIA_EXPERIENCIA_KRAKEN.md`, `INFORME_INTEGRAL_KRAKEN.md`, `INVENTARIO_RECURSOS.md`, `SPRITE_ATLAS_CELL_MANIFEST.md` | Estado técnico, auditorías recientes y recursos |
| `05_preguntas/` | `PREGUNTAS_ABIERTAS.md` | Decisiones pendientes del propietario |
| `06_prompts/` | `PROMPTS_NOTEBOOKLM.md` | Prompts listos para pegar |
| `07_imagenes/` | `portada.png`, flota, protocolos, atlas de Archivo, VIGÍA, `LEEME.md` | Apoyo visual opcional; las capturas reales del juego faltan |

## Advertencias

- **Snapshot:** algunas fuentes pueden quedar desactualizadas. Lo vigente es el
  código del repositorio y `AGENTS.md`.
- **Formatos y límites:** NotebookLM acepta habitualmente PDF, TXT, MD, DOCX y
  Google Docs, con cuotas según el plan. Verifica los límites actuales de tu
  cuenta antes de subir muchos archivos.
- **No subas secretos:** este paquete no incluye credenciales, rutas personales
  ni `opencode.json`.
- **Idioma:** todo está en español; el juego usa textos en español y el código
  en ASCII sin tildes en muchos identificadores.
