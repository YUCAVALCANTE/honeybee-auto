// Honeybee.auto: uma missão inteira em tela focada.
// Abertura (o caso e a ideia) → etapas → situação nova (transferência) → regra para o caderno → resultado e próxima missão.
import { t, tx, L, nomeMundo } from './i18n.js';
import { h, rico, ricoBlocos, fala, anunciar, limpar, mundo as celula, enunciado, telaAviso } from './ui.js';
import * as E from './estado.js';
import { abrirFoco } from './foco.js';
import { montarExercicio, contexto } from './exercicios.js';
import { guia } from './mascote.js';
import { som, vozDoBicho } from './sons.js';
import { ev } from './metricas.js';
import { dominio, liberada, proximaMissao } from './progresso.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';

const { etapa: XP_ETAPA, transf: XP_TRANSF, missao: XP_MISSAO } = E.XP; // a tabela fica em estado.js, que também deriva o XP na junção
const FALAS_OK = [
  () => L('Boa! Esse porquê volta nas próximas missões.', 'Nice! That reason comes back in later missions.'),
  () => L('Testou, comparou, concluiu. É assim que se desenha um fluxo.', 'You tested, compared and concluded. That\'s how a flow is designed.'),
  () => L('Vale para um pedido e vale para a cooperativa inteira.', 'It works for one order and for the whole co-op.'),
];
// mundos que mexem com serviços externos (APIs, telas, agentes, permissões): o lembrete de que tudo é simulado aparece na abertura
const SIMULADO = new Set([6, 8, 10, 12]);
// a fala da bancada acompanha o que se mexe nela; a pergunta do corte de etapas só faz sentido no mundo 01
const falaLab = (ex, n) => ({
  processo: n === 1 ? L('Mexa em uma peça de cada vez e olhe o favo. Essa etapa precisa existir?', 'Change one piece at a time and watch the comb. Does this step need to exist?') : L('Uma peça de cada vez: veja quantos minutos sobram no favo.', 'One piece at a time: see how many minutes are left on the comb.'),
  fluxo: L('Uma peça de cada vez: veja onde cada evento termina no favo.', 'One piece at a time: see where each event ends up on the comb.'),
  roi: L('Mude um número de cada vez e veja quando a automação se paga.', 'Change one number at a time and see when the automation pays off.'),
  plataforma: L('Ajuste os pesos e veja qual opção atende os obrigatórios.', 'Adjust the weights and see which option meets the required ones.'),
}[ex.modelo] || L('Sem pressa. Uma peça de cada vez.', 'No rush. One piece at a time.'));
const avisoSimulado = () => h('p', { class: 'lembrete' }, h('b', {}, L('Só na simulação: ', 'Simulation only: ')), t('avisoSimulado'));

