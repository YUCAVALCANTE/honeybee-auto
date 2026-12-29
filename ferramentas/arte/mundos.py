"""As doze células do mapa (img/mundo-01..12.webp, 370 x 336): cada mundo é uma célula de cera da colmeia, com aro
grosso derretido, e dentro dela uma cena curta do assunto, em poucas formas grandes (lê a 120 px).
O fora da célula é transparente. Fechado/aberto/pronto é com o CSS (o desenho é o mesmo)."""
import math
import numpy as np, cv2
from grafica import Quadro, Pose, mistura, forma, aberto, circ, elip, poli, reta, hexa, hsuave, hx
from bichos import honey, jade_voando, L, F
from cena import parede, favo, canal, racha, riscar_hex, pessoa, grade, LW
from letras import texto

W, H = 370, 336
CX, CY, RH = 185, 168, 164          # o hexágono da célula (ponta para cima)

def fecha(p): return reta(list(p) + [p[0]])                  # contorno reto (tábuas, janelas, setas)
def seta(q, a, b, larg=LW*.7, cab=12):
    """seta raspada em grafite de a até b"""
    a, b = np.array(a, float), np.array(b, float); u = (b - a)/np.hypot(*(b - a)); n = np.array([-u[1], u[0]])
    q.risco(reta([tuple(a), tuple(b)]) + reta([tuple(b - u*cab + n*cab*.7), tuple(b), tuple(b - u*cab - n*cab*.7)]), larg)
def cel(q, x, y, R, estado, sem=0):
    """célula do fluxo em tamanho de vinheta (aro proporcional)"""
    if estado == "racha": return racha(q, x, y, R, sem)
    ext, inn = parede(q, x, y, R, sem, aro=max(R*.38, 8))
    cores = {"mel": "mel", "vazia": "crua", "cinza": mistura("crua2", "grafite3", .35), "polen": mistura("mel2", "crua", .2), "escura": "grafite2"}
    q.campo(hx(inn, .2), cores.get(estado, "mel"))
    riscar_hex(q, ext, LW*.9, .22, sem); riscar_hex(q, inn, F*1.2, .16, sem + 50)
    return ext, inn
def tampa(q, x, y, R, sem=0):
    """aprovação humana: célula operculada (tampa de cera abaulada) com a pessoa sobre a tampa"""
    ext, inn = parede(q, x, y, R, sem, aro=max(R*.38, 8))
    q.campo(hx(inn, .2), mistura("crua", "mel2", .3))
    q.risco(f"M{x - R*.78:.1f} {y + R*.2:.1f}Q{x:.1f} {y - R*.5:.1f} {x + R*.78:.1f} {y + R*.2:.1f}", F*1.1)
    pessoa(q, x, y + R*.14, R*.52)
    riscar_hex(q, ext, LW*.9, .22, sem); riscar_hex(q, inn, F*1.2, .16, sem + 50)

# ---------------------------------------------------------------- os motivos (um por mundo, grande, lê a 70 px)
# traço G no contorno do motivo (a 70 px vira ~2,6 px), M nos detalhes internos; nada de 1 px
G, M = 15.0, 10.0
def chapa(q, pts, c, larg=G):
    q.campo(poli(pts), c); q.risco(fecha(pts), larg)
def bola(q, x, y, r, c, larg=G):
    pts = [(x + r*math.cos(t), y + r*math.sin(t)) for t in np.linspace(0, 2*math.pi, 40, endpoint=False)]
    q.campo(forma(pts), c); q.risco(aberto(pts + [pts[0]]), larg)
def hcel(q, x, y, r, c, larg=G):
    pts = hexa(x, y, r, 30); q.campo(poli(pts), c); q.risco(fecha(pts), larg)
def flecha(q, pts, larg=G, cab=26, c="grafite"):
    P = [np.array(p, float) for p in pts]; a, b = P[-2], P[-1]; u = (b - a)/np.hypot(*(b - a)); n = np.array([-u[1], u[0]])
    q.risco(aberto([tuple(p) for p in P]) if len(P) > 2 else reta([tuple(p) for p in P]), larg, c=c)
    q.risco(reta([tuple(b - u*cab + n*cab*.8), tuple(b), tuple(b - u*cab - n*cab*.8)]), larg, c=c)

