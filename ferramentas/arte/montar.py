"""Refaz a arte inteira do jogo em encáustica gráfica e grava em img/ (os nomes que o código usa).
Uso: python3 montar.py [pasta_img] [nomes...]   (sem nomes: tudo)
Grupos: honey, bichos, retratos, mundos, projeto, parede, pecas, marcas, selos, og, icones"""
import sys, math
from pathlib import Path
import numpy as np, cv2
from PIL import Image
from grafica import Quadro, Pose, cor, mistura, forma, aberto, circ, elip, poli, reta, hexa, hsuave, hx
import bichos
from bichos import honey, gui, neide_pousada, jade, jade_voando, avatar, L, F
from cena import parede as aro_cera, canal, riscar_hex, galho, tubo, pessoa, LW
from letras import texto
import pecas, mundos, operaria

RAIZ = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ/"img"
SO = sys.argv[2:]
def faz(n): return not SO or n in SO
def fecha(p): return reta(list(p) + [p[0]])
def alfa_de(q, borda=1.0):
    return cv2.GaussianBlur(np.clip(q.cobre, 0, 1), (0, 0), borda*q.e)

# ---------------------------------------------------------------- Honeybee de corpo inteiro (600 x 450) e as tiras (10 quadros)
def honey_quadro(pose="atenta", dy=0, ang=0, k=.96, ant=None, cy=228):
    q = Quadro(600, 450, 2, semente=61)
    P = operaria.POSES[pose]; guarda = P["ant"]
    if ant is not None: P["ant"] = ant
    operaria.em_quadro(q, pose, 300, cy + dy, k, ang)
    P["ant"] = guarda
    q.acabar()
    return q.imagem(alfa_de(q))
def _mistura_ant(a, b, t): return [tuple(np.array(p)*(1-t) + np.array(r)*t) for p, r in zip(a, b)]
def honey_figuras(out):
    """as poses (600 x 450): atenta, apontando, pensando, preocupada, comemorando e voando, mais as variações"""
    poses = {"honey": ("atenta", 0, 0), "honey-aponta": ("aponta", 0, 0), "honey-pensa": ("pensa", 0, 0), "honey-preocupa": ("preocupa", 4, 0), "honey-aflita": ("aponta_aflita", 0, 0),
             "honey-comemora": ("comemora", -6, 0), "honey-voa": ("voa", -10, 0), "honey-feliz": ("comemora", -6, 0), "honey-salto": ("comemora", -26, -6),
             "honey-caido": ("preocupa", 10, 6), "honey-firme": ("atenta", 0, -3), "honey-solto": ("voa", -10, 0)}
    for nome, (pz, dy, ang) in poses.items():
        Image.fromarray(honey_quadro(pz, dy, ang), "RGBA").save(out/f"{nome}.webp", quality=88, method=6)
    A = operaria.POSES
    for nome, pz, b, amp in (("normal", "atenta", "aponta", 6), ("feliz", "comemora", "atenta", 10)):
        quadros = []
        for i in range(10):
            t = .5 - .5*math.cos(2*math.pi*i/10)
            dy = -amp*math.sin(math.pi*i/10)**2 if nome == "feliz" else amp*math.sin(2*math.pi*i/10)
            quadros.append(honey_quadro(pz, dy=dy, ang=(-3*t if nome == "feliz" else 0), ant=_mistura_ant(A[pz]["ant"], A[b]["ant"], t*.5), k=(.9 if nome == "feliz" else .96), cy=(244 if nome == "feliz" else 228)))
        Image.fromarray(np.vstack(quadros), "RGBA").save(out/f"honey-{nome}-tira.webp", quality=86, method=6)

# ---------------------------------------------------------------- os outros bichos (400 x 400)
def bichos_figuras(out):
    q = Quadro(400, 400, 2, semente=62); gui(q, Pose(16, 200 - 128*1.25, 1.25)); q.acabar(); q.salvar(out/"gui.webp", alfa_de(q), 88)
    q = Quadro(400, 400, 2, semente=63); k = 1.12; x0, y0 = 200 - 82*k, 200 - 190*k
    galho(q, [(x0 + 20*k, y0 + 232*k), (x0 + 100*k, y0 + 230*k), (x0 + 190*k, y0 + 238*k)], 10)
    neide_pousada(q, Pose(x0, y0, k)); q.acabar(); q.salvar(out/"neide.webp", alfa_de(q), 88)
    q = Quadro(400, 400, 2, semente=64)
    tubo(q, 380, 290, 250, 34)                                  # o tubo de cera do ninho, e a guarda em cima
    jade(q, Pose(70, 290 - 34*.62 - 112*1.45, 1.45)); q.acabar(); q.salvar(out/"jade.webp", alfa_de(q), 88)

