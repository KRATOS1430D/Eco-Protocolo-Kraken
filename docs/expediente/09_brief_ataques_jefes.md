# Brief de handoff: diseno de ataques de jefe

**Proyecto:** Eco - Protocolo Kraken
**Repo:** `C:\dev\Kraken`
**Rama:** `feature/colmena-redesign`
**HEAD:** `acd54404838df47bfbc5b302b3a928c7ca6eebfe` (2026-11-24)
**Arbol de trabajo:** HEAD + 7 archivos rastreados modificados sin commitear
**Fecha del brief:** 2026-12-03
**Uso:** documento de apoyo para que otra IA disene ataques de jefe nuevos sin inventar mecanicas que el motor no tiene.

> Los numeros de linea corresponden al arbol de trabajo actual, no a `HEAD`.
> Si el repo se commitea o se revierte, las lineas pueden desplazarse.
> El codigo citado se copio literalmente del arbol actual.

---

## 0. Como usar este documento

1. Lee primero las reglas y el estado (secciones 1 y 2).
2. Entiende el flujo real: `setupPhase` elige la fase, el planificador elige el ataque, `executeAttack` lo despacha (seccion 3).
3. Consulta el catalogo de primitivas antes de proponer un tipo nuevo (seccion 5).
4. Revisa las trampas conocidas: hay parametros de config que **no tienen lector** (seccion 9).
5. Usa la plantilla de propuesta (seccion 10) y verifica con los comandos de la seccion 11.

Este brief **no es una auditoria** y no propone corregir nada. Las deudas se listan para que el disenador no las confunda con mecanicas activas.

---

## 1. Estado del repositorio y reglas de trabajo

### 1.1 Estado

- Rama: `feature/colmena-redesign`.
- HEAD: `acd54404838df47bfbc5b302b3a928c7ca6eebfe`.
- Archivos rastreados modificados sin commit:

```text
 M docs/SESIONES.md
 M js/bosses.js
 M js/config.js
 M js/director.js
 M js/entities.js
 M js/interface.js
 M tools/check-all.js
```

- `NK.VERSION = '3.0.0'` (`js/config.js:10`).
- Version de guardado: `14` (`js/core.js`).
- El HTML de `dist/` es generado y pesa varios MB: **no abrirlo, no leerlo, no editarlo**.
- `proyecto/` es un espejo manual: **no tocarlo** salvo que el encargo lo pida.

### 1.2 Reglas de trabajo

- Un paso por sesion; cambios pequenos y reversibles; un commit por paso.
- No refactors ni renombres de claves de guardado (`maximo`, `records.*`) sin migracion.
- Editar solo `js/`, `css/` e `index.html` cuando el paso lo permita.
- Verificar con `node --check` en cada modulo tocado y con el arnes que pida el paso.
- Si el codigo real no coincide con la documentacion, **reportar la diferencia**, no inventar.
- Si el cambio toca canon o hay duda de diseno, **preguntar antes de implementar**.
- No agregar dificultades, skins, logros ni jefes nuevos.
- Textos del juego en espanol natural, ASCII puro (sin tildes ni simbolos que causen mojibake).
- Sin backend, sin red, sin dependencias externas, sin frameworks.

---

## 2. Canon y decisiones ya aprobadas

### 2.1 Canon que un ataque nuevo no puede romper

- Nombre: **Eco - Protocolo Kraken**.
- Sector 5 = quinta camara de terraformacion de KRAKEN (IA defensiva abandonada).
- KRAKEN es un organismo defensivo; ECO es una reimpresion incompleta; el jugador es el invasor.
- Nodo 10 = **KRAKEN - LEVIATAN**, defensa terminal; **no** es el corazon del sistema.
- 10 Nodos, fases escalonadas, Amenaza separada del score.
- **PROTOCOLO CERO:** 1 vida, escudo maximo 1, sin vidas extra, sin rescate, sin Taller; TITAN sin escudo inicial; multiplicador x3.00; record separado. KRAKEN RELEE: la primera muerte en un Nodo no cierra la incursion; la segunda en el mismo Nodo si.
- **PROTOCOLO ABISMO:** 2 vidas, escudo maximo 2, rescate normal 160, record separado, puerta `maxProtocolUnlocked`. KRAKEN usa todo lo que ha leido del jugador.
- Rescate normal (CONTENCION y CERCO): 160 de chatarra.
- **SELLO:** estado de integridad de la incursion, no un modo. Toda incursion empieza SELLADA; el primer impacto, aunque lo absorba el escudo, rompe el sello; el juego sigue con las reglas normales.
- Meta-progresion ligera: naves, mejoras del Taller, Archivo, Codice, sinergias.

### 2.2 Decisiones y estados ya registrados

No los reportes como fallos ni los "corrijas" sin pedir permiso:

- El SELLO es estado de integridad de la incursion, no un modo (regla del proyecto).
- CARRONERO 13.1B: implementacion cerrada, **prueba manual pendiente** (`docs/CARRONERO_IMPLEMENTATION_REPORT.md:6`).
- Valores marcados `PROVISIONAL` en el codigo: `NK.GRADE_CONFIG` y `NK.SCORE_TO_SCRAP` (`js/config.js:682,688,1469`). No son de ataques.
- Los documentos de ESPIRAL 12.5 existen, pero el codigo que describen no esta en el arbol; tratalos como historial, no como estado (ver 12.3).
- B-14 (tags `capacitor`/`fromCapacitor` sin consumidor) figura como **ABIERTO** en `docs/PROJECT_WIDE_AUDIT.md:407`; no lo cuentes como mecanica activa.

---

## 3. Arquitectura real del combate

### 3.1 Carga de modulos

`index.html:80-87` carga en este orden:

```text
rng.js -> config.js -> core.js -> assets.js -> entities.js -> bosses.js -> director.js -> interface.js
```

Consecuencia: cuando `assets.js` se ejecuta, `interface.js` aun no existe. No asumas que `NK.ensureSpriteAtlas` esta disponible en ese momento.

### 3.2 Objeto `boss`

El jefe se crea en `spawnBoss` (`js/bosses.js:550`). Campos relevantes para ataques:

- `boss.def`: entrada de `NK.BOSSES` (id, hp, phases, attacks, move, palette, module...).
- `boss.attacks`: array de specs de la fase actual, **sin** el `spiral` continuo.
- `boss.timers`: un temporizador por spec.
- `boss.continuous`: spec `spiral` de la fase, si existe.
- `boss.spiralAngle`, `boss.spiralTimer`, `boss.spiralTell`.
- `boss.tellSpec`, `boss.tellTimer`, `boss.tellDuration`, `boss.tellType`.
- `boss.attackGap`, `boss.signatureTimer`, `boss.signatureTell`.
- `boss.lanePatternTimer`, `boss.lanePatternLock`.
- `boss.pendingMissiles`, `boss.pendingVolley`.
- `boss.pressure` (ABISMO).
- `boss.partBroken` (punto debil roto).
- `boss.phase`, `boss.phases`, `boss.maxHp`, `boss.hp`.

Codigo de creacion y campos (`js/bosses.js:550-626`):

```js
550:   function spawnBoss() {
551:     const def = currentDef();
552:     const scale = U.clamp(Math.min(state.W, state.H) / 800, 0.7, 1.1) * (def.size || 1);
553:     const tier = state.runMode === 'descarga' ? (NK.CHAIN_TIERS[state.chainTier] || NK.CHAIN_TIERS.contenida) : null;
554:     const hp = Math.max(30, Math.round(def.hp * 1.4 * state.diff.bossHp * (1 + (state.cycle - 1) * 0.18) * (tier ? tier.hp : 1)));
555:     const genome = lastGenomeVector();
556:     const boss = {
557:       def,
558:       x: state.W / 2,
559:       y: -150 * scale,
560:       // El manto del LEVIATAN necesita aire bajo la barra de jefe en pantallas bajas.
561:       baseY: U.clamp(state.H * 0.26, 150, 220) + (def.id === 10 ? 40 : 0),
562:       scale,
563:       r: 70 * scale,
564:       maxHp: hp,
565:       hp,
566:       graftMilestones: [0.8, 0.6, 0.4, 0.2],
567:       phase: 1,
568:       phases: def.phases,
569:       lanePatternTimer: 0,
570:       lanePatternLock: 0,
571:       lanePatternStep: 0,
572:       entering: true,
573:       transition: 0,
574:       dying: 0,
575:       deathTick: 0,
576:       flash: 0,
577:       t: 0,
578:       attacks: [],
579:       timers: [],
580:       drainTimer: 0,
581:       tellTimer: 0,
582:       tellSpec: null,
583:       spriteAttackTimer: 0,
584:       spriteAttackDuration: 0.48,
585:       weakPoint: BOSS_WEAKPOINTS[def.id] ? Object.assign({}, BOSS_WEAKPOINTS[def.id]) : null,
586:       weakPointHits: 0,
587:       partBroken: false,
588:       halfHealthTriggered: false,
589:       weakFlash: 0,
590:       weakToastTimer: 0,
591:       signatureTimer: 2.6,
592:       signatureTell: 0,
593:       signatureTargetX: state.player ? state.player.x : state.W / 2,
594:       signatureName: BOSS_SIGNATURES[def.id].name,
595:       signatureColor: BOSS_SIGNATURES[def.id].color,
596:       aura: !!(tier && tier.aura),
597:       habitTimer: 5,
598:       habitShot: false,
599:       blind: false,
600:       calibCycle: 0,
601:       habitCount: 0,
602:       curveClosed: 0,
603:       pendingMissiles: null,
604:       pendingVolley: null,
605:       blinkSpec: null,
606:       lecturaSpec: null,
607:       twinPulse: 0,
608:       damagePopups: [],
609:       charge: 0,
610:       chargeMax: 2,
611:       exposed: false,
612:       dischargeWindup: 0,
613:       dischargeTargetX: null,
614:       dischargeTargetY: null,
615:       dischargeGeometry: null,
616:       capacitorRestored: false,
617:       echoTimer: 0,
618:       recoveryPowerups: [],
619:       genomeVector: genome.vector,
620:       genomeZone: genome.zoneScore,
621:       genomeAntibodies: [],
622:       relecturaSecondDone: false,
623:       pressure: state.diff && state.diff.abyss && Number.isFinite(state.diff.abyss.bossPressure)
624:         ? state.diff.abyss.bossPressure : 1,
625:       adaptation: state.diff && state.diff.abyss ? state.diff.abyss.adaptation : null,
626:     };
```

Formula de vida (`js/bosses.js:554`):

```js
const hp = Math.max(30, Math.round(def.hp * 1.4 * state.diff.bossHp * (1 + (state.cycle - 1) * 0.18) * (tier ? tier.hp : 1)));
```

### 3.3 Flujo de fases

`setupPhase` es el **unico** punto que lee `boss.def.attacks[phase - 1]`. Extrae el `spiral` a canal continuo y deja el resto en `boss.attacks`.

`js/bosses.js:679-714`:

