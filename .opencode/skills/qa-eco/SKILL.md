---
name: qa-eco
description: Verificacion rapida del proyecto Eco - Protocolo Kraken. Corre node --check en los modulos y el arnes de QA antes de commitear.
---

# qa-eco

Uso en este proyecto:

- Antes de cada commit, ejecuta la verificacion completa y pega la salida real.
- Comando principal: `node tools/check-all.js`
- Sintaxis suelta: `node --check js/<archivo>.js`
- Harness por area en `tools/qa-*.js` (layout, touch, ships, pressure, records, etc.).
- Nunca abras `dist/Eco_Protocolo_Kraken_*.html` (generados, varios MB).
- Si un harness falla, reporta el archivo y la linea del error; no lo ocultes.

Comando recomendado:

```
node tools/check-all.js
```

El resultado debe terminar en `Total: 4/4 passed`. Si no, no commitees.