# ---------------------------------------------------------------- retratos (200 x 200): o bicho num alvéolo
def retrato_alveolo(desenho, sem):
    q = Quadro(200, 200, 3, semente=sem)
    ext = hexa(100, 100, 96, 0); inn = hexa(100, 100, 96*.84, 0)
    q.campo(hx(ext, .16), mistura("crua2", "mel3", .3), desl=(0, 0), derrete=1.0); q.campo(hx(inn, .14), "crua", desl=(0, 0), derrete=.5)
    q.recorte = q.mask(hx(inn, .14)); desenho(q); q.recorte = None
    q.risco(hsuave(ext, .16), L); q.risco(hsuave(inn, .14), F)
    q.acabar()
    return q, cv2.GaussianBlur(q.mask(hx(hexa(100, 100, 98, 0), .16)), (0, 0), 1.2*q.e)
def retratos(out):
    for s, hm in (("", "atenta"), ("-feliz", "feliz"), ("-preocupa", "preocupa")):
        q, a = retrato_alveolo(lambda q: operaria.rosto(q, 100, 104, 176, hm), 5); q.salvar(out/f"retrato-honey{s}.webp", alfa=a, q=90); continue
    for nome, f, sem in (("gui", operaria.gui_retrato, 71),
                         ("neide", lambda q: neide_pousada(q, Pose(100 - 86*1.05, 100 - 112*1.05, 1.05)), 72),
                         ("jade", lambda q: jade(q, Pose(100 - 104*.98, 100 - 88*.98, .98)), 73)):
        q, a = retrato_alveolo(f, sem); q.salvar(out/f"retrato-{nome}.webp", alfa=a, q=90)

# ---------------------------------------------------------------- projeto final: as três operações (340 x 204)
def projeto(out):
    def pedidos(q):
        for k, (x, y, a) in enumerate(((70, 60, -6), (96, 74, 4), (122, 88, -2))):
            c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
            P = [(x + c*u - s*v, y + s*u + c*v) for u, v in ((0, 0), (110, 0), (110, 76), (0, 76))]
            q.campo(poli(P), "crua"); q.risco(fecha(P), LW*.8)
            q.risco("".join(reta([(x + 14*c - (18 + 14*j)*s, y + 14*s + (18 + 14*j)*c), (x + (70 - 12*j)*c - (18 + 14*j)*s, y + (70 - 12*j)*s + (18 + 14*j)*c)]) for j in range(3)), F*1.1)
        canal(q, [(236, 140), (282, 120)], "cheio", 16); mundos.cel(q, 290, 116, 30, "mel", 2)
    def planilhas(q):
        T = [(46, 30), (250, 30), (250, 176), (46, 176)]
        q.campo(poli(T), "crua"); q.risco(fecha(T), LW)
        for i, x in enumerate(range(46, 251, 51)):
            for j, y in enumerate(range(30, 177, 29)):
                if (i + j) % 3 == 0 and i < 4 and j < 5: q.campo(poli([(x + 4, y + 4), (x + 47, y + 4), (x + 47, y + 25), (x + 4, y + 25)]), "mel2", desl=(0, 0), derrete=.3)
        q.risco("".join(reta([(x, 30), (x, 176)]) for x in range(97, 250, 51)) + "".join(reta([(46, y), (250, y)]) for y in range(59, 176, 29)), F*1.1)
        canal(q, [(250, 104), (286, 104)], "cheio", 16); mundos.cel(q, 296, 104, 26, "mel", 3)
    def fornecedores(q):
        for x0 in (40, 168):
            cx_ = [(x0, 110), (x0 + 112, 110), (x0 + 112, 180), (x0, 180)]
            for k in range(3):
                jx = x0 + 22 + k*34; pote = [(jx - 12, 110), (jx + 12, 110), (jx + 14, 68), (jx - 14, 68)]
                q.campo(poli(pote), "mel"); q.risco(fecha(pote), F*1.3)
                q.campo(poli([(jx - 15, 60), (jx + 15, 60), (jx + 15, 70), (jx - 15, 70)]), "crua2"); q.risco(fecha([(jx - 15, 60), (jx + 15, 60), (jx + 15, 70), (jx - 15, 70)]), F*1.2)
            q.campo(poli(cx_), "madeira"); q.risco(fecha(cx_), LW)
            q.risco(reta([(x0, 145), (x0 + 112, 145)]), F*1.2, c="madeira2")
        mundos.seta(q, (290, 145), (326, 145))
    for nome, f in (("pedidos", pedidos), ("planilhas", planilhas), ("fornecedores", fornecedores)):
        q = Quadro(340, 204, 2, semente=len(nome)); f(q); q.acabar(); q.salvar(out/f"com-{nome}.webp", alfa_de(q), 88)

