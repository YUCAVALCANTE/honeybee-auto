"""Cena da Cooperativa Melia em encáustica gráfica, um lugar só: um ipê-amarelo plantado no chão e, ao lado,
a caixa de colmeia da Apis, aberta na frente para se ver o favo pendurado na travessa. Cada bicho onde age:
Dona Neide nas flores do ipê, Gui na galeria que cavou num galho seco, as jataís no tubo do próprio ninho,
no tronco, e a campeira chegando pelo alvado com o pedido. O fluxo começa no alvado e corre pelos favos
ligados por canais: mel, mel, operculada (aprovação), rachada (o erro). Depois da racha o canal está partido e seco,
a célula seguinte está vazia, e o estoque (células cheias e tampadas, o que já foi concluído) não recebe mais nada.
Uso: python3 cena.py saida.png [esc]   (esc 1 para iterar, 2 para a entrega)"""
import sys, math
import numpy as np
from grafica import Quadro, Pose, mistura, forma, aberto, circ, elip, poli, reta, hexa, hsuave, hx, tremido
from bichos import honey, gui, neide, neide_pousada, jade, jade_voando, L, F

LW = 6.0      # risco principal do cenário (o mesmo grafite grosso em tudo)

def fecha(p): return aberto(list(p) + [p[0]])
def tronco(q, x0, x1, H, sem=3):
    """tronco cortado pelo quadro em cima e embaixo (o enquadramento corta, não o tronco)"""
    pts = [(x0, -20), (x1, -20), (x1+5, H*.35), (x1-3, H*.7), (x1+4, H+20), (x0-4, H+20), (x0+4, H*.6), (x0-3, H*.3)]
    q.campo(forma(pts), "madeira", desl=(2, -1))
    q.campo(forma([(x1-26, -20), (x1, -20), (x1+5, H*.35), (x1-3, H*.7), (x1+4, H+20), (x1-22, H+20), (x1-30, H*.5)]), "madeira2", op=.7, desl=(2, -1))
    q.risco(aberto([(x0-3, -20), (x0-3, H*.3), (x0+4, H*.6), (x0-4, H+20)]), LW)
    q.risco(aberto([(x1, -20), (x1+5, H*.35), (x1-3, H*.7), (x1+4, H+20)]), LW)
    rg = np.random.default_rng(sem); d = []
    for i, x in enumerate(np.linspace(x0+18, x1-18, 4)):
        y = rg.uniform(-30, 40)
        while y < H:
            Lg = rg.uniform(90, 220); d.append(aberto(tremido([(x, y), (x + rg.normal(0, 3), y + Lg)], 1.5, i*13 + int(y) + 50, 20)))
            y += Lg + rg.uniform(40, 110)
    q.risco("".join(d), 2.6, falha=.12)
def flor(q, x, y, ang, Lf=40):
    """trombeta do ipê-amarelo: cálice escuro, tubo estreito que alarga e abre numa boca de cinco lobos"""
    a = math.radians(ang); c, s_ = math.cos(a), math.sin(a); nx, ny = -s_, c
    P = lambda u, v: (x + c*u + nx*v, y + s_*u + ny*v)
    t = [P(0, 3), P(Lf*.5, 5), P(Lf*.8, 10), P(Lf, 16), P(Lf*1.12, 12), P(Lf*1.08, 4), P(Lf*1.16, 0), P(Lf*1.08, -4),
         P(Lf*1.12, -12), P(Lf, -16), P(Lf*.8, -10), P(Lf*.5, -5), P(0, -3)]
    q.campo(poli(t), "mel"); q.risco(fecha(t), LW*.45)
    q.campo(circ(*P(0, 0), 4), "madeira2", desl=(0, 0), derrete=.2)
def folha(q, x, y, ang, Lf=46):
    a = math.radians(ang); c, s = math.cos(a), math.sin(a); nx, ny = -s*Lf*.22, c*Lf*.22
    f = [(x, y), (x+c*Lf*.45+nx, y+s*Lf*.45+ny), (x+c*Lf, y+s*Lf), (x+c*Lf*.45-nx, y+s*Lf*.45-ny)]
    q.campo(forma(f), "folha", desl=(2, -1.5)); q.risco(fecha(f), 2.8); q.risco(reta([(x, y), (x+c*Lf*.85, y+s*Lf*.85)]), 1.6)
