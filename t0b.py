import io, sys
p='js/bosses.js'
s=io.open(p,encoding='utf-8',newline='').read()
ops=[
 # 1. calibracion determinista
 ("""    const fireIndices = new Set();
    while (fireIndices.size < Math.min(shots, count)) {
      fireIndices.add(Math.floor(Math.random() * count));
    }""",
  """    // Sin azar: el ciclo de vectores que dispara es fijo por jefe.
    const cycles = NK.CALIBRATION_CYCLES[boss.def.id];
    let fireIndices;
    if (cycles && cycles.length) {
      const cycle = cycles[boss.calibCycle % cycles.length];
      boss.calibCycle = (boss.calibCycle || 0) + 1;
      fireIndices = new Set(cycle.filter((index) => index < count));
      if (!fireIndices.size) fireIndices.add(0);
    } else {
      fireIndices = new Set();
      while (fireIndices.size < Math.min(shots, count)) {
        fireIndices.add(Math.floor(Math.random() * count));
      }
    }"""),
 # 2. el carril libre sigue una secuencia fija y no vuelve atras
 ("""    let safeLane = memory
      ? memory.lanes[memory.step++ % memory.lanes.length]
      : boss.lanePatternStep % 3;""",
  """    const laneSequence = NK.SAFE_LANE_SEQUENCES[boss.def.id];
    let safeLane = memory
      ? memory.lanes[memory.step++ % memory.lanes.length]
      : (laneSequence && laneSequence.length
        ? laneSequence[boss.lanePatternStep % laneSequence.length]
        : boss.lanePatternStep % 3);"""),
 # 3. los brazos de la espiral son fijos: la densidad no cambia bajo los pies
 ("""    let arms = Math.min(5, (spec.arms || 2) + Math.floor(Math.min(9, state.nodeIndex) / 4));
    if (boss.partBroken && (boss.def.id === 4 || boss.def.id === 10)) arms = Math.max(1, arms - 1);
    const speed = bulletSpeed(spec.speed || 175) * (speedScale || 1);""",
  """    // Brazos fijos por fase: la densidad no puede cambiar a mitad de combate.
    const arms = Math.max(1, Math.min(5, spec.arms || 2));
    const speed = bulletSpeed(spec.speed || 175) * (speedScale || 1);"""),
 # 4. el desvio por habito ocurre en un ataque fijo de cada tres, no en un instante aleatorio
 ("""    boss.habitTimer -= sdt;
    if (boss.habitTimer <= 0) {
      boss.habitTimer = 7 + Math.random() * 2;
      if (state.diff && state.diff.readsPlayer && (state.dodgeHabitRun || 0) >= 1.6) {
        boss.habitShot = true;
      }
    }""",
  """    // El habito se lee en un ataque fijo de cada tres: el momento es
    // aprendible, el lado es el que el piloto ya ha revelado.
    boss.habitCount = (boss.habitCount || 0) + 1;
    if (boss.habitCount % 3 === 0) {
      if (state.diff && state.diff.readsPlayer && (state.dodgeHabitRun || 0) >= 1.6) {
        boss.habitShot = true;
      }
    }"""),
]
for old,new in ops:
    if s.count(old)!=1:
        print('NO-UNICO(%d): %s'%(s.count(old),old[:56].replace(chr(10),' '))); sys.exit(1)
    s=s.replace(old,new,1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK bosses: determinismo')
