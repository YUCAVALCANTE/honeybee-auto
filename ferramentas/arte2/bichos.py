"""A turma da Cooperativa Melia em prancha técnica, vista dorsal, no mesmo traço da Honey (abelha.py).
Gui: mamangava Xylocopa frontalis, fêmea. Robusta e preta, cabeça larga, tórax largo e peludo, abdome largo e brilhante,
  asas escuras (fumê), pernas grossas com escopa (escova de pelos) na tíbia traseira, sem corbícula.
Jade: jataí Tetragonisca angustula, guarda do ninho. Pequena e delgada, cabeça e tórax pretos, abdome âmbar-claro,
  asas maiores que o corpo e de nervação reduzida, tíbia traseira alargada em colher (corbícula), sem ferrão.
Dona Neide: beija-flor-tesoura Eupetomena macroura, como pele de museu com as asas abertas: bico longo e reto,
  asas longas e estreitas (primárias compridas, braço curto), cauda bem bifurcada, com as retrizes externas longas.
  Gravura em grafite: a plumagem verde-azulada vira tons de grafite e hachura (a paleta do jogo é grafite e âmbar).
Todo inseto tem duas antenas em cotovelo, seis pernas saindo do tórax e dois pares de asas (a anterior maior)."""
import math, random
from abelha import INK, INK2, AMB, AMBD, PAPER, WAX, hexpath, fur, seg, leg, mir, FW_OUT, FW_VEIN, HW_OUT, HW_VEIN, HAMULI

def P(pts): return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)

def asa(path, veias, base, ang, escala, fill, op, cor_veia=INK, w_veia=.6, extra=''):
    return (f'<g transform="translate({base[0]} {base[1]}) rotate({ang}) scale({escala})">'
            f'<path d="{path}" fill="{fill}" fill-opacity="{op}" stroke="{INK}" stroke-width="{1.15/escala:.2f}"/>'
            f'<path d="{veias}{extra}" fill="none" stroke="{cor_veia}" stroke-width="{w_veia/escala:.2f}" stroke-linejoin="round"/></g>')

def pelos_perna(pts, n, comp, seed, lado=1, cor=INK, w=.8):
    """escova de pelos ao longo de um segmento de perna (lado de fora)"""
    r = random.Random(seed); (x1, y1), (x2, y2) = pts
    dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy); nx, ny = -dy / L * lado, dx / L * lado
    s = []
    for k in range(n):
        t = (k + .5) / n; x = x1 + dx * t; y = y1 + dy * t; c = comp * r.uniform(.6, 1.1)
        s.append(f'M{x:.1f} {y:.1f}l{(nx * .85 + dx / L * .5) * c:.1f} {(ny * .85 + dy / L * .5) * c:.1f}')
    return f'<path d="{"".join(s)}" stroke="{cor}" stroke-width="{w}" stroke-linecap="round" fill="none"/>'

