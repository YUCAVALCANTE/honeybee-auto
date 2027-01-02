// Honeybee.auto: peças de tela (HTML e SVG sem innerHTML; o texto do conteúdo nunca vira HTML).
import '../separadores.js';
import { t, tx, L } from './i18n.js';

// sem palavra sozinha na última linha: as últimas palavras ficam presas (espaço não separável) até somar 10 letras (no máximo 15)
export const colar = x => {
  const p = String(x).split(' ');
  if (p.length < 4) return String(x);
  // texto curto (título): só as duas últimas palavras ficam juntas
  if (p.length < 6) { const k = p.length - 2; return p[k].length + p[k + 1].length < 14 ? `${p.slice(0, k).join(' ')} ${p[k]}\u00a0${p[k + 1]}` : String(x); }
  let k = p.length - 1, cauda = p[k].length;
  while (k > 1 && cauda < 10 && cauda + p[k - 1].length + 1 <= 15) { k--; cauda += p[k].length + 1; }
  return p.slice(0, k).join(' ') + ' ' + p.slice(k).join('\u00a0');
};
const TEXTO = new Set(['P', 'H1', 'H2', 'H3', 'LI', 'DD', 'DT', 'FIGCAPTION', 'B', 'SMALL', 'STRONG', 'LABEL']);
export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  // sobretítulos e rótulos: a linha nunca começa com o separador " · " (ele fica preso à palavra de antes)
  const sep = /(^| )(kicker|rotulo)( |$)/.test(el.className);
  const fs = filhos.flat(Infinity).filter(f => f != null && f !== false && f !== ''), ultimo = fs.length - 1, txt = TEXTO.has(el.tagName) && !el.classList.contains('livre');
  fs.forEach((f, i) => {
    if (f instanceof Node) { el.append(f); return; }
    // cada trecho entre os separadores fica inteiro numa linha; a quebra só acontece depois de um " · "
    let x = sep ? String(f).split(' · ').map(t => t.length <= 18 ? t.replace(/ /g, '\u00a0') : t).join('\u00a0· ') : String(f);
    if (txt && i === ultimo) x = colar(x);
    el.append(document.createTextNode(x));
  });
  return el;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...filhos) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (typeof v === 'function') el.addEventListener(k.slice(2), v); else if (v != null && v !== false) el.setAttribute(k, v === true ? '' : v);
  // sobretítulos e rótulos: a linha nunca começa com o separador " · " (ele fica preso à palavra de antes)
  const sep = /(^| )(kicker|rotulo)( |$)/.test(el.className);
  const fs = filhos.flat(Infinity).filter(f => f != null && f !== false && f !== ''), ultimo = fs.length - 1, txt = TEXTO.has(el.tagName) && !el.classList.contains('livre');
  fs.forEach((f, i) => {
    if (f instanceof Node) { el.append(f); return; }
    let x = sep ? String(f).replace(/ · /g, '\u00a0· ') : String(f);
    if (sep) { const k = x.lastIndexOf('\u00a0· '); if (k > 0 && x.length - k - 3 <= 14) x = x.slice(0, k) + '\u00a0·\u00a0' + x.slice(k + 3).replace(/ /g, '\u00a0'); }
    if (txt && i === ultimo) x = colar(x);
    el.append(document.createTextNode(x));
  });
  return el;
}

let vivo;
export function anunciar(msg) {
  vivo = vivo || document.getElementById('anuncio');
  if (!vivo) return;
  vivo.textContent = '';
  setTimeout(() => { vivo.textContent = msg; }, 50);
}

// Ação sem volta: o primeiro clique só pergunta e quem confirma é outro clique, separado.
// Duplo clique, toque duplo e tecla segurada contam como um clique só.
export function cliqueSeparado() {
  let ultimo = -1e9;
  return e => { const colado = e.detail > 1 || e.timeStamp - ultimo < 600; ultimo = e.timeStamp; return !colado; };
}

export const limpar = el => {
  el.replaceChildren();
  return { append: (...k) => { el.append(...k.flat(Infinity).filter(x => x != null && x !== false)); return el; } };
};

