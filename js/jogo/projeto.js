// Honeybee.auto: projeto final, "A operação da colmeia, antes e depois". Escolhe-se uma operação da Cooperativa Melia (pedidos, planilhas ou fornecedores)
// e entrega-se o fluxo em nove passos sem dica: mapa de antes e depois, fluxo testado contra falhas, controles, benefício e explicação.
// No fim, o parecer por dimensão da rubrica e um relatório curto para baixar ou imprimir. Aprovado, entra em missoes['projeto-final'] = { concluida, nota }.
import { t, tx, L } from './i18n.js';
import { h, rico, fala, anunciar, limpar, rodape, mundo, enunciado } from './ui.js';
import * as E from './estado.js';
import { abrirFoco } from './foco.js';
import { contexto, montarExercicio } from './exercicios.js';
import { num, minutos, horas } from './bancada.js';
import { TIPO, NOME_ESTADO } from './favos.js';
import { MODELOS } from './fluxos.js';
import { guia } from './mascote.js';
import { som } from './sons.js';
import { ev } from './metricas.js';
import { totalFeitas, proximaMissao } from './progresso.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';

const DIM = P => Object.fromEntries(Object.entries(P.dimensoes || {}).map(([k, v]) => [k, tx(v)]));
const prova = d => (d.lab?.tipo === 'lab' ? 'bancada' : d.lab ? 'conta' : null);
const marca = d => (prova(d) ? h('small', {}, prova(d) === 'bancada' ? L('bancada', 'bench') : L('conta', 'sum')) : null);