# ---------------------------------------------------------------- a parede (512 x 512, repete sem emenda): cera crua calma com alvéolos apagados
def parede(out, w=512, h=512, nome="parede", base=None, linha=None, forca=.28):
    rg = np.random.default_rng(9)
    def borrar(g, sig=0, kern=None):                      # filtro com emenda: repete a borda do outro lado
        p = 96; g = np.pad(g, p, mode="wrap")
        g = cv2.GaussianBlur(g, (0, 0), sig) if kern is None else cv2.filter2D(g, -1, kern)
        return g[p:-p, p:-p]
    def ruido(sig, amp):
        g = rg.standard_normal((h, w)).astype(np.float32)
        g = borrar(g, sig); return g/(g.std() + 1e-6)*amp
    est = borrar(rg.standard_normal((h, w)).astype(np.float32), 1)
    k = np.zeros((1, 61), np.float32); k[:] = 1/61; est = borrar(est, kern=k); est /= est.std() + 1e-6
    rgb = np.ones((h, w, 3), np.float32)*cor(base or mistura("crua", "crua2", .25))
    rgb *= (1 + ruido(40, .012) + est*.008)[..., None]
    lin = np.zeros((h*2, w*2), np.uint8)
    cw, rh = 64, 51.2                                     # 8 colunas x 10 fileiras por quadro
    for j in range(-1, 22):
        for i in range(-1, 18):
            x = i*cw + (cw/2 if j % 2 else 0); y = j*rh
            P = np.array([(x, y - rh*2/3), (x + cw/2, y - rh/3), (x + cw/2, y + rh/3), (x, y + rh*2/3), (x - cw/2, y + rh/3), (x - cw/2, y - rh/3)])*2
            cv2.polylines(lin, [P.astype(np.int32)], True, 255, 4, cv2.LINE_AA)
    lin = cv2.resize(lin, (w*2, h*2))[:h*2, :w*2]; lin = cv2.resize(lin, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32)/255
    a = (lin*forca)[..., None]; rgb = rgb*(1 - a) + cor(linha or mistura("crua2", "mel3", .35))*a
    Image.fromarray((np.clip(rgb, 0, 1)*255).astype(np.uint8), "RGB").save(out/f"{nome}.webp", quality=84, method=6)

