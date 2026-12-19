# INVENTARIO DE RECURSOS - Eco Protocolo Kraken

**Fecha:** 2026-10-26  
**Commit base:** f380ea8

---

## A) INVENTARIO DE SONIDO

### Estado actual: Audio 100% sintetizado (WebAudio)
- **Motor:** `NK.audio` en `core.js:1041` - `AudioContext` con osciladores y ruido
- **Sin archivos externos** - todo generado en runtime
- **Control:** `volume`, `musicVolume`, `sfxVolume` (guardados en settings)
- **Toggle:** `toggleMute()` + boton en HUD
- **Escenas musicales:** 19 escenas en `MUSIC_SCENES` (portada, hangar, combate, 10 jefes, foco, finales)

---

### 1.1 Acciones del Jugador

| Accion | Sonido actual | Como se produce | Prioridad | Justificacion |
|--------|---------------|-----------------|-----------|---------------|
| Disparo principal | `sfxShoot()` - tone 1250→520Hz, square, 50ms | `core.js:1185` | **ALTA** | Accion mas frecuente, necesita identidad clara |
| Disparo rapido (buff rapid) | Mismo `sfxShoot()` con intervalo reducido | `entities.js:266` | MEDIA | Distinguir buff activo |
| Misiles | `sfxMissile()` - tone 620→1120Hz, sawtooth, 90ms | `core.js:1202` | ALTA | Feedback critico de poder |
| Drones | `sfxDrone()` - tone 1500→980Hz, triangle, 45ms | `core.js:1203` | MEDIA | Feedback de buff drone |
| Laser orbital | `sfxBeam()` - tone 180→60Hz + ruido, sawtooth | `core.js:1204` | ALTA | Poder distintivo |
| EMP | `sfxEMP()` - noise + tone 90→36Hz + 520→160Hz | `core.js:1201` | ALTA | Efecto area unico |
| Escudo (hit absorbido) | `sfxShield()` - noise + tone 300→90Hz | `core.js:1200` | ALTA | Feedback defensivo critico |
| Esquiva/Dash | `sfxShield()` (reusado) | `entities.js:196` | **ALTA** | Accion clave, necesita sonido propio |
| FOCO on/off | Cambio musica a `foco` + tone 660→990Hz (toggleMute) | `core.js:1242,1144` | MEDIA | Cambio de musica ya senala, pero toggle podia tener sonido |
| Graze (rozadura) | Ninguno (solo toast visual) | `entities.js:1980` | **ALTA** | Mecanica de riesgo/recompensa, merece audio sutil |
| Power-up recogido | `sfxPowerup()` - tone 720→1080→1440Hz | `core.js:1192` | MEDIA | Feedback de progresion |
| Recoger chatarra | Ninguno | - | MEDIA | Recurso principal, feedback economico |
| Subida de nivel (level up) | `sfxLevel()` - tone 520→880→1320Hz | `core.js:1196` | BAJA | Ocasional |
| Muerte jugador | `sfxHit()` + `sfxGameOver()` | `core.js:1187,1221` | ALTA | Momento critico |
| Rescate (reimpresion) | Ninguno (solo toast) | `director.js:941` | MEDIA | Mecanica importante |
| Compra en Taller | `sfxBuy()` - tone 520→780→1170Hz | `core.js:1228` | BAJA | Solo en menus |
| Error compra | `sfxError()` - tone 260→160Hz square | `core.js:1232` | BAJA | Solo en menus |

### 1.2 Eventos de Combate