```js
679:   function setupPhase(boss, phase) {
680:     boss.phase = phase;
681:     // Capacidad por fase de CARRONERO: 2 en fase 1, 3 en fase 2.
682:     if (boss.def && boss.def.id === 5) boss.chargeMax = phase >= 2 ? 3 : 2;
683:     const specs = boss.def.attacks[phase - 1] || [];
684:     // Canal continuo: la espiral deja de competir por el hueco de los ataques
685:     // discretos. Un patron muy rapido ya no desplaza al resto de la fase.
686:     boss.continuous = specs.find((spec) => spec.type === 'spiral') || null;
687:     boss.attacks = specs.filter((spec) => spec.type !== 'spiral');
688:     boss.timers = boss.attacks.map((spec) => spec.delay || 1);
689:     applyGenomeAntibodies(boss);
690:     boss.attackGap = 0;
691:     boss.spiralAngle = 0;
692:     boss.spiralTimer = 0;
693:     boss.spiralTell = boss.continuous ? (boss.continuous.delay || 1.4) : 0;
694:     boss.reverseWindow = 0;
695:     boss.reverseTimer = 0;
696:     boss.reverseAngle = 0;
697:     boss.reverseTell = 0;
698:     boss.tellTimer = 0;
699:     boss.tellSpec = null;
700:     // Despedidas: dos por jefe, una al 50 % y otra al 25 % de vida.
701:     boss.farewells = (NK.FAREWELLS[boss.def.id] || []).map((item) => ({ item: item, done: false }));
702:     boss.farewell = null;
703:     boss.signatureTell = 0;
704:     boss.signatureTimer = phase === 1 ? 2.6 : 2.4;
705:     boss.lanePatternTimer = phase >= 2 && state.nodeIndex >= 6 ? 2.7 : phase >= 2 && state.nodeIndex >= 3 ? 7.5 : 0;
706:     boss.lanePatternLock = 0;
707:     boss.silence = null;
708:     boss.silenceSafeLane = null;
709:     armPastDeathPattern(boss, phase);
710:     // El Nodo 1 arma el Archivo desde spawnBoss, cuando ya se sabe si RUIDO
711:     // DE ECO dejo ciego al organo. En fases posteriores el ciego ya es estable.
712:     if (phase > 1) armArchivo(boss);
713:     if (NK.ui) NK.ui.updateBossBar(boss);
714:   }
```

`advancePhase` cambia de fase, limpia proyectiles y entidades, y dispara la transicion. **No limpia** `pendingMissiles`, `pendingVolley`, `exposed`, `discharge*` ni `echoTimer`; eso es B-08 y esta documentado como deuda.

`js/bosses.js:716-762`:

```js
716:   function advancePhase(boss) {
717:     if (boss.phase >= boss.phases) return;
718:     setupPhase(boss, boss.phase + 1);
719:     if (boss.def.id === 10 && boss.phase === 3) {
720:       const riskyRoutes = state.routeHistory.filter((entry) => ['incubator', 'magnetic-field', 'optic-tunnel'].includes(entry.route)).length;
721:       const safeRoutes = state.routeHistory.length - riskyRoutes;
722:       const key = (state.runBrokenParts || []).length >= 2 ? 'fracture' : riskyRoutes > safeRoutes ? 'pressure' : 'shelter';
723:       const profile = NK.LEVIATHAN_MEMORIES.find((entry) => entry.key === key) || NK.LEVIATHAN_MEMORIES[0];
724:       boss.memoryPattern = { key: profile.key, name: profile.name, lanes: profile.lanes.slice(), step: 0 };
725:       state.leviathanMemory = profile;
726:        if (NK.audio && NK.audio.musicSilence) {
727:          const silenceCfg = state.diff && state.diff.abyss && state.diff.abyss.silence;
728:          NK.audio.musicSilence(silenceCfg && Number.isFinite(silenceCfg.duration) ? silenceCfg.duration : 12);
729:        }
730:     }
731:     boss.transition = 1.25;
732:     boss.transitionMax = boss.transition;
733:     boss.flash = 0.3;
734:     state.enemyBullets = [];
735:     state.bossBeams = [];
736:     state.calibrationLines = [];
737:     state.bossCysts = [];
738:     state.bossRocks = [];
739:     state.bossHooks = [];
740:     state.bossWalls = [];
741:     state.bossTentacles = [];
742:     state.bossReverseSpiral = null;
743:     state.flash = Math.max(state.flash, 0.55);
744:     state.shake = Math.max(state.shake, 16);
745:     burstBoss(boss, 34, 280);
746:     const graftCount = boss.phase >= boss.phases ? 2 : 1;
747:     for (let g = 0; g < graftCount; g++) {
748:       const gp = NK.entities.spawnPowerup(boss.x + (g - (graftCount - 1) * 0.5) * 80, boss.y + 34);
749:       if (gp) gp.graft = true;
750:     }
751:     if (NK.entities && NK.entities.spawnSpriteEffect) {
752:       NK.entities.spawnSpriteEffect('fx-phase-shockwave', 0, boss.x, boss.y, 180, 0.45, 0, 'front');
753:     }
754:     if (NK.ui) {
755:       NK.ui.showBanner('FASE ' + boss.phase);
756:       if (boss.def.id === 10 && boss.phase === 3 && boss.memoryPattern) {
757:         NK.ui.showToast('KRAKEN REIMPRIME - ' + boss.memoryPattern.name + ' - LEE LA SALIDA', 'memory');
758:       }
759:       NK.ui.updateBossBar(boss);
760:     }
761:     A.sfxLevel();
762:   }
```

### 3.4 Planificador

El planificador descuenta **todos** los temporizadores y dispara el mas vencido. No corta en el primero.

`js/bosses.js:2142-2201` (recorte de `updateBoss`):

```js
2142:     } else if (boss.lanePatternLock <= 0) {
2143:       boss.signatureTimer -= sdt;
2144:       if (boss.signatureTimer <= 0 && boss.attackGap <= 0) {
2145:         boss.signatureTell = .95;
2146:         boss.signatureTargetX = state.player.x;
2147:         boss.tellSpec = { type: 'signature' };
2148:         boss.tellTimer = 1.05;
2149:         boss.tellDuration = .95;
2150:         boss.tellType = 'signature';
2151:         boss.signatureTimer = Math.max(7.2, 11 - state.nodeIndex * .30);
2152:         boss.attackGap = BOSS_MIN_GAP;
2153:       } else {
2154:       // Los primeros organos ganan ritmo y velocidad; los Nodos tardios
2155:       // conservan mas espacio para leer sus patrones ya densos.
2156:       const cadence = (state.nodeIndex < 6 ? 1.2 : 1.08) * (state.runMode === 'descarga' ? ((NK.CHAIN_TIERS[state.chainTier] || NK.CHAIN_TIERS.contenida).cadence) : 1);
2157:       // ABISMO adelanta la cadencia del organo sin tocar sus avisos: la salida
2158:       // sigue siendo legible, pero el hueco para respirar es mas corto.
2159:       const pressure = boss.pressure || 1;
2160:       let best = -1;
2161:       let bestTime = 0;
2162:       // Los intervalos de ataque se acorteron un 10 % para compensar la vida extra;
2163:       // el jugador recibe cadencia sincronizada contra el jefe (tanda A).
2164:       for (let i = 0; i < boss.attacks.length; i++) {
2165:         boss.timers[i] -= sdt * cadence * 0.90 * pressure;
2166:         // Todos los temporizadores avanzan siempre: el patron mas vencido es el
2167:         // que dispara. Antes el bucle cortaba en el primero y dejaba sin aire a
2168:         // los ataques rapidos de las fases siguientes.
2169:         if (boss.timers[i] <= 0 && (best < 0 || boss.timers[i] < bestTime)) {
2170:           best = i;
2171:           bestTime = boss.timers[i];
2172:         }
2173:       }
2174:       if (best >= 0 && boss.attackGap <= 0 && !boss.farewell) {
2175:         const spec = boss.attacks[best];
2176:         boss.timers[best] = (boss.attackInterval || spec.interval || 2) * BOSS_INTERVAL_SCALE;
2177:         // Ocupacion: los demas patrones quedan listos casi enseguida, de modo
2178:         // que no exista un hueco muerto donde el jugador se pueda quedar.
2179:         for (let i = 0; i < boss.timers.length; i++) {
2180:           if (i !== best) boss.timers[i] = Math.min(boss.timers[i], BOSS_REPRESSURE);
2181:         }
2182:         boss.tellSpec = spec;
2183:         if (spec && spec.type === 'volley') {
2184:           spec.frozenX = state.player ? state.player.x : state.W / 2;
2185:           spec.frozenY = state.player ? state.player.y : state.H / 2;
2186:         }
2187:         boss.tellTimer = Math.max(.55, minTellFor(spec.type));
2188:         boss.tellDuration = boss.tellTimer - .07;
2189:         boss.tellType = spec.type;
2190:         boss.attackGap = BOSS_MIN_GAP;
2191:         // El habito se lee en un ataque fijo de cada tres: el momento es
2192:         // aprendible y el lado es el que el piloto ya ha revelado.
2193:         boss.habitCount = (boss.habitCount || 0) + 1;
2194:         if (boss.habitCount % 3 === 0
2195:           && state.diff && state.diff.habitShot && !boss.blind && (state.dodgeHabitRun || 0) >= 1.6) {
2196:           boss.habitShot = true;
2197:         }
2198:       }
2199:       }
2200:     }
2201:     }
```

Constantes (`js/bosses.js:11-31`):

```js
11:   // Espacio minimo entre dos ataques discretos: dos patrones nunca se pisan.
12:   const BOSS_MIN_GAP = 0.35;
13:   // Margen de camino seguro al sellar un carril: 2.5 anchos de nave.
14:   const SAFE_PATH_FACTOR = NK.SAFE_PATH_FACTOR || 2.5;
15:   // Multiplicador global de intervalo: los organos responden mas a menudo.
16:   const BOSS_INTERVAL_SCALE = 0.88;
17:   // Presion de ocupacion: tras un ataque, el siguiente esta casi listo.
18:   const BOSS_REPRESSURE = 0.9;
19:   // Aviso minimo por tipo de peligro. Ningun patron puede ser telegrafiado
20:   // por debajo de su limite: la dificultad viene de la reaccion, no del azar.
21:   const BOSS_MIN_TELL = {
22:     beam: 0.85,
23:     beam_calibration: 0.85,
24:     homing: 0.60,
25:     missiles: 0.60,
26:     scent_mark: 1.20,
27:     plate_wall: 1.50,
28:     volley: 0.60,
29:     archivo: 1.00,
30:   };
31:   const minTellFor = (type) => (BOSS_MIN_TELL[type] || 0.55);
```

### 3.5 Dispatcher

`executeAttack` recibe el spec ya elegido y llama a la primitiva.

`js/bosses.js:1336-1367`:

```js
1336:   function executeAttack(spec) {
1337:     const boss = state.boss;
1338:     if (!boss) return;
1339:     if (spec.type === 'archivo') fireArchivo(spec);
1340:     else if (spec.type === 'aimed') fireAimed(spec);
1341:     else if (spec.type === 'predict') firePredict(spec);
1342:     else if (spec.type === 'volley') firePunishVolley(spec);
1343:     else if (spec.type === 'lectura_windup') firePredictVolley(boss.lecturaSpec);
1344:     else if (spec.type === 'blink') fireBlink(spec);
1345:     else if (spec.type === 'blink_windup') fireBlinkFan(boss.blinkSpec);
1346:     else if (spec.type === 'curva_cerrada') fireCurvaCerrada(spec);
1347:     else if (spec.type === 'ring') fireRing(spec);
1348:     else if (spec.type === 'spiral') fireSpiral(spec);
1349:     else if (spec.type === 'homing') fireHoming(spec);
1350:     else if (spec.type === 'missiles') fireMissiles(spec);
1351:     else if (spec.type === 'fan') fireFan(spec);
1352:     else if (spec.type === 'signal') fireSignal(spec);
1353:     else if (spec.type === 'spiral') fireSpiral(spec);
1354:     else if (spec.type === 'beam') fireBeam(spec);
1355:     else if (spec.type === 'beam_calibration') fireCalibration(spec);
1356:     else if (spec.type === 'cysts') fireCysts(spec);
1357:     else if (spec.type === 'slag') fireSlag(spec);
1358:     else if (spec.type === 'reverse_spiral') fireReverseSpiral(spec);
1359:     else if (spec.type === 'scent_mark') fireScentMark(spec);
1360:     else if (spec.type === 'plate_wall') firePlateWall(spec);
1361:     else if (spec.type === 'roots') fireRoots(spec);
1362:     else if (spec.type === 'edge') fireEdgeSweep(spec);
1363:     else if (spec.type === 'tentacle_close') fireTentacleClose(spec);
1364:     else if (spec.type === 'minions') spawnMinions(spec);
1365:     else if (spec.type === 'drain') startDrain(spec);
1366:     else if (spec.type === 'signature') fireSignature(boss);
1367:   }
```

La rama `spiral` de `1353` es inalcanzable: `1348` ya la captura.

### 3.6 Avisos (`tell`)

- El planificador guarda `boss.tellSpec = spec`, calcula `boss.tellTimer = max(0.55, minTellFor(spec.type))` y `boss.tellDuration = tellTimer - 0.07` (`js/bosses.js:2182-2189`).
- Cuando `tellTimer` llega a 0, `executeAttack(spec)` (`js/bosses.js:2131-2141`).
- `BOSS_MIN_TELL` impone minimos por tipo; el resto usa `0.55`.
- `boss.tellType` lo consume la interfaz para el aviso visual.
- `boss.signatureTell` es el aviso de firma; `fireSignature` se lanza aparte (`js/bosses.js:2144-2152`).

### 3.7 Hazard / techo de cobertura

Los ataques de area y carril **reclaman** espacio para que el juego no cierre todas las salidas:

- `hazardClaimLane(lane, duration)` (`js/entities.js:2604`).
- `hazardClaimStrip(center, halfWidth, duration)` (`js/entities.js:2609`).
- `hazardAllowsLane(lane, minCorridor)` (`js/entities.js:2637`).
- `hazardAllowsStrip(center, halfWidth)` (`js/entities.js:2662`).

Reglas efectivas:

- `fireBeam` no dispara si `hazardAllowsStrip` falla (`js/bosses.js:1049`).
- `fireLaneChoreography` nunca cierra los 3 carriles: busca un carril libre y, si no lo hay, reintenta en 0.6 s (`js/bosses.js:1116-1125`).
- `fireRoots` cierra **un solo** carril (`js/bosses.js:1612-1632`).
- `firePlateWall` cierra dos carriles con escotillas (`js/bosses.js:1571-1592`).
- `SAFE_PATH_FACTOR = 2.5` anchos de nave (`js/bosses.js:14`, `js/config.js:506`).

---

## 4. Escalado global

### 4.1 Velocidad de proyectil

`js/bosses.js:892-898`:

```js
function bulletSpeed(base) {
  const nodePressure = 1.55;
  const routePressure = state.activeRoute && state.activeRoute.targetNode === state.nodeIndex + 1 ? state.activeRoute.bulletMultiplier : 1;
  return base * state.diff.bullet * (1 + (state.cycle - 1) * 0.08) * nodePressure * routePressure;
}
```

Valores de `state.diff.bullet`:

| Dificultad | `bullet` | Fuente |
|---|---:|---|
| CONTENCION | 0.92 | `js/config.js:181` |
| CERCO | 1.06 | `js/config.js:202` |
| CERO | 1.05 | `js/config.js:223` |
| ABISMO | 1.14 | `js/config.js:245` |

- `state.cycle`: +8 % de velocidad por ciclo sobre el primero.
- `nodePressure`: 1.55 fijo.
- `routePressure`: solo si `activeRoute.targetNode === nodeIndex + 1`.
- **Solo los tipos que llaman `bulletSpeed` escalan con `diff.bullet` y `cycle`.**

### 4.2 Que escala y que no

| Factor | Efecto real |
|---|---|
| `state.diff.bullet` | Solo velocidad de los ataques que llaman `bulletSpeed`. No cambia counts, radios ni cadencias. |
| `state.cycle` | Balas +8 % de velocidad (`js/bosses.js:897`); jefe +18 % de vida (`js/bosses.js:554`); ademas amenaza (`js/director.js:20`), spawn (`:1110`) y vida de enemigos (`js/entities.js:980`). No cambia counts ni cadencias de ataque. |
| `state.nodeIndex` | `fireRing` sube count 3.5 % por nodo (max 9); `fireSpiral` discreto sube brazos; `fireLaneChoreography` ajusta timers; `bulletSpeed` no usa nodo. |
| Fase | `setupPhase` elige otro array de config: cambian tipos, counts, intervals, speeds y delays. |
| `boss.pressure` | ABISMO: 1.14. Acelera los temporizadores, no las balas. |
| `boss.partBroken` | Efectos puntuales por jefe (ver seccion 6). |
| `state.slowFactor` | Multiplica `dt` en `updateBoss`; no es dificultad. |

### 4.3 Dificultades

| key | vidas | spawn | speed | hp | bullet | bossHp | score | escudo | antibodyCount | habitShot |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| contencion | 4 | 1.12 | 0.95 | 0.92 | 0.92 | 0.95 | 0.90 | 2 | 0 | false |
| cerco | 2 | 0.88 | 1.10 | 1.12 | 1.06 | 1.12 | 1.25 | 2 | 1 | true |
| cero | 1 | 0.95 | 1.08 | 1.10 | 1.05 | 1.10 | 3.00 | 1 | 1 | true |
| maximo (ABISMO) | 2 | 0.80 | 1.18 | 1.20 | 1.14 | 1.26 | 2.00 | 2 | 3 | true |

Fuente: `js/config.js:172-290`.

---

## 5. Catalogo de primitivas

Convencion:

- **Lee**: propiedades que la funcion consulta de verdad.
- **Ignora**: propiedades que existen en config pero no tienen lector (verificado con busqueda en `js/*.js`).
- **Escala**: si usa `bulletSpeed` o no.

### 5.1 Proyectiles

#### `aimed`
- Funcion: `fireAimed` (`js/bosses.js:915-943`).
- Lee: `count`, `spread`, `speed`, `tone`, `mirror`.
- Escala: `speed` por `bulletSpeed`.
- Extras: GEMINIS fase >= 2 apaga el gemelo izquierdo en salvas alternas (`:931-934`). `habitShot` desvia el primer disparo (`:927-937`).
- Ignora: `followUp` (solo `js/config.js:1221,1246,1253`).

#### `ring`
- Funcion: `fireRing` (`js/bosses.js:946-970`).
- Lee: `count`, `speed`, `tone`; `NK.DANMAKU.ringRadius` (`js/config.js:499`).
- Escala: `speed` por `bulletSpeed`; `count` sube con nodo (`:950`); `partBroken` resta 3 en jefes 7/10 (`:949`).
- Extras: deja hueco de 0.34 rad hacia el jugador (`:962`).
- Ignora: `channel`, `noGap`, `alternateOffset`, `doublePulse`, `pulseGap`, `speed2` (`js/config.js:1245,1252`).

#### `spiral` discreto
- Funcion: `fireSpiral` (`js/bosses.js:972-985`).
- Lee: `arms`, `speed`, `tone`.
- Escala: `speed` por `bulletSpeed`; `arms` sube con nodo (`:974`); `partBroken` resta 1 en jefes 4/10 (`:975`).
- Uso real: solo la firma de ESPIRAL (`js/bosses.js:1786`). En config todos los `spiral` pasan a canal continuo.

#### `spiral` continuo
- Funcion: `emitSpiral` (`js/bosses.js:989-1000`); emision en `updateBoss` (`js/bosses.js:2097-2113`).
- Lee: `arms`, `speed`, `tone`, `rate`, `step`, `delay`.
- Escala: `speed` por `bulletSpeed`; `arms` fijo por spec; **no** sube con nodo.
- **Ignora `interval`.** Usa `spec.rate || 0.5` (`:2104`). ESPIRAL no define `rate`, asi que emite cada 0.5 s en ambas fases aunque config diga 0.24/0.18.

#### `homing`
- Funcion: `fireHoming` (`js/bosses.js:1002-1040`).
- Lee: `count`, `speed`, `homing`, `echoSalvo`, `mirror`. **No lee `tone`**: el proyectil sale con `tone` fijo `3` (`:1024`).
- Escala: `speed` por `bulletSpeed`; `count * NK.DANMAKU.homingCount` (0.8); `homing * NK.DANMAKU.homingTime` (0.72).
- `partBroken`: jefe 5 resta 1 tras escalar; jefe 8 resta 1 al raw.
- `echoSalvo` agenda segunda salva (`:1037-1039`, consumida en `:2119-2125`).

#### `missiles`
- Funcion: `fireMissiles` (`js/bosses.js:1274-1293`).
- Lee: `count`, `speed`, `spread`.
- Escala: `speed` por `bulletSpeed`.
- No persigue: abanico recto.

#### `fan`
- Funcion: `fireFan` (`js/bosses.js:1084-1102`).
- Lee: `count`, `gap`, `shift`, `speed`, `tone`; `NK.DANMAKU.fanAim` (0.26).
- Escala: `speed` por `bulletSpeed`.
- Deja una franja; `boss.fanStep` rota el hueco.

#### `blink` / `blink_windup`
- `fireBlink` (`js/bosses.js:68-74`): lee `charge`; programa `blink_windup`.
- `fireBlinkFan` (`js/bosses.js:76-87`): lee `speed`, `count`, `spread`, `tone`; `speed` por `bulletSpeed`.

#### `predict` / `lectura_windup`
- `firePredict` (`js/bosses.js:98-104`): lee `lectura`; programa `lectura_windup`.
- `firePredictVolley` (`js/bosses.js:106-125`): lee `speed`, `lead`, `count`, `spread`, `tone`; `speed` por `bulletSpeed`; apunta a la posicion futura; `partBroken` jefe 9 resta 2.

#### `archivo`
- Funcion: `fireArchivo` (`js/bosses.js:255-274`).
- Lee: `points`.
- Escala: `bulletSpeed(190)` fijo; no usa `speed` de config.
- Se genera en `armArchivo` (`js/bosses.js:229-253`) con `delay: 3.6`, `interval: 11`.

### 5.2 Haz, calibracion y carriles

#### `beam`
- Funcion: `fireBeam` (`js/bosses.js:1042-1059`).
- Lee: `width`, `charge`, `active`, `sweep`, `atPlayer`, `atX`, `mirror`.
- Escala: **no usa `bulletSpeed`**. `charge` minimo 0.85; `active` por defecto 0.42.
- Ignora: `scarDuration` (`js/config.js:1272,1277`).

