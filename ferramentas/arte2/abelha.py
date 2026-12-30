"""Desenho de prancha técnica: a Honey (operária de Apis mellifera) em vista dorsal, com a anatomia certa:
antenas em cotovelo (escapo comprido e flagelo segmentado), seis pernas saindo do tórax, asa anterior maior que a posterior
(com os hâmulos que as prendem), corbícula com pólen na tíbia traseira, escutelo como placa reta, faixas no abdome.
Paleta da marca: grafite, grafite médio, âmbar, âmbar escuro; papel e cera como neutros."""
import math, random, re
INK='#22201D'; INK2='#57524B'; AMB='#E39B1B'; AMBD='#8F5507'; PAPER='#F5F3EE'; WAX='#E6E2DA'
WHITE='#FFFFFF'

def mirror_path(d):
    res=[];idx=0
    for t in re.findall(r'[A-Za-z]|-?\d*\.?\d+',d):
        if t.isalpha(): res.append(t); idx=0; continue
        v=float(t)
        if idx%2==0: v=-v
        res.append(f"{v:g}"); idx+=1
    return ' '.join(res)

def hexpath(cx,cy,r,flat=False):
    o=0 if flat else 30
    p=[(cx+r*math.cos(math.radians(o+60*k)), cy+r*math.sin(math.radians(o+60*k))) for k in range(6)]
    return 'M'+'L'.join(f'{x:.2f} {y:.2f}' for x,y in p)+'Z'

def fur(cx,cy,rx,ry,n,col,seed,ln=(3,6),w=0.8,start=0,end=360):
    r=random.Random(seed);s=[]
    for k in range(n):
        a=math.radians(start+(end-start)*k/n + r.uniform(-2,2))
        x=cx+rx*math.cos(a); y=cy+ry*math.sin(a)
        L=r.uniform(*ln); da=a+r.uniform(-.35,.35)
        s.append(f'M{x-L*.5*math.cos(da):.1f} {y-L*.5*math.sin(da):.1f}L{x+L*math.cos(da):.1f} {y+L*math.sin(da):.1f}')
    return f'<path d="{"".join(s)}" stroke="{col}" stroke-width="{w}" stroke-linecap="round" fill="none"/>'

def seg(a,b,w,col=INK):
    return f'<path d="M{a[0]:.1f} {a[1]:.1f}L{b[0]:.1f} {b[1]:.1f}" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>'

