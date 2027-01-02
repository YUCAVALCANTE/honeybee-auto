// Honeybee.auto: progresso e ajustes no localStorage, com versão. Junta o progresso local com o da conta.
const CHAVE = 'honeybee-auto:v1';
const VERSAO = 1;

const novo = () => ({
  v: VERSAO,
  ajustes: { textoMaior: false, contraste: false, animacoes: null, sons: true, metricas: true },
  missoes: {}, licoes: {}, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], antesVisto: false, diagnostico: false, xp: 0,
  // xpPor: o XP ganho em cada aparelho (só o próprio aparelho aumenta o dele). A junção fica com o maior de cada um e
  // soma: dois aparelhos ganhando ao mesmo tempo não perdem nada. "antigo" é o XP de antes desta conta por aparelho.
  xpPor: {},
  // zerado: quando o progresso foi apagado também na conta (vai para a nuvem); zeradoLocal: quando foi apagado neste
  // aparelho (vale entre abas). O apagamento mais novo vence a junção, para "Apagar" não trazer tudo de volta.
  zerado: 0, zeradoLocal: 0,
});

let E = novo(), disponivel = true, aoSalvar = () => {}, aoFalharArmazenamento = () => {}, aoVirDeFora = () => {};
export function quandoSalvar(fn) { aoSalvar = fn; }
// Armazenamento bloqueado ou cheio: a tela precisa mostrar um aviso visível (a pessoa perderia tudo ao fechar).
export function quandoArmazenamentoFalhar(fn) { aoFalharArmazenamento = fn; if (!disponivel) fn(); }
// Outra aba gravou e o progresso desta mudou: quem chama decide se pode atualizar a tela (nunca a que está em uso).
export function quandoVierDeFora(fn) { aoVirDeFora = fn; }
function semArmazenamento() { const antes = disponivel; disponivel = false; if (antes) aoFalharArmazenamento(); }

// Campos estragados (JSON válido com tipo errado, de versão antiga, de extensão ou de mão humana) não podem travar
// nenhuma tela: cada campo com o tipo errado volta ao valor de um progresso novo, e cada missão estragada é descartada.
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const dia = x => Number.isInteger(x) && x >= 0 && x < 1e6;
export function sanear(j) {
  if (!obj(j)) return null;
  const n = novo(), out = { ...j };
  out.ajustes = obj(j.ajustes) ? { ...j.ajustes } : n.ajustes;
  if (out.ajustes.nome != null && typeof out.ajustes.nome !== 'string') delete out.ajustes.nome;
  out.missoes = {};
  for (const [id, m] of Object.entries(obj(j.missoes) ? j.missoes : {})) {
    if (!obj(m)) continue;
    const r = { ...m };
    r.etapas = obj(m.etapas) ? Object.fromEntries(Object.entries(m.etapas).filter(([, e]) => obj(e))) : {};
    r.transf = obj(m.transf) ? m.transf : null;
    r.concluida = m.concluida === true;
    r.passo = Number.isInteger(m.passo) && m.passo >= 0 && m.passo < 100 ? m.passo : 0;
    r.previsoes = obj(m.previsoes) ? m.previsoes : {};
    r.erros = Array.isArray(m.erros) ? m.erros.filter(x => typeof x === 'string').slice(-10) : [];
    if (m.concluidaEm != null && !Number.isFinite(m.concluidaEm)) delete r.concluidaEm;
    if (m.nota != null && !Number.isFinite(m.nota)) delete r.nota;
    if (m.rascunho != null && !(obj(m.rascunho) && Number.isFinite(m.rascunho.em) && (m.rascunho.fim === true || (Number.isInteger(m.rascunho.i) && Array.isArray(m.rascunho.escolhas))))) delete r.rascunho;
    out.missoes[id] = r;
  }
  out.licoes = obj(j.licoes) ? j.licoes : {};
  out.dias = Array.isArray(j.dias) ? [...new Set(j.dias.filter(dia))].sort((a, b) => a - b) : [];
  out.revisoes = Array.isArray(j.revisoes) ? [...new Set(j.revisoes.filter(dia))].sort((a, b) => a - b) : [];
  out.revisao = obj(j.revisao) ? Object.fromEntries(Object.entries(j.revisao).filter(([, r]) => obj(r) && Number.isFinite(r.b) && Number.isFinite(r.t))) : {};
  out.meta = obj(j.meta) && Number.isFinite(j.meta.porSemana) ? j.meta : n.meta;
  out.xp = Number.isFinite(j.xp) && j.xp >= 0 ? j.xp : 0;
  out.xpPor = obj(j.xpPor) ? Object.fromEntries(Object.entries(j.xpPor).filter(([, v]) => Number.isFinite(v) && v >= 0)) : {};
  if (!Object.keys(out.xpPor).length && out.xp) out.xpPor = { antigo: out.xp };
  for (const k of ['zerado', 'zeradoLocal']) out[k] = Number.isFinite(j[k]) ? j[k] : 0;
  out.antesVisto = j.antesVisto === true; out.diagnostico = j.diagnostico === true;
  if (out.dono != null && typeof out.dono !== 'string') delete out.dono;
  if (out.ultima != null && typeof out.ultima !== 'string') delete out.ultima;
  return out;
}

