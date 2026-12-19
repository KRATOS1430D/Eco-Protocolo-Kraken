# MANIFIESTO DOCUMENTAL DE LAS 56 CELDAS DE ATLAS UNIVERSALES

Fuente: `scratch/sprite-atlas-normalized/manifest-56-cells.json` (aprobado por el usuario en FASE 10.2).
Los nombres y el orden son exactamente los de la normalizacion. Cada celda mide 64x64 px.
Las columnas "consumidor posible" son PROPUESTAS documentales: NO se implementaron mecanicas M1-M14.
Las familias A-J se usan solo en el visualizador temporal `scratch/sprite-atlas-viewer.html`.

| Familia | Atlas | Descripcion | Celdas | Consumidor posible (no implementado) |
|---|---|---|---:|---|
| A | `hazards-destructible` | Bloques de escoria y quistes | 8 | hazard destructible / organo de contencion (propuesto) |
| B | `hazards-destructible` | Placas de forja y relevos de enjambre | 8 | hazard de forja / nodo de enjambre (propuesto) |
| C | `terrain-hazards` | Cicatrices termicas | 4 | capa de peligro termico del terreno (propuesto) |
| D | `terrain-hazards` | Paredes de contencion y raices | 4 | terreno solido / barrera (propuesto) |
| E | `bullets-fx` | Orbes divididos y fragmentos | 8 | proyectil del jugador / fragmento de impacto (propuesto) |
| F | `bullets-fx` | Agujas, chispas y misiles | 8 | proyectil fino / misil teledirigido (propuesto) |
| G | `boss-organs-fx` | Nucleos de interrupcion | 4 | organo vulnerable de jefe (propuesto) |
| H | `boss-organs-fx` | Escudos hexagonales | 4 | escudo de jefe / fase de impacto (propuesto) |
| I | `fx-telegraphs` | Avisos y flechas | 4 | telegrafo de ataque / aviso de carril (propuesto) |
| J | `fx-telegraphs` | Bloqueos y estado activo | 4 | telegrafo de bloqueo / anclaje de habito (propuesto) |

## hazards-destructible

Archivo: `assets/sprites/atlases/hazards-destructible.webp` - 256x256 - grilla 4x4 - 16 celdas.