def galho(q, P, w):
    """galho: campo de madeira chapado e risco grosso nas duas beiras"""
    q.risco(aberto(P), w + 2*LW, falha=0, labio=False)
    q.campo(q.traco(aberto(P), w), "madeira2", desl=(1.5, -1), derrete=.5)
def ipe(q, x, y):
    """galho de ipê nasce do tronco em (x, y) e termina num cacho de flores"""
    g = [(x+6, y), (x-50, y-40), (x-110, y-110), (x-150, y-170)]
    g2 = [(x-50, y-40), (x-110, y-44), (x-160, y-80)]
    for P, w in ((g, 13), (g2, 8)): galho(q, P, w)
    q.campo(elip(x+4, y, 10, 14), "madeira2", desl=(0, 0))            # nó na casca de onde o galho brota
    q.risco(fecha([(x+4+10*math.cos(t), y+14*math.sin(t)) for t in np.linspace(0, 6.28, 9)[:-1]]), 2.6)
    for fx, fy, a in ((x-80, y-74, 200), (x-120, y-130, -60), (x-130, y-60, 150)): folha(q, fx, fy, a)
    for fx, fy in ((x-150, y-170), (x-160, y-80)):
        for k, a in enumerate((-150, -100, -45, 170, 120)): flor(q, fx, fy, a + k*4)
def tubo(q, xt, y, comp=70, h=16):
    """tubo de entrada do ninho da jataí: sai de uma fresta do tronco para a esquerda; cera amarelada translúcida,
    paredes finas e irregulares, boca aberta em trombeta (vê-se o oco escuro lá dentro)"""
    x1 = xt - comp
    t = [(xt + 8, y - h*.6), (xt - comp*.4, y - h*.62), (xt - comp*.75, y - h*.7), (x1 + 6, y - h*1.25), (x1 - 4, y - h*1.6),
         (x1 - 10, y - h*1.2), (x1 - 10, y + h*1.2), (x1 - 4, y + h*1.6), (x1 + 6, y + h*1.25), (xt - comp*.75, y + h*.7),
         (xt - comp*.4, y + h*.62), (xt + 8, y + h*.6)]
    q.campo(forma(t), mistura("mel2", "crua", .3), op=.72)
    q.campo(elip(x1 - 7, y, h*.42, h*1.25), mistura("mel3", "propolis", .25), op=.9)             # a boca aberta: o oco em tom de cera escura
    q.risco(aberto(t), LW*.75)
    q.risco(aberto([(x1 - 7 + h*.42*math.cos(a), y + h*1.25*math.sin(a)) for a in np.linspace(0, 2*math.pi, 17)]), LW*.6)
def parede(q, x, y, R, sem, aro=18):
    """aro de cera espesso e irregular, no material da cena: duas demãos (a de baixo mais escura, deslocada)"""
    from grafica import tremido
    ext = hexa(x, y, R+aro, 30, 2.2*aro/18, 200+sem); inn = hexa(x, y, R, 30, 1.4, 300+sem)
    q.campo(hx(ext, .22), mistura("crua2", "mel3", .3), desl=(4, 2), derrete=1.0)
    q.campo(hx(ext, .22), mistura("crua", "mel2", .25), desl=(1, -2), derrete=.9)
    q.campo(hx(inn, .16), mistura("mel3", "propolis", .3), op=.9, desl=(0, 0), derrete=.6)
    return ext, inn
def riscar_hex(q, pts, larg, k=.22, sem=0):
    from grafica import tremido
    P = [np.array(p) for p in pts]; L_ = []
    for i in range(6):
        a, b, c = P[i-1], P[i], P[(i+1) % 6]
        L_ += [tuple(b + (a-b)*k), tuple(b + (c-b)*k*.4 + (a-b)*k*.4), tuple(b + (c-b)*k)]
    q.risco(aberto(tremido(L_ + [L_[0]], .8, sem, 8)), larg, var=.35)
