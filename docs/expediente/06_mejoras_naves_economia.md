# 06 - Naves, mejoras, poderes y economia

Fuentes: `js/config.js`, `js/core.js`, `js/director.js`, `js/interface.js`.
Valores literales del estado capturado. No se corrige ninguno.

## 1. Naves (6)

`NK.SHIPS` en `js/config.js:321-467`; orden en `js/config.js:468`.

| Nave | Desbloqueo | Velocidad | Cadencia (`fire`) | Dano | Radio | Vidas | Poder | FOCO | Stats |
|---|---|---|---|---|---|---|---|---|---|
| VEGA | inicial (0) | 500 | 0.15 | 10 | 15 | 0 | 1.25 | LECTURA | 3/3/3 |
| TITAN | Nodo 2 | 405 | 0.23 | 20 | 19 | +1 | 0.90 | YUNQUE | 2/2/5 |
| ESPECTRO | Nodo 4 | 580 | 0.12 | 10 | 13 | -1 | 1.00 | VER | 5/5/1 |
| AURORA | Nodo 3 | 475 | 0.15 | 11 | 15 | 0 | 1.40 | VIGIA | 4/3/3 |
| QUASAR | Nodo 6 | 385 | 0.27 | 30 | 18 | 0 | 1.00 | ASEDIO | 1/1/4 |
| NOVA | Nodo 9 | 530 | 0.14 | 10 | 13 | -1 | 1.10 | PREDICT | 4/4/2 |

Bloques: VEGA `js/config.js:322-346`, TITAN `347-370`, ESPECTRO `371-394`,
AURORA `395-418`, QUASAR `419-442`, NOVA `443-466`.

Desbloqueo por Nodo derrotado (`js/config.js:511`):

```text
NK.SHIP_UNLOCK_NODE = { 2: 'titan', 3: 'aurora', 4: 'specter', 6: 'quasar', 9: 'nova' };
```

`registerBoss` entrega la nave al primer triunfo sobre ese Nodo
(`js/core.js:845-849`). VEGA siempre esta disponible
(`js/core.js:303`).

Pasivas (texto literal en cada bloque):

- VEGA: ventana de roce 45 % mas ancha; en FOCO se abre 50 % mas.
- TITAN: +1 vida, canones de 2 de dano; al recibir impacto suelta onda que
  borra proyectiles; en FOCO la onda sale el doble de ancha.
- ESPECTRO: velocidad y cadencia extremas; sus disparos derivan al enemigo y en
  FOCO la curva es certera.
- AURORA: dron permanente que roza proyectiles; en FOCO el pulso va al doble;
  sus mejoras duran 40 % mas.
- QUASAR: canon que atraviesa todo; en FOCO +50 % de dano contra jefes.
- NOVA: misil teledirigido que detona al impactar; en FOCO lanza el doble y con
  mas radio.

## 2. Mejoras del Taller (3)

`NK.SCRAP_UPGRADES` (`js/config.js:296-300`):

| Mejora | Costes (niveles 1-3) | Efecto |
|---|---|---|
| SINCRONIA DE DISPARO (`cadence`) | 160 / 320 / 560 | -2,5 % de intervalo por nivel |
| TIMON DE INERCIA (`navigation`) | 140 / 300 / 520 | +3 % de velocidad por nivel |
| RECUPERADOR DE ALEACION (`salvage`) | 180 / 360 / 600 | +6 % de chatarra por nivel |

Consumidores:

- `js/director.js:130` copia `save.data.upgrades` a `state.metaUpgrades`.
  Si `diff.oneLife` (CERO), los tres quedan en 0: **no se aplican en CERO**.
- `js/entities.js:254` aplica navegacion; `js/entities.js:317` aplica cadencia.
- `js/director.js:289` aplica salvage al sumar chatarra.
- ABISMO no es `oneLife`, asi que las mejoras ya compradas **si se aplican**;
  lo que se sella es la compra en el Taller (`noWorkshop: true`,
  `js/config.js:267`; UI en `js/interface.js:3757-3766`).

## 3. Kits y pinturas

Kits (`NK.SCRAP_KITS`, `js/config.js:301-304`):