// o fim: a prancha do mundo. As três células das missões dentro da célula do mundo; a da missão de agora se enche de âmbar.
// Mundo cheio: a célula inteira fica âmbar, a seta do fluxograma liga à próxima e a turma aparece em volta.
// Com "reduzir movimento" aparece direto o estado final.
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, at = {}, ...f) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) el.setAttribute(k, v); el.append(...f); return el; };
const hexP = (x, y, r) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k - 90); return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
// A cena do fim: a célula do mundo com as três missões dentro. No fim do mundo, a seta leva à próxima célula e a turma
// está na cena, pousada numa fileira de três células do favo embaixo do fluxo.
function cenaFim(n, feitas, total, pronto, proximo) {
  const cx = 190, cy = 170, r = 132;
  const svg = sv('svg', { class: 'fim-svg', viewBox: pronto ? '0 0 640 452' : `${cx - 160} 0 320 344`, 'aria-hidden': 'true' });
  svg.append(sv('polygon', { class: `fim-mundo-cel${pronto ? ' cheia' : ''}`, points: hexP(cx, cy, r) }), sv('polygon', { class: 'fim-fio', points: hexP(cx, cy, r - 9) }));
  const pos = [[cx - 47, cy + 34], [cx + 47, cy + 34], [cx, cy - 48]];
  for (let k = 0; k < total; k++) {
    const [x, y] = pos[k % 3], st = k < feitas - 1 ? 'feita' : k === feitas - 1 ? 'feita agora' : 'falta';
    svg.append(sv('polygon', { class: `fim-m ${st}`, points: hexP(x, y, 40) }), sv('text', { x, y: y + 7, class: 'fim-m-n' }, String(k + 1)));
  }
  svg.append(sv('text', { x: cx, y: cy + r + 30, class: 'fim-rot' }, `${String(n).padStart(2, '0')} · ${nomeMundo(n)}`));
  if (pronto) {
    const px = 490, x1 = cx + r * .87 + 6, x2 = px - 60 * .87 - 14;
    svg.append(sv('path', { class: 'fim-seta', d: `M${x1} ${cy}H${x2}` }), sv('path', { class: 'fim-ponta', d: `M${x2 + 10} ${cy}l-12 -7v14z` }),
      sv('path', { class: 'fim-losango', d: `M${(x1 + x2) / 2} ${cy - 11}l11 11-11 11-11-11z` }),
      sv('polygon', { class: `fim-prox${proximo ? '' : ' final'}`, points: hexP(px, cy, 60) }));
    if (proximo) svg.append(sv('image', { href: `img/glifo-${String(proximo).padStart(2, '0')}.svg`, x: px - 30, y: cy - 30, width: 60, height: 60 }), sv('text', { x: px, y: cy + 92, class: 'fim-rot' }, `${String(proximo).padStart(2, '0')} · ${nomeMundo(proximo)}`));
    else svg.append(sv('text', { x: px, y: cy + 6, class: 'fim-m-n' }, L('projeto', 'project')));
    // a turma pousada no favo: três células coladas, embaixo do fluxo, longe dos rótulos
    const ty = 404, tr = 42, tx0 = 340 - tr * Math.sqrt(3);
    [['neide', 64, 56], ['gui', 64, 54], ['jade', 62, 48]].forEach(([q, w, hh], k) => {
      const x = tx0 + k * tr * Math.sqrt(3);
      svg.append(sv('polygon', { class: 'fim-turma-cel', points: hexP(x, ty, tr) }), sv('image', { class: 'fim-bicho', href: `img/${q}.svg`, x: x - w / 2, y: ty - hh / 2, width: w, height: hh }));
    });
  }
  return h('figure', { class: `fim-cena${pronto ? ' com-turma' : ''}`, 'aria-hidden': 'true' }, svg);
}

// Nas perguntas de resposta pronta, chutar até acertar não dá a marca máxima. Onde se monta, roda ou escreve, tentar faz parte e não conta.
const RESPOSTA = ['escolha', 'multipla', 'classificar', 'ordenar', 'numero'];

