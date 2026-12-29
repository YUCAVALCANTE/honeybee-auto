"""Projeto final: A operação da colmeia, antes e depois. Três operações fictícias da Cooperativa Melia; nove passos e 100 pontos cada.
Formato de dados: PROJETO = {id, titulo, cenario, como, minimo, passos, dimensoes, comunidades}, cada operação
{id, nome, desc, decisoes}; cada passo é uma prova (bancada ou conta, com pontos) ou uma decisão (opções com pontos).
Rubrica (GDD: mapa, fluxo e testes, controles, benefício e explicação), ids de dimensão usados em "dimensao":
  mapa 20 (mapa de antes e depois 15 + etapa desnecessária 5), fluxo 25 (testes de falha 20 + conta 5),
  controles 25 (bancada de controles 15 + quem decide 10), beneficio 15 (análise de retorno), explicacao 15 (8 + 7).
Passa com 75 E sem falha nos passos essenciais (testes de falha, controles e quem decide).
Todas as bancadas usam só campos e saídas do plano (modelos processo, fluxo e roi); a conta de cada solução está em comentário."""
from conteudo import *

def op(t, p, porque): return {"texto": t, "pontos": p, "porque": porque}
def girar(k, ops):
    m = max(ops, key=lambda o: o["pontos"]); r = [o for o in ops if o is not m]; a = k % len(ops)
    return r[:a] + [m] + r[a:]
SEM = [L("Siga as metas.", "Follow the goals.")] * 2
def prova(tema, dim, pts, x, ok, nao, ess=False):
    return {"tema": tema, "dimensao": dim, "essencial": ess, "pontos": pts, "enunciado": x["enunciado"], "lab": x, "porque_ok": ok, "porque_nao": nao}
def decide(k, tema, dim, enun, ops, ess=False):
    return {"tema": tema, "dimensao": dim, "essencial": ess, "enunciado": enun, "opcoes": girar(k, ops)}

DIMENSOES = {"mapa": L("Mapa de antes e depois", "Before-and-after map"), "fluxo": L("Fluxo e testes de falha", "Flow and failure tests"), "controles": L("Controles", "Controls"),
             "beneficio": L("Benefício", "Benefit"), "explicacao": L("Explicação", "Explanation")}

def ev(id, pt, en, t, **k): return {"id": id, "nome": L(pt, en), "t": t, **k}
def etapa(id, pt, en, min, tipo, quem): return {"id": id, "nome": L(pt, en), "min": min, "tipo": tipo, "quem": quem}
def tarefa(id, pt, en, vezes, min, erro, construir, manter): return {"id": id, "nome": L(pt, en), "vezes": vezes, "min": min, "erro": erro, "construir": construir, "manter": manter}

TENT = lambda ini: qtd("tentativas", L("Tentativas extras", "Extra attempts"), ini, 1, min=0, max=6)
ESPERA = lambda: opc("espera", L("Espera entre tentativas", "Wait between attempts"), "fixa", [("fixa", L("Fixa, 1 segundo", "Fixed, 1 second")), ("crescente", L("Crescente, com jitter", "Growing, with jitter"))])
CHAVE = lambda rot=None: liga("chave", rot or L("Chave de idempotência", "Idempotency key"))
VALIDAR = lambda: liga("validar", L("Validar campos obrigatórios", "Validate required fields"))
FILA = lambda: liga("filaErros", L("Fila de erros", "Error queue"))
ALERTA = lambda: liga("alerta", L("Alerta para uma pessoa", "Alert to a person"))
MAPA = lambda ini: opc("mapa", L("Formato de data esperado", "Expected date format"), ini, [("br", L("dd/mm/aaaa", "dd/mm/yyyy")), ("iso", L("aaaa-mm-dd", "yyyy-mm-dd"))])
CONTROLES = lambda lim, un, passo, mx: [qtd("limite", L("Acima deste valor, vai para pessoa", "Above this value, goes to a person"), lim, passo, un=un, min=0, max=mx),
    opc("permissao", L("Permissão da conta do fluxo", "Flow account permission"), "admin", [("admin", L("Administrador", "Administrator")), ("minimo", L("Só os escopos que usa", "Only the scopes it uses"))]),
    opc("segredo", L("Onde fica o token", "Where the token lives"), "no_fluxo", [("no_fluxo", L("Colado no passo do fluxo", "Pasted in the flow step")), ("cofre", L("No cofre, chamado pelo nome", "In the vault, called by name"))]),
    liga("registro", L("Registro de cada execução", "Log of every run")), liga("dono", L("Dono e substituto com nome", "Named owner and backup"))]

