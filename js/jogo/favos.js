// Honeybee.auto: as figuras vivas da bancada. Favos são os passos do fluxo; o mel corre pelos canais quando o fluxo funciona.
// Cada evento é uma célula do favo, com forma, ícone e texto próprios (nunca só a cor). Toda figura tem o mesmo conteúdo em texto ao lado.
import { L, tx, getLang } from './i18n.js';
import { h, s } from './ui.js';
const loc = () => (getLang() === 'en' ? 'en-US' : 'pt-BR');
export const num = (v, c = 0) => (Number.isFinite(v) ? v.toLocaleString(loc(), { maximumFractionDigits: c, minimumFractionDigits: 0 }) : '∞');
export const reais = v => (Number.isFinite(v) ? `${v < -0.004 ? '−' : ''}R$\u00a0${Math.abs(v).toLocaleString(loc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '∞');
export const minutos = v => {
  if (!Number.isFinite(v)) return '∞';
  if (v < 60) return `${num(v, 1)}\u00a0min`;
  const hh = Math.floor(v / 60), mm = Math.round(v - hh * 60);
  return mm ? `${hh}\u00a0h\u00a0${mm}\u00a0min` : `${hh}\u00a0h`;
};
export const horas = (v, c = 1) => `${num(v, c)}\u00a0h`;

// hexágono de ponta para cima, centrado em (x, y)
export const hexPts = (x, y, r) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k - 90); return `${(x + r * Math.cos(a)).toFixed(2)},${(y + r * Math.sin(a)).toFixed(2)}`; }).join(' ');
const hex = (x, y, r, cls) => s('polygon', { points: hexPts(x, y, r), class: cls });

// ---------- estados de um evento: nome curto, frase e desenho ----------
export const NOME_ESTADO = () => ({ ok: L('ok', 'ok'), ignorado: L('cópia ignorada', 'copy ignored'), humano: L('pessoa', 'person'), separado: L('na fila', 'in queue'), erro: L('erro', 'error'), perdido: L('perdido', 'lost'), duplicado: L('duplicado', 'duplicated') });
// a contagem com concordância: 1 perdido, 2 perdidos (PT e EN)
export const NOME_ESTADO_PL = () => ({ ok: L('ok', 'ok'), ignorado: L('cópias ignoradas', 'copies ignored'), humano: L('pessoas', 'people'), separado: L('na fila', 'in queue'), erro: L('erros', 'errors'), perdido: L('perdidos', 'lost'), duplicado: L('duplicados', 'duplicated') });
export const contaEstado = (k, s) => `${k} ${(k === 1 ? NOME_ESTADO() : NOME_ESTADO_PL())[s]}`;
export const FRASE_ESTADO = () => ({
  ok: L('Célula âmbar com visto: o fluxo fez o que devia.', 'Amber cell with a tick: the flow did what it should.'),
  ignorado: L('Cópia riscada: o reenvio foi reconhecido e ignorado.', 'Crossed-out copy: the resend was recognised and ignored.'),
  humano: L('Célula tampada com selo de pessoa: alguém revisa antes de seguir.', 'Capped cell with a person seal: someone reviews before it goes on.'),
  separado: L('Célula na bandeja: separada na fila, dá para recuperar.', 'Cell on the tray: set aside in the queue, it can be recovered.'),
  erro: L('Célula rachada: o fluxo seguiu com algo errado.', 'Cracked cell: the flow went on with something wrong.'),
  perdido: L('Célula tracejada e vazia: o evento sumiu.', 'Dashed, empty cell: the event vanished.'),
  duplicado: L('Duas células: o efeito aconteceu duas vezes.', 'Two cells: the effect happened twice.'),
});
// o desenho de cada estado numa célula de 48 × 48 (decorativo: o texto vem sempre junto)
export function celula(estado, r = 19) {
  const c = 24, k = r / 19;
  const filhos = {
    ok: () => [hex(c, c, r, 'fv-cel fv-mel'), s('path', { class: 'fv-v', d: `M${c - 7 * k} ${c}l${5 * k} ${5 * k} ${9 * k} ${-10 * k}` })],
    ignorado: () => [hex(c, c, r, 'fv-cel fv-cera'), hex(c + 3, c - 3, r * .55, 'fv-copia'), s('path', { class: 'fv-risco', d: `M${c - 11 * k} ${c + 9 * k}L${c + 13 * k} ${c - 13 * k}` })],
    humano: () => [hex(c, c, r, 'fv-cel fv-tampa'), s('path', { class: 'fv-arco', d: `M${c - 14 * k} ${c - 3 * k}Q${c} ${c - 13 * k} ${c + 14 * k} ${c - 3 * k}` }), s('circle', { class: 'fv-selo', cx: c, cy: c + 3 * k, r: 9 * k }), s('circle', { class: 'fv-pessoa', cx: c, cy: c, r: 2.6 * k }), s('path', { class: 'fv-pessoa', d: `M${c - 5 * k} ${c + 8 * k}A${5 * k} ${4.5 * k} 0 0 1 ${c + 5 * k} ${c + 8 * k}Z` })],
    separado: () => [hex(c, c - 4, r * .8, 'fv-cel fv-mel-claro'), s('path', { class: 'fv-bandeja', d: `M${c - 19 * k} ${c + 12 * k}L${c - 15 * k} ${c + 19 * k}H${c + 15 * k}L${c + 19 * k} ${c + 12 * k}` })],
    erro: () => [hex(c, c, r, 'fv-cel fv-cera'), s('path', { class: 'fv-racha', d: `M${c - 2 * k} ${c - r}L${c + 4 * k} ${c - 7 * k}L${c - 4 * k} ${c - 1 * k}L${c + 5 * k} ${c + 6 * k}L${c} ${c + r}` })],
    perdido: () => [hex(c, c, r, 'fv-cel fv-vazio'), hex(c, c, r * .55, 'fv-buraco')],
    duplicado: () => [hex(c + 5, c - 4, r * .8, 'fv-cel fv-mel'), hex(c - 4, c + 4, r * .8, 'fv-cel fv-mel fv-frente'), s('text', { x: c - 4, y: c + 10, class: 'fv-x2' }, '2×')],
  };
  return s('svg', { viewBox: '0 0 48 48', class: `fv-ico fv-${estado}`, 'aria-hidden': 'true', focusable: 'false' }, (filhos[estado] || filhos.ok)());
}
export function legendaEstados(estados) {
  const N = NOME_ESTADO(), F = FRASE_ESTADO();
  return h('ul', { class: 'fv-leg' }, estados.map(e => h('li', {}, celula(e, 15), h('span', {}, h('b', {}, N[e]), ' ', h('small', {}, F[e])))));
}

// ---------- os passos do fluxo: favos ligados por canais ----------
export function passosFluxo(passos, corre, rotulo) {
  return h('ol', { class: `fv-passos ${corre ? 'corre' : 'trava'}`, 'aria-label': rotulo }, passos.map((p, i) => h('li', {}, h('span', { class: 'fv-favo', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'fv-passo-tx' }, tx(p)))));
}
// o favo de eventos: uma célula por evento, com número e nome curto do estado
export function favoEventos(eventos, rotulo) {
  const N = NOME_ESTADO();
  // quebras de fileira para as três larguras do favo (3/2, 5/4 e 7/6 células): fileiras alternadas, a curta e a última centralizadas
  const quebras = {};
  for (const n of [3, 5, 7]) for (let k = 0, fim = n; fim < eventos.length; k++, fim += k % 2 ? n - 1 : n) (quebras[fim] ||= []).push(`q${n}`);
  const q = i => quebras[i + 1] ? h('li', { class: `fv-q ${quebras[i + 1].join(' ')}` }) : null;
  return h('div', { class: 'fv-favo-ev', role: 'img', 'aria-label': rotulo }, h('ol', { 'aria-hidden': 'true' }, eventos.map((e, i) => [h('li', { class: `fv-c fv-c-${e.estado}${e.aviso ? ` fv-${e.aviso}` : ''}` }, celula(e.estado), h('span', { class: 'fv-n' }, String(i + 1)), h('span', { class: 'fv-st' }, N[e.estado]), e.aviso === 'avisado' ? h('span', { class: 'fv-aviso' }, L('avisou', 'alerted')) : e.aviso === 'silencioso' ? h('span', { class: 'fv-aviso' }, L('ninguém soube', 'nobody knew')) : null), q(i)])));
}

// ---------- processo: faixa de favos, uma etapa por favo ----------
export const TIPO = () => ({ valor: L('valor', 'value'), controle: L('controle', 'control'), espera: L('espera', 'waiting'), retrabalho: L('retrabalho', 'rework'), transporte: L('cópia entre sistemas', 'copying between systems'), aprovacao_inutil: L('aprovação inútil', 'pointless approval') });
export function faixaProcesso(linhas, rotulo) {
  const T = TIPO(), max = Math.max(...linhas.map(l => l.min), 1);
  return h('div', { class: 'fv-faixa', role: 'img', 'aria-label': rotulo }, h('ol', { 'aria-hidden': 'true' }, linhas.map(l => {
    const tam = 46 + 34 * Math.sqrt(l.min / max), li = h('li', { class: `fv-etapa tp-${l.tipo}${l.fica ? '' : ' cortada'}${l.auto ? ' auto' : ''}${l.autoInutil ? ' auto-inutil' : ''}` },
      h('span', { class: 'fv-hex' }, h('b', {}, num(l.fica ? l.custa : l.min, 1)), h('small', {}, 'min')),
      h('span', { class: 'fv-et-nome' }, tx(l.nome)), h('span', { class: 'fv-et-tipo' }, T[l.tipo]),
      !l.fica ? h('span', { class: 'fv-marca' }, L('cortada', 'removed')) : l.auto ? h('span', { class: 'fv-marca' }, L('automatizada', 'automated')) : l.autoInutil ? h('span', { class: 'fv-marca' }, L('robô no desperdício', 'robot on waste')) : null);
    li.style.setProperty('--tam', `${tam.toFixed(0)}px`); return li;
  })));
}

// ---------- roi: barras de horas por mês e os meses até se pagar ----------
export function barrasRoi(linhas, rotulo) {
  const max = Math.max(...linhas.map(l => l.horas), 1);
  return h('div', { class: 'fv-roi', role: 'img', 'aria-label': rotulo }, h('ul', { 'aria-hidden': 'true' }, linhas.map(l => {
    const i = h('i'); i.style.width = `${Math.max(2, l.horas / max * 100).toFixed(1)}%`;
    return h('li', { class: l.sim ? 'sim' : 'nao' }, h('span', { class: 'fv-roi-nome' }, h('span', { class: `fv-roi-m ${l.sim ? 'sim' : 'nao'}` }), tx(l.nome)), h('span', { class: 'fv-roi-barra' }, i), h('span', { class: 'fv-roi-n' }, `${horas(l.horas)}/${L('mês', 'mo')}`));
  })));
}
export function mesesRoi(o, rotulo) {
  const n = o.meses, pb = o.payback;
  return h('div', { class: 'fv-meses', role: 'img', 'aria-label': rotulo }, h('ol', { 'aria-hidden': 'true' }, Array.from({ length: n }, (_, k) => {
    const m = k + 1, paga = Number.isFinite(pb) && m > pb, parte = Number.isFinite(pb) && m > pb - 1 && m <= pb + 1e-9 && pb % 1 > 1e-9;
    return h('li', { class: paga ? 'paga' : parte ? 'parte' : 'deve' }, celula(paga || parte ? 'ok' : 'perdido', 15), h('span', {}, String(m)));
  })));
}
