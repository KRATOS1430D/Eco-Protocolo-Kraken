# Fase 2 - Rutas con anatomia: contrato de Incubacion

Estado: contrato de implementacion para una sola familia. No es canon nuevo; es una extension de la Fase 2 del roadmap.

Objetivo: que la ruta de presion `incubator` deje una consecuencia visible y jugable en el Nodo siguiente: un **saco de huevos** en la arena. El jugador puede destruirlo para obtener chatarra o ignorarlo y dejar que eclosione un add. La eleccion debe sentirse como atravesar un organo, no como elegir un buff.

## Alcance cerrado

- Solo la familia **Incubacion**, solo la ruta `incubator` de la bifurcacion del Nodo 2.
- No implementar Mantenimiento ni Tunel optico en esta fase.
- No agregar jefes, naves, armas, finales ni sistemas de guardado nuevos.
- No cambiar el balance de rutas, jefes, Cero, rescate o contramedidas.
- No crear sprites nuevos. Usar el sprite existente de `ootheca` y dibujar el estado especial por codigo.
- No tocar `assets/sprites`, `nuevos_sprites`, `legacy`, `.git`, `proyecto/` a mano ni el HTML autonomo a mano.

## Estado actual que hay que reutilizar

- `js/director.js`
  - `routeGate(nodeId)` define la bifurcacion del Nodo 2: `risk.key = 'incubator'`, `risk.name = 'Nervio incubador'`, `targetNode = 3`.
  - `chooseRoute(key)` crea `state.activeRoute = { key, targetNode, spawnMultiplier, bulletMultiplier }`, paga la recompensa de ruta y vuelve a `state.mode = 'playing'`.
  - `onBossDefeated(def)` limpia `activeRoute` cuando `targetNode <= def.id`.
  - `startRun` inicializa el estado de la incursion; `playerDied` termina la incursion.
  - `update(dt)` solo corre en `state.mode === 'playing'`; la pausa ya detiene el juego.
- `js/entities.js`
  - `spawnEnemy(type, options)` crea enemigos en `state.enemies`; `ootheca` ya existe y usa el sprite de ooteca.
  - `updateEnemies(dt)` actualiza enemigos y la ooteca normal libera grunts cada 4.4-5.2 s.
  - `damageEnemy` / `killEnemy` resuelven dano, muerte, chatarra y drops.
  - `spawnPowerup`, `applyPowerup`, `popText`, `burst` estan disponibles.
  - `NK.entities` exporta las funciones publicas; agregar ahi solo lo que el director o QA necesiten.
- `js/interface.js`
  - `drawEnemy` dibuja `ootheca` con el atlas existente y su barra/indicadores.
  - `showToast`, `showBanner`, `updateThreat` estan disponibles.
- `js/config.js`
  - Agregar una sola tabla de configuracion para la anatomia, por ejemplo `NK.ROUTE_ANATOMY`.

## Modelo de datos

Agregar en `js/config.js`:

```js
NK.ROUTE_ANATOMY = {
  incubator: {
    key: 'incubator',
    label: 'SACO DE HUEVOS',
    hp: 120,
    timer: 20,
    rewardScrap: 80,
    addType: 'tank',
    addElite: false,
    xFactor: 0.18,
    yFactor: 0.32,
    radius: 26,
  },
};
```

El objeto vive en `state.anatomy` mientras dura la consecuencia de la ruta:

```js
state.anatomy = {
  key: 'incubator',
  resolved: false,
  x: 0,
  y: 0,
  timer: 20,
  maxTimer: 20,
  enemyUid: null,
};
```

El enemigo del saco puede seguir siendo un `ootheca` normal con campos extra:

- `routeSac = true`
- `routeKey = 'incubator'`
- `maxFire = timer`
- `fire = timer`
- `noContact = true`
- `rewardScrap = 80`
- `resolved = false`

No crear un array paralelo de enemigos si alcanza con `state.enemies`. `state.anatomy` es solo el registro de la consecuencia para QA y para limpiar.

## Integracion

### 1. Elegir la ruta

En `chooseRoute(key)`, despues de `state.mode = 'playing'` y antes del toast final:

