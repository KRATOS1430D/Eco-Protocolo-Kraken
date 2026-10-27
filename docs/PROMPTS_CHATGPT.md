# PROMPTS PARA CHATGPT - Generacion de Assets Eco Protocolo Kraken

**Fecha:** 2026-10-26  
**Basado en:** docs/INVENTARIO_RECURSOS.md, docs/ESPECIFICACION_RECURSOS.md  
**Formato:** Un prompt por lote (4-6 recursos), estilo coherente por familia visual

---

## INSTRUCCIONES GENERALES PARA TODOS LOS PROMPTS

**Estilo:** Pixel art 16-bit "bullet hell" oscuro, estilo Eco Protocolo Kraken
- Referencia visual: Naves Navecitas, jefes organicos biomecanicos, paleta cyan/rojo/oscuro
- **Paleta exacta (HEX):**
  - Base: `#e8e2d2` (hull), `#c66c68` (hull2), `#382a3a` (hull3), `#111728` (dark), `#302733` (wing), `#78d8c2` (accent/core)
  - Naves: vega `#78869a`/`#394355`, titan `#d19a62`/`#62432e`, specter `#beb5ba`/`#6e626c`, aurora `#78d8c2`/`#62556b`, quasar `#ad7150`/`#684938`, nova `#e8e2d2`/`#6a606c`
  - Power-ups: rapid `#d19a62`, triple `#a84e58`, shield `#78d8c2`, life `#d4e68a`, emp `#e8e2d2`, repair `#78d8c2`, prism `#e8e2d2`, pierce `#c66c68`, aim `#d19a62`, drone `#78d8c2`, laser `#c66c68`, chain `#78869a`, magnet `#78d8c2`, overdrive `#d19a62`, homing `#78869a`, slow `#78869a`, singularity `#78d8c2`, echo `#d19a62`, mycelium `#78d8c2`, mirror `#beb5ba`
- **Tamaño lienzo:** Segun spec por recurso (multiplo de 16px)
- **Rejilla:** 16x16px base, multiplo exacto
- **Fondo:** Transparente (PNG alpha)
- **NO texto legible, NO marcas de agua, NO firmas**
- **Escalado:** Nearest neighbor (pixel perfect)
- **Cuantizacion:** Paleta 16 colores base + 8 por jefe = 24 max
- **Nombres archivo:** Exactos segun spec (kebab-case, sin espacios)

---

## CHECKLIST DE ACEPTACION POR LOTE
- [ ] Todos los archivos PNG existen con nombres exactos
- [ ] Dimensiones multiplo de 16px
- [ ] Paleta cuantizada (max 24 colores)
- [ ] Fondo transparente
- [ ] Nearest neighbor scaling
- [ ] Peso individual < 100KB, total lote < budget
- [ ] Sin texto, marcas de agua, firmas
- [ ] Estilo coherente con referencia visual del juego

---

## LOTE 1: HUD CRITICO - Vida, Escudo, Grado, FOCO, Esquiva (PRIORIDAD CRITICA)
**Presupuesto:** ~60 KB | **6 archivos** | **Prioridad:** CRITICA

### Recursos:
1. `ui/life.png` - 16x16px - Icono vida (corazon/piloto estilo Navecitas)
2. `ui/shield.png` - 16x16px - Icono escudo (hexagono energetico cyan)
3. `ui/grade-s.png` - 48x16px - Badge "S" cyan brillante
4. `ui/grade-a.png` - 48x16px - Badge "A" verde cyan
5. `ui/grade-b.png` - 48x16px - Badge "B" amarillo/amber
5. `ui/grade-c.png` - 48x16px - Badge "C" naranja/rojo
6. `ui/grade-d.png` - 48x16px - Badge "D" rojo oscuro

### Estilo:
- Pixel art 16-bit, bordes definidos
- Colores: `#78d8c2` (cyan Eco), `#c66c68` (rojo Kraken), `#e8e2d2` (hueso), `#111728` (fondo)
- Grade badges: letra grande centrada, borde 1px, fondo semi-transparente
- Life/Shield: iconos simples reconocibles a 16px

