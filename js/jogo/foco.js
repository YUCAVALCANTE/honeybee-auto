// Honeybee.auto: tela focada das missões, da revisão e do teste "Já sei um pouco" (o mesmo jeito do Coral.py e do Silk.web):
// topo com "‹ Code Fauna", a marca, a barra de progresso e o ✕; conteúdo no centro; botões fixos na barra de baixo.
import { L } from './i18n.js';
import { h, s, limpar, marca } from './ui.js';

export function abrirFoco(raiz, { fechar = '#/', rotuloFechar, classe = '' } = {}) {
  document.body.classList.add('em-foco');
  // um só indicador de progresso: a régua de passos com o rótulo "PASSO n/N" (ou a fita contínua, quando não há passos)
  const barra = h('i');
  const rotulo = h('span', { class: 'fb-rot', 'aria-hidden': 'true' });
  const trilho = h('span', { class: 'fb-trilho' }, barra);
  const caixa = h('div', { class: 'foco-barra', role: 'progressbar', 'aria-label': L('Progresso da missão', 'Mission progress'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0', hidden: true }, rotulo, trilho);
  const corpo = h('div', { class: 'foco-corpo' });
  // a cabeceira fica dentro da colmeia: a Honey pousada na moldura com o balão, e as palavras novas penduradas no telhado
  const lado = h('aside', { class: 'cabeceira', 'aria-label': L('Honey, o retorno e as palavras novas', 'Honey, feedback and new words') });
  const botoes = h('div', { class: 'piso-botoes' });
  const piso = h('div', { class: 'piso-dentro' }, botoes);
  // sair no meio da missão pede confirmação num diálogo próprio (nada de window.confirm); o progresso fica salvo
  const sair = h('button', { type: 'button', class: 'btn branco' }, '');
  const ficar = h('button', { type: 'button', class: 'btn laranja' }, L('Continuar na missão', 'Keep going'));
  const dialogo = h('dialog', { class: 'sair-dialogo', 'aria-labelledby': 'sair-t' },
    h('h2', { id: 'sair-t' }, L('Sair da missão?', 'Leave the mission?')),
    h('p', {}, L('O que você já fez fica salvo. Quando voltar, a missão continua do mesmo passo.', 'What you have done is saved. When you come back, the mission resumes at the same step.')),
    h('div', { class: 'sair-botoes' }, sair, ficar));
  let destino = fechar;
  ficar.addEventListener('click', () => dialogo.close());
  sair.addEventListener('click', () => { dialogo.close(); if (/^#/.test(destino)) location.hash = destino; else location.href = destino; });
  const confirmar = (rotulo) => ev => {
    if (!document.body.classList.contains('em-foco') || !document.body.classList.contains('pede-confirmacao')) return;
    ev.preventDefault();
    destino = ev.currentTarget.getAttribute('href');
    sair.textContent = rotulo;
    dialogo.showModal();
    ficar.focus();
  };
  const cf = h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': L('Voltar para a Code Fauna', 'Back to Code Fauna') }, h('span', { 'aria-hidden': 'true' }, '‹'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna'));
  const x = h('a', { class: 'foco-fechar', href: fechar, 'aria-label': rotuloFechar || L('Fechar e voltar ao mapa', 'Close and go back to the map') },
    s('svg', { viewBox: '-12 -12 24 24', 'aria-hidden': 'true', focusable: 'false' }, s('path', { d: 'M-7 -7L7 7M7 -7L-7 7', stroke: 'currentColor', 'stroke-width': 2.2 })));
  cf.addEventListener('click', confirmar(L('Sair para a Code Fauna', 'Go to Code Fauna')));
  x.addEventListener('click', confirmar(L('Sair para o mapa', 'Go to the map')));
  // a prancha: à esquerda a pergunta sobre papel; à direita a coluna de grafite com a Honey, a fala dela e o retorno.
  // O topo e a barra de baixo ficam fixos; só o meio rola, então nada se esconde atrás deles.
  const palco = h('div', { class: 'palco' }, h('div', { class: 'folha' }, corpo, lado));
  limpar(raiz).append(h('div', { class: `foco ${classe}` },
    h('header', { class: 'foco-topo' },
      cf,
      marca('span'),
      caixa,
      x),
    palco,
    h('div', { class: 'piso' }, piso), dialogo));
  // tela nova (o miolo trocado de uma vez): volta ao alto da cena
  new MutationObserver(() => { palco.scrollTop = 0; }).observe(corpo, { childList: true });
  // a folha do retorno sobe logo acima da barra de baixo, seja qual for a altura dela
  const pisoEl = raiz.querySelector('.piso');
  if ('ResizeObserver' in window) new ResizeObserver(() => raiz.querySelector('.foco')?.style.setProperty('--piso', `${pisoEl.offsetHeight}px`)).observe(pisoEl);
  return {
    palco,
    corpo, lado, botoes, piso,
    // a missão liga a confirmação de saída depois da abertura (na tela de abertura e no fim, sair é livre)
    pedirConfirmacao(sim) { document.body.classList.toggle('pede-confirmacao', !!sim); },
    progresso(frac, passos) {
      const p = Math.max(0.03, Math.min(1, frac)); // uma ponta de fita já no começo: a barra nunca parece um campo vazio
      caixa.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      caixa.hidden = !(passos && passos.total);   // um só desenho de progresso: a cadeia de hexágonos (sem passos, nada)
      if (passos && passos.total) {
        // um disco por passo: os feitos ganham cor; atual 0 = ainda na abertura do projeto
        const { atual, total, fim, concluido } = passos;
        caixa.classList.add('por-passos');
        caixa.classList.toggle('concluida', !!fim);
        const palavra = fim ? (concluido || L('Missão concluída', 'Mission complete')) : L('Passo', 'Step');
        if (!fim && atual === 0) {
          rotulo.replaceChildren(`${total}\u00a0${L('passos', 'steps')}`);
          caixa.setAttribute('aria-valuetext', `${total} ${L('passos', 'steps')}, ${L('nenhum feito', 'none done')}`);
        } else {
          rotulo.replaceChildren(h('span', { class: 'fb-palavra' }, `${palavra}${fim ? ' · ' : ' '}`), `${fim ? '✓\u00a0' : ''}${atual}\u00a0${fim ? '/' : L('de', 'of')}\u00a0${total}`);
          caixa.setAttribute('aria-valuetext', fim ? `${palavra}, ${total}/${total}` : `${palavra} ${atual} ${L('de', 'of')} ${total}`);
        }
        trilho.replaceChildren(...Array.from({ length: total }, (_, k) => h('span', { class: `fb-passo${fim || k + 1 < atual ? ' feito' : k + 1 === atual ? ' atual' : ''}` })));
        return;
      }
      caixa.classList.remove('por-passos', 'concluida');
      rotulo.textContent = '';
      caixa.removeAttribute('aria-valuetext');
      if (!trilho.contains(barra)) trilho.replaceChildren(barra);
      barra.style.width = `${(p * 100).toFixed(1)}%`;
    },
  };
}
export function fecharFoco() { document.body.classList.remove('em-foco', 'pede-confirmacao'); }
