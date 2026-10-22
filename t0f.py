import io, sys
# --- entities.js: cola de combinacion ---
p='js/entities.js'
s=io.open(p,encoding='utf-8',newline='').read()
old = """        if (mini.tellTimer <= 0) {
          fireMiniBossPattern(mini);
          mini.attackTimer = mini.def.pattern === 'duet' ? 1.7 : mini.def.pattern === 'vestigial' ? 2.2 : 1.5;
        }"""
new = """        if (mini.tellTimer <= 0) {
          fireMiniBossPattern(mini);
          // La combinacion: el resto de patrones entra cada 0,35 s y se solapa
          // con el anterior. No hay hueco donde quedarse.
          mini.comboQueue = (mini.def.patterns || []).slice(1);
          mini.comboTimer = 0.35;
          mini.attackTimer = mini.def.pattern === 'vestigial' ? 1.6 : 1.1;
        }"""
if s.count(old)!=1:
    print('NO-UNICO(%d)'%s.count(old)); sys.exit(1)
s=s.replace(old,new,1)
old2 = """      // Segundo pulso de SINCRO: el hueco ya se desplazo y hay que recolocarse."""
new2 = """      // La combinacion del guardian: cada patron entra encima del anterior.
      if (mini.comboTimer > 0) {
        mini.comboTimer -= dt;
        if (mini.comboTimer <= 0 && mini.comboQueue.length) {
          mini.activePattern = mini.comboQueue.shift();
          mini.comboTimer = 0.35;
          fireMiniBossPattern(mini);
          mini.activePattern = null;
        }
      }
      // Segundo pulso de SINCRO: el hueco ya se desplazo y hay que recolocarse."""
if s.count(old2)!=1:
    print('NO-UNICO2(%d)'%s.count(old2)); sys.exit(1)
s=s.replace(old2,new2,1)
# inicializa los campos nuevos
s=s.replace("      duetStep: 0, duetPending: 0, duetGap: 5, duetPhase: 0,",
            "      duetStep: 0, duetPending: 0, duetGap: 5, duetPhase: 0,\n      comboQueue: [], comboTimer: 0, activePattern: null,",1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK entities: combinaciones')

# --- config.js: patrones y vida de los guardianes ---
p='js/config.js'
s=io.open(p,encoding='utf-8',newline='').read()
ops=[
 ("targetBoss: 2, sprite: 'ootheca', color: '#a9b887', hp: 28,", "targetBoss: 2, sprite: 'ootheca', color: '#a9b887', hp: 56, patterns: ['hatch', 'net', 'swarm'],"),
 ("targetBoss: 4, sprite: 'mimic', color: '#b8a58a', hp: 32,", "targetBoss: 4, sprite: 'mimic', color: '#b8a58a', hp: 64, patterns: ['spiral', 'lance', 'net'],"),
 ("targetBoss: 6, sprite: 'valve', color: '#78c8bb', hp: 40,", "targetBoss: 6, sprite: 'valve', color: '#78c8bb', hp: 80, patterns: ['duet', 'lance', 'pulse'],"),
 ("targetBoss: 8, sprite: 'tank', color: '#d19a62', hp: 40,", "targetBoss: 8, sprite: 'tank', color: '#d19a62', hp: 80, patterns: ['gate', 'net', 'lance'],"),
 ("targetBoss: 10, sprite: 'lens', color: '#d1b878', hp: 46,", "targetBoss: 10, sprite: 'lens', color: '#d1b878', hp: 92, patterns: ['predict', 'lance', 'swarm'],"),
 ("targetBoss: 5, sprite: 'vestigial', color: '#78d8c2', hp: 78,", "targetBoss: 5, sprite: 'vestigial', color: '#78d8c2', hp: 156, patterns: ['vestigial', 'pulse', 'net'],"),
]
for old,new in ops:
    if s.count(old)!=1:
        print('NO-UNICO(%d): %s'%(s.count(old),old[:50])); sys.exit(1)
    s=s.replace(old,new,1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK config: guardianes')
