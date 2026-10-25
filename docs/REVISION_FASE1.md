# Revision de la Fase 1 - Lectura cruzada

Este documento es la lista de control para revisar el trabajo del builder antes de mergearlo a la carpeta principal.

## 1. Alcance esperado

Archivos que el builder puede tocar:

- `js/config.js`
- `js/core.js`
- `js/director.js`
- `js/bosses.js`
- `js/entities.js`
- `js/interface.js`
- `tools/qa-campaign.html`
- `docs/QA_REPORT.md`
- `Eco_Protocolo_Kraken.html` (regenerado)
- `proyecto/` (sincronizado)

Archivos que **no** debe tocar:

- sprites, atlas, `assets/`
- `legacy/`, `nuevos_sprites/`
- `.git`
- `docs/ROADMAP_V3_1.md`, `docs/PHASE1_LECTURA_CRUZADA.md` (salvo que el builder agregue una nota de implementacion)
- balance fuera de la fase

## 2. Revision de codigo

### Configuracion

- [ ] `NK.COUNTERMEASURES` existe con costes 100 / 150 / 80.
- [ ] `readsPlayer: true` en Contencion, Cerco y Cero.
- [ ] `NK.RESCUE_COST` sigue en 160.
- [ ] `NK.DIFFICULTIES.cero.score` sigue en 3.00.
- [ ] No se reutilizo `state.purgeReady`.

### Guardado

- [ ] `defaultSave().version === 9`.
- [ ] `countermeasures: { bait: false, blindNode: null }` existe.
- [ ] `load()` valida y fusiona `countermeasures` sin romper v8.
- [ ] `registerDeath` guarda `habit`, `habitRun`, `focusTime`.
- [ ] `registerWitnessLog` guarda `habitRun` y conserva `cause`.
- [ ] `readingProfile(nodeKey)` devuelve datos correctos y `null` para claves invalidas.
- [ ] `buyCountermeasure` descuenta chatarra, persiste y bloquea en Cero.
- [ ] `purgeDeathRecord` elimina solo el registro del Nodo.
- [ ] `consumeCountermeasures('cero')` no borra lo guardado.
- [ ] Round-trip de guardado.

### Director

- [ ] `resetRun` inicializa `state.countermeasures` y `state.focusTime`.
- [ ] `startRun` consume contramedidas solo fuera de Cero.
- [ ] `state.focusTime` acumula solo mientras `state.focus` esta activo.
- [ ] El payload de muerte incluye `habit`, `habitRun`, `focusTime`.
- [ ] No se consumen contramedidas al iniciar Cero.

### Jefes

- [ ] `armDeathReplay` usa el registro real y no crea relectura si no hay registro.
- [ ] `purge` elimina la relectura de apertura y la del ultimo tramo.
- [ ] `bait` espeja `beam` con `atX`, `aimed` y `homing`.
- [ ] `bait` no se consume si el ataque no tiene lado.
- [ ] `blind` desactiva el habito, pero no la relectura de muerte.
- [ ] `blind` se consume una sola vez.
- [ ] El homing espejado apunta a `state.W - player.x`.
- [ ] No se cambio dano, vida ni velocidad de jefes.

### Interfaz

- [ ] Taller muestra seccion de contramedidas.
- [ ] En Cero se muestra bloqueo y no hay botones de compra.
- [ ] Purga lista solo Nodos con registro.
- [ ] Senuelo muestra estado preparado y no permite duplicados.
- [ ] Ruido permite elegir Nodo y muestra el Nodo preparado.
- [ ] Archivo muestra perfil de lectura por Nodo.
- [ ] El registro forense usa `entry.cause`, no `entry.attack`.
- [ ] Los textos no rompen el layout ni introducen HTML sin escapar.
- [ ] No se agrego CSS innecesario.

## 3. QA

- [ ] Los 19 checks originales siguen pasando.
- [ ] Hay checks nuevos para perfil, purga, senuelo, ruido, Cero, migracion y round-trip.
- [ ] Resultado final: `0 fallos - 0 avisos`.
- [ ] No hay aleatoriedad sin semilla.
- [ ] `localStorage` se restaura al final.
- [ ] El test de migracion v8 -> v9 conserva registros, muestras y records.

## 4. Build y sync

- [ ] `node --check` limpio en todos los JS tocados.
- [ ] `Eco_Protocolo_Kraken.html` regenerado.
- [ ] `Eco_Protocolo_Kraken.html` contiene `NK.RESCUE_COST = 160` y `score: 3.00`.
- [ ] `proyecto/js/` coincide con `js/`.
- [ ] `proyecto/index.html` coincide con `index.html`.
- [ ] El standalone carga sin errores distintos del favicon 404.

## 5. Casos borde

- [ ] Morir sin registro no genera relectura.
- [ ] Comprar purga sin registro falla.
- [ ] Comprar contramedida sin chatarra falla.
- [ ] Comprar en Cero falla.
- [ ] Iniciar Cero no consume senuelo ni ruido.
- [ ] El senuelo comprado sobrevive a una muerte con rescate si no se uso.
- [ ] El ruido de un Nodo no afecta a otro.
- [ ] El perfil no muestra datos de un Nodo sin registro.
- [ ] Los records y el rescate no cambian.

## 6. Pruebas manuales sugeridas

1. **Perfil de lectura**
   - Jugar en Contencion, morir contra un jefe y volver al menu.
   - Abrir Archivo y comprobar que el Nodo muestra causa, sesgo, FOCO, relectura y estado de muestra.
   - Repetir en Cero: el perfil debe verse igual, pero sin contramedidas.

2. **Purga**
   - Con chatarra suficiente, comprar purga para el Nodo donde moriste.
   - Verificar que desaparece el registro y que el jefe ya no abre con ese patron.
   - Intentar comprar purga sin registro: debe fallar.

3. **Senuelo**
   - Comprar senuelo, iniciar una incursion en Contencion y llegar al jefe con registro.
   - Verificar que la relectura sale hacia el lado contrario y que el senuelo queda consumido.
   - Repetir en Cero: el senuelo no debe consumirse ni aparecer disponible.

4. **Ruido**
   - Preparar ruido para un Nodo concreto.
   - Llegar a ese jefe y comprobar que no se activa el disparo de habito.
   - Verificar que la relectura de muerte sigue ocurriendo si hay registro.

5. **Cero**
   - Abrir el Taller con Cero seleccionado: no debe haber botones de compra.
   - Iniciar Cero con un senuelo guardado: no debe consumirse.
   - Comprobar que el rescate sigue costando 160 y que Cero no lo ofrece.

6. **Guardado**
   - Recargar la pagina y verificar que las contramedidas compradas y los registros persisten.
   - Probar con un guardado viejo (v8): no debe perderse nada.

## 7. Protocolo de merge

1. Comparar la copia contra la carpeta principal:
   `powershell -NoProfile -ExecutionPolicy Bypass -File tools/diff-fase1.ps1`
2. Revisar el diff archivo por archivo.
3. Copiar solo los archivos aprobados de la copia a la carpeta principal.
4. No copiar `.git`, sprites ni archivos fuera del alcance.
5. Ejecutar QA en la carpeta principal.
6. Regenerar el standalone y sincronizar `proyecto/`.
7. Actualizar `docs/QA_REPORT.md` con el resultado final.
8. Mantener la copia como respaldo hasta confirmar que todo funciona.

## 7. Rollback

- Archivos trackeados: `git checkout -- <archivo>`.
- Archivos nuevos: eliminar solo los que haya creado la fase.
- La copia de trabajo queda intacta como referencia.
