"""Os bichos da Cooperativa Melia em encáustica gráfica: poucas formas grandes de cera chapada (deslocadas do risco),
risco grosso e confiante de sgraffito nos contornos, fino nos detalhes. Anatomia a partir da vista lateral de cada espécie.
Honeybee: operária de Apis mellifera (cabeça escura menor que o tórax, olho em rim, tórax peludo acastanhado,
abdome em faixas com franja de pelo). Gui: mamangava Xylocopa frontalis, fêmea (robusta, preta, tórax largo e peludo,
asas violáceas mais curtas que o abdome, pernas grossas peludas). Jade: jataí Tetragonisca angustula (delgada,
cabeça e tórax escuros, abdome amarelo-claro, asas maiores que o corpo, tíbia traseira alargada).
Dona Neide: beija-flor-tesoura Eupetomena macroura. Todo inseto tem duas antenas cotoveladas (a do lado de lá
mais fina e clara). Escala: Gui = 2 x Honeybee; Jade = 0,5 x Honeybee. Cabeça à esquerda; a Pose espelha."""
import numpy as np
from grafica import forma, aberto, circ, elip, poli, reta, mistura, Pose

L, F = 5.0, 2.4          # risco dos contornos principais e dos detalhes (px de tela, o mesmo em todos)
CAB_APIS = mistura("propolis", "grafite2", .4)
PELO_APIS = mistura("propolis", "grafite2", .25)      # tórax castanho-escuro
PELO_LUZ = mistura("mel3", "propolis", .4)

def lobos(cx, cy, r, n=14, amp=.10, rot=0, ry=None):
    """contorno de massa peluda (pelo como massa, não espinho)"""
    ry = ry or r
    return [(cx + r*(1 + amp*(1 if i % 2 else -1))*np.cos(2*np.pi*i/n + rot), cy + ry*(1 + amp*(1 if i % 2 else -1))*np.sin(2*np.pi*i/n + rot)) for i in range(n)]
def fecha(pts): return aberto(list(pts) + [pts[0]])
def perna(q, T, pts, larg, c="grafite"):
    q.risco(aberto(pts), larg, T=T, c=c, falha=0, var=.2)
def tufos(q, T, pts, larg=F, c="grafite"):
    q.risco("".join(reta(p) for p in pts), larg, T=T, c=c, falha=0, labio=False)
def antena(q, T, pts, larg, longe=False):
    """antena cotovelada: escapo comprido e flagelo; a do lado de lá mais fina e clara"""
    c = "grafite2" if longe else "grafite"; k = .75 if longe else 1
    q.risco(aberto(pts[:2]), larg*k, T=T, c=c, falha=0); q.risco(aberto(pts[1:]), larg*.88*k, T=T, c=c, falha=0)

def franja(q, T, pts, n, comp, larg=F, c="grafite", centro=None, de=0, ate=1):
    """pelo como franja densa no contorno: muitos riscos curtos que saem para fora (só no trecho de..ate do contorno)"""
    P = np.array(pts, float); cx, cy = centro or P.mean(0); m = len(P); out = []
    for k in range(n):
        t = de + (ate - de)*k/max(n-1, 1); u = t*m; i = int(u) % m; f = u - int(u)
        p = P[i]*(1-f) + P[(i+1) % m]*f; v = p - (cx, cy); v = v/(np.hypot(*v) + 1e-9)
        Lk = comp*(.75 + .35*((k*7) % 5)/4)
        out.append([tuple(p - v*Lk*.35), tuple(p + v*Lk*.65)])
    tufos(q, T, out, larg, c)

# ---------------------------------------------------------------- Honeybee
# antena cotovelada: escapo reto para cima (até o cotovelo) e flagelo dobrado para a frente, em ângulo nítido
ANT_HONEY = {"normal": ([(50, 96), (44, 62), (18, 70), (4, 86)], [(55, 94), (52, 60), (28, 62), (14, 74)]),
             "aponta": ([(50, 96), (44, 62), (16, 62), (-6, 62)], [(55, 94), (52, 60), (26, 56), (6, 54)]),
             "feliz": ([(50, 96), (44, 62), (26, 44), (16, 30)], [(55, 94), (52, 60), (36, 42), (28, 28)]),
             "preocupa": ([(50, 96), (44, 62), (24, 80), (16, 98)], [(55, 94), (52, 60), (32, 76), (24, 92)])}