def pessoa(q, x, y, r):
    """ícone de pessoa (cabeça e ombros) em grafite, pousado sobre a tampa"""
    q.campo(circ(x, y - r*.42, r*.3), "grafite", desl=(0, 0), derrete=.2)
    q.campo(forma([(x - r*.62, y + r*.6), (x - r*.5, y + r*.08), (x, y - r*.06), (x + r*.5, y + r*.08), (x + r*.62, y + r*.6)]), "grafite", desl=(0, 0), derrete=.2)
def selo_pessoa(q, x, y, r):
    """carimbo de aprovação: anel de grafite com uma pessoa (cabeça e ombros) raspada no meio"""
    q.risco(aberto([(x + r*math.cos(a), y + r*math.sin(a)) for a in np.linspace(0, 2*math.pi, 25)]), LW*.6)
    q.campo(circ(x, y - r*.28, r*.24), "grafite", desl=(0, 0), derrete=.2)
    q.campo(forma([(x - r*.5, y + r*.55), (x - r*.42, y + r*.12), (x, y - r*.02), (x + r*.42, y + r*.12), (x + r*.5, y + r*.55)]), "grafite", desl=(0, 0), derrete=.2)
def favo(q, x, y, R, estado, sem=0):
    """um passo do fluxo: célula grande de cera.
    mel: cheia; tampa: opérculo creme com o carimbo de uma pessoa (aprovação humana);
    estoque: cheia de mel e tampada (faixa de opérculo); vazia: seca, cera crua com hachura de vazio"""
    ext, inn = parede(q, x, y, R, sem)
    if estado == "mel":
        q.campo(hx(inn, .2), "mel")
    elif estado == "tampa":
        q.campo(hx(inn, .2), mistura("crua", "mel2", .3))                         # opérculo: a tampa de cera abaulada
        q.risco(f"M{x - R*.78:.1f} {y + R*.18:.1f}Q{x:.1f} {y - R*.5:.1f} {x + R*.78:.1f} {y + R*.18:.1f}", F*1.1)
        pessoa(q, x, y + R*.12, R*.5)
    elif estado == "estoque":
        q.campo(hx(inn, .2), "mel")
        m = q.mask(hx(inn, .2))
        q.campo(poli([(x - R*2, y - R*2), (x + R*2, y - R*2), (x + R*2, y - R*.15), (x - R*2, y - R*.15)]), mistura("crua", "mel2", .35), clip=m)
        q.risco(reta([(x - R*.9, y - R*.15), (x + R*.9, y - R*.15)]), F*1.1, clip=m)
    elif estado == "vazia":
        q.campo(hx(inn, .2), "crua")
        m = q.mask(hx(inn, .2))
        q.risco("".join(reta([(x + d - R, y + R), (x + d + R, y - R)]) for d in np.linspace(-R*1.2, R*1.2, 6)), F*.8, c="grafite3", clip=m)
        q.campo(circ(x, y, R*.42), "crua", desl=(0, 0), derrete=.2)                       # o sinal de vazio: círculo cortado
        q.risco(aberto([(x + R*.32*math.cos(a), y + R*.32*math.sin(a)) for a in np.linspace(0, 2*math.pi, 25)]) + reta([(x - R*.42, y + R*.42), (x + R*.42, y - R*.42)]), F*1.4)
    riscar_hex(q, ext, LW, .22, sem); riscar_hex(q, inn, F*1.3, .16, sem+50)
    return ext, inn
def racha(q, x, y, R, sem=0):
    """a célula rachada: fissura raspada até o grafite dentro do hexágono, mel vazando por baixo; fio de urucum no fundo"""
    ext, inn = parede(q, x, y, R, sem)
    q.campo(hx(inn, .2), "mel", op=.6, desl=(2.5, -2))
    q.campo(forma([(x-R*.8, y-R*.1), (x+R*.8, y-R*.2), (x+R*.85, y+R*.3), (x-R*.85, y+R*.4)]), mistura("propolis", "grafite", .4), op=.55, clip=q.mask(hx(inn, .2)), desl=(0, 0))
    fenda = [(x+R*.15, y-R*.82), (x, y-R*.45), (x+R*.25, y-R*.15), (x-R*.05, y+R*.2), (x+R*.18, y+R*.5), (x+R*.05, y+R+14)]
    q.risco(reta(fenda), 8.5, falha=0, var=.45)
    q.risco(reta(fenda), 1.4, c="urucum", falha=0, labio=False, var=.2)
    q.risco(reta([(x+R*.25, y-R*.15), (x+R*.55, y-R*.25)]) + reta([(x-R*.05, y+R*.2), (x-R*.35, y+R*.1)]), 3.4, falha=0)
    riscar_hex(q, ext, LW, .22, sem); riscar_hex(q, inn, F*1.1, .16, sem+50)
    q.escorrido(x+R*.06, y+R+16, 60, 13, "mel")