- Si `pick.key === 'incubator'` y `NK.ROUTE_ANATOMY.incubator` existe, llamar a `spawnRouteAnatomy('incubator')`.
- `spawnRouteAnatomy` debe crear el enemigo `ootheca` con `NK.entities.spawnEnemy('ootheca', { x, y })`.
- Posicion: `x = state.camX + state.viewW * cfg.xFactor`, `y = state.H * cfg.yFactor`. Ajustar con `U.clamp` para que quede dentro de la vista actual y fuera de la zona segura inferior. No usar `state.W * cfg.xFactor`: la camara solo encuadra una parte del mundo y el saco puede nacer recortado en el borde izquierdo.
- Configurar el enemigo: HP/maxHP = `cfg.hp`, `r = cfg.radius`, `targetY = y`, `y = y`, `vy = 0`, `linger = 0`, `fire = cfg.timer`, `maxFire = cfg.timer`, `routeSac = true`, `routeKey = cfg.key`, `noContact = true`, `rewardScrap = cfg.rewardScrap`.
- Guardar `state.anatomy` con `enemyUid = sac.uid`, `timer`, `maxTimer`, `resolved: false`, `x`, `y`.
- Mostrar un aviso legible: banner o toast `RUTA DE INCUBACION - SACO DE HUEVOS EN LA ARENA`. No usar texto que prometa un drop que no existe.

### 2. Temporizador y eclosion

En `updateEnemies(dt)`, para enemigos con `routeSac`:

- Avanzar el temporizador con `sdt` (el mismo delta escalado que ya usa el update) solo cuando el update corre; la pausa no debe consumir tiempo.
- Actualizar `state.anatomy.timer` para que la UI y el QA puedan leerlo.
- No aplicar el comportamiento normal de `ootheca` (no liberar grunts cada 5 s). El saco tiene un unico desenlace: destruirlo o eclosionar.
- Al llegar a 0:
  - Quitar el saco de `state.enemies`.
  - Crear el add con `NK.entities.spawnEnemy(cfg.addType, { x: sac.x, y: sac.y, elite: cfg.addElite })`.
  - Si el tipo elegido sobrescribe `y` (por ejemplo `tank`), corregir `add.y = sac.y`, `add.vy = 20`, `add.targetY = sac.y` para que aparezca en el saco y no caiga desde arriba.
  - Marcar `state.anatomy.resolved = true`.
  - Mostrar `EL SACO ECLOSIONO - ENJAMBRE IMPRESO` y un toast con el tipo de add.
  - `burst` y `popText` en la posicion del saco.
  - No dejar el add como jefe ni bloquear el avance del Nodo: es un enemigo normal, killable y limpiable al terminar el Nodo.

### 3. Destruir el saco

En `damageEnemy` / `killEnemy`:

- Si `enemy.routeSac`, no ejecutar el drop normal de powerup para evitar doble recompensa.
- Entregar `cfg.rewardScrap` una sola vez con `NK.director.addScrapRun(cfg.rewardScrap)` (o el helper que use el proyecto para chatarra de incursion).
- Marcar `state.anatomy.resolved = true` y `enemy.resolved = true` antes de cualquier efecto.
- Mostrar `SACO DESTRUIDO - 80 CHATARRA` y `popText`/`burst`.
- Si el saco ya estaba resuelto, no volver a pagar aunque llegue otro dano en el mismo frame.

### 4. Limpieza

- `startRun`: `state.anatomy = null`.
- `onBossDefeated`: quitar de `state.enemies` cualquier `routeSac` que quede, poner `state.anatomy = null`; no tocar enemigos normales que el juego ya limpia.
- `playerDied`: `state.anatomy = null`; el add normal puede quedar en la lista de enemigos hasta que el juego limpie la escena, pero no debe impedir el game over.
- Al cambiar de Nodo o al volver al menu, no debe quedar un saco huerfano.
- La ruta `incubator` no debe repetir el saco en Nodos posteriores: el `activeRoute` se limpia al vencer el Nodo 3.

### 5. Presentacion

- El saco usa el sprite existente de `ootheca`.
- Dibujar un anillo o pulso de color de riesgo (`#c66c68` o el color de la ruta) alrededor del saco para distinguirlo de una ooteca comun.
- Dibujar una barra de tiempo sobre el saco con el progreso `1 - fire / maxFire`, legible y sin tapar la barra de jefe.
- El saco no debe ser un obstaculo fisico: `noContact = true`; el jugador y los proyectiles enemigos lo atraviesan. Los proyectiles del jugador si le hacen dano.
- No tapar la zona segura inferior ni la barra de jefe.
- El aviso de recompensa debe ser visible antes de elegir la ruta: el contrato de la ruta ya dice `+120 chatarra + EMP`; agregar en el detalle de la ruta una frase corta sobre el saco, por ejemplo `Saco de huevos: destruirlo deja 80 de chatarra; ignorarlo eclosiona un add`. Modificar solo el texto de la ruta `incubator` en `routeGate(2)`, no el resto de rutas.

