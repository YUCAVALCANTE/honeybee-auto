"""A Honeybee redesenhada a partir da prancha aprovada (bichos.png), na resolução própria do quadro de 600 x 450
(nada de ampliar um desenho pequeno). Operária de Apis mellifera de lado, cabeça à esquerda:
- cabeça castanho-escura arredondada, olho composto grande em rim com dois brilhos (a cara simpática) e boca pequena;
- duas antenas cotoveladas IGUAIS (o mesmo escapo e o mesmo flagelo), a do lado de lá deslocada e mais clara;
- tórax peludo castanho, de onde saem as seis pernas, curtas (fêmur, tíbia, tarso), as do lado de lá mais claras;
- abdome âmbar com três faixas escuras e ferrão curto;
- asas de cera translúcida (campo claro e leitoso com nervuras), nunca só o contorno.
As poses mudam antenas, pernas, asas, boca e o ângulo do corpo; o desenho é um só."""
import math
import numpy as np
from grafica import forma, aberto, circ, elip, poli, reta, mistura, Pose

L, F = 5.4, 2.6
CAB = mistura("propolis", "grafite2", .45)
PELO = mistura("propolis", "grafite2", .2)
PELO_LUZ = mistura("propolis", "mel3", .45)
ABD = mistura("mel", "mel3", .25)
FAIXA = mistura("grafite2", "propolis", .3)
ASA = mistura("crua", "#ffffff", .55)
CLARA = "grafite3"

def fecha(p): return aberto(list(p) + [p[0]])
def _elipse(cx, cy, rx, ry, ang, n=28):
    a = math.radians(ang); c, s = math.cos(a), math.sin(a)
    return [(cx + rx*math.cos(t)*c - ry*math.sin(t)*s, cy + rx*math.cos(t)*s + ry*math.sin(t)*c) for t in np.linspace(0, 2*math.pi, n, endpoint=False)]
def _lobos(cx, cy, r, n=30, amp=.03, ry=None):
    ry = ry or r
    return [(cx + r*(1 + amp*(1 if i % 2 else -1))*math.cos(2*math.pi*i/n), cy + ry*(1 + amp*(1 if i % 2 else -1))*math.sin(2*math.pi*i/n)) for i in range(n)]
def _franja(q, T, pts, n, comp, larg, centro, de=0., ate=1., c="grafite"):
    P = np.array(pts, float); m = len(P); out = []
    for k in range(n):
        t = de + (ate - de)*k/max(n - 1, 1); u = t*m; i = int(u) % m; f = u - int(u)
        p = P[i]*(1 - f) + P[(i + 1) % m]*f; v = p - centro; v = v/(np.hypot(*v) + 1e-9)
        Lk = comp*(.8 + .3*((k*7) % 5)/4)
        out.append(reta([tuple(p - v*Lk*.3), tuple(p + v*Lk*.7)]))
    q.risco("".join(out), larg, T=T, c=c)

# ---------------------------------------------------------------- as poses
BASE_ANT = (150, 184)                    # onde a antena de cá nasce (testa); a de lá nasce 18 px atrás e 5 acima
LADO = (18, -5)
PERNAS_PE = {"d": [(250, 262), (226, 300), (232, 336), (216, 360)],
             "m": [(286, 272), (298, 310), (290, 344), (300, 361)],
             "t": [(318, 264), (352, 298), (354, 336), (376, 360)]}
