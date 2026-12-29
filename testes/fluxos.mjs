// Confere os modelos de fluxos.js: casos pequenos da especificação, todas as bancadas do conteúdo (a posição inicial não passa, a solução passa) e o projeto final.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { MODELOS, cumpre, inicial, processo, fluxo, roi, plataforma } from '../js/jogo/fluxos.js';
const perto = (a, b, m, tol = 0.0051) => assert.ok(Math.abs(a - b) < tol, `${m || ''}: ${a} ≠ ${b}`);

// processo: cortar desperdício reduz, automatizar desperdício não reduz
const P = { etapas: [{ id: 'a', min: 100, tipo: 'valor' }, { id: 'b', min: 50, tipo: 'espera' }, { id: 'c', min: 30, tipo: 'transporte' }, { id: 'd', min: 20, tipo: 'controle' }] };
let o = processo(P, {});
assert.equal(o.min, 200); assert.equal(o.desperdicio, 80); assert.equal(o.economia, 0);
o = processo(P, { i_b: false, a_c: true, a_a: true });
perto(o.min, 10 + 3 + 20, 'processo automatizado'); assert.equal(o.desperdicio, 0); assert.equal(o.automatizadas, 2);
o = processo(P, { a_b: true }); assert.equal(o.min, 200); assert.equal(o.automatizouDesperdicio, 1); assert.equal(o.desperdicio, 80);
o = processo(P, { i_a: false, i_d: false }); assert.ok(o.cortouValor && o.cortouControle);

// fluxo: gatilhos, atraso e execuções
const ev = [{ id: 'e1', t: 10 }, { id: 'e2', t: 70 }, { id: 'e3', t: 75, dup: 'e2' }];
o = fluxo({ horizonte: 240, eventos: ev }, {});
assert.equal(o.gatilho, 'evento'); assert.equal(o.execucoes, 3); assert.equal(o.atrasoMax, 0); assert.equal(o.duplicados, 1);
o = fluxo({ horizonte: 240, eventos: ev }, { gatilho: 'consulta', intervalo: 60, chave: true });
assert.equal(o.execucoes, 4); assert.equal(o.chamadas, 4); assert.equal(o.atrasoMax, 50); perto(o.atrasoMedio, (50 + 50 + 45) / 3, 'atraso médio'); assert.equal(o.certos, 3);
o = fluxo({ horizonte: 240, eventos: ev, limiteConsulta: 30 }, { gatilho: 'consulta', intervalo: 10 }); assert.equal(o.perdidos, 3); assert.equal(o.silenciosos, 3); assert.equal(o.atrasoMax, 0);
o = fluxo({ horizonte: 240, eventos: ev }, { gatilho: 'manual' }); assert.equal(o.execucoes, 0); assert.equal(o.minHumano, 15); assert.equal(o.atrasoMax, 240);
o = fluxo({ horizonte: 240, eventos: ev, webhook: false }, { gatilho: 'evento', alerta: true }); assert.equal(o.perdidos, 3); assert.equal(o.avisados, 3);
// fluxo: falhas, chave, fila, valor, tela e agente
const fe = [{ id: 'a', t: 0, falhas: 2 }, { id: 'b', t: 0, falhas: 1, parcial: true }, { id: 'c', t: 0, falhas: 'sempre' }, { id: 'd', t: 0, falhas: 1, precisaEspera: true }, { id: 'e', t: 0, falta: true }, { id: 'f', t: 0, formato: 'br' }];
o = fluxo({ eventos: fe, mapa: 'iso' }, { tentativas: 2 });
assert.deepEqual(o.estados, ['ok', 'duplicado', 'perdido', 'perdido', 'erro', 'erro']); assert.equal(o.chamadas, 3); assert.equal(o.silenciosos, 2);
o = fluxo({ eventos: fe, mapa: 'iso' }, { tentativas: 2, espera: 'crescente', chave: true, filaErros: true, validar: true, alerta: true, mapa: 'br' });
assert.deepEqual(o.estados, ['ok', 'ok', 'separado', 'ok', 'separado', 'ok']); assert.equal(o.avisados, 2); assert.equal(o.silenciosos, 0);
const ve = [{ id: 'a', t: 0, valor: 500 }, { id: 'b', t: 0, valor: 2500, deveHumano: true }, { id: 'c', t: 0, valor: 1500 }];
o = fluxo({ eventos: ve }, {}); assert.deepEqual(o.estados, ['ok', 'erro', 'ok']);
o = fluxo({ eventos: ve }, { limite: 1000 }); assert.deepEqual(o.estados, ['ok', 'humano', 'humano']); assert.equal(o.humanoAMais, 1); assert.equal(o.minHumano, 6); assert.equal(o.ok, 3); assert.equal(o.certos, 1);
const te = [{ id: 'a', t: 0, tela: 'mudou' }, { id: 'b', t: 0, tela: 'texto' }, { id: 'c', t: 0, confianca: 60, agenteCerto: false }, { id: 'd', t: 0, confianca: 95, agenteCerto: false }];
assert.deepEqual(fluxo({ eventos: te }, { seletor: 'posicao' }).estados, ['erro', 'erro', 'erro', 'erro']);
assert.deepEqual(fluxo({ eventos: te }, { seletor: 'texto', aprovacao: 80 }).estados, ['ok', 'erro', 'humano', 'erro']);
assert.deepEqual(fluxo({ eventos: te }, {}).estados.slice(0, 2), ['ok', 'ok']);
o = fluxo({ eventos: [] }, { permissao: 'admin', segredo: 'no_fluxo' }); assert.ok(o.riscoAcesso && o.segredoExposto && !o.rastreavel && !o.temDono);