### Prompt:
> Genera 6 sprites PNG para HUD de juego bullet hell "Eco Protocolo Kraken".
> Estilo: Pixel art 16-bit oscuro, biomescanico, paleta cyan/rojo/oscuro.
> Paleta exacta: `#e8e2d2` `#c66c68` `#382a3a` `#111728` `#302733` `#78d8c2` `#e8e2d2` `#78d8c2`
> **Archivos (nombres exactos):**
> 1. `ui/life.png` - 16x16px - Icono vida (corazon/piloto Navecitas)
> 2. `ui/shield.png` - 16x16px - Icono escudo (hexagono energetico cyan)
> 3. `ui/grade-s.png` - 48x16px - Badge "S" cyan brillante
> 4. `ui/grade-a.png` - 48x16px - Badge "A" verde cyan
> 5. `ui/grade-b.png` - 48x16px - Badge "B" amarillo amber
> 6. `ui/grade-c.png` - 48x16px - Badge "C" naranja rojo
> 7. `ui/grade-d.png` - 48x16px - Badge "D" rojo oscuro
> **Especificaciones:** PNG transparente, nearest neighbor, multiplo 16px, cuantizado 16 colores base, sin texto legible fuera de badges grado, sin marcas de agua.
> **Entrega:** 7 archivos PNG + checklist aceptacion.

---

## LOTE 2: BOTONES TACTILES - FOCO y ESQUIVA (PRIORIDAD CRITICA)
**Presupuesto:** ~40 KB | **2 archivos** | **Prioridad:** CRITICA

### Recursos:
1. `buttons/touch-focus.png` - 64x64x3 horizontal (192x64) - Estados: normal/pressed/disabled
2. `buttons/touch-dodge.png` - 64x64x3 horizontal (192x64) - Estados: normal/pressed/disabled

### Estilo:
- Botones circulares 64px, estilo organico biomecanico
- Focus: Ojo/retícula cyan `#78d8c2` con anillo `#c66c68`
- Dodge: Relampago/onda amber `#d19a62` con estela
- Estados: Normal (reposo), Pressed (oscuro + escala 0.95), Disabled (gris `#382a3a` 50% alpha)
- 3 frames horizontales por archivo

### Prompt:
> Genera 2 sprites PNG para botones tactiles juego bullet hell "Eco Protocolo Kraken".
> Estilo: Pixel art 16-bit organico biomecanico, paleta cyan/rojo/oscuro.
> Paleta exacta: `#e8e2d2` `#c66c68` `#382a3a` `#111728` `#302733` `#78d8c2` `#d19a62`
> **Archivos (nombres exactos):**
> 1. `buttons/touch-focus.png` - 192x64px (64x64x3 frames horizontal) - FOCO: ojo/retícula cyan, 3 estados normal/pressed/disabled
> 2. `buttons/touch-dodge.png` - 192x64px (64x64x3 frames horizontal) - ESQUIVA: relampago/onda amber, 3 estados
> **Especificaciones:** PNG transparente, nearest neighbor, 3 frames horizontales por archivo, cuantizado 16 colores base, estilo organico biomecanico coherente con jefes del juego.
> **Entrega:** 2 archivos PNG + checklist aceptacion.

---

## LOTE 3: HUD - FOCO/ESQUIVA ICONOS PC + BUFFS (14) (PRIORIDAD ALTA)
**Presupuesto:** ~80 KB | **16 archivos** | **Prioridad:** ALTA

### Recursos:
1. `ui/focus.png` - 24x24x3 (72x24) - FOCO PC: normal/active/cooldown
2. `ui/dodge.png` - 24x24x3 (72x24) - ESQUIVA PC: normal/ready/cooldown
3-16. `ui/buff-*.png` (14 archivos) - 20x20px cada uno:
   - rapid, triple, shield, life, emp, repair, prism, pierce, aim, drone, laser, chain, magnet, overdrive, homing, slow, singularity, echo, mycelium, mirror
   (Nota: 20 powerups totales, priorizar los 14 mas usados)

### Estilo:
- Iconos 24px (PC) / 20px (buffs) estilo iconos poder
- Colores por powerup (ver paleta especificada)
- Estados: normal/active/cooldown (3 frames horizontal)

### Prompt:
> Genera 16 sprites PNG para HUD PC y buffs juego "Eco Protocolo Kraken".
> Estilo: Pixel art 16-bit, iconos poder claros, paleta por powerup.
> Paleta base + colores powerup: rapid `#d19a62`, triple `#a84e58`, shield `#78d8c2`, life `#d4e68a`, emp `#e8e2d2`, repair `#78d8c2`, prism `#e8e2d2`, pierce `#c66c68`, aim `#d19a62`, drone `#78d8c2`, laser `#c66c68`, chain `#78869a`, magnet `#78d8c2`, overdrive `#d19a62`, homing `#78869a`, slow `#78869a`, singularity `#78d8c2`, echo `#d19a62`, mycelium `#78d8c2`, mirror `#beb5ba`
> **Archivos (nombres exactos):**
> 1. `ui/focus.png` - 72x24px (24x24x3 frames) - FOCO PC: normal/active/cooldown
> 2. `ui/dodge.png` - 72x24px (24x24x3 frames) - ESQUIVA PC: normal/ready/cooldown
> 3-18. `ui/buff-rapid.png` ... `ui/buff-mirror.png` - 20x20px c/u (14 buffs priorizados)
> **Especificaciones:** PNG transparente, nearest neighbor, 3 frames horizontales para focus/dodge, cuantizado paleta base + color powerup, estilo icono poder legible a 20px.
> **Entrega:** 16 archivos PNG + checklist aceptacion.

