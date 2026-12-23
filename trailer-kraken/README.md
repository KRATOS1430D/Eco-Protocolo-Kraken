# Tráiler de ECO: PROTOCOLO KRAKEN

Este es el proyecto editable. La página `index.html` expone la interfaz temporal de render Lemo (`DUR`, `render(t)`, `READY`, `TEXTS(t)`). Los recuadros con “CAPTURA REAL” son ranuras de previs; no son capturas ni gameplay y se reemplazarán con clips auténticos antes de exportar el tráiler final.

## Carpetas

- `TREATMENT.md`: tratamiento y plan de escenas aprobables.
- `timeline.json`: tiempos, BPM y cues compartidos.
- `index.html`: escenario diorama, animación por tiempo y tarjetas provisionales.
- `mix.py`: partitura original y SFX sintetizados.
- `output/`: renders temporales, score y vídeo (ignorado por Git).
- `.venv/`, `node_modules/`, `tools/`: entorno portable local (ignorados por Git).

## Comandos

Desde PowerShell, en esta carpeta:

```powershell
./build.ps1
```

Genera `output/score-provisional.wav` y siete stills de previs. Después de colocar los clips reales, `./build.ps1 -Video` renderiza la maqueta a MP4 provisional y mezcla el score. Esa salida no es entrega final mientras queden las ranuras provisionales.

La dependencia Playwright se resuelve con `node-loader.mjs` desde el proyecto local; así no se necesita instalar nada en la biblioteca Lemo. El render usa los scripts de `lemo-opuscar/core/` en modo lectura.

## Capturas que necesito para reemplazar las ranuras

Graba en 1920×1080, 60 fps si se mantiene estable, sin barra `?dev=1`, cursor ni overlays de depuración. Cada toma: 6–10 s limpios, incluyendo 2 s de margen antes y después del patrón.

1. VIGÍA: aparición, un patrón completo con aviso/hueco y una esquiva.
2. COLMENA: jefe hexagonal de acero y un patrón de balas legible, en juego normal.
3. ESPIRAL o GÉMINIS: ataque y cambio de fase.
4. ABISMO: un jefe con retrato rojo, presentación y patrón esquivable.
5. LEVIATÁN: aparición de Nodo 10, silueta, nave y proyectiles; normal o ABISMO.
6. Hangar 3D: paneo/rotación breve y selección de nave.
7. Atlas v4: portada y desplazamiento corto por una lámina.
8. ECO: esfera cian y halo fino claramente visibles.

Un clip puede cubrir dos puntos si ambos se ven con claridad. No recortes ni reescales antes de entregar; conserva los originales.