export function carregar() {
  let bruto = null;
  try { bruto = localStorage.getItem(CHAVE); localStorage.setItem(CHAVE + ':teste', '1'); localStorage.removeItem(CHAVE + ':teste'); }
  catch { semArmazenamento(); }
  try {
    const j = sanear(bruto ? JSON.parse(bruto) : null);
    if (j && j.v === VERSAO) E = { ...novo(), ...j, ajustes: { ...novo().ajustes, ...j.ajustes } };
  } catch { /* progresso estragado: começa do zero, sem travar */ }
  return E;
}

// Lê o que outra aba deste aparelho gravou e junta antes de gravar, para uma aba antiga não passar por cima da nova.
function juntarDoAparelho() {
  let j = null;
  try { const bruto = localStorage.getItem(CHAVE); j = sanear(bruto ? JSON.parse(bruto) : null); } catch { return; }
  if (!j || j.v !== VERSAO) return;
  // quando outra aba apagou ou trocou de pessoa, o nome do certificado também vem de lá (é de quem está agora)
  const comNome = () => { const a = { ...E.ajustes }; if (j.ajustes?.nome) a.nome = j.ajustes.nome; else delete a.nome; return a; };
  if ((j.zeradoLocal || 0) > (E.zeradoLocal || 0)) { E = { ...novo(), ...j, ajustes: comNome() }; return; }  // outra aba apagou depois
  if ((j.zeradoLocal || 0) < (E.zeradoLocal || 0)) return;                                                // esta aba apagou depois
  if (j.dono && E.dono && j.dono !== E.dono) { E = { ...novo(), ...j, ajustes: comNome() }; return; }      // outra aba trocou de pessoa
  mesclar(j);
  E.dono = E.dono || j.dono;
}
export function salvar(silencioso = false) {
  juntarDoAparelho();
  try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch { semArmazenamento(); }
  if (!silencioso) aoSalvar();
}
// Outra aba gravou: junta já na memória, para esta aba não trabalhar sobre um progresso velho. A tela não é refeita aqui.
if (typeof addEventListener === 'function') addEventListener('storage', ev => {
  if (ev.key !== CHAVE) return;
  const antes = JSON.stringify(progresso());
  juntarDoAparelho();
  if (JSON.stringify(progresso()) !== antes) aoVirDeFora();
});
export const armazenamentoOk = () => disponivel;
export const estado = () => E;

// Dia local (número de dias desde 1970 no fuso da pessoa)
export const hoje = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

// Só o que vai para a nuvem (ajustes ficam no aparelho)
export function progresso() {
  const { missoes, licoes, dias, meta, revisao, revisoes, antesVisto, diagnostico, xp, xpPor, zerado } = E;
  return { v: VERSAO, missoes, licoes, dias, meta, revisao, revisoes, antesVisto, diagnostico, xp, xpPor: xpPor || {}, zerado: zerado || 0 };
}

