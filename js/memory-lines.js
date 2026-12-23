/* Lineas reactivas breves; ABISMO es una tabla independiente sin herencia. */
(function (NK) {
  'use strict';
  const BASE = {
    eye: { death_streak: 'Tu pulso se repite. Ajustaré la lente.', rematch_same_ship: 'La misma nave vuelve al registro.', first_rematch_after_win: 'Ya conoces el cierre. La cámara también.', contract_risk: 'Contrato activo. Riesgo anotado.', abyss_after_base_win: '—' },
    hive: { death_streak: 'La geometría guardó tu caída.', rematch_same_ship: 'Misma nave; mismo ángulo de entrada.', first_rematch_after_win: 'La celda que venciste ya está sellada.', contract_risk: 'Contrato activo. La malla recalcula.', abyss_after_base_win: '—' },
    drill: { death_streak: 'Dos impactos. El eje corrigió su giro.', rematch_same_ship: 'Repites nave. Recalibro la punta.', first_rematch_after_win: 'El taladro conserva la marca anterior.', contract_risk: 'Contrato activo. Carriles en presión.', abyss_after_base_win: '—' },
    spiral: { death_streak: 'Tu caída quedó en la costura.', rematch_same_ship: 'La misma nave vuelve al vórtice.', first_rematch_after_win: 'La salida que abriste ya se cerró.', contract_risk: 'Contrato activo. Giro restringido.', abyss_after_base_win: '—' },
    scavenger: { death_streak: 'Recogí dos rastros de tu casco.', rematch_same_ship: 'Otra vez esa nave. Ya conozco su silueta.', first_rematch_after_win: 'La chatarra recuerda tu victoria.', contract_risk: 'Contrato activo. Rastro expuesto.', abyss_after_base_win: '—' },
    twin: { death_streak: 'Ambos ecos registraron tu caída.', rematch_same_ship: 'La misma nave; dos blancos la esperan.', first_rematch_after_win: 'Venciste a un par. El registro persiste.', contract_risk: 'Contrato activo. Sincronía alterada.', abyss_after_base_win: '—' },
    forge: { death_streak: 'Dos caídas. Los carriles ya encajan.', rematch_same_ship: 'Misma nave ante la línea de corte.', first_rematch_after_win: 'La forja retuvo tu antigua ruta.', contract_risk: 'Contrato activo. Carril bajo carga.', abyss_after_base_win: '—' },
    hound: { death_streak: 'El monolito fijó tu trayectoria.', rematch_same_ship: 'La misma nave vuelve a las tres torretas.', first_rematch_after_win: 'El basalto conserva tu victoria.', contract_risk: 'Contrato activo. Tres bocas en guardia.', abyss_after_base_win: '—' },
    oracle: { death_streak: 'Dos finales; el cálculo converge.', rematch_same_ship: 'Misma nave. La predicción se estrecha.', first_rematch_after_win: 'Tu victoria ya forma parte del cálculo.', contract_risk: 'Contrato activo. Probabilidad revisada.', abyss_after_base_win: '—' },
    leviathan: { death_streak: 'Dos señales apagadas. Defensa terminal estable.', rematch_same_ship: 'Misma nave ante la defensa terminal.', first_rematch_after_win: 'Sobreviviste a esta defensa. Lo anoté.', contract_risk: 'Contrato activo. El terminal responde.', abyss_after_base_win: '—' },
  };
  const ABISMO = {
    eye: { death_streak: 'Dos veces al rojo. Te voy a quebrar.', rematch_same_ship: 'Esa nave vuelve; la obsidiana la reclama.', first_rematch_after_win: 'Tu triunfo arde. Lo apagaré.', contract_risk: 'Contrato: una grieta carmesí.', abyss_after_base_win: 'La lente carmesí devora tu victoria pasada.' },
    hive: { death_streak: 'La colmena abre sus vértices de obsidiana.', rematch_same_ship: 'Mismo casco. La celda se cierra.', first_rematch_after_win: 'La malla carmesí viene por tu corona.', contract_risk: 'Contrato: cada vértice sangra.', abyss_after_base_win: 'Tu victoria normal se astilla en la malla roja.' },
    drill: { death_streak: 'El eje carmesí perforará tu última salida.', rematch_same_ship: 'Regresas en ese casco. Voy de frente.', first_rematch_after_win: 'Ganaste una vez; ahora te atravieso.', contract_risk: 'Contrato: carriles al rojo vivo.', abyss_after_base_win: 'La obsidiana cubre el eje que ya venciste.' },
    spiral: { death_streak: 'El vórtice rojo cerrará sobre ti.', rematch_same_ship: 'Misma nave. Ninguna costura segura.', first_rematch_after_win: 'Tu triunfo será el centro del giro.', contract_risk: 'Contrato: la espiral no dará tregua.', abyss_after_base_win: 'Tu victoria se hunde bajo la espiral carmesí.' },
    scavenger: { death_streak: 'Tu rastro arde; lo convertiré en cebo.', rematch_same_ship: 'Ese casco vuelve a mi campo de restos.', first_rematch_after_win: 'La chatarra roja exige otra caída.', contract_risk: 'Contrato: presa marcada en carmesí.', abyss_after_base_win: 'La obsidiana saquea hasta tu victoria.' },
    twin: { death_streak: 'Dos bocas carmesíes pronuncian tu final.', rematch_same_ship: 'Mismo casco. Ambos te han elegido.', first_rematch_after_win: 'Venciste al par; el par vuelve furioso.', contract_risk: 'Contrato: sincronía de sangre.', abyss_after_base_win: 'Tu victoria se parte entre dos filos rojos.' },
    forge: { death_streak: 'La forja funde tus rutas en obsidiana.', rematch_same_ship: 'Misma nave bajo el carril escarlata.', first_rematch_after_win: 'El carril que venciste vuelve a arder.', contract_risk: 'Contrato: hornos al máximo.', abyss_after_base_win: 'La forja ennegrece tu victoria anterior.' },
    hound: { death_streak: 'Las tres torretas cargan obsidiana.', rematch_same_ship: 'Mismo casco. Tres bocas, un blanco.', first_rematch_after_win: 'Tu triunfo alimenta el fuego carmesí.', contract_risk: 'Contrato: el monolito ya te apunta.', abyss_after_base_win: 'El basalto rojo viene a borrar tu victoria.' },
    oracle: { death_streak: 'Dos muertes bastan. Tu futuro sangra.', rematch_same_ship: 'Mismo casco; ya vi cómo romperlo.', first_rematch_after_win: 'La profecía cambia: vas a caer.', contract_risk: 'Contrato: destino bajo presión.', abyss_after_base_win: 'La visión carmesí consume tu victoria pasada.' },
    leviathan: { death_streak: 'La defensa terminal no tendrá piedad.', rematch_same_ship: 'Ese casco regresa al umbral final.', first_rematch_after_win: 'Sobreviviste una vez. No habrá otra.', contract_risk: 'Contrato: el terminal te tiene en rojo.', abyss_after_base_win: 'La obsidiana del LEVIATÁN borra tu victoria.' },
  };
  const TRIGGERS = ['death_streak', 'rematch_same_ship', 'first_rematch_after_win', 'contract_risk', 'abyss_after_base_win'];
  function pickMemoryLine(bossShape, ctx) {
    const context = ctx || {};
    const mode = context.mode === 'maximo' ? 'abismo' : 'base';
    const history = context.history || (NK.bossMemory && NK.bossMemory.get(bossShape));
    if (!history) return null;
    const hasHistory = ['wins', 'deaths', 'abyssWins', 'abyssDeaths'].some((key) => (Number(history[key]) || 0) > 0);
    if (!hasHistory) return null;
    let trigger = null;
    if ((Number(history.deathStreak) || 0) >= 2) trigger = 'death_streak';
    else if (history.lastResult === 'death' && history.lastShip && history.lastShip === context.ship) trigger = 'rematch_same_ship';
    else if (mode === 'abismo' && (Number(history.wins) || 0) > 0 && !(Number(history.abyssWins) || 0)) trigger = 'abyss_after_base_win';
    else if ((Number(history.wins) || 0) > 0 && history.lastResult === 'win' && history.lastMode !== mode) trigger = 'first_rematch_after_win';
    else if ((Number(history.wins) || 0) > 0 && history.lastResult === 'win') trigger = 'first_rematch_after_win';
    else if (context.contractRisk) trigger = 'contract_risk';
    if (!trigger || TRIGGERS.indexOf(trigger) < 0) return null;
    const table = mode === 'abismo' ? ABISMO : BASE;
    const lines = table[bossShape];
    if (!lines || !Object.prototype.hasOwnProperty.call(lines, trigger)) return null;
    return { trigger, mode, text: lines[trigger] };
  }
  NK.memoryLines = { pickMemoryLine, tables: { base: BASE, abismo: ABISMO } };
})(window.NK = window.NK || {});
