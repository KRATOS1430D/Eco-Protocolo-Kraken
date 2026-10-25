from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
out=Path('assets/sprites/proposals/cover-effects-v2')
names=[
 ('01 - DIEZ CICATRICES','portada-progreso-01-diez-cicatrices.png'),
 ('02 - TRES RUTAS Y MEMORIA','portada-progreso-02-tres-rutas-y-memoria-leviatan.png'),
 ('03 - CERO Y REGISTRO COMPLETO','portada-progreso-03-final-cero-registro-completo.png'),
]
font=ImageFont.truetype(r'C:\Windows\Fonts\consola.ttf',18)
thumbs=[]
for label,name in names:
 im=Image.open(out/name).convert('RGBA').crop((1000,90,1620,700)).resize((744,732),Image.Resampling.NEAREST)
 tile=Image.new('RGBA',(744,770),(8,13,26,255)); tile.alpha_composite(im,(0,38))
 d=ImageDraw.Draw(tile); d.text((12,10),label,font=font,fill=(232,226,210,255))
 thumbs.append(tile)
sheet=Image.new('RGBA',(744*3,770),(8,13,26,255))
for i,im in enumerate(thumbs): sheet.alpha_composite(im,(i*744,0))
sheet.save(out/'comparativa-detalle-progreso.png',optimize=True)