POSES = {
    "atenta": dict(ant=[(132, 126), (100, 106), (74, 112)], pernas=PERNAS_PE, asas="dobrada", boca="sorri", ang=0),
    # aponta: o corpo inclinado para a frente, a perna da frente esticada para além do rosto, com a ponta aberta em "dedo";
    # as duas antenas esticadas na mesma direção e o olhar para a frente
    "aponta": dict(ant=[(122, 150), (84, 142), (40, 142)], ant2=[(126, 146), (90, 132), (48, 126)], acima=[(250, 262), (206, 300), (134, 276), (66, 214)], dedo=True,
                   pernas={**PERNAS_PE, "d": [(250, 262), (232, 300), (236, 336), (222, 360)]}, asas="dobrada", boca="aberta", ang=-6, olho="frente"),
    "pensa": dict(ant=[(138, 124), (112, 96), (96, 104)], ant2=[(140, 126), (116, 100), (90, 98)], enrola=True,
                  pernas={**PERNAS_PE, "d": [(250, 262), (222, 296), (182, 300), (160, 278)]}, asas="dobrada", boca="pensa", ang=-6, olho="cima"),
    # aponta aflita (o erro): a perna esticada para a resposta e a cara de preocupada bem marcada
    "aponta_aflita": dict(ant=[(134, 160), (108, 164), (90, 206)], ant2=[(138, 158), (118, 162), (106, 202)], acima=[(250, 262), (206, 300), (134, 276), (66, 214)], dedo=True,
                   pernas={**PERNAS_PE, "d": [(250, 262), (232, 300), (236, 336), (222, 360)]}, asas="baixa", boca="ondula", sobrancelha=True, suor=True, ang=-2, olho="frente"),
    # preocupa: antenas caídas, sobrancelha erguida e torta, a perna da frente na boca, boca ondulada, gota de suor, asas baixas
    "preocupa": dict(ant=[(138, 164), (112, 166), (92, 214)], ant2=[(142, 162), (122, 164), (108, 210)], acima=[(250, 262), (214, 296), (170, 290), (150, 268)],
                     pernas={**PERNAS_PE, "d": [(250, 262), (226, 300), (222, 334), (210, 358)]}, asas="baixa", boca="ondula", sobrancelha=True, suor=True, ang=7, olho="baixo"),
    "comemora": dict(ant=[(140, 124), (126, 90), (128, 62)], acima=[(250, 262), (200, 298), (126, 266), (112, 224)], pernas={"d": [(252, 262), (240, 296), (232, 326), (238, 346)],
                     "m": [(286, 272), (300, 306), (292, 334), (302, 350)], "t": [(318, 264), (350, 294), (356, 326), (378, 342)]},
                     asas="aberta", boca="aberta", ang=-10),
    "voa": dict(ant=[(128, 130), (98, 112), (70, 116)], pernas={"d": [(250, 262), (238, 288), (220, 300)], "m": [(286, 272), (284, 300), (272, 316)],
                "t": [(318, 264), (346, 292), (354, 318)]}, asas="voo", boca="sorri", ang=-14),
}

def _antena(q, T, base, pts, larg, c, enrola=False):
    P = [base] + list(pts)
    q.risco(reta(P[:2]), larg, T=T, c=c)                                     # escapo reto
    fl = P[1:]
    if enrola: fl = fl + [(fl[-1][0] + 10, fl[-1][1] + 12), (fl[-1][0] + 18, fl[-1][1] + 2)]
    q.risco(aberto(fl), larg*.9, T=T, c=c)                                   # flagelo dobrado no cotovelo
    x, y = fl[-1]; q.campo(circ(x, y, larg*.75), c, T=T, desl=(0, 0), derrete=.2)

def _perna(q, T, P, larg, c, polen=False):
    q.risco(reta(P[:2]), larg*1.25, T=T, c=c)                               # fêmur grosso
    q.risco(aberto(P[1:]), larg, T=T, c=c)                                  # tíbia e tarso
    if polen:
        a, b = np.array(P[1], float), np.array(P[2], float); m = a*.45 + b*.55
        q.campo(elip(m[0], m[1], 15, 10, math.degrees(math.atan2(*(b - a)[::-1]))), "mel2", T=T, desl=(1.5, -1))
        q.risco(aberto(_elipse(m[0], m[1], 15, 10, math.degrees(math.atan2(*(b - a)[::-1])), 16) + [_elipse(m[0], m[1], 15, 10, math.degrees(math.atan2(*(b - a)[::-1])), 16)[0]]), F, T=T)

