"""Refaz toda a arte do Honeybee.auto em prancha técnica e grava em img/. Uso: python3 ferramentas/arte2/montar.py
SVG: honey.svg (vista dorsal), honey-danca.svg (antenas para a frente, para a dança do requebrado), gui.svg, jade.svg, neide.svg,
     glifo-01..12.svg (o ícone de cada mundo: célula hexagonal + um elemento de processo), mundo-01..12.svg (a célula âmbar com o glifo),
     com-pedidos.svg, com-planilhas.svg, com-fornecedores.svg (as três operações do projeto final) e marca.svg.
PNG/JPG (rasterizados no Chromium com as fontes do repositório, por rasterizar.mjs): favicon-32.png, apple-touch-icon.png,
     icone-192.png, icone-512.png e og.jpg (1200 x 630). Precisa do Playwright (npm) para os PNG."""
import json, math, os, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from abelha import bee, INK, INK2, AMB, AMBD, PAPER, WAX
from bichos import gui, jade, neide

RAIZ = Path(__file__).resolve().parents[2]
IMG = RAIZ / "img"
SQ3 = math.sqrt(3)

def hp(cx, cy, r, flat=False):
    o = 0 if flat else 30
    return 'M' + 'L'.join(f'{cx + r * math.cos(math.radians(o + 60 * k)):.1f} {cy + r * math.sin(math.radians(o + 60 * k)):.1f}' for k in range(6)) + 'Z'

def svg(vb, corpo, w=None, h=None):
    x, y, W, H = vb
    w = w or W; h = h or H
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {W} {H}" width="{w:.0f}" height="{h:.0f}">{corpo}</svg>\n'

# os glifos dos 12 mundos: cada um parte da célula hexagonal + um elemento de processo (mesmo desenho da amostra aprovada)
def glifo_d(n):
    h = lambda cx, cy, r: hp(cx, cy, r)
    return {
     1: 'M-15 -4h7v8h-7zM-3.5 -4h7v8h-7zM8 -4h7v8h-7zM-8 0h3M-6.5 -2l2 2-2 2M3.5 0h3M5 -2l2 2-2 2M-11.5 -4v-5h23v5M9.5 -11l2 2 2-2',
     2: h(5, 2, 8) + 'M-14 2h9M-9 -2l4 4-4 4M-12 -9l2 3M-15 -4h3M-12 13l2 -3',
     3: h(-8, 0, 6.5) + h(9, 0, 6.5) + 'M-1.5 0h3.5M0 -2l2 2-2 2M6 -2h6M6 1h6M6 4h4',
     4: 'M0 -13l7 7-7 7-7-7z' + h(-10, 9, 4.5) + h(10, 9, 4.5) + 'M-7 -6l-3 10.5M7 -6l3 10.5',
     5: h(-9, -6, 4.5) + h(-9, 7, 4.5) + h(9, -6, 4.5) + h(9, 7, 4.5) + 'M-4.5 -6L4.5 7M-4.5 7L4.5 -6',
     6: h(-8, 0, 7) + 'M-1 0h6M5 -5h5v10h-5zM10 -3h4M10 3h4',
     7: 'M-3 -11.5L-10 -7.5V3.5L-3 7.5M3 7.5L10 3.5V-7.5L3 -11.5M3 7.5l-3 -3M3 7.5l-3 3',
     8: 'M-13 -10h26v17h-26zM-13 -5h26' + h(3, 1, 3) + 'M5 3l5 8 1.5-3.5 3.5-1z',
     9: h(0, -7, 5) + h(-5, 2, 5) + h(5, 2, 5) + h(-10, 11, 5) + h(0, 11, 5) + h(10, 11, 5),
     10: h(0, 0, 11) + 'M-5 0l3.5 3.5L5 -4M0 -11v-3M-3 -15h6',
     11: 'M-14 12h28M-10 12v-6M-3 12v-11M4 12v-16M11 12v-20M-12 -2l7 -6 5 3 9 -8M5 -13h4v4',
     12: h(0, 0, 11) + 'M0 -3a2.6 2.6 0 1 1 0.1 0M-1.6 -1l-1 6h5.2l-1-6',
     # o projeto final: em cima o processo de antes (etapas soltas, caminho torto); embaixo o fluxo de depois, reto, passando pela célula que confere
     13: 'M-15 -12h5v5h-5zM-2.5 -12h5v5h-5zM10 -12h5v5h-5zM-10 -9.5l2.5 -3 2.5 5M2.5 -9.5l2.5 -3 2.5 5'
         + h(0, 6, 6.5) + 'M-15 6h8M-9 4l2 2-2 2M6.5 6h8.5M13 4l2 2-2 2M-2.8 6.2l2 2 3.6 -4',
    }[n]

