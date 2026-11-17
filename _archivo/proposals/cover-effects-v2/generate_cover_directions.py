from pathlib import Path
import math
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[4]
OUT=Path(__file__).resolve().parent
ACTIVE=Path(__file__).resolve().parents[4]/"assets"/"sprites"/"atlases"
BASE=Image.open(ROOT/"assets"/"portada.jpg").convert("RGBA")
W,H=BASE.size
S=min(W,H)
P={
 "void":(8,13,26,220), "indigo":(26,30,52,210), "coral":(198,108,104,155),
 "coral_dim":(139,69,75,195), "mint":(120,216,194,210), "mint_dim":(64,137,133,210),
 "copper":(209,154,98,210), "bone":(232,226,210,155), "blue":(120,134,154,145),
}
SCARS=[
 (.68,.24,-.55),(.82,.15,.72),(.91,.25,1.12),(.94,.41,-.65),(.88,.54,.45),
 (.76,.61,-.9),(.66,.47,.6),(.67,.33,-1.0),(.81,.31,.25),(.84,.43,-.75),
]
ROUTES=[
 [( .744,.372),(.737,.354),(.727,.342),(.717,.329)],
 [( .748,.368),(.761,.365),(.772,.356),(.784,.349)],
 [( .746,.377),(.753,.393),(.763,.405),(.770,.421)],
]


def xy(pt): return round(pt[0]*W),round(pt[1]*H)
def snap(pt,g=2): return (round(pt[0]/g)*g,round(pt[1]/g)*g)

def line(draw,pts,color,width=2):
 pts=[snap(p) for p in pts]
 draw.line(pts,fill=color,width=max(1,round(width)),joint="curve")
 r=max(1,round(width/2))
 for x,y in pts[1:-1]: draw.rectangle((x-r,y-r,x+r,y+r),fill=color)

def scar_layer(only=None):
 layer=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(layer)
 for i,(nx,ny,ang) in enumerate(SCARS):
  if only is not None and i not in only: continue
  x,y=xy((nx,ny)); length=S*(.020+(i%3)*.003)
  # A narrow, broken seam with a dark bed and a short vascular line.
  pts=[]
  for j,t in enumerate((-1,-.42,.10,.58,1)):
   off=(1 if j%2 else -1)*S*.0015
   pts.append((x+math.cos(ang)*length*t-math.sin(ang)*off,
               y+math.sin(ang)*length*t+math.cos(ang)*off))
  line(d,pts,P["void"],5)
  line(d,pts,P["coral_dim"],3)
  # Highlight only the central part, like an opened existing fracture.
  line(d,pts[1:4],P["coral"],2)
 return layer

def route_layer(only=None):
 layer=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(layer)
 # Three small forked route engravings sit on separate existing shell veins.
 marks=[((.704,.224),-.66),((.817,.173),.82),((.897,.307),-.38)]
 for rid,(pt,ang) in enumerate(marks):
  if only is not None and rid not in only: continue
  x,y=xy(pt); L=S*.024
  stem=[(x-math.cos(ang)*L*.58,y-math.sin(ang)*L*.58),(x,y),(x+math.cos(ang)*L*.4,y+math.sin(ang)*L*.4)]
  col=P["mint_dim"] if rid!=1 else P["copper"]
  for side in (-1,1):
   fork_ang=ang+side*.86
   end=(x+math.cos(ang)*L*.4+math.cos(fork_ang)*L*.46,
        y+math.sin(ang)*L*.4+math.sin(fork_ang)*L*.46)
   line(d,[stem[-1],end],P["void"],4)
   line(d,[stem[-1],end],col,2)
  line(d,stem,P["void"],4); line(d,stem,col,2)
  d.rectangle((x-2,y-2,x+2,y+2),fill=P["bone"])
 return layer