// Junta o progresso da conta com o deste aparelho sem perder nada dos dois lados.
// silencioso: não avisa a conta (a própria conta está juntando antes de gravar).
// dono: id de quem está na conta. O progresso de uma pessoa nunca entra na conta de outra: se o que está no aparelho
// é de outro dono, ele fica guardado à parte (e volta quando esse dono entrar de novo).
export function juntarProgresso(nuvem, silencioso = false, dono = null) {
  if (dono) {
    if (E.dono && E.dono !== dono) trocarDeDono();
    E.dono = dono;
    retomarGuardado(dono);
  }
  if (nuvem && nuvem.v === VERSAO) mesclar(nuvem);
  salvar(silencioso);
}
const lugarDe = dono => `${CHAVE}:guardado:${dono}`;
// O nome do certificado é de quem está na conta: na troca de pessoa ele fica guardado com o progresso dela, à parte.
function trocarDeDono() {
  const nome = E.ajustes.nome?.trim() ? E.ajustes.nome : null;
  if (Object.keys(E.missoes).length || E.xp || nome) { try { localStorage.setItem(lugarDe(E.dono), JSON.stringify({ ...progresso(), dono: E.dono, nome })); } catch { semArmazenamento(); } }
  const ajustes = { ...E.ajustes }, antes = E.zeradoLocal || 0; delete ajustes.nome;
  E = novo(); E.ajustes = ajustes; E.zeradoLocal = Math.max(Date.now(), antes + 1); // sempre depois da troca anterior
}
function retomarGuardado(dono) {
  try {
    const g = JSON.parse(localStorage.getItem(lugarDe(dono)) || 'null');
    if (!g) return;
    const s2 = sanear(g); if (s2) mesclar(s2);
    if (typeof g.nome === 'string' && g.nome.trim() && !E.ajustes.nome?.trim()) E.ajustes.nome = g.nome.slice(0, 80);
    localStorage.removeItem(lugarDe(dono));
  } catch { /* estragado ou sem armazenamento */ }
}
export const dono = () => E.dono || null;
// A cópia da conta já tem tudo o que este aparelho tem? (juntar o daqui nela não muda nada) Usado para conferir
// uma gravação quando a conta não devolve a linha gravada.
export function contem(nuvem) {
  const meu = E, aqui = JSON.parse(JSON.stringify(progresso()));
  try {
    const n = sanear(nuvem); if (!n) return false;
    E = { ...novo(), ...JSON.parse(JSON.stringify(n)), ajustes: meu.ajustes };
    const antes = JSON.stringify(progresso());
    mesclar(aqui);
    return JSON.stringify(progresso()) === antes;
  } finally { E = meu; }
}
// Saiu da conta: o nome do certificado sai junto (o próximo a usar o aparelho não herda o nome de ninguém).
export function esquecerNome() { if (E.ajustes.nome == null) return; delete E.ajustes.nome; salvar(true); }

// Entre duas resoluções da mesma etapa fica a melhor: sem o raciocínio pronto, com menos dicas, com menos erros de resposta.
const custo = e => (e.demo ? 1000 : 0) + (e.pista || 0) * 50 + Math.min(e.erro || 0, 49);
const melhor = (a, b) => (!a || (b && custo(b) < custo(a)) ? b : a) || null;

