// Honeybee.auto: selos. Celebram o que o próprio jogo consegue observar (fechar uma parte, resolver situações novas
// sem ajuda, revisar, ter certeza e acertar). Não liberam nada: XP não substitui domínio (GDD).
import { L } from './i18n.js';
import { h, s, hexD } from './ui.js';
import { ICONES } from './icones.js';

const feitas = (st, ids) => ids.filter(id => st.missoes[id]?.concluida).length;
const doAto = (n, nome, icon) => ({
  id: `ato-${n}`, icone: icon, nome,
  desc: { pt: `Concluir todas as missões da parte\u00a0${n}.`, en: `Complete every mission in part\u00a0${n}.` },
  medir: (C, st) => { const ids = C.mundos.filter(m => m.ato === n).flatMap(m => m.missoes); return [feitas(st, ids), ids.length]; },
});
export const CONQUISTAS = [
  { id: 'primeira', icone: 'lupa', nome: { pt: 'Primeiro passo', en: 'First step' }, desc: { pt: 'Concluir a primeira missão.', en: 'Complete the first mission.' },
    medir: (C, st) => [Math.min(1, feitas(st, C.ordem)), 1] },
  doAto(1, { pt: 'Processo enxuto', en: 'Lean process' }, 'olho'),
  doAto(2, { pt: 'Dados no lugar', en: 'Data in place' }, 'blocos'),
  doAto(3, { pt: 'Falha sem susto', en: 'Failure without fright' }, 'volta'),
  doAto(4, { pt: 'Fluxo entregue', en: 'Flow delivered' }, 'seta'),
  { id: 'transferir', icone: 'pena', nome: { pt: 'Situação nova, sem ajuda', en: 'New situation, no help' }, desc: { pt: 'Resolver 6 situações novas sem pedir dica.', en: 'Solve 6 new situations without a hint.' },
    medir: (C, st) => [Math.min(6, Object.values(st.missoes).filter(m => m.transf && !m.transf.demo && !m.transf.pista).length), 6] },
  { id: 'calibrado', icone: 'alvo', nome: { pt: 'Certeza calibrada', en: 'Calibrated confidence' }, desc: { pt: 'Marcar “Tenho certeza” e acertar 5 vezes.', en: 'Pick “I\'m sure” and be right 5 times.' },
    medir: (C, st) => [Math.min(5, Object.values(st.missoes).flatMap(m => Object.values(m.previsoes || {})).filter(p => p?.certeza === 3 && p.acertou).length), 5] },
  { id: 'revisao', icone: 'relogio', nome: { pt: 'Revisão em dia', en: 'Review up to date' }, desc: { pt: 'Fazer a revisão em 5 dias diferentes.', en: 'Do the review on 5 different days.' },
    medir: (C, st) => [Math.min(5, (st.revisoes || []).length), 5] },
  { id: 'sequencia', icone: 'fogo', nome: { pt: 'Três dias seguidos', en: 'Three days in a row' }, desc: { pt: 'Jogar em 3 dias seguidos.', en: 'Play on 3 days in a row.' },
    medir: (C, st) => { let m = 0, run = 0, ant = null; for (const d of st.dias) { run = ant === d - 1 ? run + 1 : 1; ant = d; m = Math.max(m, run); } return [Math.min(3, m), 3]; } },
  { id: 'projeto', icone: 'balanca', nome: { pt: 'Projeto final aprovado', en: 'Final project passed' }, desc: { pt: 'Entregar o fluxo de uma operação da cooperativa.', en: 'Deliver the flow for one of the co-op\'s operations.' },
    medir: (C, st) => [st.missoes['projeto-final']?.concluida ? 1 : 0, 1] },
  { id: 'seguro', icone: 'escudo', nome: { pt: 'Fluxo seguro', en: 'Safe flow' }, desc: { pt: 'Concluir as missões de falhas e de controle (mundos\u00a07 e\u00a012).', en: 'Complete the failure and control missions (worlds\u00a07 and\u00a012).' },
    medir: (C, st) => { const ids = C.mundos.filter(m => m.numero === 7 || m.numero === 12).flatMap(m => m.missoes); return [feitas(st, ids), ids.length || 6]; } },
  { id: 'oficina', icone: 'engrenagem', nome: { pt: 'Mão na bancada', en: 'Hands on the bench' }, desc: { pt: 'Mexer 5 vezes nas peças da bancada livre.', en: 'Change the pieces on the open bench 5 times.' },
    medir: (C, st) => [Math.min(5, st.ajustes.oficina || 0), 5] },
];

export function calcularConquistas(C, st) {
  return CONQUISTAS.map(c => { const [a, b] = c.medir(C, st); return { ...c, a, b, ganha: b > 0 && a >= b }; });
}
export const idsGanhas = (C, st) => new Set(calcularConquistas(C, st).filter(c => c.ganha).map(c => c.id));
export const novasDesde = (C, st, antes) => calcularConquistas(C, st).filter(c => c.ganha && !antes.has(c.id));

// cada selo é uma célula com contorno duplo e o ícone do que se fez: âmbar quando ganho, hachura cinza tracejada quando falta
export const selo = (c, ganha = true) => s('svg', { viewBox: '-30 -30 60 60', class: `selo${ganha ? ' ganho' : ''}`, 'aria-hidden': 'true', focusable: 'false' },
  s('path', { d: hexD(0, 0, 28), class: 'selo-c' }), s('path', { d: hexD(0, 0, 23), class: 'selo-f' }), s('g', { transform: 'translate(-13.2 -13.2) scale(1.1)' }, s('path', { d: ICONES[c.icone] || ICONES.estrela, class: 'selo-i' })));
export function avisoNovas(novas) {
  if (!novas.length) return null;
  return h('div', { class: 'novas' }, h('p', { class: 'retorno-tit' }, L('Selo novo!', 'New badge!')),
    h('ul', { class: 'novas-lista' }, novas.map(c => h('li', {}, h('span', { class: 'carimbo' }, selo(c)), h('span', { class: 'novas-nome' }, h('b', {}, L(c.nome.pt, c.nome.en)), c.desc ? h('small', {}, L(c.desc.pt, c.desc.en)) : null)))));
}