# os motivos são da colmeia (células, canais de mel, caixas, a guarda da entrada), pintados em cera: demãos chapadas e
# translúcidas, um pouco fora do registro, e o contorno raspado em grafite
import operaria
def abelha(q, pose, x, y, k, espelho=False):
    operaria.em_quadro(q, pose, x, y, k, espelho=espelho)
def abelhinha(q, x, y, s=1.0, espelho=False, cor_corpo="mel", guarda=False):
    """inseto em silhueta de ícone (lê a 70 px): duas asas redondas, corpo oval com duas faixas grossas, cabeça escura"""
    d = -1 if espelho else 1
    for ax, ay, r in ((-6, -30, 20), (14, -26, 16)):
        bola(q, x + d*ax*s, y + ay*s, r*s, "#fffaf0", M*.8)
    corpo = [(x + d*(-34 + 68*(.5 + .5*math.cos(t)))*s, y + 20*math.sin(t)*s) for t in np.linspace(0, 2*math.pi, 30, endpoint=False)]
    m = q.campo(forma(corpo), cor_corpo)
    for fx in ((-4, 8), (16, 26)) if not guarda else ():
        q.campo(poli([(x + d*fx[0]*s, y - 30*s), (x + d*fx[1]*s, y - 30*s), (x + d*fx[1]*s, y + 30*s), (x + d*fx[0]*s, y + 30*s)]), "grafite", clip=m, desl=(0, 0), derrete=.2)
    q.risco(aberto(corpo + [corpo[0]]), M)
    bola(q, x - d*44*s, y, 16*s, "grafite", M*.6)
def gota(q, x, y, r, c="mel"):
    g = [(x, y - r*1.5), (x + r*.62, y - r*.5), (x + r, y + r*.25), (x + r*.7, y + r*.85), (x, y + r*1.05), (x - r*.7, y + r*.85), (x - r, y + r*.25), (x - r*.62, y - r*.5)]
    q.campo(forma(g), c); q.risco(aberto(g + [g[0]]), M)
    q.risco(aberto([(x - r*.5, y + r*.3), (x - r*.42, y - r*.2)]), M*.6, c="#fffaf0")
def caixinha(q, x, y, w, h):
    """caixa de colmeia: corpo de tábua, tampa e o alvado (a entrada)"""
    chapa(q, [(x - w/2, y - h/2), (x + w/2, y - h/2), (x + w/2, y + h/2), (x - w/2, y + h/2)], "madeira", M)
    q.risco(reta([(x - w/2, y), (x + w/2, y)]), M*.6, c="madeira2")
    chapa(q, [(x - w/2 - 12, y - h/2), (x + w/2 + 12, y - h/2), (x + w/2, y - h/2 - 22), (x - w/2, y - h/2 - 22)], "madeira2", M)
    q.campo(poli([(x - w*.22, y + h/2 - 14), (x + w*.22, y + h/2 - 14), (x + w*.22, y + h/2 - 4), (x - w*.22, y + h/2 - 4)]), "grafite", desl=(0, 0), derrete=.2)

def m01(q):
    """processo: três células; a do meio (desperdício) rachada e o mel pula por cima dela, de ponta a ponta"""
    canal(q, [(110, 176), (150, 104), (220, 104), (260, 176)], "cheio", 30)
    cel(q, 92, 206, 32, "mel", 1); racha(q, 185, 214, 28, 2); cel(q, 278, 206, 32, "mel", 3)
def m02(q):
    """gatilho: a gota de néctar cai e a célula acende na hora (os respingos e o brilho em volta)"""
    for a in (-60, -30, 0, 30, 60):
        t = math.radians(a - 90); q.risco(reta([(185 + 66*math.cos(t), 236 + 66*math.sin(t)), (185 + 92*math.cos(t), 236 + 92*math.sin(t))]), M)
    cel(q, 185, 236, 40, "mel", 4)
    gota(q, 185, 104, 30)
    q.risco(reta([(150, 52), (150, 82)]) + reta([(220, 52), (220, 82)]), M*.8, c="grafite3")