def antenas(escapo, flagelo, w_esc=3.2, w_fl=2, cor_esc=INK, detalhe=True):
    g = []
    for s in (1, -1):
        S = [(x * s, y) for x, y in escapo]; F = [(x * s, y) for x, y in flagelo]
        g.append(seg(S[0], S[1], w_esc, cor_esc))
        g.append(f'<path d="{P(F)}" stroke="{INK}" stroke-width="{w_fl}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
        g.append(f'<circle cx="{S[1][0]}" cy="{S[1][1]}" r="{w_esc * .8:.1f}" fill="{INK}"/>')
        if detalhe:
            for a, b in zip(F, F[1:]):
                for t in (.33, .66):
                    x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t
                    an = math.atan2(b[1] - a[1], b[0] - a[0]) + math.pi / 2
                    g.append(seg((x - 1.5 * math.cos(an), y - 1.5 * math.sin(an)), (x + 1.5 * math.cos(an), y + 1.5 * math.sin(an)), .6, PAPER))
    return ''.join(g)

def olhos(cx, cy_top, cy_bot, larg, uid, cor=INK, malha=INK2):
    g = [f'<defs>']
    for s, nm in ((1, 'R'), (-1, 'L')):
        x0 = cx * s
        e = (f'M{x0 - larg * .25 * s:.1f} {cy_top} C{x0 + larg * s:.1f} {cy_top + 3} {x0 + larg * 1.15 * s:.1f} {cy_bot - 10} {x0 + larg * .45 * s:.1f} {cy_bot}'
             f' C{x0 - larg * .1 * s:.1f} {cy_bot - 8} {x0 - larg * .45 * s:.1f} {cy_top + 10} {x0 - larg * .25 * s:.1f} {cy_top}Z')
        g.append(f'<clipPath id="{uid}e{nm}"><path d="{e}"/></clipPath>')
    g.append('</defs>')
    for s, nm in ((1, 'R'), (-1, 'L')):
        x0 = cx * s
        e = (f'M{x0 - larg * .25 * s:.1f} {cy_top} C{x0 + larg * s:.1f} {cy_top + 3} {x0 + larg * 1.15 * s:.1f} {cy_bot - 10} {x0 + larg * .45 * s:.1f} {cy_bot}'
             f' C{x0 - larg * .1 * s:.1f} {cy_bot - 8} {x0 - larg * .45 * s:.1f} {cy_top + 10} {x0 - larg * .25 * s:.1f} {cy_top}Z')
        g.append(f'<path d="{e}" fill="{cor}"/>')
        hx = [hexpath(x0 + i * 3.4 + (1.7 if j % 2 else 0), (cy_top + cy_bot) / 2 + j * 2.95, 1.7) for i in range(-4, 5) for j in range(-8, 9)]
        g.append(f'<path d="{"".join(hx)}" fill="none" stroke="{malha}" stroke-width=".5" clip-path="url(#{uid}e{nm})"/>')
        g.append(f'<path d="{e}" fill="none" stroke="{INK}" stroke-width="1.4"/>')
    return ''.join(g)

def ocelos(y, d=5, cor_anel=AMB):
    return ''.join(f'<circle cx="{x}" cy="{yy}" r="1.7" fill="{INK}" stroke="{cor_anel}" stroke-width=".6"/>' for x, yy in ((0, y), (-d, y + 6), (d, y + 6)))

# ---------------------------------------------------------------- Gui, mamangava (Xylocopa frontalis, fêmea)
# Desenho próprio, não a Honey recolorida: corpo largo e curto, tudo preto e peludo (contorno feito de pelos, não de linha),
# cabeça tão larga quanto o tórax, abdome largo e brilhante com franjas de pelo nos lados dos tergitos, pernas grossas e
# peludas com escopa, e as asas escuras de reflexo violeta dobradas para trás, por cima do abdome (pose de descanso).
GUI_FW = 'M0 -4 C24 -14 60 -20 96 -18 C114 -16 126 -8 126 2 C125 12 112 18 92 19 C62 21 30 16 8 9 C2 7 0 3 0 -4Z'
GUI_FWV = ('M2 -5 C26 -13 48 -17 70 -17 M70 -17 L78 -16 L76 -11 L70 -11Z M74 -14 C90 -15 104 -12 114 -6 C102 -4 88 -4 76 -6Z'
           ' M8 -2 C28 -7 48 -9 70 -9 M70 -9 L66 4 M84 -5 L82 6 M98 -5 L98 4 M60 4 C76 6 92 6 106 2 M12 4 C32 3 50 4 60 4'
           ' M16 8 C36 12 56 13 76 10')
GUI_HW = 'M0 -2 C24 -10 56 -13 78 -10 C88 -7 90 4 80 9 C58 14 28 11 5 5 C1 3 0 0 0 -2Z'
GUI_HWV = 'M2 -3 C26 -9 46 -10 62 -9 M5 2 C28 1 46 2 64 3 M36 2 L42 7 M62 -9 L64 3'

def franja(path_pts, n, comp, seed, cor=INK, w=1.2, fora=1):
    """pelos saindo de uma curva (lista de pontos), para o lado de fora: o contorno peludo da mamangava"""
    r = random.Random(seed); s = []
    tot = len(path_pts) - 1
    for k in range(n):
        t = k / n * tot; i = min(int(t), tot - 1); f = t - i
        (x1, y1), (x2, y2) = path_pts[i], path_pts[i + 1]
        x = x1 + (x2 - x1) * f; y = y1 + (y2 - y1) * f
        dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1
        nx, ny = dy / L * fora, -dx / L * fora
        c = comp * r.uniform(.55, 1.15); a = r.uniform(-.35, .35)
        ex = nx * math.cos(a) - ny * math.sin(a); ey = nx * math.sin(a) + ny * math.cos(a)
        s.append(f'M{x - ex * 2:.1f} {y - ey * 2:.1f}l{ex * c:.1f} {ey * c:.1f}')
    return f'<path d="{"".join(s)}" stroke="{cor}" stroke-width="{w}" stroke-linecap="round" fill="none"/>'

def elipse_pts(cx, cy, rx, ry, a0=0, a1=360, n=48):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]

