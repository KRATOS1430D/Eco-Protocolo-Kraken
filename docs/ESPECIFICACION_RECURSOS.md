# ESPECIFICACION DE RECURSOS - Eco Protocolo Kraken

**Fecha:** 2026-10-26  
**Basado en:** docs/INVENTARIO_RECURSOS.md

---

## 1. COMO SE DIBUJAN LOS SPRITES HOY

### Motor de Renderizado (`interface.js:499-520`)
```javascript
function drawAtlasCell(c, atlas, columns, rows, col, row, x, y, width, height, alpha) {
  if (!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) return false;
  const frameW = atlas.naturalWidth / columns, frameH = atlas.naturalHeight / rows;
  c.drawImage(atlas, col * frameW, row * frameH, frameW, frameH, x, y, width, height);
  return true;
}
```

### Pipeline de Sprites
1. **Atlas PNG** en `assets/sprites/atlases/*.png` (base64 en HTML autonomo)
2. **Carga** via `ensureSpriteAtlas(key)` -> `new Image()` + `onload`/`onerror`
3. **Cache** en `SPRITE_ATLASES[key]` object
4. **Lazy load** para `ship-skins` y `*-max` (jefes ABISMO)
5. **Draw** via `drawAtlasCell(ctx, atlas, 4, 4, col, row, x, y, w, h)`
   - **Estandar:** 4 columnas x 4 filas por atlas
   - **Excepcion:** Guardianes son 4x1 (ver `interface.js:118`)
   - **Frames:** `col` = frame animado (0-3), `row` = estado/pose (0-3)

### Escalado y Pixel Art
- **Canvas:** `image-rendering: pixelated` (CSS `game.css`)
- **DPR:** `window.devicePixelRatio` clamped to 2 (`core.js:2148`)
- **Atlas base:** Multiplo de 16px (tipico 256x256 o 160x160 para naves)
- **Escala render:** `player.r / 15` para estela, tamaños fijos para efectos

### Paleta Real (Hex exactos - `config.js`)

#### Base KRAKEN_INK (`config.js:1231`)
```js
hull:      '#e8e2d2'  // casco claro
hull2:     '#c66c68'  // casco medio (rojo Kraken)
hull3:     '#382a3a'  // casco oscuro
dark:      '#111728'  // fondo/negro suave
wing:      '#302733'  // alas/extremos
accent:    '#78d8c2'  // acento cyan Eco
core:      '#e8e2d2'  // nucleo claro
core2:     '#78d8c2'  // nucleo cyan
```

#### Colores por Nave (`config.js:179-301`)
| Nave | color | color2 |
|------|-------|--------|
| vega | #78869a | #394355 |
| titan | #d19a62 | #62432e |
| specter | #beb5ba | #6e626c |
| aurora | #78d8c2 | #62556b |
| quasar | #ad7150 | #684938 |
| nova | #e8e2d2 | #6a606c |

#### Colores Power-ups (`config.js:364-474`)
| Key | Color | Key | Color |
|-----|-------|-----|-------|
| rapid | #d19a62 | triple | #a84e58 |
| shield | #78d8c2 | life | #d4e68a |
| emp | #e8e2d2 | repair | #78d8c2 |
| prism | #e8e2d2 | pierce | #c66c68 |
| aim | #d19a62 | drone | #78d8c2 |
| laser | #c66c68 | chain | #78869a |
| magnet | #78d8c2 | overdrive | #d19a62 |
| homing | #78869a | slow | #78869a |
| singularity | #78d8c2 | echo | #d19a62 |
| mycelium | #78d8c2 | mirror | #beb5ba |

#### Paletas por Jefe (`config.js:1024-1256`)
Cada jefe tiene: `hull, hull2, hull3, dark, wing, accent, core, core2`
Ver `config.js:1024-1256` para 10 jefes base + 10 variantes ABISMO (`boss.palette = Object.assign({}, KRAKEN_INK, boss.palette)`)

---

## 2. COMO SUENA EL AUDIO HOY

