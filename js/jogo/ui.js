// Honeybee.auto: peças de tela (HTML e SVG sem innerHTML; o texto do conteúdo nunca vira HTML).
import { t, tx, L } from './i18n.js';

export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...filhos) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (typeof v === 'function') el.addEventListener(k.slice(2), v); else if (v != null && v !== false) el.setAttribute(k, v === true ? '' : v);
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}

let vivo;
export function anunciar(msg) {
  vivo = vivo || document.getElementById('anuncio');
  if (!vivo) return;
  vivo.textContent = '';
  setTimeout(() => { vivo.textContent = msg; }, 50);
}

export const limpar = el => {
  el.replaceChildren();
  return { append: (...k) => { el.append(...k.flat(Infinity).filter(x => x != null && x !== false)); return el; } };
};

// Texto do conteúdo com **destaque**, *itálico* e `código` (nada de HTML vindo do JSON)
export function rico(o, tag = 'p', attrs = {}) {
  const el = h(tag, attrs);
  let colar = null; // código seguido de pontuação: os dois ficam juntos, sem a vírgula órfã no começo da linha
  String(tx(o)).split(/(\*\*[^*]+\*\*|(?<![\w*])\*[^*\s][^*]*\*(?![\w*])|`[^`]+`)/).forEach(p => {
    if (colar && p) {
      const m = p.match(/^[,.;:!?)\]]+/);
      if (m) { colar.append(m[0]); colar.classList.add('com-pont'); p = p.slice(m[0].length); }
    }
    colar = null;
    if (/^\*\*[^*]+\*\*$/.test(p)) el.append(h('strong', {}, p.slice(2, -2)));
    else if (/^\*[^*\s][^*]*\*$/.test(p)) el.append(h('em', {}, p.slice(1, -1)));
    else if (/^`[^`]+`$/.test(p)) { colar = h('span', { class: 'sem-quebra' }, h('code', {}, p.slice(1, -1))); el.append(colar); }
    else if (p) el.append(p);
  });
  return el;
}

// Texto em blocos: linhas que começam com "- " viram uma lista; as outras, parágrafos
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
// tamanho de cada figura de corpo inteiro (img/honey.webp, gui.webp, neide.webp, jade.webp)
export const BICHOS = { honey: [600, 480], gui: [400, 400], neide: [400, 400], jade: [400, 400] };
export const bicho = (q, classe = '') => h('img', { class: `bicho bicho-${q} ${classe}`, src: `img/${q}.webp`, alt: '', width: BICHOS[q][0], height: BICHOS[q][1] });
// Fala de um personagem: o bicho inteiro, de pé na cena, e a fala num balão de cera com o rabicho tocando nele
const FIGURA = { honey: ['honey-aponta', 600, 450], gui: ['gui', 400, 400], neide: ['neide', 400, 400], jade: ['jade', 400, 400] };
export function fala(quem, ...conteudo) {
  const q = QUEM[quem] ? quem : 'honey', [src, w, hh] = FIGURA[q];
  return h('div', { class: `fala fala-${q}` }, h('img', { class: 'fala-ret fala-fig', src: `img/${src}.webp`, alt: '', width: w, height: hh }), h('div', { class: 'fala-papel' }, h('p', { class: 'fala-quem' }, nomeQuem(q)), ...conteudo));
}
export const numeroBR = n => String(n).replace('.', L(',', '.'));
// a célula de um mundo: em cera crua e sem cor (fechado), em cor (aberto) ou cheia de mel (pronto)
export const mundo = (n, estado = 'pronto', classe = '') => h('img', { class: `mundo-cel ${estado} ${classe}`, src: `img/mundo-${String(n).padStart(2, '0')}.webp`, alt: '', width: 370, height: 336, decoding: 'async' });

export const rodape = () => h('footer', { class: 'rodape' }, h('p', {}, t('rodape')),
  h('p', { class: 'links' }, h('a', { href: '/code-fauna/' }, L('Todos os jogos da Code Fauna', 'All Code Fauna games')), h('a', { href: L('ementa/', 'ementa/?lang=en') }, t('ementa')),
    h('a', { href: '#/abelha' }, t('abelha')), h('a', { href: '#/oficina' }, t('oficina')), h('a', { href: 'https://github.com/YUCAVALCANTE/honeybee-auto' }, t('codigo')),
    h('a', { href: '/code-fauna/privacidade/' }, t('privacidade')), h('a', { href: '/code-fauna/termos/' }, t('termosUso'))));