def tufos(cx, cy, rx, ry, n, seed):
    """pelo do tórax em tufos curtos e direcionais: nasce na frente do escudo e penteia para trás e para os lados"""
    r = random.Random(seed); camadas = {'#34323B': [], '#4A4853': []}
    for k in range(n):
        while True:
            u, v = r.uniform(-1, 1), r.uniform(-1, 1)
            if u * u + v * v <= 1: break
        x, y = cx + u * rx, cy + v * ry
        ang = math.atan2(y - (cy - ry * 1.4), x - cx) + r.uniform(-.28, .28)
        L = r.uniform(2.6, 5.2)
        camadas['#4A4853' if k % 3 == 0 else '#34323B'].append(f'M{x:.1f} {y:.1f}l{L * math.cos(ang):.1f} {L * math.sin(ang):.1f}')
    return ''.join(f'<path d="{"".join(d)}" stroke="{c}" stroke-width="{1.1 if c == "#34323B" else .8}" stroke-linecap="round" fill="none"/>' for c, d in camadas.items())

def gui(uid='g'):
    g = [f'<defs><linearGradient id="{uid}asa" x1="0" y1="0" x2="1" y2="0">'
         f'<stop offset="0" stop-color="#2B2538"/><stop offset=".45" stop-color="#3A3054"/><stop offset=".7" stop-color="#4A3D6E"/><stop offset="1" stop-color="#1F1B28"/></linearGradient>'
         f'<linearGradient id="{uid}brilho" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6E6496" stop-opacity=".0"/><stop offset=".5" stop-color="#8A7DB8" stop-opacity=".55"/><stop offset="1" stop-color="#6E6496" stop-opacity="0"/></linearGradient></defs>']
    # pernas grossas e peludas, todas do tórax, abertas para os lados
    front = [(30, -66), (54, -74), (64, -96), (68, -116), (74, -130)]
    mid = [(40, -50), (68, -48), (92, -32), (106, -12), (114, 2)]
    hind = [(30, -26), (66, -14), (84, 12), (98, 54), (106, 80), (110, 94)]
    for Pt in (front, mir(front), mid, mir(mid)):
        g.append(leg(Pt, [6, 6.4, 5, 3]))
    for k, Pt in enumerate((front, mir(front), mid, mir(mid))):
        sd = 1 if Pt[2][0] > 0 else -1
        g.append(pelos_perna(Pt[1:3], 10, 7, 20 + k, sd, INK, 1.1))
        g.append(pelos_perna(Pt[2:4], 10, 8, 30 + k, sd, INK, 1.1))
        g.append(pelos_perna(Pt[2:4], 8, 5, 35 + k, -sd, INK2, .8))
    tras = []  # pernas traseiras: desenhadas depois das asas, saindo do fim do tórax, com o fêmur e a junta à mostra
    for k, Pt in enumerate((hind, mir(hind))):
        sd = 1 if Pt[2][0] > 0 else -1
        tras.append(leg(Pt[:3], [6.4, 7]))
        (x1, y1), (x2, y2) = Pt[2], Pt[3]
        dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
        poly = [(x1 + nx * 4, y1 + ny * 4), (x2 + nx * 7, y2 + ny * 7), (x2 - nx * 6, y2 - ny * 6), (x1 - nx * 4, y1 - ny * 4)]
        tras.append(f'<path d="{P(poly)}Z" fill="{INK}"/>')
        tras.append(pelos_perna(Pt[2:4], 30, 12, 40 + k, sd, INK, 1.3))      # escopa: escova densa de pelos
        tras.append(pelos_perna(Pt[2:4], 18, 8, 50 + k, -sd, INK, 1))
        tras.append(leg(Pt[3:], [7, 3]))
        tras.append(pelos_perna(Pt[3:5], 12, 9, 60 + k, sd, INK, 1.2))
    # abdome largo e curto, preto-azulado brilhante, franja de pelos nos lados de cada tergito
    abd = 'M0 -24 C40 -24 64 -2 66 30 C68 66 46 98 0 108 C-46 98 -68 66 -66 30 C-64 -2 -40 -24 0 -24Z'
    g.append(f'<defs><clipPath id="{uid}abd"><path d="{abd}"/></clipPath></defs>')
    g.append(franja(elipse_pts(0, 40, 66, 66, -80, 80, 30), 70, 9, 71, INK, 1.3))
    g.append(franja(elipse_pts(0, 40, 66, 66, 100, 260, 30), 70, 9, 72, INK, 1.3))
    g.append(f'<path d="{abd}" fill="#1B1A1F"/>')
    bg = [f'<g clip-path="url(#{uid}abd)">']
    for y in (6, 32, 56, 78, 96):
        bg.append(f'<path d="M-80 {y} Q0 {y + 16} 80 {y}" stroke="#3E3C47" stroke-width="2.4" fill="none"/>')
        bg.append(f'<path d="M-80 {y + 3} Q0 {y + 19} 80 {y + 3}" stroke="#0E0D10" stroke-width="1.2" fill="none"/>')
    bg.append('</g>'); g += bg
    g.append(f'<path d="{abd}" fill="none" stroke="{INK}" stroke-width="1.4"/>')
    # asas dobradas para trás, por cima do abdome: escuras, com reflexo violeta
    for s_ in (1, -1):
        sx = 'scale(-1 1)' if s_ < 0 else 'translate(0 0)'
        hw = (f'<g transform="translate(30 -44) rotate(64)"><path d="{GUI_HW}" fill="url(#{uid}asa)" fill-opacity=".88" stroke="{INK}" stroke-width="1.2"/>'
              f'<path d="{GUI_HWV}" fill="none" stroke="#9A90C0" stroke-width=".7"/></g>')
        fw = (f'<g transform="translate(28 -58) rotate(56)"><path d="{GUI_FW}" fill="url(#{uid}asa)" fill-opacity=".9" stroke="{INK}" stroke-width="1.2"/>'
              f'<path d="{GUI_FW}" fill="url(#{uid}brilho)"/>'
              f'<path d="{GUI_FWV}" fill="none" stroke="#A69CCB" stroke-width=".75" stroke-linejoin="round"/></g>')
        g.append(f'<g transform="{sx}">{hw}{fw}</g>')
    g += tras
    # tórax redondo e largo, coberto de pelo: o contorno é uma franja densa
    g.append(franja(elipse_pts(0, -46, 46, 32, 0, 360, 60), 190, 10, 13, INK, 1.4))
    g.append(f'<ellipse cx="0" cy="-46" rx="46" ry="32" fill="#1B1A1F"/>')
    g.append(tufos(0, -46, 42, 28, 420, 17))
    g.append(f'<path d="M-24 -24 Q0 -16 24 -24 L20 -16 Q0 -10 -20 -16Z" fill="#2C2B33" stroke="{INK}" stroke-width=".8"/>')
    g.append(f'<path d="M-40 -60 l7 -3 l2 8 l-7 2z M40 -60 l-7 -3 l-2 8 l7 2z" fill="#3E3C47"/>')
    # cabeça larga e achatada, quase tão larga quanto o tórax, com olhos laterais e mandíbulas fortes
    hd = 'M0 -122 C26 -122 42 -114 44 -100 C45 -88 32 -80 0 -80 C-32 -80 -45 -88 -44 -100 C-42 -114 -26 -122 0 -122Z'
    g.append(f'<path d="M-12 -120 C-18 -128 -10 -134 -3 -130 L-4 -122Z M12 -120 C18 -128 10 -134 3 -130 L4 -122Z" fill="{INK}" stroke="{INK}" stroke-width="1.2"/>')
    g.append(franja([(-44, -100), (-40, -114), (-26, -122), (0, -124), (26, -122), (40, -114), (44, -100)], 50, 6, 23, INK, 1.1))
    g.append(f'<path d="{hd}" fill="#1B1A1F" stroke="{INK}" stroke-width="1.6"/>')
    g.append(olhos(31, -118, -84, 11, uid, INK, '#3E3C47'))
    g.append(ocelos(-110, 6, '#3E3C47'))
    g.append(tufos(0, -101, 24, 11, 110, 29))
    # mandíbulas fortes, para a frente, cruzando um pouco na ponta
    for m in (1, -1):
        g.append(f'<path d="M{14 * m} -121 C{17 * m} -129 {12 * m} -137 {2 * m} -139 C{6 * m} -134 {7 * m} -128 {6 * m} -121Z" fill="#26242C" stroke="#5A5866" stroke-width="1.1" stroke-linejoin="round"/>')
    g.append(antenas([(8, -120), (14, -150)], [(14, -150), (30, -156), (44, -164), (54, -176)], 3.8, 2.4, INK, False))
    return '<g class="gui">' + ''.join(g) + '</g>'