# ---------------------------------------------------------------- peças de nove fatias (120 x 120, fatia 40)
def pecas_ui(out):
    P = pecas.peca
    P(out, "btn-branco", 120, 120, "crua", L*1.2)
    P(out, "btn-laranja", 120, 120, "mel", L*1.3)                                # o botão principal: cera âmbar e grafite
    P(out, "btn-amarelo", 120, 120, mistura("mel2", "crua", .2), L*1.2)
    P(out, "opc", 120, 120, "crua", L)
    P(out, "opc-sel", 120, 120, "mel2", L*2.0)                                   # a escolhida: âmbar, fio duplo de grafite
    P(out, "opc-certa", 120, 120, mistura("crua", "verde", .16), L*1.6, cb=mistura("verde", "grafite", .35))
    P(out, "opc-errada", 120, 120, mistura("crua", "urucum", .13), L*1.6, cb="urucum")
    P(out, "placa", 120, 120, "grafite", L*1.2)
    P(out, "painel", 160, 160, "crua", L*1.3)                                    # os painéis das telas: tábua de cera crua
    # a caixa da colmeia (moldura do mapa): ripas de madeira com risco grosso e o cordão de cera por dentro; o meio é vazado
    q = Quadro(200, 200, 2, semente=8, fundo="madeira"); e = 34
    q.risco(reta([(e*.4, 14), (200 - e*.4, 14)]) + reta([(e*.4, 186), (200 - e*.4, 186)]) + reta([(14, e*.4), (14, 200 - e*.4)]) + reta([(186, e*.4), (186, 200 - e*.4)]), 1.8, c="madeira2")
    rg = np.random.default_rng(2); P_ = lambda a, b, n: [(a[0] + (b[0]-a[0])*t + rg.normal(0, 1.4), a[1] + (b[1]-a[1])*t + rg.normal(0, 1.4)) for t in np.linspace(0, 1, n)]
    cord = P_((e - 6, e - 6), (200 - e + 6, e - 6), 9) + P_((200 - e + 6, e - 6), (200 - e + 6, 200 - e + 6), 9)[1:] + P_((200 - e + 6, 200 - e + 6), (e - 6, 200 - e + 6), 9)[1:] + P_((e - 6, 200 - e + 6), (e - 6, e - 6), 9)[1:]
    q.campo(forma(cord) + poli([(e + 8, e + 8), (e + 8, 200 - e - 8), (200 - e - 8, 200 - e - 8), (200 - e - 8, e + 8)]), mistura("mel2", "mel3", .3), desl=(0, 0), derrete=.6)
    q.risco(fecha([(3, 3), (197, 3), (197, 197), (3, 197)]), LW); q.risco(fecha([(e, e), (200 - e, e), (200 - e, 200 - e), (e, 200 - e)]), LW)
    q.risco(reta([(3, 3), (e, e)]) + reta([(197, 3), (200 - e, e)]) + reta([(3, 197), (e, 200 - e)]) + reta([(197, 197), (200 - e, 200 - e)]), LW*.8)
    Y, X = np.mgrid[0:q.H, 0:q.W]/q.e; d = np.minimum(np.minimum(X, 200 - X), np.minimum(Y, 200 - Y))
    q.salvar(out/"caixa.webp", alfa=np.clip((e + 9 - d)*q.e/2, 0, 1).astype(np.float32), q=90)
    # o favo de dentro da colmeia (repete sem emenda): cera âmbar clara com os alvéolos marcados
    parede(out, nome="favo", base=mistura("mel2", "crua", .5), linha=mistura("mel3", "propolis", .3), forca=.5)
def marcas(out):
    q = Quadro(48, 48, 6, semente=3)                              # ilhós: um pingo de cera âmbar num alvéolo
    e = hexa(24, 24, 19, 30); q.campo(hx(e, .25), "mel", desl=(0, 0), derrete=.4); q.risco(hsuave(e, .25), 3.4); q.campo(circ(24, 24, 5), "grafite", desl=(0, 0), derrete=.2)
    q.salvar(out/"ilhos.webp", alfa=cv2.GaussianBlur(q.mask(hx(hexa(24, 24, 22, 30), .25)), (0, 0), q.e*.6), q=90)
    q = Quadro(96, 96, 4, semente=4)                              # disco: medalha de cera crua com aro de grafite
    q.campo(circ(48, 48, 42), mistura("crua2", "mel3", .25), desl=(0, 0), derrete=.8); q.campo(circ(48, 48, 34), "crua", desl=(0, 0), derrete=.4)
    q.risco(aberto([(48 + 42*math.cos(a), 48 + 42*math.sin(a)) for a in np.linspace(0, 2*math.pi, 40)]), L*1.1)
    q.salvar(out/"disco.webp", alfa=cv2.GaussianBlur(q.mask(circ(48, 48, 45)), (0, 0), q.e*.6), q=90)
    # o nome: Honeybee em grafite e .auto sobre um pingo de cera âmbar; três alvéolos em cima, com o mel correndo
    q = Quadro(900, 360, 1.5, semente=3)
    d1, l1 = texto("Honeybee", 20, 262, 112); d2, l2 = texto(".auto", 20 + l1 + 34, 262, 112)
    x0 = 20 + l1 + 18; gota = [(x0, 150), (x0 + l2*.5, 136), (x0 + l2 + 36, 146), (x0 + l2 + 44, 252), (x0 + l2*.6, 300), (x0 + 10, 290), (x0 - 12, 220)]
    q.campo(forma(gota), "mel", derrete=.8); q.risco(aberto(gota + [gota[0]]), L*1.6)
    for k, (x, y) in enumerate(((60, 74), (128, 74), (196, 74))):
        if k: canal(q, [(x - 68, y), (x, y)], "cheio", 16)
    for k, (x, y) in enumerate(((60, 74), (128, 74), (196, 74))): mundos.cel(q, x, y, 22, "mel" if k < 2 else "vazia", k)
    q.campo(q.mask(d1), "grafite", desl=(0, 0), derrete=.1); q.campo(q.mask(d2), "grafite", desl=(0, 0), derrete=.1)
    q.salvar(out/"logo.webp", alfa=alfa_de(q, .6), q=92)