def honey(q, T, humor="normal"):
    """operária de lado (caixa 0..270 x 40..190; pés em y ~ 188): cabeça escura com olho oval lateral,
    tórax castanho-escuro peludo, abdome âmbar em faixas, corbícula com pólen na tíbia de trás"""
    for P in ([(106, 134), (98, 154), (90, 174), (84, 186)], [(126, 138), (140, 160), (136, 178), (134, 188)], [(144, 136), (176, 152), (198, 172), (214, 186)]):
        perna(q, T, [(x+9, y-3) for x, y in P], F*1.1, "grafite3")
    ab = [(150, 102), (178, 84), (214, 80), (246, 92), (266, 114), (264, 138), (242, 152), (204, 152), (170, 140), (152, 122)]
    mab = q.campo(forma(ab), mistura("mel", "propolis", .35), T=T)                 # faixas castanho-alaranjadas e escuras
    for x in (190, 220, 248):
        q.campo(poli([(x-6, 60), (x+10, 60), (x+20, 170), (x+4, 170)]), mistura("grafite2", "propolis", .35), T=T, op=.95, clip=mab, desl=(1.5, -1))
    tor = lobos(112, 102, 40, 30, .025)
    q.campo(forma(tor), PELO_APIS, T=T)
    antena(q, T, ANT_HONEY[humor][1], L*.8, longe=True)
    cab = [(64, 74), (80, 80), (88, 102), (84, 124), (68, 136), (52, 130), (44, 108), (48, 86)]
    q.campo(forma(cab), "propolis", T=T)
    olho = [(64, 78), (80, 82), (88, 100), (86, 122), (76, 134), (66, 122), (66, 98)]                     # olho composto lateral, grande, em rim, encostado na nuca
    q.campo(forma(olho), "grafite", T=T)
    for x, y in ((58, 78), (64, 75)): q.campo(circ(x, y, 2.2), "mel2", T=T, desl=(0, 0), derrete=.2)
    perna(q, T, [(100, 132), (88, 152), (78, 172), (70, 188)], L*.85)
    perna(q, T, [(122, 138), (136, 158), (130, 176), (126, 190)], L*.85)
    perna(q, T, [(142, 136), (174, 152), (196, 172), (214, 188)], L*.95)
    pol = [(170, 148), (190, 154), (196, 168), (180, 166)]
    q.campo(forma(pol), "mel2", T=T, desl=(1.5, -1)); q.risco(fecha(pol), F, T=T)
    asa = [(118, 74), (150, 58), (200, 46), (244, 44), (262, 54), (246, 64), (200, 72), (150, 82)]
    asa2 = [(134, 84), (178, 76), (220, 72), (232, 80), (202, 88), (152, 90)]
    q.campo(forma(asa), "crua", T=T, op=.55, desl=(2, -2)); q.campo(forma(asa2), "crua", T=T, op=.4, desl=(2, -2))
    q.risco(fecha(ab), L, T=T)
    q.risco(fecha(tor), L, T=T)
    franja(q, T, tor, 26, 8, F, de=.55, ate=1.05, centro=(112, 102))
    q.risco(fecha(cab), L, T=T)
    q.risco(aberto([(48, 126), (40, 134), (44, 140)]), F*1.1, T=T, falha=0)          # mandíbula fechada (só o risco)
    antena(q, T, ANT_HONEY[humor][0], L*.9)
    q.risco(fecha(asa), F*1.1, T=T); q.risco(fecha(asa2), F*.9, T=T)
    q.risco(aberto([(200, 49), (234, 47), (250, 54), (228, 59), (200, 56)]) + reta([(150, 66), (200, 56)]) + reta([(166, 76), (212, 62)]) + reta([(184, 58), (188, 70)]), F*.8, T=T)

def avatar(q, x, y, tam, humor="normal"):
    """o retrato: a Honeybee de frente, inteira até o tórax, dentro de um alvéolo: antenas claras sobre fundo claro,
    asas aparecendo dos lados, um pouco da faixa do abdome embaixo (lê "abelha" a 40 px)"""
    from grafica import hexa, hsuave, hx
    ext = hexa(x, y, tam/2, 0); inn = hexa(x, y, tam/2*.84, 0)
    q.campo(hx(ext, .16), "crua2", desl=(2, -1.5)); q.campo(hx(inn, .14), "crua", desl=(0, 0))
    q.recorte = q.mask(hx(inn, .14))
    k = tam*.84/250; honey_rosto(q, Pose(x - 100*k, y - 140*k, k), humor)
    q.recorte = None
    q.risco(hsuave(ext, .16), L)

