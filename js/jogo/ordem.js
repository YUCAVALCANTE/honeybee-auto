// Ordem das opções na tela: embaralhada de um jeito fixo para cada pergunta (a mesma em todo aparelho e a cada volta),
// para a posição não entregar a resposta. O conteúdo e o progresso guardam sempre a posição original; só a tela muda.
// Puro (sem DOM): testes/ordem.mjs e ferramentas/conferir_respostas.py usam a mesma regra.

// FNV-1a de 32 bits
export function hash(texto) {
  let x = 0x811c9dc5;
  for (const c of String(texto)) { x ^= c.codePointAt(0); x = Math.imul(x, 0x01000193) >>> 0; }
  return x;
}
// a chave da pergunta: o texto das opções em português (não muda com o idioma nem com a pessoa)
export const chaveDe = opcoes => opcoes.map(o => (typeof o.texto === 'string' ? o.texto : o.texto?.pt ?? '')).join('\u0001');

// ordemNaTela(chave, n)[posição na tela] = índice original. Nunca devolve a ordem original (n > 1).
export function ordemNaTela(chave, n) {
  let s = hash(chave) || 1;
  const sorte = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const o = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  if (n > 1 && o.every((x, i) => x === i)) o.push(o.shift());
  return o;
}