def canal(q, pts, estado="cheio", larg=26):
    """sulco de cera ligando dois passos. cheio: mel correndo; seco: fundo de cera mais escura, vazio;
    partido: seco e quebrado no meio (as duas pontas lascadas, nada passa)"""
    if estado == "partido":
        P = np.array(pts, float); a, b = P[0], P[-1]; u = (b-a)/np.hypot(*(b-a)); m = (a+b)/2
        g = 22                                                                  # vão largo: o canal claramente interrompido
        for seg in ([tuple(a), tuple(m - u*g)], [tuple(m + u*g), tuple(b)]):
            canal(q, seg, "seco", larg)
        n = np.array([-u[1], u[0]])
        for c_, s_ in ((m - u*g, -1), (m + u*g, 1)):
            q.risco(reta([tuple(c_ + n*larg*.55), tuple(c_ + u*s_*5 + n*larg*.15), tuple(c_ - u*s_*3 - n*larg*.15), tuple(c_ + u*s_*2 - n*larg*.55)]), F*1.4, falha=0)
        return
    d = aberto(pts)
    q.campo(q.traco(d, larg), "crua", desl=(2, -1.5))
    if estado == "cheio": q.campo(q.traco(d, larg*.42), "mel", desl=(2, -1.5), derrete=.5)
    else: q.campo(q.traco(d, larg*.42), "crua2", desl=(2, -1.5), derrete=.5)
    P = np.array(pts, float); n = len(P); lados = []
    for s in (1, -1):
        Q = []
        for i in range(n):
            a, b = P[max(i-1, 0)], P[min(i+1, n-1)]; t = (b-a)/(np.hypot(*(b-a)) + 1e-9); Q.append(tuple(P[i] + s*np.array([-t[1], t[0]])*larg*.5))
        lados.append(aberto(Q))
    q.risco("".join(lados), LW*.6, falha=0)
def ligar(a, b, Ra, Rb, curva=0):
    a, b = np.array(a, float), np.array(b, float); u = (b-a)/np.hypot(*(b-a)); nn = np.array([-u[1], u[0]])
    p0 = a + u*(Ra+10); p1 = b - u*(Rb+10); m = (p0+p1)/2 + nn*curva
    return [tuple(p0), tuple(m), tuple(p1)]
def grade(q, m, x0, y0, x1, y1, r=34, op=.5):
    """grade de alvéolos contínua e esmaecida, recortada pela forma de cera m"""
    w = r*math.sqrt(3); d = []
    for j in range(int((y1-y0)/(1.5*r)) + 3):
        for i in range(int((x1-x0)/w) + 3):
            cx = x0 + i*w + (w/2 if j % 2 else 0); cy = y0 + j*1.5*r
            d.append("M" + "L".join(f"{a:.1f} {b:.1f}" for a, b in hexa(cx, cy, r, 30)) + "Z")
    q.risco("".join(d), 2.4, c=mistura("mel3", "propolis", .3), falha=0, labio=False, op=op, clip=m)

def fundo(q, W, H, chao):
    """fundo claro e calmo: duas veladuras de cera crua e o chão em verde baixo; capim em grafite"""
    ch = [(0, chao + 6), (300, chao - 4), (700, chao + 4), (1100, chao - 6), (W, chao + 2), (W, H), (0, H)]
    q.campo(forma(ch), "folha", op=.45)
    q.risco(aberto(ch[:5]), LW, falha=0)
    q.risco("".join(reta([(x, chao + 2 + (x % 7)), (x + 6, chao - 14 - (x % 11))]) for x in range(60, W - 40, 37)), LW*.5, falha=0)