def _asas(q, T, tipo):
    if tipo in ("dobrada", "baixa"):
        dy = 10 if tipo == "baixa" else 0
        a1 = [(300, 166), (346, 134 + dy), (414, 114 + dy), (480, 112 + dy*1.4), (504, 124 + dy*1.4), (482, 140 + dy), (404, 158 + dy*.6), (334, 176)]
        a2 = [(318, 180), (378, 164 + dy*.6), (440, 160 + dy*.8), (462, 172 + dy*.8), (420, 186 + dy*.4), (352, 190)]
        ner = [[(330, 168), (404, 140 + dy*.8), (476, 122 + dy*1.3)], [(368, 154 + dy*.6), (420, 150 + dy*.6)], [(350, 182), (440, 168 + dy*.7)]]
    else:
        a1 = [(300, 162), (310, 118), (340, 62), (382, 28), (414, 26), (420, 46), (398, 96), (352, 150)]
        a2 = [(320, 172), (360, 128), (412, 92), (446, 88), (450, 104), (408, 140), (350, 180)]
        ner = [[(316, 150), (346, 92), (396, 40)], [(330, 116), (374, 108)], [(344, 166), (410, 112), (440, 98)]]
        if tipo == "voo":                                                   # o véu da batida: a mesma asa, mais apagada, abaixada
            for dx, dy, op in ((26, 64, .22), (14, 34, .3)):
                g = [(x + dx*(i/len(a1)), y + dy*((y < 150) and 1 or .2)) for i, (x, y) in enumerate(a1)]
                q.campo(forma(g), ASA, T=T, op=op, desl=(0, 0), derrete=.8)
    q.campo(forma(a2), ASA, T=T, op=.62, desl=(2, -2))
    q.campo(forma(a1), ASA, T=T, op=.7, desl=(2, -2))
    q.risco(fecha(a2), F*1.05, T=T); q.risco(fecha(a1), F*1.15, T=T)
    q.risco("".join(aberto(n) if len(n) > 2 else reta(n) for n in ner), F*.7, T=T, c=CLARA)
    # o brilho da cera da asa: um traço leitoso ao longo da borda de ataque
    x0, y0 = a1[1]; x1, y1 = a1[3]
    q.risco(aberto([(x0 + 6, y0 + 8), ((x0 + x1)/2 + 4, (y0 + y1)/2 + 10), (x1 - 8, y1 + 10)]), 3.2, T=T, c="#fffdf6", op=.85)

