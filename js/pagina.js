// Honeybee.auto: idioma das páginas de leitura (ementa, aulas e 404) e a pequena bancada de mexer da ementa:
// de quanto em quanto tempo consultar? Mais consultas custam mais execuções; menos consultas atrasam os pedidos.
import { idiomaInicial, setLang, getLang, L, t } from './jogo/i18n.js';
import { h } from './jogo/ui.js';
import { icone } from './jogo/icones.js';
import * as E from './jogo/estado.js';
import { abrirAjustes, aplicarAjustes } from './jogo/ajustes.js';
import { botaoConta, iniciarConta } from './jogo/conta.js';
import { fluxo } from './jogo/fluxos.js';
const num = v => v.toLocaleString(getLang() === 'en' ? 'en-US' : 'pt-BR', { maximumFractionDigits: 0 });
const DIA = { horizonte: 1440, eventos: [130, 455, 610, 700, 1010, 1330].map((t, i) => ({ id: `p${i}`, t })) };
const prova = document.querySelector('[data-prova]');
function pintarProva() {
  if (!prova) return;
  const campo = prova.querySelector('input'), iv = +campo.value, o = fluxo(DIA, { gatilho: 'consulta', intervalo: iv });
  campo.setAttribute('aria-valuetext', L(`a cada ${iv} minutos`, `every ${iv} minutes`));
  const barra = (rot, v, max, txt) => { const d = document.createElement('div'), b = document.createElement('span'), i = document.createElement('i'), p = document.createElement('p'); d.className = 'pv-linha'; p.textContent = `${rot}: ${txt}`; b.className = 'pv-barra'; b.setAttribute('aria-hidden', 'true'); i.style.width = `${Math.max(2, Math.min(100, v / max * 100))}%`; b.append(i); d.append(p, b); return d; };
  document.querySelector('[data-demo]').replaceChildren(barra(L('Execuções por dia', 'Runs per day'), o.execucoes, 288, num(o.execucoes)), barra(L('Maior atraso de um pedido', 'Longest delay of an order'), o.atrasoMax, 240, `${num(o.atrasoMax)} min`));
  document.querySelector('[data-frase]').textContent = L(`Consultando a cada ${iv} min: ${num(o.execucoes)} execuções por dia para 6 pedidos, e o pedido mais azarado espera ${num(o.atrasoMax)} min. Com webhook seriam 6 execuções e nenhum atraso.`, `Polling every ${iv} min: ${num(o.execucoes)} runs a day for 6 orders, and the unluckiest order waits ${num(o.atrasoMax)} min. With a webhook it would be 6 runs and no delay.`);
}
const TITULO = document.title;
function pintar() {
  const l = getLang(); document.documentElement.lang = l === 'en' ? 'en' : 'pt-BR';
  document.querySelectorAll('[data-l]').forEach(el => { el.hidden = el.dataset.l !== l; });
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  // em português fica o título completo da página (é o que a busca mostra); em inglês, o do topo da página
  const h = document.querySelector('h1'); document.title = l === 'pt' || !h ? TITULO : `${[...h.querySelectorAll(`[data-l=${l}]`)].map(x => x.textContent).join(' ')} · Honeybee.auto`;
  pintarProva();
  montarTopo();
}
// o mesmo topo do jogo: ajustes e conta ao lado do idioma
const lugarTopo = document.querySelector('[data-topo-js]');
function montarTopo() {
  if (!lugarTopo) return;
  lugarTopo.replaceChildren(h('button', { type: 'button', class: 'botao-icone', 'aria-label': t('ajustes'), onclick: () => abrirAjustes({ trocarIdioma: l => { setLang(l, true); pintar(); }, aoApagar: () => {} }) }, icone('engrenagem')), botaoConta());
}
E.carregar(); aplicarAjustes();
setLang(idiomaInicial());
document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.lang, true); pintar(); }));
prova?.querySelector('input').addEventListener('input', pintarProva);
pintar();
iniciarConta(montarTopo);