# ---------------------------------------------------------------- selos (160 x 160): medalhas de cera com o sinal raspado
def selo(out, nome, c, desenho, sem):
    q = Quadro(160, 160, 3, semente=sem)
    rg = np.random.default_rng(sem); P = [(80 + (68 + rg.normal(0, 2.2))*math.cos(a), 80 + (68 + rg.normal(0, 2.2))*math.sin(a)) for a in np.linspace(0, 2*math.pi, 18, endpoint=False)]
    q.campo(forma(P), c, desl=(0, 0), derrete=1.0)
    q.risco(aberto(P + [P[0]]), L*1.2)
    inn = hexa(80, 80, 44, 30); q.campo(hx(inn, .2), "crua"); q.risco(hsuave(inn, .2), L)
    desenho(q)
    q.acabar(); q.salvar(out/f"selos/{nome}.webp", alfa=alfa_de(q, .8), q=90)
def selos(out):
    (out/"selos").mkdir(exist_ok=True)
    def num(n): return lambda q: q.campo(q.mask(texto(str(n), 80, 100, 58, centro=True)[0]), "grafite", desl=(0, 0), derrete=.1)
    def gota(q): q.campo(forma([(80, 52), (98, 82), (100, 96), (80, 110), (60, 96), (62, 82)]), "mel"); q.risco(aberto([(80, 52), (98, 82), (100, 96), (80, 110), (60, 96), (62, 82), (80, 52)]), L)
    def ferramentas(q): q.risco(reta([(60, 104), (100, 64)]) + reta([(90, 56), (108, 74)]) + reta([(62, 64), (98, 102)]), L*1.4)
    def seta_volta(q):
        arco = [(80 + 24*math.cos(t), 80 + 24*math.sin(t)) for t in np.linspace(math.radians(-60), math.radians(240), 20)]
        q.risco(aberto(arco), L*1.2); q.risco(reta([(arco[0][0] - 12, arco[0][1] - 4), arco[0], (arco[0][0] + 2, arco[0][1] + 12)]), L*1.2)
    def balanca(q): q.risco(reta([(80, 56), (80, 104)]) + reta([(56, 64), (104, 64)]) + reta([(64, 108), (96, 108)]) + reta([(56, 64), (50, 86), (62, 86), (56, 64)]) + reta([(104, 64), (98, 86), (110, 86), (104, 64)]), L)
    def corrente(q):
        for k, x in enumerate((60, 80, 100)): q.campo(hx(hexa(x, 80 + (k % 2)*8 - 4, 11, 30), .2), "mel"); q.risco(hsuave(hexa(x, 80 + (k % 2)*8 - 4, 11, 30), .2), F*1.2)
    def coroa(q): q.campo(poli([(56, 100), (58, 64), (70, 84), (80, 58), (90, 84), (102, 64), (104, 100)]), "mel"); q.risco(fecha([(56, 100), (58, 64), (70, 84), (80, 58), (90, 84), (102, 64), (104, 100)]), L)
    def livro(q): q.risco(fecha([(56, 62), (80, 70), (104, 62), (104, 100), (80, 108), (56, 100)]) + reta([(80, 70), (80, 108)]), L)
    def escudo(q): q.campo(forma([(80, 56), (104, 64), (100, 92), (80, 108), (60, 92), (56, 64)]), "mel"); q.risco(fecha([(80, 56), (104, 64), (100, 92), (80, 108), (60, 92), (56, 64)]) + reta([(68, 82), (77, 92), (94, 70)]), L)
    def passar(q): mundos.seta(q, (56, 80), (104, 80), L*1.3, 12)
    def lupa(q): q.risco(aberto([(74 + 16*math.cos(a), 74 + 16*math.sin(a)) for a in np.linspace(0, 2*math.pi, 22)]) + reta([(86, 86), (104, 104)]), L*1.3)
    S = [("ato-1", "mel", num(1)), ("ato-2", "mel3", num(2)), ("ato-3", mistura("propolis", "mel3", .3), num(3)), ("ato-4", mistura("verde", "folha", .4), num(4)),
         ("primeira", "mel", gota), ("oficina", "madeira", ferramentas), ("revisao", "mel3", seta_volta), ("calibrado", mistura("aco", "crua", .3), balanca),
         ("sequencia", "mel", corrente), ("projeto", mistura("propolis", "mel3", .2), coroa), ("regras", mistura("verde", "folha", .4), livro),
         ("seguro", mistura("aco", "crua", .3), escudo), ("transferir", "mel3", passar)]
    for k, (n, c, d) in enumerate(S): selo(out, n, c, d, 100 + k)

