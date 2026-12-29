"""Letras raspadas na cera: o contorno das letras vira caminho SVG (fonte do próprio jogo)."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
RAIZ = Path(__file__).resolve().parents[2]
_F = {}
def fonte(nome="jost-latin-700-normal.woff2"):
    if nome not in _F:
        f = TTFont(RAIZ/"fontes"/nome); _F[nome] = (f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm)
    return _F[nome]
def texto(t, x, y, tam, nome="jost-latin-700-normal.woff2", centro=False, espaco=0):
    gs, cm, em = fonte(nome); k = tam/em; out = []; larg = sum(gs[cm.get(ord(c), cm[32])].width*k + espaco for c in t)
    if centro: x -= larg/2
    for c in t:
        g = gs[cm.get(ord(c), cm[32])]; p = SVGPathPen(gs); g.draw(TransformPen(p, (k, 0, 0, -k, x, y))); d = p.getCommands()
        if d: out.append(f'<path d="{d}"/>')
        x += g.width*k + espaco
    return "".join(out), larg
