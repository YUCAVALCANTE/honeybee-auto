// Honeybee.auto: abertura do jogo, rotas e telas (o favo da cooperativa, uma célula por mundo, caderno, selos).
// Rotas: #/  #/mundo/N  #/missao/ID  #/revisao  #/diagnostico[/N]  #/projeto  #/diario  #/conquistas  #/certificado  #/oficina  #/abelha
import './cuidados.js';
import { t, tx, L, getLang, setLang, idiomaInicial, nomeMundo } from './i18n.js';
import { h, s, rico, anunciar, limpar, rodape, mundo as celula, bicho, marca, seta, hexD, hexEstado, telaAviso } from './ui.js';
import * as E from './estado.js';
import { pranchaHoney } from './prancha.js';
import { icone, ICONES } from './icones.js';
import { vozDoBicho } from './sons.js';
import { andarNoMapa } from './caminho.js';
import { telaMissao } from './missao.js';
import { telaRevisao, itensDevidos } from './revisao.js';
import { telaDiagnostico } from './diagnostico.js';
import { telaProjeto } from './projeto.js';
import { telaCertificado } from './certificado.js';
import { telaOficina, telaAbelha } from './paginas.js';
import { calcularConquistas, selo } from './conquistas.js';
import { fecharFoco } from './foco.js';
import { situacao, mundoLiberado, feitasNoMundo, proximaMissao, totalFeitas, dominio } from './progresso.js';
import { iniciarMetricas } from './metricas.js';
import { iniciarConta, botaoConta } from './conta.js';
import { aplicarAjustes, abrirAjustes as abrirAjustesBase } from './ajustes.js';

const raiz = document.getElementById('app');
const topo = document.getElementById('topo');
let C = null;

// ---------- ajustes: js/jogo/ajustes.js ----------
const abrirAjustes = () => abrirAjustesBase({ trocarIdioma, aoApagar: () => rota() });

function trocarIdioma(l) {
  setLang(l, true);
  document.title = t('titulo');
  const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u);
  rota();
}

// ---------- topo ----------
function montarTopo() {
  limpar(topo).append(h('div', { class: 'topo-in' },
    h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': t('voltarCf') }, h('span', { 'aria-hidden': 'true' }, '‹'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna')),
    marca('a', { href: '#/' }),
    h('nav', { class: 'topo-acoes', 'aria-label': L('Atalhos', 'Shortcuts') },
      h('div', { class: 'lang', role: 'group', 'aria-label': L('Idioma', 'Language') }, ['pt', 'en'].map(l => h('button', { type: 'button', lang: l, 'aria-pressed': String(getLang() === l), 'aria-label': l === 'pt' ? 'PT, Português' : 'EN, English', onclick: () => { if (getLang() !== l) trocarIdioma(l); } }, l.toUpperCase()))),
      h('button', { type: 'button', class: 'botao-icone', 'aria-label': t('ajustes'), onclick: abrirAjustes }, icone('engrenagem')),
      botaoConta())));
}

