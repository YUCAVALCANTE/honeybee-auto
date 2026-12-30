// Progresso sem navegador: XP com dois aparelhos, nome do certificado por pessoa, campos estragados e rascunho do projeto.
import assert from 'node:assert/strict';
const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const E = await import('../js/jogo/estado.js');
const CHAVE = 'honeybee-auto:v1';
const feita = () => ({ etapas: { 0: { pista: 0, demo: false, em: 1 }, 1: { pista: 0, demo: false, em: 1 } }, transf: { pista: 0, demo: false, em: 1 }, concluida: true, concluidaEm: 1, passo: 0, previsoes: {}, erros: [] });
const XP1 = 2 * E.XP.etapa + E.XP.transf + E.XP.missao;
const prog = (ids, extra = {}) => ({ v: 1, missoes: Object.fromEntries(ids.map(id => [id, feita()])), licoes: {}, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], antesVisto: false, diagnostico: false, xp: ids.length * XP1, zerado: 0, ...extra });
const abrir = j => { mem.clear(); mem.set(CHAVE, JSON.stringify(j)); return E.carregar(); };

// 11. progresso de antes dos contadores (só "xp"): os dois aparelhos trazem o mesmo XP antigo, que não é somado duas vezes
abrir(prog(['m01a', 'm01b', 'm01c']));
E.juntarProgresso(prog(['m01a', 'm01b', 'm02a']), true);
assert.equal(Object.keys(E.estado().missoes).length, 4, '4 missões');
assert.equal(E.estado().xp, 3 * XP1, `XP antigo não duplica (${E.estado().xp})`);
// o XP guardado maior (antigo) não diminui
abrir(prog(['m01a'], { xp: 999 })); E.juntarProgresso(prog(['m01a']), true);
assert.equal(E.estado().xp, 999);

// os mesmos 100 XP nos dois aparelhos; cada um ganha 60 (como missao.js faz, por ganharXp): 220, e não 160
abrir(prog(['m01a'], { xp: 100 }));
E.ganharXp(60);
assert.equal(E.estado().xp, 160);
const outroAparelho = { ...prog(['m01a'], { xp: 160 }), xpPor: { antigo: 100, outro: 60 } };
outroAparelho.missoes.m02a = feita();
E.juntarProgresso(outroAparelho, true);
assert.equal(E.estado().xp, 220, `XP dos dois aparelhos (${E.estado().xp})`);
E.juntarProgresso(outroAparelho, true);
assert.equal(E.estado().xp, 220, 'juntar de novo não duplica');
assert.equal(E.progresso().xpPor.antigo, 100, 'o contador vai para a conta');

// R3. seis missões jogadas como missao.js joga (registra, ganha, conclui, ganha), três em cada aparelho: soma exata
const jogar = id => { for (const k of [0, 1, 2]) { E.registrarEtapa(id, k); E.ganharXp(E.XP.etapa); } E.registrarEtapa(id, 0, { transf: true }); E.ganharXp(E.XP.transf); E.concluirMissao(id); E.ganharXp(E.XP.missao); };
const XPM = 3 * E.XP.etapa + E.XP.transf + E.XP.missao;
mem.clear(); E.carregar(); E.limparProgresso();
E.trocarAparelhoNosTestes('celular'); jogar('m01a');
assert.equal(E.estado().xp, XPM, `a primeira missão vale ${XPM} (deu ${E.estado().xp})`);
const base = JSON.parse(JSON.stringify(E.progresso()));
['m01b', 'm01c'].forEach(jogar);
const doCelular = JSON.parse(JSON.stringify(E.progresso()));
mem.clear(); mem.set(CHAVE, JSON.stringify(base)); E.carregar(); E.trocarAparelhoNosTestes('computador');
['m02a', 'm02b', 'm02c'].forEach(jogar);
E.juntarProgresso(doCelular, true);
assert.equal(Object.values(E.estado().missoes).filter(m => m.concluida).length, 6, '6 missões');
assert.equal(E.estado().xp, 6 * XPM, `6 missões em 2 aparelhos: ${6 * XPM} (deu ${E.estado().xp})`);
E.juntarProgresso(doCelular, true); E.juntarProgresso(JSON.parse(JSON.stringify(E.progresso())), true);
assert.equal(E.estado().xp, 6 * XPM, 'juntar de novo não infla');

