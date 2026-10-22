import io, sys
p='js/entities.js'
s=io.open(p,encoding='utf-8',newline='').read()
old = "      const gap = 1 + ((mini.duetStep * 1) % (count - 2));"
new = "      const gap = 1 + ((mini.duetStep * 1) % (count - 3));"
if s.count(old)!=1:
    print('NO-UNICO(%d)'%s.count(old)); sys.exit(1)
s=s.replace(old,new,1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK')
