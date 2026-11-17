"""Make cover overlays for each persistent progression event in the current save."""
from math import cos, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[4]
BASE = Image.open(ROOT / "assets" / "portada.jpg").convert("RGBA")
W, H = BASE.size
OUT = Path(__file__).resolve().parent
INK = (8, 13, 26)
DEEP = (23, 30, 48)
BONE = (232, 226, 210)
MINT = (120, 216, 194)
COPPER = (209, 154, 98)
CORAL = (198, 108, 104)
BLUE = (120, 134, 154)

SCARS = [
    (.68,.24,-.55), (.82,.15,.72), (.91,.25,1.12), (.94,.41,-.65), (.88,.54,.45),
    (.76,.61,-.9), (.66,.47,.6), (.67,.33,-1.0), (.81,.31,.25), (.84,.43,-.75),
]
SCAR_COLORS = [CORAL,COPPER,CORAL,MINT,CORAL,COPPER,CORAL,MINT,COPPER,CORAL]


def xy(u,v):
    return round(u*W),round(v*H)


def rgba(c,a=255):
    return (*c,a)


def path(d,pts,color,width,alpha=255):
    d.line(pts,fill=rgba(color,alpha),width=width,joint="curve")
    r=max(2,width//2)
    for x,y in (pts[0],pts[-1]): d.rectangle((x-r,y-r,x+r,y+r),fill=rgba(color,alpha))


def organic_scar(d,center,angle,length=102,width=12,accent=CORAL,branch=True):
    x,y=center; dx,dy=cos(angle),sin(angle); px,py=-dy,dx
    points=[
        (round(x-dx*length*.50),round(y-dy*length*.50)),
        (round(x-dx*length*.20+px*length*.15),round(y-dy*length*.20+py*length*.15)),
        (round(x+dx*length*.01-px*length*.10),round(y+dy*length*.01-py*length*.10)),
        (round(x+dx*length*.21+px*length*.14),round(y+dy*length*.21+py*length*.14)),
        (round(x+dx*length*.50),round(y+dy*length*.50)),
    ]
    path(d,points,INK,width+12,245)
    path(d,points,accent,width,250)
    path(d,points[1:4],BONE,max(2,width//3),235)
    if branch:
        bx,by=points[2]
        for s in (-1,1):
            q=[(bx,by),(round(bx+dx*length*.16+px*length*.2*s),round(by+dy*length*.16+py*length*.2*s)),(round(bx+dx*length*.28+px*length*.3*s),round(by+dy*length*.28+py*length*.3*s))]
            path(d,q,DEEP,max(5,width//2+3),245)
            path(d,q,COPPER if accent!=COPPER else CORAL,max(3,width//3),240)
    # Two displaced plate chips make the wound read as damage in the shell.
    for t,side in ((-.38,-1),(.39,1)):
        cx=round(x+dx*length*t+px*width*side)
        cy=round(y+dy*length*t+py*width*side)
        d.polygon([(cx,cy-9),(cx+9,cy-3),(cx+6,cy+8),(cx-5,cy+5)],fill=rgba(COPPER,245),outline=rgba(INK,255))


def segmented_core(d,center,rx,ry,color=MINT):
    x,y=center; box=(x-rx,y-ry,x+rx,y+ry)
    d.ellipse(box,outline=rgba(INK,235),width=18)
    for start,end in ((-175,-130),(-112,-58),(-38,10),(28,78),(98,150)):
        d.arc(box,start=start,end=end,fill=rgba(color,245),width=10)
    inner=(x-round(rx*.64),y-round(ry*.65),x+round(rx*.64),y+round(ry*.65))
    d.ellipse(inner,outline=rgba(COPPER,235),width=6)
    for angle in (-145,-80,-12,48,122):
        a=angle*pi/180; px=round(x+cos(a)*rx); py=round(y+sin(a)*ry)
        d.rectangle((px-6,py-6,px+6,py+6),fill=rgba(BONE,250),outline=rgba(INK,255))


def draw_event(index):
    layer=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(layer)
    if 1<=index<=10:
        u,v,angle=SCARS[index-1]
        center=xy(u,v)
        organic_scar(d,center,angle,92+(index%3)*14,10+(index%2)*3,SCAR_COLORS[index-1],index%3!=0)
        p=(center[0]+round(cos(angle)*54),center[1]+round(sin(angle)*54))
        d.ellipse((p[0]-12,p[1]-12,p[0]+12,p[1]+12),fill=rgba(INK,240),outline=rgba(MINT if index%2==0 else BONE,245),width=4)

    elif index==11:  # pressure route: containment path etched into the arch
        pts=[xy(u,v) for u,v in ((.60,.20),(.63,.27),(.62,.34),(.67,.40),(.68,.47),(.73,.52))]
        path(d,pts,INK,16,220); path(d,pts,COPPER,8,245); path(d,pts,BONE,2,235)
        for p in (pts[0],pts[-1]): d.ellipse((p[0]-11,p[1]-11,p[0]+11,p[1]+11),fill=rgba(MINT,240),outline=rgba(INK,255),width=4)

    elif index==12:  # pressure route: vascular line through the lower tentacle
        pts=[xy(u,v) for u,v in ((.61,.59),(.66,.56),(.69,.60),(.73,.58),(.77,.62),(.81,.59))]
        path(d,pts,INK,17,220); path(d,pts,CORAL,8,245); path(d,pts,COPPER,3,230)
        for k,p in enumerate(pts):
            color=MINT if k in (0,len(pts)-1) else BONE
            d.ellipse((p[0]-9,p[1]-9,p[0]+9,p[1]+9),fill=rgba(color,245),outline=rgba(INK,255),width=4)

    elif index==13:  # pressure route: branching circuit converges at the core
        core=xy(.744,.37)
        starts=[xy(.64,.24),xy(.67,.18),xy(.83,.16),xy(.91,.26)]
        for k,start in enumerate(starts):
            bend=(round((start[0]+core[0])*.5),round((start[1]+core[1])*.5))
            pts=[start,bend,core]
            path(d,pts,INK,15,225); path(d,pts,COPPER if k%2==0 else MINT,7,245)
        segmented_core(d,core,55,82,CORAL)

    elif index==14:  # Leviathan memory: repaired segmented orbit
        segmented_core(d,xy(.744,.37),102,146,MINT)
        core=xy(.744,.37)
        d.polygon([(core[0],core[1]-22),(core[0]+18,core[1]),(core[0],core[1]+22),(core[0]-18,core[1])],fill=rgba(BONE,250),outline=rgba(INK,255))
        for u,v in ((.69,.31),(.80,.31),(.70,.45),(.79,.45)):
            p=xy(u,v); d.ellipse((p[0]-8,p[1]-8,p[0]+8,p[1]+8),fill=rgba(COPPER,245),outline=rgba(INK,255),width=3)

    elif index==15:  # Cero ending: contained, indigo core seal, not a global tint
        core=xy(.744,.37)
        d.ellipse((core[0]-113,core[1]-151,core[0]+113,core[1]+151),fill=rgba(DEEP,65),outline=rgba(INK,245),width=18)
        d.arc((core[0]-102,core[1]-140,core[0]+102,core[1]+140),start=198,end=342,fill=rgba(MINT,250),width=15)
        d.arc((core[0]-102,core[1]-140,core[0]+102,core[1]+140),start=18,end=162,fill=rgba(COPPER,245),width=9)
        d.ellipse((core[0]-38,core[1]-62,core[0]+38,core[1]+62),fill=rgba(INK,175),outline=rgba(BONE,245),width=7)
        d.rectangle((core[0]-10,core[1]-44,core[0]+10,core[1]+44),fill=rgba(MINT,245),outline=rgba(INK,255),width=4)
        pip=xy(.744,.19); d.rectangle((pip[0]-13,pip[1]-7,pip[0]+13,pip[1]+7),fill=rgba(BONE,250),outline=rgba(INK,255),width=4)

    else:  # complete record: all ten scars joined into one healed network
        points=[]
        for u,v,angle in SCARS:
            c=xy(u,v); p=(round(c[0]+cos(angle)*38),round(c[1]+sin(angle)*38)); points.append(p)
        path(d,points,INK,13,220); path(d,points,MINT,5,240)
        for k,p in enumerate(points):
            d.ellipse((p[0]-11,p[1]-11,p[0]+11,p[1]+11),fill=rgba(CORAL if k%2 else COPPER,245),outline=rgba(BONE,240),width=3)
        segmented_core(d,xy(.744,.37),70,102,MINT)
    return layer


def main():
    atlas=Image.new("RGBA",(W*4,H*4),(0,0,0,0))
    pw,ph=(W//4)*4,(H//4)*4
    preview=Image.new("RGB",(pw,ph),(8,13,26))
    thumb_base=BASE.resize((W//4,H//4),Image.Resampling.LANCZOS)
    for i in range(1,17):
        overlay=draw_event(i); x=((i-1)%4)*W; y=((i-1)//4)*H
        atlas.alpha_composite(overlay,(x,y))
        small=overlay.resize((W//4,H//4),Image.Resampling.LANCZOS)
        preview.paste(Image.alpha_composite(thumb_base,small).convert("RGB"),(((i-1)%4)*(W//4),((i-1)//4)*(H//4)))
    atlas.save(OUT/"portada-progreso-4x4.png",optimize=True,compress_level=9)
    preview.save(OUT/"portada-progreso-preview-4x4.png",optimize=True)
    print(OUT/"portada-progreso-4x4.png")
    print(OUT/"portada-progreso-preview-4x4.png")


if __name__=="__main__": main()