export function telaMissao(C, raiz, id) {
  const mi = C.missoes[id];
  if (!mi || !liberada(C, id)) { missaoFechada(C, raiz, id); return; }
  const mundo = C.mundos[mi.mundo - 1], nn = String(mundo.numero).padStart(2, '0');
  const reg = E.missao(id);
  const passos = ['abertura', ...mi.etapas.map((_, i) => i), 'transf', 'regra'], total = passos.length;
  let passo = Math.min(reg.passo || 0, total - 1), xpGanho = 0;
  const xpParte = { etapas: 0, nEtapas: 0, transf: 0, missao: 0, meia: false }; // o XP mostrado no fim, parcela por parcela
  const retomou = passo > 0, ganhasAntes = idsGanhas(C, E.estado());
  const F = abrirFoco(raiz, { fechar: `#/mundo/${mundo.numero}` });
  const G = guia(limpar, rico), dizer = G.dizer, reagir = G.reagir;
  const palavras = mi.termos?.length ? h('details', { class: 'palavras' }, h('summary', {}, h('span', { class: 'pv-t' }, t('termos')), h('span', { class: 'pv-n' }, `${mi.termos.length} ${mi.termos.length === 1 ? L('termo', 'term') : L('termos', 'terms')}`), h('span', { class: 'pv-abre', 'aria-hidden': 'true' })), h('dl', {}, mi.termos.map(x => h('div', {}, h('dt', {}, tx(x.t)), h('dd', {}, rico(x.d, 'span')))))) : null;
  F.lado.append(G.el, palavras || '');
  ev('licao_inicio', { licao: id });

  const kicker = extra => h('p', { class: 'kicker' }, `${t('mundo', { n: nn })} · ${nomeMundo(mundo.numero)} · ${extra || tx(mi.titulo)}${mi.desafio ? ` · ${t('desafioAto')}` : ''}`);
  const botao = (rot, cls, fn) => h('button', { type: 'button', class: `btn ${cls}`, onclick: fn }, rot);
  const focarTitulo = () => { F.corpo.querySelector('h1')?.focus({ preventScroll: true }); scrollTo({ top: 0 }); };
  const mostrar = el => el.scrollIntoView({ block: 'nearest', behavior: document.documentElement.classList.contains('sem-movimento') ? 'auto' : 'smooth' });

  function ir(n) {
    passo = n; E.salvarPasso(id, Math.min(passo, total - 1));
    F.progresso(passo / total, { atual: passo + 1, total }); som.pagina();
    const p = passos[passo];
    F.lado.querySelectorAll('.retorno').forEach(r => r.remove());
    F.pedirConfirmacao(p !== 'abertura');
    if (palavras) palavras.open = p === 'abertura' && matchMedia('(min-width: 701px)').matches;
    if (p === 'abertura') abertura(); else if (p === 'transf') exercicio(mi.transf, true); else if (p === 'regra') regra(); else exercicio(mi.etapas[p], false, p);
  }

  function abertura() {
    limpar(F.corpo).append(h('div', { class: 'cena-topo' }, celula(mundo.numero)), kicker(L(`missão ${mundo.missoes.indexOf(id) + 1}`, `mission ${mundo.missoes.indexOf(id) + 1}`)), h('h1', { tabindex: '-1' }, tx(mi.titulo)),
      fala(mi.quem, rico(mi.abertura)), mi.aparte ? fala(mi.aparte.quem, rico(mi.aparte.texto)) : null,
      h('section', { class: 'ideia' }, h('h2', {}, t('ideia')), ricoBlocos(mi.ideia)), SIMULADO.has(mundo.numero) ? avisoSimulado() : null);
    dizer(retomou ? t('retomando') : L('Leia o caso com calma. Quando quiser, comece.', 'Read the case at your own pace. Start when you like.')); reagir('aponta');
    limpar(F.botoes).append(botao(t('comecarMissao'), 'laranja', () => ir(1)));
    focarTitulo();
  }

  function exercicio(ex, transf, indice) {
    const x = montarExercicio(ex), lab = ex.tipo === 'lab';
    const retorno = h('div', { class: 'retorno', hidden: true, tabindex: '0', 'aria-label': L('Retorno', 'Feedback') }); // pode rolar: alcançável pelo teclado
    let chutes = 0, pista = 0, demo = false, resolvido = false, certeza = null;
    const n = ex.pistas.length;
    const certezaEl = lab ? null : h('fieldset', { class: 'certeza', hidden: true }, h('legend', {}, t('certeza')),
      [1, 2, 3].map(k => { const i = `cz-${k}`; return h('label', { for: i, class: 'cz' }, h('input', { type: 'radio', name: 'certeza', id: i, value: String(k), class: 'visualmente-oculto', onchange: () => { certeza = k; } }), h('span', {}, t(`certeza${k}`))); }));
    limpar(F.corpo).append(kicker(transf ? t('casoNovo') : null), ...enunciado(ex.enunciado), transf ? h('p', { class: 'sub' }, t('casoNovoTx')) : null,
      ex.apoio ? rico(ex.apoio, 'p', { class: 'apoio' }) : null, (ex.contexto || []).map(contexto), x.el,
      certezaEl, lab ? retorno : null);
    if (!lab) F.lado.querySelector('.guia').after(retorno); // o retorno fica na coluna da Honey, logo abaixo dela
    // a pergunta de certeza só aparece depois que a pessoa mexe na resposta (uma coisa de cada vez)
    if (certezaEl) ['change', 'input', 'click'].forEach(e => x.el.addEventListener(e, () => { if (!resolvido && certezaEl.hidden) { certezaEl.hidden = false; requestAnimationFrame(() => mostrar(certezaEl)); } }));
    reagir(lab || ex.tipo === 'numero' ? 'pensa' : null);
    dizer(transf ? L('Situação nova, mesma ideia. Você consegue.', 'New situation, same idea. You can do it.') : lab ? falaLab(ex, mundo.numero)
      : ex.tipo === 'numero' ? L('Estime primeiro, calcule depois. Papel e calculadora valem.', 'Estimate first, then calculate. Paper and calculator are fine.') : L('Sem pressa. Dá para tentar de novo.', 'No rush. You can try again.'));

    const rotDica = () => (pista < n ? t('dicaN', { a: pista + 1, b: n }) : t('exemplo'));
    const dica = k => h('div', { class: 'retorno-dica' }, h('b', {}, L(`Dica ${k + 1}: `, `Hint ${k + 1}: `)), rico(ex.pistas[k], 'span'));
    const caixaDicas = h('div', { class: 'dicas', role: 'status' }); if (lab) retorno.before(caixaDicas); else F.corpo.append(caixaDicas);
    const bDica = botao(rotDica(), 'creme', () => {
      if (pista < n) { caixaDicas.append(dica(pista)); pista++; bDica.textContent = rotDica(); reagir('pensa'); }
      else { demo = true; caixaDicas.append(h('div', { class: 'raciocinio' }, h('p', { class: 'rac-tit' }, t('exemplo')), ricoBlocos(ex.explica))); bDica.disabled = true; }
      mostrar(caixaDicas.lastElementChild);
    });
    const bVer = botao(t('verificar'), 'laranja', conferir);
    limpar(F.botoes).append(bDica, lab ? x.recomecar : null, bVer);
    focarTitulo();

    function conferir() {
      if (resolvido) return;
      const r = x.conferir(); retorno.hidden = false;
      if (r.vazio) { limpar(retorno).append(h('p', { class: 'retorno-tit' }, r.vazio)); retorno.className = 'retorno aviso'; anunciar(r.vazio); mostrarRetorno(); return; }
      ev('resposta', { licao: id, exercicio: `${id}.${transf ? 'T' : indice + 1}`, acertou: !!r.ok, detalhe: r.detalhe });
      if (certeza) E.registrarPrevisao(id, transf ? 'transf' : indice, { certeza, acertou: !!r.ok });
      if (r.ok) {
        resolvido = true; x.travar();
        if (certezaEl) certezaEl.hidden = true;
        const primeira = transf ? !reg.transf : !reg.etapas[indice];
        E.registrarEtapa(id, indice, { pista, demo, transf, erro: chutes });
        if (primeira) { const g = (transf ? XP_TRANSF : XP_ETAPA) / (demo ? 2 : 1); xpGanho += g; E.ganharXp(g); if (transf) xpParte.transf += g; else { xpParte.etapas += g; xpParte.nEtapas++; } if (demo) xpParte.meia = true; }
        retorno.className = 'retorno ok';
        limpar(retorno).append(h('p', { class: 'retorno-tit' }, t('certo')), certeza === 3 ? h('p', { class: 'calibra' }, t('calibrou')) : null, ex.explica ? ricoBlocos(ex.explica) : r.porque ? rico(r.porque) : null);
        dizer(FALAS_OK[((Number(indice) || 0) + (transf ? 2 : 0)) % 3]()); reagir('feliz'); som.certo();
        limpar(F.botoes).append(botao(t('seguir'), 'laranja', () => ir(passo + 1)));
        F.botoes.querySelector('button').focus({ preventScroll: true });
      } else {
        if (RESPOSTA.includes(ex.tipo)) chutes++;
        if (certezaEl) certezaEl.hidden = true;
        E.registrarErro(id, r.detalhe || '');
        retorno.className = 'retorno nao';
        const dar = pista === 0;
        limpar(retorno).append(h('p', { class: 'retorno-tit' }, r.quase ? t('quase') : t('ainda')), certeza === 3 ? h('p', { class: 'calibra' }, t('surpresa')) : null,
          r.porque ? rico(r.porque) : null, r.msg ? h('p', {}, r.msg) : null, dar ? dica(0) : null);
        if (dar) { pista = 1; bDica.textContent = rotDica(); }
        dizer(L('Uma célula rachou, e tudo bem: a rachadura mostra onde olhar.', 'A cell cracked, and that\'s fine: the crack shows where to look.')); reagir('preocupa'); som.erro();
      }
      mostrarRetorno(); anunciar(retorno.textContent);
    }
    // o retorno é um balão dentro da colmeia, logo abaixo da resposta: rola só o necessário para ele aparecer inteiro
    function mostrarRetorno() { requestAnimationFrame(() => mostrar(retorno)); }
  }

  function regra() {
    limpar(F.corpo).append(kicker(), h('h1', { tabindex: '-1' }, t('regraDiario')), h('div', { class: 'regra-cartao' }, h('p', { class: 'rc-tit' }, tx(mi.titulo)), rico(mi.regra, 'p', { class: 'rc-regra' })));
    dizer(L('Anote no caderno de fluxos. Fluxo sem registro ninguém mantém.', 'Put it in the flow notebook. A flow nobody writes down, nobody maintains.')); reagir('voa');
    limpar(F.botoes).append(botao(L('Anotar e concluir', 'Write it down and finish'), 'laranja', concluir));
    focarTitulo();
  }

  // o XP varia de missão para missão: cada passo resolvido vale 10, o caso novo 20 e a missão 25 (metade quando se viu o raciocínio)
  function contaXp() {
    const pt = [], en = [];
    if (xpParte.nEtapas) { pt.push(`${xpParte.nEtapas} ${xpParte.nEtapas === 1 ? 'passo' : 'passos'}: ${xpParte.etapas}`); en.push(`${xpParte.nEtapas} ${xpParte.nEtapas === 1 ? 'step' : 'steps'}: ${xpParte.etapas}`); }
    if (xpParte.transf) { pt.push(`caso novo: ${xpParte.transf}`); en.push(`new case: ${xpParte.transf}`); }
    if (xpParte.missao) { pt.push(`missão: ${xpParte.missao}`); en.push(`mission: ${xpParte.missao}`); }
    return h('p', { class: 'xp-conta' }, h('b', {}, L(`Seu XP: ${pt.join(' + ')} = ${xpGanho}.`, `Your XP: ${en.join(' + ')} = ${xpGanho}.`)), ' ',
      L(`Cada passo vale 10, o caso novo 20 e a missão 25${xpParte.meia ? ' (passo feito com o raciocínio à vista vale a metade)' : ''}; missões com mais passos dão mais XP.`,
        `Each step is worth 10, the new case 20 and the mission 25${xpParte.meia ? ' (a step done with the reasoning shown is worth half)' : ''}; missions with more steps give more XP.`));
  }

  function concluir() {
    const primeira = !E.estado().missoes[id]?.concluida;
    E.concluirMissao(id); F.pedirConfirmacao(false);
    if (primeira) { xpGanho += XP_MISSAO; E.ganharXp(XP_MISSAO); xpParte.missao = XP_MISSAO; }
    ev('licao_fim', { licao: id });
    som.fim();
    setTimeout(() => { if (F.corpo.isConnected && F.corpo.querySelector('.fim')) vozDoBicho(); }, 2100); // depois da música, o bicho comemora
    const d = dominio(C, id), novas = novasDesde(C, E.estado(), ganhasAntes);
    const prox = C.ordem[C.ordem.indexOf(id) + 1], feitas = mundo.missoes.filter(m => E.estado().missoes[m]?.concluida).length;
    const pronto = feitas === mundo.missoes.length, falta = mundo.missoes.length - feitas;
    F.progresso(1, { atual: total, total, fim: true, concluido: pronto ? L('Mundo concluído', 'World complete') : L('Missão concluída', 'Mission complete') });
    limpar(F.corpo).append(h('div', { class: `fim${pronto ? ' fim-mundo' : ''}` },
      cenaFim(mundo.numero, feitas, mundo.missoes.length, pronto, mundo.numero < C.mundos.length ? mundo.numero + 1 : null),
      h('p', { class: 'fim-xp' }, xpGanho ? h('b', {}, t('fimXp', { n: xpGanho })) : h('span', {}, L('Sem XP novo', 'No new XP'))),
      kicker(pronto ? L('mundo concluído', 'world complete') : null), h('h1', { tabindex: '-1' }, pronto ? L(`${nomeMundo(mundo.numero)} se encheu de mel!`, `${nomeMundo(mundo.numero)} is full of honey!`) : t('fimTitulo')),
      xpGanho ? null : h('p', { class: 'small' }, L('Esta você já tinha feito.', 'You had done this one before.')), avisoNovas(novas),
      h('p', {}, pronto ? L('As três missões estão feitas. A célula está cheia e o mel já escorre para a próxima.', 'All three missions are done. The cell is full and the honey is already running on to the next one.') : L(`A célula ganhou mel. ${falta === 1 ? 'Falta uma missão' : `Faltam ${falta} missões`} para ela se encher.`, `The cell got some honey. ${falta} more mission${falta > 1 ? 's' : ''} until it is full.`)),
      xpGanho ? contaXp() : null,
      h('div', { class: `marca-missao d${d}` }, h('b', {}, t('fimNivel', { n: t(`nivel${d}`) })), h('p', {}, t(`nivelExp${d}`)))));
    if (palavras) palavras.open = false;
    dizer(prox ? L(`A próxima: “${tx(C.missoes[prox].titulo)}”`, `Up next: “${tx(C.missoes[prox].titulo)}”`) : L('O favo inteiro está cheio. Agora falta entregar a operação da colmeia!', 'The whole comb is full. Now deliver the hive\'s operation!')); reagir('comemora');
    limpar(F.botoes).append(botao(t('paraEstante'), 'creme', () => { location.hash = '#/'; }),
      prox ? botao(C.missoes[prox].mundo !== mi.mundo ? t('proximoMundo') : t('proxima'), 'laranja', () => { location.hash = `#/missao/${prox}`; }) : C.projeto ? botao(t('projeto'), 'laranja', () => { location.hash = '#/projeto'; }) : null);
    focarTitulo(); anunciar(`${F.corpo.querySelector('h1').textContent} ${xpGanho ? t('fimXp', { n: xpGanho }) : ''}`);
  }
  ir(passo);
}

