// A posição na tela não entrega a resposta: as opções de escolha única e de "marque todas" aparecem na ordem de
// js/jogo/ordem.js (fixa por pergunta). Este teste mede a tela, não o conteúdo, que continua com as posições originais
// (o progresso guarda essas posições).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ordemNaTela, chaveDe } from '../js/jogo/ordem.js';

const J = JSON.parse(readFileSync(new URL('../conteudo/jogo.json', import.meta.url)));
const unicas = [], multiplas = [];
for (const [id, m] of Object.entries(J.missoes)) for (const e of [...(m.etapas || []), m.transf, ...(m.revisao || [])]) {
  if (e?.tipo === 'escolha') unicas.push([id, e.opcoes, e.opcoes.findIndex(o => o.certa)]);
  if (e?.tipo === 'multipla') multiplas.push([id, e.opcoes]);
}
for (const d of (J.projeto?.comunidades || []).flatMap(c => c.decisoes)) if (d.opcoes) { const p = d.opcoes.map(o => o.pontos); unicas.push(['projeto', d.opcoes, p.indexOf(Math.max(...p))]); }

// a ordem é uma permutação, fixa (a mesma a cada chamada) e nunca a original
for (const [, ops] of [...unicas, ...multiplas]) {
  const o = ordemNaTela(chaveDe(ops), ops.length);
  assert.deepEqual([...o].sort((a, b) => a - b), [...ops.keys()], 'é permutação');
  assert.deepEqual(ordemNaTela(chaveDe(ops), ops.length), o, 'é fixa');
  assert.ok(o.some((x, i) => x !== i), 'não é a ordem do conteúdo');
}

// escolha única: nenhuma posição da tela concentra as certas
const n = unicas.length, pos = [0, 0, 0, 0, 0];
for (const [, ops, certa] of unicas) pos[ordemNaTela(chaveDe(ops), ops.length).indexOf(certa)]++;
const tres = unicas.filter(([, ops]) => ops.length === 3).length;
console.log(`${n} perguntas de escolha única; certa na tela em A ${pos[0]}, B ${pos[1]}, C ${pos[2]}${pos[3] ? `, D ${pos[3]}` : ''}`);
for (const k of [0, 1, 2]) {
  assert.ok(pos[k] / n >= 0.22, `poucas certas na posição ${'ABC'[k]} da tela (${pos[k]} de ${n})`);
  assert.ok(pos[k] / n <= 0.42, `certas demais na posição ${'ABC'[k]} da tela (${pos[k]} de ${n})`);
}
assert.ok(tres > 0);

// marque todas: as certas não podem ser sempre as primeiras da tela (no máximo 1 em 4 perguntas)
let primeiras = 0, ponta = 0;
for (const [id, ops] of multiplas) {
  const tela = ordemNaTela(chaveDe(ops), ops.length), k = ops.filter(o => o.certa).length;
  if (tela.slice(0, k).every(i => ops[i].certa)) { primeiras++; console.log(`  ${id}: as ${k} certas são as primeiras da tela`); }
  const fim = tela.slice(-k).every(i => ops[i].certa); if (fim) console.log(`  ${id}: as ${k} certas são as últimas da tela`);
  if (fim || tela.slice(0, k).every(i => ops[i].certa)) ponta++;
}
console.log(`${multiplas.length} perguntas de marcar várias; certas todas no começo da tela em ${primeiras}`);
assert.ok(primeiras <= Math.floor(multiplas.length / 4), `as certas abrem a lista em ${primeiras} de ${multiplas.length}`);
assert.ok(ponta <= Math.floor(multiplas.length / 4), `as certas formam um bloco numa ponta em ${ponta} de ${multiplas.length}`);
console.log('ordem ok: a posição na tela não entrega a resposta.');
