"""Gera as páginas do Honeybee.auto a partir do conteúdo: index.html (a casca do jogo), ementa/, aulas/ e 404.html.
As páginas estáticas trazem português e inglês (data-l); js/pagina.js mostra o idioma escolhido. Sem JavaScript, fica o português.
Uso: python3 ferramentas/gerar_paginas.py [--conferir]"""
import html, json, re, sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent
C = json.loads((RAIZ / "conteudo/jogo.json").read_text(encoding="utf-8"))
# versão do conteúdo: muda sempre que jogo.json muda, para o navegador nunca juntar conteúdo velho com código novo
VC = __import__("hashlib").sha256((RAIZ / "conteudo/jogo.json").read_bytes()).hexdigest()[:10]
SITE = json.loads((RAIZ / "conteudo/site.json").read_text(encoding="utf-8"))
S = SITE["mundos"]
V = 10  # versão do CSS: suba ao mudar css/
URL = "https://yucavalcante.com/honeybee-auto/"
HORAS = 14
CSP = ("default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://*.goatcounter.com; font-src 'self'; "
       "connect-src 'self' https://mssudkzjvzbbdnlwnxso.supabase.co https://*.goatcounter.com; object-src 'none'; base-uri 'self'; form-action 'none'")
e = lambda s: html.escape(str(s), quote=False)
def neg(s): return colar(_neg(s))
# sem palavra sozinha na última linha: a última palavra curta fica presa à anterior (texto com 4 palavras ou mais)
def colar(s):
    # as últimas palavras ficam presas (espaço não separável) até somar 10 letras (no máximo 15); para no primeiro pedaço com tag
    p = s.rstrip().split(" ")
    if len(p) < 4 or "<" in p[-1] or ">" in p[-1]: return s
    if len(p) < 6:  # texto curto (título): só as duas últimas palavras ficam juntas
        return " ".join(p[:-2]) + " " + p[-2] + "\u00a0" + p[-1] if len(p[-2]) + len(p[-1]) < 14 and not re.search(r"[<>]", p[-2]) else s
    k, cauda = len(p) - 1, len(p[-1])
    while k > 1 and cauda < 10 and cauda + len(p[k - 1]) + 1 <= 15 and not re.search(r"[<>]", p[k - 1]): k -= 1; cauda += len(p[k]) + 1
    return " ".join(p[:k]) + " " + "\u00a0".join(p[k:])
