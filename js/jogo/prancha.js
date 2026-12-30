// Honeybee.auto: a prancha 01, a Honey em vista dorsal dentro da célula hexagonal, com escala e chamadas numeradas
// (cabeça, tórax, abdome, asa anterior, asa posterior, corbícula). A figura vem de img/honey.svg (ferramentas/arte2);
// as chamadas são texto de verdade, em português ou inglês. No celular as chamadas viram só números, com a legenda embaixo.
import { L } from './i18n.js';
import { h, s, hexD } from './ui.js';

const INK = '#22201D', INK2 = '#57524B', AMB = '#E39B1B', PAPEL = '#F5F3EE', SQ3 = Math.sqrt(3);
const CHAMADAS = () => [
  [1, [-27, -80], 'E', L('cabeça', 'head'), L('olhos compostos', 'compound eyes')],
  [2, [-28, -20], 'E', L('tórax', 'thorax'), L('6 pernas, 4 asas', '6 legs, 4 wings')],
  [3, [-22, 92], 'E', L('abdome', 'abdomen'), L('faixas', 'bands')],
  [4, [91.4, -89.3], 'D', L('asa anterior', 'forewing'), L('a maior', 'the larger')],
  [5, [100, -44.2], 'D', L('asa posterior', 'hindwing'), L('a menor', 'the smaller')],
  [6, [60.5, 38], 'D', L('corbícula', 'corbicula'), L('cesto de pólen', 'pollen basket')],
];
let serie = 0;

function uma(celular) {
  const W = celular ? 620 : 930, H = celular ? 600 : 640, cx = W / 2, cy = celular ? 300 : 318, S = celular ? 1.4 : 1.32, RH = celular ? 262 : 248, id = `pr${++serie}`;
  const T = (bx, by) => [cx + bx * S, cy + 26 + by * S];
  const cel = [];
  for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) cel.push(hexD(cx + i * SQ3 * 22 + (j % 2 ? SQ3 * 11 : 0), cy + j * 33, 22));
  const svg = s('svg', { class: celular ? 'pr-cel' : 'pr-pc', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': L('Prancha técnica da Honey, abelha operária Apis mellifera, vista de cima: 1 cabeça com olhos compostos e antenas em cotovelo; 2 tórax, de onde saem as seis pernas e as quatro asas; 3 abdome com faixas; 4 asa anterior, maior; 5 asa posterior, menor; 6 corbícula, o cesto de pólen na perna traseira.', 'Technical plate of Honey, a worker Apis mellifera bee, seen from above: 1 head with compound eyes and elbowed antennae; 2 thorax, where the six legs and four wings attach; 3 banded abdomen; 4 forewing, the larger; 5 hindwing, the smaller; 6 corbicula, the pollen basket on the hind leg.') },
    s('defs', {}, s('clipPath', { id: `${id}c` }, s('path', { d: hexD(cx, cy, RH) }))),
    s('path', { d: hexD(cx, cy, RH), fill: PAPEL }),
    s('path', { d: cel.join(''), fill: 'none', stroke: '#DEDAD2', 'stroke-width': 1, 'clip-path': `url(#${id}c)` }),
    s('path', { d: hexD(cx, cy, RH), fill: 'none', stroke: INK, 'stroke-width': 2 }),
    s('path', { d: hexD(cx, cy, RH - 10), fill: 'none', stroke: INK, 'stroke-width': .8 }));
  for (const [x, y] of [[10, 10], [W - 10, 10], [10, H - 10], [W - 10, H - 10]]) svg.append(s('path', { d: `M${x - 6} ${y}h12M${x} ${y - 6}v12`, stroke: INK, 'stroke-width': 1.2 }));
  if (!celular) {
    const mm = 215 * S / 12;
    svg.append(s('text', { x: 28, y: 22, class: 'pr-mono' }, L('PRANCHA 01', 'PLATE 01')), s('text', { x: W - 28, y: 22, class: 'pr-mono', 'text-anchor': 'end' }, L('FIG. A · VISTA DORSAL', 'FIG. A · DORSAL VIEW')));
    for (let i = 0; i < 5; i++) svg.append(s('rect', { x: 34 + i * mm, y: 34, width: mm, height: 7, fill: i % 2 ? PAPEL : INK, stroke: INK, 'stroke-width': 1 }));
    svg.append(s('text', { x: 34, y: 58, class: 'pr-mono pr-escala', 'text-anchor': 'middle' }, '0'), s('text', { x: 34 + 5 * mm, y: 58, class: 'pr-mono pr-escala', 'text-anchor': 'middle' }, '5 mm'));
  }
  svg.append(s('image', { href: 'img/honey.svg', x: cx - 150 * S, y: cy + 26 - 165 * S, width: 300 * S, height: 290 * S }));
  const rb = celular ? 30 : 13, off = celular ? 54 : 232; // no celular, número com pelo menos 13 px na tela em 320 px
  for (const [n, bp, lado, t1, t2] of CHAMADAS()) {
    const [px, py] = T(...bp), bx = lado === 'E' ? off : W - off;
    svg.append(s('path', { d: `M${px.toFixed(1)} ${py.toFixed(1)}H${bx + (lado === 'E' ? rb : -rb)}`, stroke: INK, 'stroke-width': celular ? 1.4 : 1 }),
      s('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: celular ? 4 : 3, fill: INK, stroke: PAPEL, 'stroke-width': 1 }),
      s('path', { d: hexD(bx, py, rb), fill: AMB, stroke: INK, 'stroke-width': 1.5 }),
      s('text', { x: bx, y: (py + (celular ? 32 : 14) * .36).toFixed(1), class: 'pr-mono pr-n', 'text-anchor': 'middle' }, String(n)));
    if (!celular) {
      const tx = lado === 'E' ? bx - 22 : bx + 22, anc = lado === 'E' ? 'end' : 'start';
      svg.append(s('text', { x: tx, y: py + 1, class: 'pr-t1', 'text-anchor': anc }, t1), s('text', { x: tx, y: py + 21, class: 'pr-mono pr-t2', 'text-anchor': anc }, t2));
    }
  }
  if (!celular) svg.append(s('text', { x: cx, y: H - 14, class: 'pr-mono', 'text-anchor': 'middle' }, 'Honey · ', L('operária', 'worker'), ' · ', s('tspan', { 'font-style': 'italic' }, 'Apis mellifera'), ' · ', L('Cooperativa Melia', 'Melia Co-op')));
  return svg;
}

const hexNum = n => s('svg', { viewBox: '-12 -12 24 24', 'aria-hidden': 'true' }, s('path', { d: hexD(0, 0, 11), fill: AMB, stroke: INK, 'stroke-width': 1.3 }), s('text', { x: 0, y: 4, 'text-anchor': 'middle', class: 'pr-mono pr-n' }, String(n)));
export function pranchaHoney(classe = '') {
  return h('figure', { class: `prancha ${classe}` }, uma(false), uma(true),
    h('figcaption', { class: 'legenda-prancha' }, h('p', {}, h('b', {}, L('Prancha\u00a001\u00a0· Honey', 'Plate\u00a001\u00a0· Honey')), L(',\u00a0operária\u00a0', ',\u00a0worker\u00a0'), h('i', {}, 'Apis\u00a0mellifera')),
      h('ul', {}, CHAMADAS().map(([n, , , t1, t2]) => h('li', {}, hexNum(n), h('span', {}, h('b', {}, t1), ' ', t2))))));
}