def cacho(q, x, y, ang, n=4, Lf=40):
    """cacho de trombetas do ipê: um raminho curto e n flores separadas, todas apontando para o mesmo lado"""
    a = math.radians(ang); c, s_ = math.cos(a), math.sin(a); nx, ny = -s_, c
    pts = [(x + nx*(k - (n-1)/2)*20 - c*6*abs(k - (n-1)/2), y + ny*(k - (n-1)/2)*20 - s_*6*abs(k - (n-1)/2)) for k in range(n)]
    q.risco("".join(reta([(x - c*14, y - s_*14), p]) for p in pts), LW*.4)
    for k, (px, py) in enumerate(pts): flor(q, px, py, ang + (k - (n-1)/2)*14, Lf)
def copa(q, cx, cy, rx, ry, sem=1):
    """copa do ipê-amarelo em flor: um volume amarelo de poucos lóbulos, chapado, contorno grosso"""
    lob = []
    for k in range(8):
        a = 2*np.pi*k/8 + .2; lob.append((cx + rx*.6*np.cos(a), cy + ry*.55*np.sin(a), rx*.5, ry*.52))
    lob.append((cx, cy, rx*.62, ry*.6))
    frag = "".join(elip(x, y, a, b) for (x, y, a, b) in lob)
    q.campo(frag, mistura("mel2", "crua", .3), op=1.0)
    cont = []
    for t in np.linspace(0, 2*np.pi, 72, endpoint=False):
        best = 0
        for (x, y, a, b) in lob:
            for r in np.linspace(0, rx*1.4, 60):
                px, py = cx + r*np.cos(t), cy + r*np.sin(t)
                if ((px-x)/a)**2 + ((py-y)/b)**2 <= 1: best = max(best, r)
        cont.append((cx + best*np.cos(t), cy + best*np.sin(t)))
    q.risco(aberto(cont + [cont[0]]), LW)
    return lob
def arvore(q, x, chao):
    """ipê-amarelo: tronco e dois ramos num contorno só, que entra na copa; numa fresta do tronco o tubo do ninho
    da jataí; um galho seco sai para a esquerda com a galeria da mamangava (furo redondo e serragem caindo)"""
    tr = [(x - 66, chao + 10), (x - 40, chao - 24), (x - 34, 520), (x - 38, 400), (x - 90, 300), (x - 60, 290), (x - 18, 350), (x, 290),
          (x + 22, 300), (x + 24, 350), (x + 76, 280), (x + 102, 292), (x + 44, 400), (x + 38, 520), (x + 46, chao - 24), (x + 74, chao + 10)]
    q.campo(forma(tr), "madeira")
    q.risco(aberto(tr), LW)
    copa(q, x - 20, 206, 170, 140)
    for (fx, fy, a) in [(x - 150, 160, 200), (x - 60, 110, 250), (x + 60, 120, 300), (x - 110, 250, 140), (x + 70, 240, 40)]:
        cacho(q, fx, fy, a, 3)
    # galho seco da mamangava: sai do tronco para a esquerda; ponta arredondada; a galeria é o furo em cima
    g = [(x - 30, 480), (x - 100, 474), (x - 160, 470), (x - 190, 470)]
    galho(q, g, 22)
    q.campo(elip(x - 168, 462, 9, 6), "grafite", desl=(0, 0), derrete=.2)
    for dx, dy in ((0, 10), (6, 26), (-4, 44), (3, 66), (-2, 92)): q.campo(circ(x - 168 + dx, 470 + dy, 2.6), "madeira2", desl=(0, 0), derrete=.2)   # serragem
    # a fresta e o tubo da jataí
    q.campo(forma([(x - 38, 630), (x - 28, 612), (x - 22, 660), (x - 30, 694)]), "grafite", desl=(0, 0), derrete=.4)
    tubo(q, x - 28, 654, 90, 22)