### Motor: WebAudio 100% Sintetizado (`core.js:1041-1350`)
- **Zero KB** - sin archivos, todo runtime
- `AudioContext` + `GainNode` master/music/sfx separados
- `sfxGain` + `musicGain` + `master` -> `destination`
- `noiseBuffer` pregenerado (1.2s ruido blanco con envelope cuadratico)

### API Sonidos (`core.js:1185-1232`)
```js
tone(f1, f2, dur, type, vol)    // oscilador con rampa exponencial freq
noise(dur, vol, cutoff)         // ruido blanco + lowpass filter
```

### SFX Definidos (`core.js:1185-1232`)
| Funcion | Parametros | Uso |
|---------|------------|-----|
| `sfxShoot()` | tone(1250→520, 50ms, square, 0.011) | Disparo jugador |
| `sfxEnemyShoot()` | tone(340→185, 100ms, sawtooth, 0.010) | Disparo enemigo |
| `sfxHit()` | noise(0.42s, 0.15, 900) + tone(160→45, 380ms) | Hit jugador |
| `sfxExplosion(big)` | noise + tone grave | Explosiones |
| `sfxPowerup()` | tone 720→1080→1440Hz | Power-up |
| `sfxLevel()` | tone 520→880→1320Hz | Level up |
| `sfxShield()` | noise + tone 300→90Hz | Escudo hit/regen |
| `sfxEMP()` | noise + 2 tonos | EMP |
| `sfxMissile()` | tone 620→1120Hz | Misil |
| `sfxDrone()` | tone 1500→980Hz | Drone |
| `sfxBeam()` | tone 180→60Hz + noise | Laser |
| `sfxBossAlert()` | 4 tonos escalonados 170/260Hz | Alerta jefe |
| `sfxBossDeath()` | noise + 4 tonos descendentes | Muerte jefe |
| `sfxVictory()` | 4 tonos ascendentes 523-1046Hz | Victoria |
| `sfxGameOver()` | noise + 4 tonos descendentes | Game Over |
| `sfxClick()` | tone 640→880Hz triangle | Click UI |
| `sfxBuy()` | tone 520→780→1170Hz | Compra |
| `sfxError()` | tone 260→160Hz square | Error |

### Musica: Secuenciador BPM (`core.js:1234-1350`)
- **19 escenas** en `MUSIC_SCENES` (`core.js:857-1039`)
- Cada escena: `bpm`, `pad`, `bass`, `motif`, `hit`, `canon`, `echo`, `bell`, `riser`
- **Secuenciador:** `musicStart()` + `setInterval` cada `60/BPM` segundos
- **Transiciones:** Crossfade buses (1.4s) + filtro lowpass sweep (1.2s)
- **FOCO:** Tema `foco` con `focusLock` + retorno automatico
- **Silencio:** `musicSilence(12)` + heartbeat + cancelacion

### Control de Volumen
- `master` gain: `volume` setting (0-1)
- `musicGain`: `musicVolume` setting (0-1)
- `sfxGain`: `sfxVolume` setting (0-1)
- `toggleMute()`: mute global + tono confirmacion
- Persistido en `NK.save.data.settings.{volume,musicVolume,sfxVolume}`

### Inclusion en HTML Autonomo
- **Zero archivos externos** - todo codigo en `core.js`
- `build-standalone.ps1` embebe solo sprites (base64) + codigo
- Audio 0 KB - genera en runtime tras primer gesto usuario

---

## 3. REGLAS PARA RECURSOS NUEVOS

### Formatos
| Tipo | Formato | Restricciones |
|------|---------|---------------|
| Sprites | PNG | Transparente, cuantizado paleta 16 colores (base) + por jefe, nearest neighbor, multiplo 16px |
| Audio (si archivo) | OGG mono | 44.1kHz, <5s, normalizado -3dB |
| Audio sintetizado | WebAudio | 0 KB, en `NK.audio` |