def mark_atlas(points, layer_for, columns, rows, cell=64):
 sheet=Image.new("RGBA",(columns*cell,rows*cell),(0,0,0,0))
 for i,pt in enumerate(points):
  cx,cy=xy(pt)
  decal=layer_for(i).crop((cx-cell//2,cy-cell//2,cx+cell//2,cy+cell//2))
  sheet.alpha_composite(decal,((i%columns)*cell,(i//columns)*cell))
 return sheet

def core_signal_mask():
 from PIL import ImageChops
 mask=Image.new("L",(W,H),0); px=BASE.load(); mp=mask.load(); cx,cy=xy((.744,.37))
 rx,ry=S*.060,S*.10
 for y in range(max(0,cy-round(ry)),min(H,cy+round(ry)+1)):
  for x in range(max(0,cx-round(rx)),min(W,cx+round(rx)+1)):
   dx=(x-cx)/rx; dy=(y-cy)/ry
   if dx*dx+dy*dy>1: continue
   r,g,b,a=px[x,y]
   if g>78 and g>r*1.32 and b>r*1.08:
    mp[x,y]=min(150,max(0,round((g-r)*.65)))
 return mask

def leviathan_layer():
 from PIL import ImageChops
 layer=Image.new("RGBA",(W,H),(0,0,0,0))
 # Leviathan memory leaves one offset afterimage of its existing mint core pixels.
 # This reuses the illustration's silhouette instead of drawing a halo around it.
 mask=core_signal_mask().point(lambda v: round(v*.46))
 ghost=Image.new("RGBA",(W,H),(120,134,154,0)); ghost.putalpha(mask)
 layer.alpha_composite(ImageChops.offset(ghost,-5,2))
 return layer

def cero_registry_layer():
 layer=Image.new("RGBA",(W,H),(0,0,0,0))
 # CERO shifts the existing core from green-cyan toward pale mint/ivory locally.
 # Pixel texture and the original eye shape remain untouched.
 mask=core_signal_mask().point(lambda v: round(v*.82))
 tint=Image.new("RGBA",(W,H),(190,231,211,0)); tint.putalpha(mask)
 layer.alpha_composite(tint)
 return layer
def composite_layers(enabled):
 layers={"cicatrices":scar_layer(),"rutas":route_layer(),"memoria":leviathan_layer(),"cero":cero_registry_layer()}
 out=BASE.copy()
 for key in enabled: out.alpha_composite(layers[key])
 return out,layers

def main():
 previews=[
  ("01-diez-cicatrices",["cicatrices"]),
  ("02-tres-rutas-y-memoria-leviatan",["cicatrices","rutas","memoria"]),
  ("03-final-cero-registro-completo",["cicatrices","rutas","memoria","cero"]),
 ]
 for name,enabled in previews:
  out,_=composite_layers(enabled)
  out.save(OUT/f"portada-progreso-{name}.png",optimize=True)
 _,layers=composite_layers([])
 for key in ("cicatrices","rutas","memoria","cero"):
  layers[key].save(OUT/f"overlay-{key}.png",optimize=True)

 ACTIVE.mkdir(parents=True,exist_ok=True)
 scar_points=[(x,y) for x,y,_ in SCARS]
 route_points=[(.704,.224),(.817,.173),(.897,.307)]
 scar_atlas=mark_atlas(scar_points,lambda i: scar_layer({i}),5,2)
 route_atlas=mark_atlas(route_points,lambda i: route_layer({i}),3,1)
 scar_atlas.save(ACTIVE/"cover-scars.png",optimize=True)
 route_atlas.save(ACTIVE/"cover-routes.png",optimize=True)
 cx,cy=xy((.744,.37))
 crop=(cx-80,cy-100,cx+80,cy+100)
 layers["memoria"].crop(crop).save(ACTIVE/"cover-memory.png",optimize=True)
 layers["cero"].crop(crop).save(ACTIVE/"cover-cero.png",optimize=True)

if __name__=="__main__": main()