def honey_rosto(q, T, humor="normal"):
    """de frente (caixa 0..200 x 0..250): cabeça escura em triângulo arredondado, olhos ovais nos lados com brilho,
    três ocelos, antenas do centro da face; tórax castanho peludo, asas dos lados e a primeira faixa do abdome embaixo"""
    for s in (-1, 1):
        asa = [(100+s*40, 176), (100+s*96, 132), (100+s*118, 150), (100+s*104, 190), (100+s*58, 206)]
        q.campo(forma(asa), "crua2", T=T, op=.85, desl=(2, -2)); q.risco(fecha(asa), F*1.2, T=T)
    ab = [(56, 232), (100, 222), (144, 232), (150, 262), (50, 262)]
    q.campo(forma(ab), "mel", T=T); q.campo(poli([(40, 244), (160, 244), (160, 262), (40, 262)]), mistura("grafite2", "propolis", .25), T=T, op=.9, clip=q.mask(forma(ab), T))
    q.risco(fecha(ab), L, T=T)
    om = lobos(100, 192, 56, 30, .025, ry=40)
    q.campo(forma(om), PELO_APIS, T=T)
    q.risco(fecha(om), L, T=T); franja(q, T, om, 30, 9, F, centro=(100, 192))
    cab = [(100, 64), (136, 70), (154, 96), (148, 128), (126, 156), (100, 164), (74, 156), (52, 128), (46, 96), (64, 70)]
    q.campo(forma(cab), mistura("propolis", "grafite2", .55), T=T)
    for s in (-1, 1):
        o = [(100+s*40, 74), (100+s*52, 84), (100+s*54, 112), (100+s*46, 136), (100+s*40, 124), (100+s*38, 98)]       # olhos nos lados, rente ao contorno
        q.campo(forma(o), "grafite", T=T, desl=(1.5, -1))
        q.risco(aberto([(100+s*14, 152), (100+s*8, 160), (100+s*3, 158)]), F*1.1, T=T, falha=0)      # mandíbula
    for x, y in ((100, 74), (90, 82), (110, 82)): q.campo(circ(x, y, 3), "mel2", T=T, desl=(0, 0), derrete=.2)
    q.risco(fecha(cab), L, T=T)
    for s in (-1, 1):
        ab_ = {"normal": [(100+s*6, 118), (100+s*18, 60), (100+s*36, 30), (100+s*54, 26)],
               "feliz": [(100+s*6, 118), (100+s*18, 60), (100+s*30, 26), (100+s*40, 10)],
               "preocupa": [(100+s*6, 118), (100+s*18, 60), (100+s*38, 42), (100+s*52, 50)]}[humor]
        antena(q, T, ab_, L*.85)