// roi: horas com retrabalho, payback e saldo
const R = { tarefas: [{ id: 'x', vezes: 10, min: 6, erro: 50, construir: 20, manter: 1 }], custoHora: 40 };
o = roi(R, { i_x: true }); perto(o.horasMes, 10 * 4.33 * 6 * 1.5 / 60, 'horas'); perto(o.payback, 20 / (6.495 - 1), 'payback'); perto(o.saldo, 5.495 * 12 - 20, 'saldo');
o = roi(R, {}); assert.equal(o.payback, Infinity); assert.ok(!cumpre(['payback', '<=', 99], o));

// plataforma: média ponderada, obrigatórios e pesos zerados
const PL = { criterios: [{ id: 'a', obrigatorio: true }, { id: 'b' }], opcoes: [{ id: 'u', notas: { a: 5, b: 1 }, custoMes: 10, atende: { a: false } }, { id: 'w', notas: { a: 3, b: 4 }, custoMes: 30, atende: { a: true } }] };
o = plataforma(PL, { escolha: 'u', p_a: 1, p_b: 1 }); assert.equal(o.nota, 3); assert.equal(o.atende, false); assert.equal(o.melhor, 'w'); assert.equal(o.custo, 10);
o = plataforma(PL, { escolha: 'w', p_a: 0, p_b: 0 }); assert.equal(o.nota, 0);

// todas as bancadas do conteúdo
const C = JSON.parse(fs.readFileSync(new URL('../conteudo/jogo.json', import.meta.url)));
const labs = [];
for (const m of Object.values(C.missoes)) for (const e of [...m.etapas, m.transf]) if (e.tipo === 'lab') labs.push([m.id, e]);
for (const c of C.projeto?.comunidades || []) for (const d of c.decisoes) if (d.lab?.tipo === 'lab') labs.push([`projeto ${c.id || ''} · ${d.tema.pt}`, d.lab]);
let falhas = 0;
const curto = x => JSON.stringify(x, (k, y) => (k === 'linhas' || k === 'eventos' ? undefined : typeof y === 'number' ? Math.round(y * 100) / 100 : y)).slice(0, 900);
for (const [id, e] of labs) {
  if (!MODELOS[e.modelo]) { falhas++; console.error(`${id}: modelo desconhecido ${e.modelo}`); continue; }
  const passa = v => { const r = MODELOS[e.modelo](e.cenario, v); return e.metas.filter(m => !cumpre(m.c, r)); };
  const ini = inicial(e.cenario), f0 = passa(ini), f1 = passa({ ...ini, ...e.solucao });
  if (!f0.length) { falhas++; console.error(`${id}: a posição inicial já passa`); }
  if (f1.length) { falhas++; console.error(`${id}: a solução não cumpre ${JSON.stringify(f1.map(m => m.c))}`, curto(MODELOS[e.modelo](e.cenario, { ...ini, ...e.solucao }))); }
  if (process.argv.includes('--ver')) console.log(id, curto(MODELOS[e.modelo](e.cenario, { ...ini, ...e.solucao })));
}
const nMissao = labs.filter(([id]) => !id.startsWith('projeto')).length;
if (falhas) { console.error(`${falhas} problemas`); process.exit(1); }
console.log(`fluxos ok: casos da especificação, ${nMissao} bancadas das missões e ${labs.length - nMissao} do projeto final.`);
