// Leitura de números digitados, nos dois idiomas: "1.249,25", "1,249.25", "R$ 1.249,25", "98,6 %", "2 880".
// Puro (sem DOM), para a bancada, o exercício de número e os testes usarem a mesma regra.

// Todas as leituras razoáveis do texto, a mais provável primeiro. Vazio quando não há número.
// Com os dois separadores, o último é o decimal. Com um separador repetido, ele é de milhar.
// Com um só separador seguido de exatamente 3 dígitos ("1.249", "2,880"), as duas leituras valem:
// primeiro a do idioma (em PT o ponto é milhar e a vírgula é decimal; em EN, o contrário), depois a outra.
export function leituras(texto, lingua = 'pt') {
  let s = String(texto ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(/[^\d.,-]/g, '');
  const neg = /^-/.test(s); s = s.replace(/-/g, '');
  if (!/\d/.test(s)) return [];
  const sinal = v => (neg ? -v : v), lê = t => sinal(parseFloat(t));
  const temP = s.includes('.'), temV = s.includes(',');
  if (temP && temV) {
    const dec = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',', mil = dec === '.' ? ',' : '.';
    const [int, ...resto] = s.split(dec);
    if (resto.length > 1) return [];
    return [lê(int.split(mil).join('') + '.' + resto[0])].filter(Number.isFinite);
  }
  if (!temP && !temV) return [lê(s)].filter(Number.isFinite);
  const sep = temP ? '.' : ',', partes = s.split(sep);
  if (partes.length > 2) return partes.slice(1).every(p => p.length === 3) && partes[0] ? [lê(partes.join(''))] : [];
  const comoDecimal = lê(partes[0] + '.' + partes[1]), comoMilhar = lê(partes.join(''));
  if (partes[1].length !== 3 || !partes[0] || partes[0].length > 3) return [comoDecimal].filter(Number.isFinite);
  const milharPrimeiro = (sep === '.') === (lingua !== 'en');
  return (milharPrimeiro ? [comoMilhar, comoDecimal] : [comoDecimal, comoMilhar]).filter(Number.isFinite);
}

export const lerNumero = (texto, lingua = 'pt') => { const l = leituras(texto, lingua); return l.length ? l[0] : NaN; };

// A resposta confere quando alguma leitura cai dentro da tolerância do exercício.
export const confere = (vs, ex) => vs.some(v => Math.abs(v - ex.resposta) <= (ex.tolerancia ?? 0.05) + 1e-9);
