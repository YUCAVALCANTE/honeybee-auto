// Layout do Honeybee.auto em todas as telas, a 1280, 390 e 320 px: nenhum texto visível cortado e nenhuma palavra partida.
// Para cada pedaço de texto na tela confere:
//  - se ele passa da borda de algum ancestral que corta o que sobra (overflow hidden/clip, inclusive o <svg>), ou da
//    largura da janela. Um ancestral com rolagem (auto/scroll) é rolagem que a pessoa controla: ali a conferência para;
//  - se alguma palavra (2 letras ou mais) começa numa linha e termina na outra.
// O jogo só passa com zero problemas.
// Uso: node testes/layout.mjs http://localhost:8765/ [filtro de tela] [computador|celular|estreito]
import { createRequire } from 'module';
import { C, CHAVE, responder, jogarMissao, fazerProjeto, botao } from './ajudante.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
const filtro = process.argv[3] ? new RegExp(process.argv[3]) : null;
const so = process.argv[4] || null;

// progresso semeado com as n primeiras missões feitas (e o projeto, se pedido)
const dia = 86400000;
const semente = (n, proj) => {
  const missoes = Object.fromEntries(C.ordem.slice(0, n).map(id => [id, { etapas: { 0: { pista: 0, demo: false } }, transf: null, concluida: true, concluidaEm: Date.now() - 2 * dia, passo: 0, previsoes: {}, erros: [] }]));
  if (proj) missoes['projeto-final'] = { concluida: true, nota: 92, concluidaEm: Date.now() - dia };
  return JSON.stringify({ v: 1, ajustes: { textoMaior: false, contraste: false, animacoes: null, sons: false, metricas: true }, licoes: {}, dias: [], meta: { porSemana: 3 }, revisao: {}, revisoes: [], antesVisto: true, diagnostico: false, xp: n * 55, missoes });
};
const idx = id => C.ordem.indexOf(id);

async function etapa(p, id, k, modo) {
  await p.goto(`${BASE}?lang=pt#/missao/${id}`);
  await botao(p, 'Começar a missão').click();
  for (let j = 0; j < k; j++) { await responder(p, C.missoes[id].etapas[j]); await botao(p, 'Verificar').click(); await botao(p, 'Seguir').click(); }
  if (modo) { await responder(p, C.missoes[id].etapas[k], modo === 'certo'); await botao(p, 'Verificar').click(); }
}
// a primeira etapa de cada tipo de exercício e cada modelo de bancada
const M = (id, k, modo) => ({ seed: idx(id), acao: p => etapa(p, id, k, modo) });
const primeira = tipo => { for (const id of C.ordem) { const k = C.missoes[id].etapas.findIndex(e => e.tipo === tipo || e.modelo === tipo); if (k >= 0) return [id, k]; } return null; };

