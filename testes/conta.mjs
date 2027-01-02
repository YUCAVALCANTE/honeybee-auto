// Conta opcional no navegador, com o Supabase simulado (nenhuma requisição real sai daqui). A biblioteca de login é a
// de verdade, a mesma que o site serve, e passa pela CSP da página: se ela faltar ou for trocada, este teste falha.
// 1) js/vendor/supabase.js existe e é a cópia oficial do supabase-js (SHA-256 conferido).
// 2) Quem não entra não baixa a biblioteca nem faz requisição de conta.
// 3) "Entrar" carrega a biblioteca e leva ao login com PKCE, com a volta para o jogo.
// 4) Com uma sessão guardada (como a de outro jogo), o jogo abre conectado, lê e grava o progresso na nuvem.
// 5) Sem a tabela no banco, o jogo segue com o progresso no aparelho e sobe tudo quando a tabela passa a existir.
// 6 a 9) Sair sem gravar, duas abas, dois aparelhos e apagar na conta.
// 10) Sair com a conta sem responder oferece, em até 6 s, sair mantendo o progresso.
// 11) O progresso de uma pessoa nunca entra na conta de outra.
// 12 e 13) O que chega de outra aba ou da conta nunca refaz a tela em uso.
// 14) Armazenamento bloqueado ou cheio mostra aviso visível.
// 15) Arquivo que falha na abertura mostra "Tentar de novo".
// 16) Conta que não responde: nunca diz "sincronizado" sem ter lido, e avisa em até 10 s.
// 17) O nome do certificado sai junto com a pessoa (Sair).
// 18) Arquivo da abertura pendurado (sem resposta) também mostra "Tentar de novo" em até 10 s.
// 19) Projeto final em dois aparelhos: o desatualizado nunca faz a conta voltar passos; ele adota o mais avançado e avisa.
// Uso: node testes/conta.mjs http://localhost:8765/   (servidor na raiz do repositório)
import { createRequire } from 'module';
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { C, responder, opcao } from './ajudante.mjs';

const require = createRequire(import.meta.url);

const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SB = 'https://mssudkzjvzbbdnlwnxso.supabase.co';
const SESSAO = 'sb-mssudkzjvzbbdnlwnxso-auth-token';
const TABELA = fs.readFileSync(path.join(RAIZ, 'js/jogo/conta.js'), 'utf8').match(/const TABELA = '(\w+)'/)[1];

// Pacote @supabase/supabase-js do npm, arquivo dist/umd/supabase.js. Ao atualizar a biblioteca, troque os dois valores.
const VERSAO = '2.119.2';
const SHA256 = '8816af04d9915dbba1882d6f84f0b402dc40268063a63d9c66d24f52f371c263';

let falhas = 0, oks = 0;
const ok = (cond, msg) => { if (cond) oks++; else { falhas++; console.log('  FALHOU:', msg); } };
const fim = () => { console.log(`conta: ${oks} verificações certas, ${falhas} falhas`); process.exit(falhas ? 1 : 0); };

// 1) o arquivo
const lib = path.join(RAIZ, 'js/vendor/supabase.js');
if (!fs.existsSync(lib)) { ok(false, 'js/vendor/supabase.js não existe: sem ele ninguém consegue entrar na conta'); fim(); }
ok(createHash('sha256').update(fs.readFileSync(lib)).digest('hex') === SHA256, `js/vendor/supabase.js não é a cópia oficial do supabase-js ${VERSAO}`);

const { chromium } = require('playwright');
const b = await chromium.launch();

