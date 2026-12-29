// Honeybee.auto: o único módulo de conta do jogo. Missões, bancadas, bancada livre e testes usam estas funções.
// Quatro modelos, todos determinísticos e sem nada de verdade por trás: mapa do processo, motor de fluxos simulado, retorno (ROI) e comparação de plataformas.
// Nada aqui envia mensagem, mexe em conta ou conecta serviço real.
export const arred = (v, casas = 2) => { const f = 10 ** casas; return Math.round((v + Number.EPSILON * Math.sign(v)) * f) / f; };
const soma = a => a.reduce((s, x) => s + x, 0);

// tipos de etapa: o que é desperdício e o que vale automatizar
export const DESPERDICIO = new Set(['espera', 'retrabalho', 'aprovacao_inutil', 'transporte']);
export const AUTOMATIZAVEL = new Set(['valor', 'transporte', 'controle']);
export const SEMANAS_MES = 4.33;

// os estados finais de um evento no fluxo, na ordem em que aparecem nas legendas
export const ESTADOS = ['ok', 'ignorado', 'humano', 'separado', 'erro', 'perdido', 'duplicado'];

// lê um campo: o valor da bancada, senão o do cenário, senão o padrão
const pega = (c, v, k, d) => (v[k] !== undefined ? v[k] : c[k] !== undefined ? c[k] : d);

// ---------- processo: mapa as-is e to-be ----------
export function processo(c, v) {
  const o = { min: 0, n: 0, desperdicio: 0, cortouValor: false, cortouControle: false, automatizouDesperdicio: 0, automatizadas: 0, economia: 0, antes: 0, linhas: [] };
  for (const e of c.etapas) {
    o.antes += e.min;
    const fica = v[`i_${e.id}`] !== false, auto = !!v[`a_${e.id}`];
    const l = { ...e, fica, auto: false, autoInutil: false, custa: 0 };
    if (!fica) {
      if (e.tipo === 'valor') o.cortouValor = true;
      if (e.tipo === 'controle') o.cortouControle = true;
    } else {
      o.n++;
      if (auto && AUTOMATIZAVEL.has(e.tipo)) { l.auto = true; l.custa = e.min * 0.1; o.automatizadas++; }
      else {
        l.custa = e.min;
        if (auto) { l.autoInutil = true; o.automatizouDesperdicio++; } // desperdício automatizado continua custando o mesmo tempo
        if (DESPERDICIO.has(e.tipo)) o.desperdicio += e.min;
      }
      o.min += l.custa;
    }
    o.linhas.push(l);
  }
  o.min = arred(o.min, 4); o.economia = arred(o.antes - o.min, 4);
  return o;
}

// ---------- fluxo: o motor de fluxos simulado ----------
// Cada evento passa pelas regras na ordem do plano; o primeiro estado final vence. Devolve também o motivo, para a lista acessível.
export function fluxo(c, v) {
  const g = (k, d) => pega(c, v, k, d);
  const gatilho = g('gatilho', 'evento'), intervalo = g('intervalo', 60), H = c.horizonte ?? 1440;
  const validar = !!g('validar', false), alerta = !!g('alerta', false), chave = !!g('chave', false), fila = !!g('filaErros', false);
  const limite = g('limite', null), mapa = g('mapa', null), tentativas = g('tentativas', 0) || 0, espera = g('espera', 'fixa'), seletor = g('seletor', 'id'), aprovacao = g('aprovacao', 0) || 0;
  const o = { n: 0, ok: 0, certos: 0, erros: 0, separados: 0, perdidos: 0, duplicados: 0, humanos: 0, humanoAMais: 0, ignorados: 0, avisados: 0, silenciosos: 0, execucoes: 0, chamadas: 0, atrasoMax: 0, atrasoMedio: 0, minHumano: 0, estados: [], eventos: [], gatilho, intervalo, bloqueado: null };
  let minManual = 0;
  const atrasos = [];
  // 1. o gatilho decide quando (e se) o fluxo fica sabendo
  if (gatilho === 'evento') { if (c.webhook === false) o.bloqueado = 'semWebhook'; }
  else if (gatilho === 'consulta' || gatilho === 'horario') {
    if (gatilho === 'consulta' && intervalo < (c.limiteConsulta ?? 0)) o.bloqueado = 'limiteConsulta';
    else { o.execucoes = Math.floor(H / intervalo); if (gatilho === 'consulta') o.chamadas = o.execucoes; }
  }
  for (const e of c.eventos) {
    o.n++;
    let st = null, motivo = null, atraso = null;
    const fim = (s, m) => { if (st == null) { st = s; motivo = m; } };
    if (o.bloqueado) fim('perdido', o.bloqueado);
    else if (gatilho === 'evento') { atraso = 0; o.execucoes++; }
    else if (gatilho === 'manual') { atraso = c.atrasoManual ?? 240; minManual += c.minManual ?? 5; }
    else atraso = Math.ceil(e.t / intervalo) * intervalo - e.t;
    // 2. reenvio do mesmo pedido
    if (e.dup) fim(chave ? 'ignorado' : 'duplicado', chave ? 'dupChave' : 'dupSemChave');
    // 3. campo obrigatório faltando
    if (e.falta) fim(validar ? 'separado' : 'erro', validar ? 'faltaValidado' : 'faltaSemValidar');
    // 4. formato diferente do que o fluxo espera
    if (e.formato && e.formato !== mapa) fim('erro', 'formato');
    // 5. regra de valor
    if (st == null) {
      const vaiHumano = limite != null && e.valor != null && e.valor > limite;
      if (vaiHumano) { fim('humano', e.deveHumano ? 'limite' : 'limiteAMais'); if (!e.deveHumano) o.humanoAMais++; }
      else if (e.deveHumano) fim('erro', 'passouSemPessoa');
    }
    // 6. a tela mudou (automação de interface)
    if (st == null && e.tela) {
      if (seletor === 'posicao' || (seletor === 'texto' && e.tela === 'texto')) fim('erro', 'tela');
    }
    // 7. agente com limiar de confiança
    if (st == null && e.confianca != null) {
      if (e.confianca < aprovacao) fim('humano', 'confianca');
      else if (e.agenteCerto === false) fim('erro', 'agenteErrou');
    }
    // 8. falhas transitórias e permanentes
    if (st == null && e.falhas) {
      let f = e.falhas, porque = f === 'sempre' ? 'permanente' : 'tentativas';
      if (e.precisaEspera && espera !== 'crescente') { f = 'sempre'; porque = 'limiteTaxa'; }
      if (f !== 'sempre' && f <= tentativas) {
        o.chamadas += f;
        if (e.parcial && !chave) fim('duplicado', 'parcialSemChave'); else fim('ok', e.parcial ? 'parcialChave' : 'repetiu');
      } else fim(fila ? 'separado' : 'perdido', `${porque}${fila ? 'Fila' : ''}`);
    }
    // 9. caminho feliz
    fim('ok', 'ok');
    if (atraso != null && st !== 'perdido') atrasos.push(atraso);
    o.estados.push(st);
    const aviso = st === 'separado' || st === 'perdido' ? (alerta ? 'avisado' : 'silencioso') : null;
    o.eventos.push({ id: e.id, nome: e.nome, t: e.t, estado: st, motivo, atraso: st === 'perdido' ? null : atraso, aviso, falhas: e.falhas ?? 0 });
    if (st === 'ok') o.certos++;
    else if (st === 'ignorado') { o.ignorados++; o.certos++; }
    else if (st === 'humano') o.humanos++;
    else if (st === 'erro') o.erros++;
    else if (st === 'separado') o.separados++;
    else if (st === 'perdido') o.perdidos++;
    else if (st === 'duplicado') o.duplicados++;
    if (aviso === 'avisado') o.avisados++; else if (aviso === 'silencioso') o.silenciosos++;
  }
  o.ok = o.certos + o.humanos;
  o.atrasoMax = atrasos.length ? Math.max(...atrasos) : 0;
  o.atrasoMedio = atrasos.length ? arred(soma(atrasos) / atrasos.length, 2) : 0;
  o.minHumano = o.humanos * (c.minRevisao ?? 3) + minManual;
  o.riscoAcesso = g('permissao', null) === 'admin';
  o.rastreavel = !!g('registro', false);
  o.temDono = !!g('dono', false);
  o.segredoExposto = g('segredo', null) === 'no_fluxo';
  return o;
}

