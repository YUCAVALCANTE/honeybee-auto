// Honeybee.auto: a Honey na prancha. Parada, é a figura técnica em vista dorsal (img/honey.svg) dentro de uma célula.
// Quando a pessoa acerta, ela faz a dança do requebrado de verdade: corre em linha reta balançando o corpo, volta em curva
// pela direita, corre de novo e volta pela esquerda, desenhando um oito. Com "reduzir movimento" o oito fica desenhado, parado.
import { h, s, hexD, bicho, nomeQuem } from './ui.js';
import { L } from './i18n.js';
import { gestoDeEspera } from './espera.js';

export const POSES = ['feliz', 'preocupa', 'pensa', 'aponta', 'voa', 'comemora'];
const A = -96, B = 96;
const zigue = () => Array.from({ length: 14 }, (_, i) => `L${i % 2 ? 6 : -6} ${B - (i + 1) * 12}`).join('') + `L0 ${A}`;
let serie = 0;

export function honeyVivo(classe = '') {
  const id = `hv${++serie}`;
  // hv-pose: parada (sem movimento, ou antes e depois da dança), a abelha fica em cima da linha da corrida, de frente para a ponta
  // a abelha fica sempre no meio da corrida e requebra ali mesmo (o oito fica desenhado em volta): mesma posição em toda tela
  const abelha = s('g', { class: 'hv-abelha' }, s('g', { class: 'hv-pose' }, s('g', { transform: 'rotate(90)' }, s('image', { href: 'img/honey-danca.svg', x: -34, y: -38, width: 68, height: 66 }))));
  const svg = s('svg', { viewBox: '-170 -170 340 340', class: 'hv-svg', 'aria-hidden': 'true', focusable: 'false' },
    s('defs', {}, s('clipPath', { id: `${id}c` }, s('path', { d: hexD(0, 0, 158) }))),
    s('path', { d: hexD(0, 0, 160), class: 'hv-moldura' }),
    s('g', { class: 'hv-oito' },
      s('path', { d: `M0 ${A}C46 ${A - 34} 122 ${A + 6} 116 0C112 ${B - 8} 46 ${B + 34} 0 ${B}M0 ${A}C-46 ${A - 34} -122 ${A + 6} -116 0C-112 ${B - 8} -46 ${B + 34} 0 ${B}`, class: 'hv-volta' }),
      s('path', { d: `M0 ${B}${zigue()}`, class: 'hv-corrida' }),
      s('path', { d: `M0 ${A - 4}l-6 12h12z`, class: 'hv-ponta' }),
      // rótulos fora do caminho da abelha: "corrida" embaixo do começo da linha, "volta" no meio de cada laço
      s('path', { d: `M0 ${B + 4}V${B + 18}`, class: 'hv-guia' }),
      s('text', { x: 0, y: B + 36, class: 'hv-rot hv-rot-c' }, L('corrida', 'run')), s('text', { x: 58, y: 6, class: 'hv-rot hv-rot-v' }, L('volta', 'return')), s('text', { x: -58, y: 6, class: 'hv-rot hv-rot-v' }, L('volta', 'return'))),
    s('g', { class: 'hv-parada' }, s('image', { href: 'img/honey.svg', x: -120, y: -125, width: 240, height: 232 })),
    abelha);
  const el = h('div', { class: `honey-vivo ${classe}`, 'aria-hidden': 'true' }, svg);
  let tempo = null;
  const dancar = () => {
    el.classList.add('dancando');
    if (document.documentElement.classList.contains('sem-movimento')) return;
    abelha.classList.remove('voando'); void abelha.getBoundingClientRect(); abelha.classList.add('voando');
    clearTimeout(tempo); tempo = setTimeout(() => el.classList.remove('dancando'), 14200);
  };
  return { el, reagir(tipo) {
    clearTimeout(tempo); el.classList.remove(...POSES, 'dancando');
    abelha.classList.remove('voando');
    if (!tipo) return;
    el.classList.add(tipo);
    if (tipo === 'feliz' || tipo === 'comemora') dancar();
  } };
}
const ROTULO = { '': () => L('Honey · operária', 'Honey · worker'), feliz: () => L('Honey · dança do requebrado', 'Honey · waggle dance'), comemora: () => L('Honey · dança do requebrado', 'Honey · waggle dance'),
  preocupa: () => L('Honey · atenção', 'Honey · careful'), pensa: () => L('Honey · pensando junto', 'Honey · thinking along'), aponta: () => L('Honey · o caso', 'Honey · the case'), voa: () => L('Honey · anotando', 'Honey · taking notes') };
// O guia das telas focadas: rótulo técnico, a Honey na célula (ou dançando) e a fala dela.
// dizer(texto) troca a fala; reagir(humor) troca o estado.
export function guia(limpar, rico) {
  const vivo = honeyVivo('no-palco'), balao = h('div', { class: 'balao', role: 'status' }), rot = h('p', { class: 'rotulo guia-rot' }, ROTULO['']());
  const legenda = h('p', { class: 'guia-leg' }, L('Quando acha flores boas, a abelha corre em linha reta balançando o corpo e volta em curva, um lado de cada vez: desenha um oito. A Honey dança quando você acerta.', 'When a bee finds good flowers, she runs straight ahead waggling her body and loops back, one side at a time: she draws a figure eight. Honey dances when you get it right.'));
  const el = h('div', { class: 'guia' }, rot, vivo.el, legenda, h('div', { class: 'guia-fala' }, balao));
  gestoDeEspera(vivo.el, () => !vivo.el.classList.contains('dancando'));
  return { el, balao, dizer(txt) { limpar(balao).append(rico(txt)); }, reagir(x) { vivo.reagir(x); el.dataset.humor = x || ''; rot.textContent = (ROTULO[x || ''] || ROTULO[''])(); } };
}
export { bicho, nomeQuem };
