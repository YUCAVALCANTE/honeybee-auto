// Toda resposta de número é aceita escrita como as pessoas escrevem, nos dois idiomas:
// "1.249,25", "R$ 1.249,25", "1249,25" (PT) e "1,249.25", "1249.25" (EN). E erro continua erro.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leituras, lerNumero, confere } from '../js/jogo/numeros.js';

const J = JSON.parse(readFileSync(new URL('../conteudo/jogo.json', import.meta.url)));
const achados = [];
(function andar(o, onde) {
  if (Array.isArray(o)) o.forEach((x, i) => andar(x, `${onde}/${i}`));
  else if (o && typeof o === 'object') { if (o.tipo === 'numero') achados.push([onde, o]); for (const [k, v] of Object.entries(o)) andar(v, `${onde}/${k}`); }
})(J, '');
assert.ok(achados.length >= 20, `achou ${achados.length} exercícios de número`);

const casas = v => (Number.isInteger(v) ? 0 : String(v).split('.')[1].length);
const fmt = (v, loc, agrupar) => new Intl.NumberFormat(loc, { minimumFractionDigits: casas(v), maximumFractionDigits: casas(v), useGrouping: agrupar }).format(v);
let n = 0;
for (const [onde, ex] of achados) {
  const un = typeof ex.unidade === 'object' ? ex.unidade : { pt: ex.unidade || '', en: ex.unidade || '' };
  for (const [lingua, loc] of [['pt', 'pt-BR'], ['en', 'en-US']]) {
    const formas = [fmt(ex.resposta, loc, true), fmt(ex.resposta, loc, false)];
    const u = un[lingua] || '';
    const escritas = new Set(formas.flatMap(f => [f, u === 'R$' ? `R$ ${f}` : `${f} ${u}`.trim(), u === 'R$' ? `R$${f}` : `${f}${u}`]));
    for (const e of escritas) { n++; assert.ok(confere(leituras(e, lingua), ex), `${onde} (${lingua}): "${e}" deveria valer ${ex.resposta}`); }
    // o número errado não passa, nem o "lido pela metade" (1.249 no lugar de 1.249,25)
    const errado = ex.resposta * 10 + 7;
    assert.ok(!confere(leituras(fmt(errado, loc, true), lingua), ex), `${onde} (${lingua}): ${errado} não pode valer`);
    if (!Number.isInteger(ex.resposta) && ex.resposta >= 1000) assert.ok(!confere(leituras(fmt(Math.trunc(ex.resposta), loc, true), lingua), ex), `${onde}: a parte inteira sozinha não vale`);
  }
}

// casos de borda da leitura
const caso = (txt, lingua, esperado) => assert.deepEqual(leituras(txt, lingua), esperado, `"${txt}" (${lingua})`);
caso('1.249,25', 'pt', [1249.25]); caso('1,249.25', 'en', [1249.25]); caso('1,249.25', 'pt', [1249.25]); caso('1.249,25', 'en', [1249.25]);
caso('R$ 1.249,25', 'pt', [1249.25]); caso('R$ 239', 'pt', [239]); caso('98,6 %', 'pt', [98.6]); caso('98.6%', 'en', [98.6]);
caso('2.880', 'pt', [2880, 2.88]); caso('2,880', 'en', [2880, 2.88]); caso('2,880', 'pt', [2.88, 2880]); caso('1.249.250', 'pt', [1249250]);
caso('2 880', 'pt', [2880]); caso('2\u00a0880,5', 'pt', [2880.5]); caso('-3,5', 'pt', [-3.5]); caso('', 'pt', []); caso('abc', 'pt', []);
caso('1.2.3,4.5', 'pt', []); caso('12,5', 'pt', [12.5]); caso('0,25', 'en', [0.25]);
assert.equal(lerNumero('1.250,50'), 1250.5); assert.equal(lerNumero('1,250.50', 'en'), 1250.5);
console.log(`numeros ok: ${achados.length} respostas, ${n} escritas aceitas em PT e EN, erros recusados.`);