// ---------- roi: vale a pena automatizar? ----------
export function roi(c, v) {
  const o = { horasMes: 0, construir: 0, manter: 0, n: 0, linhas: [] };
  for (const t of c.tarefas) {
    const sim = !!v[`i_${t.id}`], horas = t.vezes * SEMANAS_MES * t.min * (1 + (t.erro || 0) / 100) / 60;
    o.linhas.push({ ...t, sim, horas });
    if (!sim) continue;
    o.n++; o.horasMes += horas; o.construir += t.construir; o.manter += t.manter;
  }
  const meses = c.meses ?? 12;
  o.meses = meses;
  o.liquidoMes = o.horasMes - o.manter;
  o.payback = o.liquidoMes > 0 ? o.construir / o.liquidoMes : Infinity;
  o.saldo = o.liquidoMes * meses - o.construir;
  o.reais = o.saldo * (c.custoHora || 0);
  return o;
}

// ---------- plataforma: comparar com critério e peso ----------
export function plataforma(c, v) {
  const peso = k => { const p = v[`p_${k.id}`]; return p == null ? 1 : p; };
  const pesoTotal = soma(c.criterios.map(peso));
  const nota = op => (pesoTotal ? soma(c.criterios.map(k => peso(k) * (op.notas[k.id] ?? 0))) / pesoTotal : 0);
  const atende = op => c.criterios.every(k => !k.obrigatorio || !!op.atende?.[k.id]);
  const linhas = c.opcoes.map(op => ({ ...op, nota: nota(op), cumpre: atende(op) }));
  const validas = linhas.filter(l => l.cumpre);
  const melhor = validas.length ? validas.reduce((a, b) => (b.nota > a.nota + 1e-9 ? b : a)).id : null;
  const esc = linhas.find(l => l.id === v.escolha) || null;
  return { escolha: esc ? esc.id : null, nota: esc ? esc.nota : 0, atende: esc ? esc.cumpre : false, custo: esc ? esc.custoMes : 0, melhor, linhas, pesoTotal };
}

// ---------- modelos da bancada: (cenario, valores) -> saídas ----------
export const MODELOS = { processo, fluxo, roi, plataforma };

const EPS = 1e-6;
// meta = [saída, operador, valor]
export function cumpre(m, o) {
  const [k, op, a, b] = m, x = o[k];
  if (typeof x === 'number' && !Number.isFinite(x)) return false;
  const v = typeof x === 'number' ? arred(x, 2) : x;
  return op === '>=' ? v >= a - EPS : op === '<=' ? v <= a + EPS : op === '=' ? v === a : op === 'entre' ? v >= a - EPS && v <= b + EPS : op === 'sim' ? !!x : op === 'nao' ? !x : false;
}
export const inicial = c => Object.fromEntries(c.campos.map(k => [k.id, k.ini]));