// Junta outro progresso (da conta ou de outra aba) neste. Se um dos dois foi apagado na conta depois, ele vence inteiro.
function mesclar(nuvem) {
  nuvem = sanear(nuvem); if (!nuvem) return;
  const zn = nuvem.zerado || 0, ze = E.zerado || 0;
  if (zn > ze) {
    const { ajustes, zeradoLocal } = E;
    E = { ...novo(), ...nuvem, ajustes, zeradoLocal: Math.max(zeradoLocal || 0, nuvem.zeradoLocal || 0) };
    return;
  }
  if (zn < ze) return;
  for (const [id, m] of Object.entries(nuvem.missoes || {})) {
    const l = E.missoes[id];
    if (!l) { E.missoes[id] = m; continue; }
    const etapas = { ...m.etapas };
    for (const [i, e] of Object.entries(l.etapas || {})) etapas[i] = melhor(e, etapas[i]);
    l.etapas = etapas;
    l.transf = melhor(l.transf, m.transf);
    l.concluida = l.concluida || m.concluida;
    l.concluidaEm = Math.min(l.concluidaEm || Infinity, m.concluidaEm || Infinity);
    if (!isFinite(l.concluidaEm)) delete l.concluidaEm;
    l.previsoes = { ...m.previsoes, ...l.previsoes };
    l.erros = [...(m.erros || []), ...(l.erros || [])].slice(-10);
    l.passo = Math.max(l.passo || 0, m.passo || 0);
    l.pulada = l.pulada || m.pulada || false;
    if (m.nota != null || l.nota != null) l.nota = Math.max(l.nota || 0, m.nota || 0);
    // rascunho do projeto final: vale o mais avançado (rodada, entregue, passo), nunca só o mais novo
    if (m.rascunho) l.rascunho = juntarRascunhos(l.rascunho, m.rascunho);
  }
  E.licoes = { ...nuvem.licoes, ...E.licoes };
  E.dias = [...new Set([...(nuvem.dias || []), ...E.dias])].sort((a, b) => a - b).slice(-400);
  if (!E.meta?.porSemana && nuvem.meta?.porSemana) E.meta = nuvem.meta;
  for (const [id, r] of Object.entries(nuvem.revisao || {})) {
    const l = E.revisao[id];
    if (!l || r.t > l.t) E.revisao[id] = r;
  }
  E.revisoes = [...new Set([...(nuvem.revisoes || []), ...(E.revisoes || [])])].sort((a, b) => a - b).slice(-400);
  E.antesVisto = E.antesVisto || nuvem.antesVisto;
  E.diagnostico = E.diagnostico || nuvem.diagnostico || false;
  // XP: o maior dos dois não basta (dois aparelhos ganhando ao mesmo tempo perderiam o ganho de um). Cada aparelho
  // conta o que ganhou (xpPor); a junção fica com o maior de cada aparelho e soma. Sem "piso" calculado das missões:
  // o XP só vem de ganhos registrados, então nada conta duas vezes (nem entre aparelhos).
  E.xpPor = { ...(E.xpPor || {}) };
  for (const [k, v] of Object.entries(nuvem.xpPor || {})) E.xpPor[k] = Math.max(E.xpPor[k] || 0, v);
  recontarXp();
}
function recontarXp() { E.xpPor = { ...(E.xpPor || {}) }; E.xp = Object.values(E.xpPor).reduce((a, b) => a + b, 0); }
// O id deste aparelho (fica no aparelho, não vai para a conta como dado pessoal: é só uma chave aleatória do contador)
let idAparelho = null;
export const trocarAparelhoNosTestes = id => { idAparelho = id; }; // testes/estado.mjs simula dois aparelhos
export function aparelho() {
  if (idAparelho) return idAparelho;
  try { idAparelho = localStorage.getItem(CHAVE + ':aparelho'); } catch { /* sem armazenamento */ }
  if (!idAparelho) { idAparelho = 'a' + Math.random().toString(36).slice(2, 10); try { localStorage.setItem(CHAVE + ':aparelho', idAparelho); } catch { /* sem armazenamento */ } }
  return idAparelho;
}

// O XP que as etapas, os casos novos e as missões concluídas registradas valem (mesma tabela de missao.js; os testes conferem).
export const XP = { etapa: 10, transf: 20, missao: 25 };
export function xpDasMissoes(missoes) {
  let xp = 0;
  for (const [id, m] of Object.entries(missoes || {})) {
    if (id === 'projeto-final' || !m) continue;
    for (const e of Object.values(m.etapas || {})) xp += e?.demo ? XP.etapa / 2 : XP.etapa;
    if (m.transf) xp += m.transf.demo ? XP.transf / 2 : XP.transf;
    if (m.concluida) xp += XP.missao;
  }
  return xp;
}

// Apaga o progresso deste jogo neste aparelho (e nas outras abas). naConta: apaga também na conta, na próxima gravação.
export function limparProgresso(naConta = false) {
  const { zerado } = E, agora = Math.max(Date.now(), (E.zeradoLocal || 0) + 1), ajustes = { ...E.ajustes };
  delete ajustes.nome; // o nome do certificado é dado pessoal: "Apagar" e sair da conta também o tiram
  E = novo(); E.ajustes = ajustes; E.zeradoLocal = agora; E.zerado = naConta ? agora : (zerado || 0);
  salvar();
}