#### `beam_calibration`
- Funcion: `fireCalibration` (`js/bosses.js:1449-1500`).
- Lee: `lines`, `shots`, `width`, `charge`, `active`, `spread`, `predict`, `indices`, `rotate`, `quiet`; `NK.CALIBRATION_CYCLES` (`js/config.js:839-843`).
- Escala: **no usa `bulletSpeed`**. `charge` minimo 0.85; `active` por defecto 0.40.
- `predict` reemplaza la linea central por la posicion futura.
- Un unico `volley` para toda la descarga: solo puede tocar una vez (`:1493-1497`).

#### `signal`
- Funcion: `fireSignal` (`js/bosses.js:1063-1081`); resolucion en `js/entities.js:2686-2738`.
- Lee en `fireSignal`: `marks`, `real`, `across`, `radius`, `shift`, `banner`.
- Lee en `entities`: `warn`, `effect`, `speed`, `count`.
- Escala: **no usa `bulletSpeed`**.
- `effect: 'wall'` genera haz corto; `'missiles'` 3 proyectiles; `'eruption'` anillo.

#### `plate_wall`
- Funcion: `firePlateWall` (`js/bosses.js:1571-1594`).
- Lee: `lanes`, `duration`.
- Escala: **no usa `bulletSpeed`**. `hatch` fijo 1.5; `duration` 3.5 por defecto.
- Si no hay `lanes`, elige dos carriles aleatorios distintos.

#### `roots`
- Funcion: `fireRoots` (`js/bosses.js:1599-1643`).
- Lee: `tell`, `duration`.
- Escala: **no usa `bulletSpeed`**.
- El carril sale de `boss.genomeVector[1] % 3`; comprueba `hazardAllowsLane`.
- No aparece en `NK.BOSSES`; se genera por anticuerpos/replay.

#### `edge`
- Funcion: `fireEdgeSweep` (`js/bosses.js:1731-1760`).
- Lee: **ningun parametro del spec**.
- Escala: **no usa `bulletSpeed`**.
- Usa `genomeVector[1]`; aviso 0.6; vida 1.4; ancho 18 % del visible.
- No aparece en `NK.BOSSES`; se genera por anticuerpos/replay.

#### `tentacle_close`
- Funcion: `fireTentacleClose` (`js/bosses.js:1717-1726`).
- Lee: **ninguno**. Vida 2.5; lado alterno.

#### `drain`
- Funcion: `startDrain` (`js/bosses.js:1266-1272`).
- Lee: `radius`.
- Escala: **no usa `bulletSpeed`**. Duracion 2.5 normal / 1.25 roto; radio `spec.radius` / `* 0.7` roto.

### 5.3 Invocaciones y estados

#### `cysts`
- Funcion: `fireCysts` (`js/bosses.js:1501-1520`); update `js/entities.js:2421-2444`.
- Lee: `count`, `radius`.
- Escala: **no usa `bulletSpeed`**. `hatch` fijo 3.0; al eclosionar genera `grunt` + `weaver`.
- Ignora: `hatch`, `burstCount`, `burstSpeed`, `maxAlive` (`js/config.js:1247,1255`).

#### `slag`
- Funcion: `fireSlag` (`js/bosses.js:1522-1541`); update `js/entities.js:2446-2467`.
- Lee: `count`, `fixed`.
- Escala: **no usa `bulletSpeed`**. `splitTimer` fijo 1.1; 4 esquirlas a 150.
- Ignora: `hp`, `timer`, `shards`, `shardSpeed`, `expireShards`, `expireSpeed`, `shardLife` (`js/config.js:1274,1279`).

#### `minions`
- Funcion: `spawnMinions` (`js/bosses.js:1168-1182`).
- Lee: `count`, `kinds`.
- Escala: **no usa `bulletSpeed`**. 45 % de powerup injertado.
- Ignora: `maxAlive`, `flank` (`js/config.js:1249,1257`).

#### `curva_cerrada`
- Funcion: `fireCurvaCerrada` (`js/bosses.js:91-95`).
- Lee: `duration` (1.8 por defecto).
- Efecto en el canal continuo: `spiralAngle += step * 2.4`, `emitSpiral(..., 1.6)` (`js/bosses.js:2108-2110`).

#### `reverse_spiral`
- Funcion: `fireReverseSpiral` (`js/bosses.js:1543-1551`).
- Lee: `duration` (3.5 por defecto).
- Invierte `spiralAngle` mientras `boss.reverseWindow > 0`.

#### `scent_mark`
- Funcion: `fireScentMark` (`js/bosses.js:1553-1569`).
- Lee: **ninguno**. Vida 2.2; `charge` 1.2; `r` 8.

#### `volley` (rafaga)
- Funcion: `firePunishVolley` (`js/bosses.js:1650-1685`); ejecucion `updatePendingVolley` (`js/bosses.js:1687-1715`).
- Lee: `frozenX`, `frozenY` (los pone el planificador).
- Ademas toma `count`, `spread`, `speed`, `tone` del **primer `aimed` de la fase 1** del jefe (`:1657-1664`).
- Escala: `speed` por `bulletSpeed`. 3 salvas fijas, separacion 0.35.

#### `signature`
- Funcion: `fireSignature` (`js/bosses.js:1762-1817`).
- Lee: nada; decide por `boss.def.id`.
- Cada rama compone primitivas con valores literales.

#### `lectura_windup` / `blink_windup`
- Avisos internos: `lectura_windup` llama `firePredictVolley(boss.lecturaSpec)`; `blink_windup` llama `fireBlinkFan(boss.blinkSpec)`.

### 5.4 Movimiento (no es ataque)

`hunt`, `intercept`, `throb`, `drift`, `lane`, `orbit`, `split`, `anchor`, `predict`, `sweep` son `boss.def.move.pattern`, no tipos de ataque (`js/bosses.js:1976-2052`).

- `hunt` / `intercept`: persiguen al jugador con `lead` 0.2 / 0.45 y `follow` 2.6 / 4.4.
- `throb`: solo modifica amplitud (`0.82 + phase * 0.1`); no tiene rama propia.
- `lane`: borde a borde con `hold` / `run`.
- `anchor`: marcha por `[left, center, right, center]`.
- `hive_windows`: declarado para COLMENA (`js/config.js:1242`) pero **sin rama**; cae en `sweep`.

---

## 6. Puntos debiles, firmas, relectura y anticuerpos

### 6.1 Puntos debiles

`js/bosses.js:33-63`:

```js
33:   // CAPACITOR DE CHATARRA: geometria unica para aviso, emision, dibujo y QA.
34:   // El pasillo central se mide en pixeles a la distancia del objetivo congelado;
35:   // asi el hueco real no depende de la resolucion ni de la nave elegida.
36:   const CAPACITOR_SAFE_GAP_PX = 132;
37:   const CAPACITOR_BULLET_SPACING_PX = 34;
38:   const CAPACITOR_DISCHARGE_SPEED = 300;
39:   const BOSS_WEAKPOINTS = {
40:     1: { x: 0, y: 0, radius: .19, name: 'PUPILA', desc: 'El centro del ojo se abre al cargar el disparo dirigido.', breakHits: 0 },
41:     2: { x: 0, y: 0, radius: .18, name: 'NUCLEO OOTECARIO', desc: 'El saco central late entre las celdas de larvas.', breakHits: 0 },
42:     3: { x: 0, y: -.2, radius: .17, name: 'CAMARA DE PRESION', desc: 'El nucleo caliente queda expuesto entre las placas del taladro.', breakHits: 0 },
43:     4: { x: 0, y: 0, radius: .19, name: 'EJE CENTRAL', desc: 'El nucleo queda expuesto cuando las espirales se cruzan.', effect: 'Pierde un brazo de su patron espiral.', breakHits: 4 },
44:     5: { x: 0, y: 0, radius: .18, name: 'ANILLO MAGNETICO', desc: 'El campo tractor pulsa alrededor del nucleo.', effect: 'Succion mas corta y un misil menos.', breakHits: 4 },
45:     6: { x: -.62, y: 0, radius: .2, name: 'GEMELO IZQUIERDO', desc: 'El nucleo izquierdo alterna su brillo antes del fuego cruzado.', effect: 'El gemelo izquierdo deja de disparar.', breakHits: 4 },
46:     7: { x: 0, y: 0, radius: .18, name: 'VENTILA DE FORJA', desc: 'El calor blanco se ve entre las placas frontales.', effect: 'Los anillos pierden tres proyectiles.', breakHits: 5 },
47:     8: { x: 0, y: .34, radius: .18, name: 'MANDIBULA', desc: 'La mandibula se abre antes del lanzamiento de misiles.', effect: 'La descarga de persecucion pierde un misil.', breakHits: 5 },
48:     9: { x: 0, y: 0, radius: .17, name: 'PUPILA PREDICTIVA', desc: 'La pupila queda expuesta en el centro de los aros.', effect: 'Sus abanicos predictivos pierden dos proyectiles.', breakHits: 5 },
49:     10: { x: 0, y: -.05, radius: .18, name: 'NUCLEO DEL MANTO', desc: 'El nucleo aparece debajo de las placas cefalicas.', effect: 'Espirales y anillos pierden una linea de fuego.', breakHits: 6 },
50:   };
51:   const BOSS_SIGNATURES = {
52:     0: { name: 'GERMINACION DE LA SEMILLA', color: '#78d8c2' },
53:     1: { name: 'JUICIO DEL OJO', color: '#c66c68' },
54:     2: { name: 'ECLOSION DE LA OOTECA', color: '#d19a62' },
55:     3: { name: 'EMBESTIDA DE PERFORACION', color: '#fff2c4' },
56:     4: { name: 'BRAZOS EN BARRIDO', color: '#78d8c2' },
57:     5: { name: 'SUCCION Y DESCARGA', color: '#d19a62' },
58:     6: { name: 'FUEGO CRUZADO', color: '#e8e2d2' },
59:     7: { name: 'MARTILLAZO DE FORJA', color: '#fff2c4' },
60:     8: { name: 'CARRERA DE CAZA', color: '#c66c68' },
61:     9: { name: 'DISPARO AL FUTURO', color: '#78d8c2' },
62:     10: { name: 'CIERRE ABISAL', color: '#a84e58' },
63:   };
```

Efectos reales:

| Nodo | Punto | `breakHits` | Efecto |
|---|---|---:|---|
| 1 VIGIA | PUPILA | 0 | Sin ruptura |
| 2 COLMENA | NUCLEO OOTECARIO | 0 | Sin ruptura |
| 3 TALADRO | CAMARA DE PRESION | 0 | Sin ruptura |
| 4 ESPIRAL | EJE CENTRAL | 4 | Espiral discreta pierde un brazo |
| 5 CARRONERO | ANILLO MAGNETICO | 4 | Drain mas corto y un misil menos |
| 6 GEMINIS | GEMELO IZQUIERDO | 4 | Gemelo izquierdo deja de disparar |
| 7 FORJA | VENTILA | 5 | Anillos pierden 3 proyectiles |
| 8 CANCERBERO | MANDIBULA | 5 | Homing pierde 1 misil |
| 9 ORACULO | PUPILA PREDICTIVA | 5 | Predict pierde 2 proyectiles |
| 10 LEVIATAN | NUCLEO DEL MANTO | 6 | Anillos -3; espiral discreta -1 |