def glifo(n, cor=INK, w=1.6):
    return f'<path d="{glifo_d(n)}" fill="none" stroke="{cor}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'

def mundo(n):
    return svg((-60, -60, 120, 120), f'<path d="{hp(0, 0, 56)}" fill="{AMB}" stroke="{INK}" stroke-width="3"/>'
               f'<path d="{hp(0, 0, 49)}" fill="none" stroke="{INK}" stroke-width="1.1" opacity=".55"/>'
               f'<g transform="scale(2)">{glifo(n, INK, .95)}</g>')

def projeto():
    """o ícone do projeto final: a célula em grafite com o glifo em âmbar, para não se confundir com os 12 mundos"""
    return svg((-60, -60, 120, 120), f'<path d="{hp(0, 0, 56)}" fill="{INK}" stroke="{INK}" stroke-width="3"/>'
               f'<path d="{hp(0, 0, 49)}" fill="none" stroke="{AMB}" stroke-width="1.4"/>'
               f'<g transform="scale(2)">{glifo(13, AMB, 1.05)}</g>')

# as três operações do projeto final: uma cena de fluxograma em cada (de onde vem, a célula que processa, para onde vai)
def operacao(qual):
    fundo = f'<rect x="0" y="0" width="340" height="204" fill="{PAPER}"/>'
    cel = ''.join(hp(30 + i * 34.6 + (17.3 if j % 2 else 0), 10 + j * 30, 20) for i in range(-1, 11) for j in range(-1, 8))
    o = [fundo, f'<path d="{cel}" fill="none" stroke="#E3E0D9" stroke-width="1"/>', f'<rect x="1" y="1" width="338" height="202" fill="none" stroke="{INK}" stroke-width="2"/>']
    seta = lambda x1, x2, y: f'<path d="M{x1} {y}H{x2 - 8}" stroke="{INK}" stroke-width="2"/><path d="M{x2} {y}l-9 -5v10z" fill="{INK}"/>'
    o.append(f'<path d="{hp(170, 102, 40)}" fill="{AMB}" stroke="{INK}" stroke-width="2.4"/><path d="{hp(170, 102, 34)}" fill="none" stroke="{INK}" stroke-width=".8" opacity=".5"/>')
    if qual == 'pedidos':      # pote de mel e etiqueta de envio
        o.append(f'<path d="M46 74h40v8h-40zM42 82h48v52a6 6 0 0 1 -6 6h-36a6 6 0 0 1 -6 -6z" fill="{PAPER}" stroke="{INK}" stroke-width="2"/><path d="{hp(66, 110, 11)}" fill="{AMB}" stroke="{INK}" stroke-width="1.6"/>')
        o.append(f'<g transform="translate(160 92)" fill="none" stroke="{INK}" stroke-width="2"><path d="M-12 -8h24v18h-24zM-12 -2h24M-4 -8v6"/></g>')
        o.append(f'<path d="M248 70h50v64h-50z" fill="{PAPER}" stroke="{INK}" stroke-width="2"/><path d="M256 84h34M256 96h34M256 108h20M256 120h26" stroke="{INK2}" stroke-width="2"/>')
    elif qual == 'planilhas':  # seis planilhas viram uma tabela só
        for k in range(3):
            o.append(f'<path d="M{40 + k * 8} {66 + k * 10}h44v54h-44z" fill="{PAPER}" stroke="{INK}" stroke-width="1.8"/>')
        o.append(f'<path d="M56 98h44M56 110h44M56 122h44M71 86v50M86 86v50" stroke="{INK2}" stroke-width="1.2"/>')
        o.append(f'<g transform="translate(170 102)" fill="none" stroke="{INK}" stroke-width="2"><path d="M-12 -12h24v24h-24zM-12 -4h24M-12 4h24M-4 -12v24"/></g>')
        o.append(f'<path d="M244 68h60v68h-60z" fill="{PAPER}" stroke="{INK}" stroke-width="2"/><path d="M244 82h60M244 96h60M244 110h60M244 124h60M264 68v68M284 68v68" stroke="{INK}" stroke-width="1.2"/><path d="M244 68h60v14h-60z" fill="{INK}"/>')
    else:                      # nota do fornecedor, aprovação e pagamento
        o.append(f'<path d="M44 66h44v70l-7 -5-7 5-7 -5-7 5-7 -5-9 5z" fill="{PAPER}" stroke="{INK}" stroke-width="2"/><path d="M52 80h28M52 92h28M52 104h18" stroke="{INK2}" stroke-width="2"/>')
        o.append(f'<g transform="translate(170 102)" fill="none" stroke="{INK}" stroke-width="2.2"><path d="M-9 0l6 6 12 -12"/></g>')
        o.append(f'<path d="{hp(274, 102, 30, True)}" fill="{PAPER}" stroke="{INK}" stroke-width="2"/><path d="M274 84v36M266 92c0 -6 16 -6 16 0s-16 6 -16 12 16 6 16 0" fill="none" stroke="{INK}" stroke-width="2"/>')
    o.append(seta(100, 126, 102)); o.append(seta(214, 238, 102))
    return svg((0, 0, 340, 204), ''.join(o))