# ---------------------------------------------------------------- Jade, jataí (Tetragonisca angustula)
JADE_FW = 'M0 -2.5 C20 -10 56 -15 92 -14 C108 -13 118 -8 119 -2 C119 5 108 10 90 11 C60 13 28 10 8 6 C2 4 0 1 0 -2.5Z'
JADE_FWV = 'M1 -3.5 C24 -10 46 -13 70 -13.5 L76 -12 M8 -1.5 C28 -5 46 -6 62 -6 L70 -13.5'  # nervação reduzida: só a borda da frente
JADE_HW = 'M0 -2 C22 -7 50 -9 70 -7 C78 -5 80 2 72 5 C52 9 26 8 5 4 C1 2 0 0 0 -2Z'
JADE_HWV = 'M2 -2.6 C24 -6.5 42 -7.5 54 -7'

def jade(uid='j'):
    """Jataí: abelha pequena e dourada, sem ferrão. Pose de prancha como a Honey (asas abertas para a frente), para ler
    como abelha e não como mosca: cabeça larga com olhos verde-acinzentados, antenas em cotovelo, tórax arredondado,
    abdome curto dourado, tíbia traseira alargada em colher (corbícula) com resina, asas claras de nervação reduzida."""
    OURO, OURO_E, CAST = '#C9A055', '#9C7A3C', '#4A3D2C'
    OLHO, OLHO_M = '#7E8F62', '#5D6B45'
    g = []
    front = [(16, -48), (30, -54), (38, -68), (42, -80), (46, -90)]
    mid = [(19, -38), (36, -36), (50, -26), (60, -12), (66, -2)]
    hind = [(16, -26), (32, -20), (44, 0), (54, 26), (59, 40), (62, 50)]
    for Pt in (front, mir(front), mid, mir(mid)):
        g.append(leg(Pt, [2.4, 2.6, 2, 1.4]))
    for Pt in (hind, mir(hind)):
        g.append(leg(Pt[:3], [2.6, 3]))
        (x1, y1), (x2, y2) = Pt[2], Pt[3]
        dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
        poly = [(x1 + nx * 1.8, y1 + ny * 1.8), (x2 + nx * 8.5, y2 + ny * 8.5), (x2 - nx * 5, y2 - ny * 5), (x1 - nx * 1.8, y1 - ny * 1.8)]
        g.append(f'<path d="{P(poly)}Z" fill="{INK}"/>')
        cx, cy = x1 + dx * .66 + nx * 1.6, y1 + dy * .66 + ny * 1.6
        g.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="3.4" ry="5" transform="rotate({math.degrees(math.atan2(dy, dx)) - 90:.0f} {cx:.1f} {cy:.1f})" fill="{AMB}" stroke="{INK}" stroke-width=".8"/>')
        g.append(leg(Pt[3:], [3.4, 1.4]))
    # abdome curto e dourado, com faixas finas mais escuras; sem ferrão
    abd = 'M0 -16 C17 -16 26 -2 26 15 C26 32 17 46 0 52 C-17 46 -26 32 -26 15 C-26 -2 -17 -16 0 -16Z'
    g.append(f'<defs><clipPath id="{uid}abd"><path d="{abd}"/></clipPath></defs>')
    g.append(f'<path d="{abd}" fill="{OURO}"/>')
    g.append(f'<g clip-path="url(#{uid}abd)">' + ''.join(f'<path d="M-30 {y} Q0 {y + 7} 30 {y}" stroke="{OURO_E}" stroke-width="2" fill="none"/>' for y in (2, 15, 27, 38))
             + f'<ellipse cx="-8" cy="12" rx="5" ry="16" fill="{PAPER}" opacity=".28"/></g>')
    g.append(f'<path d="{abd}" fill="none" stroke="{INK}" stroke-width="1.5"/>')
    g.append(f'<path d="M-4 -19 L4 -19 L3.5 -14 L-3.5 -14Z" fill="{INK}"/>')
    # tórax arredondado, castanho-escuro, com pelos dourados curtos e escutelo claro
    th = 'M0 -58 C16 -58 25 -48 24 -36 C23 -25 15 -18 0 -18 C-15 -18 -23 -25 -24 -36 C-25 -48 -16 -58 0 -58Z'
    g.append(fur(0, -38, 24, 20, 70, OURO_E, 23, (2.5, 4.5), .8))
    g.append(f'<path d="{th}" fill="{CAST}" stroke="{INK}" stroke-width="1.5"/>')
    g.append(fur(0, -38, 16, 13, 50, OURO, 24, (1.5, 3), .7))
    g.append(f'<path d="M-15 -26 Q0 -21 15 -26 L12 -20 Q0 -16 -12 -20Z" fill="{OURO}" stroke="{INK}" stroke-width=".8"/>')
    g.append(f'<path d="M-19 -46 l4 -2 l1.5 5 l-4 1.5z M19 -46 l-4 -2 l-1.5 5 l4 1.5z" fill="{OURO}"/>')
    # cabeça larga (mais larga que alta), olhos verde-acinzentados, face com marcas douradas e mandíbulas claras
    hd = 'M0 -84 C16 -84 27 -78 28 -69 C29 -61 20 -56 0 -56 C-20 -56 -29 -61 -28 -69 C-27 -78 -16 -84 0 -84Z'
    g.append(f'<path d="M-5 -82 C-8 -89 -3 -92 -1 -89 L-2 -84Z M5 -82 C8 -89 3 -92 1 -89 L2 -84Z" fill="{OURO}" stroke="{INK}" stroke-width=".8"/>')
    g.append(f'<path d="{hd}" fill="{CAST}" stroke="{INK}" stroke-width="1.5"/>')
    g.append(olhos(19, -82, -59, 8, uid, OLHO, OLHO_M))
    g.append(f'<path d="M-6 -66 L0 -78 L6 -66 Z" fill="{OURO}" opacity=".9"/>')
    g.append(ocelos(-78, 4, OURO))
    g.append(antenas([(4, -82), (9, -100)], [(9, -100), (19, -104), (28, -110), (34, -118)], 2.4, 1.6, OURO_E))
    # asas claras, maiores que o corpo, nervação reduzida, abertas para a frente como num exemplar de coleção
    for s_ in (1, -1):
        sx = 'scale(-1 1)' if s_ < 0 else 'translate(0 0)'
        g.append(f'<g transform="{sx}">' + asa(JADE_HW, JADE_HWV, (18, -34), -4, .8, '#FFFFFF', .6, INK, .6)
                 + asa(JADE_FW, JADE_FWV, (17, -44), -20, .82, '#FFFFFF', .55, INK, .8) + '</g>')
    return '<g class="jade">' + ''.join(g) + '</g>'

