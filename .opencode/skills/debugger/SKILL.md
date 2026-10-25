---
name: debugger
description: Flujo sistemático de depuración para QA del juego (Fase 7 y pasos 3-4 de Ruta 2). Prioriza código determinista, RNG y patrones de enemigos.
---

# debugger

Uso en este proyecto:

- Antes de modificar `js/rng.js`, `js/entities.js`, `js/bosses.js` o `js/director.js`, activa esta skill para definir la hipótesis del bug, localizar el archivo exacto (sin abrir `Eco_Protocolo_Kraken.html`), y verificar con comandos (`node --check`, harness en `tools/` o `docs/`).
- Regla: si el código real no coincide con la guía (`AGENTS.md` o `docs/RUTA_2.md`), reporta la diferencia antes de implementar.
- Para anticuerpos (Paso 3): usa el harness de verificación de camino seguro y duración de aviso (`BOSS_MIN_TELL`).
- Para memoria de ECO (Paso 4): comprueba que el contorno fantasma solo aparece tras muerte por el patrón más reciente, y que está apagado en ABISMO.