# ---------------------------------------------------------------- Gui
def gui(q, T, humor="normal"):
    """mamangava de lado (caixa 0..300 x 40..215; pés em y ~ 212): como um grande zangão preto. Tórax redondo
    muito peludo (franja densa), abdome largo, curto e arredondado, preto brilhante de reflexo azul, colado na massa
    do tórax; cabeça menor que o tórax com olho oval lateral; duas asas escuras violáceas iguais, mais curtas que o abdome;
    seis pernas grossas e peludas"""
    for P in ([(104, 150), (92, 174), (84, 196), (78, 210)], [(128, 156), (148, 180), (146, 200), (144, 212)], [(156, 152), (196, 170), (220, 192), (236, 210)]):
        perna(q, T, [(x+10, y-3) for x, y in P], L*1.2, "grafite3")
    ab = [(150, 92), (186, 76), (230, 78), (260, 96), (270, 128), (260, 160), (230, 178), (190, 178), (160, 162), (150, 128)]
    mab = q.campo(forma(ab), mistura("grafite", "aco", .2), T=T)                     # abdome curto e largo, preto fosco, sem reflexo
    q.risco(aberto([(196, 80), (186, 128), (198, 176)]) + aberto([(234, 82), (226, 128), (236, 174)]), F*1.3, T=T, clip=mab)   # segmentos sugeridos
    antena(q, T, [(52, 98), (48, 82), (36, 76), (28, 80)], L*.85, longe=True)
    tor = lobos(118, 112, 52, 34, .022)
    q.campo(forma(tor), "grafite", T=T)
    cab = [(60, 82), (80, 90), (86, 112), (80, 138), (64, 150), (48, 144), (40, 120), (44, 96)]
    q.campo(forma(cab), "grafite", T=T)
    olho = [(58, 86), (76, 90), (86, 112), (82, 138), (68, 146), (58, 126), (56, 104)]                 # olho composto grande, na lateral da cabeça
    q.campo(forma(olho), mistura("grafite3", "propolis", .35), T=T)
    for i, P in enumerate([[(100, 148), (86, 172), (76, 194), (68, 212)], [(124, 156), (144, 180), (140, 200), (138, 214)], [(150, 152), (190, 170), (214, 192), (232, 212)]]):
        perna(q, T, P, L*(1.6 if i < 2 else 1.9))
        a, b = np.array(P[1], float), np.array(P[2], float); n = np.array([-(b-a)[1], (b-a)[0]])/np.hypot(*(b-a))
        tufos(q, T, [[tuple(a + (b-a)*t), tuple(a + (b-a)*t + n*(10 if i == 2 else 7))] for t in (.15, .35, .55, .75, .95)], F)
    viol = mistura("grafite", "violeta", .28)
    for dy in (6, 0):                                               # as duas asas, iguais, dobradas sobre o dorso
        asa = [(132, 74+dy), (176, 62+dy), (224, 60+dy), (252, 70+dy), (240, 84+dy), (196, 90+dy), (150, 88+dy)]
        q.campo(forma(asa), viol, T=T, op=.82, desl=(2, -2)); q.risco(fecha(asa), F*1.1, T=T)
    q.risco(fecha(ab), L, T=T)
    franja(q, T, ab, 18, 8, F, centro=(210, 128), de=.45, ate=.95)
    q.risco(fecha(tor), L, T=T)
    franja(q, T, tor, 60, 11, F*1.1, centro=(118, 112))
    q.risco(fecha(cab), L, T=T)
    q.risco(aberto([(50, 144), (46, 154), (54, 160)]), F*1.3, T=T)
    antena(q, T, [(46, 100), (40, 80), (24, 74), (14, 82)], L*.9)

# ---------------------------------------------------------------- Jade
def _jade_corpo(q, T, voando=False):
    """jataí: esguia; cabeça e tórax pretos (formas distintas), abdome amarelo-claro liso, pernas claras"""
    clara = mistura("mel3", "mel2", .4)
    if voando:
        pernas = [[(62, 102), (60, 118), (54, 128)], [(74, 104), (80, 120), (82, 130)]]; tib = [(84, 102), (98, 118)]
    else:
        pernas = [[(60, 102), (52, 120), (44, 136)], [(72, 104), (80, 122), (78, 138)]]; tib = [(84, 102), (102, 114)]
    ab = [(88, 88), (120, 82), (152, 86), (168, 96), (156, 104), (122, 106), (94, 100)]
    q.campo(forma(ab), mistura("mel2", "crua", .4), T=T)
    antena(q, T, [(32, 80), (28, 58), (16, 50), (6, 54)], F*1.2, longe=True)
    tor = lobos(70, 92, 18, 18, .03, ry=15)
    q.campo(forma(tor), "grafite", T=T)
    cab = [(36, 78), (48, 80), (52, 94), (44, 106), (30, 104), (24, 92)]
    q.campo(forma(cab), "grafite", T=T)
    for P in pernas: perna(q, T, P, F*1.3, clara)
    perna(q, T, tib, F*1.4, clara)
    a = np.array(tib[1], float); d = a - np.array(tib[0], float); d = d/np.hypot(*d); n = np.array([-d[1], d[0]])
    tb = [tuple(a), tuple(a + d*18 + n*5), tuple(a + d*22 - n*2), tuple(a + d*4 - n*3)]
    q.campo(forma(tb), clara, T=T, desl=(1, -1)); q.risco(fecha(tb), F, T=T)
    q.risco(aberto([tuple(a + d*22 - n*2), tuple(a + d*30 + n*2)]), F*1.1, T=T, c=clara)
    q.risco(fecha(ab), L*.8, T=T); q.risco(fecha(tor), L*.8, T=T); q.risco(fecha(cab), L*.8, T=T)
    antena(q, T, [(28, 84), (20, 62), (8, 56), (0, 62)], F*1.2)
