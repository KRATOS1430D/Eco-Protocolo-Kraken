import io, sys
p='css/game.css'
s=io.open(p,encoding='utf-8',newline='').read()
old='.hud{position:fixed;z-index:3;top:18px;left:18px;right:76px;'
new='.hud{position:fixed;z-index:3;top:18px;left:18px;right:150px;'
if s.count(old)!=1:
    print('NO-HUD(%d)'%s.count(old)); sys.exit(1)
s=s.replace(old,new,1)
# en pantallas estrechas la esquina se reduce y el HUD recupera espacio
s=s.replace('.hud-corner{position:fixed;z-index:5;top:18px;right:18px;display:flex;gap:8px;align-items:stretch}',
 '.hud-corner{position:fixed;z-index:5;top:18px;right:18px;display:flex;gap:8px;align-items:stretch}\n@media(max-width:860px){.hud{right:18px;grid-template-columns:minmax(120px,1fr) minmax(150px,1.4fr);row-gap:8px}.hud-status{grid-column:1/-1}.hud-corner{top:auto;bottom:14px;right:14px;flex-direction:column}}',1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK')