def m03(q):
    """ações: a célula cheia solta o mel por três canais, cada um enchendo uma célula"""
    for d in ((262, 90), (282, 168), (262, 246)): canal(q, [(126, 168), d], "cheio", 24)
    cel(q, 104, 168, 40, "mel", 5)
    for i, d in enumerate(((262, 90), (282, 168), (262, 246))): cel(q, d[0], d[1], 22, "mel", 6 + i)
def m04(q):
    """regras: o canal chega numa comporta de cera com a pergunta e se divide; um lado enche, o outro fica seco"""
    canal(q, [(185, 40), (185, 112)], "cheio", 26)
    canal(q, [(168, 160), (112, 236)], "cheio", 26); canal(q, [(202, 160), (258, 236)], "seco", 26)
    cel(q, 185, 142, 32, "vazia" if False else "cinza", 9)
    d, _ = texto("?", 185, 162, 62, centro=True); q.campo(d, "grafite", desl=(0, 0), derrete=.2)
    cel(q, 104, 252, 28, "mel", 10); cel(q, 266, 252, 28, "vazia", 11)
def m05(q):
    """dados: grãos de pólen de toda forma e cor entram; saem em células iguais, no mesmo formato"""
    for (x, y, r, c, n) in ((86, 104, 24, "folha", 5), (104, 172, 28, "urucum", 9), (82, 240, 22, "lilas", 7)):
        pts = [(x + r*(1 + .22*math.sin(n*t))*math.cos(t), y + r*(1 + .22*math.sin(n*t))*math.sin(t)) for t in np.linspace(0, 2*math.pi, 36, endpoint=False)]
        q.campo(forma(pts), c); q.risco(aberto(pts + [pts[0]]), M)
    canal(q, [(140, 172), (204, 172)], "cheio", 26)
    for y in (110, 172, 234): cel(q, 250, y, 24, "polen", int(y))
def m06(q):
    """conexões: duas caixas de colmeia ligadas por um canal de mel (uma fala com a outra)"""
    canal(q, [(126, 214), (244, 214)], "cheio", 26)
    caixinha(q, 96, 200, 64, 70); caixinha(q, 274, 200, 64, 70)
    gota(q, 185, 150, 16)
def m07(q):
    """repetição: a operária faz a volta de novo em torno da célula (o caminho do voo é a seta circular)"""
    r = 98; P = [(185 + r*math.cos(t), 176 + r*math.sin(t)) for t in np.linspace(math.radians(-30), math.radians(250), 40)]
    for i in range(0, 38, 4): q.risco(aberto(P[i:i + 3]), M*1.2, c="mel3")
    x, y = P[-1]; u = np.array(P[-1]) - np.array(P[-3]); u = u/np.hypot(*u); n = np.array([-u[1], u[0]])
    tri = [tuple(np.array((x, y)) + n*22), tuple(np.array((x, y)) + u*30), tuple(np.array((x, y)) - n*22)]
    q.campo(poli(tri), "mel3"); q.risco(fecha(tri), M*.8)
    cel(q, 185, 182, 40, "mel", 12)
    abelhinha(q, 262, 100, .8)
def m08(q):
    """telas: a janela de observação da colmeia; a operária aponta a célula certa no vidro"""
    chapa(q, [(64, 124), (306, 124), (306, 272), (64, 272)], "madeira", G*.8)
    q.campo(poli([(84, 144), (286, 144), (286, 252), (84, 252)]), mistura("crua", "#ffffff", .3))
    for j, y in enumerate((170, 222)):
        for i in range(4):
            x = 112 + i*52 + (26 if j else 0)
            if x < 280: hcel(q, x, y, 22, "mel" if (i, j) == (0, 0) else mistura("crua2", "mel2", .25), M*.7)
    q.risco(reta([(84, 144), (286, 144), (286, 252), (84, 252), (84, 144)]), M)
    abelhinha(q, 220, 84, .9)