---

## LOTE 4: EFECTOS GAMEPLAY - PURGA, GRAZE, DASH, EMP (PRIORIDAD ALTA)
**Presupuesto:** ~60 KB | **4 archivos** | **Prioridad:** ALTA

### Recursos:
1. `effects/purge.png` - 64x64x8 horizontal (512x64) - PURGA: 8 frames explosion organica
2. `effects/graze.png` - 16x16x3 horizontal (48x16) - GRAZE: chime visual 3 frames
3. `effects/dash.png` - 8x8x4 horizontal (32x8) - DASH trail: 4 frames estela
4. `effects/emp.png` - 32x32x6 horizontal (192x32) - EMP: pulso 6 frames

### Estilo:
- PURGA: Explosion organica cyan/rojo, expansion + contraccion, particulas `#78d8c2` `#c66c68` `#e8e2d2`
- GRAZE: Chime visual agudo, 3 frames, color `#e8e2d2` `#78d8c2`
- DASH: Estela direccional 4 frames, color `#78d8c2` con fade
- EMP: Anillo expansivo 6 frames, color `#e8e2d2` `#c66c68` con noise visual

### Prompt:
> Genera 4 sprites PNG para efectos gameplay "Eco Protocolo Kraken".
> Estilo: Pixel art 16-bit efectos organicos, paleta cyan/rojo/hueso.
> Paleta: `#e8e2d2` `#c66c68` `#382a3a` `#111728` `#302733` `#78d8c2` `#d19a62`
> **Archivos (nombres exactos):**
> 1. `effects/purge.png` - 512x64px (64x64x8 frames horizontal) - PURGA: explosion organica 8 frames, expansion+contraccion, particulas cyan/rojo/hueso
> 2. `effects/graze.png` - 48x16px (16x16x3 frames) - GRAZE: chime visual agudo 3 frames, colores hueso/cyan
> 3. `effects/dash.png` - 32x8px (8x8x4 frames) - DASH trail: estela direccional 4 frames, cyan con fade
> 4. `effects/emp.png` - 192x32px (32x32x6 frames) - EMP: anillo expansivo 6 frames, hueso/rojo con noise visual
> **Especificaciones:** PNG transparente, nearest neighbor, frames horizontales, cuantizado paleta, animacion fluida 60fps.
> **Entrega:** 4 archivos PNG + checklist aceptacion.

---

## LOTE 5: HUD BARRAS 9-SLICE + GRADO BARRA (PRIORIDAD MEDIA)
**Presupuesto:** ~40 KB | **3 archivos** | **Prioridad:** MEDIA

### Recursos:
1. `hud/grade-bar.png` - 100x4px (9-slice ready: 4-92-4)
2. `hud/threat-bar.png` - 128x8px (9-slice ready: 8-112-8)
3. `hud/boss-bar.png` - 128x16px (9-slice ready: 8-112-8)

### Estilo:
- 9-slice: bordes 8px fijos, centro estirable
- Colores: fondo `#111728`, fill `#78d8c2` (cyan), border `#302733`
- Grade bar: gradiente cyan→verde; Threat: cyan→rojo; Boss: rojo→oscuro

### Prompt:
> Genera 3 sprites PNG 9-slice para barras HUD "Eco Protocolo Kraken".
> Estilo: Pixel art 16-bit UI, 9-slice ready, paleta cyan/rojo/oscuro.
> Paleta: `#111728` `#302733` `#78d8c2` `#c66c68` `#e8e2d2`
> **Archivos (nombres exactos):**
> 1. `hud/grade-bar.png` - 100x4px - 9-slice (left 4, center 92, right 4) - gradiente cyan→verde
> 2. `hud/threat-bar.png` - 128x8px - 9-slice (8, 112, 8) - gradiente cyan→rojo
> 3. `hud/boss-bar.png` - 128x16px - 9-slice (8, 112, 8) - gradiente rojo→oscuro
> **Especificaciones:** PNG transparente, nearest neighbor, 9-slice ready (bordes 8px fijos), cuantizado paleta.
> **Entrega:** 3 archivos PNG + checklist aceptacion.

---