### Tamaños y Nomenclatura
```
sprites/
  ui/
    life.png          # 16x16
    shield.png        # 16x16
    grade-s.png       # 48x16
    grade-a.png       # 48x16
    grade-b.png       # 48x16
    grade-c.png       # 48x16
    grade-d.png       # 48x16
    buff-rapid.png    # 20x20
    buff-triple.png   # 20x20
    ... (14 buffs)
  effects/
    purge.png         # 64x64x8 frames horizontal (512x64)
    graze.png         # 16x16x3 (48x16)
    dash.png          # 8x8x4 (32x8)
    emp.png           # 32x32x6 (192x32)
    dash-trail.png    # 8x8x4
  buttons/
    touch-focus.png   # 64x64x3 horizontal (normal/pressed/disabled)
    touch-dodge.png   # 64x64x3
    ...
  hud/
    grade-bar.png     # 100x4 (9-slice ready)
    threat-bar.png    # 128x8 (9-slice)
    boss-bar.png      # 128x16 (9-slice)
```

### Cuantizacion de Paleta
- **Base:** 16 colores KRAKEN_INK + colores nave/powerup/enemigo
- **Por Jefe:** Paleta heredada de `KRAKEN_INK` + overrides (`config.js:1256`)
- **Cuantizacion:** Nearest neighbor a paleta 16 colores base + 8 por jefe = 24 max
- **Transparencia:** 1 bit (binario) o 8-bit alpha

### Presupuesto Total: **500 KB maximo**
| Categoria | Budget | Notas |
|-----------|--------|-------|
| Sprites UI/HUD | ~120 KB | 30 sprites x ~4KB c/u |
| Sprites Efectos | ~100 KB | 10 efectos x ~10KB |
| Sprites Botones | ~80 KB | 10 botones x ~8KB |
| Jefes ABISMO (completar) | ~150 KB | 5 atlas x 30KB |
| Portada/Extras | ~50 KB | |
| **Total Sprites** | **~500 KB** | |
| Audio sintetizado | **0 KB** | WebAudio runtime |
| Audio archivos (si acaso) | 0 KB | Preferir sintetizado |

---

## 4. SONIDOS A SINTETIZAR vs ARCHIVOS

### Sintetizar (WebAudio - 0 KB, coherente con estilo actual)
| Prioridad | Sonido | Descripcion | Parametros sugeridos |
|-----------|--------|-------------|---------------------|
| **CRITICA** | Dash/Esquiva | Click agudo + noise corto | `tone(800→400, 40ms, square, 0.02) + noise(0.08, 0.1, 2000)` |
| **CRITICA** | Graze | Chime agudo muy corto | `tone(2000→2500, 15ms, sine, 0.008)` |
| **ALTA** | PURGA activada | Sweep grave + noise + chime | `tone(80→30, 0.5s, sawtooth, 0.05) + noise(0.3, 0.1, 500) + tone(800→1200, 0.1, sine, 0.02)` |
| **ALTA** | Escudo rota (sin escudo) | Hit mas grave + noise | `tone(120→60, 0.3, triangle, 0.06) + noise(0.3, 0.12, 600)` |
| **ALTA** | FOCO on | Chime ascendente suave | `tone(800→1200→1600, 0.2, sine, 0.015)` |
| **ALTA** | FOCO off | Chime descendente suave | `tone(1600→1200→800, 0.2, sine, 0.015)` |
| **MEDIA** | Graze shield regen | Chime + sparkle | `tone(1000→1500, 0.1, sine, 0.01) + tone(2000→3000, 0.05, sine, 0.005)` |
| **MEDIA** | Graze PURGA cargada | Chime grave + confirmacion | `tone(400→300, 0.15, triangle, 0.02) + tone(800→600, 0.1, sine, 0.01)` |
| **MEDIA** | Rescate/Reimpresion | Sweep ascendente + chime | `tone(200→800, 0.4, sine, 0.03) + tone(1200→1600, 0.08, sine, 0.015)` |
| **MEDIA** | Desconexion mando | Tone grave + noise | `tone(120→80, 0.3, square, 0.04) + noise(0.2, 0.08, 400)` |
| **MEDIA** | KRAKEN RELEE aviso | 3 tonos ominosos | `tone(170→140, 0.2, sawtooth, 0.03) x3 con delay 150ms` |
| **MEDIA** | SENUELO activado | Tone agudo invertido | `tone(1000→600, 0.2, sawtooth, 0.025)` |
| **BAJA** | PURGA LIMPIA | Arpegio mayor | `tone(523,0.15) → 659 → 784 → 1046` |
| **BAJA** | Toast loot | Chime dorado | `tone(800→1000, 0.08, triangle, 0.012)` |
| **BAJA** | Toast memory | Chime suave | `tone(600→800, 0.1, sine, 0.01)` |
| **BAJA** | Toast error | Tone grave | `tone(200→150, 0.15, square, 0.02)` |