// nuvem: { existe, dados } imita a tabela do jogo; sem a tabela, o banco responde 404 (PGRST205)
async function abrir(preparar, nuvem = { existe: true, dados: null }) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
  const erros = [], pedidos = [];
  await ctx.route(SB + '/**', async r => {
    const q = r.request(), u = q.url();
    pedidos.push(`${q.method()} ${u.slice(SB.length)}`);
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (u.includes('/auth/v1/settings')) return r.fulfill({ headers: cors, json: { external: { google: true, github: true, azure: false } } });
    if (u.includes('/auth/v1/authorize')) return r.fulfill({ contentType: 'text/html', body: '<p>login simulado</p>' });
    if (u.includes(`/rest/v1/${TABELA}`)) {
      if (!nuvem.existe) return r.fulfill({ status: 404, headers: cors, json: { code: 'PGRST205', message: `Could not find the table 'public.${TABELA}' in the schema cache` } });
      if (nuvem.travar) { await new Promise(ok => setTimeout(ok, 15000)); return r.abort().catch(() => {}); }   // conta que não responde
      // a linha tem "atualizado", como no banco; gravar com ?atualizado=eq.X só vale se a linha ainda tem esse X
      // (outro aparelho que grava no meio troca o "atualizado": quem gravaria por cima recebe 0 linhas e lê de novo)
      const linha = () => ({ dados: nuvem.dados, atualizado: nuvem.atualizado || 'v0' });
      if (q.method() === 'GET') return r.fulfill({ headers: cors, json: nuvem.dados ? [linha()] : [] });
      if (nuvem.falhaGravar) return r.fulfill({ status: 503, headers: cors, json: { message: 'fora do ar' } });
      const pedido = [].concat(q.postDataJSON())[0], cond = new URL(u).searchParams.get('atualizado');
      if (q.method() === 'PATCH' && cond && cond !== `eq.${linha().atualizado}`) return r.fulfill({ headers: cors, json: [] });
      if (q.method() === 'POST' && nuvem.dados && !/merge-duplicates/.test(q.headers().prefer || '')) return r.fulfill({ status: 409, headers: cors, json: { code: '23505', message: 'duplicate key' } });
      nuvem.dados = pedido.dados; nuvem.atualizado = pedido.atualizado; nuvem.gravacoes = (nuvem.gravacoes || 0) + 1;
      return r.fulfill({ status: q.method() === 'POST' ? 201 : 200, headers: cors, json: [{ atualizado: nuvem.atualizado }] });
    }
    return r.fulfill({ status: 404, headers: cors, json: {} });
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => erros.push(e.message));
  p.on('request', r => { if (/\/vendor\/supabase\.js/.test(r.url())) pedidos.push('biblioteca'); });
  if (preparar) await p.addInitScript(...preparar);
  await p.goto(BASE);
  await p.locator('.conta-btn').first().waitFor();
  return { ctx, p, erros, pedidos };
}

