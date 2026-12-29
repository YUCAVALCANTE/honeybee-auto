// Honeybee.auto: uma missão inteira em tela focada.
// Abertura (o caso e a ideia) → etapas → situação nova (transferência) → regra para o caderno → resultado e próxima missão.
import { t, tx, L, nomeMundo } from './i18n.js';
import { h, rico, ricoBlocos, fala, anunciar, limpar, mundo as celula } from './ui.js';
import * as E from './estado.js';
import { abrirFoco } from './foco.js';
import { montarExercicio, contexto } from './exercicios.js';
import { guia } from './mascote.js';
import { som } from './sons.js';
import { ev } from './metricas.js';
import { dominio, liberada } from './progresso.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';

const XP_ETAPA = 10, XP_TRANSF = 20, XP_MISSAO = 25;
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

// o fim: a célula do mundo se enche de mel de verdade (sobe até a fração feita); cheia, o mel escorre pelo canal até a próxima
// célula e a turma comemora em volta. Com "reduzir movimento" aparece direto o estado final.
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, at = {}, ...f) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) el.setAttribute(k, v); el.append(...f); return el; };
const hexP = (x, y, r) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k - 90); return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
let serieFim = 0;
function cenaFim(n, feitas, total, pronto) {
  let mel;
  const id = `fim${++serieFim}`, cx = 200, cy = 160, r = 128, topo = cy - r, alto = 2 * r, nivel = topo + alto * (1 - feitas / total);
  const svg = sv('svg', { class: 'fim-svg', viewBox: '0 0 560 320', 'aria-hidden': 'true' },
    sv('defs', {}, sv('clipPath', { id: `${id}-c` }, sv('polygon', { points: hexP(cx, cy, r - 6) })), sv('clipPath', { id: `${id}-p` }, sv('polygon', { points: hexP(470, 238, 50) }))),
    sv('polygon', { class: 'fim-aro', points: hexP(cx, cy, r + 10) }),
    sv('polygon', { class: 'fim-cera', points: hexP(cx, cy, r - 6) }),
    sv('image', { href: `img/mundo-${String(n).padStart(2, '0')}.webp`, x: cx - r * 1.02, y: cy - r * .93, width: r * 2.04, height: r * 1.86, 'clip-path': `url(#${id}-c)`, class: 'fim-motivo' }),
    sv('g', { 'clip-path': `url(#${id}-c)` }, mel = sv('g', { class: 'fim-mel' },
      sv('rect', { x: cx - r, y: nivel, width: 2 * r, height: alto + 20 }),
      sv('path', { class: 'fim-onda', d: `M${cx - r} ${nivel}q${r / 4} -10 ${r / 2} 0t${r / 2} 0t${r / 2} 0t${r / 2} 0` }))),
    sv('polygon', { class: 'fim-borda', points: hexP(cx, cy, r - 6) }));
  mel.style.setProperty('--de', `${(alto * (feitas / total)).toFixed(0)}px`); // pelo CSSOM (a CSP não aceita atributo style)
  if (pronto) {
    const canal = `M${cx + r * .78} ${cy + r * .5}C${cx + r + 30} ${cy + r * .62} 380 250 ${470 - 54} 240`;
    svg.append(sv('path', { class: 'fim-sulco-b', d: canal }), sv('path', { class: 'fim-sulco', d: canal }), sv('path', { class: 'fim-corre', d: canal }),
      sv('polygon', { class: 'fim-aro', points: hexP(470, 238, 58) }), sv('polygon', { class: 'fim-cera', points: hexP(470, 238, 50) }),
      sv('g', { 'clip-path': `url(#${id}-p)` }, sv('rect', { class: 'fim-mel2', x: 410, y: 262, width: 120, height: 60 })),
      sv('polygon', { class: 'fim-borda', points: hexP(470, 238, 50) }),
      sv('path', { class: 'fim-gota', d: `M${cx + r * .62} ${cy + r * .62}c6 10 9 15 9 20a9 9 0 0 1 -18 0c0 -5 3 -10 9 -20z` }));
  }
  const fig = (src, cls, w, hh) => h('img', { class: `fim-bicho ${cls}`, src: `img/${src}.webp`, alt: '', width: w, height: hh });
  return h('figure', { class: 'fim-cena', 'aria-hidden': 'true' }, svg, fig('honey-comemora', 'fim-honey', 600, 450),
    pronto ? [fig('gui', 'fim-gui', 400, 400), fig('neide', 'fim-neide', 400, 400), fig('jade-voa', 'fim-jade', 240, 200)] : null);
}