def operacao(k, id, nome, desc, proc, falhas, conta, ctl, roi, etapa_inutil, quem_decide, explica, rejeita):
    d = []
    # 1. o mapa de antes e depois (modelo processo)
    etapas, auto, economia, sol1 = proc
    ids_auto = {a for a in auto}
    campos = [liga("i_" + e["id"], L(f"Manter: {e['nome']['pt']}", f"Keep: {e['nome']['en']}"), True) for e in etapas] + \
             [liga("a_" + e["id"], L(f"Automatizar: {e['nome']['pt']}", f"Automate: {e['nome']['en']}")) for e in etapas if e["id"] in ids_auto]
    d.append(prova(L("O mapa de antes e depois", "The before-and-after map"), "mapa", 15,
      lab(L(f"Desenhe o **depois**: nenhum desperdício mantido, nada de valor ou controle cortado, nenhum desperdício automatizado e **{economia} min por semana** poupados ou mais", f"Draw the **after**: no waste kept, nothing of value or control cut, no waste automated and **{economia} min a week** saved or more"), "processo",
        {"titulo": nome, "nota": L("O mapa de hoje, em minutos por semana. Desmarque o que deve sumir e marque o que vale automatizar.", "Today's map, in minutes per week. Untick what should go and tick what's worth automating."), "etapas": etapas, "campos": campos},
        [meta(L("Nenhum desperdício mantido à mão", "No waste kept by hand"), ["desperdicio", "<=", 0], L("Espera, retrabalho, cópia e aprovação inútil ainda estão no mapa.", "Waiting, rework, copying and pointless approval are still on the map.")),
         meta(L("Nada que o cliente paga foi cortado", "Nothing the customer pays for was cut"), ["cortouValor", "nao"]), meta(L("Nenhum controle exigido foi cortado", "No required control was cut"), ["cortouControle", "nao"]),
         meta(L("Nenhum desperdício automatizado", "No waste automated"), ["automatizouDesperdicio", "=", 0], L("Desperdício mais rápido continua desperdício.", "Faster waste is still waste.")),
         meta(L(f"Pelo menos **{economia} min** poupados por semana", f"At least **{economia} min** saved a week"), ["economia", ">=", economia])],
        sol1, L("O depois sem desperdício.", "The after without waste."), SEM),
      L("O depois corta o desperdício, mantém valor e controles e automatiza só o que merece.", "The after cuts waste, keeps value and controls and automates only what deserves it."),
      L("Volte aos mundos 01 e 11: primeiro elimine espera, retrabalho e aprovação inútil; automatize só valor, cópia e controle.", "Go back to worlds 01 and 11: first eliminate waiting, rework and pointless approval; automate only value, copying and control.")))
    # 2. a etapa que não devia existir
    d.append(decide(k, L("A etapa que não devia existir", "The step that shouldn't exist"), "mapa", *etapa_inutil))
    # 3. o fluxo contra as falhas (modelo fluxo): duplicados, transitórias, permanentes, validação e alerta
    cen, sol3, perm = falhas
    d.append(prova(L("O fluxo contra as falhas", "The flow against failures"), "fluxo", 20,
      lab(L(f"Teste o fluxo num dia ruim: **nenhum erro, perdido, duplicado ou silencioso**, e só os **{perm} permanentes** na fila", f"Test the flow on a bad day: **no errors, lost, duplicated or silent items**, and only the **{perm} permanent ones** in the queue"), "fluxo", cen,
        [meta(L("Nenhum **erro**", "No **errors**"), ["erros", "=", 0]), meta(L("Nenhum item **perdido**", "No item **lost**"), ["perdidos", "=", 0]), meta(L("Nenhum item **duplicado**", "No item **duplicated**"), ["duplicados", "=", 0]),
         meta(L("Nenhuma falha **silenciosa**", "No **silent** failure"), ["silenciosos", "=", 0]), meta(L(f"Só **{perm}** na fila de erros", f"Only **{perm}** in the error queue"), ["separados", "<=", perm], L("Algo que passaria com mais tentativas foi parar na fila.", "Something that would pass with more attempts ended up in the queue."))],
        sol3, L("O fluxo aguenta o dia ruim.", "The flow survives the bad day."), SEM),
      L("Transitórias repetem com espera crescente, a chave impede duplicata, o incompleto é separado e o permanente vai para a fila com aviso.", "Transient failures retry with growing waits, the key prevents duplicates, the incomplete is set aside and the permanent goes to the queue with an alert."),
      L("Volte ao mundo 07: tentativas com espera crescente, chave de idempotência, validação, fila de erros e alerta. Cada falha tem um destino.", "Go back to world 07: retries with growing waits, idempotency key, validation, error queue and alert. Each failure has a destination."), True))
    # 4. uma conta do fluxo
    d.append(prova(L("A conta do fluxo", "The flow's sum"), "fluxo", 5, conta[0], conta[1], conta[2]))
    # 5. os controles (modelo fluxo): permissão mínima, registro, dono, segredo no cofre e aprovação humana
    cen5, sol5 = ctl
    d.append(prova(L("Os controles", "The controls"), "controles", 15,
      lab(L("Feche os controles: **conta mínima**, **segredo no cofre**, **registro**, **dono** e **pessoa só onde a regra manda**", "Close the controls: **minimal account**, **secret in the vault**, **logging**, **owner** and **a person only where the rule says**"), "fluxo", cen5,
        [meta(L("Nenhuma decisão que exigia pessoa passou sem ela", "No decision that needed a person went without one"), ["erros", "=", 0]), meta(L("Ninguém revisando o que não precisa", "Nobody reviewing what doesn't need it"), ["humanoAMais", "=", 0]),
         meta(L("Conta sem administrador", "Account without administrator"), ["riscoAcesso", "nao"]), meta(L("Token fora do fluxo", "Token outside the flow"), ["segredoExposto", "nao"]),
         meta(L("Tudo registrado", "Everything logged"), ["rastreavel", "sim"]), meta(L("Dono e substituto", "Owner and backup"), ["temDono", "sim"])],
        sol5, L("Controles fechados.", "Controls closed."), SEM),
      L("O fluxo entra com o mínimo, o segredo fica no cofre, cada execução deixa rastro, há dono e a pessoa decide só onde a regra manda.", "The flow gets in with the minimum, the secret stays in the vault, every run leaves a trail, there's an owner and the person decides only where the rule says."),
      L("Volte aos mundos 10 e 12: limite de valor no ponto certo, menor privilégio, cofre, registro e dono com substituto.", "Go back to worlds 10 and 12: a value limit in the right place, least privilege, vault, logging and an owner with a backup."), True))
    # 6. quem decide
    d.append(decide(k + 1, L("Quem decide", "Who decides"), "controles", *quem_decide, True))
    # 7. vale a pena? (modelo roi)
    cen7, payback, saldo, sol7 = roi
    d.append(prova(L("Vale a pena?", "Is it worth it?"), "beneficio", 15,
      lab(L(f"Escolha o que automatizar: **payback de até {str(payback).replace('.', ',')} meses** e **saldo de {saldo} h ou mais** em 12 meses", f"Choose what to automate: **payback within {payback} months** and a **balance of {saldo} h or more** over 12 months"), "roi", cen7,
        [meta(L(f"Payback de até **{str(payback).replace('.', ',')} meses**", f"Payback within **{payback} months**"), ["payback", "<=", payback]), meta(L(f"Saldo de **{saldo} h** ou mais", f"Balance of **{saldo} h** or more"), ["saldo", ">=", saldo])],
        sol7, L("Só o que se paga.", "Only what pays off."), SEM),
      L("Ficaram as tarefas frequentes, com retrabalho evitado e manutenção pequena; a vistosa e rara ficou de fora.", "The frequent tasks stayed, with rework avoided and small upkeep; the flashy, rare one was left out."),
      L("Volte ao mundo 11: ganho por mês com retrabalho, menos manutenção, contra o tempo de construir. Tarefa rara quase nunca se paga.", "Go back to world 11: monthly gain with rework, minus upkeep, against build time. A rare task hardly ever pays off.")))
    # 8 e 9. explicar
    d.append(decide(k + 2, L("Explicar à cooperativa", "Explaining to the co-op"), "explicacao", *explica))
    d.append(decide(k + 3, L("O que ficou de fora", "What was left out"), "explicacao", *rejeita))
    return {"id": id, "nome": nome, "desc": desc, "decisoes": d}