| Kit | Coste | Efecto |
|---|---|---|
| BOBINA DE SALIDA (`volley`) | 110 | empieza con RAFAGA 9 s |
| PRISMA PREIMPRESO (`prism`) | 130 | empieza con PRISMA 7 s |

Pinturas (`NK.SCRAP_PAINTS`, `js/config.js:305-312`):

| Pintura | Coste | Requisito |
|---|---|---|
| CASCO DE SERVICIO | 0 | - |
| COBRE DE SALVAMENTO | 220 | - |
| ESPORA DE ECO | 260 | - |
| MARFIL DE OOTECA | 300 | - |
| TRAZA DE ECO | 0 | score 8.000 |
| MANTO TERMINAL | 0 | score 30.000 y jefe 10 |

Registros de lore (`NK.ECO_LOGS`, `js/config.js:313-318`): 90, 150, 210 y 280.
El ultimo exige el jefe 10.

## 4. Poderes, sinergias y fusiones

`NK.POWERUPS` empieza en `js/config.js:519`. Hay **30** claves
(`NK.POWERUP_ORDER`, `js/config.js:651`):

- 10 base: rapid, triple, shield, life, emp, repair, prism, pierce, echo,
  mycelium (`NK.BASE_POWERUPS`, `js/config.js:645`).
- 10 modulos de jefe: aim, drone, laser, chain, magnet, mirror, overdrive,
  homing, slow, singularity (`NK.BOSS_MODULES`, `js/config.js:646`).
- 10 dropOnly: knot, mucus, decoy, branchia, thread, nacre, sentry, brood,
  oracleStep, synapse (se listan en `js/interface.js:3967`).

Cada modulo de jefe se fabrica en el Taller con el coste del poder
(`NK.MODULE_COST`, `js/config.js:1460-1465`; costes 120-350 en
`js/config.js:563-608`).

Sinergias (`NK.POWER_SYNERGIES`, `js/config.js:655-665`), 5:

| Sinergia | Pareja |
|---|---|
| SALVA DE CONTENCION | rapid + triple |
| PRISMA FRACTAL | prism + mirror |
| ARCO PERFORANTE | pierce + chain |
| MICELIO DE ECO | echo + mycelium |
| ALA DE OOTECA | drone + brood |

Fusiones temporales (`NK.TEMPORAL_FUSIONS`, `js/config.js:666-675`), 5:
PULSO DE ESPEJO, MAREA BRANQUIAL, ECO DESDOBLADO, HILO DE NACAR y
ENJAMBRE CONDUCTOR.

Hitos (`NK.MILESTONES`, `js/config.js:676-680`), 3: Nodo 3, 6 y 9. Cada uno
entrega kit, registro y pintura (`js/director.js:728-731`).

## 5. Economia de chatarra

### Fuentes

| Fuente | Valor | Evidencia |
|---|---|---|
| Jefe derrotado | `70 + id*15` (85 a 220) | `js/config.js:1464`; `js/director.js:702` |
| Victoria de campana | +100 | `NK.VICTORY_SCRAP_BONUS`, `js/config.js:1466`; `js/director.js:928` |
| Guardian derrotado | +55 | `js/director.js:357` |
| Ruta segura | +60 | `js/director.js:850` |
| Ruta de riesgo | +120 | `js/director.js:850` |
| Saco de ruta destruido | `rewardScrap: 80` | `js/director.js:818`; `js/config.js:25-38` |
| Baja normal | 22 % de 1; elite 2 | `NK.SCRAP_PER_KILL_CHANCE`, `js/config.js:1467`; `js/director.js:311` |
| Score convertido | 5 % del score, tope 200, minimo 1.000 | `js/config.js:1474-1480`; `js/director.js:24-33` |
| Contrato cumplido | 100 a 320 por jefe | `js/config.js:163-170`; `js/director.js:661-663` |

Suma nominal de los 10 jefes: `70*10 + 15*(1+...+10) = 700 + 825 = 1.525`
(calculo aritmetico sobre `js/config.js:1464`).

### Gastos

| Gasto | Coste | Evidencia |
|---|---|---|
| Mejoras del Taller | 140-600 por nivel | `js/config.js:296-300` |
| Kits | 110 / 130 | `js/config.js:301-304` |
| Pinturas | 220 / 260 / 300 | `js/config.js:305-312` |
| Modulos de jefe | 120-350 | `js/config.js:563-608` |
| Contramedidas | purga 100, senuelo 150, ruido 80 | `js/config.js:718-722` |
| Rescate | 160 | `js/config.js:716` |
| Registros de lore | 90-280 | `js/config.js:313-318` |