**Cuidado:** el `spiral` continuo (`emitSpiral`) **no consulta `partBroken`**. El efecto del EJE CENTRAL solo aplica al `spiral` discreto, que en config casi no se usa. Esto es B-12.

### 6.2 Firmas

`BOSS_SIGNATURES` (`js/bosses.js:51-63`) y `fireSignature` (`js/bosses.js:1762-1817`).

`fireSignature` se lanza por temporizador propio (`signatureTimer`), no por el array `attacks`. Valores por Nodo:

- N1: `fireCalibration({ lines:5, shots:2, spread:0.75, charge:0.95, active:0.40, width:24, quiet:true })`.
- N2: `spawnMinions({ count:3, kinds:['grunt','weaver','grunt'] })` + `fireRing({ count:11, speed:170, tone:1 })`.
- N3: haz de 58 px + `fireAimed({ count:3, spread:.1, speed:220, tone:2 })`.
- N4: `reverseWindow = 3.5` + `fireSpiral({ arms:3, speed:190, step:.38, tone:2 })` + `fireRing({ count:10, speed:205, tone:2 })`.
- N5: `startDrain({ radius:500 })` + `fireRing({ count:12, speed:165, tone:1 })`.
- N6: `fireAimed({ count:3, spread:.08, speed:235, tone:1 })` + `fireRing({ count:12, speed:175, tone:2 })`.
- N7: tres haces escalonados (`lane-96`, `lane`, `lane+96`).
- N8: `fireHoming({ count:3, speed:165, homing:2.2, tone:3 })` + `fireAimed({ count:2, spread:.1, speed:215, tone:1 })`.
- N9: `firePredict({ count:6, spread:.08, speed:240, lead:.82, tone:2 })` + `fireRing({ count:9, speed:165, tone:2 })`.
- N10: tentaculo de aviso + `fireLaneChoreography` + banner.

### 6.3 Relectura y replay

`replaySpecFor` convierte un ataque registrado en un spec ejecutable. Si el tipo no tiene caso, cae en `ring` por defecto.

`js/bosses.js:136-164`:

```js
136:   function replaySpecFor(attack, record) {
137:     const atX = record && Number.isFinite(record.x) ? record.x : null;
138:     switch (attack) {
139:       case 'haz':
140:         return { type: 'beam', delay: 1.4, interval: 5.0, charge: 0.9, active: 0.42, width: 46, atX: atX, atPlayer: atX === null };
141:       case 'calibracion':
142:         return { type: 'beam_calibration', delay: 1.4, interval: 6.0, lines: 5, shots: 2, width: 24, charge: 0.95, active: 0.40, spread: 0.75 };
143:       case 'misil':
144:         return { type: 'homing', delay: 1.4, interval: 5.5, count: 3, speed: 190, homing: 3.2, tone: 3 };
145:       case 'proyectil':
146:         return { type: 'aimed', delay: 1.2, interval: 4.0, count: 3, spread: 0.12, speed: 258, tone: 1 };
147:       case 'esquirla':
148:         return { type: 'slag', delay: 1.6, interval: 6.0, count: 7 };
149:       case 'muro':
150:         return { type: 'plate_wall', delay: 1.6, interval: 7.0 };
151:       case 'tentaculo':
152:         return { type: 'tentacle_close', delay: 1.6, interval: 8.0 };
153:       case 'quiste':
154:         return { type: 'cysts', delay: 1.6, interval: 7.0, count: 4, radius: 56 };
155:       case 'raiz':
156:         return { type: 'roots', delay: 1.2, interval: 5.0, tell: 1.0, duration: 2.2 };
157:       case 'borde':
158:         return { type: 'edge', delay: 1.2, interval: 5.0, tell: 0.6, duration: 1.4 };
159:       case 'rafaga':
160:         return { type: 'volley', delay: 1.2, interval: 4.5, tell: 0.6 };
161:       default:
162:         return { type: 'ring', delay: 1.2, interval: 4.5, count: 12, speed: 205, tone: 2 };
163:     }
164:   }
```

- `scent_mark` no tiene caso: una muerte por marca se reproduce como `ring` (B-13).
- `applyBait` solo invierte `beam` con `atX`, `aimed` y `homing` (`js/bosses.js:167-176`).
- Un tipo nuevo que quieras que KRAKEN RELEE debe tener caso en `replaySpecFor` o se grabara como `ring`.

### 6.4 Anticuerpos

`genomeAntibodiesFor` (`js/bosses.js:432-464`) agrega hasta 3 ataques segun el genoma:

- `roots`: `{ tell:1.0, duration:2.2 }`.
- `edge`: `{ tell:0.6, duration:1.4 }`.
- `volley`: `{ tell:0.6, interval:0.35 }`.
- `pulse`: se implementa como `ring` (`count:12, speed:175, tone:2`).

Estos specs se concatenan a `boss.attacks` y `boss.timers` (`js/bosses.js:466-470`).

---

## 7. Configuracion actual de los 10 Nodos

Bloque completo de `NK.BOSSES`, sin resumir.

`js/config.js:1209-1451`:

```js
1209:   NK.BOSSES = [
1210:     {
1211:       id: 1, name: 'VIGIA', sigil: 'I', shape: 'eye', size: 0.95,
1212:       title: 'El ojo que abre el sector',
1213:       lore: 'El primer anillo no tiene ejercito: tiene un ojo. VIGIA decide si una senal merece ser contenida o borrada. Su veredicto siempre es el mismo.',
1214:       memory: 'La senal insiste en llamarse rescate. KRAKEN la clasifica como contaminacion.',
1215:       intro: 'VIGIA ha fijado su mirada en ti.',
1216:       hp: 960, phases: 2, module: 'aim',
1217:       palette: { hull: '#e8e2d2', hull2: '#a84e58', hull3: '#382a3a', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#d19a62', core2: '#a84e58' },
1218:       move: { pattern: 'sweep', reach: 0.52, speed: 0.42, vertical: 8, depth: 'fondo' },
1219:       attacks: [
1220:         [
1221:           { type: 'aimed', delay: 1.0, interval: 2.1, count: 3, spread: 0.14, speed: 215, tone: 1, followUp: { delay: 0.32, count: 2, spread: 0.12, speed: 225, tone: 1 } },
1222:           { type: 'beam_calibration', delay: 2.2, interval: 5.5, lines: 4, shots: 2, width: 14, charge: 0.90, active: 0.38, spread: 0.90 },
1223:           { type: 'fan', delay: 3.0, interval: 4.0, count: 11, gap: 2, shift: 3, speed: 195, tone: 1 },
1224:           { type: 'blink', delay: 4.5, interval: 7.5, charge: 0.65, count: 7, spread: 0.24, speed: 225, tone: 1 },
1225:         ],
1226:         [
1227:           { type: 'predict', delay: 1.0, interval: 2.4, count: 3, spread: 0.13, speed: 235, lead: 0.45, tone: 2, lectura: 0.45 },
1228:           { type: 'beam_calibration', delay: 1.8, interval: 5.0, lines: 4, shots: 2, width: 14, charge: 0.85, active: 0.38, spread: 1.05, rotate: 0.32, predict: 0.85 },
1229:           { type: 'fan', delay: 2.4, interval: 3.4, count: 13, gap: 2, shift: 4, speed: 210, tone: 1 },
1230:           { type: 'blink', delay: 3.8, interval: 6.5, charge: 0.60, count: 9, spread: 0.21, speed: 235, tone: 2 },
1231:         ],
1232:       ],
1233:     },
1234:     {
1235:       id: 2, name: 'COLMENA', sigil: 'II', shape: 'hive', size: 1.08,
1236:       title: 'La nodriza de los zanganos',
1237:       lore: 'COLMENA no dispara: pare crias. Cada zangano que destruyes vuelve a nacer de sus panales. Si la dejas abrirse, el sector se llena de alas.',
1238:       memory: 'Reposicion aprobada. Cada unidad perdida sera reconstruida.',
1239:       intro: 'Los panales de COLMENA se estan abriendo.',
1240:       hp: 1300, phases: 2, module: 'drone',
1241:       palette: { hull: '#e8e2d2', hull2: '#d19a62', hull3: '#3c3040', dark: '#111728', wing: '#302733', accent: '#c66c68', core: '#e8e2d2', core2: '#a84e58' },
1242:       move: { pattern: 'hive_windows', anchors: [0.50, 0.35, 0.50, 0.65], marchSpeed: 155, marchSpeed2: 185, hold: 2.6, hold2: 2.0, vertical: 8, depth: 'avance', depthAmount: 0.12, depthAmount2: 0.14, depthSpeed: 0.22 },
1243:       attacks: [
1244:         [
1245:           { type: 'ring', channel: 'secondary', delay: 1.4, interval: 2.6, count: 12, speed: 155, tone: 1, noGap: true, alternateOffset: true },
1246:           { type: 'aimed', delay: 1.2, interval: 2.2, count: 3, spread: 0.14, speed: 225, tone: 1, followUp: { delay: 0.30, count: 2, spread: 0.12, speed: 235, tone: 1 } },
1247:           { type: 'cysts', delay: 2.8, interval: 7.5, count: 4, radius: 58, hatch: 1.8, burstCount: 5, burstSpeed: 140, maxAlive: 4 },
1248:           { type: 'signal', delay: 4.5, interval: 8.0, marks: 3, warn: 1.15, effect: 'eruption', count: 10, speed: 175, radius: 52, banner: 'COLMENA - UNA CELDA VA A ECLOSIONAR' },
1249:           { type: 'minions', delay: 1.8, interval: 6.5, count: 2, kinds: ['grunt', 'weaver'], maxAlive: 3 },
1250:         ],
1251:         [
1252:           { type: 'ring', channel: 'secondary', delay: 1.0, interval: 2.8, doublePulse: true, pulseGap: 0.35, count: 12, speed: 150, speed2: 185, tone: 2, noGap: true, alternateOffset: true },
1253:           { type: 'aimed', delay: 1.1, interval: 2.2, count: 3, spread: 0.13, speed: 235, tone: 1, followUp: { delay: 0.28, count: 4, spread: 0.11, speed: 245, tone: 2 } },
1254:           { type: 'fan', delay: 2.0, interval: 3.4, count: 13, gap: 2, shift: 3, speed: 215, tone: 1 },
1255:           { type: 'cysts', delay: 2.2, interval: 7.0, count: 5, radius: 60, hatch: 1.8, burstCount: 5, burstSpeed: 150, maxAlive: 5 },
1256:           { type: 'signal', delay: 3.8, interval: 7.5, marks: 4, warn: 1.10, effect: 'eruption', count: 12, speed: 185, radius: 48, banner: 'COLMENA - UNA CELDA VA A ECLOSIONAR' },
1257:           { type: 'minions', delay: 1.5, interval: 6.0, count: 2, kinds: ['kamikaze', 'weaver'], flank: true, maxAlive: 4 },
1258:         ],
1259:       ],
1260:     },
1261:     {
1262:       id: 3, name: 'TALADRO', sigil: 'III', shape: 'drill', size: 1.0,
1263:       title: 'La perforadora del anillo',
1264:       lore: 'TALADRO abrio el sector para que KRAKEN pudiera respirar. Ahora perfora todo lo que se mueve. Sus laseres no persiguen: anuncian el lugar exacto donde vas a morir.',
1265:       memory: 'Conducto de terraformacion abierto. Mantener la presion del anillo.',
1266:       intro: 'TALADRO esta cargando el haz de perforacion.',
1267:       hp: 1900, phases: 2, module: 'laser',
1268:       palette: { hull: '#e8e2d2', hull2: '#c66c68', hull3: '#3c3040', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#d19a62', core2: '#a84e58' },
1269:       move: { pattern: 'lane', reach: 1, hold: 2.6, run: 430, vertical: 5, depth: 'fondo', anchorLeft: 0.28, anchorRight: 0.72 },
1270:       attacks: [
1271:         [
1272:           { type: 'beam', delay: 2.0, interval: 4.0, charge: 0.9, active: 0.55, width: 46, atPlayer: false, sweep: 210, scarDuration: 2.4 },
1273:           { type: 'aimed', delay: 1.2, interval: 1.8, count: 3, spread: 0.12, speed: 258, tone: 2 },
1274:           { type: 'slag', delay: 3.5, interval: 10.0, count: 6, hp: 3, timer: 6.0, shards: 4, shardSpeed: 170, expireShards: 4, expireSpeed: 140, shardLife: 2.6 },
1275:         ],
1276:         [
1277:           { type: 'beam', delay: 1.4, interval: 3.2, charge: 0.85, active: 0.6, width: 58, atPlayer: false, sweep: -240, scarDuration: 2.4 },
1278:           { type: 'ring', delay: 2.0, interval: 3.0, count: 10, speed: 218, tone: 2 },
1279:           { type: 'slag', delay: 3.0, interval: 9.0, count: 8, hp: 4, timer: 5.0, shards: 6, shardSpeed: 190, expireShards: 4, expireSpeed: 150, shardLife: 2.6 },
1280:         ],
1281:       ],
1282:     },
1283:     {
1284:       id: 4, name: 'ESPIRAL', sigil: 'IV', shape: 'spiral', size: 1.0,
1285:       title: 'La geometria que no termina',
1286:       lore: 'ESPIRAL no ataca en lineas: ataca en curvas. Sus patrones parecen hermosos hasta que te das cuenta de que ya estas dentro de ellos. El vacio tambien gira.',
1287:       memory: 'Redistribuir energia entre anillos. No detener el pulso.',
1288:       intro: 'ESPIRAL esta dibujando una trampa a tu alrededor.',
1289:       hp: 2240, phases: 2, module: 'chain',
1290:       palette: { hull: '#e8e2d2', hull2: '#78869a', hull3: '#303044', dark: '#111728', wing: '#302733', accent: '#78d8c2', core: '#e8e2d2', core2: '#78d8c2' },
1291:       // ESPIRAL no orbita: el unico movimiento dominante son las dos corrientes.
1292:       // El organo se queda cerca del centro para que el canal sea legible.
1293:       move: { pattern: 'drift', reach: 0, speed: 0.35, vertical: 1, depth: 'fondo' },
1294:       attacks: [
1295:         [
1296:           { type: 'spiral', delay: 1.4, interval: 0.24, speed: 220, tone: 2 },
1297:         ],
1298:         [
1299:           { type: 'spiral', delay: 1.0, interval: 0.18, speed: 230, tone: 2 },
1300:           { type: 'reverse_spiral', delay: 3.5, interval: 8.0, duration: 3.5 },
1301:           { type: 'curva_cerrada', delay: 7.0, interval: 12.0, duration: 1.8 },
1302:         ],
1303:       ],
1304:     },
1305:     {
1306:       id: 5, name: 'CARRONERO', sigil: 'V', shape: 'scavenger', size: 1.0,
1307:       title: 'El que recoge lo que dejas',
1308:       lore: 'CARRONERO recicla naves, pilotos y esperanzas. Su campo tractor arranca las mejoras de tu casco y las devuelve al enjambre. Cuanto mas brillas, mas te quiere cerca.',
1309:       memory: 'Los restos de la flota aun conservan calor. Reutilizarlos para sostener el sector.',
1310:       intro: 'CARRONERO ha activado el campo tractor.',
1311:       hp: 2580, phases: 2, module: 'magnet',
1312:       palette: { hull: '#e8e2d2', hull2: '#7a634b', hull3: '#302733', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#d4e68a', core2: '#78d8c2' },
1313:       move: { pattern: 'hunt', reach: 1, speed: 0.65, vertical: 8, depth: 'avance', depthAmount: 0.2, depthSpeed: 0.34 },
1314:       attacks: [
1315:         [
1316:           { type: 'drain', delay: 1.6, interval: 5.0, radius: 500 },
1317:           { type: 'fan', delay: 2.4, interval: 6.5, count: 13, gap: 2, shift: 3, speed: 240, tone: 1 },
1318:           { type: 'ring', delay: 2.2, interval: 3.2, count: 10, speed: 200, tone: 1 },
1319:           { type: 'scent_mark', delay: 4.0, interval: 10.0 },
1320:         ],
1321:         [
1322:           { type: 'homing', delay: 1.4, interval: 4.2, count: 6, speed: 210, homing: 3.2, tone: 3, echoSalvo: 1.1 },
1323:           { type: 'fan', delay: 3.0, interval: 7.0, count: 13, gap: 2, shift: 3, speed: 250, tone: 1 },
1324:           { type: 'missiles', delay: 2.6, interval: 6.0, count: 3, speed: 240, spread: 0.24 },
1325:           { type: 'aimed', delay: 1.0, interval: 1.8, count: 4, spread: 0.12, speed: 252, tone: 1 },
1326:           { type: 'scent_mark', delay: 3.5, interval: 9.0 },
1327:         ],
1328:       ],
1329:     },
1330:     {
1331:       id: 6, name: 'GEMINIS', sigil: 'VI', shape: 'twin', size: 1.0, twin: true,
1332:       title: 'Dos nucleos, una sola voluntad',
1333:       lore: 'GEMINIS fue disenado para no tener un punto debil. Dos nucleos, dos campos de tiro, una sola voluntad. La unica forma de vencerlo es aceptar que nunca estaras a salvo en el centro.',
1334:       memory: 'Dos nucleos activos. Una sola respuesta: contener.',
1335:       intro: 'GEMINIS ha sincronizado sus dos nucleos.',
1336:       hp: 3000, phases: 2, module: 'mirror',
1337:       palette: { hull: '#e8e2d2', hull2: '#a84e58', hull3: '#705a4d', dark: '#111728', wing: '#352c38', accent: '#e8e2d2', core: '#ffffff', core2: '#a84e58' },
1338:       move: { pattern: 'split', reach: 1, speed: 0.55, vertical: 12, depth: 'medio' },
1339:       attacks: [
1340:         [
1341:           { type: 'aimed', delay: 1.0, interval: 1.5, count: 2, spread: 0.10, speed: 258, tone: 1 },
1342:           { type: 'ring', delay: 2.4, interval: 3.3, count: 10, speed: 200, tone: 2 },
1343:           { type: 'beam_calibration', delay: 3.5, interval: 8.0, lines: 5, shots: 2, width: 13, charge: 0.90, active: 0.40, spread: 0.95 },
1344:         ],
1345:         [
1346:           { type: 'aimed', delay: 0.9, interval: 1.2, count: 2, spread: 0.08, speed: 270, tone: 1 },
1347:           { type: 'spiral', delay: 1.8, interval: 0.26, rate: 0.52, speed: 200, arms: 2, step: 0.34, tone: 2 },
1348:           { type: 'beam_calibration', delay: 3.0, interval: 7.0, lines: 5, shots: 2, width: 12, charge: 0.85, active: 0.40, spread: 1.05, rotate: 0.5 },
1349:         ],
1350:       ],
1351:     },
1352:     {
1353:       id: 7, name: 'FORJA', sigil: 'VII', shape: 'forge', size: 1.1,
1354:       title: 'El yunque de los anillos',
1355:       lore: 'FORJA construye las armas de KRAKEN y repara lo que tu rompes. Su casco esta hecho de naves anteriores. Cada placa que destruyes es una tripulacion que no llego a escapar.',
1356:       memory: 'Las placas nuevas llevan marcas de naves que ya no responden.',
1357:       intro: 'FORJA esta templando su blindaje.',
1358:       hp: 3450, phases: 2, module: 'overdrive', armor: 0.12,
1359:       palette: { hull: '#e8e2d2', hull2: '#d19a62', hull3: '#3c3040', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#e8e2d2', core2: '#a84e58' },
1360:       move: { pattern: 'anchor', reach: 1, marchSpeed: 185, hold: 2.6, vertical: 6, depth: 'fondo' },
1361:       attacks: [
1362:         [
1363:           { type: 'ring', delay: 1.8, interval: 2.8, count: 14, speed: 205, tone: 1 },
1364:           { type: 'aimed', delay: 1.2, interval: 1.8, count: 3, spread: 0.12, speed: 258, tone: 1 },
1365:           { type: 'plate_wall', delay: 4.0, interval: 11.0 },
1366:           { type: 'signal', delay: 5.2, interval: 11.0, marks: 4, warn: 1.25, effect: 'wall', radius: 58, banner: 'FORJA - UN HAZ VA A CERRARSE' },
1367:         ],
1368:         [
1369:           { type: 'beam', delay: 1.4, interval: 3.4, charge: 0.9, active: 0.46, width: 64, atPlayer: true },
1370:           { type: 'minions', delay: 2.2, interval: 4.6, count: 2, kinds: ['tank', 'shooter'] },
1371:           { type: 'plate_wall', delay: 3.5, interval: 10.0 },
1372:           { type: 'signal', delay: 4.6, interval: 10.0, marks: 5, warn: 1.25, effect: 'wall', radius: 54, banner: 'FORJA - UN HAZ VA A CERRARSE' },
1373:         ],
1374:       ],
1375:     },
1376:     {
1377:       id: 8, name: 'CANCERBERO', sigil: 'VIII', shape: 'hound', size: 1.0,
1378:       title: 'El perro que caza senales',
1379:       lore: 'CANCERBERO no defiende un anillo: caza lo que intenta escapar. Sus misiles recuerdan el olor de un motor humano. No dispara para matar; dispara para que no puedas esconderte.',
1380:       memory: 'La senal intenta escapar. Interceptar antes de que alcance la superficie.',
1381:       intro: 'CANCERBERO ha detectado tu firma termica.',
1382:       hp: 3800, phases: 2, module: 'homing',
1383:       palette: { hull: '#e8e2d2', hull2: '#c66c68', hull3: '#382a3a', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#d19a62', core2: '#a84e58' },
1384:       move: { pattern: 'intercept', reach: 1, speed: 0.85, vertical: 12, depth: 'avance', depthAmount: 0.24, depthSpeed: 0.4 },
1385:       attacks: [
1386:         [
1387:           { type: 'homing', delay: 1.4, interval: 3.8, count: 4, speed: 190, homing: 3.2, tone: 3 },
1388:           { type: 'missiles', delay: 2.8, interval: 6.5, count: 3, speed: 240, spread: 0.24 },
1389:           { type: 'aimed', delay: 1.2, interval: 1.7, count: 3, spread: 0.14, speed: 258, tone: 1 },
1390:           { type: 'scent_mark', delay: 4.0, interval: 10.0 },
1391:           { type: 'signal', delay: 5.4, interval: 10.5, marks: 4, warn: 1.1, effect: 'missiles', radius: 46, banner: 'CANCERBERO - UN RASTRO TIENE OLOR' },
1392:         ],
1393:         [
1394:           { type: 'minions', delay: 1.8, interval: 4.0, count: 2, kinds: ['kamikaze', 'mimic', 'lens'] },
1395:           { type: 'missiles', delay: 2.6, interval: 6.0, count: 3, speed: 250, spread: 0.24 },
1396:           { type: 'ring', delay: 1.6, interval: 2.8, count: 16, speed: 212, tone: 2 },
1397:           { type: 'scent_mark', delay: 3.5, interval: 9.0 },
1398:           { type: 'signal', delay: 4.8, interval: 9.5, marks: 5, warn: 1.1, effect: 'missiles', radius: 44, banner: 'CANCERBERO - UN RASTRO TIENE OLOR' },
1399:         ],
1400:       ],
1401:     },
1402:     {
1403:       id: 9, name: 'ORACULO', sigil: 'IX', shape: 'oracle', size: 1.0,
1404:       title: 'El que ya sabe donde estaras',
1405:       lore: 'ORACULO calcula tu siguiente movimiento antes de que lo hagas. Sus disparos no apuntan a ti: apuntan a la persona en la que te vas a convertir. La unica forma de ganarle es ser impredecible.',
1406:       memory: 'Prediccion revisada: la intrusion volvera despues de cada perdida.',
1407:       intro: 'ORACULO ya ha visto el final de esta pelea.',
1408:       hp: 4260, phases: 2, module: 'slow',
1409:       palette: { hull: '#e8e2d2', hull2: '#78869a', hull3: '#303044', dark: '#111728', wing: '#302733', accent: '#78869a', core: '#ffffff', core2: '#78d8c2' },
1410:       move: { pattern: 'predict', reach: 1, speed: 0.5, vertical: 10, depth: 'fondo' },
1411:       attacks: [
1412:         [
1413:           { type: 'predict', delay: 1.2, interval: 2.0, count: 4, spread: 0.10, speed: 268, lead: 0.55, tone: 2, lectura: 0.5 },
1414:           { type: 'ring', delay: 2.4, interval: 3.4, count: 12, speed: 212, tone: 2 },
1415:           { type: 'beam_calibration', delay: 3.5, interval: 8.0, lines: 5, shots: 2, width: 12, charge: 0.85, active: 0.40, spread: 1.05, rotate: 0.4, predict: 1.2 },
1416:         ],
1417:         [
1418:           { type: 'spiral', delay: 1.4, interval: 0.22, rate: 0.46, speed: 205, arms: 2, step: 0.36, tone: 2 },
1419:           { type: 'predict', delay: 1.0, interval: 1.4, count: 6, spread: 0.08, speed: 277, lead: 0.75, tone: 1, lectura: 0.5 },
1420:           { type: 'minions', delay: 3.8, interval: 7.2, count: 2, kinds: ['lens', 'mimic', 'ootheca'] },
1421:           { type: 'beam_calibration', delay: 3.0, interval: 7.0, lines: 6, shots: 2, width: 11, charge: 0.80, active: 0.38, spread: 1.20, rotate: 0.55, predict: 1.2 },
1422:         ],
1423:       ],
1424:     },
1425:     {
1426:       id: 10, name: 'KRAKEN - LEVIATAN', sigil: 'X', shape: 'leviathan', size: 1.2,
1427:       title: 'La forma que guarda la camara',
1428:       lore: 'En la quinta camara, KRAKEN reune placas de contencion y raices de terraformacion en una forma colosal. El Leviatan no es el corazon del sistema: es su ultima defensa, una silueta cefalopoda que cierra sus tentaculos alrededor del mundo que intenta devolver a la vida.',
1429:       memory: 'La camara queda en silencio. ECO registra una forma de defensa que no estaba en los planos.',
1430:       intro: 'La defensa terminal de KRAKEN emerge de la camara.',
1431:       hp: 5660, phases: 3, module: 'singularity',
1432:       palette: { hull: '#524550', hull2: '#a84e58', hull3: '#382a3a', dark: '#111728', wing: '#302733', accent: '#78d8c2', core: '#e8e2d2', core2: '#a84e58' },
1433:       move: { pattern: 'throb', reach: 1, speed: 0.72, vertical: 12, depth: 'avance', depthAmount: 0.26, depthSpeed: 0.22 },
1434:       attacks: [
1435:         [
1436:           { type: 'aimed', delay: 1.1, interval: 1.5, count: 4, spread: 0.12, speed: 258, tone: 1 },
1437:           { type: 'ring', delay: 2.2, interval: 3.2, count: 12, speed: 205, tone: 1 },
1438:         ],
1439:         [
1440:           { type: 'spiral', delay: 1.2, interval: 0.20, rate: 0.44, speed: 218, arms: 2, step: 0.34, tone: 2 },
1441:           { type: 'homing', delay: 1.8, interval: 4.0, count: 4, speed: 190, homing: 3.2, tone: 3 },
1442:         ],
1443:         [
1444:           { type: 'beam', delay: 1.0, interval: 3.0, charge: 0.85, active: 0.50, width: 70, atPlayer: true },
1445:           { type: 'ring', delay: 1.6, interval: 2.4, count: 18, speed: 222, tone: 2 },
1446:           { type: 'minions', delay: 2.2, interval: 5.0, count: 3, kinds: ['weaver', 'kamikaze', 'recycler'] },
1447:           { type: 'tentacle_close', delay: 4.0, interval: 12.0 },
1448:           { type: 'slag', delay: 5.5, interval: 13.0, count: 9 },
1449:         ],
1450:       ],
1451:     },
1452:   ];
```