| Evento | Sonido actual | Como se produce | Prioridad | Justificacion |
|--------|---------------|-----------------|-----------|---------------|
| Impacto jugador (hit) | `sfxHit()` - noise + tone 160→45Hz | `core.js:1187` | **ALTA** | Feedback dano critico |
| Escudo rota (sin escudo) | `sfxHit()` (mismo) | `entities.js:707` | **ALTA** | Distinguir de hit con escudo |
| Enemigo disparando | `sfxEnemyShoot()` - tone 340→185Hz sawtooth | `core.js:1186` | MEDIA | Diferenciar de disparo jugador |
| Enemigo muerto | `sfxExplosion(false)` | `core.js:1188` | MEDIA | Feedback kill |
| Enemigo elite muerto | `sfxExplosion(true)` | `core.js:1188` | MEDIA | Diferenciar elite |
| Jefe aparece | `sfxBossAlert()` - 4 tonos escalonados | `core.js:1205` | **ALTA** | Momento tension |
| Jefe cambia fase | `sfxBossAlert()` (reusado) + musica cambia | `bosses.js:315,446` | MEDIA | Cambio musica ya senala |
| Parte jefe destruida | `sfxExplosion(true)` + `sfxLevel()` | `bosses.js:537,602` | MEDIA | Progreso en jefe |
| Jefe medio vida | `musicBossHalf()` (cambio musica) | `bosses.js:559` | MEDIA | Cambio musica senala |
| Jefe destruido | `sfxBossDeath()` + `sfxExplosion(true)` + `sfxVictory()` | `core.js:1210,1188,1216` | **ALTA** | Climax de nodo |
| Guardian aparece | `sfxBossAlert()` (reusado) | `bosses.js:383` | MEDIA | Mini-jefe |
| Guardian destruido | `sfxExplosion(true)` | `entities.js:1405` | MEDIA | Progreso |
| PURGA activada | Ninguno (solo toast + particulas) | `entities.js:1993` | **ALTA** | Mecanica poderosa, necesita sonido epico |
| Graze (rozadura) | Ninguno | `entities.js:1980` | **ALTA** | Mecanica central bullet hell |
| Escudo reforjado (regen) | `sfxShield()` + toast | `entities.js:163` | MEDIA | Feedback regeneracion |

### 1.3 Interfaz y Menus

| Evento | Sonido actual | Como se produce | Prioridad | Justificacion |
|--------|---------------|-----------------|-----------|---------------|
| Click boton | `sfxClick()` - tone 640→880Hz triangle | `core.js:1227` | MEDIA | Feedback UI basico |
| Toggle MUTE | `toggleMute()` - tone 660→990Hz | `core.js:1144` | BAJA | Ya tiene sonido |
| Error validacion | `sfxError()` - tone 260→160Hz square | `core.js:1232` | BAJA | Solo menus |
| Toast aparece | Ninguno | `interface.js` | BAJA | Visual suficiente |
| Cambio pestaña/tab | Ninguno | `interface.js` | BAJA | Visual suficiente |
| Navegacion teclado | Ninguno | - | BAJA | Solo PC |
| Pantalla resultados (win) | `sfxVictory()` - arpegio ascendente | `core.js:1216` | MEDIA | Climax |
| Pantalla game over | `sfxGameOver()` - noise + arpegio descendente | `core.js:1221` | MEDIA | Climax negativo |
| Pantalla portada | Musica `portada` | `core.js:956` | MEDIA | Ambiente |
| Pantalla hangar | Musica `hangar` | `core.js:967` | MEDIA | Ambiente |
| Desconexion mando | Ninguno (solo toast + pausa) | `interface.js:3857` | MEDIA | Feedback hardware |
| Aviso PURGA | Ninguno (solo toast) | `director.js:818` | MEDIA | Evento especial |
| Aviso KRAKEN RELEE | Ninguno (solo toast) | `director.js:907` | MEDIA | Evento especial |
| Aviso SENUELO | Ninguno (solo toast) | `bosses.js:193` | MEDIA | Evento especial |

### 1.4 Resumen Sonido
- **Total eventos identificados:** ~45
- **Con sonido propio:** ~22
- **Comparten sonido:** ~12
- **Sin sonido:** ~11
- **Prioridad ALTA sin sonido:** Dash/Esquiva, Graze, PURGA, Graze

