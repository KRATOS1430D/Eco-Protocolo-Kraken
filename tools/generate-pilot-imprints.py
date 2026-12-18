from PIL import Image, ImageDraw
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'assets/sprites/atlases/ui-pilot-imprints.webp'
# Draw at 4x internal resolution for deliberate, hard-edged 32px pixel art.
s=4; sheet=Image.new('RGBA',(128,32),(0,0,0,0))
pal={'bg':'#080d1a','panel':'#111728','panel2':'#171e30','cyan':'#78d8c2','amber':'#d19a62','red':'#a84e58','bone':'#e8e2d2','iron':'#78869a','dark':'#090f1c','shadow':'#252b3a'}
for i,kind in enumerate(['base','vigia','carronera','fractura']):
 im=Image.new('RGBA',(32*s,32*s),(0,0,0,0));d=ImageDraw.Draw(im)
 def rect(x0,y0,x1,y1,c): d.rectangle((x0*s,y0*s,(x1+1)*s-1,(y1+1)*s-1),fill=pal.get(c,c))
 # portrait field: dark data tile and layered shoulder/helmet silhouette
 rect(2,2,29,29,'bg'); rect(4,4,27,27,'panel');
 rect(5,23,26,27,'shadow'); rect(7,21,24,25,'iron'); rect(9,20,22,23,'bone')
 # helmet side plates and crown
 rect(8,10,9,20,'amber');rect(22,10,23,20,'amber');rect(10,7,21,8,'bone');rect(8,9,23,10,'iron')
 rect(9,10,22,19,'bone');rect(10,9,21,20,'iron')
 # layered armor shadows
 rect(10,11,21,18,'shadow');rect(11,12,20,17,'panel2')
 # visor differs by imprint identity
 if kind=='base':
  rect(11,12,20,16,'cyan');rect(12,13,19,14,'dark');rect(14,13,17,14,'bone')
 elif kind=='vigia':
  rect(10,12,21,16,'dark');rect(11,13,20,15,'cyan');rect(15,11,16,17,'amber');rect(12,14,13,14,'bone');rect(18,14,19,14,'bone')
 elif kind=='carronera':
  rect(11,12,20,16,'amber');rect(12,13,19,15,'dark');rect(12,14,14,14,'cyan');rect(17,14,19,14,'cyan')
 else:
  rect(11,12,20,16,'dark');rect(12,13,19,15,'red');rect(15,11,16,17,'bone');rect(13,14,14,14,'cyan');rect(17,14,18,14,'cyan')
 # cheek vents, clavicle plates and signal conduit
 for x in (10,20): rect(x,18,x,19,'amber')
 rect(12,21,19,22,'panel');rect(14,20,17,23,'cyan' if kind in ('base','vigia') else ('amber' if kind=='carronera' else 'red'))
 rect(3,3,4,3,'amber');rect(27,3,28,3,'cyan');rect(3,28,4,28,'red');rect(27,28,28,28,'amber')
 # crisp nearest-neighbor downsample, preserving transparent background
 im=im.resize((32,32),Image.Resampling.NEAREST); sheet.alpha_composite(im,(i*32,0))
sheet.save(out,'WEBP',lossless=True,method=6)
