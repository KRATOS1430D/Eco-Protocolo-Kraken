"""Make a transparent 4x4 atlas of per-achievement portada overlay effects."""
from math import cos, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[4]
BASE = Image.open(ROOT / "assets" / "portada.jpg").convert("RGBA")
W, H = BASE.size
OUT = Path(__file__).resolve().parent
INK = (8, 13, 26)
DEEP = (23, 30, 48)
EDGE = (48, 54, 74)
BONE = (232, 226, 210)
MINT = (120, 216, 194)
COPPER = (209, 154, 98)
CORAL = (198, 108, 104)
BLUE = (120, 134, 154)


def xy(u, v):
    return round(u * W), round(v * H)


def rgba(color, alpha=255):
    return (*color, alpha)


def line(d, points, color, width, alpha=255):
    d.line(points, fill=rgba(color, alpha), width=width, joint="curve")
    radius = max(2, width // 2)
    for x, y in (points[0], points[-1]):
        d.ellipse((x-radius, y-radius, x+radius, y+radius), fill=rgba(color, alpha))


def route(d, points, color=COPPER, width=6):
    line(d, points, INK, width + 8, 215)
    line(d, points, color, width + 2, 220)
    line(d, points, BONE, max(2, width // 2), 210)


def node(d, point, color=MINT, radius=10):
    x, y = point
    d.ellipse((x-radius-5, y-radius-5, x+radius+5, y+radius+5), fill=rgba(INK, 225))
    d.ellipse((x-radius, y-radius, x+radius, y+radius), fill=rgba(color, 250), outline=rgba(BONE, 230), width=3)
    d.rectangle((x-3, y-3, x+3, y+3), fill=rgba(INK, 245))


def ring(d, center, rx, ry, color=MINT, width=7, segmented=True):
    x, y = center
    box = (x-rx, y-ry, x+rx, y+ry)
    d.ellipse(box, outline=rgba(INK, 210), width=width+8)
    if segmented:
        for start, end in ((-160, -105), (-75, -20), (20, 75), (105, 160)):
            d.arc(box, start=start, end=end, fill=rgba(color, 238), width=width)
        for angle in (-132, -48, 48, 132):
            a = angle*pi/180
            px, py = round(x+cos(a)*rx), round(y+sin(a)*ry)
            d.rectangle((px-6, py-6, px+6, py+6), fill=rgba(BONE, 245))
    else:
        d.ellipse(box, outline=rgba(color, 235), width=width)
    inner = (x-round(rx*0.72), y-round(ry*0.72), x+round(rx*0.72), y+round(ry*0.72))
    d.ellipse(inner, outline=rgba(COPPER, 220), width=max(3, width//2))


def scar(d, center, angle, length=108, width=13, accent=CORAL, branches=True):
    x, y = center
    dx, dy = cos(angle), sin(angle)
    px, py = -dy, dx
    path = [
        (round(x-dx*length*.50), round(y-dy*length*.50)),
        (round(x-dx*length*.18+px*length*.15), round(y-dy*length*.18+py*length*.15)),
        (round(x+dx*length*.03-px*length*.13), round(y+dy*length*.03-py*length*.13)),
        (round(x+dx*length*.21+px*length*.12), round(y+dy*length*.21+py*length*.12)),
        (round(x+dx*length*.50), round(y+dy*length*.50)),
    ]
    line(d, path, INK, width+12, 235)
    line(d, path, accent, width, 240)
    line(d, path[1:4], BONE, max(2, width//3), 230)
    if branches:
        for t, side in ((.03, -1), (.19, 1)):
            bx, by = path[2]
            branch = [(bx, by), (round(bx+dx*length*.15+px*length*.18*side), round(by+dy*length*.15+py*length*.18*side)), (round(bx+dx*length*.27+px*length*.28*side), round(by+dy*length*.27+py*length*.28*side))]
            line(d, branch, INK, width//2+5, 225)
            line(d, branch, COPPER if accent != COPPER else CORAL, max(3, width//3), 230)
    for t in (-.42, .38):
        cx, cy = round(x+dx*length*t), round(y+dy*length*t)
        d.polygon([(cx,cy-8),(cx+8,cy),(cx,cy+8),(cx-8,cy)], fill=rgba(COPPER,240), outline=rgba(INK,245))


def pressure_paths(d, core, count=3, color=COPPER):
    cx, cy = core
    starts = [xy(.62, .21), xy(.69, .18), xy(.77, .16), xy(.86, .20), xy(.93, .28)]
    chosen = starts[:count]
    for i, start in enumerate(chosen):
        bend = (round(start[0]*.46+cx*.54), round(start[1]*.42+cy*.58))
        route(d, [start, bend, core], color if i % 2 == 0 else MINT, 5)
        node(d, start, CORAL if i == 1 else color, 6)
    node(d, core, MINT, 13)


def draw_effect(i):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    core = xy(.744, .37)

    if i == 1:  # one-life Cero seal
        ring(d, core, 64, 92, MINT, 9)
        node(d, core, MINT, 15)
        x, y = xy(.744, .245)
        d.rectangle((x-17,y-8,x+17,y+8),fill=rgba(BONE,250),outline=rgba(INK,255),width=5)

    elif i == 2:  # three pressure routes
        pressure_paths(d, xy(.75,.37), 3, COPPER)

    elif i == 3:  # rescue rejected
        c = xy(.645,.44)
        d.ellipse((c[0]-40,c[1]-40,c[0]+40,c[1]+40),fill=rgba(DEEP,190),outline=rgba(INK,245),width=10)
        d.ellipse((c[0]-29,c[1]-29,c[0]+29,c[1]+29),outline=rgba(COPPER,245),width=7)
        line(d,[(c[0]-17,c[1]),(c[0]+17,c[1])],CORAL,9)
        line(d,[(c[0],c[1]-17),(c[0],c[1]+17)],CORAL,9)
        line(d,[(c[0]-49,c[1]+49),(c[0]+49,c[1]-49)],BONE,12)

    elif i == 4:  # clean ship / no hit bubble
        ship = xy(.475,.55)
        ring(d, ship, 84, 60, MINT, 8)
        node(d, ship, BONE, 10)
        for u,v in ((.421,.54),(.529,.54),(.444,.60),(.507,.60)):
            p=xy(u,v); d.rectangle((p[0]-7,p[1]-7,p[0]+7,p[1]+7),fill=rgba(DEEP,230))

    elif i == 5:  # ten weak-point records on the body
        cx,cy=xy(.79,.39)
        for k in range(10):
            a=-pi*.88+k*pi*1.76/9
            p=(round(cx+cos(a)*116),round(cy+sin(a)*126))
            node(d,p,MINT if k%2==0 else COPPER,7)
        scar(d,xy(.77,.39),-.45,115,9,CORAL,False)

    elif i == 6:  # continuous discharge chain along the tentacle
        points=[xy(u,v) for u,v in ((.57,.61),(.615,.59),(.66,.61),(.70,.58),(.74,.60),(.78,.57))]
        route(d,points,MINT,7)
        for k,p in enumerate(points): node(d,p,CORAL if k in (0,5) else MINT,8)

    elif i == 7:  # empty graft / no pickups
        c=xy(.89,.49)
        d.ellipse((c[0]-48,c[1]-48,c[0]+48,c[1]+48),fill=rgba(INK,205),outline=rgba(BLUE,245),width=10)
        d.ellipse((c[0]-28,c[1]-28,c[0]+28,c[1]+28),fill=rgba(DEEP,240),outline=rgba(COPPER,240),width=6)
        d.rectangle((c[0]-8,c[1]-8,c[0]+8,c[1]+8),fill=rgba(INK,255))
        line(d,[(c[0]-57,c[1]+57),(c[0]+57,c[1]-57)],CORAL,11)

    elif i == 8:  # terminal protocol crest
        c=xy(.855,.24)
        poly=[(c[0],c[1]-56),(c[0]+42,c[1]-25),(c[0]+34,c[1]+28),(c[0],c[1]+62),(c[0]-34,c[1]+28),(c[0]-42,c[1]-25)]
        d.polygon(poly,fill=rgba(DEEP,220),outline=rgba(BONE,245),width=7)
        d.polygon([(c[0],c[1]-34),(c[0]+23,c[1]-15),(c[0]+19,c[1]+20),(c[0],c[1]+39),(c[0]-19,c[1]+20),(c[0]-23,c[1]-15)],fill=rgba(CORAL,245),outline=rgba(INK,250),width=5)
        node(d,c,MINT,9)

    elif i == 9:  # Cero under three routes
        ring(d,core,76,110,COPPER,10)
        pressure_paths(d,core,3,CORAL)
        node(d,core,MINT,12)

    elif i == 10:  # Cero anatomy
        cx,cy=xy(.78,.38)
        for k in range(10):
            a=-pi*.80+k*pi*1.60/9
            node(d,(round(cx+cos(a)*104),round(cy+sin(a)*113)),BONE,6)
        ring(d,core,47,70,CORAL,8)
        node(d,core,MINT,12)
        pip=xy(.744,.235); d.rectangle((pip[0]-14,pip[1]-7,pip[0]+14,pip[1]+7),fill=rgba(BONE,245),outline=rgba(INK,250),width=4)

    elif i == 11:  # intact discharge field
        points=[xy(u,v) for u,v in ((.62,.60),(.66,.56),(.70,.60),(.74,.56),(.78,.60))]
        ring(d,xy(.70,.58),150,72,BLUE,7)
        route(d,points,MINT,7)
        for p in points: node(d,p,BONE,7)

    elif i == 12:  # purge
        c=xy(.75,.42)
        d.ellipse((c[0]-76,c[1]-52,c[0]+76,c[1]+52),fill=rgba(CORAL,160),outline=rgba(INK,210),width=9)
        line(d,[(c[0]-86,c[1]+57),(c[0]-28,c[1]+6),(c[0]+10,c[1]+12),(c[0]+93,c[1]-76)],MINT,19)
        line(d,[(c[0]-77,c[1]+49),(c[0]-26,c[1]+3),(c[0]+10,c[1]+8),(c[0]+85,c[1]-70)],BONE,5)
        for k in range(9):
            p=(c[0]+(k-4)*31,c[1]+72+(k%3)*13)
            d.rectangle((p[0]-5,p[1]-5,p[0]+5,p[1]+5),fill=rgba(MINT,230))

    elif i == 13:  # maximum intact, attack deflected
        c=xy(.475,.55)
        ring(d,c,103,73,CORAL,9)
        p1=xy(.40,.47); p2=xy(.45,.52); p3=xy(.48,.55)
        route(d,[p1,p2,p3],BONE,8)
        d.polygon([(c[0],c[1]-42),(c[0]+34,c[1]-22),(c[0]+30,c[1]+18),(c[0],c[1]+45),(c[0]-30,c[1]+18),(c[0]-34,c[1]-22)],fill=rgba(DEEP,210),outline=rgba(MINT,245),width=6)

    elif i == 14:  # maximum pressure, branching circuit to core
        pressure_paths(d,xy(.744,.37),5,COPPER)
        for u,v,a in ((.64,.28,.5),(.68,.49,-.6),(.82,.55,.3),(.91,.30,1.1)):
            p=xy(u,v); scar(d,p,a,76,8,CORAL,True)

    elif i == 15:  # maximum anatomy, fractures around all weak points
        cx,cy=xy(.79,.39)
        for k in range(10):
            a=-pi*.83+k*pi*1.66/9
            p=(round(cx+cos(a)*122),round(cy+sin(a)*120))
            node(d,p,CORAL if k%2 else MINT,8)
        scar(d,xy(.77,.39),.35,150,17,CORAL,True)
        ring(d,core,50,77,COPPER,8)

    else:  # Leviathan without margin, clean reflected strike
        ring(d,core,94,136,MINT,11)
        c=core
        d.ellipse((c[0]-34,c[1]-70,c[0]+34,c[1]+70),fill=rgba(DEEP,90),outline=rgba(BONE,225),width=6)
        line(d,[(c[0]-125,c[1]-95),(c[0]-58,c[1]-55),(c[0]-36,c[1]-32)],BONE,13)
        node(d,(c[0]-36,c[1]-32),MINT,11)

    return layer


def main():
    atlas = Image.new("RGBA", (W*4, H*4), (0, 0, 0, 0))
    preview = Image.new("RGB", ((W//4)*4, (H//4)*4), (8, 13, 26))
    thumb_base = BASE.resize((W//4, H//4), Image.Resampling.LANCZOS)
    for i in range(1, 17):
        overlay = draw_effect(i)
        x, y = ((i-1) % 4) * W, ((i-1) // 4) * H
        atlas.alpha_composite(overlay, (x, y))
        small_overlay = overlay.resize((W//4, H//4), Image.Resampling.LANCZOS)
        composed = Image.alpha_composite(thumb_base, small_overlay).convert("RGB")
        preview.paste(composed, (((i-1)%4)*(W//4), ((i-1)//4)*(H//4)))
    atlas.save(OUT / "portada-efectos-logros-4x4.png", optimize=True, compress_level=9)
    preview.save(OUT / "portada-efectos-preview-4x4.png", optimize=True)
    print(OUT / "portada-efectos-logros-4x4.png")
    print(OUT / "portada-efectos-preview-4x4.png")


if __name__ == "__main__":
    main()