# ---------------------------------------------------------------- a cena das telas: régua, moldura, chão, telhado, pés, placas, balão, etiqueta, favo claro
def emenda(im, f=48):
    """deixa a imagem repetir sem emenda na horizontal: a ponta direita se funde na esquerda"""
    im = im.astype(np.float32); w = im.shape[1] - f
    t = np.linspace(0, 1, f)[None, :, None]
    im[:, :f] = im[:, w:]*(1 - t) + im[:, :f]*t
    return im[:, :w].astype(np.uint8)
def cena_ui(out):
    clara = mistura("madeira", "crua", .42)
    # régua de madeira (cabeçalho e barra de baixo): 512 x 64, repete na horizontal; veio reto, marcas de régua gravadas embaixo
    q = Quadro(560, 64, 2, semente=31, fundo=clara)
    rg = np.random.default_rng(5)
    q.risco("".join(reta([(-10, y), (570, y + rg.uniform(-1, 1))]) for y in (14, 22, 37, 45)), 1.4, c=mistura("madeira", "madeira2", .4))
    q.risco("".join(reta([(x, 64), (x, 64 - (14 if x % 64 == 0 else 7))]) for x in range(0, 560, 16)), 2.2, c="madeira2")
    q.risco(reta([(-10, 2), (570, 2)]), 4); q.risco(reta([(-10, 62), (570, 62)]), 4)
    q.acabar(); Image.fromarray(emenda(q.imagem()[..., :3], 48), "RGB").save(out/"regua.webp", quality=88, method=6)
    # moldura de madeira das telas (nove fatias, 240 x 240, fatia 44): meia-esquadria e o cordão de cera por dentro; o meio vazado
    q = Quadro(240, 240, 2, semente=33); cera = q.moldura(36)
    q.salvar(out/"moldura.webp", alfa=np.clip(1 - cera + (cera < .5)*0, 0, 1).astype(np.float32)*0 + np.clip((1 - cera)*1.0 + 0, 0, 1), q=90)
    # chão: capim baixo e o risco das folhas (512 x 96, repete na horizontal); acima do capim, transparente
    q = Quadro(560, 96, 2, semente=35, fundo=mistura("folha", "crua", .55))
    Y = np.mgrid[0:q.H, 0:q.W][0]/q.e
    q.risco("".join(reta([(x + rg.uniform(-2, 2), 40 + rg.uniform(-2, 2)), (x + rg.uniform(-3, 3), 22 + rg.uniform(-3, 3))]) for x in range(6, 560, 20)), 2.6)
    q.risco(reta([(-10, 40), (570, 40)]), 4.4)
    q.acabar(); im = q.imagem(np.clip((Y - 18)*q.e/2, 0, 1).astype(np.float32))
    im[:40*1, :, 3] = np.maximum(im[:40, :, 3], 0)
    Image.fromarray(emenda(im, 48), "RGBA").save(out/"chao.webp", quality=88, method=6)
    # telhado da colmeia: 720 x 96, nove fatias na horizontal (fatia 120 nas pontas): tábua com beiral
    q = Quadro(720, 96, 2, semente=37)
    tel = [(6, 78), (96, 10), (624, 10), (714, 78), (714, 92), (6, 92)]
    q.campo(poli(tel), "madeira", desl=(0, 0)); q.campo(poli([(6, 78), (714, 78), (714, 92), (6, 92)]), "madeira2", desl=(0, 0))
    q.risco(reta([(120, 34), (600, 34)]) + reta([(110, 56), (610, 56)]), 1.8, c="madeira2")
    q.risco(fecha(tel), LW); q.risco(reta([(6, 78), (714, 78)]), LW*.8)
    q.acabar(); q.salvar(out/"telhado.webp", alfa_de(q, .6), 90)
    # pé da caixa (60 x 96)
    q = Quadro(60, 96, 3, semente=39)
    pe = [(14, 0), (46, 0), (42, 70), (40, 88), (20, 88), (18, 70)]
    q.campo(poli(pe), "madeira", desl=(0, 0)); q.risco(fecha(pe), LW*.8); q.risco(reta([(30, 8), (30, 78)]), 1.6, c="madeira2")
    q.acabar(); q.salvar(out/"pe.webp", alfa_de(q, .6), 90)
    # placas de cera das respostas: ponta em bico do lado do favo (nove fatias: 300 x 100, fatias 26 26 26 54)
    P = pecas.peca
    P(out, "placa-op", 300, 100, "crua", L, ponta=36)
    P(out, "placa-op-sel", 300, 100, "mel2", L*2.0, ponta=36)
    P(out, "placa-op-certa", 300, 100, mistura("crua", "verde", .16), L*1.6, ponta=36, cb=mistura("verde", "grafite", .35))
    P(out, "placa-op-errada", 300, 100, mistura("crua", "urucum", .12), L*1.6, ponta=36, cb="urucum")
    # balão de cera (nove fatias 160 x 160, fatia 40) e a etiqueta pendurada (furo com ilhós)
    P(out, "balao", 160, 160, "#fbf5e4", L*1.1)
    P(out, "etiqueta", 160, 160, mistura("crua", "mel2", .25), L)
    # a árvore da capa (480 x 820, fundo transparente): o ipê com a Dona Neide pousada, o Gui no galho seco e as jataís no tubo
    from cena import arvore, galho as galho_
    q = Quadro(530, 820, 1.5, semente=11); chao = 806
    arvore(q, 250, chao)
    galho_(q, [(370, 318), (420, 338), (476, 346)], 8)
    kh = .36; kg = kh*(2.5/1.2)*222/246; kj = kh*.5*222/144
    gui(q, Pose(70, 466 - 212*kg + 6, kg)); jade(q, Pose(176, 652 - 18*.62 - 112*kj, kj)); jade_voando(q, Pose(118, 596, kj, espelho=True))
    neide_pousada(q, Pose(420 - 98*.95, 342 - 230*.95, .95))
    q.acabar(); q.salvar(out/"arvore.webp", alfa_de(q, .6), 88)
    q = Quadro(240, 200, 2, semente=65); jade_voando(q, Pose(20, 40, .95)); q.acabar(); q.salvar(out/"jade-voa.webp", alfa_de(q), 88)
    parede(out, nome="favo-claro", base=mistura("mel2", "crua", .74), linha=mistura("mel3", "propolis", .25), forca=.36)