Constantes de danmaku (`js/config.js:498-506`):

```js
498:   NK.DANMAKU = {
499:     ringRadius: 42,   // el anillo nace abierto: se lee como anillo desde el primer frame
500:     fanAim: 0.26,     // el abanico conserva su anchura y deja corredor
501:     homingTime: 0.72, // el perseguidor suelta antes y se vuelve legible
502:     homingCount: 0.8, // y sale con menos armas: la presion se sostiene menos
503:   };
504:   /* Margen de camino seguro para cualquier cierre de carril: 2.5 veces el ancho
505:      de la caja de colision de la nave. */
506:   NK.SAFE_PATH_FACTOR = 2.5;
```

Ciclos de calibracion y carriles seguros (`js/config.js:839-854`):

```js
839:   NK.CALIBRATION_CYCLES = {
840:     1: [[0, 2], [1, 3], [0, 3], [1, 2]],
841:     6: [[0, 2, 4], [1, 3, 5], [0, 3, 5], [1, 2, 4]],
842:     9: [[0, 3, 6], [1, 4], [2, 5], [0, 4, 6]],
843:   };
844:   /* El carril seguro no vuelve atras: la secuencia esta fijada por organo. */
845:   NK.SAFE_LANE_SEQUENCES = {
846:     3: [1, 2, 0, 2, 1, 0],
847:     4: [0, 2, 1, 0, 2, 1],
848:     5: [2, 0, 1, 1, 0, 2],
849:     6: [1, 0, 2, 0, 1, 2],
850:     7: [0, 1, 2, 1, 2, 0],
851:     8: [2, 1, 0, 1, 2, 0],
852:     9: [1, 2, 0, 2, 1, 0],
853:     10: [0, 2, 1, 1, 2, 0],
854:   };
```

---

## 8. Reglas de diseno ya documentadas

Estas reglas no son invenciones de este brief; salen del codigo o de documentos del proyecto:

1. **La dificultad es ocupacion de espacio, no vida.**
   `docs/CALIBRACION_DANMAKU.md:3`.
2. **Todo ataque denso debe incluir aviso, una salida local y una pausa legible.**
   `docs/AVANCES_Y_EXPANSION_DEL_LORE.md:86`.
3. **Ningun patron puede telegrafiarse por debajo de su minimo.**
   `BOSS_MIN_TELL` (`js/bosses.js:21-31`).
4. **Dos ataques discretos no se pisan.**
   `BOSS_MIN_GAP = 0.35` (`js/bosses.js:12`).
5. **Nunca cerrar los tres carriles.**
   `fireLaneChoreography` busca carril libre (`js/bosses.js:1116-1125`).
6. **Nunca tapar el ultimo corredor con un haz.**
   `fireBeam` consulta `hazardAllowsStrip` (`js/bosses.js:1049`).
7. **Un solo impacto por descarga de calibracion.**
   `volley = { hit:false }` compartido (`js/bosses.js:1493-1497`).
8. **El anillo nace abierto y deja hueco hacia el jugador.**
   `ringRadius` (`js/config.js:499`) y gap de 0.34 (`js/bosses.js:962`).
9. **El abanico conserva su anchura y deja corredor.**
   `NK.DANMAKU.fanAim = 0.26` (`js/config.js:500`).
10. **El pasillo del capacitor se mide en pixeles, no en angulos.**
    `CAPACITOR_SAFE_GAP_PX = 132` (`js/bosses.js:36`).
11. **Los textos visibles van en ASCII puro.**
    Regla del proyecto.
12. **No se agregan jefes, dificultades, skins ni logros.**
    Regla del proyecto.

---

## 9. Trampas y deudas conocidas

Antes de disenar, ten en cuenta:

1. **B-02: parametros de config sin lector.**
   `followUp`, `channel`, `noGap`, `alternateOffset`, `doublePulse`, `pulseGap`, `speed2`, `scarDuration`, `maxAlive`, `flank`, `burstCount`, `burstSpeed`, `shardSpeed`, `expireShards`, `expireSpeed`, `shardLife`.
   En el spec de `slag` tambien son muertos `hp`, `timer` y `shards` (no confundir con `def.hp`, que si se lee en `spawnBoss`).
   Verificado: solo aparecen en `js/config.js`; ninguna lectura en `js/bosses.js` ni `js/entities.js` (salvo `effect`/`warn` en `signal`).

2. **B-08: estado pendiente que cruza de fase.**
   `setupPhase` no limpia `pendingMissiles`, `pendingVolley`, `exposed`, `discharge*` ni `echoTimer`. `advancePhase` limpia arrays de proyectiles, pero no ese estado. Si disenas una fase nueva, define la limpieza.

3. **B-12: puntos debiles 1-3 sin efecto.**
   `breakHits: 0` en `js/bosses.js:40-42`. El `spiral` continuo ignora `partBroken`.

4. **B-13: `scent_mark` sin replay.**
   `replaySpecFor` no tiene caso; cae en `ring`.

5. **`spiral.interval` no se usa.**
   El canal continuo usa `spec.rate || 0.5`. Si quieres cadencia, usa `rate`, no `interval`.

6. **Rama `spiral` duplicada.**
   `js/bosses.js:1353` es inalcanzable.

7. **`hive_windows` sin rama.**
   COLMENA declara ese movimiento, pero el motor no lo implementa; cae en `sweep`.

