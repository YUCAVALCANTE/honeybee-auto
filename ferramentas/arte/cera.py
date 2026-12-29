"""Cera translúcida fora do registro para as peças de nove fatias (botões, placas, balões, etiquetas, painéis):
o miolo deixa de ser chapado. A demão ganha manchas de espessura (mais e menos cera), um brilho leitoso no alto
à esquerda, a cor um pouco deslocada da linha de grafite (fora do registro) e fica translúcida (o favo aparece por trás).
Roda uma vez sobre a peça recém-feita: encerar(caminho)."""
import numpy as np, cv2
from PIL import Image

def encerar(cam, sem=3, opacidade=.84, desloca=(3, -2)):
    im = np.asarray(Image.open(cam).convert("RGBA")).astype(np.float32)/255
    h, w = im.shape[:2]; rgb, a = im[..., :3], im[..., 3]
    lum = rgb @ np.array([.3, .59, .11], np.float32)
    linha = (lum < .32) & (a > .5)                                   # o grafite fica como está
    miolo = (a > .02) & ~linha
    rg = np.random.default_rng(sem)
    def mancha(sig, amp):
        g = cv2.GaussianBlur(rg.standard_normal((h, w)).astype(np.float32), (0, 0), sig); return g/(g.std() + 1e-6)*amp
    esp = 1 + mancha(max(w, h)/9, .045) + mancha(3, .012)            # espessura da cera
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    brilho = np.clip(1 - np.hypot((xx - w*.28)/(w*.55), (yy - h*.2)/(h*.45)), 0, 1)**2*.16
    cera = np.clip(rgb*esp[..., None] + brilho[..., None], 0, 1)
    # fora do registro: a cor desliza uns px em relação à linha
    M = np.float32([[1, 0, desloca[0]], [0, 1, desloca[1]]])
    cera_d = cv2.warpAffine(cera, M, (w, h), borderMode=cv2.BORDER_REPLICATE)
    m_d = cv2.warpAffine(miolo.astype(np.float32), M, (w, h)) > .5
    out = rgb.copy(); sel = miolo & m_d; out[sel] = cera_d[sel]; out[miolo & ~m_d] = cera[miolo & ~m_d]
    na = a.copy(); na[miolo] = np.minimum(a[miolo], opacidade + .1*brilho[miolo])
    Image.fromarray((np.dstack([out, na])*255).astype(np.uint8), "RGBA").save(cam, quality=90, method=6)

PECAS = ["btn-branco", "btn-laranja", "btn-amarelo", "opc", "opc-sel", "opc-certa", "opc-errada", "painel",
         "placa-op", "placa-op-sel", "placa-op-certa", "placa-op-errada", "balao", "etiqueta"]

def fora_do_registro(cam, d=(7, -5)):
    """o campo de cor desliza em relação ao traço: passa da linha de um lado e deixa uma fresta de cera clara do outro"""
    im = np.asarray(Image.open(cam).convert("RGBA")).astype(np.float32)/255
    h, w = im.shape[:2]; rgb, a = im[..., :3], im[..., 3]
    lum = rgb @ np.array([.3, .59, .11], np.float32)
    linha = (lum < .32) & (a > .4)
    miolo = ((a > .02) & ~linha).astype(np.float32)
    M = np.float32([[1, 0, d[0]], [0, 1, d[1]]])
    rgb_s = cv2.warpAffine(rgb*miolo[..., None], M, (w, h)); a_s = cv2.warpAffine(a*miolo, M, (w, h)); m_s = cv2.warpAffine(miolo, M, (w, h))
    rgb_s = rgb_s/np.maximum(m_s, 1e-4)[..., None]
    out = np.zeros_like(im)
    fresta = (miolo > 0) & (m_s < .5)                                  # onde a cor saiu: a cera clara, quase sem pigmento
    out[fresta, :3] = rgb[fresta]*.35 + .65*np.array([.99, .97, .9], np.float32); out[fresta, 3] = a[fresta]*.9
    cob = m_s > .02
    out[cob, :3] = rgb_s[cob]; out[cob, 3] = np.maximum(out[cob, 3], a_s[cob])
    lin = linha | ((lum < .45) & (a > .6))
    out[lin, :3] = rgb[lin]; out[lin, 3] = np.maximum(out[lin, 3], a[lin])
    Image.fromarray((np.clip(out, 0, 1)*255).astype(np.uint8), "RGBA").save(cam, quality=90, method=6)
