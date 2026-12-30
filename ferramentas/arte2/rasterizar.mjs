// Rasteriza SVG ou HTML em PNG no Chromium (Playwright), com as fontes do próprio repositório.
// Uso: node rasterizar.mjs lista.json   onde a lista é [{ "src": "/caminho/arquivo.svg|html", "out": "/caminho/saida.png", "w": 32, "h": 32 }]
import fs from 'fs';
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const lista = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const b = await chromium.launch();
for (const it of lista) {
  const p = await b.newPage({ viewport: { width: it.w, height: it.h }, deviceScaleFactor: 1 });
  if (it.src.endsWith('.svg')) {
    const svg = fs.readFileSync(it.src, 'utf8');
    await p.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${it.w}" height="${it.h}" `)}</body></html>`);
  } else await p.goto(pathToFileURL(it.src).href);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(150);
  await p.screenshot({ path: it.out, omitBackground: !!it.transparente, clip: { x: 0, y: 0, width: it.w, height: it.h } });
  await p.close();
}
await b.close();