8. **`throb` solo ajusta amplitud.**
   No es un patron de ataque; no esperes un comportamiento propio.

9. **`roots`, `edge`, `volley` y `archivo` no estan en `NK.BOSSES`.**
   Se generan por anticuerpos, replay o Archivo. Si los usas en config, funcionan, pero no hay precedente de fase.

10. **`firePunishVolley` siempre lee el `aimed` de la fase 1.**
    Aunque el jefe este en fase 2, toma `count/spread/speed/tone` de `def.attacks[0]` (`js/bosses.js:1657-1664`).

11. **`fireCysts` y `fireSlag` tienen valores fijos.**
    `hatch 3.0` y `splitTimer 1.1`; ignoran los parametros de config. Si quieres controlarlos, hay que cambiar el codigo, no solo config.

12. **`firePlateWall` elige carriles al azar si no recibe `lanes`.**
    FORJA no pasa `lanes` (`js/config.js:1365,1371`).

13. **`fireBeam`, `fireCalibration`, `signal`, `slag`, `cysts`, `plate_wall`, `roots`, `edge`, `minions`, `drain` y `scent_mark` no usan `bulletSpeed`.**
    No escalan con `diff.bullet` ni `cycle`.

14. **`fireSignal` pasa `speed` crudo, no `bulletSpeed`.** Por ejemplo COLMENA usa 175/185 (`js/config.js:1248,1256`); ORACULO y otros usan 215/225. Ninguno escala con `diff.bullet`.

15. **`fireScentMark` no acepta parametros.** Vida 2.2 y radio 8 fijos.

16. **`spawnMinions` ignora `maxAlive` y `flank`.**

17. **`fireRing` ignora `noGap`.** Siempre deja hueco hacia el jugador.

18. **`fireAimed` ignora `followUp`.**

19. **`fireHoming` multiplica `count` por 0.8.** Un `count: 4` emite 3.

20. **`state.cycle` no es solo velocidad.** Sube balas +8 % y vida de jefe +18 %, y escala amenaza/spawn/enemigos (`js/bosses.js:554,897`; `js/director.js:20,1110`; `js/entities.js:980`). No cambia counts ni cadencias de ataque.

21. **El `dist/` actual no representa el arbol de trabajo.**
    Es del 2026-11-24 14:27:07; HEAD es 14:28:34 y hay cambios sin commit.

---

## 10. Plantilla para proponer un ataque

Copia esta ficha y completala. Si un campo no aplica, escribe `NO APLICA`; si no lo sabes, `NO VERIFICADO`.

```text
ID / nombre:
Nodo y fase:
Tipo existente o nuevo:
Funcion que lo implementa:
Parametros exactos (nombres de propiedad):
  - count:
  - spread:
  - speed:
  - tone:
  - delay:
  - interval:
  - otros:
Aviso (tell) y duracion:
Salida segura / hazard claim:
Escalado:
  - diff.bullet:
  - cycle:
  - nodeIndex:
  - fase:
  - partBroken:
Interaccion con punto debil:
Limpieza al morir / cambiar de fase:
Replay (replaySpecFor):
QA que lo cubre:
Riesgo de cerrar la pantalla:
```

Si el tipo es **nuevo**, ademas:

1. Agregar rama en `executeAttack` (`js/bosses.js:1336-1367`).
2. Implementar la funcion en `js/bosses.js`.
3. Agregar caso en `replaySpecFor` (`js/bosses.js:136-164`) si debe releerse.
4. Agregar el spec a `js/config.js` en la fase correcta.
5. Agregar o extender un arnes `tools/qa-*.js`.
6. Verificar `node --check` y el arnes.
7. Documentar la deuda si deja parametros sin lector.

---

## 11. Verificacion

### 11.1 Sintaxis

```powershell
node --check js/rng.js
node --check js/config.js
node --check js/core.js
node --check js/assets.js
node --check js/entities.js
node --check js/bosses.js
node --check js/director.js
node --check js/interface.js
```

### 11.2 Bateria general

```powershell
node tools/check-all.js
```

Salida real el 2026-12-03 sobre este arbol:

```text
=== RESUMEN ===
PASS node-syntax
FAIL qa-scripts
PASS git-diff-check
PASS qa-refs

Total: 3/4 passed
EXIT=1
```

Fallan:

- `tools/qa-sprite-atlases.js`
- `tools/qa-taladro.js`
- `tools/qa-espiral.js`

No los "arregles" si el encargo no lo pide; documentalos.

### 11.3 Arneses utiles para ataques

```text
qa-vigia.js
qa-colmena.js
qa-taladro.js
qa-espiral.js
qa-carronero.js
qa-calibration.js
qa-volley.js
qa-roots.js
qa-edge.js
qa-antibodies.js
qa-replay-patterns.js
qa-replay.js
qa-relee.js
qa-abyss.js
qa-boss-economy.js
```

Ejecucion individual:

```powershell
node tools/qa-vigia.js
node tools/qa-colmena.js
node tools/qa-taladro.js
node tools/qa-espiral.js
node tools/qa-carronero.js
```

No todas pasan hoy. Un fallo nuevo debe devolver exit != 0; un falso verde es peor que un fallo.

---

## 12. Documentos: cuales sirven y cuales no

### 12.1 Utiles

| Documento | Para que |
|---|---|
| `docs/expediente/03_hallazgos_B01_B28.md` | Deudas y parametros muertos con evidencia |
| `docs/expediente/04_jefes.md` | Catalogo actual de los 10 Nodos |
| `docs/expediente/05_enemigos_director.md` | Enemigos invocables, Amenaza, zona negada |
| `docs/CALIBRACION_DANMAKU.md` | Ocupacion de balas y regla de legibilidad |
| `docs/CORE_BOSSES_PATTERN_AUDIT.md` | Intencion de VIGIA/COLMENA/TALADRO; es Etapa A, no estado final |
| `docs/CARRONERO_DESIGN_AUDIT.md` | Auditoria de CARRONERO (campo tractor, capacitor, descarga); hipotesis para prueba manual |
| `docs/PROJECT_WIDE_AUDIT.md` | Lista B-01 a B-19; redundante con el expediente |

### 12.2 Usar con advertencia

| Documento | Problema |
|---|---|
| `docs/PLAN_REBALANCE_Y_DIFICULTADES.md` | Es un plan; algunos valores ya estan obsoletos (CERO x2.50 vs x3.00 real) |
| `docs/ESPIRAL_DESIGN_AUDIT.md` | Diagnostico, no implementacion actual |
| `docs/ESPIRAL_PLAYTEST_REDESIGN.md` | Diagnostico de playtest; las mecanicas que propone no estan en el arbol |
| `docs/CARRONERO_IMPLEMENTATION_REPORT.md` | Implementacion cerrada, prueba manual pendiente |

### 12.3 No usar como estado actual

- `docs/ESPIRAL_IMPLEMENTATION_REPORT.md`
- `docs/ESPIRAL_COSTURA_IMPLEMENTATION_REPORT.md`
- `docs/ESPIRAL_CORREDOR_12_5.md`

Describen `spiralCorridor`, `corridorWouldContain`, `initCorridor/updateCorridor`, `spiral_shear` y una costura que **no existen en `js/`**. Si se usan como verdad, el diseno va a asumir mecanicas fantasma.

Tampoco uses como estado actual:

- `docs/ESTADO_ACTUAL.md`
- `docs/CONTEXTO_CLAUDE_2026-11-05.md`
- `docs/VISION_RETOMA.md`
- `docs/SESIONES.md`
- `docs/REGLAS_OBSOLETAS.md`

Contienen estados viejos o contradictorios (`check-all 4/4`, CERO x2.50, "Etapa B no comenzada", etc.).

---

## 13. Lo que NO se debe hacer

- No crear jefes, Nodos, dificultades, skins ni logros nuevos.
- No cambiar el canon ni el lore para justificar un ataque.
- No tocar `dist/`, `proyecto/` ni `_archivo/`.
- No renombrar claves de guardado sin migracion.
- No hacer refactors grandes ni renombrar funciones existentes.
- No "arreglar" los 3 fallos de `check-all` si el paso no lo pide.
- No asumir que un parametro de config tiene efecto: verifica la lectura en `js/`.
- No cerrar los tres carriles ni tapar el ultimo corredor.
- No disenar ataques que dependan de `diff.bullet` si el tipo no usa `bulletSpeed`.
- No usar tildes ni simbolos en textos visibles del juego.
- No commitear los HTML generados de `dist/` salvo que el paso lo pida.

---

## 14. Mapa rapido de funciones

| Funcion | Linea | Rol |
|---|---:|---|
| `fireBlink` | 68 | Aviso de parpadeo |
| `fireBlinkFan` | 76 | Abanico del parpadeo |
| `fireCurvaCerrada` | 91 | Cierra la curva de ESPIRAL |
| `firePredict` | 98 | Aviso de lectura de ORACULO |
| `firePredictVolley` | 106 | Salva predictiva |
| `replaySpecFor` | 136 | Replay de ataques |
| `applyBait` | 167 | Invierte lado con senuelo |
| `armArchivo` | 229 | Prepara Archivo Vivo |
| `fireArchivo` | 255 | Reimprime vuelo |
| `fireSpiral` | 972 | Espiral discreta |
| `emitSpiral` | 989 | Espiral continua |
| `fireAimed` | 915 | Disparo dirigido |
| `fireRing` | 946 | Anillo |
| `fireHoming` | 1002 | Perseguidor |
| `fireBeam` | 1042 | Haz |
| `fireSignal` | 1063 | Senal de opciones |
| `fireFan` | 1084 | Abanico |
| `fireLaneChoreography` | 1104 | Cierre de carriles |
| `updateSilenceLanes` | 1143 | SILENCIO N10 |
| `spawnMinions` | 1168 | Invocacion |
| `startDrain` | 1266 | Campo tractor |
| `fireMissiles` | 1274 | Misiles rectos |
| `executeAttack` | 1336 | Dispatcher |
| `fireCalibration` | 1449 | Calibracion |
| `fireCysts` | 1501 | Quistes |
| `fireSlag` | 1522 | Escoria |
| `fireReverseSpiral` | 1543 | Nudo inverso |
| `fireScentMark` | 1553 | Marca de olor |
| `firePlateWall` | 1571 | Muro de placas |
| `fireRoots` | 1599 | Raices |
| `firePunishVolley` | 1650 | Rafaga |
| `fireTentacleClose` | 1717 | Tentaculos |
| `fireEdgeSweep` | 1731 | Barrido de borde |
| `fireSignature` | 1762 | Firmas |
| `updateBoss` | 1819 | Bucle del jefe |
| `setupPhase` | 679 | Seleccion de fase |
| `advancePhase` | 716 | Cambio de fase |
| `spawnBoss` | 550 | Creacion del jefe |

---

## 15. Cierre

Este brief se genero el 2026-12-03 sobre el arbol de trabajo con 7 archivos modificados sin commit. No se modifico ningun archivo existente: solo se creo este documento en `docs/expediente/`.

Si el repo cambia, vuelve a verificar las lineas y, sobre todo, vuelve a comprobar que los parametros que vas a usar tienen lector real en `js/bosses.js` o `js/entities.js`.