# ---------------------------------------------------------------- Dona Neide, beija-flor-tesoura (Eupetomena macroura)
def pena(base, ponta, larg, cor=INK2, w=1):
    (x1, y1), (x2, y2) = base, ponta
    dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
    a = (x1 + nx * larg * .5, y1 + ny * larg * .5); b = (x1 - nx * larg * .5, y1 - ny * larg * .5)
    m1 = (x1 + dx * .6 + nx * larg * .55, y1 + dy * .6 + ny * larg * .55); m2 = (x1 + dx * .6 - nx * larg * .55, y1 + dy * .6 - ny * larg * .55)
    return (f'<path d="M{a[0]:.1f} {a[1]:.1f}Q{m1[0]:.1f} {m1[1]:.1f} {x2:.1f} {y2:.1f}Q{m2[0]:.1f} {m2[1]:.1f} {b[0]:.1f} {b[1]:.1f}Z" fill="{cor}" stroke="{INK}" stroke-width="{w}" stroke-linejoin="round"/>'
            f'<path d="M{x1:.1f} {y1:.1f}L{x1 + dx * .92:.1f} {y1 + dy * .92:.1f}" stroke="{INK}" stroke-width=".6"/>')

def neide(uid='n'):
    """Beija-flor-tesoura de perfil, pairando: cabeça redonda e grande para o corpo, bico longo e quase reto, olho escuro
    com a pinta branca atrás, cabeça e peito azul-violeta iridescente, dorso verde iridescente, asas estreitas erguidas
    e a cauda longa e bem bifurcada (a tesoura), azul-escura. Desenhado num eixo do corpo e girado 25 graus."""
    VIO1, VIO2, VERDE1, VERDE2, CAUDA = '#2F3A8C', '#6C5FC7', '#1F6B4E', '#5FAE84', '#232C5E'
    d = (f'<defs>'
         f'<linearGradient id="{uid}vio" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{VIO2}"/><stop offset=".55" stop-color="{VIO1}"/><stop offset="1" stop-color="#1E2560"/></linearGradient>'
         f'<linearGradient id="{uid}ver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{VERDE2}"/><stop offset=".5" stop-color="{VERDE1}"/><stop offset="1" stop-color="#134A36"/></linearGradient>'
         f'<linearGradient id="{uid}cau" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2E3B7A"/><stop offset="1" stop-color="{CAUDA}"/></linearGradient>'
         f'<linearGradient id="{uid}asa" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4A4640"/><stop offset="1" stop-color="#7B766D"/></linearGradient>'
         f'</defs>')
    g = [d]
    def pena_cauda(base, ponta, larg, fill):
        (x1, y1), (x2, y2) = base, ponta
        dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
        a = (x1 + nx * larg / 2, y1 + ny * larg / 2); b = (x1 - nx * larg / 2, y1 - ny * larg / 2)
        m1 = (x1 + dx * .55 + nx * larg * .5, y1 + dy * .55 + ny * larg * .5); m2 = (x1 + dx * .55 - nx * larg * .5, y1 + dy * .55 - ny * larg * .5)
        return (f'<path d="M{a[0]:.1f} {a[1]:.1f}Q{m1[0]:.1f} {m1[1]:.1f} {x2:.1f} {y2:.1f}Q{m2[0]:.1f} {m2[1]:.1f} {b[0]:.1f} {b[1]:.1f}Z" fill="{fill}" stroke="{INK}" stroke-width="1" stroke-linejoin="round"/>'
                f'<path d="M{x1:.1f} {y1:.1f}L{x1 + dx * .9:.1f} {y1 + dy * .9:.1f}" stroke="#141A3A" stroke-width=".7"/>')
    c = []
    # asa do lado de lá (atrás do corpo), mais escura
    c.append(f'<path d="M14 -18 C26 -60 52 -112 78 -140 C84 -132 82 -118 74 -100 C62 -70 44 -40 30 -12Z" fill="url(#{uid}asa)" fill-opacity=".55" stroke="{INK}" stroke-width="1"/>')
    # cauda em tesoura: duas retrizes externas longas abrindo em V, internas curtas
    c.append(pena_cauda((78, 4), (196, -26), 12, f'url(#{uid}cau)'))
    c.append(pena_cauda((78, 8), (190, 46), 12, f'url(#{uid}cau)'))
    c.append(pena_cauda((76, 5), (140, -6), 10, f'url(#{uid}cau)'))
    c.append(pena_cauda((76, 7), (136, 22), 10, f'url(#{uid}cau)'))
    # corpo: dorso verde, ventre mais claro, peito violeta
    corpo = 'M-40 -4 C-38 -26 -8 -30 26 -24 C52 -19 72 -8 84 2 C72 12 52 22 26 25 C-6 28 -38 22 -40 -4Z'
    c.append(f'<defs><clipPath id="{uid}c"><path d="{corpo}"/></clipPath></defs>')
    c.append(f'<path d="{corpo}" fill="url(#{uid}ver)"/>')
    c.append(f'<g clip-path="url(#{uid}c)"><path d="M-50 4 C-20 10 20 14 90 6 L90 40 L-50 40Z" fill="#6D8F7E"/>'
             f'<path d="M-50 -40 C-36 -10 -30 10 -24 40 L-60 40Z" fill="url(#{uid}vio)"/>')
    esc = []
    for j in range(4):
        for i in range(9):
            x = -18 + i * 9 + (4.5 if j % 2 else 0); y = -20 + j * 6
            esc.append(f'M{x - 4:.1f} {y:.1f}Q{x:.1f} {y + 3.5:.1f} {x + 4:.1f} {y:.1f}')
    c.append(f'<path d="{"".join(esc)}" stroke="#9FD3B4" stroke-width=".7" fill="none" opacity=".7"/></g>')
    c.append(f'<path d="{corpo}" fill="none" stroke="{INK}" stroke-width="1.6"/>')
    # pés recolhidos
    c.append(f'<path d="M6 24 l-3 7 M12 24 l-1 7 M2 31 h6 M9 31 h5" stroke="{INK}" stroke-width="1.4" stroke-linecap="round"/>')
    # cabeça grande e redonda, violeta, com bico longo
    c.append(f'<path d="M-66 -9 L-152 -16 L-152 -14.4 L-66 -3Z" fill="{INK}"/>')
    c.append(f'<circle cx="-50" cy="-8" r="22" fill="url(#{uid}vio)" stroke="{INK}" stroke-width="1.6"/>')
    c.append(f'<path d="M-64 -20 C-56 -28 -42 -28 -34 -20" stroke="#8E84E0" stroke-width="1.4" fill="none" opacity=".8"/>')
    c.append(f'<circle cx="-56" cy="-11" r="4.6" fill="#0E0D10"/><circle cx="-57.4" cy="-12.6" r="1.3" fill="{PAPER}"/>')
    c.append(f'<ellipse cx="-47" cy="-13" rx="2" ry="1.3" fill="{PAPER}"/>')   # a pinta branca atrás do olho
    # asa do lado de cá, erguida (batida para cima), estreita, com as primárias marcadas
    asa_c = 'M10 -22 C18 -66 36 -118 56 -150 C64 -146 66 -132 62 -114 C54 -78 40 -46 28 -16Z'
    c.append(f'<path d="{asa_c}" fill="url(#{uid}asa)" fill-opacity=".9" stroke="{INK}" stroke-width="1.3"/>')
    c.append('<path d="' + ''.join(f'M{18 + k * 2.2:.1f} -24 L{56 + k * 1.2:.1f} {-148 + k * 13}' for k in range(6)) + f'" stroke="#2A2824" stroke-width=".7" fill="none"/>')
    c.append(f'<path d="M12 -24 C20 -44 30 -58 40 -66 C34 -48 28 -34 26 -18Z" fill="url(#{uid}ver)" stroke="{INK}" stroke-width=".9"/>')
    g.append(f'<g transform="translate(-33 -12) rotate(25)">' + ''.join(c) + '</g>')
    return '<g class="neide">' + ''.join(g) + '</g>'