export function telaMissao(C, raiz, id) {
  const mi = C.missoes[id];
  if (!mi || !liberada(C, id)) { location.hash = '#/'; return; }
  const mundo = C.mundos[mi.mundo - 1], nn = String(mundo.numero).padStart(2, '0');
  const reg = E.missao(id);
  const passos = ['abertura', ...mi.etapas.map((_, i) => i), 'transf', 'regra'], total = passos.length;
  let passo = Math.min(reg.passo || 0, total - 1), xpGanho = 0;
  const xpParte = { etapas: 0, nEtapas: 0, transf: 0, missao: 0, meia: false }; // o XP mostrado no fim, parcela por parcela
  const retomou = passo > 0, ganhasAntes = idsGanhas(C, E.estado());
  const F = abrirFoco(raiz, { fechar: `#/mundo/${mundo.numero}` });
  const G = guia(limpar, rico), dizer = G.dizer, reagir = G.reagir;
  const palavras = mi.termos?.length ? h('details', { class: 'palavras' }, h('summary', {}, t('termos')), h('dl', {}, mi.termos.map(x => h('div', {}, h('dt', {}, tx(x.t)), h('dd', {}, rico(x.d, 'span')))))) : null;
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
    F.pedirConfirmacao(p !== 'abertura');
    if (palavras) palavras.open = p === 'abertura' && matchMedia('(min-width: 701px)').matches;
    if (p === 'abertura') abertura(); else if (p === 'transf') exercicio(mi.transf, true); else if (p === 'regra') regra(); else exercicio(mi.etapas[p], false, p);
  }

  function abertura() {
    limpar(F.corpo).append(h('div', { class: 'cena-topo' }, celula(mundo.numero)), kicker(L(`missão ${mundo.missoes.indexOf(id) + 1}`, `mission ${mundo.missoes.indexOf(id) + 1}`)), h('h1', { tabindex: '-1' }, tx(mi.titulo)),
      fala(mi.quem, rico(mi.abertura)), mi.aparte ? fala(mi.aparte.quem, rico(mi.aparte.texto)) : null,
      h('section', { class: 'ideia' }, h('h2', {}, t('ideia')), ricoBlocos(mi.ideia)), SIMULADO.has(mundo.numero) ? avisoSimulado() : null);
    dizer(retomou ? t('retomando') : L('Leia o caso com calma. Quando quiser, comece.', 'Read the case at your own pace. Start when you like.')); reagir('aponta');
    limpar(F.botoes).append(botao(t('comecarMissao'), 'laranja', () => ir(1)));
    focarTitulo();
  }

  function exercicio(ex, transf, indice) {
    const x = montarExercicio(ex), lab = ex.tipo === 'lab';
    const retorno = h('div', { class: 'retorno', hidden: true, tabindex: '0' }); // a folha pode rolar: alcançável pelo teclado
    let pista = 0, demo = false, resolvido = false, certeza = null;
    const n = ex.pistas.length;
    const certezaEl = lab ? null : h('fieldset', { class: 'certeza', hidden: true }, h('legend', {}, t('certeza')),
      [1, 2, 3].map(k => { const i = `cz-${k}`; return h('label', { for: i, class: 'cz' }, h('input', { type: 'radio', name: 'certeza', id: i, value: String(k), class: 'visualmente-oculto', onchange: () => { certeza = k; } }), h('span', {}, t(`certeza${k}`))); }));
    limpar(F.corpo).append(kicker(transf ? t('casoNovo') : null), rico(ex.enunciado, 'h1', { tabindex: '-1' }), transf ? h('p', { class: 'sub' }, t('casoNovoTx')) : null,
      ex.apoio ? rico(ex.apoio, 'p', { class: 'apoio' }) : null, (ex.contexto || []).map(contexto), x.el,
      certezaEl, retorno);
    // a pergunta de certeza só aparece depois que a pessoa mexe na resposta (uma coisa de cada vez)
    if (certezaEl) ['change', 'input', 'click'].forEach(e => x.el.addEventListener(e, () => { if (!resolvido && certezaEl.hidden) { certezaEl.hidden = false; requestAnimationFrame(() => mostrar(certezaEl)); } }));
    reagir(lab || ex.tipo === 'numero' ? 'pensa' : null);
    dizer(transf ? L('Situação nova, mesma ideia. Você consegue.', 'New situation, same idea. You can do it.') : lab ? falaLab(ex, mundo.numero)
      : ex.tipo === 'numero' ? L('Estime primeiro, calcule depois. Papel e calculadora valem.', 'Estimate first, then calculate. Paper and calculator are fine.') : L('Sem pressa. Dá para tentar de novo.', 'No rush. You can try again.'));

    const rotDica = () => (pista < n ? t('dicaN', { a: pista + 1, b: n }) : t('exemplo'));
    const dica = k => h('div', { class: 'retorno-dica' }, h('b', {}, L(`Dica ${k + 1}: `, `Hint ${k + 1}: `)), rico(ex.pistas[k], 'span'));
    const caixaDicas = h('div', { class: 'dicas', role: 'status' }); retorno.before(caixaDicas);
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
        E.registrarEtapa(id, indice, { pista, demo, transf });
        if (primeira) { const g = (transf ? XP_TRANSF : XP_ETAPA) / (demo ? 2 : 1); xpGanho += g; E.ganharXp(g); if (transf) xpParte.transf += g; else { xpParte.etapas += g; xpParte.nEtapas++; } if (demo) xpParte.meia = true; }
        retorno.className = 'retorno ok';
        limpar(retorno).append(h('p', { class: 'retorno-tit' }, t('certo')), certeza === 3 ? h('p', { class: 'calibra' }, t('calibrou')) : null, ex.explica ? ricoBlocos(ex.explica) : r.porque ? rico(r.porque) : null);
        dizer(FALAS_OK[((Number(indice) || 0) + (transf ? 2 : 0)) % 3]()); reagir('feliz'); som.certo();
        limpar(F.botoes).append(botao(t('seguir'), 'laranja', () => ir(passo + 1)));
        F.botoes.querySelector('button').focus({ preventScroll: true });
      } else {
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
    const d = dominio(C, id), novas = novasDesde(C, E.estado(), ganhasAntes);
    const prox = C.ordem[C.ordem.indexOf(id) + 1], feitas = mundo.missoes.filter(m => E.estado().missoes[m]?.concluida).length;
    const pronto = feitas === mundo.missoes.length, falta = mundo.missoes.length - feitas;
    F.progresso(1, { atual: total, total, fim: true, concluido: pronto ? L('Mundo concluído', 'World complete') : L('Missão concluída', 'Mission complete') });
    limpar(F.corpo).append(h('div', { class: `fim${pronto ? ' fim-mundo' : ''}` },
      cenaFim(mundo.numero, feitas, mundo.missoes.length, pronto),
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
