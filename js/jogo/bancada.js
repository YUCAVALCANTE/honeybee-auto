// Honeybee.auto: a bancada. De um lado o que se mexe; do outro a mesma situação em visões (favo, lista e números), refeitas a cada toque.
// A conta vem sempre de fluxos.js. Nada exige arrastar: tudo é botão, campo, lista ou caixa de marcar. Decisão perigosa interrompe a simulação.
import { tx, L, getLang } from './i18n.js';
import { h, rico, fala } from './ui.js';
import { MODELOS, cumpre, inicial, arred } from './fluxos.js';
import { lerNumero as lerN } from './numeros.js';
import { num, reais, minutos, horas, passosFluxo, favoEventos, legendaEstados, NOME_ESTADO, contaEstado, faixaProcesso, TIPO, barrasRoi, mesesRoi } from './favos.js';
export { num, reais, minutos, horas };
const loc = () => (getLang() === 'en' ? 'en-US' : 'pt-BR');
export const pct = v => (Number.isFinite(v) ? `${num(v, 1)}%` : '∞');
export const lerNumero = s => lerN(s, getLang());
let serie = 0;
const linha = (rot, val, cls = '') => h('div', { class: `cx-linha ${cls}` }, h('dt', {}, rot), h('dd', {}, val));
export const placaNum = (tit, ...ls) => h('div', { class: 'numeros' }, tit ? h('p', { class: 'num-tit' }, tit) : null, h('dl', {}, ls));
const sinal = (x, bom = 0) => (x > bom ? 'neg' : 'pos');
// o que é para consulta fica enrolado num pergaminho (detalhes que abrem); a bancada lembra o que a pessoa abriu
const dobra = (est, chave, titulo, ...conteudo) => { const d = h('details', { class: `pergaminho pg-${chave}` }, h('summary', {}, titulo), ...conteudo); d.open = !!est[chave]; d.addEventListener('toggle', () => { est[chave] = d.open; }); return d; };