// Texto do conteúdo com **destaque**, *itálico* e `código` (nada de HTML vindo do JSON)
export function rico(o, tag = 'p', attrs = {}) {
  const el = h(tag, attrs);
  let grudar = null; // código seguido de pontuação: os dois ficam juntos, sem a vírgula órfã no começo da linha
  String(tx(o)).split(/(\*\*[^*]+\*\*|(?<![\w*])\*[^*\s][^*]*\*(?![\w*])|`[^`]+`)/).forEach(p => {
    if (grudar && p) {
      const m = p.match(/^[,.;:!?)\]]+/);
      if (m) { grudar.append(m[0]); grudar.classList.add('com-pont'); p = p.slice(m[0].length); }
    }
    grudar = null;
    if (/^\*\*[^*]+\*\*$/.test(p)) el.append(h('strong', {}, p.slice(2, -2)));
    else if (/^\*[^*\s][^*]*\*$/.test(p)) el.append(h('em', {}, p.slice(1, -1)));
    else if (/^`[^`]+`$/.test(p)) { grudar = h('span', { class: 'sem-quebra' }, h('code', {}, p.slice(1, -1))); el.append(grudar); }
    else if (p) el.append(semQuebra(p));
  });
  // sem palavra sozinha na última linha: a última palavra curta fica presa à anterior
  const fim = el.lastChild;
  if (fim?.nodeType === 3 && el.textContent.trim().split(/\s+/).length >= 4) fim.textContent = colar(fim.textContent.replace(/\s+$/, ''));
  return el;
}
// palavras curtas com hífen (e-mail, co-op, to-be) não quebram no hífen: o hífen vira o não separável
const semQuebra = x => x.replace(/(^|[\s(“"])(\p{L}{1,3})-(\p{L}+)/gu, '$1$2\u2011$3').replace(/(\p{L})-(\p{L}{1,3})(?![\p{L}-])/gu, '$1\u2011$2'); // e-mail, to-be; simplificá-lo

// Texto em blocos: linhas que começam com "- " viram uma lista; as outras, parágrafos
// Enunciado com título curto: a pergunta (ou a ordem) vira o h1, e o caso vai para o corpo do texto, como na amostra.
// "Caso longo. Pergunta?" → h1 "Pergunta?" + caso; "Ordem: metas" → h1 "Ordem" + metas; frase única longa → h1 com o
// começo da frase e a frase inteira no corpo. Até 64 caracteres o enunciado inteiro já é o título.
// De onde vem a pergunta (revisão e "Já sei um pouco"): a célula do mundo ligada por um fio à missão de origem
export function origem(n, nomeM, titulo) {
  const nn = String(n).padStart(2, '0');
  return h('div', { class: 'origem' }, h('img', { src: `img/mundo-${nn}.svg`, alt: '', width: 120, height: 120 }),
    h('p', {}, h('span', { class: 'rotulo' }, L('de onde vem', 'where it comes from')), h('b', {}, `${L('Mundo', 'World')}\u00a0${nn} · ${nomeM}`), h('span', {}, titulo)));
}
export function enunciado(o, attrs = { tabindex: '-1' }) {
  const t = String(tx(o)).trim(), cap = x => x.replace(/^(\**)(\p{L})/u, (m, a, b) => a + b.toUpperCase());
  // a meta continua a frase do título, sem repeti-lo: "Corte o desperdício" + "Do relatório semanal, sem tirar valor nem controle."
  // a meta continua a frase do título só quando o resto é um complemento simples (sem outra frase, sem vírgula);
  // começando por preposição ("do relatório semanal sem tirar…"), a vírgula antes de "sem/para/com" faz dela uma frase.
  // Se não der, a meta é a frase inteira.
  const resto = c => {
    let r = t.slice(c + (t.startsWith(', ', c) ? 2 : 1));
    if (/[.?!:;,]/.test(r.replace(/[.!]$/, '')) || !/^(do|da|dos|das|in the|for the)\b/i.test(r)) return t.replace(/([^.!?])$/, '$1.');
    r = r.replace(/([\p{L}\d*]) (\*\*)?(sem|para|com|without|with)\b/u, '$1, $2$3');
    return cap(r).replace(/([^.!?])$/, '$1.');
  };
  // ordem de bancada (frase sem pergunta, mais de 40 letras): o título fica com o verbo e o objeto; a frase inteira vira a meta
  if (t.length > 40 && t.length <= 64 && !/[?:]|\.\.\.$|…$/.test(t)) {
    const c = [' do ', ' da ', ' dos ', ' das ', ' sem ', ' para ', ' que ', ', ', ' in the ', ' without ', ' so '].map(x => t.indexOf(x)).filter(i => i >= 12 && i <= 40).sort((a, b) => a - b)[0];
    if (c && !((t.slice(0, c).match(/\*\*/g) || []).length % 2)) return [rico(t.slice(0, c), 'h1', attrs), rico(resto(c), 'p', { class: 'caso' })];
  }
  if (t.length <= 64) return [rico(t, 'h1', attrs)];
  const fim = t.match(/^([\s\S]*[.!?”])\s+([^.!?]*[?!.:]?)$/);
  if (fim && fim[2].length >= 8 && fim[2].length <= 80) return [rico(fim[2], 'h1', attrs), rico(fim[1], 'p', { class: 'caso' })];
  const dois = t.indexOf(': ');
  if (dois >= 10 && dois <= 60) return [rico(t.slice(0, dois), 'h1', attrs), rico(cap(t.slice(dois + 2)).replace(/([^.!?])$/, '$1.'), 'p', { class: 'caso' })];
  const corte = [' do ', ' da ', ' que ', ', ', ' sem ', ' para ', ' e ', ' in the ', ' without '].map(x => t.indexOf(x)).filter(i => i >= 14 && i <= 56).sort((a, b) => a - b)[0];
  if (corte && !((t.slice(0, corte).match(/\*\*/g) || []).length % 2)) return [rico(t.slice(0, corte), 'h1', attrs), rico(resto(corte), 'p', { class: 'caso' })];
  return [rico(t, 'h1', attrs)];
}
export function ricoBlocos(o, attrs = {}) {
  const linhas = String(tx(o)).split('\n'), el = h('div', attrs);
  let ul = null;
  for (const ln of linhas) {
    if (/^- /.test(ln)) { if (!ul) el.append(ul = h('ul', { class: 'lista-ideia' })); ul.append(rico(ln.slice(2), 'li')); }
    else if (ln.trim()) { ul = null; el.append(rico(ln, 'p')); }
  }
  return el;
}

const QUEM = { honey: 'quemHoney', gui: 'quemGui', neide: 'quemNeide', jade: 'quemJade' };
export const nomeQuem = q => t(QUEM[q] || 'quemHoney');
// as figuras de prancha (vista dorsal, anatomia certa), feitas por ferramentas/arte2/montar.py
export const BICHOS = { honey: [300, 290], gui: [380, 320], neide: [380, 330], jade: [260, 200] };
export const ESPECIE = { honey: 'Apis mellifera', gui: 'Xylocopa frontalis', neide: 'Eupetomena macroura', jade: 'Tetragonisca angustula' };
export const bicho = (q, classe = '') => h('img', { class: `bicho bicho-${q} ${classe}`, src: `img/${q}.svg`, alt: '', width: BICHOS[q][0], height: BICHOS[q][1] });
// Fala de um personagem: a figura de prancha dentro de uma célula hexagonal e a fala num cartão chanfrado ligado por um fio
export function fala(quem, ...conteudo) {
  const q = QUEM[quem] ? quem : 'honey';
  return h('div', { class: `fala fala-${q}` }, h('figure', { class: 'fala-fig', 'aria-hidden': 'true' }, bicho(q, 'fala-ret')),
    h('div', { class: 'fala-papel' }, h('p', { class: 'fala-quem' }, nomeQuem(q), h('small', {}, h('i', {}, ESPECIE[q]))), ...conteudo));
}
export const numeroBR = n => String(n).replace('.', L(',', '.'));
// a célula de um mundo: a célula âmbar com o glifo do mundo (pronto e aberto) ou em hachura cinza (fechado)
export const mundo = (n, estado = 'pronto', classe = '') => h('img', { class: `mundo-cel ${estado} ${classe}`, src: `img/mundo-${String(n).padStart(2, '0')}.svg`, alt: '', width: 120, height: 120, decoding: 'async' });

// ---------- peças de desenho comuns (SVG) ----------
export const hexPts = (x, y, r, plano = false) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k + (plano ? 0 : 30)); return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
export const hexD = (x, y, r, plano = false) => `M${hexPts(x, y, r, plano).map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L')}Z`;
// a marca: célula âmbar com duas etapas ligadas
export const marcaSvg = () => s('svg', { viewBox: '-14 -14 28 28', 'aria-hidden': 'true', focusable: 'false' }, s('path', { d: hexD(0, 0, 12.5), fill: '#E39B1B', stroke: '#22201D', 'stroke-width': 2 }), s('path', { d: 'M-5 -3h4v6h-4zM2 -3h4v6h-4zM-1 0h3', fill: 'none', stroke: '#22201D', 'stroke-width': 1.6 }));
export const marca = (tag = 'a', attrs = {}) => h(tag, { class: 'marca', ...attrs }, marcaSvg(), h('span', {}, 'Honeybee', h('b', {}, '.auto')));
export const seta = () => s('svg', { class: 'seta', viewBox: '0 0 22 12', 'aria-hidden': 'true', focusable: 'false' }, s('path', { d: 'M0 6H18M13 1l6 5-6 5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }));
// pequeno hexágono de estado (feito, agora, fechado) para listas e legendas
export const hexEstado = (estado, r = 10) => s('svg', { viewBox: '-12 -12 24 24', class: `hx hx-${estado}`, 'aria-hidden': 'true', focusable: 'false' },
  s('path', { d: hexD(0, 0, r), class: 'hx-c' }), estado === 'agora' ? s('path', { d: hexD(0, 0, r + 1.6), fill: 'none', class: 'hx-anel' }) : null,
  estado === 'feito' ? s('path', { d: 'M-4 0l3 3 5-6', fill: 'none', class: 'hx-v' }) : null);

export const rodape = () => h('footer', { class: 'rodape' }, h('p', {}, t('rodape')),
  h('p', { class: 'links' }, h('a', { href: '/code-fauna/' }, L('Todos os jogos da Code Fauna', 'All Code Fauna games')), h('a', { href: L('ementa/', 'ementa/?lang=en') }, t('ementa')), h('a', { href: L('aulas/', 'aulas/?lang=en') }, L('Aulas para ler', 'Lessons to read')),
    h('a', { href: '#/abelha' }, t('abelha')), h('a', { href: '#/oficina' }, t('oficina')), h('a', { href: 'https://github.com/YUCAVALCANTE/honeybee-auto' }, t('codigo')),
    h('a', { href: '/code-fauna/privacidade/' }, t('privacidade')), h('a', { href: '/code-fauna/termos/' }, t('termosUso'))));

// Endereço que não leva a uma tela aberta (missão travada, mundo que não existe): diz o que houve e por onde seguir,
// em vez de voltar ao início sem explicar.
export function telaAviso(raiz, { kicker, titulo, texto, acoes = [] }) {
  limpar(raiz).append(h('div', { class: 'pagina' }, h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('section', { class: 'papel rota-aviso' }, h('p', { class: 'kicker' }, kicker), h('h1', { tabindex: '-1' }, titulo), h('p', { class: 'lead' }, texto),
      h('p', { class: 'acoes' }, (acoes.length ? acoes : [[t('voltarEstante'), '#/']]).map(([rot, href, cor = 'laranja']) => h('a', { class: `btn ${cor}`, href }, rot)))), rodape()));
  raiz.querySelector('h1').focus();
}