# ---------------------------------------------------------------- og.jpg (1200 x 630) e ícones
def og(out):
    q = Quadro(1200, 630, 1.5, semente=12)
    P = [(640, 470), (760, 400), (880, 440), (1000, 380), (1110, 430)]
    for a, b in zip(P, P[1:]): canal(q, [a, b], "cheio", 22)
    for k, (x, y) in enumerate(P): mundos.cel(q, x, y, 36, "mel" if k < 4 else "vazia", k)
    operaria.em_quadro(q, "comemora", 300, 330, .82)
    d1, l1 = texto("Honeybee", 600, 230, 104); d2, l2 = texto(".auto", 600 + l1 + 30, 230, 104)
    x0 = 600 + l1 + 14; gota = [(x0, 140), (x0 + l2*.5, 128), (x0 + l2 + 28, 138), (x0 + l2 + 34, 222), (x0 + l2*.6, 262), (x0 + 8, 254), (x0 - 10, 198)]
    q.campo(forma(gota), "mel"); q.risco(aberto(gota + [gota[0]]), L*1.4)
    q.campo(q.mask(d1), "grafite", desl=(0, 0), derrete=.1); q.campo(q.mask(d2), "grafite", desl=(0, 0), derrete=.1)
    d3, _ = texto("Automação de processos, do zero", 604, 312, 40, "atkinson-hyperlegible-next-latin-700-normal.woff2"); q.campo(q.mask(d3), "grafite", desl=(0, 0), derrete=.1)
    q.moldura(26); q.acabar()
    Image.fromarray(q.imagem()[..., :3], "RGB").save(out/"og.jpg", quality=86)