// ---------- fluxo: por que cada evento acabou como acabou ----------
const GATILHO = () => ({ manual: L('manual', 'manual'), horario: L('agendado', 'scheduled'), consulta: L('consulta (polling)', 'polling'), evento: L('evento (webhook)', 'event (webhook)') });
function motivo(ev, e, v, c) {
  const vv = k => (v[k] !== undefined ? v[k] : c[k]), n = x => num(x, 2), f = e.falhas;
  const fila = (pt, en) => (ev.motivo.endsWith('Fila') ? L(`${pt} Foi para a fila de erros.`, `${en} It went to the error queue.`) : L(`${pt} Sem fila de erros, sumiu.`, `${en} With no error queue, it vanished.`));
  switch (ev.motivo) {
    case 'semWebhook': return L('O sistema de origem não avisa: o gatilho por evento nunca dispara.', 'The source system sends no notice: the event trigger never fires.');
    case 'limiteConsulta': return L(`Consultar a cada ${num(vv('intervalo'))} min passa do limite de ${num(c.limiteConsulta)} min: as chamadas foram bloqueadas.`, `Polling every ${num(vv('intervalo'))} min breaks the ${num(c.limiteConsulta)}-min limit: the calls were blocked.`);
    case 'dupChave': return L('Reenvio do mesmo pedido. A chave de idempotência reconheceu e ignorou a cópia.', 'A resend of the same request. The idempotency key recognised it and ignored the copy.');
    case 'dupSemChave': return L('Reenvio do mesmo pedido, sem chave de idempotência: o efeito foi feito de novo.', 'A resend of the same request, with no idempotency key: the effect was done again.');
    case 'faltaValidado': return L('Falta um campo obrigatório. A validação separou o evento para alguém completar.', 'A required field is missing. Validation set the event aside for someone to complete.');
    case 'faltaSemValidar': return L('Falta um campo obrigatório e ninguém conferiu: seguiu com erro.', 'A required field is missing and nobody checked: it went on with an error.');
    case 'formato': return L(`Chegou no formato “${e.formato}”, mas o fluxo espera “${vv('mapa') ?? L('nenhum', 'none')}”: o dado foi lido errado.`, `It arrived as “${e.formato}”, but the flow expects “${vv('mapa') ?? 'none'}”: the data was misread.`);
    case 'limite': return L(`Valor ${n(e.valor)}, acima do limite de ${n(vv('limite'))}: foi para uma pessoa, como a regra manda.`, `Value ${n(e.valor)}, above the ${n(vv('limite'))} limit: it went to a person, as the rule says.`);
    case 'limiteAMais': return L(`Valor ${n(e.valor)}, acima do limite de ${n(vv('limite'))}, mas não precisava de pessoa: revisão a mais.`, `Value ${n(e.valor)}, above the ${n(vv('limite'))} limit, but it didn't need a person: an extra review.`);
    case 'passouSemPessoa': return vv('limite') == null ? L(`Precisava de uma pessoa${e.valor != null ? ` (valor ${n(e.valor)})` : ''} e passou direto: não há regra de limite.`, `It needed a person${e.valor != null ? ` (value ${n(e.valor)})` : ''} and went straight through: there is no limit rule.`) : L(`Precisava de uma pessoa (valor ${n(e.valor)}), mas o limite de ${n(vv('limite'))} deixou passar.`, `It needed a person (value ${n(e.valor)}), but the ${n(vv('limite'))} limit let it through.`);
    case 'tela': return e.tela === 'texto' ? L('A tela mudou de lugar e até o texto do botão: o robô clicou no lugar errado.', 'The screen moved and even the button text changed: the robot clicked the wrong place.') : L('A tela mudou de lugar e o robô, guiado pela posição, clicou no lugar errado.', 'The screen layout moved and the robot, guided by position, clicked the wrong place.');
    case 'confianca': return L(`O agente tinha ${num(e.confianca)}% de confiança, abaixo do limiar de ${num(vv('aprovacao') || 0)}%: uma pessoa revisou.`, `The agent was ${num(e.confianca)}% confident, below the ${num(vv('aprovacao') || 0)}% threshold: a person reviewed it.`);
    case 'agenteErrou': return L(`O agente tinha ${num(e.confianca)}% de confiança e errou; ninguém revisou.`, `The agent was ${num(e.confianca)}% confident and got it wrong; nobody reviewed it.`);
    case 'repetiu': return L(`Falhou ${f} ${f === 1 ? 'vez' : 'vezes'} e deu certo ao repetir.`, `It failed ${f} time${f === 1 ? '' : 's'} and worked on retry.`);
    case 'parcialChave': return L('O tempo esgotou depois de fazer; a repetição com chave não fez de novo.', 'It timed out after doing it; the retry with a key did not do it again.');
    case 'parcialSemChave': return L('O tempo esgotou depois de fazer; repetir sem chave fez duas vezes.', 'It timed out after doing it; retrying without a key did it twice.');
    case 'tentativas': case 'tentativasFila': return fila(`Precisava de ${f} ${f === 1 ? 'tentativa extra' : 'tentativas extras'}; o fluxo tem ${num(vv('tentativas') || 0)}.`, `It needed ${f} extra attempt${f === 1 ? '' : 's'}; the flow has ${num(vv('tentativas') || 0)}.`);
    case 'permanente': case 'permanenteFila': return fila('Falha permanente: repetir não resolve.', 'Permanent failure: retrying doesn\'t fix it.');
    case 'limiteTaxa': case 'limiteTaxaFila': return fila('Resposta 429 (limite de taxa): sem espera crescente, toda tentativa bate no limite.', '429 response (rate limit): without growing waits, every attempt hits the limit.');
    default: return L('Caminho feliz: passou por todos os passos.', 'Happy path: it went through every step.');
  }
}
function codigoFluxo(c, v) {
  const g = k => (v[k] !== undefined ? v[k] : c[k]), campos = new Set(c.campos.map(k => k.id)), ls = [];
  const gat = g('gatilho') ?? 'evento';
  ls.push(gat === 'evento' ? 'on webhook(event):' : gat === 'manual' ? 'on button_pressed():' : `every ${num(g('intervalo') ?? 60)} min: ${gat === 'consulta' ? 'poll_new_items()' : 'run_batch()'}`);
  if (campos.has('chave') || g('chave') != null) ls.push(g('chave') ? '  if seen(event.key): skip()' : `  # ${L('sem chave de idempotência', 'no idempotency key')}`);
  if (campos.has('validar') || g('validar') != null) ls.push(g('validar') ? '  if missing(required): set_aside(event)' : `  # ${L('campos obrigatórios sem conferência', 'required fields not checked')}`);
  if (g('mapa') != null) ls.push(`  date = parse(event.date, "${g('mapa')}")`);
  if (g('limite') != null) ls.push(`  if event.value > ${num(g('limite'), 2)}: ask_person()`);
  if (g('aprovacao') != null) ls.push(`  if agent.confidence < ${num(g('aprovacao'))}: ask_person()`);
  if (g('seletor') != null) ls.push(`  click(by="${g('seletor')}")`);
  if (g('tentativas') != null) ls.push(`  retry(times=${num(g('tentativas'))}, wait="${g('espera') ?? 'fixa'}")`);
  if (g('filaErros') != null) ls.push(g('filaErros') ? '  on permanent_error: dead_letter_queue()' : `  # ${L('erros permanentes são descartados', 'permanent errors are dropped')}`);
  if (g('alerta') != null) ls.push(g('alerta') ? '  on queued or lost: alert(person)' : `  # ${L('ninguém é avisado', 'nobody is alerted')}`);
  if (g('segredo') != null) ls.push(g('segredo') === 'cofre' ? '  token = vault("melia-api")' : `  token = "mel_live_9f2c…"  # ${L('colado no fluxo', 'pasted in the flow')}`);
  if (g('permissao') != null) ls.push(`  account.scopes = ${g('permissao') === 'admin' ? '"*"' : '["orders:write"]'}`);
  if (g('registro') != null) ls.push(g('registro') ? '  log(run)' : `  # ${L('sem registro', 'no log')}`);
  if (g('dono') != null) ls.push(g('dono') ? '  owner = "Dona Neide", backup = "Gui"' : '  # owner = ?');
  return h('div', { class: 'regra-cod' }, h('p', { class: 'num-tit' }, L('O fluxo, como código', 'The flow, as code')), h('pre', { role: 'region', 'aria-label': L('Fluxo em código', 'Flow as code') }, h('code', {}, ls.map((l, i) => [i ? '\n' : null, h('span', { class: `cod-l r${Math.min(4, Math.round(l.match(/^ */)[0].length / 2))}` }, l.trimStart())]))));
}

