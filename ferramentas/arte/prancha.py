"""Prancha dos bichos em encáustica gráfica, como a fileira de baixo da régua: fundo de cera crua, cada bicho
sozinho, nome raspado embaixo. As três abelhas na mesma escala, com barra de 1 cm calculada pelo tamanho
desenhado (corpo, da cabeça à ponta do abdome, sem antenas): mamangava ~2,5 cm, operária ~1,2 cm, jataí ~0,45 cm.
Dona Neide fica à parte, com barra própria (5 cm; do bico à ponta da cauda ~17 cm, medido no desenho).
Ao lado da Honeybee, o avatar (rosto de frente). Uso: python3 prancha.py saida.png [esc]"""
import sys
from grafica import Quadro, Pose, reta
from bichos import honey, avatar, gui, neide_pousada, jade
from letras import texto

AT = "atkinson-hyperlegible-next-latin-700-normal.woff2"
IT = .2126                                                                   # tan 12°: o itálico é o texto inclinado
def rotulo(q, cx, y, nome, comum, cientifico):
    """nome raspado; embaixo, o nome comum e o científico (em itálico), tudo em grafite"""
    d, _ = texto(nome, cx, y, 30, centro=True); q.risco(q.mask(d), falha=0, labio=False)
    _, l1 = texto(comum + " ", 0, 0, 17, AT); _, l2 = texto(cientifico, 0, 0, 17, AT)
    x0 = cx - (l1 + l2)/2; yb = y + 28
    d1, _ = texto(comum + " ", x0, yb, 17, AT); d2, _ = texto(cientifico, x0 + l1, yb, 17, AT)
    q.risco(q.mask(d1), falha=0, labio=False)
    q.risco(q.mask(f'<g transform="translate({IT*yb:.2f} 0) skewX(-12)">{d2}</g>'), falha=0, labio=False)
def barra(q, x, y, Lb, txt):
    q.risco(reta([(x, y), (x + Lb, y)]) + reta([(x, y-8), (x, y+8)]) + reta([(x + Lb, y-8), (x + Lb, y+8)]), 3.2, falha=0)
    d, _ = texto(txt, x + Lb + 14, y + 6, 17, AT); q.risco(q.mask(d), falha=0, labio=False)

def prancha(saida, esc=2):
    W, H = 1440, 620
    q = Quadro(W, H, esc, semente=23)
    CM = 130                                     # px por centímetro (as três abelhas)
    kg = 2.5*CM/246; kh = 1.2*CM/222; kj = .45*CM/144          # corpo desenhado, da cabeça à ponta do abdome: Gui 246, operária 222, jataí 144 (unidades locais)
    chao = 440
    gui(q, Pose(36, chao - 210*kg, kg))
    honey(q, Pose(500, chao - 186*kh, kh), humor="feliz")
    jade(q, Pose(840, chao - 136*kj, kj))
    avatar(q, 760, 130, 150)
    d, _ = texto("avatar", 760, 232, 17, AT, centro=True); q.risco(q.mask(d), falha=0, labio=False)
    q.risco(reta([(1000, 60), (1000, 560)]), 3.0, falha=0)                     # a outra escala fica à parte
    from cena import galho
    kn = 1.3; nx, ny = 1140, 6
    galho(q, [(nx + 40*kn, ny + 232*kn), (nx + 100*kn, ny + 230*kn), (nx + 170*kn, ny + 236*kn)], 8)      # o poleiro
    neide_pousada(q, Pose(nx, ny, kn))
    rotulo(q, 250, 500, "Gui", "mamangava", "Xylocopa frontalis")
    rotulo(q, 610, 500, "Honeybee", "operária de", "Apis mellifera")
    rotulo(q, 870, 500, "Jade", "jataí", "Tetragonisca angustula")
    rotulo(q, 1220, 500, "Dona Neide", "beija-flor-tesoura", "Eupetomena macroura")
    barra(q, 330, 572, CM, "1 cm (as três abelhas)")
    barra(q, 1110, 572, 5*326*kn/17, "5 cm")                  # do bico (-30, 85) à ponta da cauda (178, 336): ~326 unidades = 17 cm
    q.moldura(); q.acabar(); q.salvar(saida)

if __name__ == "__main__":
    import time; t = time.time()
    prancha(sys.argv[1] if len(sys.argv) > 1 else "/tmp/bichos.png", float(sys.argv[2]) if len(sys.argv) > 2 else 2)
    print(f"{time.time()-t:.1f}s")