def icones(out):
    q = Quadro(512, 512, 1, semente=2, fundo="crua")
    e = hexa(256, 256, 210, 30); i_ = hexa(256, 256, 150, 30)
    q.campo(hx(e, .2), mistura("crua2", "mel3", .3), desl=(0, 0), derrete=2); q.campo(hx(i_, .2), "mel", derrete=1.5)
    q.campo(forma([(256, 180), (300, 262), (296, 300), (256, 330), (216, 300), (212, 262)]), "mel2", desl=(0, 0), derrete=1)
    q.risco(hsuave(e, .2), 26); q.risco(hsuave(i_, .2), 14)
    q.risco(aberto([(256, 180), (300, 262), (296, 300), (256, 330), (216, 300), (212, 262), (256, 180)]), 10)
    q.acabar(); im = Image.fromarray(q.imagem(), "RGBA")
    for n, s in (("icone-512.png", 512), ("icone-192.png", 192), ("apple-touch-icon.png", 180), ("favicon-32.png", 32)):
        im.resize((s, s), Image.LANCZOS).save(out/n)

# ---------------------------------------------------------------- a realeira (240 x 320): a célula da rainha, o favo-mestre do projeto final
def realeira(out):
    q = Quadro(240, 320, 2, semente=77)
    # a faixa de favo de onde ela pende
    topo = [(8, 8), (232, 8), (232, 62), (8, 62)]
    q.campo(poli(topo), mistura("crua2", "mel2", .35)); q.risco(reta(topo + [topo[0]]), L*1.1)
    for i, x in enumerate((36, 84, 132, 180, 228)):
        q.risco(reta([(x - 24, 20), (x, 8), (x + 24, 20)]) + reta([(x - 24, 50), (x, 62), (x + 24, 50)]), F, c="mel3")
    # o corpo: cera alongada em amendoim, com a textura de cavidades rasas
    corpo = [(120, 56), (164, 70), (184, 118), (176, 168), (190, 214), (180, 262), (150, 302), (120, 310), (90, 302), (60, 262), (50, 214), (64, 168), (56, 118), (76, 70)]
    m = q.campo(forma(corpo), mistura("mel2", "crua", .25))
    q.campo(forma([(120, 230), (170, 236), (176, 270), (150, 302), (120, 310), (90, 302), (64, 270), (70, 236)]), "mel", op=.8, clip=m)
    rg = np.random.default_rng(5)
    for _ in range(40):
        x, y = rg.uniform(64, 176), rg.uniform(80, 296)
        q.risco(aberto([(x - 7, y), (x, y - 5), (x + 7, y)]), F*.8, c="mel3", clip=m)
    q.risco(aberto(corpo + [corpo[0]]), L*1.3)
    q.risco(aberto([(80, 120), (90, 190), (84, 250)]), 4, c="#fff7e0", op=.8)
    q.acabar(); Image.fromarray(q.imagem(alfa_de(q)), "RGBA").save(out/"realeira.webp", quality=88, method=6)

def tabua(out):
    """tábua de madeira sem marcas de régua (512 x 128), repete nos dois sentidos: fundo das faixas altas, como o rodapé.
    A régua (regua.webp) tem as bordas grafite e as marcas a cada 64 px; repetida na vertical, cortava o texto."""
    clara = mistura("madeira", "crua", .42)
    q = Quadro(560, 128, 2, semente=37, fundo=clara)
    rg = np.random.default_rng(8)
    for y in (9, 23, 31, 52, 67, 81, 98, 113):
        pts = [(x, y + 1.6*math.sin(x/90 + y) + rg.uniform(-.4, .4)) for x in range(-10, 580, 40)]
        q.risco(aberto(pts), rg.uniform(.9, 1.4), c=mistura("madeira", "crua", .22), op=.55)
    q.acabar(); Image.fromarray(emenda(q.imagem()[..., :3], 48), "RGB").save(out/"tabua.webp", quality=88, method=6)

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    import time
    for nome, f in (("honey", honey_figuras), ("bichos", bichos_figuras), ("retratos", retratos), ("projeto", projeto), ("parede", parede),
                    ("pecas", pecas_ui), ("cena", cena_ui), ("tabua", tabua), ("realeira", realeira), ("marcas", marcas), ("selos", selos), ("og", og), ("icones", icones)):
        if faz(nome):
            t = time.time(); f(OUT); print(f"{nome}: {time.time() - t:.0f}s")
            if nome in ("pecas", "cena"):                                   # as peças recém-feitas ganham a cera translúcida
                import cera
                for n in cera.PECAS:
                    if (OUT/f"{n}.webp").exists() and (OUT/f"{n}.webp").stat().st_mtime >= t: cera.encerar(OUT/f"{n}.webp"); cera.fora_do_registro(OUT/f"{n}.webp")
    if faz("mundos"):
        for n in range(1, 13): mundos.mundo(n, OUT/f"mundo-{n:02d}.webp")
        print("mundos ok")
