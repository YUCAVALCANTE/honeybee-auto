"""Honeybee.auto: peças para escrever o conteúdo das missões em Python (PT e EN lado a lado).
Os arquivos ato1.py … ato4.py usam estas funções; gerar_conteudo.py junta tudo em conteudo/jogo.json."""

def L(pt, en):
    return {"pt": pt, "en": en}

# ---------- contextos ----------
def recibos(*itens):
    return {"tipo": "recibos", "itens": [{"rot": r, "val": v} for r, v in itens]}
def tabela(colunas, linhas, legenda=None):
    return {"tipo": "tabela", "colunas": colunas, "linhas": linhas, **({"legenda": legenda} if legenda else {})}
def nota(texto, titulo=None):
    return {"tipo": "nota", "texto": texto, **({"titulo": titulo} if titulo else {})}
def ficha(titulo, *linhas):
    return {"tipo": "ficha", "titulo": titulo, "linhas": [list(x) for x in linhas]}
def fluxo(colunas, legenda=None):
    """colunas = [[nó, nó], [nó], ...]; nó = L(...) ou (L(...), True) para destacar"""
    cols = [[{"t": n[0], "destaque": True} if isinstance(n, tuple) else {"t": n} for n in c] for c in colunas]
    return {"tipo": "fluxo", "colunas": cols, **({"legenda": legenda} if legenda else {})}

# ---------- exercícios ----------
def _base(tipo, enunciado, explica, pistas, contexto=None, **extra):
    assert len(pistas) == 2, enunciado
    d = {"tipo": tipo, "enunciado": enunciado, "explica": explica, "pistas": pistas}
    if contexto: d["contexto"] = contexto if isinstance(contexto, list) else [contexto]
    d.update({k: v for k, v in extra.items() if v is not None})
    return d

_giro = [0]

def _girar(opcoes):
    """Põe a certa numa posição que gira (A, B, C, A...), mantendo a ordem das erradas.
    Sem isso, quem escreve tende a pôr a certa sempre no começo."""
    certa = next(o for o in opcoes if o[1])
    erradas = [o for o in opcoes if not o[1]]
    alvo = _giro[0] % len(opcoes)
    _giro[0] += 1
    return erradas[:alvo] + [certa] + erradas[alvo:]

def escolha(enunciado, opcoes, explica, pistas, contexto=None, apoio=None):
    """opcoes = [(texto, certa, porque)]: exatamente uma certa; o porquê aparece quando a pessoa escolhe aquela ficha."""
    assert sum(1 for o in opcoes if o[1]) == 1, enunciado
    opcoes = _girar(opcoes)
    return _base("escolha", enunciado, explica, pistas, contexto, apoio=apoio,
                 opcoes=[{"texto": t, "certa": c, "porque": p} for t, c, p in opcoes])

def multipla(enunciado, opcoes, explica, pistas, contexto=None, apoio=None):
    """opcoes = [(texto, certa)]"""
    assert any(c for _, c in opcoes) and not all(c for _, c in opcoes), enunciado
    return _base("multipla", enunciado, explica, pistas, contexto, apoio=apoio, opcoes=[{"texto": t, "certa": c} for t, c in opcoes])

def classificar(enunciado, categorias, itens, explica, pistas, contexto=None, apoio=None):
    """categorias = [(id, nome)]; itens = [(texto, id)]"""
    ids = {c[0] for c in categorias}
    assert all(i[1] in ids for i in itens), enunciado
    return _base("classificar", enunciado, explica, pistas, contexto, apoio=apoio,
                 categorias=[{"id": i, "nome": n} for i, n in categorias], itens=[{"texto": t, "cat": c} for t, c in itens])

def ordenar(enunciado, itens, explica, pistas, contexto=None, apoio=None):
    """itens já na ordem certa; o jogo embaralha"""
    return _base("ordenar", enunciado, explica, pistas, contexto, apoio=apoio, itens=itens)

def meta(t, c, erro=None):
    """Uma meta da bancada: c = [saída do modelo, operador, valor] (js/jogo/fluxos.js); erro = o que dizer quando falta."""
    d = {"t": t, "c": list(c)}
    if erro: d["erro"] = erro
    return d