| # | Nombre | Fila | Col | Origen [x0,y0,x1,y1] | Destino [x0,y0,x1,y1] | Estado visual | Familia | Consumidor posible |
|---:|---|---:|---:|---|---|---|---|---|
| 1 | `slag_block_intact` | 1 | 1 | [0, 0, 314, 314] | [0, 0, 64, 64] | intact | A | hazard destructible / organo de contencion (propuesto) |
| 2 | `slag_block_cracked` | 1 | 2 | [314, 0, 627, 314] | [64, 0, 128, 64] | cracked | A | hazard destructible / organo de contencion (propuesto) |
| 3 | `slag_block_critical` | 1 | 3 | [627, 0, 940, 314] | [128, 0, 192, 64] | critical | A | hazard destructible / organo de contencion (propuesto) |
| 4 | `slag_block_shattered` | 1 | 4 | [940, 0, 1254, 314] | [192, 0, 256, 64] | shattered | A | hazard destructible / organo de contencion (propuesto) |
| 5 | `cyst_sac_closed` | 2 | 1 | [0, 314, 314, 627] | [0, 64, 64, 128] | closed | A | hazard destructible / organo de contencion (propuesto) |
| 6 | `cyst_sac_cracking` | 2 | 2 | [314, 314, 627, 627] | [64, 64, 128, 128] | estado unico | A | hazard destructible / organo de contencion (propuesto) |
| 7 | `cyst_sac_bloom` | 2 | 3 | [627, 314, 940, 627] | [128, 64, 192, 128] | estado unico | A | hazard destructible / organo de contencion (propuesto) |
| 8 | `cyst_sac_ruptured` | 2 | 4 | [940, 314, 1254, 627] | [192, 64, 256, 128] | estado unico | A | hazard destructible / organo de contencion (propuesto) |
| 9 | `forge_plate_intact` | 3 | 1 | [0, 627, 314, 940] | [0, 128, 64, 192] | intact | B | hazard de forja / nodo de enjambre (propuesto) |
| 10 | `forge_plate_dented` | 3 | 2 | [314, 627, 627, 940] | [64, 128, 128, 192] | estado unico | B | hazard de forja / nodo de enjambre (propuesto) |
| 11 | `forge_plate_overheated` | 3 | 3 | [627, 627, 940, 940] | [128, 128, 192, 192] | estado unico | B | hazard de forja / nodo de enjambre (propuesto) |
| 12 | `forge_plate_split` | 3 | 4 | [940, 627, 1254, 940] | [192, 128, 256, 192] | split | B | hazard de forja / nodo de enjambre (propuesto) |
| 13 | `swarm_relay_idle` | 4 | 1 | [0, 940, 314, 1254] | [0, 192, 64, 256] | idle | B | hazard de forja / nodo de enjambre (propuesto) |
| 14 | `swarm_relay_active` | 4 | 2 | [314, 940, 627, 1254] | [64, 192, 128, 256] | active | B | hazard de forja / nodo de enjambre (propuesto) |
| 15 | `swarm_relay_overload` | 4 | 3 | [627, 940, 940, 1254] | [128, 192, 192, 256] | overload | B | hazard de forja / nodo de enjambre (propuesto) |
| 16 | `swarm_relay_broken` | 4 | 4 | [940, 940, 1254, 1254] | [192, 192, 256, 256] | broken | B | hazard de forja / nodo de enjambre (propuesto) |

## terrain-hazards

Archivo: `assets/sprites/atlases/terrain-hazards.webp` - 256x128 - grilla 4x2 - 8 celdas.

| # | Nombre | Fila | Col | Origen [x0,y0,x1,y1] | Destino [x0,y0,x1,y1] | Estado visual | Familia | Consumidor posible |
|---:|---|---:|---:|---|---|---|---|---|
| 1 | `thermal_scar_hot` | 1 | 1 | [0, 0, 384, 512] | [0, 0, 64, 64] | hot | C | capa de peligro termico del terreno (propuesto) |
| 2 | `thermal_scar_peak` | 1 | 2 | [384, 0, 768, 512] | [64, 0, 128, 64] | peak | C | capa de peligro termico del terreno (propuesto) |
| 3 | `thermal_scar_cooling` | 1 | 3 | [768, 0, 1152, 512] | [128, 0, 192, 64] | cooling | C | capa de peligro termico del terreno (propuesto) |
| 4 | `thermal_scar_fading` | 1 | 4 | [1152, 0, 1536, 512] | [192, 0, 256, 64] | fading | C | capa de peligro termico del terreno (propuesto) |
| 5 | `containment_wall_off` | 2 | 1 | [0, 512, 384, 1024] | [0, 64, 64, 128] | off | D | terreno solido / barrera (propuesto) |
| 6 | `containment_wall_on` | 2 | 2 | [384, 512, 768, 1024] | [64, 64, 128, 128] | on | D | terreno solido / barrera (propuesto) |
| 7 | `root_wall_solid` | 2 | 3 | [768, 512, 1152, 1024] | [128, 64, 192, 128] | solid | D | terreno solido / barrera (propuesto) |
| 8 | `root_wall_hatch` | 2 | 4 | [1152, 512, 1536, 1024] | [192, 64, 256, 128] | hatch | D | terreno solido / barrera (propuesto) |

## bullets-fx

Archivo: `assets/sprites/atlases/bullets-fx.webp` - 256x256 - grilla 4x4 - 16 celdas.