// 3. nome do certificado: de quem está na conta
abrir(prog(['m01a'], { dono: 'ana', ajustes: { nome: 'Ana Alves de Souza Pereira' } }));
E.juntarProgresso(null, true, 'bruno');
assert.equal(E.estado().ajustes.nome, undefined, 'Bruno não herda o nome de Ana');
assert.equal(Object.keys(E.estado().missoes).length, 0, 'nem o progresso');
E.juntarProgresso(null, true, 'ana');
assert.equal(E.estado().ajustes.nome, 'Ana Alves de Souza Pereira', 'o nome volta com Ana');
E.esquecerNome();
assert.equal(E.estado().ajustes.nome, undefined, 'sair da conta tira o nome');
E.ajustar('nome', 'Ana'); E.limparProgresso();
assert.equal(E.estado().ajustes.nome, undefined, '"Apagar" tira o nome');
assert.equal(JSON.parse(mem.get(CHAVE)).ajustes.nome, undefined, 'e ele não fica gravado');

// 6. campos estragados (JSON válido) não travam: cada um volta a um valor seguro
for (const ruim of [{ v: 1, missoes: {}, dias: null }, { v: 1, missoes: { m01a: null } }, { v: 1, missoes: null }, { v: 1, missoes: 'x' },
  { v: 1, missoes: { m01a: { etapas: null, erros: 'x', passo: 'a' } }, revisao: [], revisoes: 'x', meta: null, xp: 'muito', ajustes: null, licoes: 3 },
  { v: 1, dias: [1, 'x', null, 2], revisao: { a: null, b: { b: 1, t: 2 } } }]) {
  const st = abrir(ruim);
  assert.ok(Array.isArray(st.dias) && st.dias.every(Number.isInteger), 'dias');
  assert.ok(st.missoes && typeof st.missoes === 'object');
  for (const m of Object.values(st.missoes)) { assert.equal(typeof m.etapas, 'object'); assert.ok(m.etapas); assert.ok(Array.isArray(m.erros)); assert.ok(Number.isInteger(m.passo)); }
  assert.ok(Number.isFinite(st.xp)); assert.equal(typeof st.ajustes, 'object'); assert.ok(Array.isArray(st.revisoes));
  assert.ok(Object.values(st.revisao).every(r => r && Number.isFinite(r.t)));
  E.registrarAtividade(); E.diasNaSemana(); E.sequencia(); E.nivel(); // o que a tela inicial usa
}

