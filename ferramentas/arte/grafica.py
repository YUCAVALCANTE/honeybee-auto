"""Encáustica gráfica: a economia da régua (poucas formas grandes, fundo claro e calmo, 4 a 6 cores chapadas com grão,
linha grossa com textura e cor um pouco fora do registro), feita com os meios da encáustica:
- campo: demão de cera chapada e translúcida, borda derretida suave, estria de pincel quente que só aparece de perto,
  deslocada uns px da linha (fora do registro);
- risco: sgraffito, a ponta raspa a cera até o grafite: grosso, de peso variável, falha e se interrompe, e a cera
  levantada clareia a beira do sulco;
- escorrido: pouco, irregular, sempre saindo de uma borda de cera aquecida;
- moldura: a madeira do painel só aparece em volta, onde a cera acaba derretida.
Unidades em px do desenho final; esc = supersampling."""
import numpy as np, cv2, cairosvg

TINTA = {
    "crua": "#f2e7c9", "crua2": "#e6d6ab",                       # cera crua (fundo) e a mesma mais grossa
    "mel": "#dc9a30", "mel2": "#efc56c", "mel3": "#b8701e",        # âmbar: só no mel e na luz
    "grafite": "#2a2725", "grafite2": "#4b4744", "grafite3": "#7d7873",
    "propolis": "#8a4a27", "madeira": "#b88e5e", "madeira2": "#8f6942",
    "folha": "#6f8a4c", "folha2": "#4f6a38", "urucum": "#b8381d",
    "violeta": "#4a3f9e", "azul": "#3d55b0", "verde": "#2f8a62", "aco": "#3d5a78", "lilas": "#6d5a9a",
}
def cor(c):
    c = TINTA.get(c, c); return np.array([int(c[i:i+2], 16) for i in (1, 3, 5)], np.float32)/255
def mistura(a, b, t):
    v = cor(a)*(1-t) + cor(b)*t; return "#%02x%02x%02x" % tuple(int(round(x*255)) for x in v)

# ---------------------------------------------------------------- geometria
def suave(pts, fechado=True):
    P = [np.array(p, float) for p in pts]; n = len(P); d = f"M{P[0][0]:.1f} {P[0][1]:.1f}"; K = n if fechado else n-1
    for i in range(K):
        g = (lambda j: P[j % n]) if fechado else (lambda j: P[min(max(j, 0), n-1)]); a, b, c, e = g(i-1), g(i), g(i+1), g(i+2)
        q, r = b+(c-a)/6, c-(e-b)/6; d += f"C{q[0]:.1f} {q[1]:.1f} {r[0]:.1f} {r[1]:.1f} {c[0]:.1f} {c[1]:.1f}"
    return d + ("Z" if fechado else "")
def forma(pts): return f'<path d="{suave(pts)}"/>'
def aberto(pts): return suave(pts, False)
def circ(x, y, r): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}"/>'
def elip(x, y, rx, ry, ang=0): return f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" transform="rotate({ang:.1f} {x:.1f} {y:.1f})"/>'
def poli(pts): return '<path d="M' + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + 'Z"/>'
def reta(pts): return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts)
def hexa(cx, cy, r, rot=30, tremor=0., sem=0):
    rg = np.random.default_rng(sem)
    return [(cx + (r+rg.normal(0, tremor))*np.cos(np.radians(60*i+rot)), cy + (r+rg.normal(0, tremor))*np.sin(np.radians(60*i+rot))) for i in range(6)]
def hsuave(pts, k=.2):
    """hexágono de cera de quinas amolecidas (caminho d)"""
    d = ""; n = len(pts)
    for i in range(n):
        a, b, c = np.array(pts[i-1]), np.array(pts[i]), np.array(pts[(i+1) % n])
        p0 = b + (a-b)*k; p1 = b + (c-b)*k
        d += (f"M{p0[0]:.1f} {p0[1]:.1f}" if i == 0 else f"L{p0[0]:.1f} {p0[1]:.1f}") + f"Q{b[0]:.1f} {b[1]:.1f} {p1[0]:.1f} {p1[1]:.1f}"
    return d + "Z"
def hx(pts, k=.2): return f'<path d="{hsuave(pts, k)}"/>'
def tremido(pts, amp, sem=0, passo=8):
    r = np.random.default_rng(sem); P = np.array(pts, float); out = [P[0]]
    for a, b in zip(P[:-1], P[1:]):
        n = max(int(np.hypot(*(b-a))/passo), 1)
        for i in range(1, n+1): out.append(a+(b-a)*i/n)
    out = np.array(out); jit = r.normal(0, amp*1.8, out.shape)
    for _ in range(3): jit = (np.roll(jit, 1, 0) + 2*jit + np.roll(jit, -1, 0))/4
    jit[0] = jit[-1] = 0
    return [tuple(q) for q in out + jit]

