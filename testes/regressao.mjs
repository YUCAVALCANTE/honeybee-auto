// Regressões do QA de 30/12/2026, no navegador. Cada bloco reproduz um achado e falha se ele voltar.
// Uso: node testes/regressao.mjs http://localhost:8765/   (servidor na raiz do repositório)
import { createRequire } from 'module';
import { C, CHAVE, responder, botao, opcao } from './ajudante.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');

let falhas = 0, oks = 0;
const ok = (cond, msg) => { if (cond) oks++; else { falhas++; console.log('  FALHOU:', msg); } };
const feita = () => ({ etapas: { 0: { pista: 0, demo: false, em: 1 } }, transf: { pista: 0, demo: false, em: 1 }, concluida: true, concluidaEm: 1, passo: 0, previsoes: {}, erros: [] });
const ate = n => ({ v: 1, ajustes: {}, missoes: Object.fromEntries(C.ordem.slice(0, n).map(id => [id, feita()])), licoes: {}, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], antesVisto: true, diagnostico: false, xp: 0 });
const b = await chromium.launch();
async function abrir({ estado, lang = 'pt', largura = 1280, altura = 900, cores } = {}) {
  const ctx = await b.newContext({ viewport: { width: largura, height: altura }, locale: lang === 'en' ? 'en-US' : 'pt-BR', forcedColors: cores || 'none' });
  await ctx.route(/supabase\.co|\/code-fauna\//, r => r.fulfill({ status: 404, body: '' }));
  if (estado !== undefined) await ctx.addInitScript(([k, s]) => { if (!localStorage.getItem('teste:semeado')) { localStorage.setItem('teste:semeado', '1'); localStorage.setItem(k, s); } }, [CHAVE, typeof estado === 'string' ? estado : JSON.stringify(estado)]);
  const p = await ctx.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message));
  return { ctx, p, erros };
}

// 1) número escrito como as pessoas escrevem, nos dois idiomas (missão 5b: R$ 1.249,25)
for (const [lang, entradas] of [['pt', ['1.249,25', 'R$ 1.249,25', '1249,25']], ['en', ['1,249.25', 'R$ 1,249.25', '1249.25']]]) {
  const { ctx, p, erros } = await abrir({ estado: ate(C.ordem.indexOf('m05b')), lang });
  for (const v of entradas) {
    await p.goto(`${BASE}?lang=${lang}#/missao/m05b`); await p.reload();
    await p.locator('.piso-botoes .btn').first().click();
    await p.locator('input.num-campo').fill(v);
    await p.locator('.piso-botoes .btn.laranja').click();
    ok(await p.locator('.retorno.ok').waitFor({ timeout: 3000 }).then(() => true, () => false), `m05b (${lang}): "${v}" é a resposta certa`);
  }
  await p.goto(`${BASE}?lang=${lang}#/missao/m05b`); await p.reload();
  await p.locator('.piso-botoes .btn').first().click();
  await p.locator('input.num-campo').fill(lang === 'pt' ? '1.249' : '1,249');
  await p.locator('.piso-botoes .btn.laranja').click();
  ok(await p.locator('.retorno:not(.ok)').first().waitFor({ timeout: 3000 }).then(() => true, () => false), `m05b (${lang}): o valor lido pela metade continua errado`);
  ok(!erros.length, `sem erros: ${erros.join(' | ')}`);
  await ctx.close();
}