MARCA = (f'<path d="{hp(0, 0, 12.5)}" fill="{AMB}" stroke="{INK}" stroke-width="2"/>'
         f'<path d="M-5 -3h4v6h-4zM2 -3h4v6h-4zM-1 0h3" fill="none" stroke="{INK}" stroke-width="1.6"/>')

def icone(fundo=True):
    """o ícone do app: a marca (célula âmbar com duas etapas ligadas) sobre papel"""
    c = f'<rect x="-16" y="-16" width="32" height="32" fill="{PAPER}"/>' if fundo else ''
    return svg((-16, -16, 32, 32), c + f'<g transform="scale(1.12)">{MARCA}</g>')

def og_html(honey_svg):
    cel = "%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='83.14' viewBox='0 0 48 83.14'%3E%3Cpath d='M0 0l16 0 8 13.86-8 13.85H0M24 13.86h24M16 27.71l8 13.86h24M24 41.57l-8 13.86 8 13.85M16 55.43H0M24 69.28h24M24 69.28l-8 13.86' fill='none' stroke='%23E3E0D9' stroke-width='1'/%3E%3C/svg%3E"
    f = (RAIZ / "fontes").as_uri()
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Jost;src:url({f}/jost-latin-700-normal.woff2);font-weight:700}}
@font-face{{font-family:Jost;src:url({f}/jost-latin-500-normal.woff2);font-weight:500}}
@font-face{{font-family:Plex;src:url({f}/ibm-plex-mono-latin-500-normal.woff2);font-weight:500}}
html,body{{margin:0}} body{{width:1200px;height:630px;background:{PAPER} url("data:image/svg+xml,{cel}") 0 0/48px 83.14px;font-family:Jost;color:{INK};position:relative;overflow:hidden}}
.k{{position:absolute;left:72px;top:96px;font:500 22px Plex;letter-spacing:.08em;text-transform:uppercase;color:{AMBD}}}
h1{{position:absolute;left:68px;top:150px;margin:0;font:700 88px/1 Jost;letter-spacing:-.03em}}
.ext{{display:inline-block;background:{AMB};padding:8px 34px 18px;font-size:.6em;clip-path:polygon(20px 0,calc(100% - 20px) 0,100% 50%,calc(100% - 20px) 100%,20px 100%,0 50%);vertical-align:12px;margin-left:18px}}
.l{{position:absolute;left:72px;top:290px;font:500 38px Jost;color:{AMBD}}}
.r{{position:absolute;left:72px;top:372px;width:560px;font:500 28px/1.35 Jost}}
.f{{position:absolute;left:0;right:0;bottom:0;height:72px;background:{INK};color:{AMB};font:500 22px Plex;letter-spacing:.06em;display:flex;align-items:center;padding-left:72px}}
.p{{position:absolute;right:34px;top:58px;width:430px;height:430px}}
.p svg{{width:100%;height:100%}}
</style></head><body><p class="k">Code Fauna · curso grátis · PT/EN</p><h1>Honeybee<span class="ext">.auto</span></h1>
<p class="l">Trabalhe melhor, em equipe.</p><p class="r">Automação de processos do zero, jogando: 12 mundos, 36 missões e certificado.</p>
<div class="p"><svg viewBox="-170 -170 340 340"><path d="{hp(0, 0, 165)}" fill="{PAPER}" stroke="{INK}" stroke-width="2.5"/><path d="{hp(0, 0, 155)}" fill="none" stroke="{INK}" stroke-width="1"/><g transform="translate(0 18) scale(.98)">{honey_svg}</g></svg></div>
<div class="f">OBSERVAR → PREVER → EXPERIMENTAR → INTERPRETAR → TRANSFERIR</div></body></html>'''

def main():
    feitos = []
    def grava(nome, txt):
        (IMG / nome).write_text(txt, encoding="utf-8"); feitos.append(nome)
    grava("honey.svg", svg((-150, -165, 300, 290), bee(uid='h')))
    grava("honey-danca.svg", svg((-150, -165, 300, 290), bee(uid='d', antennae='up', wop=.85)))
    grava("gui.svg", svg((-190, -185, 380, 320), gui()))
    grava("jade.svg", svg((-130, -130, 260, 200), jade()))
    grava("neide.svg", svg((-190, -170, 380, 330), neide()))
    for n in range(1, 13):
        grava(f"glifo-{n:02d}.svg", svg((-17, -17, 34, 34), glifo(n)))
        grava(f"mundo-{n:02d}.svg", mundo(n))
    grava("projeto.svg", projeto())
    grava("glifo-projeto.svg", svg((-17, -17, 34, 34), glifo(13)))
    for q in ("pedidos", "planilhas", "fornecedores"):
        grava(f"com-{q}.svg", operacao(q))
    grava("marca.svg", svg((-14, -14, 28, 28), MARCA))
    # rasterizados: ícones e imagem de compartilhamento
    tmp = Path(tempfile.mkdtemp())
    (tmp / "icone.svg").write_text(icone(), encoding="utf-8")
    (tmp / "og.html").write_text(og_html(bee(uid='o')), encoding="utf-8")
    lista = [{"src": str(tmp / "icone.svg"), "out": str(IMG / n), "w": w, "h": w} for n, w in (("favicon-32.png", 32), ("apple-touch-icon.png", 180), ("icone-192.png", 192), ("icone-512.png", 512))]
    lista.append({"src": str(tmp / "og.html"), "out": str(tmp / "og.png"), "w": 1200, "h": 630})
    (tmp / "lista.json").write_text(json.dumps(lista))
    env = dict(os.environ)
    try:
        subprocess.run(["node", str(Path(__file__).parent / "rasterizar.mjs"), str(tmp / "lista.json")], check=True, env=env)
        from PIL import Image
        Image.open(tmp / "og.png").convert("RGB").save(IMG / "og.jpg", quality=86, optimize=True)
        for n in ("favicon-32.png", "apple-touch-icon.png", "icone-192.png", "icone-512.png"):
            Image.open(IMG / n).save(IMG / n, optimize=True)   # regrava sem metadados
        feitos += [x["out"].split("/")[-1] for x in lista[:-1]] + ["og.jpg"]
    except Exception as e:
        print("PNG não gerados (precisa de node + playwright):", e)
    print(f"{len(feitos)} imagens em img/")

if __name__ == "__main__":
    main()