---

## B) INVENTARIO VISUAL (SPRITES/ANIMACIONES)

### Estado actual: Sprites en atlas PNG (base64 en HTML autonomo)
- **Atlas cargados:** 48 atlases en `interface.js:23-68`
- **Carga:** Perezosa (lazy) para skins/max variants
- **Render:** `drawAtlasCell()` 4x4 frames por atlas
- **Escalado:** `image-rendering: pixelated` (CSS)
- **Paleta:** Ver `KRAKEN_INK` y paletas por jefe en `config.js:1024-1256`

### 2.1 Sprites Existentes (Revisar calidad)

| Categoria | Atlas | Estado | Problemas detectados | Prioridad mejora |
|-----------|-------|--------|---------------------|------------------|
| Naves (6) | `ships.png` | 3x3 frames 160x160 | OK | BAJA |
| Skins naves | `ship-skins.png` | Lazy load | OK | BAJA |
| Enemigos base | `common.png`, `resistant.png`, `special.png` | 4x4 frames | Verificar consistencia | MEDIA |
| Guardianes (6) | `guardian-*.png` | 4x1 frames (no 4x4) | Nota en codigo linea 118 | MEDIA |
| Jefes base (10) | `boss-*.png` | 4x4 frames | Verificar anatomia ABISMO | ALTA |
| Jefes ABISMO (10) | `boss-*-max.png` | 4x4 frames | Solo 50% implementados? | ALTA |
| Explosiones | `effects-explosions.png` | 4x4 frames | 4 tipos (0-3) | MEDIA |
| Energia/Escudos | `effects-energy.png` | 4x4 frames | 3 filas (0,1,2) | MEDIA |
| Iconos UI | `ui-icons.png` | ? | Verificar cobertura | MEDIA |
| Poderes UI | `ui-powers-1/2.png` | ? | 2 atlas, verificar completitud | MEDIA |
| Cursor | `ui-cursor.png` | ? | Verificar | BAJA |
| Logros | `achievement-icons.png` | ? | Verificar 12+ iconos | MEDIA |
| Portada/Cicatrices | `cover-scars.png`, `cover-routes.png`, `cover-memory.png`, `cover-cero.png` | 4 atlas | Portada visual | MEDIA |

### 2.2 Elementos Solo CSS/Texto (Candidatos a Sprites)

| Elemento | Estado actual | Propuesta | Tamaño | Prioridad |
|----------|---------------|-----------|--------|-----------|
| **HUD - Vida** | `<i class="life-pip">` CSS bars | Sprite corazon/piloto 12x12px | 12x12px x 5 | **ALTA** |
| **HUD - Escudo** | Texto `ESCUDO X/Y` | Sprite escudo 16x16px + contador | 16x16px | **ALTA** |
| **HUD - Score** | Texto grande CSS | Numeros sprite font 16x24px | 16x24px c/u | ALTA |
| **HUD - Amenaza** | Barra CSS `.threat-track` | Sprite barra 9-slice 128x8px | 128x8px | MEDIA |
| **HUD - Jefe** | `.boss-hud` texto + barra | Sprite jefe mini + barra 9-slice | 64x16px | MEDIA |
| **HUD - Grado** | Texto `GRADO X` | Badge sprite 48x16px (S/A/B/C/D) | 48x16px | ALTA |
| **HUD - FOCO** | Boton CSS `.icon-button` | Sprite icono FOCO 24x24px | 24x24px | ALTA |
| **HUD - Esquiva** | Boton CSS + anillo CSS | Sprite dash 24x24px + anillo 9-slice | 24x24px | ALTA |
| **HUD - Buffs** | `.buff-chip` CSS | Sprite icono 20x20px por buff (14 buffs) | 20x20px | ALTA |
| **Botones tactiles FOCO/EVADIR** | CSS `.focus-button`/`.dodge-button` | Sprites 64x64px con estados | 64x64px | **ALTA** |
| **Pista touch** | Texto CSS `.touch-hint` | Sprite animado 2 frames | 200x40px | MEDIA |
| **Pausa/Menu** | CSS overlay + botones | Panel 9-slice + sprites botones | 256x192px | MEDIA |
| **Resultados (Win/Over)** | Texto + CSS | Panel 9-slice + sprites medal | 280x200px | MEDIA |
| **Portada** | CSS gradients + texto | Sprite logo animado + particulas | 256x256px | MEDIA |
| **HUD - Cronometro** | Texto `MM:SS` | Sprite font numeros | 16x24px | BAJA |
| **Toast/Notificaciones** | CSS `.toast` | Icono 16x16px por tipo (loot/memory/error) | 16x16px | BAJA |
| **Barra progreso grado** | CSS `hud-grade-progress` | Sprite 9-slice 100x4px | 100x4px | MEDIA |