| # | Nombre | Fila | Col | Origen [x0,y0,x1,y1] | Destino [x0,y0,x1,y1] | Estado visual | Familia | Consumidor posible |
|---:|---|---:|---:|---|---|---|---|---|
| 1 | `split_orb_base` | 1 | 1 | [0, 0, 314, 314] | [0, 0, 64, 64] | base | E | proyectil del jugador / fragmento de impacto (propuesto) |
| 2 | `split_orb_charge` | 1 | 2 | [314, 0, 627, 314] | [64, 0, 128, 64] | charge | E | proyectil del jugador / fragmento de impacto (propuesto) |
| 3 | `split_orb_plus` | 1 | 3 | [627, 0, 940, 314] | [128, 0, 192, 64] | plus | E | proyectil del jugador / fragmento de impacto (propuesto) |
| 4 | `split_orb_cross` | 1 | 4 | [940, 0, 1254, 314] | [192, 0, 256, 64] | cross | E | proyectil del jugador / fragmento de impacto (propuesto) |
| 5 | `shard_dark` | 2 | 1 | [0, 314, 314, 627] | [0, 64, 64, 128] | dark | E | proyectil del jugador / fragmento de impacto (propuesto) |
| 6 | `shard_ember` | 2 | 2 | [314, 314, 627, 627] | [64, 64, 128, 128] | ember | E | proyectil del jugador / fragmento de impacto (propuesto) |
| 7 | `shard_lance` | 2 | 3 | [627, 314, 940, 627] | [128, 64, 192, 128] | lance | E | proyectil del jugador / fragmento de impacto (propuesto) |
| 8 | `shard_magma` | 2 | 4 | [940, 314, 1254, 627] | [192, 64, 256, 128] | magma | E | proyectil del jugador / fragmento de impacto (propuesto) |
| 9 | `needle_bolt_1` | 3 | 1 | [0, 627, 314, 940] | [0, 128, 64, 192] | fase 1 | F | proyectil fino / misil teledirigido (propuesto) |
| 10 | `needle_bolt_2` | 3 | 2 | [314, 627, 627, 940] | [64, 128, 128, 192] | fase 2 | F | proyectil fino / misil teledirigido (propuesto) |
| 11 | `needle_bolt_trail` | 3 | 3 | [627, 627, 940, 940] | [128, 128, 192, 192] | trail | F | proyectil fino / misil teledirigido (propuesto) |
| 12 | `needle_spark_split` | 3 | 4 | [940, 627, 1254, 940] | [192, 128, 256, 192] | split | F | proyectil fino / misil teledirigido (propuesto) |
| 13 | `scent_ember_shot` | 4 | 1 | [0, 940, 314, 1254] | [0, 192, 64, 256] | estado unico | F | proyectil fino / misil teledirigido (propuesto) |
| 14 | `scent_orb_cyan` | 4 | 2 | [314, 940, 627, 1254] | [64, 192, 128, 256] | estado unico | F | proyectil fino / misil teledirigido (propuesto) |
| 15 | `hunter_missile_1` | 4 | 3 | [627, 940, 940, 1254] | [128, 192, 192, 256] | fase 1 | F | proyectil fino / misil teledirigido (propuesto) |
| 16 | `hunter_missile_trail` | 4 | 4 | [940, 940, 1254, 1254] | [192, 192, 256, 256] | trail | F | proyectil fino / misil teledirigido (propuesto) |

## boss-organs-fx

Archivo: `assets/sprites/atlases/boss-organs-fx.webp` - 256x128 - grilla 4x2 - 8 celdas.

