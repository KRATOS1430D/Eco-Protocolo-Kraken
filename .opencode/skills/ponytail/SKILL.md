---
name: ponytail
description: Comportamiento conciso y de bajo ruido para sesiones con contexto limitado. Ideal para pasos pequeños de la Ruta 2.
---

# ponytail

Uso en este proyecto:

- Configura el agente para ser breve, evitar explicaciones redundantes y no escribir código que no se pidió.
- En cada paso de `docs/RUTA_2.md`: una acción, una verificación (`node --check` o `git status`), un commit, un reporte breve.
- No reemplaza `AGENTS.md`; respeta sus reglas (cambios pequeños, sin renombrar claves de guardado, sin tocar `Eco_Protocolo_Kraken.html`).
- Intensidad recomendada: `lite` para pasos de texto y diseño; `full` solo si hay refactorización grande.