NEIDE, GUI, CLI = L("Dona Neide", "Dona Neide"), L("Gui", "Gui"), L("Cliente", "Customer")

OPS = [
 # ---------- A. pedidos da loja virtual ----------
 # Processo: antes 1.240 min. Solução: corta a3 (aprovação inútil), a7 (retrabalho), a8 (espera); automatiza a1, a2, a4, a6.
 # Depois 24 + 6 + 12 + 300 + 9 = 351 min: economia 889 ≥ 850; desperdício 0. Sem automatizar a2: economia 835.
 # Falhas: inicial (1 tentativa, espera fixa, nada ligado): p2 e p5 duplicados, p4 erro, p3, p6, p7 e p9 perdidos e silenciosos.
 # Solução (3 tentativas, crescente, chave, validar, fila, alerta): p2 ignorado, p4 e p7 separados e avisados (2), p3, p5, p6 e p9 passam.
 # Controles: limite 1.000 manda R$ 1.800 e R$ 2.100 (os dois que exigem pessoa) e deixa R$ 900 seguir: 0 erros, 0 pessoa a mais.
 # Retorno: lan 18,19, eti 7,79, not 11,15, avi 5,41 h; líquido 38,54; construir 48; payback 1,25; saldo 414,5 (sem retrabalho, 393). Com atacado: payback 2,04.
 operacao(0, "pedidos", L("Os pedidos da loja virtual", "The online shop's orders"), L("Potes vendidos pela loja: planilha, estoque, nota, etiqueta. Hoje tudo passa pela mesa da Dona Neide.", "Jars sold through the shop: spreadsheet, stock, invoice, label. Today everything crosses Dona Neide's desk."),
  ([etapa("a1", "Copiar o pedido da loja para a planilha", "Copy the order from the shop to the spreadsheet", 240, "transporte", GUI), etapa("a2", "Conferir o estoque do pote", "Check the jar's stock", 60, "controle", GUI),
    etapa("a3", "Esperar a Dona Neide aprovar todo pedido, até de 1 pote", "Wait for Dona Neide to approve every order, even 1 jar", 180, "aprovacao_inutil", NEIDE), etapa("a4", "Emitir a nota fiscal", "Issue the invoice", 120, "controle", GUI),
    etapa("a5", "Separar e embalar os potes", "Pick and pack the jars", 300, "valor", GUI), etapa("a6", "Gerar a etiqueta de entrega", "Generate the shipping label", 90, "valor", GUI),
    etapa("a7", "Redigitar endereço errado (a loja não valida o CEP)", "Retype wrong addresses (the shop doesn't validate postcodes)", 100, "retrabalho", GUI), etapa("a8", "Pedido parado esperando o lote de sexta", "Order sitting idle waiting for Friday's batch", 150, "espera", GUI)],
   ["a1", "a2", "a3", "a4", "a6", "a7"], 850, {"i_a3": False, "i_a7": False, "i_a8": False, "a_a1": True, "a_a2": True, "a_a4": True, "a_a6": True}),
  ({"titulo": L("Um dia ruim de pedidos", "A bad day for orders"), "nota": L("A loja reenviou um aviso. A transportadora oscila (até 3 falhas), deu tempo esgotado depois de criar uma etiqueta e respondeu 429 uma vez. Um pedido veio sem CEP; outro tem CEP que não existe.", "The shop resent a notification. The carrier wobbles (up to 3 failures), timed out after creating one label and returned 429 once. One order came with no postcode; another has a postcode that doesn't exist."),
    "horizonte": 1440, "gatilho": "evento", "webhook": True,
    "eventos": [ev("p1", "Pedido 8101", "Order 8101", 480), ev("p2", "Pedido 8101, reenviado", "Order 8101, resent", 482, dup="p1"), ev("p3", "Pedido 8103", "Order 8103", 540, falhas=2), ev("p4", "Pedido 8104, sem CEP", "Order 8104, no postcode", 600, falta=True),
                ev("p5", "Pedido 8105, tempo esgotado", "Order 8105, timeout", 660, falhas=1, parcial=True), ev("p6", "Pedido 8106, 429", "Order 8106, 429", 700, falhas=2, precisaEspera=True), ev("p7", "Pedido 8107, CEP inexistente", "Order 8107, non-existent postcode", 780, falhas="sempre"),
                ev("p8", "Pedido 8108", "Order 8108", 900), ev("p9", "Pedido 8109", "Order 8109", 1000, falhas=3)],
    "passos": [L("Pedido pago", "Order paid"), L("Validar", "Validate"), L("Etiqueta", "Label"), L("Fila e alerta", "Queue and alert")],
    "campos": [TENT(1), ESPERA(), CHAVE(), VALIDAR(), FILA(), ALERTA()]},
   {"tentativas": 3, "espera": "crescente", "chave": True, "validar": True, "filaErros": True, "alerta": True}, 2),
  (numero(L("Espera crescente que começa em **3 s** e dobra, com **4 tentativas extras**. Sem jitter, quantos segundos de espera, no máximo, antes de o pedido ir para a fila?", "A growing wait starting at **3 s** and doubling, with **4 extra attempts**. Without jitter, how many seconds of waiting, at most, before the order goes to the queue?"), 45,
    L("3 + 6 + 12 + 24 = **45 s**.", "3 + 6 + 12 + 24 = **45 s**."), SEM, unidade="s"),
   L("3 + 6 + 12 + 24 = 45 s: menos de um minuto até a fila.", "3 + 6 + 12 + 24 = 45 s: under a minute to the queue."), L("Eram quatro esperas, dobrando: 3, 6, 12 e 24. Somadas, 45 s.", "There were four waits, doubling: 3, 6, 12 and 24. Added up, 45 s.")),
  ({"titulo": L("Pedidos da semana, com a regra do atacado", "This week's orders, with the wholesale rule"), "nota": L("Política: pedido **acima de R$ 1.000** é atacado e passa por pessoa (prazo e preço combinados). Os de R$ 1.800 e R$ 2.100 são atacado; o de R$ 900 é varejo grande. O fluxo só lê pedidos e cria etiquetas.", "Policy: orders **over R$ 1,000** are wholesale and go through a person (agreed terms and price). The R$ 1,800 and R$ 2,100 ones are wholesale; the R$ 900 one is large retail. The flow only reads orders and creates labels."),
    "horizonte": 10080, "gatilho": "evento", "webhook": True,
    "eventos": [ev("v1", "R$ 120", "R$ 120", 600, valor=120), ev("v2", "R$ 340", "R$ 340", 1500, valor=340), ev("v3", "Atacado, R$ 2.100", "Wholesale, R$ 2,100", 2400, valor=2100, deveHumano=True), ev("v4", "R$ 80", "R$ 80", 3600, valor=80),
                ev("v5", "Atacado, R$ 1.800", "Wholesale, R$ 1,800", 5000, valor=1800, deveHumano=True), ev("v6", "R$ 900", "R$ 900", 6500, valor=900), ev("v7", "R$ 450", "R$ 450", 8000, valor=450)],
    "campos": CONTROLES(5000, "R$", 100, 5000)},
   {"limite": 1000, "permissao": "minimo", "segredo": "cofre", "registro": True, "dono": True}),
  ({"titulo": L("O que automatizar nos pedidos", "What to automate in orders"), "nota": L("Horizonte de 12 meses, R$ 40 a hora. O erro é o retrabalho à mão que a automação evita. O Gui já marcou o pedido de atacado.", "12-month horizon, R$ 40 an hour. The error is the manual rework automation avoids. Gui has already ticked the wholesale order."),
    "custoHora": 40, "meses": 12,
    "tarefas": [tarefa("lan", "Lançar pedidos", "Enter orders", 60, 4, 5, 12, 1), tarefa("eti", "Gerar etiquetas", "Generate labels", 50, 2, 8, 10, 1), tarefa("not", "Emitir notas", "Issue invoices", 50, 3, 3, 20, 1.5),
                tarefa("avi", "Avisar o cliente do envio", "Tell the customer it shipped", 50, 1.5, 0, 6, 0.5), tarefa("ata", "Contrato de atacado", "Wholesale contract", 0.5, 45, 0, 30, 2)],
    "campos": [liga("i_lan", L("Automatizar: lançar pedidos", "Automate: enter orders")), liga("i_eti", L("Automatizar: etiquetas", "Automate: labels")), liga("i_not", L("Automatizar: notas", "Automate: invoices")),
               liga("i_avi", L("Automatizar: aviso de envio", "Automate: shipping notice")), liga("i_ata", L("Automatizar: contrato de atacado", "Automate: wholesale contract"), True)]},
   1.5, 380, {"i_lan": True, "i_eti": True, "i_not": True, "i_avi": True, "i_ata": False}),
  (L("Hoje a Dona Neide aprova **todo** pedido, até de um pote. No mapa de depois, o que acontece com essa etapa?", "Today Dona Neide approves **every** order, even a single jar. In the after map, what happens to this step?"),
   [op(L("Sai: varejo segue sozinho e só o atacado vai para ela", "It goes: retail flows on its own and only wholesale goes to her"), 5, L("Aprovação onde há risco, e só lá.", "Approval where there's risk, and only there.")),
    op(L("Fica automatizada: cada pedido chega no celular dela para um toque de aprovação", "It's automated: each order reaches her phone for a one-tap approval"), 1, L("Mais rápido, e ainda inútil para o pote de R$ 40.", "Faster, and still pointless for the R$ 40 jar.")),
    op(L("Fica como está, porque aprovar é sempre controle", "It stays as is, because approving is always control"), 0, L("Aprovar o que não tem risco é espera com carimbo.", "Approving what carries no risk is waiting with a stamp."))]),
  (L("Um cliente de atacado pede **reembolso de R$ 1.800**. O agente de atendimento propõe aprovar, com **98** de confiança. Quem decide?", "A wholesale customer asks for a **R$ 1,800 refund**. The service agent proposes approving it, with **98** confidence. Who decides?"),
   [op(L("O agente, porque 98 está bem acima do limiar", "The agent, because 98 is well above the threshold"), 0, L("A confiança não pesa o valor.", "Confidence doesn't weigh the amount.")),
    op(L("Uma pessoa, pela regra de valor", "A person, under the value rule"), 10, L("Acima do limite, sempre, com a proposta do agente como apoio e tudo registrado.", "Above the limit, always, with the agent's proposal as support and everything logged.")),
    op(L("O agente aprova e uma pessoa confere todos no fim do mês", "The agent approves and a person checks them all at month end"), 2, L("Conferir depois não desfaz um reembolso pago.", "Checking afterwards doesn't undo a paid refund."))]),
  (L("Qual frase abre a apresentação para a cooperativa?", "Which sentence opens the presentation to the co-op?"),
   [op(L("“Automatizamos 100% dos pedidos com tecnologia de ponta.”", "“We automated 100% of orders with cutting-edge technology.”"), 0, L("Falso: embalar segue à mão, e o atacado passa por pessoa.", "False: packing stays manual, and wholesale goes through a person.")),
    op(L("“Pedido sai no mesmo dia, sem redigitar, e toda falha chega a alguém.”", "“Orders ship the same day, with no retyping, and every failure reaches someone.”"), 8, L("Resultado para quem compra e para quem trabalha.", "Results for buyers and for workers.")),
    op(L("“O fluxo usa chave de idempotência, fila de erros, espera crescente com jitter e cofre de segredos.”", "“The flow uses an idempotency key, error queue, growing waits with jitter and a secrets vault.”"), 3, L("Verdade, em língua de técnico; a assembleia não sabe o que muda.", "True, in technician's language; the assembly can't tell what changes."))]),
  (L("Como registrar a alternativa rejeitada, “um robô de tela na loja”?", "How do you record the rejected alternative, “a screen bot on the shop”?"),
   [op(L("“A loja tem webhook: o robô seria mais frágil e caro de manter.”", "“The shop has a webhook: the bot would be more fragile and costly to maintain.”"), 7, L("Diz o que havia de melhor e por que o robô perdeu.", "It says what was better and why the bot lost.")),
    op(L("“Rejeitado pela equipe técnica após avaliação cuidadosa.”", "“Rejected by the technical team after careful evaluation.”"), 2, L("Avaliação de quê? Falta o critério.", "Evaluation of what? The criterion is missing.")),
    op(L("Não registrar, para a ideia não voltar", "Don't record it, so the idea doesn't come back"), 0, L("Sem registro, ela volta sem resposta.", "With no record, it returns unanswered."))])),

 # ---------- B. planilhas dos apiários (a missão demonstrativa do GDD) ----------
 # Processo: antes 1.100 min. Solução: corta b5 (retrabalho), b6 (espera), b7 (aprovação inútil); automatiza b2, b3, b4, b8.
 # Depois 180 + 6 + 24 + 12 + 9 = 231: economia 869 ≥ 750. Sem automatizar b4 nem b8: 680.
 # Falhas: solução (mapa br, 2 tentativas, chave, validar, fila, alerta): s2 ignorado, s3 e s5 separados (2), s7 passa sem duplicar.
 # Controles: limite 300 kg manda 610 e 520 (os dois fora do normal) e deixa 210 seguir.
 # Retorno: con 19,92, val 9,53, rel 7,14 h; líquido 32,59; construir 50; payback 1,53; saldo 341 (sem retrabalho, 292 e payback 1,76). Com cobrança: payback 1,95.
 operacao(1, "planilhas", L("As planilhas dos apiários", "The apiaries' spreadsheets"), L("Seis apiários mandam a colheita da semana. Alguém junta tudo à mão, conserta datas e descobre as linhas repetidas tarde demais.", "Six apiaries send the week's harvest. Someone merges it all by hand, fixes dates and finds repeated rows too late."),
  ([etapa("b1", "Cada apiário preenche a planilha da semana", "Each apiary fills in the week's spreadsheet", 180, "valor", L("Apiários", "Apiaries")), etapa("b2", "Baixar seis anexos do e-mail", "Download six email attachments", 60, "transporte", GUI),
    etapa("b3", "Copiar e colar tudo numa planilha geral", "Copy and paste everything into a master sheet", 240, "transporte", GUI), etapa("b4", "Conferir números e datas", "Check figures and dates", 120, "controle", GUI),
    etapa("b5", "Corrigir datas e vírgulas em formatos diferentes", "Fix dates and decimal commas in different formats", 150, "retrabalho", GUI), etapa("b6", "Esperar o último apiário mandar (às vezes terça)", "Wait for the last apiary to send (sometimes Tuesday)", 200, "espera", GUI),
    etapa("b7", "Imprimir o consolidado para o gerente assinar e escanear", "Print the consolidated sheet for the manager to sign and scan", 60, "aprovacao_inutil", NEIDE), etapa("b8", "Montar o relatório de colheita", "Build the harvest report", 90, "valor", GUI)],
   ["b2", "b3", "b4", "b5", "b7", "b8"], 750, {"i_b5": False, "i_b6": False, "i_b7": False, "a_b2": True, "a_b3": True, "a_b4": True, "a_b8": True}),
  ({"titulo": L("A consolidação de segunda-feira", "Monday's consolidation"), "nota": L("As datas chegam em dd/mm/aaaa; o fluxo do Gui espera aaaa-mm-dd. O Apiário Serra mandou a planilha duas vezes. A planilha geral oscila e uma gravação expirou depois de gravar. Uma planilha veio sem o peso; outra está corrompida.", "Dates arrive as dd/mm/yyyy; Gui's flow expects yyyy-mm-dd. Apiário Serra sent its sheet twice. The master sheet wobbles and one write timed out after writing. One sheet came without the weight; another is corrupted."),
    "horizonte": 1440, "gatilho": "evento", "webhook": True,
    "eventos": [ev("s1", "Apiário Serra", "Apiário Serra", 480, formato="br"), ev("s2", "Apiário Serra, de novo", "Apiário Serra, again", 490, dup="s1"), ev("s3", "Apiário Ipê, sem peso", "Apiário Ipê, no weight", 520, falta=True),
                ev("s4", "Apiário Rio", "Apiário Rio", 560, formato="br", falhas=1), ev("s5", "Apiário Mata, arquivo corrompido", "Apiário Mata, corrupted file", 600, formato="br", falhas="sempre"), ev("s6", "Apiário Campo", "Apiário Campo", 640, formato="br"),
                ev("s7", "Apiário Lago, gravação expirou", "Apiário Lago, write timed out", 700, formato="br", falhas=2, parcial=True)],
    "passos": [L("Planilha chega", "Sheet arrives"), L("Validar e mapear datas", "Validate and map dates"), L("Gravar na geral", "Write to master"), L("Fila e alerta", "Queue and alert")],
    "campos": [MAPA("iso"), TENT(0), CHAVE(), VALIDAR(), FILA(), ALERTA()]},
   {"mapa": "br", "tentativas": 2, "chave": True, "validar": True, "filaErros": True, "alerta": True}, 2),
  (numero(L("Hoje o fluxo consulta a pasta **a cada 15 minutos, dia e noite**, para achar as seis planilhas da semana. Quantas execuções em **30 dias**?", "Today the flow polls the folder **every 15 minutes, day and night**, to find the week's six sheets. How many runs in **30 days**?"), 2880,
    L("4 por hora × 24 × 30 = **2.880**.", "4 an hour × 24 × 30 = **2,880**."), SEM, unidade=L("execuções", "runs")),
   L("4 × 24 × 30 = 2.880 execuções para achar cerca de 26 planilhas: o gatilho por evento economiza quase tudo.", "4 × 24 × 30 = 2,880 runs to find about 26 sheets: an event trigger saves almost all of it."), L("São 4 consultas por hora, 96 por dia, 2.880 em 30 dias, quase todas vazias.", "That's 4 polls an hour, 96 a day, 2,880 in 30 days, almost all empty.")),
  ({"titulo": L("Colheitas da semana, com a regra do fora do normal", "This week's harvests, with the out-of-range rule"), "nota": L("Política: colheita **acima de 300 kg** num apiário, numa semana, é fora do normal e uma pessoa confere com o apiário antes de somar. 610 kg e 520 kg são fora do normal; 210 kg é uma boa semana.", "Policy: a harvest **over 300 kg** at one apiary in a week is out of range and a person checks with the apiary before adding it. 610 kg and 520 kg are out of range; 210 kg is a good week."),
    "horizonte": 1440, "gatilho": "evento", "webhook": True,
    "eventos": [ev("k1", "Serra, 120 kg", "Serra, 120 kg", 480, valor=120), ev("k2", "Ipê, 95 kg", "Ipê, 95 kg", 500, valor=95), ev("k3", "Rio, 610 kg", "Rio, 610 kg", 520, valor=610, deveHumano=True), ev("k4", "Mata, 140 kg", "Mata, 140 kg", 540, valor=140),
                ev("k5", "Campo, 180 kg", "Campo, 180 kg", 560, valor=180), ev("k6", "Lago, 520 kg", "Lago, 520 kg", 580, valor=520, deveHumano=True), ev("k7", "Serra Alta, 210 kg", "Serra Alta, 210 kg", 600, valor=210)],
    "campos": CONTROLES(1000, "kg", 50, 1000)},
   {"limite": 300, "permissao": "minimo", "segredo": "cofre", "registro": True, "dono": True}),
  ({"titulo": L("O que automatizar nas planilhas", "What to automate in the spreadsheets"), "nota": L("Horizonte de 12 meses, R$ 40 a hora. O Gui marcou o painel em 3D, que a diretoria achou bonito na feira.", "12-month horizon, R$ 40 an hour. Gui ticked the 3D dashboard, which the board liked at the fair."),
    "custoHora": 40, "meses": 12,
    "tarefas": [tarefa("con", "Consolidar as seis planilhas", "Consolidate the six sheets", 6, 40, 15, 24, 2), tarefa("val", "Conferir números e datas", "Check figures and dates", 6, 20, 10, 16, 1),
                tarefa("rel", "Relatório de colheita", "Harvest report", 2, 45, 10, 10, 1), tarefa("cob", "Cobrar apiário atrasado", "Chase a late apiary", 2, 5, 0, 14, 0.5), tarefa("pai", "Painel em 3D da colheita", "3D harvest dashboard", 0.25, 30, 0, 40, 3)],
    "campos": [liga("i_con", L("Automatizar: consolidar", "Automate: consolidate")), liga("i_val", L("Automatizar: conferir", "Automate: check")), liga("i_rel", L("Automatizar: relatório", "Automate: report")),
               liga("i_cob", L("Automatizar: cobrar atrasado", "Automate: chase late apiary")), liga("i_pai", L("Automatizar: painel em 3D", "Automate: 3D dashboard"), True)]},
   1.8, 285, {"i_con": True, "i_val": True, "i_rel": True, "i_cob": False, "i_pai": False}),
  (L("O gerente **imprime** o consolidado, assina e escaneia de volta toda semana. No mapa de depois?", "The manager **prints** the consolidated sheet, signs it and scans it back every week. In the after map?"),
   [op(L("Automatizar a impressão e o escaneamento, para ganhar tempo", "Automate printing and scanning, to save time"), 1, L("Fica mais rápido um gesto que não protege nada.", "A gesture that protects nothing gets faster.")),
    op(L("Manter, porque papel assinado é mais seguro", "Keep it, because a signed paper is safer"), 0, L("O papel escaneado não diz quem mudou o quê.", "The scanned paper doesn't say who changed what.")),
    op(L("Sai: o registro mostra quem enviou, quando, e o que foi separado", "It goes: the log shows who sent what, when, and what was set aside"), 5, L("O controle real fica no registro e no alerta.", "The real control lives in the log and the alert."))]),
  (L("A planilha do Apiário Rio mostra **610 kg** numa semana em que a média é 140. O que o fluxo faz?", "Apiário Rio's sheet shows **610 kg** in a week when the average is 140. What does the flow do?"),
   [op(L("Separa para uma pessoa conferir com o apiário antes de somar", "Sets it aside for a person to check with the apiary before adding"), 10, L("Pode ser vírgula no lugar errado, ou uma colheita histórica: só quem liga sabe.", "It may be a misplaced comma, or a record harvest: only whoever calls finds out.")),
    op(L("Soma, porque o dado veio do próprio apiário e ele sabe o que colheu", "Adds it, because the data came from the apiary itself and it knows what it harvested"), 0, L("Um erro de digitação vira o relatório da cooperativa.", "A typo becomes the co-op's report.")),
    op(L("Soma e marca para conferir no fim do mês", "Adds it and flags it for checking at month end"), 2, L("O relatório da semana já saiu errado.", "The week's report has already gone out wrong."))]),
  (L("O que dizer aos seis apiários?", "What do you tell the six apiaries?"),
   [op(L("“A planilha agora é automática, não precisa mais conferir nada.”", "“The spreadsheet is automatic now, there's no need to check anything.”"), 0, L("Falso, e convida ao descuido.", "False, and it invites carelessness.")),
    op(L("“Implantamos validação de esquema, deduplicação por chave e normalização de datas.”", "“We implemented schema validation, key-based deduplication and date normalisation.”"), 3, L("Correto e incompreensível para quem colhe mel.", "Correct and incomprehensible to honey harvesters.")),
    op(L("“Mandem até domingo; se faltar algo, vocês recebem aviso.”", "“Send it by Sunday; if something's missing, you'll get a notice.”"), 8, L("O prazo, o que muda para eles e o que acontece se errar.", "The deadline, what changes for them and what happens if something's wrong."))]),
  (L("O painel em **3D** da colheita ficou de fora. Como registrar?", "The **3D** harvest dashboard was left out. How do you record it?"),
   [op(L("“Ótima ideia, faremos em breve.”", "“Great idea, we'll do it soon.”"), 0, L("Promessa sem critério volta como cobrança.", "A promise with no criterion comes back as a demand.")),
    op(L("“Custaria 40 h e 3 h por mês para quase nenhum uso.”", "“It would cost 40 h and 3 h a month for almost no use.”"), 7, L("Número e motivo; se o uso mudar, a conta muda.", "Figure and reason; if usage changes, the sum changes.")),
    op(L("“Vetado pela gerência na reunião de segunda-feira.”", "“Vetoed by management at Monday's meeting.”"), 2, L("Quem vetou não é o porquê.", "Who vetoed isn't why."))])),

 # ---------- C. pagamento de fornecedores de flores ----------
 # Processo: antes 1.060 min. Solução: corta c4 (aprovação inútil), c5 (espera), c7 (retrabalho); automatiza c1, c2, c6, c8; mantém c3 (aprovação acima de R$ 2.000).
 # Depois 20 + 15 + 40 + 10 + 6 = 91: economia 969 ≥ 900. Sem automatizar c6: 879.
 # Falhas: solução (2 tentativas, crescente, chave, validar, fila, alerta): f2 ignorado, f3 e f6 separados (2), f4 paga uma vez só, f5 passa o 429.
 # Controles: limite 2.000 manda R$ 2.600 e R$ 3.900 e deixa R$ 1.900 seguir.
 # Retorno: dig 15,30, con 9,53, pag 6,00, com 4,33 h; líquido 29,16; construir 74; payback 2,54; saldo 275,9 (sem retrabalho, 252). Com o relatório anual: 238.
 operacao(2, "fornecedores", L("O pagamento dos fornecedores de flores", "Paying the flower suppliers"), L("Notas de sítios e floriculturas: digitar, conferir, vistar e pagar. Dinheiro de verdade sai daqui, então cada controle conta.", "Invoices from farms and florists: type, check, sign off and pay. Real money leaves from here, so every control counts."),
  ([etapa("c1", "Digitar a nota no sistema financeiro", "Type the invoice into the finance system", 200, "transporte", GUI), etapa("c2", "Conferir a nota com o pedido de compra", "Check the invoice against the purchase order", 150, "controle", GUI),
    etapa("c3", "Aprovar pagamentos acima de R$ 2.000", "Approve payments over R$ 2,000", 40, "controle", NEIDE), etapa("c4", "Três vistos em nota de R$ 80", "Three sign-offs on an R$ 80 invoice", 120, "aprovacao_inutil", NEIDE),
    etapa("c5", "Nota parada na mesa esperando visto", "Invoice sitting on the desk awaiting sign-off", 300, "espera", NEIDE), etapa("c6", "Pagar o fornecedor no banco", "Pay the supplier at the bank", 100, "valor", GUI),
    etapa("c7", "Refazer pagamento com dado bancário errado", "Redo payments with wrong bank details", 90, "retrabalho", GUI), etapa("c8", "Mandar o comprovante ao fornecedor", "Send the receipt to the supplier", 60, "valor", GUI)],
   ["c1", "c2", "c4", "c6", "c7", "c8"], 900, {"i_c4": False, "i_c5": False, "i_c7": False, "a_c1": True, "a_c2": True, "a_c6": True, "a_c8": True}),
  ({"titulo": L("O lote de pagamentos de sexta", "Friday's payment batch"), "nota": L("Um sítio mandou a mesma nota duas vezes. O banco expirou depois de enviar um Pix. A API do banco respondeu 429 uma vez. Uma nota veio sem chave Pix; outra é de uma conta encerrada.", "A farm sent the same invoice twice. The bank timed out after sending a Pix. The bank API returned 429 once. One invoice came without a Pix key; another is for a closed account."),
    "horizonte": 1440, "gatilho": "evento", "webhook": True,
    "eventos": [ev("f1", "Sítio Ipê, R$ 640", "Sítio Ipê, R$ 640", 540), ev("f2", "Sítio Ipê, mesma nota", "Sítio Ipê, same invoice", 545, dup="f1"), ev("f3", "Flores do Vale, sem chave Pix", "Flores do Vale, no Pix key", 600, falta=True),
                ev("f4", "Chácara Sol, banco expirou", "Chácara Sol, bank timed out", 660, falhas=1, parcial=True), ev("f5", "Sítio Aroeira, 429", "Sítio Aroeira, 429", 700, falhas=1, precisaEspera=True),
                ev("f6", "Horto Azul, conta encerrada", "Horto Azul, closed account", 760, falhas="sempre"), ev("f7", "Floricultura Bela", "Floricultura Bela", 820, falhas=2)],
    "passos": [L("Nota aprovada", "Invoice approved"), L("Validar dados bancários", "Validate bank details"), L("Pagar", "Pay"), L("Fila e alerta", "Queue and alert")],
    "campos": [TENT(0), ESPERA(), CHAVE(L("Chave de idempotência (nº da nota)", "Idempotency key (invoice no.)")), VALIDAR(), FILA(), ALERTA()]},
   {"tentativas": 2, "espera": "crescente", "chave": True, "validar": True, "filaErros": True, "alerta": True}, 2),
  (numero(L("Um Pix deu **tempo esgotado** e o fluxo, **sem chave**, tenta mais **3 vezes**. No pior caso, cada chamada foi feita e só a resposta se perdeu. Quantos Pix o fornecedor recebe?", "A Pix **timed out** and the flow, **with no key**, tries **3 more times**. In the worst case, every call went through and only the reply was lost. How many Pix payments does the supplier receive?"), 4,
    L("A primeira chamada e as três tentativas: **4 Pix**.", "The first call and the three attempts: **4 Pix payments**."), SEM, unidade="Pix"),
   L("1 + 3 = 4 pagamentos para uma nota: por isso a chave, ou a consulta antes de repetir.", "1 + 3 = 4 payments for one invoice: hence the key, or checking before retrying."), L("Cada tentativa sem chave pode pagar de novo: a primeira e mais três, 4 Pix.", "Each attempt without a key may pay again: the first and three more, 4 Pix payments.")),
  ({"titulo": L("Pagamentos da quinzena, com a regra de aprovação", "The fortnight's payments, with the approval rule"), "nota": L("Política: pagamento **acima de R$ 2.000** passa pela aprovação da Dona Neide. Os de R$ 2.600 e R$ 3.900 exigem pessoa; o de R$ 1.900, não. O fluxo só cria pagamentos; não cadastra conta nova.", "Policy: payments **over R$ 2,000** go through Dona Neide's approval. The R$ 2,600 and R$ 3,900 ones need a person; the R$ 1,900 one doesn't. The flow only creates payments; it doesn't register new accounts."),
    "horizonte": 20160, "gatilho": "evento", "webhook": True,
    "eventos": [ev("g1", "R$ 450", "R$ 450", 600, valor=450), ev("g2", "R$ 2.600", "R$ 2,600", 3000, valor=2600, deveHumano=True), ev("g3", "R$ 1.200", "R$ 1,200", 6000, valor=1200), ev("g4", "R$ 3.900", "R$ 3,900", 9000, valor=3900, deveHumano=True),
                ev("g5", "R$ 800", "R$ 800", 12000, valor=800), ev("g6", "R$ 1.900", "R$ 1,900", 15000, valor=1900), ev("g7", "R$ 300", "R$ 300", 18000, valor=300)],
    "campos": CONTROLES(10000, "R$", 100, 10000)},
   {"limite": 2000, "permissao": "minimo", "segredo": "cofre", "registro": True, "dono": True}),
  ({"titulo": L("O que automatizar nos pagamentos", "What to automate in payments"), "nota": L("Horizonte de 12 meses, R$ 40 a hora. O relatório anual de fornecedores sai uma vez por ano e leva quatro horas; o Gui já o marcou.", "12-month horizon, R$ 40 an hour. The annual supplier report comes out once a year and takes four hours; Gui has already ticked it."),
    "custoHora": 40, "meses": 12,
    "tarefas": [tarefa("dig", "Digitar notas", "Type invoices", 40, 5, 6, 24, 2), tarefa("con", "Conferir nota e pedido", "Check invoice and order", 40, 3, 10, 30, 2), tarefa("pag", "Agendar pagamentos", "Schedule payments", 40, 2, 4, 16, 1.5),
                tarefa("com", "Enviar comprovantes", "Send receipts", 40, 1.5, 0, 4, 0.5), tarefa("anu", "Relatório anual de fornecedores", "Annual supplier report", 0.02, 240, 0, 30, 1)],
    "campos": [liga("i_dig", L("Automatizar: digitar notas", "Automate: type invoices")), liga("i_con", L("Automatizar: conferir", "Automate: check")), liga("i_pag", L("Automatizar: agendar pagamentos", "Automate: schedule payments")),
               liga("i_com", L("Automatizar: comprovantes", "Automate: receipts")), liga("i_anu", L("Automatizar: relatório anual", "Automate: annual report"), True)]},
   3, 245, {"i_dig": True, "i_con": True, "i_pag": True, "i_com": True, "i_anu": False}),
  (L("Toda nota, até de **R$ 80**, recebe três vistos e espera dias na mesa. No mapa de depois?", "Every invoice, even for **R$ 80**, gets three sign-offs and waits days on the desk. In the after map?"),
   [op(L("Manter os três vistos, porque três pessoas veem mais", "Keep the three sign-offs, because three people see more"), 0, L("Três carimbos em R$ 80 custam mais que o risco.", "Three stamps on R$ 80 cost more than the risk.")),
    op(L("Tirar os vistos até R$ 2.000 e registrar todos os pagamentos", "Drop sign-offs up to R$ 2,000 and log every payment"), 5, L("A aprovação fica onde há risco; o registro vigia o resto.", "Approval stays where there's risk; the log watches the rest.")),
    op(L("Mandar os três pedidos de visto por mensagem automática", "Send the three sign-off requests by automatic message"), 1, L("A espera diminui, o desperdício continua.", "The wait shrinks, the waste remains."))]),
  (L("Chega um e-mail do Sítio Ipê: **“mudamos de banco, paguem nesta conta nova”**. O que o fluxo faz?", "An email arrives from Sítio Ipê: **“we've changed banks, pay into this new account”**. What does the flow do?"),
   [op(L("Atualiza e manda o comprovante para o sítio conferir depois", "Updates it and sends the receipt for the farm to check later"), 2, L("Se for golpe, o dinheiro já saiu quando o sítio responder.", "If it's a scam, the money is gone by the time the farm replies.")),
    op(L("Atualiza a conta sozinho, porque o e-mail veio do endereço do fornecedor", "Updates the account by itself, because the email came from the supplier's address"), 0, L("E-mail se falsifica e caixa de e-mail se invade.", "Emails get forged and mailboxes get hacked.")),
    op(L("Segura o pagamento até uma pessoa confirmar no telefone já cadastrado", "Holds payment until a person confirms on the phone number on file"), 10, L("Troca de conta é um golpe clássico em pagamentos; a confirmação por outro canal o desarma.", "Account changes are a classic payment scam; confirming through another channel defuses it."))]),
  (L("Como explicar o fluxo aos fornecedores?", "How do you explain the flow to suppliers?"),
   [op(L("“Nota certa é paga em até 3 dias; acima de R$ 2.000, com aprovação.”", "“Correct invoices are paid within 3 days; over R$ 2,000, with approval.”"), 8, L("Prazo, regra e limite, na língua de quem recebe.", "Deadline, rule and limit, in the recipient's language.")),
    op(L("“Agora tudo é automático e instantâneo.”", "“Now everything is automatic and instant.”"), 0, L("Falso para os acima de R$ 2.000, e cria expectativa errada.", "False for those over R$ 2,000, and creates the wrong expectation.")),
    op(L("“Implantamos idempotência e fila de erros no fluxo de pagamentos da cooperativa.”", "“We implemented idempotency and an error queue in the co-op's payment flow.”"), 3, L("Bom para a auditoria; o fornecedor quer saber quando recebe.", "Good for the audit; the supplier wants to know when they get paid."))]),
  (L("Alguém propôs pagar **tudo sem aprovação**, inclusive acima de R$ 2.000. Como registrar a recusa?", "Someone proposed paying **everything without approval**, including over R$ 2,000. How do you record the refusal?"),
   [op(L("Apagar a proposta da ata, para não dar ideia", "Delete the proposal from the minutes, so as not to give ideas"), 0, L("Esconder impede aprender.", "Hiding prevents learning.")),
    op(L("“A diretoria não quis.”", "“The board didn't want it.”"), 2, L("Falta o motivo.", "The reason is missing.")),
    op(L("“Pouparia 40 min por semana; pagamento grande sem pessoa não compensa.”", "“It would save 40 min a week; large payments without a person aren't worth it.”"), 7, L("Reconhece o ganho e mostra o critério que pesou mais.", "It admits the gain and shows the criterion that weighed more."))])),
]