def operaria(q, T, pose="atenta"):
    P = POSES[pose]; ant = P["ant"]; ant2 = P.get("ant2", ant)
    lado = lambda pts: [(x + LADO[0], y + LADO[1]) for x, y in pts]
    # pernas do lado de lá (mais claras, atrás do corpo)
    for k, pts in P["pernas"].items(): _perna(q, T, lado(pts), F*1.2, CLARA)
    # antena do lado de lá: o mesmo desenho, deslocado
    _antena(q, T, lado([BASE_ANT])[0], lado(ant2), L*.72, CLARA)
    # abdome em faixas
    ab = _elipse(416, 240, 106, 70, 14)
    mab = q.campo(forma(ab), ABD, T=T)
    a = math.radians(14); u = np.array([math.cos(a), math.sin(a)]); n = np.array([-u[1], u[0]]); c0 = np.array([416., 240.])
    for t0, t1 in ((-.18, .02), (.22, .4), (.58, .74)):
        p = [c0 + u*106*t0 + n*120, c0 + u*106*t1 + n*120, c0 + u*106*t1 - n*120, c0 + u*106*t0 - n*120]
        q.campo(poli([tuple(x) for x in p]), FAIXA, T=T, op=.95, clip=mab, desl=(1.5, -1))
    ponta = c0 + u*106; q.risco(reta([tuple(ponta - u*4), tuple(ponta + u*16 + n*2)]), F*1.3, T=T)
    q.risco(fecha(ab), L, T=T)
    _franja(q, T, ab, 14, 9, F*.9, c0, de=.62, ate=.92)
    # tórax peludo
    tor = _lobos(288, 214, 68, 34, .03)
    q.campo(forma(tor), PELO, T=T)
    q.campo(forma(_lobos(296, 196, 40, 20, .05)), PELO_LUZ, T=T, op=.55, desl=(0, 0), derrete=.9)
    # pernas de cá (do tórax), curtas
    for k, pts in P["pernas"].items(): _perna(q, T, pts, F*1.7, "grafite", polen=(k == "t" and P["asas"] != "voo"))
    q.risco(fecha(tor), L, T=T)
    _franja(q, T, tor, 34, 11, F, np.array([288., 214.]), de=.55, ate=1.08)
    # asas de cera translúcida por cima do dorso
    _asas(q, T, P["asas"])
    # cabeça
    cab = _elipse(184, 228, 54, 60, -12)
    q.campo(forma(cab), CAB, T=T)
    olho = _elipse(200, 214, 23, 37, -10, 22)
    q.campo(forma(olho), "grafite", T=T, desl=(1.5, -1))
    q.risco(aberto(_elipse(200, 214, 15, 28, -10, 14)[3:10]), F*.8, T=T, c="grafite3", op=.7)  # a curva do olho composto
    oy = {"cima": -10, "frente": 0, "baixo": 8}.get(P.get("olho"), 0); ox = {"frente": -5, "baixo": -2}.get(P.get("olho"), 0)
    q.campo(circ(193 + ox, 198 + oy, 7.5), "#fffaf0", T=T, desl=(0, 0), derrete=.15)
    q.campo(circ(203 + ox, 222 + oy, 3.4), "#fffaf0", T=T, desl=(0, 0), derrete=.1)
    q.campo(elip(156, 250, 10, 6, -20), mistura("mel3", "urucum", .3), T=T, op=.55, desl=(0, 0), derrete=.6)   # bochecha
    q.risco(fecha(cab), L, T=T)
    boca = P["boca"]
    if boca == "sorri": q.risco(aberto([(138, 256), (148, 266), (162, 266)]), F*1.2, T=T)
    elif boca == "pensa": q.risco(reta([(142, 264), (158, 262)]), F*1.2, T=T)
    elif boca == "triste": q.risco(aberto([(138, 268), (149, 260), (162, 264)]), F*1.2, T=T)
    elif boca == "ondula": q.risco(aberto([(136, 266), (142, 260), (148, 266), (154, 260), (161, 265)]), F*1.2, T=T)
    elif boca == "aberta":
        b = [(136, 254), (166, 258), (160, 272), (146, 274)]
        q.campo(forma(b), "grafite", T=T, desl=(0, 0), derrete=.3); q.campo(elip(152, 270, 6, 3), "urucum", T=T, op=.8, desl=(0, 0), derrete=.2)
    if P.get("sobrancelha"): q.risco(aberto([(176, 180), (190, 162), (216, 164)]), F*2.0, T=T)   # erguida e torta: a cara de aflita
    if P.get("suor"):                                                     # gota de suor na testa
        g = [(226, 140), (238, 162), (241, 174), (233, 186), (219, 184), (215, 170)]
        q.campo(forma(g), "#cfe6ee", T=T, desl=(0, 0), derrete=.2); q.risco(fecha(g), F*1.1, T=T)
        q.risco(aberto([(219, 168), (220, 176)]), 2.2, T=T, c="#ffffff")
        q.risco(reta([(250, 132), (262, 112)]) + reta([(272, 138), (292, 122)]) + reta([(236, 128), (238, 106)]), F*1.4, T=T)   # traços de aflição
    q.risco(aberto([(132, 244), (126, 252), (130, 258)]), F*1.1, T=T)                    # mandíbula
    if P.get("acima"):                                                    # a perna da frente erguida, por cima de tudo
        _perna(q, T, lado(P["acima"]), F*1.2, CLARA); _perna(q, T, P["acima"], F*(2.3 if P.get("dedo") else 1.9), "grafite")
        if P.get("dedo"):                                                 # a ponta da perna abre em dois "dedos" que mostram o rumo
            x, y = P["acima"][-1]; q.risco(reta([(x, y), (x - 18, y - 12)]) + reta([(x, y), (x - 20, y + 2)]), F*1.8, T=T)
            q.risco(reta([(x - 30, y - 30), (x - 44, y - 40)]) + reta([(x - 34, y - 6), (x - 52, y - 10)]) + reta([(x - 28, y + 18), (x - 44, y + 22)]), F*1.3, T=T)
    if P["asas"] == "voo":                                                # rastro do voo atrás do abdome
        q.risco(reta([(540, 214), (590, 206)]) + reta([(536, 244), (600, 244)]) + reta([(526, 274), (578, 282)]), F*1.1, T=T, c=CLARA)
    # antena de cá
    _antena(q, T, BASE_ANT, ant, L*.85, "grafite", enrola=P.get("enrola", False))

def em_quadro(q, pose, cx, cy, k, ang=0, espelho=False):
    """põe a operária com o centro do corpo (300, 230 do desenho) em (cx, cy), escala k"""
    ang = ang + POSES[pose]["ang"]; a = math.radians(ang); c = (300, 236)
    u = -c[0] if espelho else c[0]
    x0 = cx - k*(u*math.cos(a) - c[1]*math.sin(a)); y0 = cy - k*(u*math.sin(a) + c[1]*math.cos(a))
    operaria(q, Pose(x0, y0, k, ang, espelho), pose)