### 2.3 Efectos de Particulas (Solo codigo)

| Efecto | Estado | Propuesta | Prioridad |
|--------|--------|-----------|-----------|
| Estela nave | Particulas codigo `addParticle` | Sprite estela 8x8px 4 frames | MEDIA |
| Explosion enemiga | `spawnSpriteEffect('effects-explosions')` | Ya usa atlas | - |
| Explosion grande | `spawnSpriteEffect` row 1 | Ya usa atlas | - |
| Escudo hit | `spawnSpriteEffect('effects-energy', 0)` | Ya usa atlas | - |
| Dash trail | `spawnSpriteEffect('effects-energy', 2)` | Ya usa atlas | - |
| EMP | Particulas codigo | Sprite EMP 32x32px 6 frames | MEDIA |
| PURGA | Solo particulas codigo | Sprite PURGA 64x64px 8 frames | **ALTA** |
| Graze flash | `state.grazeFlash` + canvas arc | Sprite graze 16x16px 3 frames | **ALTA** |
| Shield regen | `spawnSpriteEffect('effects-energy', 0)` | Ya usa atlas | - |
| Power-up spawn | `popText` + particulas | Sprite power-up 16x16px | BAJA |

### 2.4 Sprites Naves/Enemigos - Inconsistencias

| Elemento | Problema | Solucion |
|----------|----------|----------|
| Guardianes | Atlas 4x1 no 4x4 (codigo linea 118) | Estandarizar a 4x4 o documentar |
| Jefes ABISMO | Solo algunos tienen `-max` atlas | Completar 10 jefes ABISMO |
| Naves | 3 frames animacion (0,1,2) - frame 2 rara vez usado | Verificar uso frame 2 |
| Enemigos base | 3 atlas (common/resistant/special) | Verificar cobertura 6 tipos |

---

## C) RESUMEN - TOP 15

### Top 15 Sonidos por Impacto/Coste (0 KB sintetizados)

