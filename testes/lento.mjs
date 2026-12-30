// Rede lenta: o jogo abre mesmo no Slow 3G do DevTools (2000 ms, 400 kbps) e no GPRS. Aos 10 s aparece o aviso
// "Ainda carregando…" com "Tentar de novo", sem cancelar o download; quando o jogo chega, o aviso some.
// "Tentar de novo" numa rede lenta também abre o jogo. Serve o repositório com gzip, como o GitHub Pages.
// Uso: node testes/lento.mjs   (não precisa de servidor: sobe o próprio)
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  const f = path.join(RAIZ, u);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(''); }
  const ext = path.extname(f), buf = fs.readFileSync(f), gz = /gzip/.test(q.headers['accept-encoding'] || '') && !['.png', '.jpg', '.woff2'].includes(ext);
  r.writeHead(200, { 'content-type': TIPOS[ext] || 'application/octet-stream', ...(gz ? { 'content-encoding': 'gzip' } : {}), 'cache-control': 'max-age=600' });
  r.end(gz ? zlib.gzipSync(buf) : buf);
}).listen(0);
const BASE = `http://localhost:${srv.address().port}/`;

let falhas = 0, oks = 0;
const ok = (cond, msg) => { if (cond) oks++; else { falhas++; console.log('  FALHOU:', msg); } console.log(`  ${cond ? '✓' : '✗'} ${msg}`); };
const b = await chromium.launch();
const situacao = p => p.evaluate(() => (document.querySelector('.entrada h1') ? 'abriu' : document.querySelector('.erro-carga') ? 'erro' : document.getElementById('aviso-lento') ? 'aviso' : 'carregando')).catch(() => 'navegando');

async function rodar(nome, latencia, kbps, limite, tentarDeNovo = false) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, locale: 'pt-BR' });
  await ctx.route(/supabase\.co|\/code-fauna\//, r => r.fulfill({ status: 404, body: '' }));
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: latencia, downloadThroughput: kbps * 1000 / 8, uploadThroughput: kbps * 1000 / 8 });
  const t0 = Date.now();
  await p.goto(BASE, { waitUntil: 'commit', timeout: 120000 });
  let viuAviso = false, avisoEm = null, fim = 'nada', clicou = false;
  while (Date.now() - t0 < limite) {
    await p.waitForTimeout(250);
    const s = await situacao(p);
    if (s === 'aviso' && !viuAviso) { viuAviso = true; avisoEm = Date.now() - t0; }
    if (s === 'aviso' && tentarDeNovo && !clicou) { clicou = true; await p.locator('#aviso-lento button').click(); continue; }
    if (s === 'abriu' || s === 'erro') { fim = s; break; }
  }
  const tempo = Date.now() - t0;
  ok(fim === 'abriu', `${nome}: o jogo abre (${fim} em ${(tempo / 1000).toFixed(1)} s)`);
  if (tempo > 10500) ok(viuAviso && avisoEm <= 10000, `${nome}: aviso "Ainda carregando…" em até 10 s (${avisoEm} ms)`);
  if (tentarDeNovo) ok(clicou, `${nome}: "Tentar de novo" foi usado e o jogo abriu depois`);
  if (fim === 'abriu') ok(await p.locator('#aviso-lento').count() === 0, `${nome}: o aviso some quando o jogo chega`);
  await ctx.close();
}

await rodar('Slow 3G (2000 ms, 400 kbps)', 2000, 400, 120000);
await rodar('Slow 3G com "Tentar de novo"', 2000, 400, 180000, true);
await rodar('GPRS (500 ms, 50 kbps)', 500, 50, 300000);
srv.close(); await b.close();
console.log(`lento: ${oks} verificações certas, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