export function missao(id) {
  return E.missoes[id] || (E.missoes[id] = { etapas: {}, transf: null, concluida: false, passo: 0, previsoes: {}, erros: [] });
}

export function registrarAtividade() {
  const d = hoje();
  if (E.dias[E.dias.length - 1] !== d) E.dias.push(d);
}

// Registra uma etapa resolvida. A primeira resolução vale; jogar de novo só melhora (tira a marca de exemplo).
export function registrarEtapa(id, indice, { pista = 0, demo = false, transf = false, erro = 0 } = {}) {
  const m = missao(id);
  const novoReg = { pista, demo, em: Date.now(), ...(erro ? { erro } : {}) };
  if (transf) m.transf = melhor(m.transf, novoReg); else m.etapas[indice] = melhor(m.etapas[indice], novoReg);
  registrarAtividade();
  salvar();
}

// Previsão com grau de certeza (1 chute, 2 acho, 3 tenho certeza); a primeira vale, para a calibração ser honesta.
export function registrarPrevisao(id, indice, p) { const m = missao(id); if (!m.previsoes[indice]) { m.previsoes[indice] = p; salvar(); } }
export function registrarErro(id, texto) {
  const m = missao(id);
  m.erros = [...(m.erros || []), String(texto).slice(0, 200)].slice(-10);
  salvar();
}
export function salvarPasso(id, passo) { missao(id).passo = passo; E.ultima = id; salvar(); }
export function concluirMissao(id) {
  const m = missao(id);
  if (!m.concluida) { m.concluida = true; m.concluidaEm = Date.now(); }
  m.passo = 0;
  salvar();
}
// Projeto final: os passos registrados ficam no progresso (vão para a conta) e a pessoa volta do mesmo passo.
// rascunho = { rodada, com, i, escolhas, em } ou { rodada, fim: true, em }. A rodada sobe a cada "Começar" depois de uma
// entrega; dentro da mesma rodada, entregue vale mais que qualquer passo, e o passo mais adiante vale mais que o de trás.
// Assim um aparelho desatualizado nunca faz a conta voltar passos: o que ele grava perde para o mais avançado.
const rodadaDe = r => (Number.isInteger(r?.rodada) && r.rodada > 0 ? r.rodada : 1);
const avanco = r => (!r ? -1 : rodadaDe(r) * 1000 + (r.fim ? 999 : Math.max(0, Math.min(998, r.i | 0))));
export function compararRascunhos(a, b) { return avanco(a) - avanco(b) || (a?.em || 0) - (b?.em || 0); }
export function juntarRascunhos(a, b) {
  if (!a) return b; if (!b) return a;
  const [maior, menor] = compararRascunhos(a, b) >= 0 ? [a, b] : [b, a];
  // mesma rodada e mesma operação: os passos que o mais avançado ainda não tem vêm do outro (passo a passo)
  if (!maior.fim && !menor.fim && rodadaDe(maior) === rodadaDe(menor) && maior.com === menor.com && Array.isArray(maior.escolhas) && Array.isArray(menor.escolhas)) {
    const esc = maior.escolhas.slice(0, maior.i);
    for (let k = 0; k < maior.i; k++) if (esc[k] == null && menor.escolhas[k] != null) esc[k] = menor.escolhas[k];
    return { ...maior, escolhas: esc };
  }
  return maior;
}
export const rascunhoAtual = () => E.missoes['projeto-final']?.rascunho || null;
export const rascunhoProjeto = () => { const r = rascunhoAtual(); return r && !r.fim ? { ...r, rodada: rodadaDe(r) } : null; };
// rodada de um projeto que começa agora: a mesma de um rascunho aberto; uma a mais depois de uma entrega
export function novaRodadaProjeto() { const r = rascunhoAtual(); return !r ? 1 : r.fim ? rodadaDe(r) + 1 : rodadaDe(r); }
// Grava o rascunho (r = { rodada, com, i, escolhas }) ou a entrega (r = null, com a rodada em fimDaRodada).
// Devolve false sem gravar quando o que já está guardado (de outro aparelho ou aba) é mais avançado: quem chama adota.
export function salvarProjeto(r, fimDaRodada) {
  juntarDoAparelho();
  const m = missao('projeto-final'), em = Math.max(Date.now(), (m.rascunho?.em || 0) + 1); // sempre depois do anterior
  const novoR = r ? { rodada: r.rodada || 1, com: r.com, i: r.i, escolhas: r.escolhas, em } : { rodada: fimDaRodada || rodadaDe(m.rascunho), fim: true, em };
  if (m.rascunho && avanco(m.rascunho) > avanco(novoR)) return false;
  m.rascunho = novoR;
  registrarAtividade(); salvar();
  return true;
}
// "Trocar de operação": descarta o rascunho e abre uma rodada nova, ainda sem operação (a pessoa escolhe na abertura).
// A rodada nova vence o rascunho antigo em qualquer aparelho. Devolve false sem mexer em nada quando o guardado já está
// numa rodada mais nova que a desta tela (outra aba ou aparelho já recomeçou): quem chama adota.
export function descartarProjeto(rodadaDaTela) {
  juntarDoAparelho();
  const m = missao('projeto-final'), atual = rodadaDe(m.rascunho);
  if (m.rascunho && atual > (rodadaDaTela || 1)) return false;
  const em = Math.max(Date.now(), (m.rascunho?.em || 0) + 1);
  m.rascunho = { rodada: atual + 1, com: null, i: 0, escolhas: [], em };
  registrarAtividade(); salvar();
  return true;
}
export function marcarLicao(id) { E.licoes[id] = true; salvar(); }
export function marcarAntes() { E.antesVisto = true; salvar(); }
// Diagnóstico "Já sei um pouco": a missão que a pessoa já domina fica liberada (não conta como concluída para o certificado)
export function marcarPulada(id) { const m = missao(id); m.pulada = true; E.diagnostico = true; salvar(); }
export function ajustar(chave, valor) { E.ajustes[chave] = valor; salvar(); }

