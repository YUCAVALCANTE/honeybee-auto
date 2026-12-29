"""Peças da interface em encáustica gráfica (as mesmas do quadro: cera chapada, risco de grafite raspado, borda
derretida). Miolo liso, sem textura, na cor exata do fundo do texto (o texto é HTML, em resolução nativa).
Uso: python3 pecas.py pasta_de_saida [nomes...]"""
import sys
from pathlib import Path
import numpy as np, cv2
from grafica import Quadro, Pose, cor, mistura, forma, aberto, circ, elip, poli, reta, hexa, hsuave, hx
from bichos import avatar, L, F
from letras import texto

def lisa(q, m, c, recuo):
    """dentro de 'recuo' px da beira, a cera fica chapada na cor exata (fundo do texto)"""
    k = max(int(recuo*2*q.e), 1); w = cv2.GaussianBlur(cv2.erode(m, np.ones((k, k), np.uint8)), (0, 0), recuo*.3*q.e)[..., None]
    q.rgb = q.rgb*(1-w) + cor(c)*w
def tabua(w, h, m, ch, sem=0, tremor=.8, ponta=0):
    """tabuinha de cera de quinas chanfradas; 'ponta' faz a ponta esquerda em bico de favo (encaixe)"""
    rg = np.random.default_rng(sem); j = lambda: rg.normal(0, tremor)
    esq = [(m+ponta*.0+j(), h/2+j())] if ponta else [(m+j(), h-m-ch+j()), (m+j(), h/2+j()), (m+j(), m+ch+j())]
    topo = [(m+ponta+ch+j(), m+j()) if ponta else (m+ch+j(), m+j()), (w/2+j(), m+j()), (w-m-ch+j(), m+j()), (w-m+j(), m+ch+j()), (w-m+j(), h/2+j()), (w-m+j(), h-m-ch+j()),
            (w-m-ch+j(), h-m+j()), (w/2+j(), h-m+j()), (m+ponta+ch+j(), h-m+j()) if ponta else (m+ch+j(), h-m+j())]
    return topo + esq