| # | Sonido | Evento | Tipo | Impacto | Coste | Estado |
|---|--------|--------|------|---------|-------|--------|
| 1 | **Dash/Esquiva** | Esquiva/Dash | Sintetizado | **CRITICO** | 0 KB | FALTA |
| 2 | **Graze** | Rozadura bullet hell | Sintetizado | **CRITICO** | 0 KB | FALTA |
| 3 | **PURGA** | Purga activada | Sintetizado | **ALTA** | 0 KB | FALTA |
| 4 | **Escudo rota** | Hit sin escudo | Sintetizado | **ALTA** | 0 KB | REUSA hit |
| 5 | **FOCO on/off** | Toggle concentracion | Sintetizado | MEDIA | 0 KB | PARCIAL |
| 6 | **Graze shield regen** | Escudo por graze | Sintetizado | MEDIA | 0 KB | FALTA |
| 7 | **Graze PURGA cargada** | PURGA lista por graze | Sintetizado | MEDIA | 0 KB | FALTA |
| 8 | **Rescate** | Reimpresion emergencia | Sintetizado | MEDIA | 0 KB | FALTA |
| 9 | **Desconexion mando** | Gamepad desconectado | Sintetizado | MEDIA | 0 KB | FALTA |
| 10 | **KRAKEN RELEE aviso** | Relectura patron letal | Sintetizado | MEDIA | 0 KB | FALTA |
| 11 | **SENUELO activado** | Contramedida bait | Sintetizado | MEDIA | 0 KB | FALTA |
| 12 | **PURGA LIMPIA** | Sin dano en descarga | Sintetizado | BAJA | 0 KB | FALTA |
| 13 | **Escudo regenerado** | Regen ABISMO | Sintetizado | BAJA | 0 KB | REUSA shield |
| 14 | **Nivel completado** | Nodo destruido | Sintetizado | BAJA | 0 KB | REUSA level |
| 15 | **Toast tipos** | Iconos loot/memory/error | Sintetizado | BAJA | 0 KB | FALTA |

### Top 15 Visuales por Impacto/Coste

| # | Sprite/Animacion | Donde | Tipo | Tamaño | Prioridad |
|---|------------------|-------|------|--------|-----------|
| 1 | **Dash/Esquiva boton** | HUD tactil | Sprite 3 estados | 64x64px | **CRITICA** |
| 2 | **FOCO boton** | HUD tactil | Sprite 3 estados | 64x64px | **CRITICA** |
| 3 | **Vida/Shield HUD** | HUD principal | Sprites + font | 16x16 / 16x24 | **CRITICA** |
| 4 | **Grado badge** | HUD | Sprite S/A/B/C/D | 48x16px | **ALTA** |
| 5 | **FOCO icono** | HUD PC | Sprite 3 estados | 24x24px | **ALTA** |
| 6 | **Esquiva icono** | HUD PC | Sprite 3 estados | 24x24px | **ALTA** |
| 7 | **Buffs iconos (14)** | HUD | Sprite por buff | 20x20px | **ALTA** |
| 8 | **PURGA efecto** | Gameplay | Sprite 8 frames | 64x64px | **ALTA** |
| 9 | **Graze flash** | Gameplay | Sprite 3 frames | 16x16px | **ALTA** |
| 10 | **Escudo regenerado** | Gameplay | Sprite 4 frames | 16x16px | MEDIA |
| 11 | **Dash trail** | Gameplay | Sprite 4 frames | 8x8px | MEDIA |
| 12 | **EMP efecto** | Gameplay | Sprite 6 frames | 32x32px | MEDIA |
| 13 | **HUD Barras 9-slice** | Amenaza/Jefe | 9-slice | 128x8px | MEDIA |
| 14 | **Jefes ABISMO atlas** | 10 jefes | Completar atlas | 256x256px | **ALTA** |
| 15 | **Portada logo** | Portada | Sprite animado | 256x256px | MEDIA |

---

## D) PALETA OFICIAL (Hex exactos)

### Colores Base (KRAKEN_INK - `config.js:1231`)
```
hull:      #e8e2d2  (casco claro)
hull2:     #c66c68  (casco medio - rojo Kraken)
hull3:     #382a3a  (casco oscuro)
dark:      #111728  (fondo/negro suave)
wing:      #302733  (alas/extremos)
accent:    #78d8c2  (acento cyan Eco)
core:      #e8e2d2  (nucleo claro)
core2:     #78d8c2  (nucleo cyan)
```

### Colores Naves (config.js:179-301)
```
vega:      #78869a / #394355
titan:     #d19a62 / #62432e
specter:   #beb5ba / #6e626c
aurora:    #78d8c2 / #62556b
quasar:    #ad7150 / #684938
nova:      #e8e2d2 / #6a606c
```