## Reglas de Cero

- Cero conserva sus reglas: una vida, sin rescate, sin mejoras, sin contramedidas.
- La ruta y el saco deben seguir existiendo y ser justos. No agregar una exencion especial que rompa la identidad de Cero.
- El add no debe ser un jefe ni una fuente de vida/escudo.
- Si el jugador ignora el saco y el add aparece, el Nodo debe poder terminar igual al derrotar al jefe.

## QA obligatorio

Agregar checks a `tools/qa-campaign.html` con nombres claros. Minimo:

1. `Ruta: incubator crea anatomia`:
   - simular `state.pendingRoute` del gate 2 y `chooseRoute('risk')`;
   - comprobar `state.activeRoute.key === 'incubator'`, `state.anatomy.key === 'incubator'`, y que exista un enemigo `routeSac` con HP/timer del contrato.
2. `Ruta: temporizador pausa y eclosiona`:
   - avanzar el update de enemigos con un delta controlado;
   - comprobar que el timer baja;
   - llevar el timer a 0 y comprobar que el saco desaparece, `state.anatomy.resolved === true` y aparece el add esperado;
   - no exigir una partida completa.
3. `Ruta: destruir saco paga una vez`:
   - aplicar dano hasta matar el saco;
   - comprobar que se suma exactamente `rewardScrap` una vez y que un segundo dano no vuelve a pagar.
4. `Ruta: limpieza al terminar Nodo`:
   - invocar el flujo de limpieza o `onBossDefeated` simulado;
   - comprobar que no quedan `routeSac` y `state.anatomy === null`.
5. `Ruta: Cero conserva la anatomia`:
   - iniciar en Cero, elegir la ruta, comprobar que el saco existe y que no se activan rescate/mejoras/contramedidas.

Los tests deben ser deterministas y no depender de timers reales. Si hace falta, exportar un helper de test en `NK.entities` o `NK.director` en lugar de esperar 20 segundos. No usar `setTimeout` largos en el harness.

## QA manual

- Iniciar una incursion en Contencion, llegar al gate 2 y elegir `Nervio incubador`.
- Verificar que el saco aparece en la arena, con anillo y barra de tiempo, sin tapar la zona segura.
- Destruirlo: comprobar el aviso y que la chatarra sube una sola vez.
- Repetir e ignorarlo 20 s: comprobar la eclosion y que el add se puede matar.
- Pausar durante el temporizador: el tiempo no debe avanzar.
- Repetir en Cero: el saco y el add deben ser jugables; no debe haber softlock.
- Comprobar que al vencer el Nodo 3 el saco/add se limpian y que el Nodo 4 no repite la anatomia.

## Criterios de aceptacion

- La eleccion de ruta deja una consecuencia visible en la arena.
- El saco tiene una decision clara: destruir por chatarra o ignorar y enfrentar el add.
- El temporizador se detiene con la pausa y no hay softlock.
- La recompensa se paga exactamente una vez.
- El saco no tapa balas, zona segura ni barra de jefe.
- Cero sigue siendo jugable y justo.
- Harness en 0 fallos y 0 avisos; `node --check` limpio; build y sync hechos.

## Archivos previstos

- `js/config.js`: `NK.ROUTE_ANATOMY`.
- `js/director.js`: spawn al elegir la ruta, limpieza, texto de la ruta.
- `js/entities.js`: estado del saco, timer, eclosion, recompensa, limpieza.
- `js/interface.js`: anillo/barra de tiempo y aviso visual.
- `tools/qa-campaign.html`: checks nuevos.
- `docs/QA_REPORT.md`: resultados de la fase.

No tocar `js/core.js` salvo que aparezca una necesidad real de guardado; esta fase no necesita persistir la anatomia entre incursiones.

## Protocolo de trabajo para el implementador

- Trabajar solo en la copia aislada indicada en el prompt.
- Leer este contrato completo antes de editar.
- Mantener nombres ASCII en archivos y APIs.
- No cambiar el canon ni el balance fuera de los valores de este contrato.
- No tocar sprites, `.git`, `nuevos_sprites`, `legacy` ni el HTML autonomo a mano.
- Ejecutar `node --check` sobre cada JS modificado.
- Ejecutar el harness QA y exigir 0 fallos y 0 avisos.
- Regenerar `Eco_Protocolo_Kraken.html` y sincronizar `proyecto/`.
- Actualizar `docs/QA_REPORT.md` con la fase, el modelo, el harness, los riesgos y el siguiente paso.
- Entregar un resumen final corto: archivos tocados, QA, build/sync, riesgos. No seguir con la Fase 3.