// 2 e 3) sem conta, e depois "Entrar"
{
  const { ctx, p, erros, pedidos } = await abrir();
  await p.waitForTimeout(800);
  ok(!pedidos.length, `sem conta, nada de login é carregado (${pedidos.join(', ')})`);
  await p.locator('.conta-btn').first().click();
  const github = p.getByRole('button', { name: 'Entrar com GitHub' });
  await github.waitFor();
  ok(await p.getByRole('button', { name: 'Entrar com Google' }).count() === 1, 'a janela mostra o Google');
  ok(await p.getByRole('button', { name: 'Entrar com Microsoft' }).count() === 0, 'a janela esconde o provedor desligado');
  await github.click();
  const foi = await p.waitForURL(/\/auth\/v1\/authorize/, { timeout: 10000 }).then(() => true, () => false);
  ok(foi, '"Entrar com GitHub" leva para a página de login');
  if (foi) {
    const u = new URL(p.url());
    ok(u.searchParams.get('provider') === 'github', 'o login é o do GitHub');
    ok(u.searchParams.get('redirect_to') === BASE, `a volta é para o jogo (${u.searchParams.get('redirect_to')})`);
    ok(!!u.searchParams.get('code_challenge'), 'o login usa PKCE');
  }
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

const espera = async (cond, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await cond()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
const agora = Math.floor(Date.now() / 1000), b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const user = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'teste@example.com', user_metadata: { full_name: 'Pessoa Teste' }, app_metadata: { provider: 'github' } };
const sessao = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, role: 'authenticated', exp: agora + 3600 })}.teste`, refresh_token: 'teste', token_type: 'bearer', expires_in: 3600, expires_at: agora + 3600, user };

// 4) sessão guardada
{
  const { ctx, p, erros, pedidos } = await abrir([([k, s]) => localStorage.setItem(k, s), [SESSAO, JSON.stringify(sessao)]]);
  const dentro = await p.locator('.conta-btn.dentro').first().waitFor({ timeout: 10000 }).then(() => true, () => false);
  ok(dentro, 'com sessão guardada, o jogo abre conectado');
  // o botão mostra a conta logo; a leitura e a gravação vêm em seguida (a janela diz "Sincronizando…" até a confirmação)
  ok(await espera(() => pedidos.some(x => x.startsWith(`GET /rest/v1/${TABELA}`))), 'lê o progresso da nuvem');
  ok(await espera(() => pedidos.some(x => x.startsWith(`POST /rest/v1/${TABELA}`))), 'grava o progresso na nuvem');
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

const guardado = p => p.evaluate(() => JSON.parse(localStorage.getItem('honeybee-auto:v1')));
const entrarCom = (dados, extra = {}) => [([k, s, d]) => { if (sessionStorage.semeado) return; sessionStorage.semeado = 1; localStorage.setItem(k, s); localStorage.setItem('honeybee-auto:v1', d); }, [SESSAO, JSON.stringify(sessao), JSON.stringify({ v: 1, ajustes: {}, licoes: {}, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], xp: 0, ...extra, missoes: dados })]];
const feita = em => ({ etapas: { 0: { pista: 0, demo: false, em }, 1: { pista: 0, demo: false, em } }, transf: { pista: 0, demo: false, em }, concluida: true, concluidaEm: em, passo: 0, previsoes: {}, erros: [] });
const COLLIE = Date.UTC(2026, 11, 29, 14), STARLING = Date.UTC(2026, 11, 30, 12);

// 5) a tabela ainda não existe
{
  const nuvem = { existe: false, dados: null };
  const { ctx, p, erros, pedidos } = await abrir(entrarCom({ m01a: feita(STARLING) }), nuvem);
  await p.locator('.conta-btn.dentro').first().waitFor();
  ok(await espera(() => pedidos.some(x => x.startsWith(`GET /rest/v1/${TABELA}`))), 'sem a tabela, o jogo tenta ler');
  await p.waitForTimeout(600);
  ok(!pedidos.some(x => /^(POST|PATCH) \/rest\/v1\/progresso/.test(x)), 'sem conseguir ler, não grava por cima de nada');
  ok((await guardado(p)).missoes.m01a?.concluida === true, 'sem a tabela, o progresso continua no aparelho');
  await p.locator('.conta-btn').first().click();
  ok(/continua\s+salvo\s+neste\s+aparelho/.test(await p.locator('dialog.conta').textContent()), 'a janela da conta avisa que está salvo só no aparelho');
  await p.keyboard.press('Escape');
  await p.goto(`${BASE}#/missao/m01b`);
  ok(await p.locator('.foco-corpo').first().waitFor({ timeout: 8000 }).then(() => true, () => false), 'sem a tabela, a missão abre');
  // a tabela passa a existir, já com progresso de outro aparelho: junta os dois
  nuvem.existe = true; nuvem.dados = { v: 1, missoes: { m02a: feita(STARLING) } };
  await p.goto(BASE); await p.reload();
  ok(await espera(() => nuvem.dados.missoes.m01a?.concluida), 'com a tabela criada, o progresso do aparelho sobe');
  ok(nuvem.dados.missoes.m02a?.concluida === true, 'e não apaga o que já estava na conta');
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

// Módulo de estado do próprio jogo, dentro da página (o mesmo que o jogo usa)
// op: ['feita', id] marca a missão concluída e grava; ['passo', id] avança um passo; ['apagar'] apaga neste aparelho; silencioso não avisa a conta
const comEstado = (p, op, silencioso = false) => p.evaluate(async ([url, [o, id], sil]) => {
  const E = await import(url);
  if (o === 'apagar') return E.limparProgresso();
  if (o === 'feita') E.missao(id).concluida = true; else E.missao(id).passo = 1;
  E.salvar(sil);
}, [`${BASE}js/jogo/estado.js`, op, silencioso]);

