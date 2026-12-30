// Honeybee.auto: os tipos de exercício. Cada um monta a sua área e sabe conferir a própria resposta.
//   escolha     uma opção certa entre três ou quatro (rádio nativo, com o porquê de cada opção)
//   multipla    marcar todas as opções que valem (caixas de marcar)
//   classificar pôr cada item num grupo (um grupo de rádios por item)
//   ordenar     pôr em ordem com Subir e Descer (etapas de um processo)
//   lab         a bancada de contas (js/jogo/bancada.js), com metas
//   numero      calcular um valor
// Contextos (antes das opções): recibos, tabela, nota, ficha e fluxo.
import { t, tx, L, getLang } from './i18n.js';
import { leituras, confere } from './numeros.js';
import { ordemNaTela, chaveDe } from './ordem.js';
import { h, s, rico, numeroBR } from './ui.js';

// nome do grupo em caixa baixa e sem parêntese: “Projeto (temporário, resultado único)” vira “Projeto: temporário, resultado único”
const nomeGrupo = c => tx(c.nome).replace(/^(.+?)\s*\((.+)\)\s*$/, '$1: $2');
const curtoGrupo = c => tx(c.nome).replace(/\s*[(:].*$/, '');
import { bancada } from './bancada.js';

let serie = 0;
const seta = d => s('svg', { viewBox: '-8 -8 16 16', 'aria-hidden': 'true', focusable: 'false' }, s('path', { d: d < 0 ? 'M-6 3L0 -4 6 3' : 'M-6 -3L0 4 6 -3', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2 }));
const novoId = p => `${p}-${++serie}`;

// ---------- contextos ----------
export function contexto(c) {
  if (c.tipo === 'recibos') return h('div', { class: 'recibos' }, c.itens.map(r => h('div', { class: 'recibo' }, h('b', {}, tx(r.rot)), h('span', {}, tx(r.val)))));
  if (c.tipo === 'tabela') return tabela(c.colunas, c.linhas, c.legenda);
  if (c.tipo === 'nota') return h('div', { class: 'nota-papel' }, c.titulo ? h('p', { class: 'nota-tit' }, tx(c.titulo)) : null, rico(c.texto));
  if (c.tipo === 'ficha') return h('dl', { class: 'ficha-cat' }, c.titulo ? h('p', { class: 'nota-tit' }, tx(c.titulo)) : null,
    c.linhas.map(([k, v]) => h('div', {}, h('dt', {}, tx(k)), h('dd', {}, tx(v)))));
  if (c.tipo === 'fluxo') return fluxo(c);
  return null;
}

function tabela(colunas, linhas, legenda, marcar) {
  return h('div', { class: 'tab-rolagem', tabindex: '0', role: 'region', 'aria-label': tx(legenda) || L('Tabela', 'Table') },
    h('table', { class: 'tab-papel' },
      legenda ? h('caption', {}, tx(legenda)) : null,
      h('thead', {}, h('tr', {}, colunas.map(c => h('th', { scope: 'col' }, tx(c))))),
      h('tbody', {}, linhas.map((l, i) => {
        const tr = h('tr', {}, l.map(v => v === '' || v == null
          ? h('td', { class: 'vazio' }, h('span', { 'aria-hidden': 'true' }, '·'), h('span', { class: 'visualmente-oculto' }, L('vazio', 'empty')))
          : h('td', { class: typeof v === 'number' ? 'num' : null }, typeof v === 'number' ? numeroBR(v) : tx(v))));
        if (marcar) marcar(tr, i);
        return tr;
      }))));
}

// Linhagem desenhada como papel preso: colunas de caixas ligadas da esquerda para a direita
function fluxo(c) {
  return h('figure', { class: 'fluxo' },
    h('ol', { class: 'fluxo-cols' }, c.colunas.map(col => h('li', {}, h('ul', {}, col.map(n => h('li', { class: `no${n.destaque ? ' destaque' : ''}` }, tx(n.t))))))),
    c.legenda ? h('figcaption', {}, tx(c.legenda)) : null);
}

// ---------- fichas (rádio e caixa) ----------
// A pergunta é um nó de decisão do fluxograma: o losango "?" solta um ramo para cada opção (A, B, C); a opção é um terminal
// com pontas de hexágono. O ramo da escolhida fica cheio; os outros, tracejados. Depois do acerto, cada opção errada mostra
// "por que não" logo abaixo dela.
const losango = (multi) => s('svg', { viewBox: '-24 -24 48 48', 'aria-hidden': 'true', focusable: 'false' }, s('path', { d: 'M0 -21L21 0 0 21-21 0Z', class: 'lz' }), s('text', { x: 0, y: 6, 'text-anchor': 'middle', class: 'lz-q' }, multi ? '✓' : '?'));
function fichas(tipo, opcoes, nome, rotulo) {
  const lista = h('div', { class: 'fichas', role: tipo === 'radio' ? 'radiogroup' : 'group', 'aria-label': rotulo });
  // inputs[i] é a opção i do conteúdo (value = i); na tela elas aparecem na ordem de ordemNaTela, com as letras A, B, C da tela
  const inputs = [], tela = ordemNaTela(chaveDe(opcoes), opcoes.length);
  tela.forEach((i, pos) => {
    const id = novoId('op'), o = opcoes[i], letra = 'ABCDEFG'[pos];
    const inp = h('input', { type: tipo, id, name: nome, value: String(i), class: 'visualmente-oculto' });
    lista.append(h('div', { class: 'op' }, h('label', { class: `ficha ficha-${tipo}`, for: id, 'data-op': letra }, inp, h('span', { class: 'l', 'aria-hidden': 'true' }, letra), rico(o.texto, 'span', { class: 'ft' }), h('span', { class: 'marc' }))));
    inputs[i] = inp;
  });
  inputs.tela = tela.map(i => inputs[i]);
  const cena = h('div', { class: `fichas-cena ficha-${tipo}` }, h('div', { class: 'no-decisao', 'aria-hidden': 'true' }, losango(tipo !== 'radio'), h('span', { class: 'rotulo' }, tipo === 'radio' ? L('Decisão', 'Decision') : L('Decisão · várias saídas', 'Decision · several exits'))), lista);
  // a marcação só vira certa ou errada depois de verificar; mexeu de novo, volta a ser só marcada
  lista.addEventListener('change', () => limparVeredito(lista));
  return { lista, inputs, cena };
}
const fichaDe = inp => inp.closest('.ficha');
const VEREDITO = { certa: () => L('certo', 'right'), errada: () => L('não', 'no') };
function marcar(inp, v) { const f = fichaDe(inp); f.classList.add(v); f.closest('.op').classList.add(v); f.querySelector('.marc').textContent = VEREDITO[v](); }
function limparVeredito(lista) { lista.querySelectorAll('.ficha, .op').forEach(f => f.classList.remove('certa', 'errada')); lista.querySelectorAll('.marc').forEach(m => { m.textContent = ''; }); }
function porQueNao(inputs, opcoes) {
  inputs.forEach((x, i) => { const o = opcoes[i]; if (o.certa || !o.porque || x.checked) return; const op = x.closest('.op'); if (op.querySelector('.porque')) return; const pq = rico(o.porque, 'p', { class: 'porque' }); pq.prepend(h('span', { class: 'pq-rot' }, L('por que não', 'why not')), ' '); op.append(pq); });
}

// ---------- tipos ----------
const TIPOS = {
  escolha(ex) {
    const { lista, inputs, cena } = fichas('radio', ex.opcoes, novoId('esc'), tx(ex.enunciado).replace(/`|\*/g, ''));
    return {
      el: cena, focar: () => inputs.tela[0],
      conferir() {
        const i = inputs.findIndex(x => x.checked);
        if (i < 0) return { vazio: t('escolhaUma') };
        const o = ex.opcoes[i];
        limparVeredito(lista); marcar(inputs[i], o.certa ? 'certa' : 'errada');
        return { ok: !!o.certa, porque: o.porque, detalhe: `opcao ${'ABCDEFG'[i]}` }; // letra do conteúdo (a da tela muda)
      },
      travar() { inputs.forEach(x => { x.disabled = true; }); porQueNao(inputs, ex.opcoes); },
    };
  },
  multipla(ex) {
    const { lista, inputs, cena } = fichas('checkbox', ex.opcoes, novoId('mul'), tx(ex.enunciado).replace(/`|\*/g, ''));
    return {
      el: h('div', {}, h('p', { class: 'instrucao' }, L('Marque todas as que valem.', 'Mark every one that applies.')), cena), focar: () => inputs.tela[0],
      conferir() {
        const marc = inputs.map(x => x.checked);
        if (!marc.some(Boolean)) return { vazio: t('escolhaAlgo') };
        const faltam = ex.opcoes.filter((o, i) => o.certa && !marc[i]).length;
        const sobram = ex.opcoes.filter((o, i) => !o.certa && marc[i]).length;
        limparVeredito(lista);
        if (!faltam && !sobram) { inputs.forEach(x => { if (x.checked) marcar(x, 'certa'); }); return { ok: true }; }
        inputs.forEach((x, i) => { if (x.checked && !ex.opcoes[i].certa) marcar(x, 'errada'); });
        const msg = [faltam ? L(`Falta marcar ${faltam}.`, `${faltam} still unmarked.`) : '', sobram ? L(`${sobram} marcada${sobram > 1 ? 's' : ''} não vale${sobram > 1 ? 'm' : ''}.`, `${sobram} marked one${sobram > 1 ? 's don\'t' : ' doesn\'t'} apply.`) : ''].join(' ').trim();
        return { ok: false, quase: faltam + sobram === 1, msg, detalhe: `faltam ${faltam} sobram ${sobram}` };
      },
      travar() { inputs.forEach(x => { x.disabled = true; }); },
    };
  },
  classificar(ex) {
    const grupos = ex.itens.map((it, i) => {
      const nome = novoId('cl');
      const radios = ex.categorias.map(c => {
        const id = novoId('cat');
        const r = h('input', { type: 'radio', name: nome, id, value: c.id, class: 'visualmente-oculto' });
        return { r, lab: h('label', { class: 'gaveta-op', for: id }, r, h('span', {}, nomeGrupo(c))) };
      });
      const fs = h('fieldset', { class: 'item-cl' }, h('legend', {}, rico(it.texto, 'span')), h('div', { class: 'gavetas-op' }, radios.map(x => x.lab)));
      return { fs, radios, it };
    });
    return {
      // triagem: cada item corre por um fio até as células do favo (as categorias), com as células nomeadas no topo
      el: (() => { const el = h('div', { class: 'classificar' }, h('div', { class: 'cl-cab', 'aria-hidden': 'true' }, h('span', { class: 'rotulo' }, L('Etapa', 'Step')), ex.categorias.map(c => h('span', { class: 'cl-cel' }, nomeGrupo(c)))), grupos.map(g => g.fs)); el.style.setProperty('--n', ex.categorias.length); return el; })(), focar: () => grupos[0].radios[0].r,
      conferir() {
        const esc = grupos.map(g => g.radios.find(x => x.r.checked)?.r.value);
        if (esc.some(v => !v)) return { vazio: t('classifiqueTodos') };
        const erradas = grupos.filter((g, i) => esc[i] !== g.it.cat);
        // o item errado não fica só na cor: ganha o ✕ e o aviso escrito, e o retorno repete quais são
        grupos.forEach((g, i) => {
          const err = esc[i] !== g.it.cat;
          g.fs.classList.toggle('errado', err);
          g.fs.querySelector('.cl-aviso')?.remove();
          if (err) { const c = ex.categorias.find(k => k.id === esc[i]); g.fs.querySelector('legend').append(h('span', { class: 'cl-aviso' }, h('span', { 'aria-hidden': 'true' }, '✕ '), c ? L(`não é ${curtoGrupo(c).toLowerCase()}`, `not ${curtoGrupo(c).toLowerCase()}`) : L('classificação errada', 'wrong group'))); }
        });
        if (!erradas.length) return { ok: true };
        const nomes = erradas.map(g => `“${tx(g.it.texto).replace(/\*/g, '')}”`).join(erradas.length > 2 ? '; ' : L(' e ', ' and '));
        return { ok: false, quase: erradas.length === 1, msg: L(`${erradas.length > 1 ? `${erradas.length} itens estão com a classificação errada` : 'Um item está com a classificação errada'} (marcado${erradas.length > 1 ? 's' : ''} com ✕): ${nomes}.`, `${erradas.length > 1 ? `${erradas.length} items are` : 'One item is'} in the wrong group (marked with ✕): ${nomes}.`), detalhe: `erradas ${erradas.length}` };
      },
      travar() { grupos.forEach(g => { g.fs.classList.remove('errado'); g.fs.querySelector('.cl-aviso')?.remove(); g.radios.forEach(x => { x.r.disabled = true; }); }); },
    };
  },
  ordenar(ex) {
    // embaralha de um jeito fixo (sempre o mesmo para a mesma missão) e nunca deixa já na ordem certa
    const n = ex.itens.length;
    let semente = JSON.stringify(ex.itens).length + n * 7919;
    const sorte = () => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente / 2147483648; };
    const ordem = ex.itens.map((_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
    if (ordem.every((x, i) => x === i)) ordem.reverse();
    const lista = h('ol', { class: 'ordenar' });
    let travado = false;
    const pintar = (foco) => {
      lista.replaceChildren(...ordem.map((idx, pos) => {
        const cima = h('button', { type: 'button', class: 'ord-btn', disabled: pos === 0 || travado, 'aria-label': `${t('ordemCima')}: ${tx(ex.itens[idx])}`, onclick: () => mover(pos, -1) }, seta(-1));
        const baixo = h('button', { type: 'button', class: 'ord-btn', disabled: pos === n - 1 || travado, 'aria-label': `${t('ordemBaixo')}: ${tx(ex.itens[idx])}`, onclick: () => mover(pos, 1) }, seta(1));
        return h('li', { class: 'ord-item' }, h('span', { class: 'ord-n', 'aria-hidden': 'true' }, String(pos + 1)), rico(ex.itens[idx], 'span', { class: 'ft' }), h('span', { class: 'ord-acoes' }, cima, baixo));
      }));
      if (foco) {
        const [pos, dir] = foco;
        const alvo = lista.children[pos]?.querySelectorAll('button')[dir < 0 ? 0 : 1];
        (alvo && !alvo.disabled ? alvo : lista.children[pos]?.querySelector('button:not([disabled])'))?.focus();
      }
    };
    const mover = (pos, d) => {
      const novo = pos + d;
      [ordem[pos], ordem[novo]] = [ordem[novo], ordem[pos]];
      pintar([novo, d]);
      const vivo = document.getElementById('anuncio');
      if (vivo) vivo.textContent = `${tx(ex.itens[ordem[novo]])}: ${t('posicao', { a: novo + 1, b: n })}`;
    };
    pintar();
    return {
      el: h('div', {}, h('p', { class: 'instrucao' }, L('Use Subir e Descer até a ordem fazer sentido.', 'Use Up and Down until the order makes sense.')), lista),
      focar: () => lista.querySelector('button:not([disabled])'),
      conferir() {
        const fora = ordem.filter((x, i) => x !== i).length;
        if (!fora) return { ok: true };
        return { ok: false, quase: fora === 2, msg: L(`${fora} etapas fora do lugar.`, `${fora} steps out of place.`), detalhe: `fora ${fora}` };
      },
      travar() { travado = true; pintar(); },
    };
  },
  lab(ex) { return bancada(ex); },
  numero(ex) {
    const id = novoId('num');
    const inp = h('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'num-campo', placeholder: L('digite um número', 'type a number') });
    return {
      el: numFluxo(ex, h('p', { class: 'num-linha' }, h('label', { for: id }, tx(ex.rotulo) || L('Sua resposta', 'Your answer')), h('span', { class: 'num-caixa' }, inp, ex.unidade ? h('span', { class: 'num-un' }, tx(ex.unidade)) : null))),
      focar: () => inp,
      conferir() {
        // "1.249,25", "1,249.25", "R$ 1.249,25", "98,6 %": a mesma leitura da bancada (numeros.js); "1.249" vale como mil ou como decimal
        const vs = leituras(inp.value, getLang());
        if (!vs.length) return { vazio: t('digiteNumero') };
        const ok = confere(vs, ex);
        if (ok) return { ok: true };
        return { ok: false, porque: ex.dicaErro, detalhe: 'numero' };
      },
      travar() { inp.disabled = true; },
    };
  },
};

// A conta como fluxo de três células: os números do enunciado, um rascunho livre (não vale nota) e a resposta.
const UNID = '(?:%|min(?:utos?)?|h(?:oras?)?|dias?|days?|meses|m[eê]s|months?|semanas?|weeks?|segundos?|s|pedidos?|orders?|execuções|runs?|reais)';
function numerosDo(texto) {
  const limpo = String(texto || '').replace(/\*\*/g, '');
  const achou = limpo.match(new RegExp(`(?:R\\$\\s?)?\\d[\\d.,]*(?:\\s?${UNID}(?![\\p{L}]))?`, 'gu')) || [];
  return [...new Set(achou.map(x => x.trim().replace(/[.,]$/, '')))].slice(0, 8);
}
function numFluxo(ex, resposta) {
  const nums = numerosDo(tx(ex.enunciado));
  const rid = novoId('rasc');
  const cel = (n, titulo, ...corpo) => h('li', { class: `nf-cel nf-${n}` }, h('p', { class: 'nf-tit' }, h('span', { class: 'nf-n', 'aria-hidden': 'true' }, String(n)), titulo), ...corpo);
  return h('ol', { class: 'num-fluxo' },
    nums.length ? cel(1, L('Os números do caso', 'The numbers in the case'), h('ul', { class: 'nf-dados' }, nums.map(x => h('li', null, x)))) : null,
    cel(nums.length ? 2 : 1, h('label', { for: rid }, L('Rascunho', 'Scratch pad')), h('textarea', { id: rid, class: 'nf-rascunho', rows: '3', spellcheck: 'false', 'aria-describedby': rid + '-d' }), h('small', { id: rid + '-d' }, L('Só para você fazer a conta. Não vale nota e não fica guardado.', 'Just for working it out. Not graded and not saved.'))),
    cel(nums.length ? 3 : 2, L('A resposta', 'The answer'), resposta));
}

export function montarExercicio(ex) {
  const tipo = TIPOS[ex.tipo];
  if (!tipo) throw new Error(`tipo de exercício desconhecido: ${ex.tipo}`);
  return tipo(ex);
}

function limpar(el, ...k) { el.replaceChildren(...k.flat(Infinity).filter(x => x != null && x !== '').map(x => (x instanceof Node ? x : document.createTextNode(String(x))))); }