def peca(out, nome, w, h, face, borda=L, ponta=0, sem=0, transp=True, marca=None, cb="grafite"):
    q = Quadro(w, h, 2, semente=sem or sum(map(ord, nome)), fundo=face)
    pts = tabua(w, h, 7, 10, 1, .7, ponta); m = q.mask(poli(pts))
    beira = tabua(w, h, 0, 12, 3, 1.6, ponta*1.1); mb = q.mask(poli(beira))       # a beira de cera derretida, além do risco
    q.campo(poli(beira), mistura("mel2", "mel3", .35), desl=(0, 0), derrete=1.6, estria=0)
    q.campo(poli(pts), face, desl=(2, -1.5), derrete=.6, estria=0)
    lisa(q, m, face, 14)
    q.risco("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z", borda, falha=.02, c=cb, labio=cb == "grafite")
    if borda > L*1.3:   # a escolhida: segundo fio raspado por dentro
        q.risco("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in tabua(w, h, 17, 8, 2, .3, ponta*.8)) + "Z", F*.9, falha=.04)
    a = cv2.GaussianBlur(np.maximum(m, mb), (0, 0), 1.2*q.e) if transp else None
    q.salvar(Path(out)/f"{nome}.webp", alfa=a, q=92)

def celula(out, nome, tipo):
    """casas do progresso: feita = cheia de mel; atual = mel à vista, aro grosso;
    futura = vazia, contorno de grafite (contraste acima de 3:1)"""
    q = Quadro(64, 64, 4, semente=len(nome)*7)
    ext = hexa(32, 32, 28, 30); inn = hexa(32, 32, 19, 30)
    if tipo == "feita":
        q.campo(hx(ext, .22), "mel", desl=(0, 0))
        q.risco(hsuave(ext, .22), 3.6, falha=0)
    elif tipo == "atual":
        q.campo(hx(ext, .22), "crua", desl=(0, 0)); q.risco(hsuave(ext, .22), 6.0, falha=0); q.campo(circ(32, 32, 8), "grafite", desl=(0, 0), derrete=.2)
    else:
        q.campo(hx(ext, .22), "crua", desl=(0, 0)); q.risco(hsuave(ext, .22), 2.4, c="grafite3", falha=0, labio=False)
    q.salvar(Path(out)/f"celula-{nome}.webp", alfa=cv2.GaussianBlur(q.mask(hx(hexa(32, 32, 30, 30), .22)), (0, 0), 1), q=92)

def letra(out, ch, sel):
    """emblema da letra (A, B, C) num alvéolo; o da escolhida vira célula cheia e tampada (a marca da escolha)"""
    q = Quadro(64, 64, 4, semente=ord(ch))
    ext = hexa(32, 32, 29, 30)
    q.campo(hx(ext, .2), "crua", desl=(0, 0))
    if sel:
        q.campo(hx(ext, .2), "mel", desl=(0, 0))                                 # célula cheia...
        q.campo(hx(hexa(32, 32, 21, 30), .2), mistura("crua", "mel2", .3), desl=(0, 0))    # ...e tampada: opérculo de cera
        q.risco(hsuave(hexa(32, 32, 21, 30), .2), 2.2, falha=0)
    q.risco(hsuave(ext, .2), 5.0 if sel else 3.4, falha=0)
    d, _ = texto(ch, 32, 45, 36, centro=True); q.campo(q.mask(d), "grafite", desl=(0, 0), derrete=.1)
    q.salvar(Path(out)/f"letra-{ch.lower()}{'-sel' if sel else ''}.webp", alfa=cv2.GaussianBlur(q.mask(hx(hexa(32, 32, 31, 30), .2)), (0, 0), 1), q=92)

def logo(out):
    """Honeybee em grafite raspado; .auto em grafite sobre uma gota de cera de mel (o sufixo em destaque). Fundo transparente."""
    q = Quadro(520, 110, 3, semente=3)
    d1, l1 = texto("Honeybee", 10, 76, 64); d2, l2 = texto(".auto", 10 + l1 + 22, 76, 64)
    x0 = 10 + l1 + 12; gota = [(x0, 30), (x0 + l2*.5, 20), (x0 + l2 + 22, 28), (x0 + l2 + 26, 70), (x0 + l2*.6, 96), (x0 + 6, 90), (x0 - 6, 60)]
    mg = q.campo(forma(gota), "mel", desl=(0, 0), derrete=.8)
    q.risco(aberto(gota + [gota[0]]), L, falha=.03)
    m1 = q.mask(d1); m2 = q.mask(d2)
    q.campo(m1, "grafite", desl=(0, 0), derrete=.1); q.campo(m2, "grafite", desl=(0, 0), derrete=.1)
    a = np.clip(m1 + mg + m2, 0, 1)
    q.salvar(Path(out)/"logo.webp", alfa=a, q=92)

def retrato(out):
    q = Quadro(200, 200, 3, semente=5)
    avatar(q, 100, 100, 192)
    q.salvar(Path(out)/"retrato-honey.webp", alfa=cv2.GaussianBlur(q.mask(hx(hexa(100, 100, 98, 0), .16)), (0, 0), 1.2), q=92)

def pedido(out, w=360, h=200):
    """a etiqueta do pedido: plaquinha de cera crua com furo (o fio vem do tubo de entrada)"""
    q = Quadro(w, h, 2, semente=19)
    pts = tabua(w, h, 7, 26, 1, .8); m = q.mask(poli(pts))
    q.campo(poli(pts), "crua", desl=(0, 0), derrete=.6, estria=0); lisa(q, m, "crua", 16)
    q.risco("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z", L, falha=.02)
    q.campo(circ(w-30, 30, 7), "grafite", desl=(0, 0), derrete=.2); q.risco(aberto([(w-30 + 11*np.cos(t), 30 + 11*np.sin(t)) for t in np.linspace(0, 6.3, 14)]), F, falha=0)
    q.salvar(Path(out)/"pedido.webp", alfa=cv2.GaussianBlur(m, (0, 0), .8*q.e), q=92)

def cabecalho(out, w=1440, h=110):
    """faixa de cera crua no alto, beira de baixo derretida e raspada; abaixo dela, transparente (aparece a madeira)"""
    q = Quadro(w, h, 1.5, semente=88)
    rg = np.random.default_rng(4); xs = np.linspace(-10, w+10, 24); bot = [(x, h - 22 + rg.normal(0, 3)) for x in xs]
    pts = [(-10, -10), (w+10, -10)] + bot[::-1]
    m = q.mask(forma(pts)); lisa(q, m, "crua", 10)
    q.risco(aberto(bot[1:-1]), L, falha=.03)
    q.salvar(Path(out)/"cabecalho.webp", alfa=cv2.GaussianBlur(m, (0, 0), 1.2*q.e), q=90)

def madeira(out, w=720, h=720):
    """a tábua atrás de tudo: veio visível e calmo, tábuas emendadas (repete sem emenda na vertical)"""
    q = Quadro(w, h, 1, semente=4, fundo="madeira")
    Y, X = np.mgrid[0:q.H, 0:q.W].astype(np.float32)
    tab = (X // 180).astype(int)
    fib = .5 + .5*np.sin(X*.16 + 2.2*np.sin(Y*2*np.pi/h + tab*1.7) + tab*2)
    q.rgb = q.rgb*(1 - .32*fib[..., None]**3) + cor("madeira2")*.32*fib[..., None]**3
    q.rgb = q.rgb*np.where((X % 180) < 2, .78, 1.0)[..., None]
    q.salvar(Path(out)/"madeira.webp", q=82)

if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/hny-pecas"); out.mkdir(parents=True, exist_ok=True)
    so = sys.argv[2:]
    def faz(n): return not so or n in so
    if faz("opcoes"):
        peca(out, "opc", 560, 120, "crua", L, ponta=26); peca(out, "opc-sel", 560, 120, "crua", L*1.4, ponta=26)
        for ch in "ABC": letra(out, ch, False); letra(out, ch, True)
    if faz("botao"): peca(out, "btn", 320, 110, "mel", L*1.2); peca(out, "btn-off", 320, 110, mistura("crua", "crua2", .6), L*.8, cb="grafite3")
    if faz("etiqueta"): peca(out, "etiqueta", 600, 300, "crua", L)
    if faz("pedido"): pedido(out)
    if faz("celulas"):
        for n in ("feita", "atual", "futura"): celula(out, n, n)
    if faz("logo"): logo(out)
    if faz("retrato"): retrato(out)
    if faz("cabecalho"): cabecalho(out)
    if faz("madeira"): madeira(out)
    if faz("palco"):
        from cena import palco, palco_celular
        palco(out/"palco.webp"); palco_celular(out/"palco-celular.webp")