def jade(q, T, humor="normal"):
    """jataí guarda pousada (caixa 0..190 x 40..140; pés em y ~ 138): asas só um pouco além do abdome"""
    _jade_corpo(q, T)
    asa = [(64, 76), (104, 56), (156, 48), (196, 54), (204, 66), (176, 76), (110, 82)]
    q.campo(forma(asa), "#fffaf0", T=T, op=.6, desl=(2, -2))
    q.risco(fecha(asa), F, T=T); q.risco(aberto([(104, 62), (150, 56), (186, 60)]), F*.7, T=T)
def jade_voando(q, T):
    """guarda pairando: as asas erguidas (uma nítida e o véu da batida)"""
    q.campo(forma([(74, 80), (110, 48), (160, 26), (186, 30), (166, 54), (96, 86)]), "#fffaf0", T=T, op=.35, desl=(1, -1))
    asa = [(70, 78), (88, 40), (118, 6), (144, 0), (140, 20), (108, 60), (86, 84)]
    q.campo(forma(asa), "#fffaf0", T=T, op=.65, desl=(1, -1)); q.risco(fecha(asa), F, T=T)
    _jade_corpo(q, T, voando=True)

# ---------------------------------------------------------------- Dona Neide
def neide(q, T, humor="normal"):
    """beija-flor-tesoura pairando (caixa 0..330 x -20..400; ponta do bico em (8, 104)): cabeça, pescoço e peito
    azul-violeta; corpo verde metálico, alongado; cauda longa e bifurcada azul-aço escuro; asas de troquilídeo em batida"""
    sombra = [(150, 120), (196, 134), (240, 148), (280, 166), (292, 176), (276, 178), (234, 168), (190, 158), (156, 138)]
    q.campo(forma(sombra), mistura("grafite3", "verde", .2), T=T, op=.3, desl=(0, 0))
    aco = mistura("aco", "grafite", .35)
    for (tx, ty), (bx, by), larg in (((318, 392), (206, 214), 9), ((246, 404), (198, 220), 9), ((270, 300), (204, 216), 7), ((236, 306), (198, 220), 7)):
        nx, ny = -(ty-by), tx-bx; n = np.hypot(nx, ny); nx, ny = nx/n, ny/n
        pena = [(bx+nx*larg, by+ny*larg), ((bx+tx)/2+nx*larg*.7, (by+ty)/2+ny*larg*.7), (tx+nx*2, ty+ny*2), (tx, ty+2), ((bx+tx)/2-nx*larg*.6, (by+ty)/2-ny*larg*.6), (bx-nx*larg, by-ny*larg)]
        q.campo(forma(pena), aco if larg == 9 else mistura(aco, "grafite", .3), T=T)
        q.risco(fecha(pena), F*1.1, T=T); q.risco(aberto([(bx, by), (tx, ty)]), F*.6, T=T, c="grafite2")
    corpo = [(100, 92), (136, 106), (174, 136), (200, 172), (212, 210), (200, 226), (182, 214), (152, 182), (122, 150), (98, 124)]
    mc = q.campo(forma(corpo), "verde", T=T)
    cab = [(72, 78), (96, 74), (114, 88), (120, 110), (112, 132), (94, 134), (78, 118), (66, 98)]
    q.campo(forma(cab + [(140, 150), (156, 176), (120, 160)]), "azul", T=T)                                # cabeça, pescoço e peito
    q.campo(forma([(84, 112), (112, 118), (140, 152), (158, 180), (132, 170), (100, 140)]), "violeta", T=T, op=.75, desl=(1, 1))
    arcos = []
    for j, y in enumerate(range(130, 220, 13)):
        for x in range(118 + j*10, 206, 16): arcos.append(f"M{x-5:.1f} {y:.1f}Q{x:.1f} {y+5:.1f} {x+5:.1f} {y:.1f}")
    q.risco("".join(arcos), F*.75, T=T, clip=mc, labio=False, op=.6, c="folha2")
    asa = [(148, 118), (150, 88), (160, 50), (178, 18), (200, -4), (214, -12), (216, -2), (208, 16), (194, 44), (180, 76), (168, 104), (162, 122)]
    q.campo(forma(asa), mistura("grafite2", "verde", .25), T=T, op=.92)
    q.risco(fecha(asa), F*1.2, T=T)
    q.risco(aberto([(158, 100), (170, 62), (190, 24), (208, -2)]) + reta([(182, 38), (198, 26)]) + reta([(174, 60), (190, 46)]) + reta([(168, 82), (182, 68)]), F*.7, T=T, c="grafite3", labio=False)
    q.risco(aberto(sombra[2:6]), F, T=T, op=.5)
    q.risco(aberto(corpo[1:] + [corpo[0]]), L, T=T)
    q.risco(fecha(cab), L, T=T)
    q.risco(aberto([(194, 220), (192, 232), (202, 234)]), F, T=T)
    q.campo(poli([(70, 92), (8, 102), (8, 106), (72, 102)]), "grafite", T=T, desl=(0, 0), derrete=.2)
    q.risco(aberto([(70, 92), (36, 98), (8, 104)]) + aberto([(72, 102), (40, 104), (8, 105)]), F*.9, T=T, falha=0)
    q.campo(circ(90, 96, 5), "#151312", T=T, desl=(0, 0), derrete=.2)
    q.campo(circ(100, 94, 2.2), "#fffaf0", T=T, desl=(0, 0), derrete=.1)          # mancha pós-ocular pequena