const telas = {
  'início vazio': { rota: '#/' },
  'início com progresso': { seed: 14, rota: '#/' },
  'início concluído': { seed: 36, proj: true, rota: '#/' },
  'mundo': { seed: 1, rota: '#/mundo/1' },
  'abertura da missão': { seed: 0, rota: '#/missao/m01a' },
  'dialogo sair': { seed: 0, acao: async p => { await etapa(p, 'm01a', 1, null); await p.locator('.foco-fechar').click(); } },
  'fim de missão': { seed: 0, acao: p => jogarMissao(p, BASE, 'm01a') },
  'fim de mundo': { seed: 2, acao: p => jogarMissao(p, BASE, 'm01c') },
  'revisão': { seed: 6, rota: '#/revisao' },
  'diagnóstico': { rota: '#/diagnostico' },
  'diagnóstico, parte 1': { rota: '#/diagnostico/1' },
  'projeto fechado': { seed: 3, rota: '#/projeto' },
  'projeto aberto': { seed: 36, rota: '#/projeto' },
  'projeto, passo 1': { seed: 36, acao: async p => { await p.goto(`${BASE}#/projeto`); await p.locator('.comunidades label').first().click(); await botao(p, 'Começar o projeto').click(); } },
  'parecer do projeto': { seed: 36, acao: p => fazerProjeto(p, BASE, 0) },
  'certificado': { seed: 36, proj: true, rota: '#/certificado' },
  'certificado incompleto': { seed: 10, rota: '#/certificado' },
  'bancada livre': { seed: 14, rota: '#/oficina' },
  'abelha': { seed: 0, rota: '#/abelha' },
  'caderno': { seed: 10, rota: '#/diario' },
  'selos': { seed: 10, rota: '#/conquistas' },
  'ajustes': { seed: 0, acao: async p => { await p.goto(`${BASE}#/`); await p.locator('.topo-acoes .botao-icone:not(.conta-btn)').first().click(); await p.locator('dialog.ajustes').waitFor(); } },
  'conta': { seed: 0, acao: async p => { await p.goto(`${BASE}#/`); await p.locator('.conta-btn').click(); await p.locator('dialog.conta').waitFor(); } },
  'início em inglês': { rota: '?lang=en#/' },
  'ementa': { pagina: 'ementa/' },
  'ementa em inglês': { pagina: 'ementa/?lang=en' },
  'aulas': { pagina: 'aulas/' },
  'aula 01': { pagina: 'aulas/01/' },
  'aula 12': { pagina: 'aulas/12/' },
  '404': { pagina: '404.html' },
  'erro ao abrir': { seed: 0, rota: '#/', bloquear: '**/js/jogo/missao.js' },
  'sem armazenamento': { seed: 0, rota: '#/', semArmazem: true },
};
for (const tipo of ['escolha', 'multipla', 'classificar', 'ordenar', 'numero']) {
  const a = primeira(tipo); if (!a) continue;
  telas[`pergunta (${tipo})`] = M(a[0], a[1], null);
  telas[`acerto (${tipo})`] = M(a[0], a[1], 'certo');
  if (tipo === 'escolha') telas[`erro (${tipo})`] = M(a[0], a[1], 'errado');
}
for (const id of C.ordem) C.missoes[id].etapas.forEach((e, k) => { if (e.tipo === 'lab' && !telas[`bancada ${e.modelo}`]) telas[`bancada ${e.modelo}`] = M(id, k, null); });

// conferência dentro da página (texto cortado, fora da janela e palavra partida)
function medir() {
  const out = [], W = innerWidth;
  const curto = t => t.replace(/\s+/g, ' ').trim().slice(0, 36);
  const nome = el => (el.closest('[class]')?.getAttribute('class') || el.tagName).split(' ')[0];
  const oculto = el => { for (let e = el; e && e !== document.documentElement; e = e.parentElement) { if (e.classList?.contains('visualmente-oculto') || e.classList?.contains('sep-fim')) return true; const r = e.getBoundingClientRect?.(); if (r && r.width <= 1 && r.height <= 1) return true; } return false; };
  const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = andar.nextNode(); n; n = andar.nextNode()) {
    const t = n.textContent; if (!t.trim()) continue;
    const el = n.parentElement; if (!el || el.closest('script, style, noscript, [hidden], dialog:not([open])')) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const caixas = [...rg.getClientRects()].filter(q => q.width > .5 && q.height > .5);
    if (!caixas.length || oculto(el)) continue;
    // fora da página de propósito (o link "Pular para o conteúdo" fica acima do topo até receber o foco)
    if (caixas.every(q => q.bottom + scrollY < 0 || q.right + scrollX < 0)) continue;
    // cortado por um ancestral (o primeiro com rolagem encerra a busca nesse eixo)
    let rolaX = false, rolaY = false, cortado = null;
    for (let a = el; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const ca = getComputedStyle(a), ox = ca.overflowX, oy = ca.overflowY, ra = a.getBoundingClientRect();
      const cortaX = !rolaX && /hidden|clip/.test(ox), cortaY = !rolaY && /hidden|clip/.test(oy);
      if (cortaX || cortaY) {
        for (const q of caixas) {
          if (cortaX && (q.left < ra.left - 1.5 || q.right > ra.right + 1.5)) { cortado = a; break; }
          if (cortaY && (q.top < ra.top - 1.5 || q.bottom > ra.bottom + 1.5)) { cortado = a; break; }
        }
        if (cortado) break;
      }
      if (/auto|scroll/.test(ox)) rolaX = true;
      if (/auto|scroll/.test(oy)) rolaY = true;
    }
    // recortado por uma forma (clip-path no próprio elemento ou no ::before/::after que desenha o contorno):
    // o texto tem de ficar dentro da área de conteúdo, senão encosta nas pontas do hexágono ou some
    if (!cortado) for (let a = el, k = 0; a && k < 4 && a !== document.body; a = a.parentElement, k++) {
      const ca = getComputedStyle(a), forma = x => x.clipPath && x.clipPath !== 'none' && !/^inset\(50%/.test(x.clipPath);
      const ps = ['::before', '::after'].map(p => getComputedStyle(a, p)).filter(x => x.content !== 'none' && x.position === 'absolute');
      if (!forma(ca) && !ps.some(forma)) continue;
      const ra = a.getBoundingClientRect(), px = v => parseFloat(v) || 0;
      const esq = ra.left + px(ca.borderLeftWidth) + px(ca.paddingLeft) * .5, dir = ra.right - px(ca.borderRightWidth) - px(ca.paddingRight) * .5;
      if (caixas.some(q => q.left < esq - 1 || q.right > dir + 1)) { cortado = a; break; }
    }
    if (cortado) out.push(`texto cortado por .${nome(cortado)}: "${curto(t)}"`);
    else if (!rolaX && caixas.some(q => q.right > W + 1.5 || q.left < -1.5)) out.push(`texto fora da janela: "${curto(t)}"`);
    // palavra partida entre duas linhas
    for (const m of t.matchAll(/\p{L}[\p{L}\p{M}]+/gu)) {
      const r2 = document.createRange(); r2.setStart(n, m.index); r2.setEnd(n, m.index + m[0].length);
      const linhas = new Set([...r2.getClientRects()].filter(q => q.width > .5).map(q => Math.round(q.top)));
      if (linhas.size > 1) { out.push(`palavra partida "${m[0]}" em .${nome(el)}`); break; }
    }
  }
  // rolagem lateral: a página nunca rola para o lado; uma caixa só pode rolar se avisa (data-rola) e pode receber o foco
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`a página rola para o lado (${document.documentElement.scrollWidth}px em ${innerWidth}px)`);
  for (const a of document.body.querySelectorAll('*')) {
    const ca = getComputedStyle(a); if (!/auto|scroll/.test(ca.overflowX) || a.scrollWidth <= a.clientWidth + 1 || !a.getClientRects().length) continue;
    if (!a.hasAttribute('data-rola') || a.tabIndex < 0) out.push(`conteúdo escondido à direita de .${nome(a)} (${a.scrollWidth}px em ${a.clientWidth}px)`);
  }
  return [...new Set(out)];
}