def _neg(s): return re.sub(r"(?<![\w*])\*([^*\s][^*]*)\*(?![\w*])", r"<em>\1</em>", re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", re.sub(r"(\d) (?=(?:h|min|s|ms|kg|g|mil|reais|meses|dias|%)(?!\w))", "\\1\u00a0", e(s)))).replace("R$ ", "R$\u00a0")
def rico(s):
    sai, lista = [], []
    for l in s.split("\n") + [""]:
        if l.startswith("- "): lista.append(f"<li>{neg(l[2:])}</li>"); continue
        if lista: sai.append("<ul>" + "".join(lista) + "</ul>"); lista = []
        if l.strip(): sai.append(f"<p>{neg(l)}</p>")
    return "".join(sai)
def duas(tag, pt, en, cls="", f=neg):
    c = f' class="{cls}"' if cls else ""
    return f'<{tag}{c} data-l="pt">{f(pt)}</{tag}><{tag}{c} data-l="en" lang="en" hidden>{f(en)}</{tag}>'
def d(tag, o, cls="", f=neg):
    if isinstance(o, str): return f"<{tag}>{f(o)}</{tag}>"
    return duas(tag, o["pt"], o["en"], cls, f)
vai = lambda pt, en: f'<span data-l="pt">{neg(pt)}</span><span data-l="en" lang="en" hidden>{neg(en)}</span>'
FIG = {"honey": ("honey", 300, 290), "gui": ("gui", 380, 320), "neide": ("neide", 380, 330), "jade": ("jade", 260, 200)}
ESP = {"honey": "Apis mellifera", "gui": "Xylocopa frontalis", "neide": "Eupetomena macroura", "jade": "Tetragonisca angustula"}
MARCA = '<svg viewBox="-14 -14 28 28" aria-hidden="true" focusable="false"><path d="M10.8 6.2L0 12.5L-10.8 6.2L-10.8 -6.2L0 -12.5L10.8 -6.2Z" fill="#E39B1B" stroke="#22201D" stroke-width="2"/><path d="M-5 -3h4v6h-4zM2 -3h4v6h-4zM-1 0h3" fill="none" stroke="#22201D" stroke-width="1.6"/></svg>'
QUEM = {"honey": ("Honey", "Honey"), "gui": ("Gui", "Gui"), "neide": ("Dona Neide", "Dona Neide"), "jade": ("Jade", "Jade")}
ATO = [(a["nome"]["pt"], a["nome"]["en"], a["desc"]["pt"], a["desc"]["en"]) for a in SITE["atos"]]
# o título e a descrição do site antigo (conteudo/site.json), agora que o jogo está no ar
SEO = {k: {l: v.replace("Em breve, em português e inglês.", "Jogável e grátis, em português e inglês.").replace("Coming soon, in Portuguese and English.", "Playable and free, in Portuguese and English.") for l, v in SITE["seo"][k].items()} for k in ("titulo", "desc")}
img = lambda r, nome, w, h, cls="", extra=' loading="lazy"': f'<img{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} src="{r}img/{nome}" alt="" width="{w}" height="{h}"{extra}>'
PROV = {"@type": "Organization", "name": "Code Fauna", "url": "https://yucavalcante.com/code-fauna/"}

def cabeca(r, cam, titulo, desc, ld, tipo="website", jogo=False, limite=(60, 155)):
    assert len(titulo) <= limite[0] and len(desc) <= limite[1], (titulo, len(titulo), len(desc))
    u = URL + cam
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
{f'<script src="{r}js/lento.js" async fetchpriority="high"></script>{chr(10)}' if jogo else ''}<title>{e(titulo)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#22201D">
<link rel="canonical" href="{u}">
<link rel="icon" href="{r}img/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="{r}img/apple-touch-icon.png">
<link rel="manifest" href="{r}manifest.webmanifest">
<meta property="og:type" content="{tipo}">
<meta property="og:site_name" content="Code Fauna">
<meta property="og:title" content="{html.escape(titulo)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{u}">
<meta property="og:image" content="{URL}img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Honeybee.auto: a abelha Honey em prancha técnica dentro de uma célula hexagonal, com o fluxo observar, prever, experimentar, interpretar e transferir.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{URL}img/og.jpg">
<meta property="og:locale" content="pt_BR">
<meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<link rel="preload" href="{r}fontes/jost-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{r}css/base.css?v={V}">
<link rel="stylesheet" href="{r}css/{"jogo" if jogo else "paginas"}.css?v={V}">
<link rel="preload" href="{r}img/honey.svg" as="image">
{f'<meta name="versao-conteudo" content="{VC}">' + chr(10) + f'<link rel="preload" href="{r}conteudo/jogo.json?v={VC}" as="fetch" crossorigin>' + chr(10) + f'<link rel="modulepreload" href="{r}js/jogo/app.js">' if jogo else f'<script src="{r}js/pagina.js" type="module"></script>'}
<script src="/code-fauna/js/medicao.js" defer></script>
</head>
'''
def topo(r):
    return f'''<body>
<a class="pular" href="#conteudo">{vai("Pular para o conteúdo", "Skip to content")}</a>
<header class="topo"><div class="topo-in">
  <a class="voltar-cf" href="/code-fauna/" aria-label="Code Fauna"><span aria-hidden="true">‹</span><span class="vt">Code Fauna</span></a>
  <a class="marca" href="{r}">{MARCA}<span>Honeybee<b>.auto</b></span></a>
  <nav class="topo-acoes" aria-label="Atalhos / Shortcuts"><div class="lang" role="group" aria-label="Idioma / Language"><button type="button" data-lang="pt" aria-pressed="true" aria-label="PT, Português">PT</button><button type="button" data-lang="en" aria-pressed="false" aria-label="EN, English">EN</button></div><span class="topo-js" data-topo-js></span></nav>
</div></header>
<div id="anuncio" class="visualmente-oculto" aria-live="polite"></div>
<main id="conteudo" tabindex="-1">
'''
def pe(r):
    # o mesmo rodapé do jogo (js/jogo/ui.js, rodape): mesmo texto e mesmos links
    return f'''</main>
<footer class="rodape">
  <p>{vai("Honeybee.auto faz parte da Code Fauna. Gratuito e de código aberto. A cooperativa, os personagens, as plataformas e os valores são fictícios: nada no jogo envia mensagem, mexe em conta ou conecta serviço real.", "Honeybee.auto is part of Code Fauna. Free and open source. The co-op, characters, platforms and amounts are fictional: nothing in the game sends messages, touches accounts or connects to real services.")}</p>
  <p class="links"><a href="/code-fauna/">{vai("Todos os jogos da Code Fauna", "All Code Fauna games")}</a><a href="{r}ementa/">{vai("Ementa", "Syllabus")}</a><a href="{r}aulas/">{vai("Aulas para ler", "Lessons to read")}</a><a href="{r}#/abelha">{vai("A abelha de verdade", "The real honeybee")}</a><a href="{r}#/oficina">{vai("Bancada livre", "Open bench")}</a><a href="https://github.com/YUCAVALCANTE/honeybee-auto">{vai("Código no GitHub", "Code on GitHub")}</a><a href="/code-fauna/privacidade/">{vai("Privacidade", "Privacy")}</a><a href="/code-fauna/termos/">{vai("Termos de uso", "Terms of use")}</a></p>
</footer>
</body>
</html>
'''
def curso(u):
    return {"@context": "https://schema.org", "@type": "Course", "name": "Honeybee.auto · Curso de automação de processos grátis", "url": u, "image": URL + "img/og.jpg",
      "description": "Automação de processos do zero, jogando: mapa as-is e to-be, gatilhos, ações, regras, mapeamento de dados, APIs e webhooks, falhas e idempotência, RPA, low-code, agentes de IA com aprovação humana, ROI e controles.",
      "inLanguage": ["pt-BR", "en"], "isAccessibleForFree": True, "educationalLevel": "Iniciante",
      "teaches": SITE["seo"]["ensina"],
      "provider": PROV, "author": {"@type": "Person", "name": "Yury Cavalcante", "url": "https://yucavalcante.com/"},
      "hasCourseInstance": {"@type": "CourseInstance", "courseMode": "Online", "courseWorkload": f"PT{HORAS}H"},
      "offers": {"@type": "Offer", "price": 0, "priceCurrency": "BRL", "category": "Free"},
      "syllabusSections": [{"@type": "Syllabus", "name": f"Mundo {m['numero']} · {S[m['numero'] - 1]['nome_pt']}", "description": m["tema"]["pt"]} for m in C["mundos"]]}

saida = {}
# ---------- o jogo
lista = "\n".join(f'      <li><a href="aulas/{m["numero"]:02d}/">{e(S[m["numero"] - 1]["nome_pt"])}: {e(m["tema"]["pt"])}</a> ' + "; ".join(e(C["missoes"][i]["titulo"]["pt"]) for i in m["missoes"]) + "</li>" for m in C["mundos"])
saida["index.html"] = cabeca("", "", SEO["titulo"]["pt"], SEO["desc"]["pt"], curso(URL), jogo=True, limite=(70, 230)) + f'''<body>
<a class="pular" href="#app">Pular para o conteúdo</a>
<header id="topo" class="topo"></header>
<main id="app" tabindex="-1">
  <div class="carregando">
    <h1>Honeybee.auto: curso de automação de processos grátis, do zero e jogando</h1>
    <p>A Cooperativa Melia perde horas com tarefas repetidas toda semana. Com a Honey, uma abelha operária, você primeiro redesenha o processo e só depois automatiza: gatilhos, regras, dados, APIs, falhas, RPA, plataformas, agentes de IA com aprovação humana, ROI e controles. São {len(C["mundos"])} mundos, {len(C["ordem"])} missões, um projeto final e certificado gratuito, em português e inglês, sem instalar nada. Tudo é simulado.</p>
    <p>Enchendo os favos…</p>
    <ol>
{lista}
    </ol>
    <p><a href="ementa/">Ver a ementa completa</a></p>
  </div>
</main>
<noscript><p class="carregando">O jogo precisa de JavaScript. As <a href="aulas/">aulas para ler</a> funcionam sem ele.</p></noscript>
<div id="anuncio" class="visualmente-oculto" aria-live="polite"></div>
<script src="js/abrir.js"></script>
</body>
</html>
'''
# ---------- a ementa: o favo da cooperativa; cada mundo é uma célula, com o texto ao lado
def peca(m):
    n = m["numero"]; w = S[n - 1]
    itens = "".join(f"<li>{d('span', C['missoes'][i]['titulo'])}</li>" for i in m["missoes"])
    return f'''<li class="em-peca" id="mundo-{n}">
  <div class="em-arte">{img("../", f"mundo-{n:02d}.svg", 120, 120)}</div>
  <div class="em-tx"><h3><span class="em-n">{n:02d}</span> {vai(w["nome_pt"], w["nome"])}</h3>
    {duas("p", m["tema"]["pt"], m["tema"]["en"], "em-tema")}
    {d("p", m["sabe"], "em-sabe")}
    <ul class="em-missoes">{itens}</ul>
    <a class="em-aula" href="../aulas/{n:02d}/">{vai(f"Ler a aula de {w['nome_pt']}", f"Read the {w['nome']} lesson")}</a>
  </div></li>'''
partes = ""
for a in (1, 2, 3, 4):
    ms = [m for m in C["mundos"] if m["ato"] == a]
    partes += f'<section class="em-ato" aria-labelledby="ato-{a}"><h2 id="ato-{a}"><span>{vai(f"Parte {a}", f"Part {a}")}</span> {vai(ATO[a-1][0], ATO[a-1][1])}</h2>{duas("p", ATO[a-1][2], ATO[a-1][3], "em-frase")}<ol class="em-pecas" start="{ms[0]["numero"]}">{"".join(peca(m) for m in ms)}</ol></section>'
gente = [("gui", 400, 400, "Gui, a mamangava", "Gui, the carpenter bee", "Assistente administrativo. Quer automatizar tudo, até o que nem devia existir; os fluxos dele são o ponto de partida.", "Admin assistant. Wants to automate everything, even what shouldn't exist; his flows are the starting point."),
 ("neide", 400, 400, "Dona Neide, o beija-flor-tesoura", "Dona Neide, the swallow-tailed hummingbird", "Gerente da operação há 30 anos. E se cair no feriado? Quem conserta quando você sair de férias?", "Operations manager for 30 years. What if it falls on a holiday? Who fixes it when you go on leave?"),
 ("jade", 400, 400, "Jade, a jataí", "Jade, the jataí bee", "Guarda da entrada do ninho. Cuida de permissões, segredos, registros e aprovações.", "Guard of the nest entrance. Looks after permissions, secrets, logs and approvals.")]
cast = "".join(f'<li><figure class="fala-fig">{img("../", f"{g[0]}.svg", *FIG[g[0]][1:])}</figure><div><p class="especie"><i>{ESP[g[0]]}</i></p><h3>{vai(g[3], g[4])}</h3>{duas("p", g[5], g[6])}</div></li>' for g in gente)
perg = [("Preciso saber programar?", "Do I need to know how to code?", "Não. Lógica básica ajuda, e cada palavra nova é explicada na hora. A bancada simula o fluxo com você; o código aparece só para ler.", "No. Basic logic helps, and each new word is explained on the spot. The bench simulates the flow with you; code only shows up to read."),
 ("O jogo conecta em algum serviço de verdade?", "Does the game connect to any real service?", "Não. Tudo é simulado: nada envia mensagem, mexe em conta ou conecta serviço real. As plataformas dos exercícios são inventadas.", "No. Everything is simulated: nothing sends messages, touches accounts or connects to real services. The platforms in the exercises are made up."),
 ("Vou aprender uma ferramenta específica?", "Will I learn a specific tool?", "Não uma marca. Você aprende o que vale em qualquer ferramenta: gatilhos, regras, mapeamento de dados, tentativas, idempotência, aprovação humana e controles. Nomes reais aparecem só como exemplos de categoria, nunca como recomendação.", "Not a brand. You learn what holds in any tool: triggers, rules, data mapping, retries, idempotency, human approval and controls. Real names only appear as examples of a category, never as a recommendation."),
 ("Dá para mexer sem metas?", "Can I play without goals?", "Dá. Na Bancada livre há uma semana de pedidos da cooperativa para ligar e desligar as peças do fluxo. O que você mexe fica só no seu aparelho.", "Yes. On the Open bench there is a week of the co-op's orders to switch flow pieces on and off. What you change stays only on your device."),
 ("Tem certificado?", "Is there a certificate?", f"Tem, gratuito, de {HORAS} horas, depois das {len(C['ordem'])} missões e do projeto final. Com a conta opcional, ele ganha um código de verificação.", f"Yes, a free {HORAS}-hour one, after the {len(C['ordem'])} missions and the final project. With the optional account it gets a verification code.")]
H = SITE["hero"]["lead"]
saida["ementa/index.html"] = cabeca("../", "ementa/", "Ementa do curso de automação de processos · Honeybee.auto", "Os 12 mundos do Honeybee.auto: processos, gatilhos, regras, dados, APIs, falhas, RPA, low-code, agentes de IA, ROI e controles.", curso(URL + "ementa/")) + topo("../") + f'''<section class="capa">
  <div class="capa-tx">
    <p class="kicker">{vai("Cooperativa Melia · curso grátis", "Melia Co-op · free course")}</p>
    <h1><span class="titulo-marca">Honeybee<span class="ext">.auto</span></span><span class="visualmente-oculto">: {vai("Curso de automação de processos, do zero", "Process automation course, from scratch")}</span></h1>
    {duas("p", "Trabalhe melhor, em equipe.", "Work smarter, together.", "slogan")}
    <p class="capa-h1" aria-hidden="true">{vai("Curso de automação de processos, do zero", "Process automation course, from scratch")}</p>
    {duas("p", H["pt"], H["en"], "lead")}
    <p class="acoes acoes-par"><a class="btn laranja grande" href="../">{vai("Começar a jornada", "Start the journey")}</a><a class="btn branco grande" href="#favo">{vai("Ver os 12 mundos", "See the 12 worlds")}</a></p>
    <ul class="fatos"><li><b>{len(C["ordem"])}</b> {vai("missões", "missions")}</li><li><b>{HORAS} h</b> {vai("de curso", "of course")}</li><li><b>PT · EN</b> {vai("nos dois idiomas", "in both languages")}</li><li><b>R$ 0</b> {vai("com certificado", "certificate included")}</li></ul>
  </div>
  <figure class="capa-prancha" aria-hidden="true">{img("../", "honey.svg", 300, 290, "capa-honey", "")}</figure>
</section>
<div class="ciclo"><div class="ciclo-in"><p class="rotulo">{vai("Toda missão segue o fluxo", "Every mission follows the flow")}</p><ol>{"".join(f'<li class="{f}"><span class="no">{vai(a, b)}</span><span class="liga" aria-hidden="true"></span></li>' for a, b, f in (("observar", "observe", "terminal"), ("prever", "predict", "processo"), ("experimentar", "experiment", "processo"), ("interpretar", "interpret", "processo"), ("transferir", "transfer", "terminal")))}</ol></div></div>
<section class="prova" aria-labelledby="prova-t"><div class="prova-tx">
  <h2 id="prova-t">{vai("Mexa: de quanto em quanto tempo consultar?", "Try it: how often should the flow poll?")}</h2>
  {duas("p", "Seis pedidos chegam ao longo do dia. Um fluxo que consulta a loja de tempos em tempos gasta execuções; um que consulta pouco deixa pedido esperando. Mude o intervalo e veja os dois números.", "Six orders arrive over the day. A flow that polls the shop now and then spends runs; one that rarely polls leaves orders waiting. Change the interval and watch both numbers.")}
  <div class="prova-caixa" data-prova><label for="prova-min">{vai("Consultar a cada (minutos)", "Poll every (minutes)")}</label><input id="prova-min" type="range" min="5" max="240" step="5" value="60"></div></div>
  <div class="prova-arte"><div data-demo></div><p data-frase aria-live="polite"></p></div>
  <noscript><p>1.440 ÷ 60 = <strong>24 execuções</strong> por dia</p></noscript>
</section>
<div id="favo" class="em-favo">{partes}</div>
<section class="projeto-em"><div>
  <p class="kicker">{vai("Projeto final", "Final project")}</p><h2>{vai("A operação da colmeia, antes e depois", "The hive's operation, before and after")}</h2>
  {duas("p", "Escolha uma operação da cooperativa (pedidos da loja, planilhas de colheita ou pagamentos a fornecedores) e entregue o fluxo em nove passos sem dica: mapa de antes e depois, fluxo testado contra falhas, controles, quem decide e uma conta honesta de benefício. Com 75 pontos e nenhum passo essencial falhando, o certificado é seu.", "Choose one of the co-op's operations (shop orders, harvest spreadsheets or supplier payments) and deliver the flow in nine steps with no hints: a before-and-after map, a flow tested against failures, controls, who decides and an honest benefit sum. With 75 points and no essential step failing, the certificate is yours.")}
  {duas("p", "**Quer mexer sem metas?** Na Bancada livre há uma semana inteira de pedidos para ligar e desligar as peças do fluxo.", "**Want to play without goals?** On the Open bench there is a whole week of orders to switch flow pieces on and off.")}</div>
  {img("../", "projeto.svg", 120, 120, "pe-cel")}
</section>
<section class="turma" aria-labelledby="turma-t"><h2 id="turma-t">{vai("Quem trabalha na Cooperativa Melia", "Who works at the Melia Co-op")}</h2><ul>{cast}</ul></section>
<section class="perguntas"><h2>{vai("Perguntas", "Questions")}</h2>{"".join(f"<details><summary>{vai(q[0], q[1])}</summary>{duas('p', q[2], q[3])}</details>" for q in perg)}
  <p class="acoes"><a class="btn laranja grande" href="../">{vai("Começar pelo mundo 1", "Start with world 1")}</a></p></section>
''' + pe("../")

# ---------- aulas para ler
AVISO = f'<p class="lembrete">{vai("**Só para estudar.** Tudo aqui é simulado: nenhum fluxo envia mensagem, mexe em conta ou conecta serviço de verdade. As plataformas dos exemplos são inventadas.", "**For study only.** Everything here is simulated: no flow sends messages, touches accounts or connects to real services. The platforms in the examples are made up.")}</p>'
def aula(m):
    n = m["numero"]; w = S[n - 1]; nome = w["nome_pt"]; corpo = ""
    for k, i in enumerate(m["missoes"], 1):
        x = C["missoes"][i]; q = x["quem"]
        et = next(t for t in x["etapas"] if t["tipo"] in ("escolha", "lab", "numero"))
        termos = "".join(f'<div><dt>{d("span", t["t"])}</dt><dd>{d("span", t["d"])}</dd></div>' for t in x["termos"])
        passo = lambda n, tit, miolo, cls="": f'<li class="af-passo {cls}"><span class="af-n" aria-hidden="true">{n}</span><div class="af-corpo"><p class="af-tit">{tit}</p>{miolo}</div></li>'
        corpo += f'''<section class="aula-parte" id="{i}" aria-labelledby="t-{i}">
  <header class="ap-cab"><p class="kicker">{vai(f"Parte {k} de {len(m['missoes'])}", f"Part {k} of {len(m['missoes'])}")}</p><h2 id="t-{i}">{d("span", x["titulo"])}</h2></header>
  <ol class="aula-fluxo">
  {passo(1, vai("O caso", "The case"), f'<div class="fala fala-{q}"><figure class="fala-fig" aria-hidden="true"><img class="fala-ret" src="../../img/{FIG[q][0]}.svg" alt="" width="{FIG[q][1]}" height="{FIG[q][2]}" loading="lazy"></figure><div class="fala-papel"><p class="fala-quem">{vai(*QUEM[q])} <small><i>{ESP[q]}</i></small></p>{d("div", x["abertura"], "", rico)}</div></div>')}
  {passo(2, vai("A ideia", "The idea"), d("div", x["ideia"], "aula-ideia", rico))}
  {passo("?", vai("Tente antes de abrir", "Try before opening"), f'<details class="aula-conta"><summary>{d("span", et["enunciado"])}</summary>{d("div", et["explica"], "", rico)}</details>', "af-decisao")}
  {passo(3, vai("Palavras novas", "New words"), f'<dl class="aula-termos">{termos}</dl>') if x["termos"] else ""}
  {passo(4, vai("Para levar no bolso", "To keep in your pocket"), f'<p class="aula-regra">{d("span", x["regra"])}</p><p class="af-jogo"><a class="btn branco mini" href="../../#/missao/{i}">{vai("Fazer esta missão no jogo", "Do this mission in the game")}</a></p>', "af-fim")}
  </ol>
</section>'''
    ant = f'<a class="btn branco" href="../{n-1:02d}/">{vai("‹ " + S[n-2]["nome_pt"], "‹ " + S[n-2]["nome"])}</a>' if n > 1 else ""
    prox = f'<a class="btn laranja" href="../{n+1:02d}/">{vai(S[n]["nome_pt"] + " ›", S[n]["nome"] + " ›")}</a>' if n < 12 else f'<a class="btn laranja" href="../../">{vai("Ir para o jogo", "Go to the game")}</a>'
    u = f"aulas/{n:02d}/"
    ld = {"@context": "https://schema.org", "@type": "LearningResource", "name": f"{nome}: {m['tema']['pt']}", "url": URL + u, "inLanguage": ["pt-BR", "en"], "isAccessibleForFree": True, "learningResourceType": "Aula", "teaches": m["tema"]["pt"], "image": URL + "img/og.jpg",
          "isPartOf": {"@type": "Course", "name": "Honeybee.auto · Curso de automação de processos grátis", "url": URL, "description": "Curso gratuito de automação de processos, do zero.", "provider": PROV}, "provider": PROV}
    tit = f"{nome}: {m['tema']['pt'].rstrip('.')} · Honeybee.auto"
    if len(tit) > 60: tit = f"{nome} · Aula de automação · Honeybee.auto"
    desc = f"Aula grátis de automação de processos, {n} de 12. " + w["missao"]["pt"].replace("**", "")
    saida[u + "index.html"] = cabeca("../../", u, tit, desc[:155], ld, "article") + topo("../../") + f'''<div class="pagina larga">
  <a class="voltar" href="../">{vai("‹ Todas as aulas", "‹ All lessons")}</a>
  <header class="aula-capa papel"><div><p class="kicker">{vai(f"Aula {n} de 12", f"Lesson {n} of 12")}</p><h1>{vai(nome, w["nome"])}</h1>{duas("p", m["tema"]["pt"], m["tema"]["en"], "lead")}{d("p", w["missao"])}</div>{img("../../", f"mundo-{n:02d}.svg", 120, 120, "", "")}</header>
{AVISO if n in (6, 8, 10, 12) else ""}{corpo}
  <p class="acoes aula-nav">{ant}{prox}</p>
</div>''' + pe("../../")
for m in C["mundos"]: aula(m)
indice = "".join(f'<li class="ix-parte"><p class="ix-cab"><span>{vai(f"Parte {a}", f"Part {a}")}</span> {vai(ATO[a-1][0], ATO[a-1][1])}</p><ol class="ix-fluxo" start="{3*a-2}">' + "".join(f'<li><a href="{m["numero"]:02d}/">{img("../", f"mundo-{m['numero']:02d}.svg", 120, 120)}<b><span class="ix-n">{m["numero"]:02d}</span> {vai(S[m["numero"]-1]["nome_pt"], S[m["numero"]-1]["nome"])}</b>{duas("small", m["tema"]["pt"], m["tema"]["en"])}</a></li>' for m in C["mundos"] if m["ato"] == a) + '</ol></li>' for a in (1, 2, 3, 4))
saida["aulas/index.html"] = cabeca("../", "aulas/", "Aulas grátis de automação de processos · Honeybee.auto", "As 12 aulas do Honeybee.auto em texto: processos, gatilhos, regras, dados, APIs, falhas, RPA, low-code, agentes de IA, ROI e controles.",
    {"@context": "https://schema.org", "@type": "ItemList", "name": "Aulas do Honeybee.auto", "itemListElement": [{"@type": "ListItem", "position": m["numero"], "name": S[m["numero"]-1]["nome_pt"], "url": f"{URL}aulas/{m['numero']:02d}/"} for m in C["mundos"]]}) + topo("../") + f'''<div class="pagina larga"><header class="papel"><h1>{vai("O caderno de fluxos da Honey", "Honey's flow notebook")}</h1>{duas("p", "As mesmas lições do jogo, para ler com calma ou imprimir. As simulações de verdade você faz na bancada.", "The same lessons as the game, to read at your own pace or print. The real simulations happen at the bench.", "lead")}<p class="acoes"><a class="btn laranja" href="../">{vai("Ir para o jogo", "Go to the game")}</a><a class="btn branco" href="../ementa/">{vai("Ver a ementa", "See the syllabus")}</a></p></header>
<ol class="indice">{indice}</ol></div>''' + pe("../")
# ---------- 404 (caminhos absolutos: ela aparece em qualquer endereço)
B = "/honeybee-auto/"
saida["404.html"] = cabeca(B, "404.html", "Página não encontrada · Honeybee.auto", "Esta página não existe.", {"@context": "https://schema.org", "@type": "WebPage", "name": "404"}).replace('<link rel="canonical" href="' + URL + '404.html">', '<meta name="robots" content="noindex">') + topo(B) + f'''<div class="pagina"><section class="papel perdida"><figure class="fala-fig perdida-fig">{img(B, "honey.svg", 300, 290, "", "")}</figure><div><p class="kicker">404</p><h1>{vai("Esta célula está vazia", "This cell is empty")}</h1>{duas("p", "O endereço pode ter um erro de digitação. A Honey procurou em todos os favos e não achou nada.", "There may be a typo in the address. Honey searched every comb and found nothing.")}<p class="acoes"><a class="btn laranja" href="{B}">{vai("Voltar ao favo", "Back to the comb")}</a><a class="btn branco" href="{B}aulas/">{vai("Ver as aulas", "See the lessons")}</a></p></div></section></div>''' + pe(B)

errado = []
for cam, txt in saida.items():
    f = RAIZ / cam
    if "--conferir" in sys.argv:
        if not f.exists() or f.read_text(encoding="utf-8") != txt: errado.append(cam)
    else:
        f.parent.mkdir(parents=True, exist_ok=True); f.write_text(txt, encoding="utf-8")
if errado: sys.exit("fora de dia (rode python3 ferramentas/gerar_paginas.py): " + ", ".join(errado))
print(f"{len(saida)} páginas " + ("em dia" if "--conferir" in sys.argv else "geradas"))