// 6) "Sair" sem conseguir gravar na conta não apaga o progresso do aparelho
{
  const nuvem = { existe: true, dados: null };
  const { ctx, p, erros } = await abrir(entrarCom({ m01a: feita(STARLING) }), nuvem);
  await p.locator('.conta-btn.dentro').first().waitFor();
  await espera(() => nuvem.dados?.missoes?.m01a);
  nuvem.falhaGravar = true;
  await comEstado(p, ['feita', 'm02a'], true);
  await p.locator('.conta-btn').first().click();
  await p.getByRole('button', { name: 'Sair' }).click();
  await p.waitForTimeout(800);
  const g = await guardado(p);
  ok(g.missoes.m01a?.concluida && g.missoes.m02a?.concluida, '"Sair" com a conta fora do ar mantém no aparelho o que não subiu');
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

// 7) duas abas: a antiga não grava por cima da nova; "Apagar" numa aba não volta pela outra
{
  const { ctx, p } = await abrir();
  const q = await ctx.newPage(); await q.goto(BASE); await q.locator('.conta-btn').first().waitFor();
  await comEstado(p, ['feita', 'm01a']);
  await comEstado(q, ['feita', 'm02a']);
  let g = await guardado(p);
  ok(g.missoes.m01a?.concluida && g.missoes.m02a?.concluida, 'duas abas: o que cada uma fez fica guardado');
  await comEstado(p, ['apagar']);
  await comEstado(q, ['passo', 'm03a']);
  g = await guardado(p);
  ok(!g.missoes.m01a && !g.missoes.m02a, 'apagar numa aba não volta quando a outra grava');
  await ctx.close();
}

// 8) dois aparelhos: o que ficou aberto não apaga da nuvem o que o outro fez
{
  const nuvem = { existe: true, dados: { v: 1, missoes: { m01a: feita(STARLING) } } };
  const { ctx, p } = await abrir(entrarCom({}), nuvem);
  await p.locator('.conta-btn.dentro').first().waitFor();
  await espera(async () => (await guardado(p)).missoes.m01a);
  nuvem.dados = { ...nuvem.dados, missoes: { ...nuvem.dados.missoes, m02a: feita(STARLING) } }; nuvem.atualizado = 'outro-aparelho';   // outro aparelho gravou (troca o "atualizado")
  await comEstado(p, ['feita', 'm03a']);
  ok(await espera(() => nuvem.dados.missoes.m03a?.concluida), 'o aparelho aberto grava o que fez');
  ok(nuvem.dados.missoes.m02a?.concluida && nuvem.dados.missoes.m01a?.concluida, 'e não apaga da nuvem o que o outro aparelho fez');
  await ctx.close();
}

// 9) conectado, "Apagar meu progresso" apaga também na conta e não volta ao recarregar
{
  const nuvem = { existe: true, dados: { v: 1, missoes: { m01a: feita(STARLING) } } };
  const { ctx, p, erros } = await abrir(entrarCom({}), nuvem);
  await p.locator('.conta-btn.dentro').first().waitFor();
  await espera(async () => (await guardado(p)).missoes.m01a);
  await p.locator('.topo button[aria-label="Ajustes"], .topo .botao-icone[aria-label*="juste"]').first().click();
  const bt = p.getByRole('button', { name: /Apagar meu progresso no Honeybee\.auto, neste aparelho e na conta/ });
  ok(await bt.count() === 1, 'conectado, o botão diz que apaga no aparelho e na conta');
  await bt.dblclick(); await p.waitForTimeout(700); ok(!!(await guardado(p)).missoes.m01a, 'duplo clique só pergunta, não apaga');
  await p.getByRole('button', { name: /Tem certeza/ }).click();
  ok(await espera(() => !nuvem.dados.missoes?.m01a), 'a conta fica sem o progresso apagado');
  await p.reload(); await p.locator('.conta-btn.dentro').first().waitFor(); await p.waitForTimeout(1200);
  ok(!(await guardado(p)).missoes.m01a, 'ao recarregar, o progresso apagado não volta');
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

// 10) "Sair" com a conta sem responder: em até 6 s oferece sair mantendo o progresso, e sair assim não apaga nada daqui
{
  const nuvem = { existe: true, dados: null };
  const { ctx, p, erros } = await abrir(entrarCom({ m01a: feita(STARLING) }), nuvem);
  await p.locator('.conta-btn.dentro').first().waitFor();
  await espera(() => nuvem.dados?.missoes?.m01a);
  nuvem.travar = true;
  await p.locator('.conta-btn').first().click();
  const t0 = Date.now();
  await p.getByRole('button', { name: 'Sair', exact: true }).click();
  const manter = p.getByRole('button', { name: 'Sair mantendo o progresso neste aparelho' });
  const veio = await manter.waitFor({ timeout: 9000 }).then(() => true, () => false);
  ok(veio && Date.now() - t0 < 8000, `sem resposta da conta, a opção de sair mantendo o progresso aparece em até 6 s (${Date.now() - t0} ms)`);
  ok(/não confirmou/.test(await p.locator('dialog.conta').textContent()), 'a janela diz que a conta não confirmou');
  if (veio) await manter.click();
  ok(await espera(async () => await p.locator('.conta-btn.dentro').count() === 0, 5000), 'sair mantendo o progresso desconecta');
  ok((await guardado(p)).missoes.m01a?.concluida === true, 'e o progresso continua no aparelho');
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

// 11) o progresso de uma pessoa nunca entra na conta de outra: fica guardado à parte no aparelho
{
  const nuvem = { existe: true, dados: null };
  const { ctx, p, erros } = await abrir(entrarCom({ m01a: feita(STARLING) }, { dono: 'outra-pessoa' }), nuvem);
  await p.locator('.conta-btn.dentro').first().waitFor();
  await espera(() => nuvem.dados);
  await p.waitForTimeout(400);
  ok(!nuvem.dados?.missoes?.m01a, 'o progresso de outra pessoa não sobe para esta conta');
  ok(!(await guardado(p)).missoes.m01a, 'nem fica misturado no progresso desta conta');
  const aParte = await p.evaluate(() => JSON.parse(localStorage.getItem('honeybee-auto:v1:guardado:outra-pessoa') || 'null'));
  ok(aParte?.missoes?.m01a?.concluida === true, 'ele fica guardado à parte, para quando a outra pessoa voltar');
  // a outra pessoa volta: o dela é retomado
  await p.evaluate(async url => { const E = await import(url); E.juntarProgresso(null, true, 'outra-pessoa'); }, `${BASE}js/jogo/estado.js`);
  ok((await guardado(p)).missoes.m01a?.concluida === true, 'quando a pessoa certa entra, o progresso dela volta');
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

// 12) o que chega de outra aba nunca refaz a tela em uso
{
  const { ctx, p, erros } = await abrir();
  const q = await ctx.newPage(); await q.goto(BASE); await q.locator('.conta-btn').first().waitFor();
  await p.evaluate(() => { document.querySelector('main .mapa').dataset.marca = 'antes'; });
  await p.mouse.click(5, 300);    // a pessoa mexeu na tela
  await comEstado(q, ['feita', 'm01a']);
  const faixa = await p.locator('#progresso-novo').waitFor({ timeout: 4000 }).then(() => true, () => false);
  ok(await p.locator('main .mapa[data-marca="antes"]').count() === 1, 'o início em uso não é refeito quando outra aba grava');
  ok(faixa, 'aparece o aviso de progresso novo, com botão para mostrar');
  await p.getByRole('button', { name: 'Mostrar agora' }).click();
  ok(await p.locator('main .mapa[data-marca="antes"]').count() === 0 && await p.locator('main .mapa').count() === 1, '"Mostrar agora" refaz a tela quando a pessoa quer');
  // numa missão aberta, nada muda por baixo da pessoa
  await p.goto(`${BASE}#/missao/m01a`); await p.locator('.foco-corpo').first().waitFor();
  await p.evaluate(() => { document.querySelector('.foco-corpo').dataset.marca = 'antes'; });
  await comEstado(q, ['feita', 'm02a']);
  await p.waitForTimeout(600);
  ok(await p.locator('.foco-corpo[data-marca="antes"]').count() === 1, 'a missão aberta não é refeita quando outra aba grava');
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

// 13) o que chega da conta também não refaz a tela em uso (bancada livre com um número sendo digitado)
{
  const nuvem = { existe: true, dados: { v: 1, missoes: { m02a: feita(STARLING) } } };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
  let solta; const portao = new Promise(ok => { solta = ok; });
  await ctx.route(SB + '/**', async r => {
    const q = r.request(), u = q.url(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (u.includes(`/rest/v1/${TABELA}`)) { await portao; if (q.method() === 'GET') return r.fulfill({ headers: cors, json: [{ dados: nuvem.dados }] }); return r.fulfill({ status: 201, headers: cors }); }
    return r.fulfill({ status: 404, headers: cors, json: {} });
  });
  const p = await ctx.newPage();
  await p.addInitScript(...entrarCom({}));
  await p.goto(`${BASE}#/oficina`);
  const campo = p.locator('main input[inputmode], main input[type="number"], main input[type="text"]').first(); await campo.waitFor();
  await campo.fill('37');
  solta();
  await p.locator('.conta-btn.dentro').first().waitFor({ timeout: 8000 });
  await p.waitForTimeout(600);
  ok(await campo.inputValue() === '37', 'o progresso que chega da conta não apaga o que está sendo digitado');
  ok((await guardado(p)).missoes.m02a?.concluida === true, 'e o progresso da conta é juntado mesmo assim');
  await ctx.close();
}

// 14) armazenamento bloqueado ou cheio: aviso visível (na abertura e no meio do jogo)
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
  const p = await ctx.newPage();
  await p.addInitScript(() => { Storage.prototype.setItem = function () { throw new DOMException('cheio', 'QuotaExceededError'); }; });
  await p.goto(BASE); await p.locator('.conta-btn').first().waitFor();
  ok(await p.locator('#sem-armazem').isVisible().catch(() => false), 'armazenamento bloqueado na abertura mostra um aviso visível');
  await ctx.close();
  const ctx2 = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
  const r = await ctx2.newPage(); await r.goto(BASE); await r.locator('.conta-btn').first().waitFor();
  ok(await r.locator('#sem-armazem').count() === 0, 'com armazenamento, nenhum aviso');
  await r.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('cheio', 'QuotaExceededError'); }; });
  await comEstado(r, ['feita', 'm01a']);
  ok(await r.locator('#sem-armazem').isVisible().catch(() => false), 'armazenamento que enche no meio do jogo mostra o aviso');
  await ctx2.close();
}

// 15) qualquer arquivo que falhe na abertura mostra "Tentar de novo", e tentar de novo abre o jogo
for (const [arquivo, padrao] of [['um módulo do jogo', /\/js\/jogo\/missao\.js/], ['o conteúdo', /\/conteudo\/jogo\.json/]]) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
  let bloquear = true;
  await ctx.route(padrao, r => bloquear ? r.abort() : r.continue());
  const p = await ctx.newPage();
  await p.goto(BASE);
  const bt = p.getByRole('button', { name: 'Tentar de novo' });
  ok(await bt.waitFor({ timeout: 8000 }).then(() => true, () => false), `${arquivo} sem chegar: a abertura mostra "Tentar de novo"`);
  bloquear = false;
  await bt.click().catch(() => {});
  ok(await p.locator('.entrada h1').waitFor({ timeout: 10000 }).then(() => true, () => false), `${arquivo}: "Tentar de novo" abre o jogo quando o arquivo chega`);
  await ctx.close();
}

// 16) a conta não responde (leitura pendurada): "Sincronizando…", nunca "sincronizado", e aviso em até 10 s
{
  const nuvem = { existe: true, dados: null, travar: true };
  const { ctx, p, erros } = await abrir(entrarCom({ m01a: feita(STARLING) }), nuvem);
  const t0 = Date.now();
  await p.locator('.conta-btn.dentro').first().waitFor({ timeout: 8000 });
  await p.locator('.conta-btn').first().click();
  const antes = await p.locator('dialog.conta [role=status]').textContent();
  ok(!/sincronizado/i.test(antes), `antes de ler a conta, a janela não diz "sincronizado" (${antes})`);
  const avisou = await p.locator('#aviso-conta').waitFor({ timeout: 10000 - (Date.now() - t0) }).then(() => true, () => false);
  ok(avisou, `conta sem resposta: aviso visível em até 10 s (${Date.now() - t0} ms)`);
  ok(/Não deu para sincronizar/.test(await p.locator('dialog.conta [role=status]').textContent()), 'a janela aberta passa a dizer que não sincronizou');
  ok((await guardado(p)).missoes.m01a?.concluida === true, 'o progresso continua no aparelho');
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

// 17) Sair leva o nome do certificado junto: a próxima pessoa no aparelho não herda o nome de ninguém
{
  const nuvem = { existe: true, dados: null };
  const { ctx, p, erros } = await abrir(entrarCom({ m01a: feita(STARLING) }, { ajustes: { nome: 'Ana Alves de Souza Pereira' } }), nuvem);
  await p.locator('.conta-btn.dentro').first().waitFor();
  ok((await guardado(p)).ajustes?.nome === 'Ana Alves de Souza Pereira', 'o nome está no aparelho enquanto Ana está na conta');
  await p.locator('.conta-btn').first().click();
  await p.getByRole('button', { name: 'Sair', exact: true }).click();
  await p.locator('dialog.conta').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
  ok(await espera(async () => (await guardado(p)).ajustes?.nome === undefined), 'depois de Sair, o nome do certificado não fica no aparelho');
  await p.goto(`${BASE}#/certificado`); await p.locator('h1').first().waitFor();
  ok(!/Ana Alves/.test(await p.locator('main').textContent()), 'o certificado não mostra o nome de quem saiu');
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

// 18) arquivo da abertura pendurado (o pedido não falha e não responde): "Tentar de novo" em até 10 s
for (const [arquivo, padrao] of [['o conteúdo', /\/conteudo\/jogo\.json/], ['o app.js', /\/js\/jogo\/app\.js/]]) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
  await ctx.route(padrao, () => { /* nunca responde */ });
  const p = await ctx.newPage();
  const t0 = Date.now();
  await p.goto(BASE, { waitUntil: 'commit' });
  const veio = await p.getByRole('button', { name: 'Tentar de novo' }).waitFor({ timeout: 10000 }).then(() => true, () => false);
  ok(veio, `${arquivo} pendurado: "Tentar de novo" em até 10 s (${Date.now() - t0} ms)`);
  await ctx.close();
}

// 19) projeto final em dois aparelhos (o roteiro do QA, projeto3.mjs): B registra o passo 1 e fica parado no 2;
// A retoma no 2 e vai até o 6; B, com a tela velha, registra o passo 2. A conta não pode voltar, e B segue do 6.
{
  const todas = Object.fromEntries(C.ordem.map(id => [id, feita(STARLING)]));
  const nuvem = { existe: true, dados: { v: 1, missoes: todas } };
  const ds = C.projeto.comunidades[0].decisoes;
  const melhor = d => d.opcoes.reduce((m, o, i) => (o.pontos > d.opcoes[m].pontos ? i : m), 0);
  const passos = async (p, de, ate) => { for (let k = de; k < ate; k++) { const d = ds[k]; await p.locator('.foco-corpo h1').waitFor(); if (d.lab) await responder(p, d.lab); else await opcao(p.locator('.foco-corpo'), melhor(d)).click(); await p.locator('.piso-botoes .btn', { hasText: 'Registrar' }).click(); } };
  const tema = async p => (await p.locator('.foco-corpo .kicker').first().textContent()).replace(/\s+/g, ' ').trim();
  const naNuvem = () => nuvem.dados.missoes['projeto-final']?.rascunho;
  const B = await abrir(entrarCom({}), nuvem);
  await B.p.locator('.conta-btn.dentro').first().waitFor();
  await espera(async () => Object.keys((await guardado(B.p)).missoes).length >= C.ordem.length);
  await B.p.goto(`${BASE}#/projeto`); await B.p.locator('.comunidades label').nth(0).click();
  await B.p.locator('.piso-botoes .btn', { hasText: 'Começar o projeto' }).click();
  await passos(B.p, 0, 1);
  ok(await espera(() => naNuvem()?.i === 1), 'B: o passo 1 chega na conta');
  const A = await abrir(entrarCom({}), nuvem);
  await A.p.locator('.conta-btn.dentro').first().waitFor();
  await espera(async () => (await guardado(A.p)).missoes['projeto-final']?.rascunho?.i === 1);
  await A.p.goto(`${BASE}#/projeto`); await A.p.locator('.foco-corpo h1').waitFor();
  const t2 = await tema(A.p);
  await passos(A.p, 1, 5);
  ok(await espera(() => naNuvem()?.i === 5), `A retoma no passo 2 (${t2}) e leva a conta ao passo 6`);
  const t6 = await tema(A.p);
  await passos(B.p, 1, 2);                                                       // B, com a tela velha no passo 2
  await espera(() => (nuvem.gravacoes || 0) > 0 && naNuvem()?.i >= 5, 3000);
  await B.p.waitForTimeout(1500);
  ok(naNuvem()?.i === 5 && naNuvem()?.escolhas?.length === 5, `B desatualizado não faz a conta voltar (rascunho.i = ${naNuvem()?.i})`);
  // B não pula sozinho (a tela em uso fica como está): aparece a faixa com "Ir para o passo 6"
  ok(await B.p.locator('.pf-aviso').waitFor({ timeout: 8000 }).then(() => true, () => false), 'B vê a faixa de que o projeto avançou em outro aparelho');
  ok(/avançou em outro aparelho/.test((await B.p.locator('.pf-aviso').textContent()).replace(/\s+/g, ' ')), 'a faixa diz que o projeto avançou em outro aparelho');
  await B.p.locator('.pf-aviso button', { hasText: 'Ir para o passo 6' }).click();
  ok(await espera(async () => (await tema(B.p)) === t6), `com o botão, B vai para o passo 6 (${await tema(B.p)})`);
  await A.p.reload(); await A.p.locator('.foco-corpo h1').waitFor();
  ok(await tema(A.p) === t6, 'A recarrega e continua no passo 6');
  // B na abertura (tela velha: sem o rascunho e sem conseguir ler a conta) clica em "Começar o projeto" quando a conta volta
  const semConta = r => r.abort();
  await B.ctx.route(/\/rest\/v1\//, semConta);
  await B.p.goto(`${BASE}#/`);
  await B.p.evaluate(() => { const k = 'honeybee-auto:v1', e = JSON.parse(localStorage.getItem(k)); delete e.missoes['projeto-final']; localStorage.setItem(k, JSON.stringify(e)); });
  await B.p.reload(); await B.p.goto(`${BASE}#/projeto`);
  const comecar = B.p.locator('.piso-botoes .btn', { hasText: 'Começar o projeto' });
  ok(await comecar.waitFor({ timeout: 5000 }).then(() => true, () => false), 'B está na abertura, com a tela velha');
  await B.p.locator('.comunidades label').nth(0).click(); await comecar.click();
  await B.ctx.unroute(/\/rest\/v1\//, semConta);
  await passos(B.p, 0, 1);                                                       // e registra o passo 1: agora a conta responde
  await B.p.waitForTimeout(3000);
  ok(naNuvem()?.i === 5, `"Começar o projeto" numa tela velha não faz a conta voltar (rascunho.i = ${naNuvem()?.i})`);
  ok(!A.erros.length && !B.erros.length, `sem erros nas páginas: ${[...A.erros, ...B.erros].join(' | ')}`);
  await A.ctx.close(); await B.ctx.close();
}

await b.close();
fim();