def m09(q):
    """plataforma: a balança compara duas colmeias diferentes (cortiço de palha e caixa de madeira)"""
    q.risco(reta([(185, 84), (185, 270)]), G); q.risco(reta([(140, 274), (230, 274)]), G)
    q.risco(reta([(76, 104), (294, 92)]), G)
    bola(q, 185, 98, 12, "mel3", M)
    for x, y in ((92, 103), (278, 93)):
        q.risco(reta([(x, y), (x - 34, y + 92)]) + reta([(x, y), (x + 34, y + 92)]), M*.7)
    for x, y in ((92, 196), (278, 186)):
        q.risco(aberto([(x - 46, y), (x - 30, y + 14), (x + 30, y + 14), (x + 46, y)]), M)
    cup = [(58, 194), (60, 160), (74, 138), (92, 130), (110, 138), (124, 160), (126, 194)]
    q.campo(forma(cup), "mel2"); q.risco(aberto(cup + [cup[0]]), M)
    for yy in (150, 166, 182): q.risco(reta([(66, yy), (118, yy)]), M*.5, c="mel3")
    q.campo(elip(92, 186, 9, 7), "grafite", desl=(0, 0), derrete=.2)
    caixinha(q, 278, 162, 52, 40)
def m10(q):
    """agentes: a operária traz o trabalho; quem fecha a célula é uma pessoa (a tampa com a pessoa)"""
    tampa(q, 248, 196, 52, 13)
    q.risco(aberto([(150, 228), (176, 214), (196, 206)]), M*.8, c="grafite3")
    abelhinha(q, 120, 168, 1.1)
def m11(q):
    """medida: o pote de mel graduado: o nível de hoje e as marcas de antes"""
    jar = [(118, 92), (252, 92), (262, 112), (266, 250), (252, 274), (118, 274), (104, 250), (108, 112)]
    m = q.mask(poli(jar))
    q.campo(poli(jar), mistura("crua", "#ffffff", .25))
    q.campo(poli([(90, 160), (290, 160), (290, 290), (90, 290)]), "mel", clip=m)
    q.risco(aberto([(104, 160), (140, 152), (185, 162), (230, 152), (266, 160)]), M*.8, c="mel3", clip=m)
    q.risco(fecha(jar), G)
    chapa(q, [(112, 66), (258, 66), (258, 92), (112, 92)], "madeira2", M)
    for y, w in ((128, 34), (176, 22), (224, 34)): q.risco(reta([(232, y), (232 + w - 10, y)]), M)
def m12(q):
    """controle: a entrada da colmeia com a jataí de guarda; só passa quem tem permissão"""
    chapa(q, [(60, 84), (310, 84), (310, 262), (60, 262)], "madeira", G*.8)
    for y in (144, 204): q.risco(reta([(60, y), (310, y)]), M*.6, c="madeira2")
    ent = [(140, 262), (140, 214)] + [(185 + 45*math.cos(t), 214 + 40*math.sin(t)) for t in np.linspace(math.pi, 2*math.pi, 14)] + [(230, 262)]
    q.campo(poli(ent), "grafite"); q.risco(aberto(ent), M)
    abelhinha(q, 262, 228, .85, cor_corpo="grafite2", guarda=True)
CENAS = [m01, m02, m03, m04, m05, m06, m07, m08, m09, m10, m11, m12]

def mundo(n, saida, esc=2):
    q = Quadro(W, H, esc, semente=40 + n)
    ext = hexa(CX, CY, RH, 30); inn = hexa(CX, CY, RH - 22, 30)
    q.campo(hx(ext, .14), mistura("crua2", "mel3", .3), desl=(0, 0), derrete=1.2)
    m = q.campo(hx(inn, .12), mistura("mel2", "crua", .72), desl=(0, 0), derrete=.6)
    q.recorte = q.mask(hx(inn, .12))
    CENAS[n - 1](q)
    q.recorte = None
    q.risco(hsuave(ext, .14), G); q.risco(hsuave(inn, .12), M*.8)
    q.acabar()
    alfa = cv2.GaussianBlur(q.mask(hx(hexa(CX, CY, RH + 4, 30), .14)), (0, 0), 1.2*q.e)
    q.salvar(saida, alfa=alfa, q=88)