// Link para missão que não existe ou ainda está travada: explica e aponta por onde seguir.
function missaoFechada(C, raiz, id) {
  const mi = C.missoes[id], prox = proximaMissao(C);
  const seguir = prox ? [[L('Ir para a próxima missão aberta', 'Go to the next open mission'), `#/missao/${prox}`]] : [];
  if (!mi) { telaAviso(raiz, { kicker: L('Endereço sem missão', 'No mission here'), titulo: L('Essa missão não existe', 'This mission does not exist'), texto: L('O link não leva a nenhuma missão. Talvez ele esteja incompleto. Seu progresso continua salvo.', 'The link does not lead to any mission. It may be incomplete. Your progress is still saved.'), acoes: seguir }); return; }
  const antes = C.ordem[C.ordem.indexOf(id) - 1];
  telaAviso(raiz, { kicker: L('Missão fechada', 'Mission locked'), titulo: L(`“${tx(mi.titulo)}” ainda está fechada`, `“${tx(mi.titulo)}” is still locked`),
    texto: L(`As missões abrem em ordem. Esta abre quando você terminar “${tx(C.missoes[antes].titulo)}”. Se já sabe o assunto, o teste “Já sei um pouco” libera a parte inteira.`, `Missions open in order. This one opens when you finish “${tx(C.missoes[antes].titulo)}”. If you already know the topic, the “I know a bit” test unlocks the whole part.`),
    acoes: [...seguir, [L('Fazer o teste “Já sei um pouco”', 'Take the “I know a bit” test'), `#/diagnostico/${C.mundos[mi.mundo - 1].ato}`, 'branco']] });
}
