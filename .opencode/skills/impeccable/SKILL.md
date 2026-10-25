---
name: impeccable
description: Disciplina de diseño para el frontend del juego. Evita los "tells" de UI generica en portadas, HUD, Archivo, Codice y sprites.
---

# impeccable

Uso en este proyecto:

- Antes de editar `index.html`, `css/game.css`, `js/interface.js` o sprites en `assets/`, invoca esta skill para auditar: paletas, tipografía, espaciado y coherencia visual con el canon de KRAKEN (ASCII natural, sin tildes, sin mojibake).
- Comandos clave: `audit` (detectar AI-smell), `polish` (ajustar), `distill` (reducir ruido visual).
- No modifica archivos automáticamente; solo propone cambios que deben ser aprobados paso a paso según `docs/RUTA_2.md`.