### Como Archivo (solo si sintetizado no alcanza)
- Ninguno por ahora - WebAudio cubre todo con 0 KB
- Solo si se requiere sample específico (voz, ruido organico complejo)

---

## 5. MARCA DE SONIDOS SINTETIZABLES

| Sonido | Sintetizable? | Por que |
|--------|---------------|---------|
| Dash/Esquiva | **SI** | Tone simple + noise corto |
| Graze | **SI** | Tone agudo muy corto |
| PURGA | **SI** | Sweep + noise + tone |
| Escudo rota | **SI** | Variacion de sfxHit |
| FOCO on/off | **SI** | Tone sweep |
| Graze shield regen | **SI** | Tone agudo |
| Graze PURGA cargada | **SI** | Tone confirmacion |
| Rescate | **SI** | Sweep + tone |
| Desconexion mando | **SI** | Tone grave + noise |
| KRAKEN RELEE | **SI** | 3 tonos |
| SENUELO | **SI** | Tone invertido |
| PURGA LIMPIA | **SI** | Arpegio |
| Toast tipos | **SI** | Tone variado |

**Conclusión: 100% sintetizable con WebAudio actual. 0 KB archivos necesarios.**

---

## 6. INFRAESTRUCTURA REQUERIDA (T3)

### Manifiesto `NK.assets`
```js
NK.assets = {
  manifest: {
    'ui/life.png': { size: 16, palette: 'base' },
    'ui/shield.png': { size: 16, palette: 'base' },
    'effects/purge.png': { size: 64, frames: 8, palette: 'base' },
    ...
  },
  load(key) { /* tolerante a fallos: fallback a CSS */ },
  loadAll() { /* Promise.allSettled, no bloquea juego */ },
  getSprite(key) { /* retorna Image o null */ }
};
```

### Carga Tolerante a Fallos
```js
// En ensureSpriteAtlas - ya existe patron
function ensureSpriteAtlas(key) {
  if (SPRITE_ATLASES[key]) return SPRITE_ATLASES[key];
  const img = new Image();
  img.onload = () => { SPRITE_ATLASES[key] = img; };
  img.onerror = () => { SPRITE_ATLASES[key] = null; console.warn('Asset missing:', key); };
  img.src = `assets/sprites/atlases/${key}.png`;
  return img;
}
```

### Respeto Interruptor Sonido
- Todos los `sfx*()` ya verifican `this.muted` y `this.master`
- Nuevos `sfx*()` deben seguir mismo patron

### Build Standalone (`tools/build-standalone.ps1`)
- Embebe `assets/sprites/atlases/*.png` como base64 en HTML
- **No embebe audio** (0 KB sintetizado)
- Verifica peso total < 500 KB sprites

### `tools/process-assets.js` (nuevo)
```js
// Input: carpeta source PNGs (grandes, cualquier tamaño)
// Output: carpeta atlas cuantizados a paleta, validados
// 1. Lee PNGs source
// 2. Redimensiona por nearest neighbor a multiplo 16px
// 3. Cuantiza a paleta KRAKEN_INK (16 base + 8 por jefe)
// 4. Valida: nombre, dimensiones multiplo 16, peso < budget
// 5. Genera atlas 4x4 (o 4x1 guardianes)
// 6. Escribe PNGs optimizados (zlib level 9)
// 7. Report: peso total, por archivo, alertas > budget
```

---

## FIN DE ESPECIFICACION