// Renderiza a maquete da tela de pergunta.
// Computador (1440 x 900): com a peça B escolhida (mostra a seleção e o botão ativo).
// Celular (390 px, página inteira): antes da escolha ("Escolha uma peça" e o botão desabilitado, fixo no rodapé).
// Uso: node maquete.js pasta_de_saida
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const out = process.argv[2] || '/tmp';
  const modelo = fs.readFileSync(path.resolve(__dirname, 'maquete/pergunta.html'), 'utf8');
  const estado = (escolhida) => modelo.replace('SEL_B', escolhida ? 'sel' : '').replace('CHK_B', escolhida ? 'checked' : '')
    .replace('DICA', escolhida ? '' : 'Escolha uma peça').replace('BTN', escolhida ? '' : 'disabled');
  const arq = (nome, html) => { const f = path.resolve(__dirname, 'maquete', nome); fs.writeFileSync(f, html); return 'file://' + f; };
  const b = await chromium.launch();
  let p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(arq('.escolhida.html', estado(true))); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(out, 'tela-pergunta.png') });
  p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await p.goto(arq('.inicio.html', estado(false))); await p.waitForTimeout(400);
  const alt = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.setViewportSize({ width: 390, height: alt }); await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(out, 'tela-pergunta-celular.png'), fullPage: true });
  await b.close();
  for (const n of ['.escolhida.html', '.inicio.html']) fs.unlinkSync(path.resolve(__dirname, 'maquete', n));
})();