def caixa(q, x0, y0, x1, y1, chao, k=1.0):
    """caixa de colmeia aberta na frente: tampa em duas águas, paredes de tábua, alvado embaixo à esquerda
    com a tábua de pouso, cavalete até o chão. Devolve o miolo (x0, y0, x1, y1) por dentro das paredes.
    k encolhe as medidas das tábuas (tela pequena)."""
    e = 26*k; b = 26*k; al = 64*k; tp = 48*k; ab = 24*k; fx = 16*k; ps = 70*k; pl = 12*k
    for xx in (x0 + 50*k, x1 - 70*k):
        pe = [(xx, y1), (xx + 20*k, y1), (xx + 24*k, chao + 6*k), (xx - 4*k, chao + 6*k)]
        q.campo(poli(pe), "madeira2", desl=(2, -1.5)); q.risco(fecha(pe), LW*.9)
    q.campo(poli([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), "madeira", op=.3, desl=(0, 0), derrete=.8)          # o fundo da caixa, visto por dentro
    yield x0 + e, y0 + fx, x1 - e, y1 - b                                         # aqui entra o favo; depois vêm as paredes da frente
    tab = [poli([(x0, y0), (x0 + e, y0), (x0 + e, y1 - al), (x0, y1 - al)]), poli([(x0, y1 - b), (x1, y1 - b), (x1, y1), (x0, y1)]),
           poli([(x1 - e, y0), (x1, y0), (x1, y1), (x1 - e, y1)])]
    for t in tab: q.campo(t, "madeira", desl=(2.5, -2))
    q.campo(poli([(x0 - ps, y1 - b), (x0 + e, y1 - b), (x0 + e, y1 - b + pl), (x0 - ps, y1 - b + pl)]), "madeira2", desl=(2.5, -2))     # tábua de pouso
    tampa = [(x0 - ab, y0 + 4*k), (x0 + 30*k, y0 - tp), (x1 - 30*k, y0 - tp), (x1 + ab, y0 + 4*k)]
    q.campo(poli(tampa), "madeira2", desl=(2.5, -2))
    q.campo(poli([(x0 - ab, y0 + 4*k), (x1 + ab, y0 + 4*k), (x1 + ab, y0 + fx), (x0 - ab, y0 + fx)]), "madeira", desl=(2.5, -2))
    q.campo(poli([(x0, y1 - al), (x0 + e, y1 - al), (x0 + e, y1 - b), (x0, y1 - b)]), "grafite2", op=.9, desl=(0, 0), derrete=.3)   # o alvado
    for d in (reta([(x0, y0 + fx), (x0, y1 - al), (x0 + e, y1 - al), (x0 + e, y0 + fx)]), reta([(x0, y1 - b), (x1, y1 - b), (x1, y1), (x0, y1), (x0, y1 - b)]),
              reta([(x1 - e, y0 + fx), (x1 - e, y1 - b)]) + reta([(x1, y0 + fx), (x1, y1)]),
              reta([(x0 - ps, y1 - b), (x0, y1 - b)]) + reta([(x0 - ps, y1 - b), (x0 - ps, y1 - b + pl), (x0, y1 - b + pl)]),
              reta(tampa + [tampa[0]]), reta([(x0 - ab, y0 + fx), (x1 + ab, y0 + fx)]) + reta([(x0 - ab, y0 + 4*k), (x0 - ab, y0 + fx)]) + reta([(x1 + ab, y0 + 4*k), (x1 + ab, y0 + fx)])):
        q.risco(d, LW, falha=0)
    q.risco(reta([(x0 + 60*k, y0 - tp*.6), (x1 - 60*k, y0 - tp*.6)]) + reta([(x0 + 40*k, y1 - b*.5), (x1 - 40*k, y1 - b*.5)]), LW*.4, c="madeira2", falha=0)

def favo_pendente(q, ib, fundo_y=None, sem=2):
    """o favo pendurado no alto da caixa: enche o miolo de cera clara; só a beira de baixo é livre e derretida"""
    x0, y0, x1, y1 = ib; fy = fundo_y or y1 - 24
    rg = np.random.default_rng(sem)
    beira = [(x, fy + rg.normal(0, 7)) for x in np.linspace(x1, x0, 9)]
    pts = [(x0, y0 - 4), (x1, y0 - 4)] + beira
    m = q.campo(poli(pts), mistura("mel2", "crua", .55), op=.92, desl=(0, 0), derrete=1.2)
    grade(q, m, x0, y0, x1, y1, 30)
    q.risco(aberto(beira), LW*.9)
    return m

# ---------------------------------------------------------------- a cena
F_ = [(650, 540), (808, 452), (972, 400), (1136, 400), (1286, 500)]; RF = 40
ESTOQUE = [(1204, 626), (1270, 626), (1237, 682)]
def cena(saida, esc=2):
    W, H = 1440, 900; chao = 806
    q = Quadro(W, H, esc, semente=11)
    fundo(q, W, H, chao)
    arvore(q, 250, chao)
    galho(q, [(370, 318), (420, 338), (476, 346)], 8)                     # o raminho onde a Neide pousa
    cx = caixa(q, 506, 150, 1380, 736, chao); ib = next(cx)
    favo_pendente(q, ib)
    next(cx, None)
    canal(q, [(510, 692), (570, 690), (620, 620), F_[0]], "cheio")
    for i in range(4):
        a, b = F_[i], F_[i+1]; m = ((a[0]+b[0])/2, (a[1]+b[1])/2 + (-8 if i % 2 == 0 else 8))
        canal(q, [a, m, b], "cheio" if i < 3 else "partido")
    canal(q, [F_[4], (1276, 570), ESTOQUE[1]], "seco")
    canal(q, [ESTOQUE[1], ESTOQUE[0]], "seco", 22); canal(q, [ESTOQUE[0], ESTOQUE[2]], "seco", 22); canal(q, [ESTOQUE[1], ESTOQUE[2]], "seco", 22)
    for i, ((x, y), e) in enumerate(zip(F_, ["mel", "mel", "tampa", None, "vazia"])):
        racha(q, x, y, RF, i) if e is None else favo(q, x, y, RF, e, i)
    for k, (x, y) in enumerate(ESTOQUE): favo(q, x, y, 20, "estoque", 10+k)   # estoque: o que já foi concluído, cheio e tampado
    q.risco(reta([(1302, 652), (1338, 652)]) + reta([(1326, 640), (1342, 652), (1326, 664)]), LW*.7)   # marca de entrega: seta raspada saindo do estoque
    # bichos. Escala: Gui = 2 x a operária; Jade = 0,4 x; a Neide, pousada, bem maior que todas
    kh = .36; kg = kh*(2.5/1.2)*222/246; kj = kh*.5*222/144
    gui(q, Pose(70, 466 - 212*kg + 6, kg))                                     # pousada no galho seco, a cabeça sobre a galeria
    jade(q, Pose(176, 652 - 18*.62 - 112*kj, kj))                              # guarda pousada em cima do tubo
    jade_voando(q, Pose(118, 596, kj, espelho=True))                            # outra pairando diante da boca
    neide_pousada(q, Pose(420 - 98*.95, 342 - 230*.95, .95))                    # pousada no raminho, o bico numa flor
    honey(q, Pose(506 - 2, 736 - 26 - 188*kh, kh, espelho=True))                  # a campeira entra pelo alvado com o pedido
    honey(q, Pose(1059, 421, 0.56, -40.3, espelho=True), humor="aponta")          # Honeybee aponta a racha
    q.moldura(34)
    q.acabar(); q.salvar(saida)
    return q

# ---------------------------------------------------------------- palcos da tela de pergunta
def gatilho(q, x, y, R, aro=18):
    """o favo do gatilho, ainda vazio, com o ponto de interrogação incrustado em cera crua"""
    import cv2
    from letras import texto
    ext, inn = parede(q, x, y, R, 0, aro)
    q.campo(hx(inn, .2), "grafite2", op=.85, desl=(2.5, -2))
    d, _ = texto("?", x, y + R*.42, R*1.25, centro=True); m = q.mask(d)
    q.risco(cv2.dilate(m, np.ones((max(int(4*q.e), 1),)*2, np.uint8)), falha=0)
    q.campo(m, "crua", desl=(0, 0), derrete=.25)
    q.risco(hsuave(ext, .24), LW*1.2); q.risco(hsuave(inn, .2), F)
def encaixe(q, x, y, letra=None, R=36, sem=0, aro=18):
    """a ponta de um canal: um favo do fluxo ainda vazio (cera crua), com a letra da peça raspada no meio"""
    ext, inn = parede(q, x, y, R, sem, aro)
    q.campo(hx(inn, .2), "crua")
    riscar_hex(q, ext, LW, .22, sem); riscar_hex(q, inn, F*1.3, .16, sem+50)
    if letra:
        from letras import texto
        d, _ = texto(letra, x, y + R*.4, R*1.15, centro=True); q.campo(q.mask(d), "grafite", desl=(0, 0), derrete=.1)
def fio(q, pts):
    q.risco(aberto(pts), 2.2, c="grafite2", falha=0, labio=False, var=.1)

PALCO = dict(G=(500, 470), R=64, opcoes=[(856, 340), (876, 470), (856, 600)], RO=36, prego=(312, 300))
def palco(saida, esc=2):
    """a pergunta como lugar (1440 x 824): a caixa ocupa a esquerda; dentro dela o favo do gatilho "?" recebe o canal
    cheio que vem do alvado (onde chega a campeira com o pedido) e solta três canais secos, iguais aos do fluxo,
    que terminam em três favos vazios A, B e C junto à parede direita. Os textos (pergunta, peças, botão) ficam
    do lado de fora, à direita, sem cobrir a colmeia. A nota do pedido pende de um prego na parede esquerda."""
    W, H = 1440, 824; chao = 790; P = PALCO; G, R = P["G"], P["R"]
    q = Quadro(W, H, esc, semente=31)
    ch = [(0, chao + 4), (400, chao - 4), (W, chao + 4), (W, H), (0, H)]
    q.campo(forma(ch), "folha", op=.45); q.risco(aberto(ch[:3]), LW, falha=0)
    q.risco("".join(reta([(x, chao + 2 + (x % 7)), (x + 6, chao - 12 - (x % 11))]) for x in range(50, W - 40, 37)), LW*.5, falha=0)
    cx = caixa(q, 300, 110, 1000, 762, chao); ib = next(cx)
    favo_pendente(q, ib)
    next(cx, None)
    canal(q, [(304, 716), (370, 712), (430, 640), G], "cheio")
    for o in P["opcoes"]: canal(q, [G, o], "seco")
    gatilho(q, *G, R)
    for k, ((ox, oy), l) in enumerate(zip(P["opcoes"], "ABC")): encaixe(q, ox, oy, l, P["RO"], k)
    px, py = P["prego"]
    q.campo(circ(px, py, 7), "grafite", desl=(0, 0), derrete=.2)
    fio(q, [(px, py + 4), (px - 34, py + 26), (px - 76, py + 46)])
    kh = .56
    honey(q, Pose(300 - 2, 762 - 26 - 188*kh, kh, espelho=True))                # a campeira com o pedido entra pelo alvado
    honey(q, Pose(560, 196, .62, 12), humor="aponta")                             # Honeybee, de pé, olha e aponta o gatilho
    q.moldura(28)
    q.acabar(); q.salvar(saida)
    return q

def palco_celular(saida, esc=4):
    """o recorte do celular (390 x 300, sai em 2x): a caixa inteira (tampa, paredes, alvado com a campeira chegando
    na tábua de pouso), o canal cheio até o favo "?" e três canais secos até os favos A, B e C."""
    W, H = 390, 300; chao = 296
    q = Quadro(W, H, esc, semente=33); q.kl = .6
    cx = caixa(q, 100, 44, 372, 270, chao, k=.42); ib = next(cx)
    favo_pendente(q, ib, sem=3)
    next(cx, None)
    G, R = (196, 156), 30
    canal(q, [(102, 252), (140, 250), (170, 210), G], "cheio", 14)
    ops = [(320, 92), (330, 156), (320, 220)]
    for o in ops: canal(q, [G, o], "seco", 14)
    gatilho(q, *G, R, 10)
    for k, ((ox, oy), l) in enumerate(zip(ops, "ABC")): encaixe(q, ox, oy, l, 20, k, 9)
    honey(q, Pose(100, 270 - 11 - 188*.2, .2, espelho=True))               # a campeira na tábua de pouso, chegando ao alvado
    honey(q, Pose(150, 50, .24, 12), humor="aponta")
    q.moldura(10)
    q.acabar(); q.salvar(saida, saida=2)
    return q

if __name__ == "__main__":
    import time; t = time.time()
    cena(sys.argv[1] if len(sys.argv) > 1 else "/tmp/cena.png", float(sys.argv[2]) if len(sys.argv) > 2 else 2)
    print(f"{time.time()-t:.1f}s")