def neide_pousada(q, T):
    """beija-flor-tesoura pousado num galho (caixa -40..200 x 40..340; pés em (98, 214)): de pé, cabeça erguida,
    bico reto para a frente, cabeça/pescoço/peito azul-violeta, corpo verde, asa fechada ao longo do corpo,
    cauda longa e bifurcada azul-aço caindo para trás; pés segurando o galho"""
    aco = mistura("aco", "grafite", .35)
    for (tx, ty), (bx, by), larg in (((178, 336), (122, 206), 8), ((140, 340), (114, 208), 8)):
        nx, ny = -(ty-by), tx-bx; n = np.hypot(nx, ny); nx, ny = nx/n, ny/n
        pena = [(bx+nx*larg, by+ny*larg), ((bx+tx)/2+nx*larg*.6, (by+ty)/2+ny*larg*.6), (tx, ty), ((bx+tx)/2-nx*larg*.5, (by+ty)/2-ny*larg*.5), (bx-nx*larg, by-ny*larg)]
        q.campo(forma(pena), aco, T=T); q.risco(fecha(pena), F*1.1, T=T)
    corpo = [(66, 104), (96, 98), (124, 120), (136, 158), (130, 196), (112, 214), (86, 208), (70, 180), (62, 140)]
    q.campo(forma(corpo), "verde", T=T)
    q.campo(forma([(52, 70), (76, 54), (98, 66), (100, 96), (92, 130), (80, 166), (66, 150), (58, 118), (46, 92)]), "azul", T=T)
    q.campo(forma([(64, 110), (84, 104), (88, 140), (78, 168), (66, 150)]), "violeta", T=T, op=.8, desl=(1, 1))
    asa = [(102, 110), (128, 130), (150, 180), (166, 236), (156, 242), (130, 196), (104, 150)]
    q.campo(forma(asa), mistura("grafite2", "verde", .3), T=T); q.risco(fecha(asa), F*1.2, T=T)
    q.risco(aberto([(112, 140), (138, 190), (156, 232)]), F*.7, T=T, c="grafite3")
    q.risco(fecha(corpo), L, T=T)
    cab = [(52, 70), (76, 54), (98, 66), (100, 96), (84, 110), (60, 104), (46, 88)]
    q.risco(fecha(cab), L, T=T)
    q.campo(poli([(50, 80), (-30, 84), (-30, 87), (50, 90)]), "grafite", T=T, desl=(0, 0), derrete=.2)
    q.risco(aberto([(50, 80), (-30, 85)]) + aberto([(50, 90), (-30, 86)]), F*.9, T=T)
    q.campo(circ(66, 76, 5), "#151312", T=T, desl=(0, 0), derrete=.2); q.campo(circ(76, 74, 2), "#fffaf0", T=T, desl=(0, 0), derrete=.1)
    for x in (90, 106):                                                    # pés segurando o galho, abaixo do ventre
        q.risco(aberto([(x, 204), (x - 2, 228)]) + aberto([(x - 12, 230), (x + 6, 230)]) + aberto([(x + 6, 230), (x + 10, 236)]), F*1.5, T=T)

BICHO = {"honey": honey, "gui": gui, "neide": neide, "jade": jade}