### Colores Power-ups (config.js:364-474)
```
rapid:      #d19a62    triple:     #a84e58
shield:     #78d8c2    life:       #d4e68a
emp:        #e8e2d2    repair:     #78d8c2
prism:      #e8e2d2    pierce:     #c66c68
aim:        #d19a62    drone:      #78d8c2
laser:      #c66c68    chain:      #78869a
magnet:     #78d8c2    overdrive:  #d19a62
homing:     #78869a    slow:       #78869a
singularity:#78d8c2    echo:       #d19a62
mycelium:   #78d8c2    mirror:     #beb5ba
overdrive:  #d19a62    homing:     #78869a
```

### Colores Enemigos (config.js:931-970)
```
grunt:      #78869a    shooter:    #c66c68
weaver:     #c8bda9    kamikaze:   #c66c68
tank:       #68616e    cyst:       #a84e58
needle:     #78d8c2
```

### Paletas Jefes (config.js:1024-1256) - 10 jefes con `hull, hull2, hull3, dark, wing, accent, core, core2`

---

## E) ARQUITECTURA TECNICA ACTUAL

### Audio (`core.js:1041-1350`)
- **WebAudio API** 100% sintetizado
- `AudioContext` + `GainNode` master/music/sfx
- `noiseBuffer` pregenerado (ruido blanco filtrado)
- `tone(f1,f2,dur,type,vol)` - oscilador con rampa exponencial
- `noise(dur,vol,cutoff)` - ruido blanco con lowpass
- Musica: secuenciador BPM con `MUSIC_SCENES` (19 escenas)
- Transiciones: crossfade buses + filtro lowpass sweep
- FOCO: tema propio con `focusLock` y retorno automatico
- Silencio: `musicSilence()` con heartbeat

### Sprites (`interface.js:23-110`)
- `SPRITE_ATLASES` object cache
- Carga lazy para `-max` y `ship-skins`
- `ensureSpriteAtlas(key)` carga bajo demanda
- `drawAtlasCell(ctx, atlas, cols, rows, col, row, x, y, w, h, alpha)`
- Atlases 4x4 frames (excepto guardianes 4x1)
- `image-rendering: pixelated` en CSS
- Base64 embebido en HTML autonomo (24MB)

### HUD/UI (`interface.js:2300-2600`)
- `updateHUD()` cada frame en `drawFrame()`
- `_prevHUD` diffing para no reescribir DOM inutilmente
- `data-ui-mode` en `<html>` para responsive (touch/pc/auto)
- `currentUiMode()` detecta touch/pointer/hover
- `NK.layout.compactBuffs()` limita buffs visibles en touch

---

## F) PRESUPUESTO RECURSOS NUEVOS

- **Total:** 500 KB maximo
- **Sprites:** ~300 KB (PNG cuantizado paleta 16 colores, nearest neighbor)
- **Audio sintetizado:** 0 KB (WebAudio en runtime)
- **Audio archivos (si necesarios):** ~200 KB maximo (OGG mono, <5s cada uno)

### Formatos requeridos
- **Sprites:** PNG, transparente, cuantizado a paleta juego (16 colores base + por jefe), nearest neighbor, multiplo de 16px
- **Audio archivos:** OGG mono, 44.1kHz, <5s, normalizado -3dB
- **Audio sintetizado:** WebAudio en `NK.audio` (0 KB)

### Nomenclatura
```
sprites/
  ui/
    life.png          # 16x16
    shield.png        # 16x16
    grade-s.png       # 48x16
    grade-a.png       # 48x16
    ...
    buff-rapid.png    # 20x20
    ...
  effects/
    purge.png         # 64x64x8 frames horizontal
    graze.png         # 16x16x3
    dash.png          # 8x8x4
    emp.png           # 32x32x6
    ...
  buttons/
    touch-focus.png   # 64x64x3 (normal/pressed/disabled)
    touch-dodge.png   # 64x64x3
    ...
```

---

**FIN DEL INVENTARIO**