Las contramedidas no se pueden comprar en CERO (`js/core.js:629-637`) y
`consumeCountermeasures('cero')` devuelve vacio (`js/core.js:684`).

### Conversion score -> chatarra

`convertScoreToScrap` (`js/director.js:24-33`):

```text
29:    if (score < (cfg.minScore || 1000)) return 0;
30:    const scrap = Math.min(cfg.cap || 200, Math.floor(score * (cfg.rate || 0.05)));
```

Comentario del propio archivo: es **PROVISIONAL** y CERO queda incluido
(`js/config.js:1469-1479`). Se registra como valor provisional, no como error.

## 6. Dificultades (4)

`NK.DIFFICULTIES` (`js/config.js:172-290`). Orden en `js/config.js:291`.

| Clave | Texto | Vidas | Escudo max | Score | spawn | speed | hp | bullet | bossHp | oneLife |
|---|---|---|---|---|---|---|---|---|---|---|
| contencion | CONTENCION | 4 | 2 | 0.90 | 1.12 | 0.95 | 0.92 | 0.92 | 0.95 | no |
| cerco | CERCO | 2 | 2 | 1.25 | 0.88 | 1.10 | 1.12 | 1.06 | 1.12 | no |
| cero | PROTOCOLO CERO | 1 | 1 | 3.00 | 0.95 | 1.08 | 1.10 | 1.05 | 1.10 | si |
| maximo | PROTOCOLO ABISMO | 2 | 2 | 2.00 | 0.80 | 1.18 | 1.20 | 1.14 | 1.26 | no |

Flags propios:

- CERO: `relee: true` (232), `noLifeDrops: true` (229), `maxShield: 1` (227).
- ABISMO (`abyss`, 256-287): `guardianAt 0.46`, `waveExtra 0.18` desde Nodo 2,
  `shieldRegen 38`, `bossShield false`, `reopenAfterDeath false`,
  `bossPressure 1.14`, `noWorkshop true`, `fullGenome true`,
  `deniedZone` (Nodo 1, ensancha en 8), `silence` (12 s, latido 0.9),
  `adaptation` (3 anticuerpos).
- El nombre visible de `maximo` es PROTOCOLO ABISMO (239-240); la clave interna
  se conserva por compatibilidad de guardado.

## 7. Grado (provisional)

`NK.GRADE_CONFIG` (`js/config.js:689-708`):

```text
691:    weights: { score: 0.6, resistance: 0.3, graze: 0.1 },
692:    sealBrokenPenalty: 0.15,
693:    sealBrokenBlocksS: true,
703:    thresholds: { S: 0.85, A: 0.70, B: 0.50, C: 0.30, D: 0 },
705:    grazeMax: 100,
```

`scoreRef` por dificultad y Nodo esta en `js/config.js:696-701`. El consumidor
de HUD esta en `js/interface.js:2944-2980`; el comentario de 2949 lo marca
**PROVISIONAL**. No se calibra en esta sesion.

## 8. Guardado y meta-progresion

- Version de guardado: **14** (`js/core.js:153` y `js/core.js:399`).
- Logros: **16** en `ACHIEVEMENT_CATALOG` (`js/core.js:70-87`).
- `NK.MAX_LIVES = 5` (`js/config.js:11`); el tope se aplica en
  `js/entities.js:143,1744,1815,1830`.
- `NK.save.hasShip` / `unlockShip` en `js/core.js:746-755`.
- El genoma se archiva en `NK.genome` (`js/core.js:2153+`); el indicador de
  LECTURA usa `NK.genome.current()`, que lee archivo y no el run vivo
  (`js/core.js:2160-2169`). Es B-07.

## 9. Hallazgos que tocan esta seccion

- **B-07**: indicador de LECTURA con vector archivado.
- **B-17**: `armor: 0.12` de FORJA sin consumidor; `sfxHit` sin llamada.
- **B-19**: documentos que dicen CERO x2,50 o `check-all 4/4`; el codigo y la
  ejecucion real los contradicen.