// 2) projeto final: sair e recarregar voltam do mesmo passo, com as escolhas
{
  const { ctx, p, erros } = await abrir({ estado: ate(C.ordem.length) });
  await p.goto(`${BASE}#/projeto`);
  await p.locator('.comunidades label').nth(1).click();
  await botao(p, 'Começar o projeto').click();
  const ds = C.projeto.comunidades[1].decisoes;
  for (let k = 0; k < 4; k++) {
    const d = ds[k];
    await p.locator('.foco-corpo h1').waitFor();
    if (d.lab) await responder(p, d.lab);
    else await opcao(p.locator('.foco-corpo'), d.opcoes.reduce((m, o, i) => (o.pontos > d.opcoes[m].pontos ? i : m), 0)).click();
    await botao(p, 'Registrar').click();
  }
  const tema = async () => (await p.locator('.foco-corpo .kicker').textContent()).trim();
  const quinto = await tema();
  await p.locator('.foco-fechar').click();
  await p.locator('dialog.sair-dialogo .btn.branco').click();
  await p.goto(`${BASE}#/projeto`);
  await p.locator('.foco-corpo h1').waitFor();
  ok(await tema() === quinto, `ao voltar, o projeto continua do passo 5 (${await tema()})`);
  await p.reload(); await p.locator('.foco-corpo h1').waitFor();
  ok(await tema() === quinto, 'recarregando, continua do mesmo passo');
  const g = await p.evaluate(k => JSON.parse(localStorage.getItem(k)).missoes['projeto-final']?.rascunho, CHAVE);
  ok(g?.i === 4 && g.escolhas.length === 4, 'os 4 passos ficam no progresso (que vai para a conta)');
  // termina e confere que a nota usa as escolhas guardadas
  for (let k = 4; k < ds.length; k++) {
    const d = ds[k];
    await p.locator('.foco-corpo h1').waitFor();
    if (d.lab) await responder(p, d.lab);
    else await opcao(p.locator('.foco-corpo'), d.opcoes.reduce((m, o, i) => (o.pontos > d.opcoes[m].pontos ? i : m), 0)).click();
    await botao(p, 'Registrar').click();
  }
  await p.locator('.parecer').waitFor();
  ok(/Nota: (\d+)/.test(await p.locator('.fim-xp').textContent()) && +(await p.locator('.fim-xp').textContent()).match(/Nota: (\d+)/)[1] >= C.projeto.minimo, 'com os passos retomados, o projeto é aprovado');
  await p.goto(`${BASE}#/`); await p.goto(`${BASE}#/projeto`); await p.locator('.foco-corpo h1').waitFor();
  ok(await botao(p, 'Começar o projeto').count() === 1, 'depois de entregue, o projeto abre do começo');
  ok(!erros.length, `sem erros: ${erros.join(' | ')}`);
  await ctx.close();
}

// 6) progresso estragado por dentro (JSON válido): nenhuma tela em branco
for (const ruim of ['{"v":1,"missoes":{},"dias":null}', '{"v":1,"missoes":{"m01a":null}}', '{"v":1,"missoes":null}', '{"v":1,"missoes":"x"}', '{"v":1,"missoes":{"m01a":{"etapas":null,"passo":"x"}},"revisao":[],"meta":null,"xp":"x"}']) {
  const { ctx, p, erros } = await abrir({ estado: ruim });
  for (const rota of ['#/', '#/missao/m01a', '#/mundo/1', '#/certificado', '#/conquistas', '#/revisao']) {
    await p.goto(BASE + rota); await p.reload();
    await p.locator('main .carregando').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    ok(await p.locator('main h1').first().waitFor({ timeout: 5000 }).then(() => true, () => false), `${ruim} em ${rota}: a tela abre`);
    ok(!/Essa tela não abriu/.test(await p.locator('main').textContent()), `${ruim} em ${rota}: abre a tela de verdade (não a de erro)`);
  }
  ok(!erros.length, `${ruim}: sem erros (${erros.join(' | ')})`);
  await ctx.close();
}

// 13) endereços que não levam a uma tela aberta explicam o que houve
{
  const { ctx, p, erros } = await abrir({ estado: ate(3) });
  for (const [rota, padrao] of [['#/diagnostico/9', /parte que não existe/], ['#/missao/m09a', /ainda está fechada/], ['#/mundo/99', /não existe/], ['#/mundo/9', /ainda está fechado/], ['#/missao/naoexiste', /não existe/]]) {
    await p.goto(BASE + rota); await p.reload();
    await p.locator('main .carregando').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    const abriu = await p.locator('main h1').first().waitFor({ timeout: 5000 }).then(() => true, () => false);
    const texto = (await p.locator('main').textContent().catch(() => '')).replace(/\s+/g, ' ');
    ok(abriu, `${rota}: a tela abre`);
    ok(padrao.test(texto), `${rota}: explica o que houve (${padrao}): ${texto.slice(0, 120)}`);
  }
  ok(!erros.length, `rotas: sem erros (${erros.join(' | ')})`);
  await ctx.close();
}

// 14) link "pular" num idioma só
for (const lang of ['pt', 'en']) {
  const { ctx, p } = await abrir({ estado: ate(0), lang });
  await p.goto(`${BASE}?lang=${lang}`); await p.locator('main .carregando').waitFor({ state: 'detached', timeout: 8000 });
  ok((await p.locator('.pular').textContent()).trim() === (lang === 'pt' ? 'Pular para o conteúdo' : 'Skip to content'), `link pular só em ${lang}`);
  await ctx.close();
}