let problemas = 0, conferidas = 0;
const b = await chromium.launch();
const tamanhos = [['computador', 1280, 800], ['celular', 390, 844], ['estreito', 320, 640]].filter(x => !so || x[0] === so);
for (const [nomeTela, tl] of Object.entries(telas)) {
  if (filtro && !filtro.test(nomeTela)) continue;
  for (const [disp, w, hh] of tamanhos) {
    const ctx = await b.newContext({ viewport: { width: w, height: hh }, locale: 'pt-BR', bypassCSP: true, reducedMotion: 'reduce' });
    await ctx.route(/\/honeybee-auto\//, r => r.continue({ url: r.request().url().replace('/honeybee-auto/', '/') }));
    if (tl.seed != null) await ctx.addInitScript(([s, k]) => { if (!sessionStorage.getItem('semeado')) { localStorage.setItem(k, s); sessionStorage.setItem('semeado', '1'); } }, [semente(tl.seed, tl.proj), CHAVE]);
    if (tl.bloquear) await ctx.route(tl.bloquear, r => r.abort());
    if (tl.semArmazem) await ctx.addInitScript(() => { Storage.prototype.setItem = function () { throw new Error('QuotaExceededError'); }; });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000);
    const rot = `${disp} · ${nomeTela}`;
    try {
      if (tl.pagina) await p.goto(BASE + tl.pagina);
      else if (tl.rota) await p.goto(BASE + tl.rota);
      else await tl.acao(p);
      await p.locator('h1, .fim, dialog[open]').first().waitFor();
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(450);
      const achados = await p.evaluate(medir);
      conferidas++;
      if (achados.length) { problemas += achados.length; for (const a of achados) console.log(`✗ ${rot}: ${a}`); }
      else console.log(`✓ ${rot}`);
    } catch (e) { problemas++; console.log(`✗ ${rot}: não abriu (${e.message.split('\n')[0]})`); }
    await ctx.close();
  }
}
await b.close();
console.log(problemas ? `\nlayout: ${problemas} problemas em ${conferidas} telas conferidas` : `\nlayout: ${conferidas} telas conferidas, nenhum texto cortado e nenhuma palavra partida.`);
if (problemas) process.exitCode = 1;