// ---------- capa: o texto à esquerda e a prancha 01 da Honey à direita; embaixo a faixa do ciclo de cada missão ----------
const CICLO = () => [[L('observar', 'observe'), 'terminal'], [L('prever', 'predict'), 'processo'], [L('experimentar', 'experiment'), 'processo'], [L('interpretar', 'interpret'), 'processo'], [L('transferir', 'transfer'), 'terminal']];
// clicar no bicho, em qualquer tela: ele dá um pulinho e fala
document.addEventListener('click', e => {
  const b = e.target.closest?.('.prancha, .hv-svg');
  if (!b) return;
  if (!document.documentElement.classList.contains('sem-movimento')) b.animate?.([{ transform: 'translateY(0)' }, { transform: 'translateY(-7%)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out', composite: 'add' });
  vozDoBicho();
});

function telaInicio() {
  const st = E.estado(), prox = proximaMissao(C), novo = !Object.keys(st.missoes).length;
  const destino = prox ? [`#/missao/${prox}`, novo ? t('comecar') : t('continuar')] : st.missoes[C.projeto.id]?.concluida ? ['#/certificado', t('certificado')] : ['#/projeto', t('projeto')];
  const entrada = h('section', { class: 'entrada capa', 'aria-labelledby': 'titulo' },
    h('div', { class: 'capa-tx' },
      h('p', { class: 'kicker' }, L('Cooperativa Melia · jogo de automação de processos', 'Melia Co-op · a process automation game')),
      h('h1', { id: 'titulo', tabindex: '-1', class: 'titulo-marca' }, 'Honeybee', h('span', { class: 'ext' }, '.auto')),
      h('p', { class: 'slogan' }, t('slogan')),
      h('p', { class: 'resumo' }, L(`Redesenhe o processo antes de automatizar. São ${C.mundos.length} mundos, de graça, sem instalar nada.`, `Redesign the process before you automate it. ${C.mundos.length} worlds, free, nothing to install.`)),
      h('p', { class: 'corpo-capa' }, t('lead')),
      prox && !novo ? h('p', { class: 'proxima' }, h('span', { class: 'rotulo' }, t('proximaMissao')), ' ', h('b', {}, tx(C.missoes[prox].titulo))) : null,
      h('p', { class: 'acoes acoes-par' }, h('a', { class: 'btn laranja grande', href: destino[0] }, destino[1], seta()), novo ? h('a', { class: 'btn branco grande', href: '#/diagnostico' }, t('jaSei')) : null),
      novo ? h('p', { class: 'nota' }, t('primeiraVez')) : null),
    pranchaHoney());
  const ciclo = h('div', { class: 'ciclo' }, h('div', { class: 'ciclo-in' }, h('p', { class: 'rotulo' }, L('Toda missão segue o fluxo', 'Every mission follows the flow')),
    h('ol', {}, CICLO().map(([c, f]) => h('li', { class: f }, h('span', { class: 'no' }, c), h('span', { class: 'liga', 'aria-hidden': 'true' }))))));
  limpar(raiz).append(h('div', { class: 'casa-pag' }, entrada, ciclo, mapa(), totalFeitas(C) ? placar() : null, prateleira(), rodape()));
  const vez = proximaMissao(C);
  andarNoMapa(raiz.querySelector('.marco-anda'), [...raiz.querySelectorAll('[data-mundo]')].map(el => ({ id: el.dataset.mundo, el })), String(vez ? C.missoes[vez].mundo : ''), { olha: 0, escala: (raiz.querySelector('.favo-mapa')?.viewBox.baseVal.width || 1) / (raiz.querySelector('.favo-mapa')?.getBoundingClientRect().width || 1) });
}

// ---------- o mapa: a colmeia de verdade. Uma fileira (ou coluna) por ato, setas de fluxograma entre os mundos,
// losango de decisão no fim de cada ato. Feito = âmbar; agora = contorno duplo com a Honey dentro; fechado = hachura cinza.
const SQ3 = Math.sqrt(3), INK = '#22201D', INK2 = '#57524B', AMB = '#E39B1B', PAPEL = '#F5F3EE';
const largo = matchMedia('(min-width: 761px)');
function estadoMundo(m, prox) {
  const f = feitasNoMundo(m), n = m.missoes.length;
  if (f === n) return 'pronto';
  if (!mundoLiberado(C, m)) return 'fechado';
  return prox && m.missoes.includes(prox) ? 'atual' : 'aberto';
}
function borda([x1, y1], [x2, y2], R, plano) {
  if (!plano && Math.abs(x2 - x1) < 1) { const sg = Math.sign(y2 - y1); return [[x1, y1 + sg * (R + 4)], [x2, y2 - sg * (R + 4)]]; } // pontas de cima e de baixo
  const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, base = plano ? 30 : 0, snap = g => base + 60 * Math.round((g - base) / 60), m = R * Math.cos(Math.PI / 6);
  const a1 = snap(a) * Math.PI / 180, a2 = snap(a + 180) * Math.PI / 180;
  return [[x1 + m * Math.cos(a1), y1 + m * Math.sin(a1)], [x2 + m * Math.cos(a2), y2 + m * Math.sin(a2)]];
}
function setaSvg([x1, y1], [x2, y2], feito) {
  const a = Math.atan2(y2 - y1, x2 - x1), Lp = 8, cor = feito ? INK : INK2;
  const p1 = [x2 - Lp * Math.cos(a - .45), y2 - Lp * Math.sin(a - .45)], p2 = [x2 - Lp * Math.cos(a + .45), y2 - Lp * Math.sin(a + .45)];
  return [s('path', { d: `M${x1.toFixed(1)} ${y1.toFixed(1)}L${(x2 - Lp * .7 * Math.cos(a)).toFixed(1)} ${(y2 - Lp * .7 * Math.sin(a)).toFixed(1)}`, stroke: cor, 'stroke-width': feito ? 2 : 1.6, 'stroke-dasharray': feito ? null : '5 4' }),
    s('path', { d: `M${x2.toFixed(1)} ${y2.toFixed(1)}L${p1[0].toFixed(1)} ${p1[1].toFixed(1)}L${p2[0].toFixed(1)} ${p2[1].toFixed(1)}Z`, fill: cor })];
}
function favoMapa() {
  const cel = !largo.matches, prox = proximaMissao(C), k = cel ? 'c' : 'd';
  let R, W, H, plano; const cs = {};
  if (!cel) {
    R = 68; const sc = 1.45, dx = 1.5 * R * sc, dy = SQ3 * R * sc, ox = 88, oy = 128; W = 620; H = 640; plano = true;
    for (let c = 0; c < 4; c++) (c % 2 ? [2, 1, 0] : [0, 1, 2]).forEach((r, i) => { cs[c * 3 + i + 1] = [ox + c * dx, oy + r * dy + (c % 2 ? dy / 2 : 0)]; });
  } else {
    // celular: uma fileira de três células por parte, em zigue-zague (o fluxo desce pela ponta da fileira), com o nome
    // da parte em cima de cada fileira, do lado oposto ao da seta que desce
    R = 53; const dx = 112, passo = 160, ox = 68, oy = 96; W = 360; H = oy + 3 * passo + R + 22; plano = false;
    for (let r = 0; r < 4; r++) (r % 2 ? [2, 1, 0] : [0, 1, 2]).forEach((c, i) => { cs[r * 3 + i + 1] = [ox + c * dx, oy + r * passo]; });
  }
  const est = Object.fromEntries(C.mundos.map(m => [m.numero, estadoMundo(m, prox)])), feitos = C.mundos.filter(m => est[m.numero] === 'pronto').length;
  const svg = s('svg', { class: `favo-mapa ${cel ? 'celular' : 'computador'}`, viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': L(`Mapa da colmeia: ${C.mundos.length} mundos em 4 partes, ligados como um fluxograma. ${feitos} ${feitos === 1 ? 'mundo feito' : 'mundos feitos'}.`, `Hive map: ${C.mundos.length} worlds in 4 parts, linked like a flowchart. ${feitos} ${feitos === 1 ? 'world' : 'worlds'} done.`) },
    s('defs', {}, s('pattern', { id: `hach${k}`, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, s('path', { d: 'M0 0V6', stroke: INK2, 'stroke-width': .8, opacity: .22 }))));
  const deco = s('g', { 'aria-hidden': 'true' }); svg.append(deco);
  // os atos: faixa em volta da coluna (computador) ou rótulo ao lado da fileira (celular)
  C.atos.forEach((a, i) => {
    const col = [1, 2, 3].map(j => cs[i * 3 + j]);
    if (!cel) {
      const x = col[0][0], yt = Math.min(...col.map(p => p[1])), yb = Math.max(...col.map(p => p[1])), hw = R + 4, v = R * SQ3 / 2 + 12;
      deco.append(s('path', { d: `M${x - R / 2 - 2} ${yt - v}H${x + R / 2 + 2}L${x + hw} ${yt}V${yb}L${x + R / 2 + 2} ${yb + v}H${x - R / 2 - 2}L${x - hw} ${yb}V${yt}Z`, fill: INK, 'fill-opacity': .035, stroke: INK2, 'stroke-opacity': .45 }),
        s('text', { x, y: yt - v - 24, class: 'm-ato', 'text-anchor': 'middle' }, t('ato', { n: i + 1 }).toUpperCase()), s('text', { x, y: yt - v - 7, class: 'm-ato-nome', 'text-anchor': 'middle' }, tx(a.nome)));
    } else {
      const y = col[0][1] - R - 16, esq = i === 0 || i % 2 === 1, x = esq ? 22 : W - 22, ancora = esq ? 'start' : 'end';
      deco.append(s('path', { d: `M${esq ? x : x - 26} ${y + 6}h26`, stroke: AMB, 'stroke-width': 2.4 }),
        s('text', { x, y: y - 4, class: 'm-ato', 'text-anchor': ancora }, `${t('ato', { n: i + 1 }).toUpperCase()} · `, s('tspan', { class: 'm-ato-nome' }, tx(a.nome))));
    }
  });
  for (let n = 1; n < 12; n++) {
    const [a, b] = borda(cs[n], cs[n + 1], R, plano), feito = est[n] === 'pronto';
    deco.append(...setaSvg(a, b, feito));
    if (n % 3 === 0) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, q = cel ? 8 : 10; deco.append(s('path', { d: `M${mx} ${my - q}l${q} ${q}-${q} ${q}-${q}-${q}z`, fill: feito ? AMB : PAPEL, stroke: INK, 'stroke-width': 1.6 })); }
  }
  const nums = s('g', { 'aria-hidden': 'true', class: 'm-nums' });
  for (const m of C.mundos) {
    const n = m.numero, [x, y] = cs[n], e = est[n], nn = String(n).padStart(2, '0'), f = feitasNoMundo(m), lib = e !== 'fechado';
    const sit = e === 'pronto' ? L('feito', 'done') : e === 'fechado' ? t('travado', { n: String(n - 1).padStart(2, '0') }) : `${t('missoesDe', { a: f, b: m.missoes.length })}${e === 'atual' ? L(', você está aqui', ', you are here') : ''}`;
    const rot = `${t('mundo', { n: nn })} · ${nomeMundo(n)} · ${tx(m.tema)} · ${sit}`;
    const hp = (r) => hexD(x, y, r, plano);
    const g = lib ? s('a', { class: `peca ${e === 'atual' ? 'aberto aqui atual' : e}`, href: `#/mundo/${n}`, 'aria-label': rot, 'data-mundo': n }) : s('g', { class: 'peca fechado', role: 'img', 'aria-label': rot, 'data-mundo': n });
    g.append(s('path', { d: hp(R + 8), class: 'm-foco' }));
    if (e === 'pronto') g.append(s('path', { d: hp(R), fill: AMB, stroke: INK, 'stroke-width': 2 }), s('path', { d: hp(R - 6), fill: 'none', stroke: INK, 'stroke-width': .8, opacity: .5 }));
    else if (e === 'atual') g.append(s('path', { d: hp(R + 7), fill: 'none', stroke: AMB, 'stroke-width': 3 }), s('path', { d: hp(R), fill: PAPEL, stroke: INK, 'stroke-width': 3 }));
    else if (e === 'aberto') g.append(s('path', { d: hp(R), fill: PAPEL, stroke: INK, 'stroke-width': 2 }));
    else g.append(s('path', { d: hp(R), fill: PAPEL, stroke: INK2, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }), s('path', { d: hp(R - 1), fill: `url(#hach${k})` }));
    const gs = cel ? .78 : 1, gy = cel ? y - 5 : y - 6, tam = 34 * gs;
    nums.append(s('text', { x, y: cel ? y - 26 : y - 34, class: `m-num ${e}` }, nn)); // fora do link: o nome acessível começa pelo texto visível
    if (e === 'atual') { const w = cel ? 40 : 58; g.append(s('g', { class: 'marco-anda' }, s('image', { href: 'img/honey.svg', x: x - w / 2, y: (cel ? y - 5 : y - 6) - w * .5, width: w, height: w * 290 / 300 }))); }
    else g.append(s('image', { href: `img/glifo-${nn}.svg`, x: x - tam / 2, y: gy - tam / 2, width: tam, height: tam, opacity: e === 'fechado' ? .75 : 1 }));
    g.append(s('text', { x, y: cel ? y + 24 : y + 29, class: 'm-nome' }, nomeMundo(n)));
    if (!cel) m.missoes.forEach((_, i) => { const px = x - 14 + i * 14, py = y + 44, feita = i < f; g.append(s('path', { d: hexD(px, py, 4.6), fill: feita ? INK : e === 'atual' && i === f ? AMB : 'none', stroke: e === 'fechado' ? INK2 : INK, 'stroke-width': 1.3 })); });
    svg.append(g);
  }
  svg.append(nums);
  return svg;
}
function painelMundo() {
  const prox = proximaMissao(C), m = prox ? C.mundos[C.missoes[prox].mundo - 1] : C.mundos[C.mundos.length - 1], nn = String(m.numero).padStart(2, '0');
  const f = feitasNoMundo(m), mundosFeitos = C.mundos.filter(x => feitasNoMundo(x) === x.missoes.length).length;
  const atosFeitos = C.atos.filter((_, i) => C.mundos.filter(x => x.ato === i + 1).every(x => feitasNoMundo(x) === x.missoes.length)).length;
  const ultimoDoAto = C.mundos.filter(x => x.ato === m.ato).slice(-1)[0];
  return h('aside', { class: 'painel', 'aria-label': L('Mundo atual', 'Current world') },
    h('div', { class: 'faixa' }, h('span', { class: 'num', 'aria-hidden': 'true' }, nn), h('div', {}, h('p', { class: 'rotulo' }, `${t('ato', { n: m.ato })} · ${prox ? L('em andamento', 'in progress') : L('feito', 'done')}`), h('h3', {}, nomeMundo(m.numero)))),
    h('div', { class: 'painel-corpo' }, h('p', { class: 'rotulo cinza' }, tx(m.tema)), rico(m.missao, 'p', { class: 'painel-tx' }),
      h('ol', { class: 'passos' }, m.missoes.map((id, i) => { const sit = situacao(C, id), est = sit === 'concluida' ? 'feito' : id === prox ? 'agora' : 'fechado';
        return h('li', { class: est }, hexEstado(est), h('span', {}, tx(C.missoes[id].titulo)), est === 'agora' ? h('span', { class: 'quando' }, L('agora', 'now')) : est === 'feito' ? h('span', { class: 'visualmente-oculto' }, L(' (feita)', ' (done)')) : null); })),
      prox ? h('a', { class: 'btn laranja', href: `#/missao/${prox}` }, L(`Continuar a missão ${m.missoes.indexOf(prox) + 1}`, `Continue mission ${m.missoes.indexOf(prox) + 1}`), seta()) : h('a', { class: 'btn laranja', href: '#/projeto' }, t('projeto'), seta()),
      h('p', { class: 'desafio' }, s('svg', { viewBox: '-12 -12 24 24', 'aria-hidden': 'true' }, s('path', { d: 'M0 -9l9 9-9 9-9-9z', fill: PAPEL, stroke: INK, 'stroke-width': 1.6 })),
        h('span', {}, h('b', {}, L(`Desafio da ${t('ato', { n: m.ato })}`, `${t('ato', { n: m.ato })} challenge`)), ' ', L(`no mundo ${String(ultimoDoAto.numero).padStart(2, '0')}: explicar o seu raciocínio num caso novo.`, `in world ${String(ultimoDoAto.numero).padStart(2, '0')}: explain your reasoning in a new case.`))),
      h('dl', { class: 'contagem' }, h('div', {}, h('dt', {}, L('mundos', 'worlds')), h('dd', {}, `${mundosFeitos}/${C.mundos.length}`)), h('div', {}, h('dt', {}, L('missões', 'missions')), h('dd', {}, `${totalFeitas(C)}/${C.ordem.length}`)), h('div', {}, h('dt', {}, L('partes', 'parts')), h('dd', {}, `${atosFeitos}/${C.atos.length}`))),
      h('ul', { class: 'legenda', 'aria-hidden': 'true' }, h('li', {}, hexEstado('feito'), L('feito', 'done')), h('li', {}, hexEstado('agora'), L('agora', 'now')), h('li', {}, hexEstado('fechado'), L('fechado', 'locked')),
        h('li', {}, s('svg', { viewBox: '-12 -12 24 24' }, s('path', { d: 'M0 -8l8 8-8 8-8-8z', fill: AMB, stroke: INK, 'stroke-width': 1.6 })), L('desafio da parte', 'part challenge')))));
}
function mapa() {
  const tudo = totalFeitas(C) >= C.ordem.length, area = h('div', { class: 'area-mapa' }, favoMapa());
  const troca = () => { if (area.isConnected) area.replaceChildren(favoMapa()); else largo.removeEventListener('change', troca); };
  largo.addEventListener('change', troca);
  return h('section', { class: 'mapa', 'aria-labelledby': 'mapa-t' },
    h('div', { class: 'mapa-cab' }, h('h2', { id: 'mapa-t' }, t('estante')), h('p', { class: 'rotulo cinza' }, L(`${C.mundos.length} mundos · ${C.atos.length} partes · um fluxo só`, `${C.mundos.length} worlds · ${C.atos.length} parts · one flow`))),
    h('p', { class: 'mapa-tx' }, t('estanteTx')),
    h('div', { class: 'mapa-corpo' }, area, painelMundo()),
    // o projeto final é o terminal de saída do fluxograma, no fim do favo
    h('a', { class: `final${tudo ? ' aberta' : ''}`, href: '#/projeto' }, h('img', { class: 'fn-icone', src: 'img/projeto.svg', alt: '', width: 64, height: 64 }), h('span', { class: 'rotulo' }, L('fim do fluxo', 'end of the flow')), h('b', {}, `${t('projeto')}: ${tx(C.projeto.titulo)}`),
      h('span', { class: 'fn-tx' }, E.estado().missoes[C.projeto.id]?.concluida ? t('concluida') : tudo ? t('comecarMissao') : L(`Abre com as ${C.ordem.length} missões prontas`, `Opens with all ${C.ordem.length} missions done`))));
}

function placar() {
  const st = E.estado(), nv = E.nivel(), meta = st.meta?.porSemana || 0, frac = nv.prox ? Math.min(1, ((st.xp || 0) - nv.atual) / (nv.prox - nv.atual)) : 1, cheios = Math.round(frac * 10);
  return h('section', { class: 'placar', 'aria-label': L('Seu placar', 'Your score') }, h('dl', {}, h('div', {}, h('dt', {}, t('nivel')), h('dd', {}, `${nv.n} · ${t(`nivelNome${nv.n}`)}`)), h('div', {}, h('dt', {}, 'XP'), h('dd', {}, String(st.xp || 0))), h('div', {}, h('dt', {}, t('sequencia')), h('dd', {}, String(E.sequencia())))),
    h('div', { class: 'regua', role: 'img', 'aria-label': nv.prox ? L(`Faltam ${nv.prox - (st.xp || 0)} XP para o próximo nível`, `${nv.prox - (st.xp || 0)} XP to the next level`) : L('Nível máximo', 'Top level') }, Array.from({ length: 10 }, (_, i) => h('i', { class: i < cheios ? 'cheio' : '' }))),
    h('div', { class: 'meta' }, h('span', { id: 'meta-rot' }, t('meta'), meta ? `: ${t('metaDias', { a: Math.min(E.diasNaSemana(), meta), b: meta })}` : ''), h('div', { class: 'seg', role: 'group', 'aria-labelledby': 'meta-rot' }, [2, 3, 5].map(n => h('button', { type: 'button', 'aria-pressed': String(meta === n), onclick: () => { E.definirMeta(meta === n ? 0 : n); rota(); } }, L(`${n} dias`, `${n} days`))))));
}

// "Na colmeia": os atalhos são células de um favo (no computador, duas fileiras encaixadas; no celular, uma coluna de
// células ligadas por um fio, como um fluxograma)
function prateleira() {
  const dev = itensDevidos(C).length, conq = calcularConquistas(C, E.estado());
  const ico = ic => typeof ic === 'string' ? s('svg', { viewBox: '-14 -14 28 28', class: 'pr-ico', 'aria-hidden': 'true' }, s('path', { d: hexD(0, 0, 12.5), class: 'pr-hex' }), s('g', { transform: 'translate(-7.2 -7.2) scale(.6)' }, s('path', { d: ICONES[ic], class: 'pr-tr' }))) : ic;
  const item = (href, ic, rot, sub) => h('li', {}, h('a', { href, class: 'pr-cel' }, ico(ic), h('span', { class: 'pr-tx' }, h('b', {}, rot), h('small', {}, sub))));
  return h('nav', { class: 'prateleira', 'aria-labelledby': 'gav-t' }, h('div', { class: 'pr-cab' }, h('h2', { id: 'gav-t' }, t('gavetas')), h('p', { class: 'rotulo cinza' }, L('7 células · tudo o que não é missão', '7 cells · everything that is not a mission'))), h('ul', { class: 'pr-favo' },
    item('#/oficina', 'filtro', t('oficina'), t('oficinaTx')), item('#/revisao', 'relogio', t('revisao'), dev ? t('revisaoTx', { n: dev }) : t('revisaoNada')),
    item('#/diario', 'folha', t('diario'), t('diarioTx', { n: totalFeitas(C) })), item('#/conquistas', 'escudo', t('conquistas'), t('conquistasTx', { a: conq.filter(c => c.ganha).length, b: conq.length })),
    item('#/diagnostico', 'alvo', t('jaSei'), t('jaSeiTx')), item('#/certificado', 'cracha', t('certificado'), t('certificadoTx', { a: totalFeitas(C), b: C.ordem.length })),
    item('#/abelha', s('svg', { viewBox: '-14 -14 28 28', class: 'pr-ico', 'aria-hidden': 'true' }, s('path', { d: hexD(0, 0, 12.5), class: 'pr-hex' }), s('image', { href: 'img/honey.svg', x: -8.6, y: -8.4, width: 17.2, height: 16.6 })), t('abelha'), 'Apis mellifera')));
}

function telaMundo(n) {
  const m = C.mundos[n - 1];
  if (!m) { telaAviso(raiz, { kicker: L('Endereço sem mundo', 'No world here'), titulo: L('Esse mundo não existe', 'This world does not exist'), texto: L(`O jogo tem ${C.mundos.length} mundos, e o link não leva a nenhum deles. Seu progresso continua salvo.`, `The game has ${C.mundos.length} worlds, and the link does not lead to any of them. Your progress is still saved.`) }); return; }
  if (!mundoLiberado(C, m)) { const prox = proximaMissao(C); telaAviso(raiz, { kicker: L('Mundo fechado', 'World locked'), titulo: L(`O mundo ${m.numero}, ${nomeMundo(m.numero)}, ainda está fechado`, `World ${m.numero}, ${nomeMundo(m.numero)}, is still locked`), texto: L('Ele abre quando o mundo anterior estiver pronto. Se já sabe o assunto, o teste “Já sei um pouco” libera a parte inteira.', 'It opens when the previous world is done. If you already know the topic, the “I know a bit” test unlocks the whole part.'), acoes: [...(prox ? [[L('Ir para a próxima missão aberta', 'Go to the next open mission'), `#/missao/${prox}`]] : []), [L('Fazer o teste “Já sei um pouco”', 'Take the “I know a bit” test'), `#/diagnostico/${m.ato}`, 'branco']] }); return; }
  const pronto = feitasNoMundo(m) === m.missoes.length, quem = C.missoes[m.missoes[m.missoes.length - 1]].quem;
  limpar(raiz).append(h('div', { class: 'pagina larga' }, h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('article', { class: 'papel mundo' }, h('div', { class: 'mundo-topo' }, h('figure', { class: 'mundo-fig', 'aria-hidden': 'true' }, celula(m.numero, pronto ? 'pronto' : 'aberto')),
      h('div', {}, h('p', { class: 'kicker' }, `${t('ato', { n: m.ato })} · ${tx(C.atos[m.ato - 1].nome)} · ${t('mundo', { n: String(m.numero).padStart(2, '0') })}`), h('h1', { tabindex: '-1' }, nomeMundo(m.numero)), h('p', { class: 'mundo-tema' }, tx(m.tema)), rico(m.missao, 'p', { class: 'lead' })),
      h('figure', { class: 'mundo-quem fala-fig', 'aria-hidden': 'true' }, bicho(quem))),
      h('ol', { class: 'sumario' }, m.missoes.map((id, i) => { const mi = C.missoes[id], sit = situacao(C, id), d = dominio(C, id), rot = t(sit === 'concluida' ? 'jogarDeNovo' : sit === 'emAndamento' ? 'retomar' : 'jogar');
        return h('li', { class: sit }, h('span', { class: 'cap-n', 'aria-hidden': 'true' }, String(i + 1)), h('div', { class: 'cap-tx' }, h('p', { class: 'cap-tit' }, tx(mi.titulo), mi.desafio ? h('span', { class: 'tag' }, t('desafioAto')) : null), h('p', { class: 'small' }, sit === 'travada' ? L('Abre depois da anterior', 'Opens after the previous one') : t(sit), d ? ` · ${t(`nivel${d}`)}` : '')),
          sit === 'travada' ? null : h('a', { class: `btn mini ${sit === 'concluida' ? 'branco' : 'laranja'}`, href: `#/missao/${id}`, 'aria-label': `${rot}: ${tx(mi.titulo)}` }, rot)); })),
      h('section', { class: 'sabe' }, h('h2', {}, t('vaiSaber')), rico(m.sabe))), rodape()));
  raiz.querySelector('h1').focus();
}

// ---------- caderno de fluxos: as regras das missões concluídas e as palavras de cada mundo ----------
function telaDiario() {
  const feita = id => E.estado().missoes[id]?.concluida, mundos = C.mundos.filter(m => m.missoes.some(feita));
  limpar(raiz).append(h('div', { class: 'pagina' }, h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')), h('article', { class: 'papel' }, h('header', { class: 'diario-topo' }, h('div', {}, h('p', { class: 'kicker' }, L('Registro', 'Log')), h('h1', { tabindex: '-1' }, t('diario')),
    h('p', { class: 'lead' }, mundos.length ? L('Cada mundo guarda aqui as regras que você já testou.', 'Each world keeps here the rules you have already tested.') : L('O caderno está em branco. Cada missão concluída deixa aqui a sua regra.', 'The notebook is blank. Each mission you complete leaves its rule here.'))), h('figure', { class: 'fala-fig diario-fig', 'aria-hidden': 'true' }, h('img', { src: 'img/honey.svg', alt: '', width: 300, height: 290 })))),
    // cada mundo é um fluxograma: a célula no topo e, descendo pelo fio, uma regra por missão concluída, com as palavras dela
    mundos.map(m => h('section', { class: 'papel medida-mundo' }, h('div', { class: 'mm-cab' }, celula(m.numero, 'pronto', 'cel-mini'), h('h2', {}, h('span', {}, String(m.numero).padStart(2, '0')), nomeMundo(m.numero))),
      h('ol', { class: 'fluxo-regras' }, m.missoes.map((id, i) => feita(id) ? h('li', {}, h('span', { class: 'fr-n', 'aria-hidden': 'true' }, String(i + 1)),
        h('div', { class: 'fr-corpo' }, h('p', { class: 'fr-tit' }, tx(C.missoes[id].titulo)), rico(C.missoes[id].regra, 'p', { class: 'fr-regra' }),
          C.missoes[id].termos?.length ? h('dl', { class: 'fr-termos' }, C.missoes[id].termos.map(x => h('div', {}, h('dt', {}, tx(x.t)), h('dd', {}, rico(x.d, 'span'))))) : null)) : null)))), rodape()));
  raiz.querySelector('h1').focus();
}