## LOTE 6: JEFES ABISMO - COMPLETAR ATLAS (PRIORIDAD ALTA)
**Presupuesto:** ~150 KB | **5 atlas** | **Prioridad:** ALTA

### Recursos:
Completar atlas `-max` faltantes para jefes ABISMO (10 totales, algunos existen):
- `boss-vigia-max.png` - 256x256 (4x4 frames 64x64) - palette vigia
- `boss-colmena-max.png` - 256x256 - palette colmena
- `boss-taladro-max.png` - 256x256 - palette taladro
- `boss-espiral-max.png` - 256x256 - palette espiral
- `boss-carronero-max.png` - 256x256 - palette carronero
- `boss-geminis-max.png` - 256x256 - palette geminis
- `boss-forja-max.png` - 256x256 - palette forja
- `boss-cancerbero-max.png` - 256x256 - palette cancerbero
- `boss-oraculo-max.png` - 256x256 - palette oraculo
- `boss-leviatan-max.png` - 256x256 - palette leviatan

### Estilo:
- 4x4 frames (64x64 cada frame) = atlas 256x256
- Filas: 0=idle, 1=aviso, 2=ataque, 3=colapso/dano
- Columnas: frames animacion
- Paletas por jefe (ver `config.js:1024-1256`): heredar `KRAKEN_INK` + overrides
- Ejemplo vigia: `hull:#e8e2d2 hull2:#a84e58 hull3:#382a3a dark:#111728 wing:#302733 accent:#78d8c2 core:#e8e2d2 core2:#78d8c2`

### Prompt (UNO POR JEFE - 10 prompts total):
> Genera atlas PNG 256x256px para jefe ABISMO "[NOMBRE JEFE]" juego "Eco Protocolo Kraken".
> Estilo: Pixel art 16-bit jefe organico biomecanico, version ABISMO (mas detalle, dano visible).
> Paleta especifica [JEFE]: `[copiar palette exacta de config.js para este jefe]`
> **Archivo:** `assets/sprites/atlases/boss-[key]-max.png` - 256x256px (4x4 frames 64x64)
> **Layout:** 4 filas x 4 columnas: fila 0=idle/reposo, 1=aviso/tell, 2=ataque/descarga, 3=colapso/dano/muerte
> **Detalles:** Version ABISMO muestra dano progresivo (grietas, brillo nucleo, particulas), mas detalle mecanico/organico que version base.
> **Especificaciones:** PNG transparente, nearest neighbor, 4x4 frames 64x64, cuantizado paleta jefe (max 24 colores), coherente con atlas base existente.
> **Entrega:** 1 archivo PNG por jefe + checklist aceptacion.
> **Nota:** Generar UN prompt por jefe (10 total), usar mismo estilo base pero paleta propia.

---

## LOTE 6: PORTADA / EXTRAS (PRIORIDAD MEDIA)
**Presupuesto:** ~50 KB | **1 archivo** | **Prioridad:** MEDIA

### Recursos:
1. `cover/logo.png` - 256x256px - Logo animado (4 frames vertical 256x256 = 256x1024)

### Estilo:
- Logo "ECO PROTOCOLO KRAKEN" pixel art
- 4 frames: reposo -> pulso -> brillo -> reposo (loop)
- Paleta portada: `#111728` `#78d8c2` `#c66c68` `#d19a62` `#e8e2d2`

### Prompt:
> Genera sprite PNG logo portada animado "Eco Protocolo Kraken".
> Estilo: Pixel art 16-bit logo titulo, animado 4 frames, paleta abismo.
> Paleta: `#111728` `#78d8c2` `#c66c68` `#d19a62` `#e8e2d2`
> **Archivo:** `cover/logo.png` - 256x1024px (256x256x4 frames vertical)
> **Frames:** 0=reposo, 1=pulso suave, 2=brillo intenso, 3=reposo (loop suave 2s)
> **Detalles:** Texto "ECO PROTOCOLO KRAKEN" pixel font, silueta Kraken detras, particulas sutiles.
> **Especificaciones:** PNG transparente, nearest neighbor, 4 frames verticales 256x256, cuantizado paleta portada.
> **Entrega:** 1 archivo PNG + checklist aceptacion.

---

## LOTE 7: SONIDOS SINTETIZADOS - IMPLEMENTACION WEB AUDIO (PRIORIDAD ALTA)
**Presupuesto:** 0 KB | **15 sonidos** | **Prioridad:** ALTA
**Implementacion:** WebAudio en `core.js` (NK.audio) - **NO archivos**

