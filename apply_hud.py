import io, sys
p='css/game.css'
s=io.open(p,encoding='utf-8',newline='').read()
anchor='.onboarding-hint{position:fixed;'
if s.count(anchor)!=1:
    print('NO-ANCLA(%d)'%s.count(anchor)); sys.exit(1)
add = '''.hud-corner{position:fixed;z-index:5;top:18px;right:18px;display:flex;gap:8px;align-items:stretch}
.hud-corner .hud-sound,.hud-corner .pause-button{position:static;inset:auto;transform:none;min-width:56px;height:46px;display:grid;place-items:center;font:700 10px var(--mono);letter-spacing:.1em}
.hud-score-meta{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:2px}
.hud-timer{font:11px var(--mono);letter-spacing:.1em;color:#9ca9b4;font-variant-numeric:tabular-nums}
'''
s=s.replace(anchor, add+anchor, 1)
# buffs y carteles mas legibles
old_buff='.buffs{position:fixed;z-index:3;left:18px;bottom:18px;display:flex;flex-wrap:wrap;gap:7px;max-width:70vw}.buff-chip{padding:7px 10px;border:1px solid rgba(120,216,194,.23);border-radius:8px;background:rgba(8,13,26,.5);font:9px var(--mono);color:var(--cyan)}'
new_buff='.buffs{position:fixed;z-index:3;left:18px;bottom:18px;display:flex;flex-wrap:wrap;gap:8px;max-width:46vw}.buff-chip{padding:9px 13px;border:1px solid rgba(120,216,194,.3);border-radius:9px;background:rgba(8,13,26,.62);font:11px var(--mono);letter-spacing:.04em;color:var(--cyan);box-shadow:0 2px 10px rgba(0,0,0,.35)}'
if s.count(old_buff)!=1:
    print('NO-BUFF(%d)'%s.count(old_buff)); sys.exit(1)
s=s.replace(old_buff,new_buff,1)
old_ban='.banner{position:fixed;z-index:4;top:29%;left:50%;transform:translate(-50%,-8px);opacity:0;pointer-events:none;padding:11px 20px;border:1px solid rgba(120,216,194,.32);border-radius:99px;background:rgba(8,13,26,.85);font:11px var(--mono);letter-spacing:.16em;color:var(--cyan);transition:opacity .22s,transform .22s}'
new_ban='.banner{position:fixed;z-index:4;top:27%;left:50%;transform:translate(-50%,-8px);opacity:0;pointer-events:none;padding:15px 30px;border:1px solid rgba(120,216,194,.42);border-radius:14px;background:rgba(8,13,26,.9);box-shadow:0 10px 34px rgba(0,0,0,.5);font:700 15px var(--mono);letter-spacing:.1em;color:var(--cyan);text-align:center;transition:opacity .22s,transform .22s}'
if s.count(old_ban)!=1:
    print('NO-BAN(%d)'%s.count(old_ban)); sys.exit(1)
s=s.replace(old_ban,new_ban,1)
old_toast='.toast{max-width:min(360px,90vw);padding:11px 15px;border:1px solid var(--line);border-radius:10px;background:rgba(8,13,26,.94);box-shadow:0 12px 38px #0006;font-size:12px;animation:toast-in .25s ease-out}'
new_toast='.toast{max-width:min(420px,92vw);padding:13px 17px;border:1px solid var(--line);border-radius:11px;background:rgba(8,13,26,.95);box-shadow:0 12px 38px #0006;font-size:14px;line-height:1.45;animation:toast-in .25s ease-out}'
if s.count(old_toast)!=1:
    print('NO-TOAST(%d)'%s.count(old_toast)); sys.exit(1)
s=s.replace(old_toast,new_toast,1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK')