| # | Nombre | Fila | Col | Origen [x0,y0,x1,y1] | Destino [x0,y0,x1,y1] | Estado visual | Familia | Consumidor posible |
|---:|---|---:|---:|---|---|---|---|---|
| 1 | `core_interrupt_closed` | 1 | 1 | [0, 0, 384, 512] | [0, 0, 64, 64] | closed | G | organo vulnerable de jefe (propuesto) |
| 2 | `core_interrupt_opening` | 1 | 2 | [384, 0, 768, 512] | [64, 0, 128, 64] | opening | G | organo vulnerable de jefe (propuesto) |
| 3 | `core_interrupt_exposed` | 1 | 3 | [768, 0, 1152, 512] | [128, 0, 192, 64] | exposed | G | organo vulnerable de jefe (propuesto) |
| 4 | `core_interrupt_broken` | 1 | 4 | [1152, 0, 1536, 512] | [192, 0, 256, 64] | broken | G | organo vulnerable de jefe (propuesto) |
| 5 | `hex_shield_dormant` | 2 | 1 | [0, 512, 384, 1024] | [0, 64, 64, 128] | dormant | H | escudo de jefe / fase de impacto (propuesto) |
| 6 | `hex_shield_active` | 2 | 2 | [384, 512, 768, 1024] | [64, 64, 128, 128] | active | H | escudo de jefe / fase de impacto (propuesto) |
| 7 | `hex_shield_impact` | 2 | 3 | [768, 512, 1152, 1024] | [128, 64, 192, 128] | impact | H | escudo de jefe / fase de impacto (propuesto) |
| 8 | `hex_shield_shattered` | 2 | 4 | [1152, 512, 1536, 1024] | [192, 64, 256, 128] | shattered | H | escudo de jefe / fase de impacto (propuesto) |

## fx-telegraphs

Archivo: `assets/sprites/atlases/fx-telegraphs.webp` - 256x128 - grilla 4x2 - 8 celdas.

| # | Nombre | Fila | Col | Origen [x0,y0,x1,y1] | Destino [x0,y0,x1,y1] | Estado visual | Familia | Consumidor posible |
|---:|---|---:|---:|---|---|---|---|---|
| 1 | `target_reticle_warn` | 1 | 1 | [0, 0, 384, 512] | [0, 0, 64, 64] | warn | I | telegrafo de ataque / aviso de carril (propuesto) |
| 2 | `eruption_warning` | 1 | 2 | [384, 0, 768, 512] | [64, 0, 128, 64] | estado unico | I | telegrafo de ataque / aviso de carril (propuesto) |
| 3 | `lane_arrow_right` | 1 | 3 | [768, 0, 1152, 512] | [128, 0, 192, 64] | estado unico | I | telegrafo de ataque / aviso de carril (propuesto) |
| 4 | `habit_lock_warn` | 1 | 4 | [1152, 0, 1536, 512] | [192, 0, 256, 64] | warn | I | telegrafo de ataque / aviso de carril (propuesto) |
| 5 | `target_reticle_lock` | 2 | 1 | [0, 512, 384, 1024] | [0, 64, 64, 128] | lock | J | telegrafo de bloqueo / anclaje de habito (propuesto) |
| 6 | `eruption_imminent` | 2 | 2 | [384, 512, 768, 1024] | [64, 64, 128, 128] | estado unico | J | telegrafo de bloqueo / anclaje de habito (propuesto) |
| 7 | `lane_arrow_left` | 2 | 3 | [768, 512, 1152, 1024] | [128, 64, 192, 128] | estado unico | J | telegrafo de bloqueo / anclaje de habito (propuesto) |
| 8 | `habit_lock_active` | 2 | 4 | [1152, 512, 1536, 1024] | [192, 64, 256, 128] | active | J | telegrafo de bloqueo / anclaje de habito (propuesto) |

## Notas de integracion

- Los 56 sprites se extraen directamente del atlas con `NK.ui.drawUniversalAtlasCell`; no se registran como imagenes independientes.
- `js/interface.js` conserva una sola cache (`SPRITE_ATLASES`) y un solo cargador (`SPRITE_FILES` / `ensureSpriteAtlas`).
- No se agregaron jefes, dificultades ni logros; no se toco configuracion de TALADRO.