export function telaProjeto(C, raiz) {
  const P = C.projeto, N = P.passos;
  if (totalFeitas(C) < C.ordem.length) { fechado(C, raiz); return; }
  const F = abrirFoco(raiz, { rotuloFechar: L('Fechar o projeto', 'Close the project') });
  const G = guia(limpar, rico), dizer = G.dizer; F.lado.append(G.el);
  const escolhas = [], antes = idsGanhas(C, E.estado()); let i = -1, com = P.comunidades[0], D9 = com.decisoes, rodada = 1, modo = 'abertura';
  // cada passo registrado fica no progresso (vai para a conta); sair ou recarregar volta do mesmo passo
  // false: outro aparelho (ou aba) já está mais adiante; nada é gravado e esta tela adota o estado de lá
  const guardar = () => E.salvarProjeto({ rodada, com: com.id, i, escolhas: escolhas.map(e => (e && typeof e === 'object' ? { ok: !!e.ok, v: e.v ?? null } : e ?? null)) });
  function retomar() {
    const R = E.rascunhoProjeto(), c = R && P.comunidades.find(x => x.id === R.com);
    if (!c || !Number.isInteger(R.i) || R.i < 0 || R.i >= N || !Array.isArray(R.escolhas)) return false;
    const ds = c.decisoes, lidas = [];
    for (let k = 0; k < R.i; k++) {
      const e = R.escolhas[k], d = ds[k];
      if (!d) return false;
      if (d.lab) {
        if (!e || typeof e !== 'object') return false;
        let o; try { o = d.lab.tipo === 'lab' && e.v ? MODELOS[d.lab.modelo](d.lab.cenario, e.v) : undefined; } catch { return false; }
        lidas[k] = { ok: !!e.ok, v: e.v ?? undefined, o };
      } else {
        if (!Number.isInteger(e) || !d.opcoes[e]) return false;
        lidas[k] = e;
      }
    }
    com = c; D9 = ds; escolhas.length = 0; escolhas.push(...lidas); i = R.i; rodada = R.rodada;
    return true;
  }
  // Faixa de aviso no topo do passo (uma só por vez). Nunca troca a tela sozinha: o botão leva quando a pessoa quiser.
  const avisar = (msg, botao) => {
    F.corpo.querySelector('.pf-aviso')?.remove();
    const faixa = h('p', { class: 'aviso-faixa novo pf-aviso', role: 'status' }, msg, botao ? ' ' : null, botao ? h('button', { type: 'button', class: 'btn mini branco', onclick: botao[1] }, botao[0]) : null);
    F.corpo.prepend(faixa); anunciar(msg);
  };
  const MSG = {
    avancou: n => L(`Este projeto avançou em outro aparelho ou aba, até o passo ${n}.`, `This project moved ahead on another device or tab, up to step ${n}.`),
    continua: n => L(`Este projeto avançou em outro aparelho ou aba. Você continua do passo ${n}.`, `This project moved ahead on another device or tab. You continue from step ${n}.`),
    entregue: () => L('Este projeto já foi entregue em outro aparelho ou aba. Se quiser, comece de novo.', 'This project was already delivered on another device or tab. You can start again if you like.'),
    trocado: (op, n) => L(`O rascunho foi trocado em outro aparelho ou aba: agora a operação é “${op}”, no passo ${n}.`, `The draft was replaced on another device or tab: the operation is now “${op}”, at step ${n}.`),
    descartado: () => L('O rascunho foi descartado em outro aparelho ou aba, para recomeçar com outra operação.', 'The draft was discarded on another device or tab, to start again with another operation.'),
  };
  // Este aparelho ficou para trás (ou a pessoa pediu para ir): segue do estado mais avançado e avisa, sem travar a tela
  function adotar() {
    const r = E.rascunhoAtual(), rodadaAntes = modo === 'passo' ? rodada : null;
    if (retomar()) { passo(); avisar(rodadaAntes != null && rodada > rodadaAntes ? MSG.trocado(tx(com.nome), i + 1) : MSG.continua(i + 1)); return; }
    escolhas.length = 0; i = -1; abertura();
    if (r?.fim) avisar(MSG.entregue()); else if (r) avisar(MSG.descartado());
  }
  // Progresso que chega da conta ou de outra aba enquanto o projeto está aberto: a tela em uso não pula (o que a pessoa
  // está marcando fica); aparece a faixa com o botão "Ir para o passo N". Registrar um passo vencido também leva para lá.
  const deFora = () => {
    if (!F.corpo.isConnected) { document.removeEventListener('progresso-de-fora', deFora); return; }
    if (modo === 'parecer') return;
    const r = E.rascunhoAtual(); if (!r) return;
    const aqui = modo === 'passo' ? { rodada, i, em: Infinity } : null; // só o que está mais adiante, nunca o mesmo passo
    if (E.compararRascunhos(r, aqui) <= 0) return;
    const R = E.rascunhoProjeto(), retomavel = R && P.comunidades.some(c => c.id === R.com);
    const nome = retomavel && tx(P.comunidades.find(c => c.id === R.com).nome);
    if (retomavel && modo === 'passo' && R.rodada > rodada) avisar(MSG.trocado(nome, R.i + 1), [L(`Ir para o passo ${R.i + 1}`, `Go to step ${R.i + 1}`), adotar]);
    else if (retomavel) avisar(MSG.avancou(R.i + 1), [L(`Ir para o passo ${R.i + 1}`, `Go to step ${R.i + 1}`), adotar]);
    else if (modo === 'passo') avisar(r.fim ? MSG.entregue() : MSG.descartado(), [L('Ver a abertura do projeto', 'See the project opening'), adotar]);
  };
  // "Trocar de operação": confirma num diálogo, descarta o rascunho e abre uma rodada nova na abertura
  function trocar() {
    const fechar = () => { dlg.close(); dlg.remove(); };
    const dlg = h('dialog', { class: 'sair-dialogo', 'aria-labelledby': 'pf-troca-t' },
      h('h2', { id: 'pf-troca-t' }, L('Trocar de operação?', 'Switch operation?')),
      h('p', {}, i > 0
        ? L(`O rascunho atual, com ${i === 1 ? '1 passo registrado' : `${i} passos registrados`} em “${tx(com.nome)}”, será descartado. O projeto recomeça do passo 1 com a operação que você escolher.`, `The current draft, with ${i === 1 ? '1 recorded step' : `${i} recorded steps`} for “${tx(com.nome)}”, will be discarded. The project starts again from step 1 with the operation you choose.`)
        : L(`O rascunho atual, em “${tx(com.nome)}”, será descartado. O projeto recomeça do passo 1 com a operação que você escolher.`, `The current draft, for “${tx(com.nome)}”, will be discarded. The project starts again from step 1 with the operation you choose.`)),
      h('div', { class: 'sair-botoes' },
        h('button', { type: 'button', class: 'btn laranja', onclick: () => {
          fechar();
          if (!E.descartarProjeto(rodada)) { adotar(); return; }
          escolhas.length = 0; i = -1; F.pedirConfirmacao(false); abertura();
          avisar(L('Rascunho descartado. Escolha a operação e comece de novo.', 'Draft discarded. Choose the operation and start again.'));
        } }, L('Descartar e trocar', 'Discard and switch')),
        h('button', { type: 'button', class: 'btn branco', onclick: () => { fechar(); F.corpo.querySelector('.pf-trocar button')?.focus(); } }, L('Continuar este rascunho', 'Keep this draft'))));
    dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); F.corpo.querySelector('.pf-trocar button')?.focus(); });
    document.body.append(dlg); dlg.showModal();
  }
  document.addEventListener('progresso-de-fora', deFora);
  const foco = () => { F.corpo.querySelector('h1').focus({ preventScroll: true }); scrollTo({ top: 0 }); };
  function abertura() {
    modo = 'abertura';
    F.progresso(0, { atual: 0, total: N });
    const ops = h('fieldset', { class: 'comunidades' }, h('legend', {}, L('Escolha a operação que vai receber o fluxo', 'Choose the operation that gets the flow')), P.comunidades.map((c, k) => { const r = h('input', { type: 'radio', name: 'com', id: `com-${k}`, class: 'visualmente-oculto', onchange: () => { com = c; D9 = c.decisoes; } }); r.checked = c === com; return h('label', { for: `com-${k}`, class: 'comu' }, r, h('span', {}, h('img', { src: `img/com-${c.id}.svg`, alt: '', width: 340, height: 204 }), h('b', {}, tx(c.nome)), h('small', {}, tx(c.desc)))); }));
    limpar(F.corpo).append(h('p', { class: 'kicker' }, t('projeto')), h('h1', { tabindex: '-1' }, tx(P.titulo)), fala('neide', rico(P.cenario)), ops,
      h('section', { class: 'ideia' }, h('h2', {}, L('Como funciona', 'How it works')), rico(P.como), h('ol', { class: 'pf-passos' }, D9.map(d => h('li', {}, tx(d.tema), marca(d))))));
    dizer(L('Agora quem desenha o fluxo é você. Eu fico olhando.', 'Now you design the flow. I\'ll watch.')); G.reagir('feliz');
    limpar(F.botoes).append(h('button', { type: 'button', class: 'btn laranja', onclick: () => { rodada = E.novaRodadaProjeto(); i = 0; escolhas.length = 0; if (!guardar()) { adotar(); return; } passo(); } }, L('Começar o projeto', 'Start the project'))); foco();
  }
  function passo() {
    modo = 'passo';
    F.progresso(i / N, { atual: i + 1, total: N }); F.pedirConfirmacao(true); G.reagir(null);
    const d = D9[i], x = montarExercicio(d.lab || { tipo: 'escolha', enunciado: d.enunciado, opcoes: d.opcoes });
    const aviso = h('p', { class: 'retorno aviso', hidden: true, role: 'status' });
    limpar(F.corpo).append(h('p', { class: 'kicker' }, `${tx(com.nome)} · ${tx(d.tema)}`), ...enunciado(d.enunciado), (d.contexto || d.lab?.contexto || []).map(contexto), x.el, aviso,
      h('p', { class: 'pf-trocar' }, h('button', { type: 'button', class: 'btn mini branco', onclick: trocar }, L('Trocar de operação', 'Switch operation'))));
    dizer(prova(d) === 'bancada' ? L('Quando as metas estiverem marcadas, registre.', 'When the goals are ticked, record it.') : prova(d) ? L('Confira a unidade antes de registrar.', 'Check the unit before recording.') : L('Pense em quem vai manter esse fluxo quando você sair de férias.', 'Think of who will maintain this flow when you go on holiday.'));
    limpar(F.botoes).append(x.recomecar || null, h('button', { type: 'button', class: 'btn laranja', onclick: () => {
      const r = x.conferir();
      if (r.vazio) { aviso.hidden = false; aviso.textContent = r.vazio; return; }
      escolhas[i] = d.lab ? { ok: !!r.ok, v: x.valores?.(), o: x.saida?.() } : +F.corpo.querySelector('.fichas input[type=radio]:checked').value;
      i++;
      if (i < N) { if (!guardar()) { adotar(); return; } passo(); } else parecer();
    } }, L('Registrar', 'Record'))); foco();
  }
  function relatorio() {
    const lab = m => { const k = D9.findIndex((d, j) => d.lab?.modelo === m && escolhas[j]?.o); return k < 0 ? null : { ...escolhas[k], c: D9[k].lab.cenario }; };
    const fluxos = D9.map((d, k) => [d, k]).filter(([d, k]) => d.lab?.modelo === 'fluxo' && escolhas[k]?.o).map(([d, k]) => ({ ...escolhas[k], c: d.lab.cenario, tema: tx(d.tema) }));
    const P1 = lab('processo'), R = lab('roi'), T = TIPO(), N = NOME_ESTADO();
    const cabMapa = [L('Etapa', 'Step'), L('Tipo', 'Type'), L('Antes', 'Before'), L('Depois', 'After')];
    const mapa = P1 ? P1.o.linhas.map(l => [tx(l.nome), T[l.tipo], minutos(l.min), !l.fica ? L('cortada', 'removed') : l.auto ? `${minutos(l.custa)} (${L('automatizada', 'automated')})` : minutos(l.custa)]) : [];
    const testes = fluxos.map(f => `${f.tema}: ${Object.entries(f.o.estados.reduce((a, s) => ({ ...a, [s]: (a[s] || 0) + 1 }), {})).map(([s, k]) => `${k} ${N[s]}`).join(', ')}; ${L('falhas silenciosas', 'silent failures')}: ${f.o.silenciosos}.`);
    const prem = [P1 ? L(`Mapa: de ${minutos(P1.o.antes)} para ${minutos(P1.o.min)} por semana (${minutos(P1.o.economia)} poupados).`, `Map: from ${minutos(P1.o.antes)} to ${minutos(P1.o.min)} a week (${minutos(P1.o.economia)} saved).`) : null,
      ...testes,
      fluxos.some(f => f.o.rastreavel) ? L('Controles: conta só com os escopos que usa, token no cofre, registro de cada execução, dono e substituto com nome.', 'Controls: an account with only the scopes it uses, token in the vault, every run logged, a named owner and backup.') : null,
      R ? L(`Benefício: ${R.o.linhas.filter(x => x.sim).map(x => tx(x.nome)).join(', ')}. Poupa ${horas(R.o.horasMes)} por mês, ${horas(R.o.manter)} de manutenção, payback de ${Number.isFinite(R.o.payback) ? num(R.o.payback, 1) : '∞'} meses e saldo de ${horas(R.o.saldo)} em ${R.o.meses} meses.`, `Benefit: ${R.o.linhas.filter(x => x.sim).map(x => tx(x.nome)).join(', ')}. Saves ${horas(R.o.horasMes)} a month, ${horas(R.o.manter)} of upkeep, payback in ${Number.isFinite(R.o.payback) ? num(R.o.payback, 1) : '∞'} months and a balance of ${horas(R.o.saldo)} over ${R.o.meses} months.`) : null,
      L('Simulação de estudo: nenhum serviço real foi conectado.', 'Study simulation: no real service was connected.')].filter(Boolean);
    const explica = D9.map((d, j) => [d, j]).filter(([d]) => d.dimensao === 'explicacao').map(([d, j]) => tx(d.opcoes[escolhas[j]].texto));
    const txt = h('textarea', { id: 'pf-tx', rows: '4', maxlength: '900' });
    const nome = h('p', { class: 'ft-fala' }); txt.addEventListener('input', () => { nome.textContent = txt.value; });
    const baixar = () => { const l = [`# ${tx(P.titulo)}: ${tx(com.nome)}`, '', `## ${L('Mapa de antes e depois', 'Before-and-after map')}`, '', `| ${cabMapa.join(' | ')} |`, `|${cabMapa.map(() => '---').join('|')}|`, ...mapa.map(d => `| ${d.join(' | ')} |`), '', `## ${L('Resumo', 'Summary')}`, ...prem.map(x => `- ${x}`), '', `## ${L('Para a cooperativa', 'For the co-op')}`, ...explica.map(x => `- ${x.replace(/\*/g, '')}`), '', txt.value.trim()];
      const u = URL.createObjectURL(new Blob([l.join('\n')], { type: 'text/markdown;charset=utf-8' })), a = h('a', { href: u, download: L('fluxo-da-colmeia.md', 'hive-flow.md') }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
    return [h('section', { class: 'folha-plano' }, h('p', { class: 'ft-tit' }, `${tx(P.titulo)}: ${tx(com.nome)}`), mapa.length ? h('div', { class: 'tab-rolagem', tabindex: '0', role: 'region', 'aria-label': L('Mapa de antes e depois', 'Before-and-after map') }, h('table', { class: 'tab-papel tab-mapa' }, h('thead', {}, h('tr', {}, cabMapa.map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, mapa.map(d => h('tr', {}, d.map((x, j) => h(j ? 'td' : 'th', j ? { 'data-r': cabMapa[j] } : { scope: 'row' }, x))))))) : null,
      h('h2', {}, L('Resumo', 'Summary')), h('ul', {}, prem.map(x => h('li', {}, x))), h('h2', {}, L('Para a cooperativa', 'For the co-op')), explica.map(x => rico(String(tx(x)).replace(/(^|\s)(\S{1,3}) (?=\S)/g, '$1$2\u00a0'), 'p', { class: 'citacao' })), nome),
    h('div', { class: 'pf-escreve' }, h('label', { for: 'pf-tx' }, L('Explique o fluxo com as suas palavras (opcional, só entra no relatório):', 'Explain the flow in your own words (optional, only goes into the report):')), txt, h('div', { class: 'acoes' }, h('button', { type: 'button', class: 'btn amarelo', onclick: baixar }, L('Baixar relatório', 'Download report')), h('button', { type: 'button', class: 'btn branco', onclick: () => print() }, L('Imprimir', 'Print'))))];
  }
  function parecer() {
    F.progresso(1, { atual: N, total: N, fim: true, concluido: L('Fluxo entregue', 'Flow delivered') }); F.pedirConfirmacao(false);
    modo = 'parecer';
    E.salvarProjeto(null, rodada); // entregue: o rascunho acaba (o parecer fica na tela; refazer começa do zero)
    const max = d => d.pontos || Math.max(...d.opcoes.map(o => o.pontos)), pts = (d, k) => (d.lab ? (escolhas[k].ok ? d.pontos : 0) : d.opcoes[escolhas[k]].pontos);
    const nota = D9.reduce((s, d, k) => s + pts(d, k), 0), essenciais = D9.every((d, k) => !d.essencial || pts(d, k) === max(d)), ok = nota >= P.minimo && essenciais;
    ev('resposta', { licao: 'projeto-final', acertou: ok, detalhe: `nota ${nota}` });
    if (ok) { const m = E.missao('projeto-final'); m.nota = Math.max(m.nota || 0, nota); E.concluirMissao('projeto-final'); E.registrarAtividade(); E.salvar(); som.fim(); }
    G.reagir(ok ? 'feliz' : 'preocupa');
    const novas = novasDesde(C, E.estado(), antes), D = DIM(P);
    limpar(F.corpo).append(h('p', { class: 'kicker' }, `${t('projeto')} · ${tx(com.nome)}`), h('h1', { tabindex: '-1' }, ok ? L('O mel corre: fluxo entregue!', 'The honey runs: flow delivered!') : L('Quase: o fluxo volta para a bancada', 'Almost: the flow goes back to the bench')),
      h('p', { class: 'fim-xp' }, L(`Nota: ${nota} de 100 (mínimo ${P.minimo})`, `Score: ${nota} out of 100 (minimum ${P.minimo})`)),
      essenciais ? null : fala('jade', h('p', {}, L('Um passo essencial não passou. Testes de falha, controles e quem decide não se compensam com outros acertos: refaça os marcados abaixo.', 'An essential step didn\'t pass. Failure tests, controls and who decides aren\'t offset by other right answers: redo the ones marked below.'))), avisoNovas(novas),
      h('p', { class: 'rubrica-tit' }, L('A nota é a soma dos 9 passos, juntados em 5 partes:', 'The score is the sum of the 9 steps, grouped into 5 parts:')),
      h('ul', { class: 'rubrica' }, Object.keys(D).map(dim => { const ds = D9.map((d, k) => [d, k]).filter(([d]) => d.dimensao === dim); return h('li', {}, h('span', {}, D[dim]), h('b', {}, `${ds.reduce((s, [d, k]) => s + pts(d, k), 0)}/${ds.reduce((s, [d]) => s + max(d), 0)}`), h('small', {}, ds.length > 1 ? L(`passos ${ds.map(([, k]) => k + 1).join(' + ')}`, `steps ${ds.map(([, k]) => k + 1).join(' + ')}`) : L(`passo ${ds[0][1] + 1}`, `step ${ds[0][1] + 1}`))); })),
      ok ? relatorio() : null,
      h('ol', { class: 'parecer' }, D9.map((d, k) => { const p = pts(d, k), m = max(d); return h('li', { class: p === m ? 'cheio' : 'parcial' }, h('p', { class: 'par-tit' }, h('b', {}, h('span', { class: 'par-n' }, L(`Passo ${k + 1}`, `Step ${k + 1}`)), tx(d.tema), d.essencial ? h('small', {}, L(' (essencial)', ' (essential)')) : null), h('span', {}, `${p === m ? '✓ ' : '✕ '}${p}/${m}`), h('small', { class: 'par-dim' }, D[d.dimensao])), rico(d.lab ? (p === m ? d.porque_ok : d.porque_nao) : d.opcoes[escolhas[k]].porque)); })));
    dizer(ok ? L('Dona Neide, Gui e Jade aprovaram. Que tal brincar com as peças na bancada livre?', 'Dona Neide, Gui and Jade approve. How about playing with the pieces on the open bench?') : L('Leia o parecer de cada passo e tente de novo. Vale a melhor nota.', 'Read the verdict on each step and try again. Your best score counts.'));
    limpar(F.botoes).append(h('button', { type: 'button', class: 'btn branco', onclick: () => { escolhas.length = 0; abertura(); } }, L('Refazer', 'Redo')), ok ? h('a', { class: 'btn laranja', href: '#/certificado' }, t('certificado')) : null);
    foco(); anunciar(F.corpo.querySelector('h1').textContent);
  }
  if (retomar()) passo(); else abertura();
}

function fechado(C, raiz) {
  const P = C.projeto, falta = C.ordem.length - totalFeitas(C), prox = proximaMissao(C);
  limpar(raiz).append(h('div', { class: 'pagina' }, h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')), h('section', { class: 'papel' }, h('div', { class: 'cena-topo' }, h('img', { class: 'mundo-cel aberto', src: 'img/projeto.svg', alt: '', width: 120, height: 120 })), h('p', { class: 'kicker' }, t('projeto')), h('h1', { tabindex: '-1' }, tx(P.titulo)),
    h('p', { class: 'lead' }, L(`Abre quando as ${C.ordem.length} missões estiverem prontas. ${falta === 1 ? 'Falta 1' : `Faltam ${falta}`}.`, `Opens when all ${C.ordem.length} missions are done. ${falta} to go.`)), fala('neide', rico(P.cenario)),
    h('ol', { class: 'pf-passos' }, P.comunidades[0].decisoes.map(d => h('li', {}, tx(d.tema), marca(d)))),
    prox ? h('div', { class: 'pf-prox' }, h('p', { class: 'pf-prox-tx' }, h('span', { class: 'rotulo' }, L('próxima missão', 'next mission')), h('b', {}, tx(C.missoes[prox].titulo))), h('a', { class: 'btn laranja', href: `#/missao/${prox}` }, L('Continuar a jornada', 'Continue the journey'))) : null), rodape()));
  raiz.querySelector('h1').focus();
}