### Lista sonidos a implementar en `NK.audio` (`core.js` ~linea 1185):
1. `sfxDash()` - Dash/Esquiva: `tone(800→400, 40ms, square, 0.02) + noise(0.08, 0.1, 2000)`
2. `sfxGraze()` - Graze: `tone(2000→2500, 15ms, sine, 0.008)`
3. `sfxPurge()` - PURGA: `tone(80→30, 0.5s, sawtooth, 0.05) + noise(0.3, 0.1, 500) + tone(800→1200, 0.1, sine, 0.02)`
4. `sfxShieldBreak()` - Escudo rota: `tone(120→60, 0.3, triangle, 0.06) + noise(0.3, 0.12, 600)`
5. `sfxFocusOn()` - FOCO on: `tone(800→1200→1600, 0.2, sine, 0.015)`
6. `sfxFocusOff()` - FOCO off: `tone(1600→1200→800, 0.2, sine, 0.015)`
7. `sfxGrazeShield()` - Graze shield regen: `tone(1000→1500, 0.1, sine, 0.01) + tone(2000→3000, 0.05, sine, 0.005)`
8. `sfxGrazePurge()` - Graze PURGA cargada: `tone(400→300, 0.15, triangle, 0.02) + tone(800→600, 0.1, sine, 0.01)`
9. `sfxRescue()` - Rescate: `tone(200→800, 0.4, sine, 0.03) + tone(1200→1600, 0.08, sine, 0.015)`
10. `sfxGamepadDisconnect()` - Desconexion mando: `tone(120→80, 0.3, square, 0.04) + noise(0.2, 0.08, 400)`
11. `sfxKrakenRelee()` - KRAKEN RELEE: 3 tonos `tone(170→140, 0.2, sawtooth, 0.03)` x3 delay 150ms
12. `sfxBait()` - SENUELO: `tone(1000→600, 0.2, sawtooth, 0.025)`
13. `sfxPurgeClean()` - PURGA LIMPIA: arpegio `523→659→784→1046` (0.15s c/u, triangle, 0.03)
14. `sfxToastLoot()` - Toast loot: `tone(800→1000, 0.08, triangle, 0.012)`
11. `sfxToastMemory()` - Toast memory: `tone(600→800, 0.1, sine, 0.01)`
12. `sfxToastError()` - Toast error: `tone(200→150, 0.15, square, 0.02)`

### Prompt (IMPLEMENTACION DIRECTA - NO CHATGPT):
> Implementar en `js/core.js` (NK.audio) los 15 sonidos sintetizados listados arriba.
> Usar API existente: `tone(f1,f2,dur,type,vol)` y `noise(dur,vol,cutoff)`.
> Enganchar a eventos:
> - Dash: `entities.js:196` (sfxShield -> cambiar a sfxDash)
> - Graze: `entities.js:1980` (nuevo)
> - PURGA: `entities.js:1993` (nuevo)
> - Escudo rota: `entities.js:707` (sfxHit -> sfxShieldBreak)
> - FOCO on/off: `core.js:1242/1250` (sfxFocusOn/Off)
> - Graze shield: `entities.js:1980` (nuevo)
> - Graze PURGA: `entities.js:1983` (nuevo)
> - Rescate: `director.js:941` (nuevo)
> - Gamepad disconnect: `interface.js:3857` (nuevo)
> - KRAKEN RELEE: `director.js:907` (nuevo)
> - SENUELO: `bosses.js:193` (nuevo)
> - PURGA LIMPIA: `director.js:818` (nuevo)
> - Toasts: `interface.js` showToast (nuevos sfxToast*)

---

## RESUMEN DE LOTES PARA CHATGPT (ORDEN DE PRIORIDAD)

| Lote | Recursos | Tipo | Prioridad | ChatGPT? |
|------|----------|------|-----------|----------|
| 1 | HUD Vida/Escudo/Grado (7) | Sprites | CRITICA | SI |
| 2 | Botones tactiles FOCO/Esquiva (2) | Sprites | CRITICA | SI |
| 3 | HUD FOCO/Esquiva PC + 14 Buffs (16) | Sprites | ALTA | SI |
| 4 | Efectos PURGA/Graze/Dash/EMP (4) | Sprites | ALTA | SI |
| 5 | Barras HUD 9-slice (3) | Sprites | MEDIA | SI |
| 6 | Jefes ABISMO atlas (10) | Atlases | ALTA | SI (1 por jefe) |
| 7 | Portada logo (1) | Sprite | MEDIA | SI |
| 8 | Sonidos sintetizados (15) | WebAudio | ALTA | **NO** (implementar directo) |

**Total estimado ChatGPT:** 43 assets visuales en 7 lotes + 1 implementacion directa WebAudio

---

## FIN DE PROMPTS