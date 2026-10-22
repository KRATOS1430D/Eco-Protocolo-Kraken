/* CALIBRACION DEL DANMAKU.
   Mide cuanta pantalla ocupa cada patron de ataque, en vez de estimarlo a ojo.
   Se ejecuta dentro del juego: NK.calibrar() devuelve la tabla.

   Las metricas:
     pico       = maxima densidad (balas por celda de 32 px) en el peor momento
     cobertura  = % de la pantalla con alguna bala en el peor momento
     hueco      = el corredor libre mas estrecho que da el patron (abajo, donde
                  esta el piloto). Es la medida de la dificultad real.
     denso      = segundos que el patron mantiene mas de 2 balas por celda
     ttK        = segundos que tarda el piloto en matarlo con su cadencia

   La regla del proyecto: la dificultad es ocupacion de espacio, no vida. */

(function () {
  const CELDA = 32;

  function medirPatron(spec, def, segundos) {
    const st = NK.state;
    NK.director.startRun({ runMode: 'campana' });
    st.nodeIndex = (def.id || 1) - 1;
    NK.bosses.spawn();
    const boss = st.boss;
    boss.entering = false;
    boss.y = boss.baseY;
    boss.x = st.W / 2;
    // el patron se repite solo durante la medicion
    boss.attacks = [spec];
    boss.timers = [0.2];
    boss.attackInterval = 0.2;

    const cols = Math.ceil(st.viewW / CELDA);
    const rows = Math.ceil(st.viewH / CELDA);
    const grid = new Int32Array(cols * rows);
    let pico = 0, cobertura = 0, hueco = 1e9, denso = 0, disparadas = 0;
    let primerMarco = null, cuadros = 0;
    const frames = Math.round(segundos * 60);

    for (let i = 0; i < frames; i++) {
      NK.director.update(1 / 60);
      if (!st.boss) break;
      // el patron se mantiene vivo
      if (st.boss.attacks.length === 0) { st.boss.attacks = [spec]; st.boss.timers = [0.2]; }
      grid.fill(0);
      let enPantalla = 0;
      for (const b of st.enemyBullets) {
        disparadas++;
        const c = Math.floor((b.x - (st.camX || 0)) / CELDA);
        const r = Math.floor(b.y / CELDA);
        if (c >= 0 && c < cols && r >= 0 && r < rows) { grid[r * cols + c]++; enPantalla++; }
      }
      let ocupadas = 0, celdaPico = 0;
      for (let k = 0; k < grid.length; k++) {
        if (grid[k] > 0) ocupadas++;
        if (grid[k] > celdaPico) celdaPico = grid[k];
      }
      if (celdaPico > pico) pico = celdaPico;
      const pct = Math.round((ocupadas / grid.length) * 100);
      if (pct > cobertura) cobertura = pct;
      if (celdaPico >= 2) denso += 1 / 60;
      // el corredor: la mayor serie libre de la franja baja, la del piloto
      const filaBaja = Math.floor(rows * 0.66);
      let mejorFila = 0;
      for (let r = filaBaja; r < rows; r++) {
        let libres = 0, maxLibres = 0;
        for (let c = 0; c < cols; c++) {
          if (grid[r * cols + c] === 0) { libres++; if (libres > maxLibres) maxLibres = libres; }
          else libres = 0;
        }
        if (maxLibres > mejorFila) mejorFila = maxLibres;
      }
      const anchoHueco = mejorFila * CELDA;
      if (anchoHueco < hueco) hueco = anchoHueco;
      if (i === 0) { primerMarco = { mejorFila, filas: rows, cols, viewH: st.viewH }; }
      cuadros++;
      // el piloto se mantiene quieto en el centro: el patron debe existir
      st.player.x = st.W / 2;
      st.player.y = st.H - 140;
    }

    return {
      jefe: def.name,
      tipo: spec.type,
      pico: pico,
      cobertura: cobertura,
      hueco: hueco === 1e9 ? 0 : hueco,
      denso: Math.round(denso * 10) / 10,
      balas: disparadas,
      cuadros: cuadros,
      primerMarco: primerMarco,
    };
  }

  function cadenciaPiloto() {
    // el promedio de las seis naves: dos disparos por rafaga
    let dps = 0, n = 0;
    for (const key of NK.SHIP_ORDER) {
      const s = NK.SHIPS[key];
      dps += (s.damage * 2) / s.fire;
      n++;
    }
    return dps / n;
  }

  function calibrar(opciones) {
    const opts = opciones || {};
    const segundos = opts.segundos || 7;
    const filas = [];
    const ids = opts.jefes || NK.BOSSES.map((b) => b.id);
    for (const id of ids) {
      const def = NK.BOSSES.find((b) => b.id === id);
      if (!def) continue;
      const fases = def.attacks || [];
      for (const fase of fases) {
        for (const spec of fase) {
          if (opts.solo && opts.solo !== spec.type) continue;
          try {
            const r = medirPatron(spec, def, segundos);
            r.fase = filas.filter((f) => f.jefe === def.name).length + 1;
            filas.push(r);
          } catch (e) {
            filas.push({ jefe: def.name, tipo: spec.type, error: String(e && e.message) });
          }
        }
      }
    }
    const dps = cadenciaPiloto();
    for (const f of filas) {
      if (f.error) continue;
      const def = NK.BOSSES.find((b) => b.name === f.jefe);
      const hp = def ? Math.round(def.hp * 1.4 * NK.DIFFICULTIES.contencion.bossHp) : 0;
      f.ttk = Math.round((hp / dps) * 10) / 10;
      f.vida = hp;
    }
    return { filas: filas, dpsPiloto: Math.round(dps) };
  }

  NK.calibrar = calibrar;
  NK.utils.calibrar = calibrar;
  return 'calibracion lista: NK.calibrar()';
})();