// 2. rascunho do projeto final: fica no progresso (vai para a conta) e a junção fica com o mais novo
abrir(prog(['m01a']));
E.salvarProjeto({ com: 'pedidos', i: 4, escolhas: [1, { ok: true, v: { a: 1 } }, 0, 2] });
assert.deepEqual(E.rascunhoProjeto().escolhas[1], { ok: true, v: { a: 1 } });
assert.equal(E.progresso().missoes['projeto-final'].rascunho.i, 4, 'vai para a nuvem');
assert.equal(JSON.parse(mem.get(CHAVE)).missoes['projeto-final'].rascunho.i, 4, 'fica gravado no aparelho');
const outro = prog(['m01a']); outro.missoes['projeto-final'] = { etapas: {}, concluida: false, passo: 0, previsoes: {}, erros: [], rascunho: { com: 'planilhas', i: 2, escolhas: [0, 1], em: 1 } };
E.juntarProgresso(outro, true);
assert.equal(E.rascunhoProjeto().i, 4, 'o rascunho mais novo vence');
outro.missoes['projeto-final'].rascunho = { com: 'planilhas', i: 6, escolhas: [], em: Date.now() + 1000 };
E.juntarProgresso(outro, true);
assert.equal(E.rascunhoProjeto().i, 6, 'o rascunho mais novo de outro aparelho vence');
E.salvarProjeto(null);
assert.equal(E.rascunhoProjeto(), null, 'entregue: sem rascunho');
E.juntarProgresso(outro, true);
assert.equal(E.rascunhoProjeto(), null, 'um rascunho antigo de outro aparelho não volta');
// R1. o mais avançado vence, não o mais novo; aparelho atrasado não grava por cima; nova rodada depois da entrega
assert.equal(E.juntarRascunhos({ rodada: 1, com: 'a', i: 5, escolhas: [0, 1, 2, 0, 1], em: 1 }, { rodada: 1, com: 'a', i: 2, escolhas: [0, 1], em: 9e12 }).i, 5, 'mais adiante vence o mais novo');
assert.equal(E.juntarRascunhos({ rodada: 1, fim: true, em: 1 }, { rodada: 1, com: 'a', i: 8, escolhas: [], em: 9e12 }).fim, true, 'entregue vence passo da mesma rodada');
assert.equal(E.juntarRascunhos({ rodada: 1, fim: true, em: 9e12 }, { rodada: 2, com: 'a', i: 0, escolhas: [], em: 1 }).rodada, 2, 'rodada nova (refazer) vence a entrega anterior');
assert.deepEqual(E.juntarRascunhos({ rodada: 1, com: 'a', i: 3, escolhas: [0, null, 2], em: 2 }, { rodada: 1, com: 'a', i: 2, escolhas: [0, 1], em: 1 }).escolhas, [0, 1, 2], 'junta passo a passo');
abrir(prog(['m01a']));
assert.equal(E.salvarProjeto({ rodada: 1, com: 'a', i: 5, escolhas: [0, 0, 0, 0, 0] }), true);
assert.equal(E.salvarProjeto({ rodada: 1, com: 'a', i: 2, escolhas: [0, 0] }), false, 'aparelho atrasado não grava');
assert.equal(E.rascunhoProjeto().i, 5);
assert.equal(E.novaRodadaProjeto(), 1, '"Começar" com rascunho aberto fica na mesma rodada (e perde para o mais avançado)');
assert.equal(E.salvarProjeto({ rodada: 1, com: 'a', i: 0, escolhas: [] }), false, '"Começar" numa tela velha não volta o projeto');
E.salvarProjeto(null, 1); assert.equal(E.novaRodadaProjeto(), 2, 'depois da entrega, começar é rodada nova');
assert.equal(E.salvarProjeto({ rodada: 2, com: 'b', i: 0, escolhas: [] }), true);
// N2. trocar de operação: rodada nova sem operação, que vence o rascunho antigo em qualquer aparelho
abrir(prog(['m01a']));
E.salvarProjeto({ rodada: 1, com: 'pedidos', i: 4, escolhas: [0, 0, 0, 0] });
assert.equal(E.descartarProjeto(1), true);
assert.equal(E.rascunhoProjeto().rodada, 2); assert.equal(E.rascunhoProjeto().com, null);
assert.equal(E.salvarProjeto({ rodada: 1, com: 'pedidos', i: 6, escolhas: [0, 0, 0, 0, 0, 0] }), false, 'o rascunho antigo, mesmo mais adiante, não volta');
assert.equal(E.juntarRascunhos({ rodada: 1, com: 'pedidos', i: 8, escolhas: [], em: 9e12 }, E.rascunhoAtual()).rodada, 2, 'nem pela junção com outro aparelho');
assert.equal(E.novaRodadaProjeto(), 2, '"Começar" depois de trocar fica na rodada nova');
assert.equal(E.salvarProjeto({ rodada: 2, com: 'planilhas', i: 0, escolhas: [] }), true);
assert.equal(E.descartarProjeto(1), false, 'uma tela numa rodada velha não descarta o rascunho novo');
assert.equal(E.rascunhoProjeto().com, 'planilhas');
console.log('estado ok: XP de dois aparelhos, nome por pessoa, campos estragados e rascunho do projeto.');