class Pose:
    """posição de um bicho: o desenho é feito em coordenadas próprias (cabeça à esquerda) e a Pose leva para a tela"""
    def __init__(s, x=0, y=0, k=1.0, ang=0.0, espelho=False):
        s.x, s.y, s.k, s.ang, s.esp = x, y, k, ang, espelho
    def svg(s): return f'translate({s.x:.2f} {s.y:.2f}) rotate({s.ang:.2f}) scale({-s.k if s.esp else s.k:.4f} {s.k:.4f})'
    def p(s, q):
        u, v = q; u = -u if s.esp else u; a = np.radians(s.ang); c, si = np.cos(a), np.sin(a)
        return (s.x + s.k*(u*c - v*si), s.y + s.k*(u*si + v*c))

# ---------------------------------------------------------------- o quadro
class Quadro:
    def __init__(s, w, h, esc=1.0, semente=7, fundo="crua"):
        s.w, s.h, s.e, s.sem = w, h, esc, semente
        s.W, s.H = int(round(w*esc)), int(round(h*esc))
        s.rgb = np.empty((s.H, s.W, 3), np.float32); s.rgb[:] = cor(fundo)
        s.a = np.ones((s.H, s.W), np.float32)
        s.cobre = np.zeros((s.H, s.W), np.float32)   # tudo o que foi pintado (vira o alfa dos recortes)
        s.n = 0; s.recorte = None; s.kl = 1.0       # kl: fator do peso dos riscos (telas pequenas)          # máscara opcional que limita tudo o que for pintado
        s.grao = s.ruido(.7, 1); s.grao2 = s.ruido(.9, 2); s.medio = s.ruido(6, 3); s.largo = s.ruido(30, 4)
        s.falhas = s.ruido(34, 5); s.peso = s.ruido(22, 6)
        s.estria = s._estria()
        # o fundo de cera crua também tem estria de pincel e um leve vai e vem de espessura (calmo)
        s.rgb *= (1 + .006*s.estria)[..., None]
    def ruido(s, esc, sem):
        r = np.random.default_rng(sem + s.sem*31); c = max(esc*s.e, .6)
        g = r.standard_normal((int(s.H/c)+4, int(s.W/c)+4)).astype(np.float32)
        g = cv2.resize(g, None, fx=c, fy=c, interpolation=cv2.INTER_CUBIC)[:s.H, :s.W]
        if g.shape != (s.H, s.W): g = cv2.resize(g, (s.W, s.H))
        g = cv2.GaussianBlur(g, (0, 0), max(c*.35, .3))
        return (g/(g.std()+1e-6)).astype(np.float32)
    def _estria(s, ang=8):
        r = np.random.default_rng(s.sem+77); g = r.standard_normal((s.H, s.W)).astype(np.float32)
        L = int(60*s.e) | 1; k = np.zeros((L, L), np.float32); c = L//2; a = np.radians(ang)
        for t in np.linspace(-c, c, 2*L): k[int(round(c + t*np.sin(a))), int(round(c + t*np.cos(a)))] = 1
        g = cv2.filter2D(cv2.GaussianBlur(g, (0, 0), .8*s.e), -1, k/k.sum()); return g/(g.std()+1e-6)
    # ---------- máscaras
    def mask(s, frag, T=None):
        g = f'<g transform="{T.svg()}">{frag}</g>' if T else frag
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{s.w}" height="{s.h}" viewBox="0 0 {s.w} {s.h}">'
               f'<g fill="#fff" stroke="none" stroke-linecap="round" stroke-linejoin="round">{g}</g></svg>')
        im = cv2.imdecode(np.frombuffer(cairosvg.svg2png(svg.encode(), output_width=s.W, output_height=s.H), np.uint8), cv2.IMREAD_UNCHANGED)
        if im.ndim == 2: return im.astype(np.float32)/255
        if im.shape[2] == 3: return np.ones(im.shape[:2], np.float32)
        return im[:, :, 3].astype(np.float32)/255
    def traco(s, d, larg, T=None):
        lw = larg/(T.k if T else 1)
        return s.mask(f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{lw:.3f}"/>', T)
    def _desloca(s, m, dx, dy):
        if not dx and not dy: return m
        return cv2.warpAffine(m, np.float32([[1, 0, dx*s.e], [0, 1, dy*s.e]]), (s.W, s.H))
    # ---------- pintura
    def campo(s, frag, c, op=.92, T=None, desl=(2.5, -2.0), derrete=1.0, estria=.025, clip=None, var=.05):
        """demão de cera chapada, translúcida, fora do registro da linha"""
        m = s.mask(frag, T) if isinstance(frag, str) else frag
        if tuple(desl) != (0, 0) or derrete > .35: desl = (3.0*s.kl, -2.2*s.kl)   # o mesmo fora-de-registro em todo campo de cor
        m = s._desloca(m, *desl); s.n += 1
        if derrete:
            q = cv2.GaussianBlur(m, (0, 0), 1.1*s.e*derrete); w = np.clip(1.6 - np.abs(q-.5)*3.2, 0, 1)
            m = np.clip((q - .5 + .10*derrete*(.6*s.medio + .4*s.grao)*w)*3.0 + .5, 0, 1)
        if clip is not None: m = m*clip
        if s.recorte is not None: m = m*s.recorte
        s.cobre = np.maximum(s.cobre, m)
        al = (m*op)[..., None]
        px = cor(c)*(1 + estria*np.roll(s.estria, s.n*53, 1))[..., None]
        s.rgb = s.rgb*(1-al) + np.clip(px, 0, 1)*al
        return m
    def risco(s, d, larg=4.0, T=None, c="grafite", var=.04, falha=0, labio=False, op=1.0, clip=None):
        """sgraffito: peso variável, falha e se interrompe, cera levantada na beira"""
        larg = larg*s.kl; var = min(var, .05); falha = 0                  # linha de grafite de largura constante, sem falhas
        if isinstance(d, str):
            ml = s.traco(d, larg*(1+var), T); ms = s.traco(d, larg*max(1-var, .3), T)
            t = np.clip(.5 + .7*np.roll(s.peso, s.n*31, 0), 0, 1); m = ms + (ml-ms)*t
        else: m = d
        s.n += 1
        if falha:
            g = np.roll(s.falhas, s.n*97, 1)
            lim = float(np.interp(falha, [0, .04, .08, .12, .2], [-4, -1.75, -1.4, -1.17, -.84]))   # quantil: ~falha da linha sem grafite
            m = m*np.clip((g - lim)/.25, 0, 1)
        mb = cv2.GaussianBlur(m, (0, 0), .7*s.e); beira = np.clip(mb*5, 0, 1)*np.clip((1-mb)*5, 0, 1)
        m = np.clip((mb - .5 + .05*s.grao*beira)*3.0 + .5, 0, 1)*(mb > .02)
        if clip is not None: m = m*clip
        if s.recorte is not None: m = m*s.recorte
        if labio:
            k = max(int(2.4*s.e), 1); lb = np.clip(cv2.GaussianBlur(cv2.dilate(m, np.ones((k, k), np.uint8)), (0, 0), .8*s.e) - m, 0, 1)*.55
            s.rgb = s.rgb + (1-s.rgb)*lb[..., None]*.45
        g = cor(c)*np.ones((1, 1, 1), np.float32)
        al = (m*op)[..., None]; s.rgb = s.rgb*(1-al) + np.clip(g, 0, 1)*al
        s.cobre = np.maximum(s.cobre, m*op)
        return m
    def riscos(s, ds, larg=2.4, **k):
        return s.risco("".join(ds) if isinstance(ds, list) else ds, larg, **k)
    def escorrido(s, x, y, comp, larg, c, desl=(0, 0)):
        """pingo de uma borda de cera aquecida: sai largo, afina irregular e junta numa gota"""
        r = np.random.default_rng(int(x*7+y)); n = 10; P = [(x + r.uniform(-.6, .6)*i/n, y + comp*i/n) for i in range(n+1)]
        w = lambda t: larg*(1 - .45*t + .12*np.sin(t*9 + x)*t)
        L = [(px - w(i/n)/2, py) for i, (px, py) in enumerate(P)]; R = [(px + w(i/n)/2, py) for i, (px, py) in enumerate(P)]
        d = f"M{x-larg*1.4:.1f} {y-larg*.5:.1f}Q{x:.1f} {y-larg*.9:.1f} {x+larg*1.4:.1f} {y-larg*.5:.1f}Q{R[1][0]:.1f} {R[1][1]:.1f} {R[2][0]:.1f} {R[2][1]:.1f}" \
            + "".join(f"L{a:.1f} {b:.1f}" for a, b in R[3:]) + "".join(f"L{a:.1f} {b:.1f}" for a, b in L[::-1][:-3]) \
            + f"L{L[2][0]:.1f} {L[2][1]:.1f}Q{L[1][0]:.1f} {L[1][1]:.1f} {x-larg*1.4:.1f} {y-larg*.5:.1f}Z"
        gx, gy = P[-1]
        frag = f'<path d="{d}"/>' + elip(gx, gy + larg*.2, larg*.62, larg*.72)
        return s.campo(frag, c, op=.95, desl=desl, derrete=.6)
    def moldura(s, larg=34, pingos=(), sem=3):
        """moldura de madeira chapada no mesmo risco grosso: quatro ripas com meia-esquadria, veio simples em poucas
        linhas; por dentro, a borda da cera (um cordão mais grosso e ondulado) assentada sobre a madeira"""
        w, h = s.w, s.h
        Y, X = np.mgrid[0:s.H, 0:s.W].astype(np.float32)/s.e
        din = np.minimum(np.minimum(X, w-X), np.minimum(Y, h-Y))
        ond = cv2.GaussianBlur(s.largo, (0, 0), 25*s.e)*2.5
        cera = np.clip((din - larg - ond)*s.e/1.2 + .5, 0, 1)
        s.rgb = s.rgb*cera[..., None] + cor("madeira")*(1-cera[..., None])
        # o cordão da cera: faixa mais grossa (um tom acima) na beira, de borda interna derretida
        # a borda da cera: um cordão âmbar derretido que avança um pouco sobre a madeira (bem visível, de borda irregular)
        cord = np.clip((din - larg + 7 - ond*.5)*s.e/1.2 + .5, 0, 1) * np.clip((larg + 12 + 3*ond - din)*s.e/2.0 + .5, 0, 1)
        s.rgb = s.rgb*(1 - .85*cord[..., None]) + cor(mistura("mel2", "mel3", .3))*.85*cord[..., None]
        d = []
        rg = np.random.default_rng(sem)
        for k in range(2):                                   # veio: duas linhas longas em cada ripa
            o = larg*(.33 + .34*k)
            d.append(reta([(larg*1.5 + rg.uniform(0, 40), o), (w*.5, o + rg.uniform(-2, 2)), (w - larg*1.5 - rg.uniform(0, 40), o)]))
            d.append(reta([(larg*1.5 + rg.uniform(0, 40), h - o), (w*.5, h - o + rg.uniform(-2, 2)), (w - larg*1.5 - rg.uniform(0, 40), h - o)]))
            d.append(reta([(o, larg*1.5 + rg.uniform(0, 30)), (o, h - larg*1.5 - rg.uniform(0, 30))]))
            d.append(reta([(w - o, larg*1.5 + rg.uniform(0, 30)), (w - o, h - larg*1.5 - rg.uniform(0, 30))]))
        s.risco("".join(d), 1.6, c="madeira2")
        s.risco(reta([(0, 0), (larg, larg)]) + reta([(w, 0), (w-larg, larg)]) + reta([(0, h), (larg, h-larg)]) + reta([(w, h), (w-larg, h-larg)]), 4.0)
        s.risco(reta([(2, 2), (w-2, 2), (w-2, h-2), (2, h-2), (2, 2)]), 4.0)
        s.risco(reta([(larg, larg), (w-larg, larg), (w-larg, h-larg), (larg, h-larg), (larg, larg)]), 4.0)
        return cera
    # ---------- saída
    def acabar(s):
        s.rgb = np.clip(s.rgb*(1 + .008*s.grao)[..., None], 0, 1)
    def imagem(s, alfa=None, saida=1):
        a = s.a if alfa is None else alfa
        im = np.dstack([s.rgb, a]); im[..., :3] *= im[..., 3:]
        im = cv2.resize(im, (int(s.w*saida), int(s.h*saida)), interpolation=cv2.INTER_AREA); im[..., :3] /= np.maximum(im[..., 3:], 1e-4)
        return (np.clip(im, 0, 1)*255).astype(np.uint8)
    def salvar(s, cam, alfa=None, q=90, saida=1):
        """saida = quantas vezes o tamanho de desenho (2 para telas de alta densidade)"""
        from PIL import Image
        i = Image.fromarray(s.imagem(alfa, saida), "RGBA"); cam = str(cam)
        if cam.endswith("webp"): i.save(cam, quality=q, method=6)
        else: i.save(cam)
        return i
