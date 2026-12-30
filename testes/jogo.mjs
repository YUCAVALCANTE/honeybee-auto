// Joga o Honeybee.auto inteiro pela interface, no Chromium: as 36 missões em ordem (com cada tipo de exercício; os
// bancadas recebem a solução do conteúdo), erra de propósito para ver o retorno, usa as dicas,
// confere a decisão perigosa, o favo, o caderno, os selos, a revisão, o "Já sei um pouco", o projeto final e o certificado; também PT/EN e celular. Uso: node testes/jogo.mjs http://localhost:8765/
import { createRequire } from 'module';
import { C, CHAVE, jogarMissao, fazerProjeto, responder, botao, opcao } from './ajudante.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
let falhas = 0, oks = 0;
const ok = (c, m) => { if (c) oks++; else { falhas++; console.log('  FALHOU:', m); } };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
const p = await ctx.newPage(); p.setDefaultTimeout(6000);
const erros = [];
p.on('pageerror', e => erros.push(e.message));
p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) erros.push(m.text()); });

// início
await p.goto(BASE);
await p.locator('.entrada h1').waitFor();
// a Honeybee da abertura: o desenho carrega e fica inteiro dentro da prancha (nenhuma asa sai cortada pela borda)
const cortados = await p.evaluate(async () => {
  const ruins = [];
  const vis = [...document.querySelectorAll('.prancha svg')].filter(s => s.getBoundingClientRect().width > 0);
  if (!vis.length) return ['sem prancha visível'];
  for (const sv of vis) {
    const ims = [...sv.querySelectorAll('image')].filter(i => /honey\.svg$/.test(i.getAttribute('href')));
    if (!ims.length) ruins.push('sem a Honeybee');
    for (const i of ims) {
      const im = new Image(); im.src = i.getAttribute('href'); try { await im.decode(); } catch { ruins.push('não carregou'); continue; }
      if (!im.naturalWidth) ruins.push('imagem vazia');
      const r = i.getBoundingClientRect(), f = sv.getBoundingClientRect();
      if (r.left < f.left - 1 || r.top < f.top - 1 || r.right > f.right + 1 || r.bottom > f.bottom + 1) ruins.push('passa da borda');
    }
  }
  return ruins;
});
ok(!cortados.length, `a Honeybee aparece inteira em todos os quadros: ${cortados}`);
ok(await p.locator('.mapa .peca').count() === 12, 'o favo tem os 12 mundos');
ok(await p.locator('.mapa .peca.fechado').count() === 11, 'só o primeiro mundo aberto no começo');
ok(await p.locator('.final:not(.aberta)').count() === 1, 'projeto final fechado no começo');
await p.goto(`${BASE}#/projeto`); await p.locator('main .papel h1').waitFor();
ok(/36/.test(await p.locator('main .papel').textContent()), 'o projeto fechado diz quanto falta');
await p.goto(`${BASE}#/`); await p.locator('.entrada h1').waitFor();
ok(await p.locator('.voltar-cf[href="/code-fauna/"]').count() === 1, 'botão de voltar à Code Fauna no topo');
ok(await p.locator('a[href="/code-fauna/privacidade/"]').count() === 1, 'link de privacidade no rodapé');