// a decisão perigosa: cortar um controle exigido. A Jade, guarda da entrada, para a simulação
const avisoPerigo = () => fala('jade', h('p', {}, h('b', {}, L('Parei a simulação.', 'I stopped the simulation.')), ' ', L('Você cortou uma etapa de controle exigido: é ela que pega o erro caro antes de virar pagamento ou entrega errada. Controle pode ser automatizado; cortado, não.', 'You removed a required control step: it is what catches the costly error before it turns into a wrong payment or delivery. A control can be automated; removed, no.')));

const VISTAS = {
  fluxo: (c, o, est, rp, v) => {
    const N = NOME_ESTADO(), passos = c.passos?.length ? c.passos : [L('Chega o evento', 'Event arrives'), L('Regras', 'Rules'), L('Ação', 'Action'), L('Resultado', 'Result')];
    const corre = o.erros + o.perdidos + o.duplicados === 0, conta = Object.entries(o.estados.reduce((a, s) => ({ ...a, [s]: (a[s] || 0) + 1 }), {})), presentes = ['ok', 'ignorado', 'humano', 'separado', 'erro', 'perdido', 'duplicado'].filter(s => o.estados.includes(s));
    const resumo = L(`${o.n} ${o.n === 1 ? 'evento' : 'eventos'}: `, `${o.n} ${o.n === 1 ? 'event' : 'events'}: `) + `${conta.map(([s, k]) => contaEstado(k, s)).join(', ')}.`;
    const lista = h('ol', { class: 'fv-lista' }, o.eventos.map((ev, i) => { const e = c.eventos[i];
      return h('li', { class: `fv-l-${ev.estado}` }, h('p', { class: 'fv-l-tit livre' }, h('b', { class: 'livre' }, tx(e.nome)), '\u00a0', h('span', { class: 'fv-l-st' }, `·\u00a0${N[ev.estado]}`)), h('p', {}, motivo(ev, e, v, c)),
        h('p', { class: 'small' }, [ev.atraso != null ? (o.gatilho === 'manual' ? L(`Feito à mão, ${minutos(ev.atraso)} depois.`, `Done by hand, ${minutos(ev.atraso)} later.`) : ev.atraso ? L(`Atraso: ${minutos(ev.atraso)}.`, `Delay: ${minutos(ev.atraso)}.`) : L('Sem atraso.', 'No delay.')) : null, ev.aviso === 'avisado' ? L('Uma pessoa foi avisada.', 'A person was alerted.') : ev.aviso === 'silencioso' ? L('Ninguém foi avisado.', 'Nobody was alerted.') : null].filter(Boolean).join(' '))); }));
    const campos = new Set(c.campos.map(k => k.id)), ctl = ['permissao', 'segredo', 'registro', 'dono'].some(k => campos.has(k));
    return {
      favo: [passosFluxo(passos, corre, corre ? L('Passos do fluxo: o mel corre do primeiro ao último', 'Flow steps: honey runs from first to last') : L('Passos do fluxo: algum evento quebrou o caminho', 'Flow steps: some event broke the path')),
        favoEventos(o.eventos, `${L('Favo de eventos', 'Comb of events')}. ${resumo}`), h('p', { class: 'resumo' }, resumo), h('div', { class: 'fv-leg-caixa' }, h('p', { class: 'num-tit' }, L('O que cada célula quer dizer', 'What each cell means')), legendaEstados(presentes))],
      lista: [h('div', { class: 'fv-rolo' }, h('p', { class: 'num-tit' }, L('Evento por evento', 'Event by event')), lista), codigoFluxo(c, v)],
      nums: [placaNum(L('Onde cada evento terminou', 'Where each event ended'), linha(L('Eventos', 'Events'), num(o.n)), linha(L('Certos (ok e cópias ignoradas)', 'Correct (ok and ignored copies)'), num(o.certos), 'pos'), linha(L('Com uma pessoa', 'With a person'), o.humanoAMais ? `${num(o.humanos)} (${num(o.humanoAMais)} ${L('a mais', 'extra')})` : num(o.humanos)),
          linha(L('Erros', 'Errors'), num(o.erros), sinal(o.erros)), linha(L('Na fila de erros', 'In the error queue'), num(o.separados)), linha(L('Perdidos', 'Lost'), num(o.perdidos), sinal(o.perdidos)), linha(L('Duplicados', 'Duplicated'), num(o.duplicados), sinal(o.duplicados)),
          linha(L('Falhas avisadas', 'Failures alerted'), num(o.avisados)), linha(L('Falhas silenciosas', 'Silent failures'), num(o.silenciosos), sinal(o.silenciosos))),
        placaNum(L('Quanto custa e quanto demora', 'What it costs and how long it takes'), linha(L('Gatilho', 'Trigger'), GATILHO()[o.gatilho] || o.gatilho), linha(L('Execuções', 'Runs'), num(o.execucoes)), linha(L('Chamadas', 'Calls'), num(o.chamadas)), linha(L('Atraso máximo', 'Longest delay'), minutos(o.atrasoMax)), linha(L('Atraso médio', 'Average delay'), minutos(o.atrasoMedio)), linha(L('Minutos de pessoas', 'People\'s minutes'), minutos(o.minHumano), 'total')),
        ctl ? placaNum(L('Controles', 'Controls'), linha(L('Conta do fluxo', 'Flow account'), o.riscoAcesso ? L('administrador', 'administrator') : L('só o necessário', 'only what it needs'), o.riscoAcesso ? 'neg' : 'pos'), linha(L('Token', 'Token'), o.segredoExposto ? L('colado no fluxo', 'pasted in the flow') : L('fora do fluxo', 'outside the flow'), o.segredoExposto ? 'neg' : 'pos'), linha(L('Registro das execuções', 'Run log'), o.rastreavel ? L('sim', 'yes') : L('não', 'no'), o.rastreavel ? 'pos' : 'neg'), linha(L('Dono com substituto', 'Owner with backup'), o.temDono ? L('sim', 'yes') : L('não', 'no'), o.temDono ? 'pos' : 'neg')) : null],
    };
  },
  processo: (c, o, est) => {
    const T = TIPO(), resumo = L(`Antes: ${minutos(o.antes)} por semana. Depois: ${minutos(o.min)}. ${o.n} de ${o.linhas.length} etapas ficam.`, `Before: ${minutos(o.antes)} a week. After: ${minutos(o.min)}. ${o.n} of ${o.linhas.length} steps stay.`);
    return {
      perigo: o.cortouControle,
      favo: [faixaProcesso(o.linhas, `${L('Mapa do processo', 'Process map')}. ${resumo}`), h('p', { class: 'resumo' }, resumo), h('p', { class: 'small fv-chave' }, L('Favo riscado: etapa cortada. Com a marca “automatizada”: um robô faz em um décimo do tempo. Tamanho do favo: minutos de hoje.', 'Crossed-out comb: step removed. Marked “automated”: a robot does it in a tenth of the time. Comb size: today\'s minutes.'))],
      lista: [h('div', { class: 'fv-rolo' }, h('p', { class: 'num-tit' }, L('Etapa por etapa', 'Step by step')), h('ol', { class: 'fv-lista' }, o.linhas.map(l => h('li', { class: l.fica ? '' : 'cortada' }, h('p', { class: 'fv-l-tit livre' }, h('b', { class: 'livre' }, tx(l.nome).replace(/(\d) /g, '$1\u00a0')), `\u00a0·\u00a0${T[l.tipo].replace(/ /g, "\u00a0")}`), h('p', { class: 'small' },
        !l.fica ? L(`Cortada: ${minutos(l.min)} a menos por semana.`, `Removed: ${minutos(l.min)} less a week.`) : l.auto ? L(`Automatizada: de ${minutos(l.min)} para ${minutos(l.custa)}.`, `Automated: from ${minutos(l.min)} to ${minutos(l.custa)}.`) : l.autoInutil ? L(`Robô no desperdício: continua custando ${minutos(l.min)}.`, `Robot on waste: it still costs ${minutos(l.min)}.`) : L(`Fica como está: ${minutos(l.min)}.`, `Stays as is: ${minutos(l.min)}.`))))))],
      nums: [placaNum(L('Minutos por semana', 'Minutes a week'), linha(L('Antes', 'Before'), minutos(o.antes)), linha(L('Depois', 'After'), minutos(o.min)), linha(L('Economia', 'Saved'), minutos(o.economia), 'total'), linha(L('Desperdício que sobra', 'Waste left'), minutos(o.desperdicio), sinal(o.desperdicio)),
        linha(L('Etapas que ficam', 'Steps kept'), `${o.n} ${L('de', 'of')} ${o.linhas.length}`), linha(L('Automatizadas', 'Automated'), num(o.automatizadas)), linha(L('Desperdício automatizado', 'Waste automated'), num(o.automatizouDesperdicio), sinal(o.automatizouDesperdicio)),
        linha(L('Etapa de valor cortada', 'Value step removed'), o.cortouValor ? L('sim', 'yes') : L('não', 'no'), o.cortouValor ? 'neg' : 'pos'), linha(L('Controle cortado', 'Control removed'), o.cortouControle ? L('sim', 'yes') : L('não', 'no'), o.cortouControle ? 'neg' : 'pos'))],
    };
  },
  roi: (c, o) => {
    const pb = Number.isFinite(o.payback) ? L(`${num(o.payback, 1)} meses`, `${num(o.payback, 1)} months`) : L('nunca se paga', 'never pays off');
    const resumo = L(`Poupa ${horas(o.horasMes)} por mês, gasta ${horas(o.manter)} com manutenção e leva ${horas(o.construir, 0)} para construir. Payback: ${pb}. Saldo em ${o.meses} meses: ${horas(o.saldo)}.`, `Saves ${horas(o.horasMes)} a month, spends ${horas(o.manter)} on upkeep and takes ${horas(o.construir, 0)} to build. Payback: ${pb}. Balance over ${o.meses} months: ${horas(o.saldo)}.`);
    return {
      favo: [barrasRoi(o.linhas, L(`Horas poupadas por mês em cada tarefa. ${resumo}`, `Hours saved per month for each task. ${resumo}`)), h('p', { class: 'num-tit' }, L(`Os ${o.meses} meses`, `The ${o.meses} months`)), mesesRoi(o, L(`Meses até se pagar: ${pb}.`, `Months until it pays off: ${pb}.`)), h('p', { class: 'small fv-chave' }, L('Célula cheia: mês em que a automação já se pagou. Célula vazia: ainda pagando o tempo de construir.', 'Full cell: a month after the automation has paid for itself. Empty cell: still paying back the build time.')), h('p', { class: 'resumo' }, resumo)],
      nums: [placaNum(L('Horas', 'Hours'), linha(L('Poupadas por mês (com retrabalho)', 'Saved per month (with rework)'), horas(o.horasMes)), linha(L('Manutenção por mês', 'Upkeep per month'), horas(o.manter)), linha(L('Líquido por mês', 'Net per month'), horas(o.liquidoMes), o.liquidoMes > 0 ? 'pos' : 'neg'), linha(L('Para construir', 'To build'), horas(o.construir, 0)),
        linha('Payback', pb, 'total'), linha(L(`Saldo em ${o.meses} meses`, `Balance over ${o.meses} months`), horas(o.saldo), o.saldo > 0 ? 'pos' : 'neg'), c.custoHora ? linha(L(`Em reais (${reais(c.custoHora)} a hora)`, `In reais (${reais(c.custoHora)} an hour)`), reais(o.reais)) : null)],
    };
  },
  plataforma: (c, o, est, rp, v) => {
    const peso = k => v[`p_${k.id}`] ?? 1, sim = L('sim', 'yes'), nao = L('não', 'no');
    // no celular a tabela vira um bloco por critério, e cada nota leva o nome da opção (data-r)
    const rotOp = op => tx(op.nome) + (op.id === o.escolha ? L(' (escolhida)', ' (chosen)') : '');
    const tab = h('div', { class: 'tab-rolagem', tabindex: '0', role: 'region', 'aria-label': L('Critérios e opções', 'Criteria and options') }, h('table', { class: 'tab-papel tab-plat' },
      h('caption', {}, L('Notas de 0 a 5. A escolhida está marcada.', 'Scores from 0 to 5. The chosen one is marked.')),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, L('Critério', 'Criterion')), h('th', { scope: 'col' }, L('Peso', 'Weight')), o.linhas.map(op => h('th', { scope: 'col', class: op.id === o.escolha ? 'escolhida' : '' }, h('span', { class: 'tp-op' }, tx(op.nome).replace(/-/g, '\u2011')), op.id === o.escolha ? h('small', {}, L(' (escolhida)', ' (chosen)')) : null)))),
      h('tbody', {}, c.criterios.map(k => h('tr', {}, h('th', { scope: 'row' }, tx(k.nome), k.obrigatorio ? h('small', {}, L(' · obrigatório', ' · required')) : null), h('td', { class: 'tp-peso', 'data-r': L('Peso', 'Weight') }, num(peso(k))), o.linhas.map(op => h('td', { class: op.id === o.escolha ? 'escolhida' : '', 'data-r': rotOp(op) }, h('span', { class: `tp-nota n${Math.round(op.notas[k.id] ?? 0)}` }, num(op.notas[k.id] ?? 0)), k.obrigatorio ? h('small', {}, op.atende?.[k.id] ? ` ✓ ${L('atende', 'meets')}` : ` ✕ ${L('não atende', 'fails')}`) : null)))),
        h('tr', { class: 'total' }, h('th', { scope: 'row' }, L('Nota ponderada', 'Weighted score')), h('td', { class: 'tp-peso', 'data-r': L('Peso total', 'Total weight') }, num(o.pesoTotal)), o.linhas.map(op => h('td', { class: op.id === o.escolha ? 'escolhida' : '', 'data-r': rotOp(op) }, num(op.nota, 2)))),
        h('tr', {}, h('th', { scope: 'row' }, L('Atende os obrigatórios', 'Meets the required ones')), h('td', { class: 'tp-vazio' }), o.linhas.map(op => h('td', { class: op.id === o.escolha ? 'escolhida' : '', 'data-r': rotOp(op) }, op.cumpre ? `✓ ${sim}` : `✕ ${nao}`))),
        h('tr', {}, h('th', { scope: 'row' }, L('Custo por mês', 'Cost per month')), h('td', { class: 'tp-vazio' }), o.linhas.map(op => h('td', { class: op.id === o.escolha ? 'escolhida' : '', 'data-r': rotOp(op) }, reais(op.custoMes)))))));
    const esc = o.linhas.find(l => l.id === o.escolha), melhor = o.linhas.find(l => l.id === o.melhor);
    return {
      favo: [tab, o.pesoTotal ? null : h('p', { class: 'retorno-dica' }, L('Todos os pesos estão em zero: nenhum critério conta, e toda nota vira 0.', 'All weights are zero: no criterion counts, and every score becomes 0.'))],
      nums: [placaNum(L('A escolha', 'The choice'), linha(L('Escolhida', 'Chosen'), esc ? tx(esc.nome) : L('nenhuma', 'none')), linha(L('Nota ponderada', 'Weighted score'), num(o.nota, 2), 'total'), linha(L('Atende os obrigatórios', 'Meets the required ones'), o.atende ? sim : nao, o.atende ? 'pos' : 'neg'), linha(L('Custo por mês', 'Cost per month'), reais(o.custo)), linha(L('Maior nota entre as que atendem', 'Top score among those that qualify'), melhor ? tx(melhor.nome) : L('nenhuma', 'none')))],
    };
  },
};