def rosto(q, x, y, tam, humor="atenta"):
    """retrato de frente para o alvéolo (a prancha aprovada): cabeça com dois olhos grandes, antenas simétricas,
    tórax peludo, asas dos lados e a primeira faixa do abdome"""
    from grafica import hexa, hsuave, hx
    k = tam/250; P = lambda px, py: (x + (px - 100)*k, y + (py - 130)*k)
    for s in (-1, 1):
        asa = [P(100 + s*40, 176), P(100 + s*98, 128), P(100 + s*122, 148), P(100 + s*106, 192), P(100 + s*58, 208)]
        q.campo(forma(asa), ASA, op=.8); q.risco(fecha(asa), F*1.1)
    ab = [P(56, 232), P(100, 222), P(144, 232), P(150, 268), P(50, 268)]
    q.campo(forma(ab), ABD); q.campo(poli([P(40, 246), P(160, 246), P(160, 262), P(40, 262)]), FAIXA, op=.9, clip=q.mask(forma(ab)))
    q.risco(fecha(ab), L)
    om = [P(*p) for p in _lobos(100, 192, 58, 30, .03, ry=42)]
    q.campo(forma(om), PELO); q.risco(fecha(om), L)
    cab = [P(*p) for p in _elipse(100, 112, 54, 52, 0)]
    q.campo(forma(cab), CAB)
    for s in (-1, 1):
        o = [P(*p) for p in _elipse(100 + s*30, 104, 17, 28, s*10, 18)]
        q.campo(forma(o), "grafite", desl=(1, -1))
        q.campo(circ(*P(100 + s*30 - 5, 92), 5.5*k*1.6), "#fffaf0", desl=(0, 0), derrete=.1)
    boca = {"atenta": [P(88, 144), P(100, 152), P(112, 144)], "feliz": [P(84, 140), P(100, 156), P(116, 140)], "preocupa": [P(88, 152), P(100, 145), P(112, 152)]}[humor]
    q.risco(aberto(boca), F*1.2)
    q.risco(fecha(cab), L)
    for s in (-1, 1):
        A = {"atenta": [(100 + s*10, 66), (100 + s*20, 30), (100 + s*44, 22), (100 + s*58, 30)],
             "feliz": [(100 + s*10, 66), (100 + s*20, 30), (100 + s*36, 12), (100 + s*44, -2)],
             "preocupa": [(100 + s*10, 66), (100 + s*20, 30), (100 + s*42, 36), (100 + s*54, 50)]}[humor]
        q.risco(reta([P(*A[0]), P(*A[1])]), L*.8); q.risco(aberto([P(*p) for p in A[1:]]), L*.75)
        q.campo(circ(*P(*A[-1]), 4*k*1.6), "grafite", desl=(0, 0), derrete=.2)


def gui_retrato(q):
    """retrato da mamangava para o alvéolo de 200 px (lê a 60 px): cabeça preta grande de três quartos, olho
    grande cinza-azulado com brilho, boca clara, antenas simétricas, tórax peludo e a asa roxa bem aberta atrás"""
    viol = mistura("violeta", "lilas", .3)
    asa = [(104, 100), (146, 50), (198, 28), (220, 40), (204, 86), (140, 124)]
    q.campo(forma(asa), viol, op=.9); q.risco(fecha(asa), F*1.2)
    q.risco(aberto([(124, 96), (166, 58), (204, 40)]), F*.8, c=mistura("violeta", "crua", .45))
    tor = _lobos(124, 150, 56, 36, .05, ry=50)
    q.campo(forma(tor), "grafite"); q.risco(fecha(tor), L)
    _franja(q, None, tor, 40, 10, F, np.array([124., 150.]), c="grafite")
    cab = _elipse(84, 112, 50, 48, -8)
    q.campo(forma(cab), mistura("grafite", "aco", .12))
    for s, ox in ((-1, 66), (1, 104)):
        o = _elipse(ox, 104, 13 if s < 0 else 15, 21, s*8, 18)
        q.campo(forma(o), mistura("aco", "grafite3", .35), desl=(1, -1))
        q.campo(circ(ox - 4, 96, 4.6), "#fffaf0", desl=(0, 0), derrete=.1)
    q.risco(aberto([(72, 136), (84, 144), (98, 138)]), F*1.4, c=mistura("crua2", "grafite3", .3))
    q.risco(fecha(cab), L)
    for bx, A in ((70, [(70, 70), (60, 42), (40, 32)]), (98, [(98, 70), (108, 42), (128, 32)])):
        q.risco(reta(A[:2]), L*.9); q.risco(reta(A[1:]), L*.85)