// 7) alto contraste: as células do "classificar", as fichas e os botões têm moldura visível
{
  const id = C.ordem.find(i => C.missoes[i].etapas.some(e => e.tipo === 'classificar'));
  const { ctx, p } = await abrir({ estado: ate(C.ordem.indexOf(id)), cores: 'active' });
  await p.goto(`${BASE}#/missao/${id}`); await p.locator('.piso-botoes .btn').first().click();
  for (let k = 0; k < 6 && !(await p.locator('.gaveta-op').count()); k++) { await responder(p, C.missoes[id].etapas[k]); await botao(p, 'Verificar').click(); await botao(p, 'Seguir').click(); }
  const bordas = await p.evaluate(() => ['.gaveta-op', '.piso-botoes .btn'].map(sel => [...document.querySelectorAll(sel)].every(el => { const c = getComputedStyle(el); return parseFloat(c.borderTopWidth) >= 1 && c.borderTopStyle !== 'none' && el.getBoundingClientRect().width >= 24; })));
  ok(bordas[0], 'forced-colors: cada célula do "classificar" tem moldura');
  ok(bordas[1], 'forced-colors: os botões têm moldura');
  await ctx.close();
}

// 8) certificado impresso deitado cabe em 1 página A4 (nome de 80 caracteres)
for (const lang of ['pt', 'en']) {
  const e = ate(C.ordem.length); e.missoes['projeto-final'] = { ...feita(), nota: 92 };
  const { ctx, p } = await abrir({ estado: e, lang });
  await p.goto(`${BASE}?lang=${lang}#/certificado`); await p.locator('#cert-nome').fill('Maria Aparecida dos Santos Albuquerque Cavalcanti de Vasconcelos Bragança Filho');
  for (const deitado of [false, true]) {
    const pdf = await p.pdf({ format: 'A4', landscape: deitado, printBackground: true });
    const paginas = (pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) || []).length;
    ok(paginas === 1, `certificado ${deitado ? 'deitado' : 'em pé'} (${lang}): ${paginas} página(s)`);
  }
  await ctx.close();
}

// 9) ementa nas larguras do meio: pelo menos 25 caracteres por linha no texto da abertura
for (const w of [740, 768, 800, 860, 960]) {
  const { ctx, p } = await abrir({ largura: w });
  await p.goto(`${BASE}ementa/`);
  const cpl = await p.evaluate(() => { const el = document.querySelector('.capa .lead') || document.querySelector('.capa p'); const r = document.createRange(); r.selectNodeContents(el); const linhas = new Set([...r.getClientRects()].map(q => Math.round(q.top))).size; return el.textContent.trim().length / linhas; });
  ok(cpl >= 25, `ementa em ${w} px: ${cpl.toFixed(0)} caracteres por linha`);
  await ctx.close();
}

// 15) números da prancha da abelha com pelo menos 12 px na tela em 320 px
{
  const { ctx, p } = await abrir({ largura: 320, altura: 800, estado: ate(0) });
  await p.goto(`${BASE}#/abelha`); await p.locator('main .carregando').waitFor({ state: 'detached', timeout: 8000 }); await p.locator('main h1').first().waitFor();
  const menor = await p.evaluate(() => Math.min(...[...document.querySelectorAll('svg text')].filter(t => t.getClientRects().length && t.getBoundingClientRect().width).map(t => { const s = t.ownerSVGElement; return parseFloat(getComputedStyle(t).fontSize) * s.getBoundingClientRect().width / s.viewBox.baseVal.width; })));
  ok(menor >= 12, `texto de SVG na página A abelha em 320 px: menor ${menor.toFixed(1)} px`);
  await ctx.close();
}