// ---------- revisão espaçada e meta semanal ----------
// Caixas de Leitner: acertar de primeira empurra a pergunta para a próxima caixa; errar volta para a primeira.
export function responderRevisao(item, acertou) {
  const r = E.revisao[item];
  const b = acertou ? Math.min((r?.b ?? 0) + 1, 5) : 0;
  E.revisao[item] = { b, t: hoje() };
  salvar();
}
export function concluirRevisao() {
  const d = hoje();
  if (!E.revisoes) E.revisoes = [];
  if (!E.revisoes.includes(d)) E.revisoes.push(d);
  registrarAtividade();
  salvar();
}
export function definirMeta(n) { E.meta = { ...(E.meta || {}), porSemana: n }; salvar(); }
// Dias com atividade na semana atual (de segunda a domingo). O dia 0 (1/1/1970) foi uma quinta-feira.
export function inicioDaSemana(d = hoje()) { return d - ((d + 3) % 7); }
export function diasNaSemana(d = hoje()) {
  const ini = inicioDaSemana(d);
  return E.dias.filter(x => x >= ini && x <= d).length;
}

// ---------- XP, nível e sequência ----------
export function ganharXp(n) { const k = aparelho(); E.xpPor = { ...(E.xpPor || {}), [k]: (E.xpPor?.[k] || 0) + n }; recontarXp(); salvar(); }
// Nível: cada um pede um pouco mais de XP que o anterior ; o último chega perto do fim da campanha (testes/niveis.mjs)
export const LIMIARES = [0, 60, 160, 320, 560, 900, 1360, 1750, 2150, 2560];
export function nivel(xp = E.xp || 0) {
  let n = 1;
  LIMIARES.forEach((l, i) => { if (xp >= l) n = i + 1; });
  const prox = LIMIARES[n] ?? null;
  return { n, atual: LIMIARES[n - 1], prox };
}
// Dias seguidos com atividade, contando até hoje (ou até ontem, se hoje ainda não jogou)
export function sequencia() {
  const d = new Set(E.dias), h = hoje();
  let x = d.has(h) ? h : h - 1, n = 0;
  while (d.has(x)) { n++; x--; }
  return n;
}
