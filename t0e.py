import io, sys
p='js/entities.js'
s=io.open(p,encoding='utf-8',newline='').read()
old = """    if (pattern === 'vestigial') {
      // CAMARA VESTIGIAL: alterna dos ventanas."""
new = """    if (pattern === 'net') {
      // RED: anillo con hueco que se cierra en espiral, dos vueltas.
      const count = 16;
      const gapAngle = mini.t * 1.6;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + mini.t * .9;
        let diff = a - gapAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < .5) continue;
        make(mini.x, mini.y, a, speed * .78);
      }
    } else if (pattern === 'swarm') {
      // ENJAMBRE: espiral rapida con el hueco girando al reves.
      const count = 12;
      const gapAngle = -mini.t * 2.1;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + mini.t * 1.4;
        let diff = a - gapAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < .42) continue;
        make(mini.x, mini.y, a, speed * 1.05);
      }
    } else if (pattern === 'lance') {
      // LANZA: tres tiros dirigidos en secuencia, con la intencion por delante.
      for (let i = 0; i < 3; i++) {
        const lead = .45 + i * .12;
        const tx = state.player.x + (state.player.vx || 0) * lead;
        const ty = state.player.y + (state.player.vy || 0) * lead;
        const a = Math.atan2(ty - mini.y, tx - mini.x);
        make(mini.x, mini.y, a, speed * (1.15 - i * .08));
      }
    } else if (pattern === 'pulse') {
      // ONDA: frente expansivo con hueco, y la presion te devuelve hacia el.
      const count = 20;
      const gapAngle = Math.atan2(state.player.y - mini.y, state.player.x - mini.x) + .5;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        let diff = a - gapAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < .42) continue;
        make(mini.x, mini.y, a, speed * .62);
      }
      const dx = mini.x - state.player.x;
      const dy = mini.y - state.player.y;
      const dist = Math.hypot(dx, dy) || 1;
      state.player.x += (dx / dist) * 26;
      state.player.y += (dy / dist) * 12;
    }

    if (pattern === 'vestigial') {
      // CAMARA VESTIGIAL: alterna dos ventanas."""
if s.count(old)!=1:
    print('NO-UNICO(%d)'%s.count(old)); sys.exit(1)
s=s.replace(old,new,1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK entities: 4 patrones nuevos')