def leg(pts, widths):
    s=[seg(a,b,w) for (a,b),w in zip(zip(pts,pts[1:]),widths)]
    for p in pts[1:-1]: s.append(f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r=".9" fill="{PAPER}"/>')
    a,b=pts[-2],pts[-1]; ang=math.atan2(b[1]-a[1],b[0]-a[0])
    for d in (-.6,.6):
        s.append(seg(b,(b[0]+3.2*math.cos(ang+d),b[1]+3.2*math.sin(ang+d)),1))
    return ''.join(s)

def mir(pts): return [(-x,y) for x,y in pts]

# wings in local coordinates: base at (0,0), tip toward +x, leading edge toward -y
FW_OUT='M0 -3 C18 -12 52 -19 88 -19 C104 -18 116 -12 117 -3 C118 7 106 14 88 16 C60 20 30 15 9 8 C3 6 0 2 0 -3Z'
FW_VEIN=('M1 -4 C20 -12 42 -16 62 -17'
         ' M8 -2 C26 -8 44 -10 62 -10'
         ' M62 -17 L69 -16.4 L67 -12.6 L62 -12.8Z'
         ' M66 -15 C82 -17 98 -15 108 -9 C96 -7 82 -7 68 -8Z'
         ' M62 -10 L68 -8 M68 -8 L64 3 M78 -7.4 L76 4 M90 -7 L91 3 M104 -8 L101 0'
         ' M58 2 C72 3.5 88 3.5 101 0'
         ' M10 2 C28 0 46 1 58 2'
         ' M14 6 C32 9 52 11 70 8 L76 4'
         ' M44 1 L48 10 M58 2 L62 9.5'
         ' M88 3.5 L94 12 M70 8 L78 14')
HW_OUT='M0 -2 C22 -9 52 -12 72 -9 C82 -6 84 4 75 8 C54 13 26 10 5 5 C1 3 0 0 0 -2Z'
HW_VEIN='M2 -3 C24 -8 44 -9 58 -8 M5 2 C26 1 44 2 60 3 M34 1.6 L40 6.5 M58 -8 L60 3 M14 4 C26 7 36 8 48 9'
HAMULI=''.join(f' M{x} -10.4 l1.4 -1.6' for x in range(40,58,3))

def wing(path, veins, base, ang, op, detail, extra=''):
    return (f'<g transform="translate({base[0]} {base[1]}) rotate({ang})">'
            f'<path d="{path}" fill="#FFFFFF" fill-opacity="{op}" stroke="{INK}" stroke-width="1.15"/>'
            + (f'<path d="{veins}{extra}" fill="none" stroke="{INK}" stroke-width=".6" stroke-linejoin="round"/>' if detail else '')
            + '</g>')

def bee(uid='h', detail=True, antennae='rest', pollen=True, wop=.62, **_):
    g=[]
    # legs: all six leave the thorax (pro-, meso-, metathorax)
    # cada perna nasce na lateral do tórax (y entre -52 e -16) e sai para fora antes de dobrar:
    # as dianteiras vão para a frente longe da cabeça; as traseiras saem do fim do tórax, fora do abdome
    front=[(24,-50),(42,-56),(52,-72),(56,-88),(61,-100)]
    mid=[(28,-36),(50,-34),(70,-22),(84,-6),(93,6)]
    hind=[(24,-21),(46,-14),(62,10),(72,46),(78,66),(82,78)]
    for P in (front, mir(front), mid, mir(mid)):
        g.append(leg(P,[3.4,3.6,2.8,1.8]))
    for P in (hind, mir(hind)):
        g.append(leg(P[:3],[3.6,4.2]))
        (x1,y1),(x2,y2)=P[2],P[3]
        dx,dy=x2-x1,y2-y1; L=math.hypot(dx,dy); nx,ny=-dy/L,dx/L
        w1,w2=2.4,6.8
        poly=[(x1+nx*w1,y1+ny*w1),(x2+nx*w2,y2+ny*w2),(x2-nx*w2*.55,y2-ny*w2*.55),(x1-nx*w1,y1-ny*w1)]
        g.append('<path d="M'+'L'.join(f'{a:.1f} {b:.1f}' for a,b in poly)+f'Z" fill="{INK}"/>')
        g.append(leg(P[3:],[5,2]))
        if pollen:
            ang=math.degrees(math.atan2(dy,dx)); cx,cy=x1+dx*.6,y1+dy*.6
            sd=-1 if x1>0 else 1   # outer face of the tibia
            g.append(f'<g transform="translate({cx:.1f} {cy:.1f}) rotate({ang:.1f}) scale(1 {sd})">'
                     f'<path d="M-12 1 C-11 -7 -2 -9.5 6 -8.5 C12 -7.5 14 -2 12 2.5 C9 5 0 5 -6 4.5 C-10 4 -12 3 -12 1Z" fill="{AMB}" stroke="{INK}" stroke-width="1.1"/>'
                     + (f'<path d="M-9 -5l-2 -2.5M-3 -8.5l-.6 -3M3 -9.5l.5 -3M9 -8l1.6 -2.6M13 -3l2.6 -1.2" stroke="{INK}" stroke-width=".8" stroke-linecap="round"/>'
                        f'<path d="M-6 -3h.1M0 -5h.1M5 -4h.1M-1 0h.1M7 -1h.1" stroke="{AMBD}" stroke-width="1.6" stroke-linecap="round"/>' if detail else '')
                     + '</g>')
    # abdomen
    abd='M0 -8 C21 -8 35 10 37 34 C39 58 28 88 0 112 C-28 88 -39 58 -37 34 C-35 10 -21 -8 0 -8Z'
    g.append(f'<defs><clipPath id="{uid}abd"><path d="{abd}"/></clipPath>'
             f'<clipPath id="{uid}eR"><path d="M16 -94 C31 -91 35 -72 25 -61 C17 -69 13 -84 16 -94Z"/></clipPath>'
             f'<clipPath id="{uid}eL"><path d="M-16 -94 C-31 -91 -35 -72 -25 -61 C-17 -69 -13 -84 -16 -94Z"/></clipPath></defs>')
    g.append(f'<path d="{abd}" fill="{AMB}"/>')
    bands=[-8,10,28,46,64,81,98,116]; cols=[AMB,AMB,AMB,AMBD,INK2,INK,INK]
    bg=[f'<g clip-path="url(#{uid}abd)">']
    for i in range(len(bands)-1):
        y0,y1=bands[i],bands[i+1]
        bg.append(f'<path d="M-50 {y0} Q0 {y0+11} 50 {y0} L50 {y1} Q0 {y1+11} -50 {y1}Z" fill="{cols[i]}"/>')
        if i>0: bg.append(f'<path d="M-50 {y0+1.5} Q0 {y0+12.5} 50 {y0+1.5}" stroke="{PAPER}" stroke-width="2.2" fill="none" opacity=".75"/>')
        bg.append(f'<path d="M-50 {y1-6} Q0 {y1+5} 50 {y1-6} L50 {y1} Q0 {y1+11} -50 {y1}Z" fill="{INK}"/>')
    if detail:
        r=random.Random(7); hs=[]
        for k in range(26):
            y=-4+k*4.4; hs.append(f'M{14+r.uniform(0,6):.1f} {y+8:.1f}Q30 {y+4:.1f} 44 {y-6:.1f}')
        bg.append(f'<path d="{"".join(hs)}" stroke="{INK}" stroke-width=".7" fill="none" opacity=".45"/>')
    bg.append('</g>'); g+=bg
    g.append(f'<path d="{abd}" fill="none" stroke="{INK}" stroke-width="1.8"/>')
    g.append(seg((0,110),(0,118),1.6))
    g.append(f'<path d="M-6 -12 L6 -12 L5 -5 L-5 -5Z" fill="{INK}"/>')
    # thorax: pronotum collar, scutum shield, straight transverse scutellum, propodeum, tegulae
    th='M0 -61 C23 -61 34 -48 33 -33 C32 -18 22 -9 0 -9 C-22 -9 -32 -18 -33 -33 C-34 -48 -23 -61 0 -61Z'
    if detail: g.append(fur(0,-35,33,26,90,AMBD,3,(4,8),1.1))
    g.append(f'<path d="{th}" fill="{AMBD}" stroke="{INK}" stroke-width="1.8"/>')
    g.append(f'<path d="M-22 -55 C-12 -60 12 -60 22 -55 L19 -51 C10 -55 -10 -55 -19 -51Z" fill="{INK2}"/>')
    g.append(f'<path d="M-19 -49 C-10 -53 10 -53 19 -49 C22 -40 20 -32 16 -28 L-16 -28 C-20 -32 -22 -40 -19 -49Z" fill="{INK2}" stroke="{INK}" stroke-width=".9"/>')
    g.append(f'<path d="M-15 -25 L15 -25 L12 -19 L-12 -19Z" fill="{INK2}" stroke="{INK}" stroke-width=".9"/>')
    g.append(f'<path d="M-11 -17 L11 -17 L8 -12 L-8 -12Z" fill="{INK}"/>')
    g.append(f'<path d="M-24 -47 l5 -2 l2 6 l-5 2z M24 -47 l-5 -2 l-2 6 l5 2z" fill="{INK}"/>')
    if detail:
        r=random.Random(11); st=[]
        for k in range(70):
            x=r.uniform(-17,17); y=r.uniform(-50,-30)
            if abs(x)<17-(abs(y+40)*.3): st.append(f'M{x:.1f} {y:.1f}h.1')
        g.append(f'<path d="{"".join(st)}" stroke="{AMBD}" stroke-width="1.2" stroke-linecap="round"/>')
        g.append(seg((0,-50),(0,-30),.7))
    # head
    hd='M0 -97 C16 -97 28 -90 30 -78 C31 -68 21 -59 0 -59 C-21 -59 -31 -68 -30 -78 C-28 -90 -16 -97 0 -97Z'
    if detail: g.append(fur(0,-78,28,17,60,AMBD,9,(2.5,5),.9,180,360))
    # mandíbulas: duas peças curvas à frente da cabeça, fechando para o meio
    g.append(f'<path d="M3 -96 C8 -101 8 -107 2.5 -108 L1 -104 C3 -103 3.5 -100 1 -97Z M-3 -96 C-8 -101 -8 -107 -2.5 -108 L-1 -104 C-3 -103 -3.5 -100 -1 -97Z" fill="{AMBD}" stroke="{INK}" stroke-width="1.1" stroke-linejoin="round"/>')
    g.append(f'<path d="{hd}" fill="{INK2}" stroke="{INK}" stroke-width="1.8"/>')
    for s,cid in ((1,'eR'),(-1,'eL')):
        e=f'M{16*s} -94 C{31*s} -91 {35*s} -72 {25*s} -61 C{17*s} -69 {13*s} -84 {16*s} -94Z'
        g.append(f'<path d="{e}" fill="{INK}"/>')
        if detail:
            hx=[hexpath(24*s+i*3.4+(1.7 if j%2 else 0),-78+j*2.95,1.7) for i in range(-2,3) for j in range(-6,7)]
            g.append(f'<path d="{"".join(hx)}" fill="none" stroke="{INK2}" stroke-width=".5" clip-path="url(#{uid}{cid})"/>')
        g.append(f'<path d="{e}" fill="none" stroke="{INK}" stroke-width="1.4"/>')
    for (x,y) in ((0,-90),(-5,-84),(5,-84)):
        g.append(f'<circle cx="{x}" cy="{y}" r="1.7" fill="{INK}" stroke="{AMB}" stroke-width=".6"/>')
    # geniculate antennae: long scape, sharp elbow, segmented flagellum
    if antennae=='rest':
        scape=[(5,-95),(10,-125)]; flag=[(10,-125),(23,-129),(36,-135),(46,-143)]
    else:
        scape=[(5,-95),(9,-126)]; flag=[(9,-126),(22,-133),(33,-143),(40,-155)]
    for s in (1,-1):
        S=[(x*s,y) for x,y in scape]; F=[(x*s,y) for x,y in flag]
        g.append(seg(S[0],S[1],3.2))
        g.append(f'<path d="M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in F)+f'" stroke="{INK}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
        g.append(f'<circle cx="{S[1][0]}" cy="{S[1][1]}" r="2.6" fill="{INK}"/>')
        if detail:
            for (a,b) in zip(F,F[1:]):
                for t in (.33,.66):
                    x=a[0]+(b[0]-a[0])*t; y=a[1]+(b[1]-a[1])*t
                    an=math.atan2(b[1]-a[1],b[0]-a[0])+math.pi/2
                    g.append(seg((x-1.6*math.cos(an),y-1.6*math.sin(an)),(x+1.6*math.cos(an),y+1.6*math.sin(an)),.6,PAPER))
    # wings: 2 pairs, forewing clearly larger, spread forward (pinned-specimen pose)
    for s in (1,-1):
        sx='scale(-1 1)' if s<0 else 'translate(0 0)'
        g.append(f'<g transform="{sx}">' + wing(HW_OUT,HW_VEIN,(22,-40),-6,wop,detail,HAMULI)
                 + wing(FW_OUT,FW_VEIN,(21,-50),-22,wop,detail) + '</g>')
    return '<g class="bee">'+''.join(g)+'</g>'

