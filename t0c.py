import io, sys
p='js/bosses.js'
s=io.open(p,encoding='utf-8',newline='').read()
old = """      if (best >= 0 && boss.attackGap <= 0) {
        const spec = boss.attacks[best];
        boss.timers[best] = (spec.interval || 2) * BOSS_INTERVAL_SCALE;
        boss.tellSpec = spec;"""
new = """      if (best >= 0 && boss.attackGap <= 0) {
        const spec = boss.attacks[best];
        boss.timers[best] = (spec.interval || 2) * BOSS_INTERVAL_SCALE;
        // Ocupacion: los demas patrones quedan listos casi enseguida, de modo
        // que no exista un hueco muerto donde el jugador se pueda quedar.
        for (let i = 0; i < boss.timers.length; i++) {
          if (i !== best) boss.timers[i] = Math.min(boss.timers[i], BOSS_REPRESSURE);
        }
        boss.tellSpec = spec;"""
if s.count(old)!=1:
    print('NO-UNICO(%d)'%s.count(old)); sys.exit(1)
s=s.replace(old,new,1)
old2 = """  // Multiplicador global de intervalo: los organos responden mas a menudo.
  const BOSS_INTERVAL_SCALE = 0.88;"""
new2 = """  // Multiplicador global de intervalo: los organos responden mas a menudo.
  const BOSS_INTERVAL_SCALE = 0.88;
  // Presion de ocupacion: tras un ataque, el siguiente esta casi listo.
  const BOSS_REPRESSURE = 0.9;"""
if s.count(old2)!=1:
    print('NO-UNICO2(%d)'%s.count(old2)); sys.exit(1)
s=s.replace(old2,new2,1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK bosses: ocupacion')
