# Prompts de Música para Google Flow / Google AI Music (Google AI Pro)

Guía lista para gastar tus créditos de **Google AI Pro / Google AI Music (Flow)** sin pagar API externa.

## Flujo en 3 pasos

1. Entra a **Google Flow / Google AI Music** con tu cuenta de Google AI Pro.
2. Copia y pega cada prompt de la tabla (genera 2–3 tomas por pista y quédate con la que mejor haga loop).
3. Descarga los archivos en `assets/audio/raw/` con el nombre exacto de la columna **Archivo** (`.mp3` o `.wav`) y ejecuta:
   ```powershell
   python tools/process-music.py
   ```
   El script recorta silencios, normaliza volumen (`-16 LUFS`), aplica un crossfade de loop suave y exporta las pistas finales a `assets/audio/music/`.
   *(Si aún no tienes `ffmpeg`, instala con `winget install Gyan.FFmpeg` o corre `python tools/process-music.py --copy` para copiar los MP3 tal cual y probarlos al instante).*

> **Plan de caída automático:** Si falta alguna pista en `assets/audio/music/` o el jugador usa el HTML autónomo sin conexión, el motor de `js/core.js` cae automáticamente al sintetizador WebAudio actual sin errores.

---

## Las 8 pistas del Sector 5

> Regla general para todas las pistas: **100% instrumental, sin voz, sin letra, energía estable para loop continuo** (evita crescendos finales o silencios largos).

| Archivo (`assets/audio/raw/`) | Escenas que cubre | BPM | Prompt listo para pegar en Google AI Music / Flow |
|---|---|---|---|
| `portada.mp3` | Portada inicial | 84 | `Dark atmospheric sci-fi electronic soundtrack, 84 BPM, deep submerged biomechanical mood, haunting restrained tension, slow pulsing low end, subtle metallic resonance, strictly instrumental, seamless looping structure, no vocals, no abrupt ending` |
| `hangar.mp3` | Hangar / Taller / Archivo | 96 | `Minimalist dark sci-fi preparation theme, 96 BPM, cool clinical tension inside an abandoned terraforming chamber, steady hypnotic pulse, muted industrial textures, strictly instrumental, seamless loop, no vocals` |
| `combate.mp3` | Oleadas regulares de Sector 5 | 128 | `Intense vertical bullet hell arcade electronic soundtrack, 128 BPM, biomechanical sci-fi energy, driving tight rhythm, urgent and crisp, dark teal and steel atmosphere, strictly instrumental, seamless loop, no vocals, consistent energy` |
| `jefes-tempranos.mp3` | Nodos 1–3 (VIGÍA, COLMENA, TALADRO) | 136 | `Aggressive dark sci-fi boss battle electronic track, 136 BPM, relentless mechanical surveillance and swarm pressure, tight driving percussion, tense alien defense system vibe, strictly instrumental, seamless loop, no vocals` |
| `jefes-medios.mp3` | Nodos 4–6 (ESPIRAL, CARROÑERO, GÉMINIS) | 142 | `Hypnotic high-energy sci-fi bullet hell boss theme, 142 BPM, swirling disorienting rhythm, dark industrial organic tension, dual interlocking energy, strictly instrumental, seamless loop, no vocals` |
| `jefes-tardios.mp3` | Nodos 7–9 (FORJA, CANCERBERO, ORÁCULO) | 148 | `Heavy relentless dark sci-fi boss soundtrack, 148 BPM, molten forge and predatory defense system atmosphere, pounding urgent momentum, ominous high-stakes battle, strictly instrumental, seamless loop, no vocals` |
| `leviatan.mp3` | Nodo 10 (KRAKEN - LEVIATÁN) | 158 | `Epic terminal dark sci-fi final boss electronic soundtrack, 158 BPM, colossal biomechanical leviathan awakening, massive dark urgent momentum, dramatic relentless climax without stopping, strictly instrumental, seamless loop, no vocals` |
| `abismo.mp3` | Variante oscura en PROTOCOLO ABISMO | 154 | `Oppressive ruthless dark cyberpunk industrial boss soundtrack, 154 BPM, crimson abyss atmosphere, cold predatory intelligence, razor-sharp relentless pulse, strictly instrumental, seamless loop, no vocals` |

---

## Consejos para sacar el mejor resultado con tus créditos

- **Duración ideal:** pide/genera pistas de **60 a 120 segundos** (más cortas se sienten repetitivas; más largas pesan innecesariamente en web).
- **Si una pista tiene intro muy lenta:** no pasa nada; con `tools/process-music.py --trim-start 8` puedes recortar los primeros segundos antes de generar el loop.
- **No las incrustes en el standalone:** `tools/build-standalone.ps1` deja fuera `assets/audio/music/` a propósito para que el HTML autónomo siga siendo ligero y use WebAudio como respaldo.