// primeira missão: errar, pedir dica, depois acertar
const m1 = C.missoes.m01a;
await p.goto(`${BASE}#/missao/m01a`);
await botao(p, 'Começar a missão').click();
await botao(p, 'Verificar').click();
ok(await p.locator('.retorno.aviso').count() === 1, 'verificar sem escolher avisa');
await responder(p, m1.etapas[0], false);
await botao(p, 'Verificar').click();
ok(await p.locator('.retorno.nao').count() === 1, 'resposta errada mostra o retorno de erro');
ok((await p.locator('.balao').textContent()).length > 10, 'a Honeybee dá a primeira dica sozinha depois do erro');
await p.locator('.piso-botoes .btn').first().click();
await p.locator('.piso-botoes .btn').first().click();
ok(await p.locator('.foco-corpo .raciocinio .rac-tit').count() === 1 && (await p.locator('.raciocinio').textContent()).length > 40, 'a última dica mostra o raciocínio inteiro na folha');
// sair no meio da missão pede confirmação; "continuar" fica na missão
await p.locator('.foco-fechar').click();
ok(await p.locator('dialog.sair-dialogo[open]').count() === 1, 'o ✕ no meio da missão pede confirmação');
await p.locator('dialog.sair-dialogo button', { hasText: 'Continuar na missão' }).click();
ok(await p.locator('dialog.sair-dialogo[open]').count() === 0 && /#\/missao\/m01a/.test(p.url()), 'continuar fecha o diálogo e fica na missão');

// decisão perigosa: cortar a conferência com o caixa para a simulação, e a Jade avisa
await p.evaluate(([m, k]) => { const e = JSON.parse(localStorage.getItem(k)); if (e?.missoes?.[m]) { e.missoes[m].passo = 0; localStorage.setItem(k, JSON.stringify(e)); } }, ['m01a', CHAVE]);
await p.goto(`${BASE}?d=1#/missao/m01a`); await botao(p, 'Começar a missão').click();
await responder(p, m1.etapas[0]); await botao(p, 'Verificar').click(); await botao(p, 'Seguir').click();
await p.locator('.bancada').waitFor();
ok(await p.locator('.fv-etapa').count() === m1.etapas[1].cenario.etapas.length, 'o mapa mostra um favo por etapa');
await p.locator('.bn-liga label', { hasText: 'Conferir com o caixa' }).click();
ok(await p.locator('.bn-alerta .fala-jade').count() === 1, 'cortar o controle para a simulação e a Jade avisa');
ok(await p.locator('.fv-etapa.cortada').count() === 1, 'a etapa cortada aparece riscada');
await botao(p, 'Verificar').click();
ok(/perigosa/.test(await p.locator('.retorno.nao').textContent()), 'verificar com decisão perigosa explica o risco');
await p.locator('.bn-liga label', { hasText: 'Conferir com o caixa' }).click();
ok(await p.locator('.bn-alerta .fala').count() === 0, 'devolver o controle tira o aviso');
await responder(p, m1.etapas[1]);
ok(await p.locator('.bn-alerta .fala').count() === 0 && await p.locator('.bn-metas li.ok').count() === m1.etapas[1].metas.length, 'com a solução, o aviso some e as metas ficam feitas');
// o favo de eventos: uma célula por evento, com estado em texto, e a lista com o motivo de cada um
{ const id = C.ordem.find(x => C.missoes[x].etapas.some(e => e.modelo === 'fluxo')), k = C.missoes[id].etapas.findIndex(e => e.modelo === 'fluxo'), lab = C.missoes[id].etapas[k];
  await jogarMissao(p, BASE, C.ordem[0]); // libera a próxima
  for (const x of C.ordem.slice(1, C.ordem.indexOf(id))) await jogarMissao(p, BASE, x);
  await p.evaluate(([m, k]) => { const e = JSON.parse(localStorage.getItem(k)); if (e?.missoes?.[m]) { e.missoes[m].passo = 0; localStorage.setItem(k, JSON.stringify(e)); } }, [id, CHAVE]);
  await p.goto(`${BASE}?f=1#/missao/${id}`); await botao(p, 'Começar a missão').click();
  for (let j = 0; j < k; j++) { await responder(p, C.missoes[id].etapas[j]); await botao(p, 'Verificar').click(); await botao(p, 'Seguir').click(); }
  await p.locator('.bancada').waitFor();
  ok(await p.locator('.fv-favo-ev li.fv-c').count() === lab.cenario.eventos.length, `${id}: uma célula por evento`);
  ok(await p.locator('.fv-lista li').count() === lab.cenario.eventos.length, `${id}: a lista diz o motivo de cada evento`);
  ok((await p.locator('.fv-favo-ev li .fv-st').allTextContents()).every(t => t.trim().length > 1), `${id}: cada célula tem o estado escrito`);
  ok(await p.locator('.fv-passos li').count() === (lab.cenario.passos || []).length, `${id}: os passos do fluxo viram favos`); }

// todas as missões, em ordem
const tipos = new Set();
for (const id of C.ordem) {
  await jogarMissao(p, BASE, id, { aoExercicio: ex => tipos.add(ex.tipo) });
  const pronto = id.endsWith('c'), t1 = (await p.locator('.fim h1').textContent()).replace(/\u00a0/g, ' '); // o espaço que segura a última palavra conta como espaço
  // as missões do mundo 1 já foram feitas uma vez acima: jogar de novo com o mundo cheio mostra o favo cheio
ok(pronto ? t1.endsWith('se encheu de mel!') : C.missoes[id].mundo === 1 ? t1.endsWith('se encheu de mel!') || t1 === 'Missão concluída' : t1 === 'Missão concluída', `${id} concluída (${t1})`);
  // o nome acessível é o mesmo texto visível (WCAG 2.5.3): "Próximo mundo" quando a próxima missão é de outro mundo
  const prox = C.ordem[C.ordem.indexOf(id) + 1];
  ok(await botao(p, !prox ? 'Projeto final' : C.missoes[prox].mundo !== C.missoes[id].mundo ? 'Próximo mundo' : 'Próxima missão').count() === 1, `${id}: botão para seguir`);
}
ok(['escolha', 'multipla', 'classificar', 'ordenar', 'lab', 'numero'].every(t => tipos.has(t)), `todos os tipos jogados (${[...tipos].join(', ')})`);
const st = await p.evaluate(k => JSON.parse(localStorage.getItem(k)), CHAVE);
ok(C.ordem.length === 36 && C.ordem.every(id => st.missoes[id]?.concluida), 'progresso salvo com as 36 missões');
ok(st.xp > 1000, `XP acumulado (${st.xp})`);

// favo cheio, mundo, caderno
await p.goto(BASE); await p.locator('.entrada h1').waitFor();
ok(await p.locator('.mapa .peca.pronto').count() === 12, 'os 12 mundos cheios de mel');
ok(await p.locator('.final.aberta').count() === 1, 'projeto final aberto');
await p.goto(`${BASE}#/mundo/5`); await p.locator('.sumario li').first().waitFor();
ok(await p.locator('.sumario li.concluida').count() === 3, 'mundo 5 com as 3 missões concluídas');
await p.goto(`${BASE}#/diario`); await p.locator('.medida-mundo').first().waitFor();
ok(await p.locator('.medida-mundo').count() === 12, 'caderno com os 12 mundos');

// projeto final e certificado
await fazerProjeto(p, BASE);
ok((await p.locator('.foco-corpo h1').textContent()).replace(/\u00a0/g, ' ').includes('fluxo entregue'), 'projeto final aprovado com as melhores decisões');
ok(await p.locator('.folha-plano table tbody tr').count() >= 6, 'o relatório traz o mapa de antes e depois');
await p.goto(`${BASE}#/conquistas`);
ok(await p.locator('.selos li.ganho').count() >= 6, 'selos ganhos');
await p.goto(`${BASE}#/certificado`);
await p.locator('.certificado').waitFor();
ok((await p.locator('.cert-texto').textContent()).includes('36 missões'), 'certificado com as 36 missões');

// bancada livre: uma semana de pedidos, sem metas; o que se mexe fica no aparelho. A página da abelha de verdade
await p.goto(`${BASE}#/oficina`); await p.locator('.oficina .bancada').waitFor();
ok(await p.locator('.oficina .fv-favo-ev li.fv-c').count() === 16, 'a bancada livre mostra uma célula por pedido da semana');
ok(await p.locator('.oficina .bn-metas li').count() === 0, 'a bancada livre não tem metas');
await p.locator('.oficina .pl-op', { hasText: 'Evento' }).click();
await p.locator('.oficina .bn-liga label', { hasText: 'Chave de idempotência' }).click();
ok(await p.locator('.oficina .fv-c-ignorado').count() === 2, 'com evento e chave, os dois reenvios viram cópias ignoradas');
await p.reload(); await p.locator('.oficina .bancada').waitFor();
ok(await p.locator('.oficina .fv-c-ignorado').count() === 2, 'a bancada livre fica guardada no aparelho');
ok(await p.evaluate(() => { const k = JSON.parse(localStorage.getItem('honeybee-auto:oficina')); return k.v.chave === true && k.v.gatilho === 'evento'; }), 'guardada em honeybee-auto:oficina');
await p.locator('.oficina .acoes .btn').click();
ok(await p.locator('.oficina .fv-c-ignorado').count() === 0, 'voltar ao fluxo do Gui desfaz tudo');
await p.goto(`${BASE}#/abelha`); await p.locator('.papel h1').waitFor();
ok(await p.locator('.papel .verbete').count() >= 5, 'a abelha de verdade tem os verbetes');

// falha ao baixar o conteúdo: avisa e deixa tentar de novo
{ const c3 = await b.newContext({ locale: 'pt-BR' }), f = await c3.newPage(); p.setDefaultTimeout(6000); let cai = true;
  await f.route('**/conteudo/jogo.json*', r => cai ? r.abort() : r.continue());
  await f.goto(BASE); await f.locator('.erro-carga').waitFor(); cai = false; await f.locator('.erro-carga button').click();
  ok(await f.locator('.mapa').waitFor({ timeout: 5000 }).then(() => true, () => false), 'tentar de novo carrega o jogo'); await c3.close(); }

// revisão (fichas vencidas: volta a data de conclusão em 2 dias)
await p.evaluate(k => { const e = JSON.parse(localStorage.getItem(k)); for (const m of Object.values(e.missoes)) if (m.concluidaEm) m.concluidaEm -= 2 * 86400000; localStorage.setItem(k, JSON.stringify(e)); }, CHAVE);
await p.goto(`${BASE}#/revisao`); await p.reload();
await p.locator('.foco-corpo h1').waitFor();
ok(await p.locator('.foco-corpo .fichas label').count() >= 3, 'revisão mostra uma ficha');

// "Já sei um pouco" num navegador limpo libera o ato 2
const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR', isMobile: true, hasTouch: true });
const q = await ctx2.newPage(); p.setDefaultTimeout(6000);
q.on('pageerror', e => erros.push(e.message));
await q.goto(`${BASE}#/diagnostico/2`);
const ato2 = C.mundos.filter(m => m.ato === 2);
for (const id of [0, 1, 2, 3].map(k => ato2[k % ato2.length].missoes[(k + Math.floor(k / ato2.length)) % 2])) {
  const ex = C.missoes[id].revisao[0];
  await opcao(q.locator('.foco-corpo'), ex.opcoes.findIndex(o => o.certa)).click();
  await q.locator('.piso-botoes .btn').click();
}
await q.goto(BASE);
await q.locator('.entrada h1').waitFor();
ok(await q.locator('.mapa a[href="#/mundo/5"]').count() === 1, 'diagnóstico liberou o ato 2');
ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'celular sem rolagem lateral');

// inglês
await q.goto(`${BASE}?lang=en`);
await q.locator('.entrada h1').waitFor();
ok(/Start|Continue/.test(await q.locator('.entrada .btn').textContent()), 'inglês pelo ?lang=en');
ok(await q.evaluate(() => document.documentElement.lang) === 'en', 'lang="en" no html');

ok(!erros.length, 'sem erros de JavaScript: ' + erros.join(' | '));
await b.close();
console.log(`jogo: ${oks} verificações certas, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