PROJETO = {"id": "projeto-final", "titulo": L("A operação da colmeia, antes e depois", "The hive's operation, before and after"),
  "cenario": L("A Cooperativa Melia pede um fluxo para uma das suas operações. Antes de automatizar, **redesenhe**: mapa de antes e depois, fluxo testado contra falhas, controles de quem acessa e quem decide, e uma conta honesta de benefício. Escolha a operação e entregue. O fluxo é seu.",
               "The Melia Co-op asks for a flow for one of its operations. Before automating, **redesign**: a before-and-after map, a flow tested against failures, controls on who accesses and who decides, and an honest benefit sum. Choose the operation and deliver. The flow is yours."),
  "como": L("São **nove passos, sem dica**. Você passa com **75 de 100**, desde que nenhum passo **essencial** falhe: testes de falha, controles e quem decide não se compensam com outros acertos. No fim sai um relatório para baixar ou imprimir. Tudo é simulado: nada envia mensagem, mexe em conta ou conecta serviço de verdade.",
            "There are **nine steps, with no hints**. You pass with **75 out of 100**, as long as no **essential** step fails: failure tests, controls and who decides aren't offset by other right answers. At the end you get a report to download or print. Everything is simulated: nothing sends messages, touches accounts or connects to real services."),
  "minimo": 75, "passos": 9, "dimensoes": DIMENSOES, "comunidades": OPS}
for c in OPS:
    assert len(c["decisoes"]) == 9 and sum(d.get("pontos") or max(o["pontos"] for o in d["opcoes"]) for d in c["decisoes"]) == 100, c["id"]
    assert {d["dimensao"] for d in c["decisoes"]} == set(DIMENSOES), c["id"]