function telaConquistas() {
  const lista = calcularConquistas(C, E.estado());
  limpar(raiz).append(h('div', { class: 'pagina larga' }, h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')), h('article', { class: 'papel' }, h('p', { class: 'kicker' }, L(`${lista.filter(c => c.ganha).length} de ${lista.length}`, `${lista.filter(c => c.ganha).length} of ${lista.length}`)), h('h1', { tabindex: '-1' }, t('conquistas')), h('p', { class: 'lead' }, L('Selos por coisas que o jogo viu você fazer. Não liberam nada: só contam o que você já sabe.', 'Badges for things the game saw you do. They unlock nothing: they just show what you already know.')),
    h('ul', { class: 'selos' }, lista.map(c => h('li', { class: c.ganha ? 'ganho' : 'falta' }, selo(c, c.ganha), h('b', {}, tx(c.nome)), h('small', {}, tx(c.desc)), h('small', { class: 'selo-prog' }, c.ganha ? L('Ganho', 'Earned') : `${c.a}/${c.b}`))))), rodape()));
  raiz.querySelector('h1').focus();
}

// ---------- roteador ----------
// rota.tocada: a pessoa já mexeu na tela atual (clicou, digitou ou rolou). Ver refazer().
for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { rota.tocada = true; }, { passive: true, capture: true });
function rota() {
  rota.tocada = false;
  document.getElementById('progresso-novo')?.remove();
  if (!C) return;
  document.querySelectorAll('dialog[open]').forEach(d => { if (!d.classList.contains('ajustes')) return; });
  const [, tela, arg] = (location.hash || '#/').replace(/^#/, '').split('/');
  fecharFoco();
  montarTopo();
  document.title = t('titulo');
  const pular = document.querySelector('.pular'); if (pular) pular.textContent = L('Pular para o conteúdo', 'Skip to content'); // um idioma só
  try { mostrar(tela, arg); } catch (erro) {
    // uma tela que quebra (progresso estranho, endereço inesperado) nunca deixa a página em branco
    console.error(erro);
    fecharFoco(); montarTopo();
    telaAviso(raiz, { kicker: L('Tela interrompida', 'Screen interrupted'), titulo: L('Essa tela não abriu', 'This screen did not open'), texto: L('Algo no endereço ou no progresso guardado não bateu. Seu progresso continua salvo neste aparelho. Volte ao favo e tente de novo.', 'Something in the address or the saved progress did not match. Your progress is still saved on this device. Go back to the comb and try again.') });
  }
}
function mostrar(tela, arg) {
  if (tela === 'missao') telaMissao(C, raiz, arg);
  else if (tela === 'mundo') telaMundo(+arg);
  else if (tela === 'revisao') telaRevisao(C, raiz);
  else if (tela === 'diagnostico') telaDiagnostico(C, raiz, arg ? +arg : null);
  else if (tela === 'projeto') telaProjeto(C, raiz);
  else if (tela === 'diario') telaDiario();
  else if (tela === 'conquistas') telaConquistas();
  else if (tela === 'oficina') telaOficina(C, raiz);
  else if (tela === 'abelha') telaAbelha(raiz);
  else if (tela === 'certificado') { limpar(raiz); telaCertificado(C, raiz); raiz.querySelector('h1')?.focus(); }
  else { telaInicio(); if (rota.vezes++) raiz.querySelector('h1')?.focus(); else scrollTo(0, 0); }
}
rota.vezes = 0;

// baixa as missões; se a internet falhar, avisa e deixa tentar de novo sem perder nada
async function baixar() {
  while (!C) {
    try {
      // a versão vem do index.html (muda quando jogo.json muda). Download que anda nunca é cortado, por mais lento que
      // seja (o aviso "Ainda carregando…" vem de abrir.js); só 15 s sem chegar nenhum byte contam como parado.
      const v = document.querySelector('meta[name="versao-conteudo"]')?.content || '1', corte = new AbortController();
      let parado = 0;
      const vigia = () => { clearTimeout(parado); parado = setTimeout(() => corte.abort(), 15000); };
      vigia();
      try {
        const r = await fetch(`conteudo/jogo.json?v=${v}`, { signal: corte.signal });
        if (!r.ok) throw new Error(String(r.status));
        vigia();
        let texto;
        if (r.body?.getReader) {
          const leitor = r.body.getReader(), partes = [];
          for (;;) { const { done, value } = await leitor.read(); if (done) break; partes.push(value); vigia(); }
          texto = await new Blob(partes).text();
        } else texto = await r.text();
        C = JSON.parse(texto);
      } finally { clearTimeout(parado); }
    } catch {
      montarTopo();
      await new Promise(ok => {
        limpar(raiz).append(h('div', { class: 'pagina' }, h('section', { class: 'papel erro-carga', role: 'alert' }, h('img', { src: 'img/honey.svg', alt: '', width: 300, height: 290 }), h('h1', { tabindex: '-1' }, t('erroCarregar')), h('p', {}, L('Seu progresso está guardado neste aparelho. Confira a conexão e tente de novo.', 'Your progress is saved on this device. Check your connection and try again.')),
          h('p', { class: 'acoes' }, h('button', { type: 'button', class: 'btn laranja', onclick: e => { e.currentTarget.disabled = true; ok(); } }, t('tentarDeNovo'))))));
        raiz.querySelector('button').focus();
      });
    }
  }
}

async function iniciar() {
  E.carregar();
  setLang(idiomaInicial(), true); // guarda o idioma resolvido: a 404 e os outros jogos da Code Fauna abrem no mesmo
  aplicarAjustes();
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', aplicarAjustes);
  await baixar();
  addEventListener('hashchange', rota);
  iniciarMetricas();
  rota();
  refazer.chave = JSON.stringify(E.progresso());
  // armazenamento bloqueado ou cheio (agora ou no meio do jogo): aviso visível, que fica na tela
  E.quandoArmazenamentoFalhar(() => {
    if (document.getElementById('sem-armazem')) return;
    raiz.before(h('p', { id: 'sem-armazem', class: 'aviso-faixa', role: 'alert' }, t('semArmazenamento')));
  });
  E.quandoVierDeFora(refazer); // outra aba gravou
  iniciarConta(refazer);
}

// Conta ou outra aba trouxe progresso novo. O topo sempre se atualiza; a tela em uso nunca é refeita por baixo da pessoa.
// Só a tela que ainda não foi tocada (acabou de abrir, nada clicado, digitado ou rolado) é refeita; nas outras aparece
// uma faixa "Seu progresso foi atualizado" com o botão para mostrar quando a pessoa quiser.
function refazer() {
  const chave = JSON.stringify(E.progresso()), mudou = chave !== refazer.chave;
  refazer.chave = chave;
  if (mudou) document.dispatchEvent(new Event('progresso-de-fora')); // telas em uso (projeto final) decidem se adotam
  const foco = document.activeElement, noTopo = [...topo.querySelectorAll('a, button')].indexOf(foco);
  montarTopo();
  if (noTopo >= 0) topo.querySelectorAll('a, button')[noTopo]?.focus({ preventScroll: true });
  if (!mudou) return;
  const emUso = rota.tocada || document.body.classList.contains('em-foco') || raiz.querySelector('input, textarea, select');
  if (!emUso) { rota(); return; }
  if (document.getElementById('progresso-novo')) return;
  const faixa = h('p', { id: 'progresso-novo', class: 'aviso-faixa novo', role: 'status' },
    L('Chegou progresso de outra aba ou da sua conta.', 'Progress arrived from another tab or your account.'), ' ',
    h('button', { type: 'button', class: 'btn mini branco', onclick: () => { faixa.remove(); if (document.body.classList.contains('em-foco')) return; rota(); } }, L('Mostrar agora', 'Show now')));
  raiz.before(faixa);
}
iniciar();