// N1) projeto em duas abas: quando a outra aba registra, a aba em uso não pula; aparece a faixa com "Ir para o passo N"
// e o que a pessoa está marcando fica. N2) "Trocar de operação" confirma, descarta o rascunho e abre uma rodada nova.
{
  const { ctx, p, erros } = await abrir({ estado: ate(C.ordem.length) });
  const ds = C.projeto.comunidades[0].decisoes;
  const melhor = d => d.opcoes.reduce((m, o, i) => (o.pontos > d.opcoes[m].pontos ? i : m), 0);
  const registrar = async (pg, k) => { const d = ds[k]; await pg.locator('.foco-corpo h1').waitFor(); if (d.lab) await responder(pg, d.lab); else await opcao(pg.locator('.foco-corpo'), melhor(d)).click(); await botao(pg, 'Registrar').click(); };
  const tema = async pg => (await pg.locator('.foco-corpo .kicker').first().textContent()).replace(/\s+/g, ' ').trim();
  const rasc = pg => pg.evaluate(k => JSON.parse(localStorage.getItem(k)).missoes['projeto-final']?.rascunho, CHAVE);
  await p.goto(`${BASE}#/projeto`); await p.locator('.comunidades label').nth(0).click(); await botao(p, 'Começar o projeto').click();
  // vai até um passo de escolha, para ter o que marcar
  const k = ds.findIndex((x, j) => j >= 1 && !x.lab);
  for (let j = 0; j < k; j++) await registrar(p, j);
  const q = await ctx.newPage(); q.on('pageerror', e => erros.push(e.message));
  await q.goto(`${BASE}#/projeto`); await q.locator('.foco-corpo h1').waitFor();
  ok(await tema(q) === await tema(p), 'a segunda aba retoma no mesmo passo');
  const d = ds[k], marcada = melhor(d) === 0 ? 1 : 0;
  ok(!d.lab, `o passo ${k + 1} é de escolha`);
  await opcao(p.locator('.foco-corpo'), marcada).click();                // a pessoa marca uma opção na aba A
  const antes = await tema(p);
  await registrar(q, k);                                                  // a aba B registra o mesmo passo
  ok(await p.locator('.pf-aviso').waitFor({ timeout: 5000 }).then(() => true, () => false), 'N1: a aba em uso mostra a faixa de aviso');
  ok(await tema(p) === antes, 'N1: a aba em uso não pula de passo');
  ok(await opcao(p.locator('.foco-corpo'), marcada).locator('input').isChecked(), 'N1: o que a pessoa marcou continua marcado');
  const ir = p.locator('.pf-aviso button');
  ok(new RegExp(`Ir para o passo ${k + 2}`).test(await ir.textContent()), `N1: o botão leva ao passo ${k + 2} (${await ir.textContent()})`);
  await ir.click();
  ok(await tema(p) === await tema(q), 'N1: "Ir para o passo" leva ao passo da outra aba');
  // N2: trocar de operação
  const r1 = await rasc(p);
  await p.locator('.pf-trocar button').click();
  const dlg = p.locator('dialog[open]');
  ok(/será descartado/.test((await dlg.textContent()).replace(/\s+/g, ' ')), 'N2: o diálogo avisa que o rascunho atual será descartado');
  await dlg.getByRole('button', { name: 'Continuar este rascunho' }).click();
  ok((await rasc(p)).i === r1.i && await tema(p) === await tema(q), 'N2: "Continuar este rascunho" não muda nada');
  await p.locator('.pf-trocar button').click();
  await p.locator('dialog[open]').getByRole('button', { name: 'Descartar e trocar' }).click();
  ok(await botao(p, 'Começar o projeto').count() === 1, 'N2: depois de confirmar, volta à abertura para escolher a operação');
  const r2 = await rasc(p);
  ok(r2.rodada === (r1.rodada || 1) + 1 && r2.com === null && r2.i === 0, `N2: o rascunho foi descartado numa rodada nova (${JSON.stringify(r2).slice(0, 80)})`);
  await p.locator('.comunidades label').nth(1).click(); await botao(p, 'Começar o projeto').click();
  ok((await tema(p)).startsWith((await p.locator('.foco-corpo .kicker').first().textContent()).split('·')[0].trim()) && (await rasc(p)).com === C.projeto.comunidades[1].id, 'N2: o projeto recomeça com a outra operação');
  // a aba B, com o rascunho antigo na tela, registra: não traz o rascunho velho de volta
  await registrar(q, k + 1).catch(() => {});
  await q.waitForTimeout(500);
  const r3 = await rasc(p);
  ok(r3.rodada === r2.rodada && r3.com === C.projeto.comunidades[1].id && r3.i === 0, `N2: a aba com o rascunho descartado não o traz de volta (${JSON.stringify(r3).slice(0, 80)})`);
  ok(/foi trocado em outro aparelho ou aba/.test((await q.locator('.foco-corpo').textContent()).replace(/\s+/g, ' ')), 'N2: a outra aba avisa que o rascunho foi trocado');
  ok(!erros.length, `projeto em duas abas: sem erros (${erros.join(' | ')})`);
  await ctx.close();
}

await b.close();
console.log(`regressao: ${oks} verificações certas, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