MODELOS = {"processo", "fluxo", "roi", "plataforma"}
def din(id, rot, ini, passo=0.1, **k): return {"id": id, "rot": rot, "tipo": "dinheiro", "ini": ini, "passo": passo, **k}
def qtd(id, rot, ini, passo=1, un=None, **k): return {"id": id, "rot": rot, "tipo": "num", "ini": ini, "passo": passo, **({"un": un} if un else {}), **k}
def opc(id, rot, ini, ops, **k): return {"id": id, "rot": rot, "tipo": "opc", "ini": ini, "ops": [list(o) for o in ops], **k}
def hora(id, rot, ini, **k): return {"id": id, "rot": rot, "tipo": "hora", "ini": ini, **k}
def liga(id, rot, ini=False): return {"id": id, "rot": rot, "tipo": "liga", "ini": ini}

def lab(enunciado, modelo, cenario, metas, solucao, explica, pistas, apoio=None):
    """A bancada: um modelo de js/jogo/fluxos.js com campos para mexer. solucao = {campo: valor} que cumpre as metas (o CI confere)."""
    assert modelo in MODELOS, modelo
    ids = {c["id"] for c in cenario["campos"]}
    assert set(solucao) <= ids, (enunciado, set(solucao) - ids)
    return _base("lab", enunciado, explica, pistas, None, apoio=apoio, modelo=modelo, cenario=cenario, metas=metas, solucao=solucao)

def numero(enunciado, resposta, explica, pistas, contexto=None, unidade=None, tolerancia=0.05, rotulo=None, dica_erro=None, apoio=None):
    return _base("numero", enunciado, explica, pistas, contexto, apoio=apoio, resposta=resposta, unidade=unidade, tolerancia=tolerancia,
                 rotulo=rotulo, dicaErro=dica_erro)

def termo(t, d):
    return {"t": t, "d": d}

def missao(id, mundo, titulo, quem, abertura, ideia, termos, etapas, transf, regra, revisao, resumo=None, desafio=False, aparte=None):
    assert quem in ("honey", "gui", "neide", "jade")
    assert all(r["tipo"] == "escolha" for r in revisao) and revisao, id
    d = {"id": id, "mundo": mundo, "titulo": titulo, "quem": quem, "abertura": abertura, "ideia": ideia, "termos": termos,
         "etapas": etapas, "transf": transf, "regra": regra, "revisao": revisao}
    if resumo: d["resumo"] = resumo
    if desafio: d["desafio"] = True
    if aparte:  # uma fala curta de outro personagem na abertura (quem é dono do caso e ainda não apareceu)
        assert aparte[0] in ("honey", "gui", "neide", "jade") and aparte[0] != quem, id
        d["aparte"] = {"quem": aparte[0], "texto": aparte[1]}
    return d

# ---------- mundos e atos (a ordem e os atos vêm do GDD e de conteudo/site.json) ----------
ATOS = [
    {"nome": L("Descobrir", "Discover")},
    {"nome": L("Fundamentar", "Lay foundations")},
    {"nome": L("Investigar", "Investigate")},
    {"nome": L("Entregar", "Deliver")},
]
MUNDOS = [
    (1, "Process", "processo", L("Mapear e simplificar processos", "Mapping and simplifying processes")),
    (2, "Trigger", "gatilho", L("Eventos e gatilhos", "Events and triggers")),
    (3, "Actions", "acoes", L("Ações e parâmetros", "Actions and parameters")),
    (4, "Conditions", "condicoes", L("Regras e ramificações", "Rules and branches")),
    (5, "Transform", "transformar", L("Mapeamento de dados", "Data mapping")),
    (6, "Connect", "conectar", L("APIs e webhooks", "APIs and webhooks")),
    (7, "Retry", "repetir", L("Falhas, repetição e idempotência", "Failures, retries and idempotency")),
    (8, "RPA", "rpa", L("Automação de interface e limites", "Interface automation and its limits")),
    (9, "LowCode", "lowcode", L("Comparar plataformas", "Comparing platforms")),
    (10, "Agents", "agentes", L("IA com aprovação humana", "AI with human approval")),
    (11, "Measure", "medir", L("ROI, tempo e qualidade", "ROI, time and quality")),
    (12, "Control", "controle", L("Permissões, logs e manutenção", "Permissions, logs and maintenance")),
]
