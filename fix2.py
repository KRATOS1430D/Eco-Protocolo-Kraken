import io, sys
p='css/game.css'
s=io.open(p,encoding='utf-8',newline='').read()
old='.hud-corner .hud-sound,.hud-corner .pause-button{position:static;inset:auto;transform:none;min-width:56px;height:46px;display:grid;place-items:center;font:700 10px var(--mono);letter-spacing:.1em}'
new='.hud-corner .hud-sound,.hud-corner .pause-button{position:static;inset:auto;transform:none;min-width:56px;height:46px;display:grid;place-items:center;font:700 10px var(--mono);letter-spacing:.1em}\n.hud-corner .pause-button[hidden]{display:none}'
if s.count(old)!=1:
    print('NO-ANCLA(%d)'%s.count(old)); sys.exit(1)
s=s.replace(old,new,1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK')