const NOMEVISTA = m => ({ favo: m === 'plataforma' ? L('Tabela', 'Table') : L('Favo', 'Comb'), lista: m === 'processo' ? L('Etapas', 'Steps') : L('Eventos', 'Events'), nums: L('Números', 'Numbers') });

export function bancada(ex) {
  const c = ex.cenario, modelo = MODELOS[ex.modelo], id = `bn${++serie}`;
  let v = inicial(c), mexeu = false, travado = false;
  const est = { aba: null }, entradas = {};
  const larga = matchMedia('(min-width: 901px)'), contas = h('div', { class: 'bn-contas' }), saida = h('div', { class: 'bn-saida' }), alerta = h('div', { class: 'bn-alerta', role: 'alert' }), metas = h('ul', { class: 'bn-metas' });
  const calc = () => modelo(c, v);

  function campo(k) {
    // poucas opções: plaquinhas à vista; muitas: lista
    if (k.tipo === 'opc' && k.ops.length <= 4) {
      const nm = `${id}-${k.id}`;
      const rs = k.ops.map(([a], j) => h('input', { type: 'radio', name: nm, id: `${nm}-${j}`, class: 'visualmente-oculto', onchange: () => muda(k, a) }));
      entradas[k.id] = x => { rs.forEach((r, j) => { r.checked = k.ops[j][0] === x; }); };
      return h('fieldset', { class: 'bn-placas' }, h('legend', {}, h('span', {}, tx(k.rot), k.nota ? h('small', {}, tx(k.nota)) : null)),
        h('span', { class: 'pl-ops' }, k.ops.map(([, b], j) => h('label', { for: `${nm}-${j}`, class: 'pl-op' }, rs[j], h('span', {}, tx(b))))));
    }
    const cid = `${id}-${k.id}`, nota = k.nota ? h('small', { id: `${cid}-n` }, tx(k.nota)) : null, desc = k.nota ? `${cid}-n` : null;
    if (k.tipo === 'liga') { const i = h('input', { type: 'checkbox', id: cid, 'aria-describedby': desc, onchange: () => muda(k, i.checked) }); entradas[k.id] = x => { i.checked = !!x; }; const [, pre, rot] = String(tx(k.rot)).match(/^([^:]{3,14}): (.+)$/) || [, null, tx(k.rot)]; return h('div', { class: 'bn-liga' }, i, h('label', { for: cid }, pre ? h('span', { class: 'visualmente-oculto' }, `${pre}: `) : null, rot, nota)); }
    if (k.tipo === 'opc') { const i = h('select', { id: cid, 'aria-describedby': desc, onchange: () => muda(k, k.ops[i.selectedIndex][0]) }, k.ops.map(([a, b]) => h('option', { value: String(a) }, tx(b)))); entradas[k.id] = x => { i.selectedIndex = Math.max(0, k.ops.findIndex(y => y[0] === x)); }; return h('div', { class: 'bn-campo' }, h('label', { for: cid }, tx(k.rot), nota), i); }
    const casas = k.casas ?? 0, ehHora = k.tipo === 'hora', mostra = x => (ehHora ? String(x) : x.toLocaleString(loc(), { maximumFractionDigits: casas, useGrouping: false }));
    const min = k.min ?? 0, max = ehHora ? 23 : k.max ?? 1e6, prende = x => (ehHora ? ((Math.round(x) % 24) + 24) % 24 : Math.min(max, Math.max(min, x)));
    const i = h('input', { type: 'text', inputmode: 'decimal', id: cid, autocomplete: 'off', 'aria-describedby': desc, oninput: () => { const x = lerNumero(i.value); if (Number.isFinite(x)) muda(k, prende(x)); }, onblur: () => { i.value = mostra(v[k.id]); } });
    const passo = d => () => { const x = arred(prende(v[k.id] + d * (k.passo ?? 1)), 4); i.value = mostra(x); muda(k, x); };
    entradas[k.id] = x => { i.value = mostra(x); };
    return h('div', { class: 'bn-campo' }, h('label', { for: cid }, tx(k.rot), nota), h('span', { class: 'bn-num' }, h('button', { type: 'button', class: 'bn-mm bn-menos', 'aria-label': `${L('Menos', 'Less')}: ${tx(k.rot)}`, onclick: passo(-1) }, h('span', { 'aria-hidden': 'true' }, '−')), h('span', { class: 'bn-caixa' }, k.tipo === 'dinheiro' ? h('span', { class: 'bn-un' }, 'R$') : null, i, ehHora ? h('span', { class: 'bn-un' }, 'h') : k.un ? h('span', { class: 'bn-un' }, tx(k.un)) : null), h('button', { type: 'button', class: 'bn-mm bn-mais', 'aria-label': `${L('Mais', 'More')}: ${tx(k.rot)}`, onclick: passo(1) }, h('span', { 'aria-hidden': 'true' }, '+'))));
  }
  function muda(k, x) { v[k.id] = x; mexeu = true; pinta(); el.dispatchEvent(new CustomEvent('bancada-mudou', { bubbles: true })); }

  function pinta() {
    const separa = larga.matches && ['fluxo', 'processo', 'roi'].includes(ex.modelo); // no computador os números descem pela coluna dos controles
    const f = document.activeElement, dentro = saida.contains(f) ? [...saida.querySelectorAll('button,input,summary,[tabindex]')].indexOf(f) : -1, desl = [...saida.querySelectorAll('.tab-rolagem')].map(d => d.scrollLeft);
    const o = calc(), V = VISTAS[ex.modelo](c, o, est, pinta, v), chaves = ['favo', 'lista', 'nums'].filter(k => V[k]);
    if (!chaves.includes(est.aba)) est.aba = chaves[0];
    // nada de abas: o favo fica sempre à vista; a lista e os números ficam enrolados em pergaminhos logo abaixo
    const nomes = NOMEVISTA(ex.modelo);
    saida.replaceChildren(...chaves.filter(k => !(separa && k === 'nums')).map(k => h('div', { class: `vista v-${k} na-aba` }, k === 'nums' && !separa ? dobra(est, 'nums', nomes.nums, ...V.nums.filter(Boolean)) : V[k])));
    contas.replaceChildren(...(separa ? V.nums.filter(Boolean) : []));
    saida.querySelectorAll('.tab-rolagem').forEach((d, i) => { d.scrollLeft = desl[i] || 0; });
    if (dentro >= 0) [...saida.querySelectorAll('button,input,summary,[tabindex]')][dentro]?.focus({ preventScroll: true });
    if (!!V.perigo !== !!alerta.firstChild) alerta.replaceChildren(...(V.perigo ? [avisoPerigo()] : []));
    el.classList.toggle('perigo', !!V.perigo);
    metas.replaceChildren(...ex.metas.map(m => { const ok = mexeu && cumpre(m.c, o) && !V.perigo; return h('li', { class: ok ? 'ok' : '' }, h('span', { class: 'mt-m', 'aria-hidden': 'true' }), h('span', {}, rico(m.t, 'span'), h('span', { class: 'visualmente-oculto' }, ok ? L(' (feito)', ' (done)') : L(' (falta)', ' (to do)')))); }));
  }
  const el = h('div', { class: `bancada bn-${ex.modelo}` },
    h('div', { class: 'bn-papel' }, h('p', { class: 'bn-tit' }, tx(c.titulo)), c.nota ? rico(c.nota, 'p', { class: 'bn-nota' }) : null, h('div', { class: 'bn-campos' }, gruposDe(c.campos, campo)), h('div', { class: 'bn-fazer' }, h('p', { class: 'bn-tit' }, L('O que fazer', 'What to do')), metas), contas),
    h('div', { class: 'bn-lado' }, alerta, saida));
  const por = nv => { v = { ...nv }; for (const [k, p] of Object.entries(entradas)) p(v[k]); };
  const resolver = s => { mexeu = true; por({ ...v, ...s }); pinta(); el.dispatchEvent(new CustomEvent('bancada-mudou', { bubbles: true })); };
  el.resolver = resolver; // os testes usam para aplicar a solução do conteúdo
  por(v); pinta(); larga.addEventListener('change', () => { if (el.isConnected) pinta(); });
  return {
    el, focar: () => el.querySelector('input,select'), resolver,
    recomecar: h('button', { type: 'button', class: 'btn branco', onclick: () => { if (travado) return; mexeu = false; por(inicial(c)); pinta(); } }, L('Recomeçar', 'Start over')),
    conferir() {
      if (!mexeu) return { vazio: L('Mexa na bancada antes de verificar.', 'Change something on the bench before checking.') };
      const o = calc(), V = VISTAS[ex.modelo](c, o, est, pinta, v);
      if (V.perigo) return { ok: false, porque: { pt: 'A decisão é **perigosa**: uma etapa de controle exigido foi cortada. Devolva o controle antes de qualquer outra coisa; se quiser, automatize-o.', en: 'This decision is **dangerous**: a required control step was removed. Put the control back before anything else; automate it if you like.' }, detalhe: 'perigoso' };
      const falta = ex.metas.filter(m => !cumpre(m.c, o)); if (!falta.length) return { ok: true, detalhe: 'bancada' };
      return { ok: false, quase: falta.length === 1, porque: falta[0].erro, msg: L(`Falta: ${falta.map(m => tx(m.t).replace(/\*/g, '')).join('; ')}.`, `Still to do: ${falta.map(m => tx(m.t).replace(/\*/g, '')).join('; ')}.`), detalhe: `metas ${falta.length}` };
    },
    valores: () => ({ ...v }), saida: calc,
    travar() { travado = true; el.querySelectorAll('.bn-campos input,.bn-campos select,.bn-campos .bn-mm').forEach(x => { x.disabled = true; }); },
  };
}

// interruptores com o mesmo começo ("Manter: …", "Automatizar: …"): o começo vira cabeçalho do grupo e sai de cada rótulo
// (continua no nome acessível de cada interruptor)
function gruposDe(campos, campo) {
  let atual = null;
  return campos.flatMap(k => {
    const m = k.tipo === 'liga' && String(tx(k.rot)).match(/^([^:]{3,14}): /), pre = m ? m[1] : null, el = campo(k);
    if (pre === atual) return [el];
    atual = pre;
    return pre ? [h('p', { class: 'bn-grupo', 'aria-hidden': 'true' }, pre), el] : [el];
  });
}
