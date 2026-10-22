import io, sys
p='js/entities.js'
s=io.open(p,encoding='utf-8',newline='').read()
ops=[
 # 1. el patron activo puede ser el secundario de la combinacion
 ("""    const baseSpeed = def.pattern === 'vestigial' ? 195 + state.nodeIndex * 6 : 165 + state.nodeIndex * 6;
    const speed = baseSpeed * state.diff.bullet;""",
  """    const pattern = mini.activePattern || def.pattern;
    const baseSpeed = pattern === 'vestigial' ? 195 + state.nodeIndex * 6 : 165 + state.nodeIndex * 6;
    const speed = baseSpeed * state.diff.bullet;"""),
 # 2. el encadenado decide cual patron suena
 ("    if (def.pattern === 'hatch') {", "    if (pattern === 'hatch') {"),
 ("    } else if (def.pattern === 'spiral') {", "    } else if (pattern === 'spiral') {"),
 ("    } else if (def.pattern === 'duet') {", "    } else if (pattern === 'duet') {"),
 ("    } else if (def.pattern === 'gate') {", "    } else if (pattern === 'gate') {"),
 ("    } else if (def.pattern !== 'vestigial') {", "    } else if (pattern !== 'vestigial') {"),
 ("    if (def.pattern === 'vestigial') {", "    if (pattern === 'vestigial') {"),
 # 3. SINCRO: hueco de una posicion, avance de una y nunca en el borde
 ("""      const count = 11;
      if (mini.duetStep === undefined) mini.duetStep = 0;
      const gap = 2 + ((mini.duetStep * 3) % 8);
      mini.duetGap = gap;""",
  """      const count = 11;
      if (mini.duetStep === undefined) mini.duetStep = 0;
      // Hueco de una sola posicion: 170 px, alcanzable en el tiempo disponible.
      // Avanza una posicion por pulso y nunca cae en el borde.
      const gap = 1 + ((mini.duetStep * 1) % (count - 2));
      mini.duetGap = gap;"""),
]
for old,new in ops:
    if s.count(old)!=1:
        print('NO-UNICO(%d): %s'%(s.count(old),old[:56].replace(chr(10),' '))); sys.exit(1)
    s=s.replace(old,new,1)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('OK entities: patron activo y SINCRO corregido')
