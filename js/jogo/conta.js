// Honeybee.auto: conta opcional da Code Fauna (a mesma dos outros jogos), pelo Supabase.
// Ninguém precisa entrar para jogar. Quem entra com Google, GitHub ou Microsoft tem o progresso salvo na nuvem,
// continua em outro aparelho e pode emitir o certificado com código de validação.
//
// Privacidade: a biblioteca do Supabase (js/vendor/supabase.js, servida pelo próprio site) só é carregada quando a
// pessoa abre "Entrar" ou já tem uma sessão guardada. Quem nunca entra não faz nenhuma requisição de conta.
//
// A chave abaixo é a "publishable", feita para ficar no navegador; quem protege os dados são as regras de acesso
// do banco (supabase/esquema.sql): cada pessoa só lê e grava a própria linha.
import { t, L } from './i18n.js';
import { icone } from './icones.js';
import { h, anunciar, cliqueSeparado } from './ui.js';
import * as E from './estado.js';

const NUVEM = {
  url: 'https://mssudkzjvzbbdnlwnxso.supabase.co',
  chave: 'sb_publishable_PSiSjHw3-xnuczAaKUvrOg_B0oe5wuR',
  provedores: ['google', 'github', 'azure'],
};
// Tabela e código deste jogo no banco. Têm de ser os do supabase/esquema.sql (testes/esquema.mjs confere).
const TABELA = 'progresso_auto';
const JOGO = 'auto';
// Mesma chave de sessão dos outros jogos (mesmo domínio): quem entrou lá já chega conectado aqui.
const CHAVE_SESSAO = 'sb-mssudkzjvzbbdnlwnxso-auth-token';

let sb = null, U = null, ativos = null, situacao = 'fora', envioT = null, aoMudar = () => {}, carregadoPara = null, lido = false;
// lido: o progresso da nuvem já foi lido e juntado nesta sessão. Sem isso, nada é gravado por cima dele.
// situacao: 'fora' | 'carregando' | 'sincronizando' | 'dentro' | 'erro'. "dentro" (sincronizado) só depois de a conta
// confirmar a leitura e a gravação; a conta que não responde em ESPERA_CONTA vira "erro", com aviso na tela.
export const ESPERA_CONTA = 8000;
let aoMudarJanela = null, novaTentativa = null;
const comPrazo = q => Promise.race([Promise.resolve(q).catch(e => ({ error: e })), new Promise(ok => { setTimeout(ok, ESPERA_CONTA, { error: 'tempo' }); })]);
function mudar(sit) {
  const antes = situacao; situacao = sit;
  const aviso = document.getElementById('aviso-conta');
  if (sit === 'erro' && U) {
    if (!aviso) document.getElementById('app')?.before(h('p', { id: 'aviso-conta', class: 'aviso-faixa', role: 'status' }, L('A conta não respondeu. Seu progresso continua salvo neste aparelho e vai para a conta quando ela voltar.', 'Your account did not respond. Your progress is still saved on this device and will go to your account when it is back.')));
    clearTimeout(novaTentativa); novaTentativa = setTimeout(() => { if (U && situacao === 'erro') enviar(); }, 30000);
  } else aviso?.remove();
  aoMudarJanela?.();
  if (antes !== sit) aoMudar();
}

export const usuario = () => U;
export const nomeUsuario = () => U ? (U.user_metadata?.full_name || U.user_metadata?.name || U.user_metadata?.user_name || U.email || '') : '';
export const situacaoConta = () => situacao;

function temSessao() {
  try { return /[?&]code=|error_description|access_token/.test(location.href) || !!localStorage.getItem(CHAVE_SESSAO); }
  catch { return false; }
}

let promessaLib = null;
function carregarScript(src) {
  return new Promise((ok, falha) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => falha(new Error(src));
    document.head.append(s);
  });
}
function carregarLib() {
  if (window.supabase) return Promise.resolve();
  promessaLib = promessaLib || carregarScript(new URL('../vendor/supabase.js', import.meta.url).href).catch(e => { promessaLib = null; throw e; });
  return promessaLib;
}

async function conectar() {
  if (sb) return sb;
  await carregarLib();
  sb = window.supabase.createClient(NUVEM.url, NUVEM.chave, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true } });
  sb.auth.onAuthStateChange((ev, ses) => {
    if (ev === 'SIGNED_OUT') { carregadoPara = null; if (U) { U = null; situacao = 'fora'; aoMudar(); } }
    else if (ses) setTimeout(() => entrou(ses), 0);
  });
  return sb;
}

async function provedoresAtivos() {
  if (ativos) return ativos;
  // Sem resposta em 2,5 s (conta fora do ar, rede bloqueada), segue com os três: a janela nunca fica parada.
  const corte = new AbortController(), t = setTimeout(() => corte.abort(), 2500);
  try {
    const r = await fetch(`${NUVEM.url}/auth/v1/settings`, { headers: { apikey: NUVEM.chave }, signal: corte.signal });
    if (!r.ok) throw new Error('conta');
    const j = await r.json();
    ativos = NUVEM.provedores.filter(p => j.external?.[p]);
  } catch { ativos = null; }
  clearTimeout(t);
  return ativos;
}

// Se o login volta com erro, o Supabase põe error=... na busca e no # do endereço. Lê e limpa já ao carregar, antes de o
// jogo usar o # como tela. Do endereço só aproveita o código curto, nunca o texto: um link qualquer poderia trazer texto falso.
let erroDaVolta = (() => {
  const busca = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.slice(1)), le = k => hash.get(k) || busca.get(k);
  if (!le('error') && !le('error_code')) return null;
  history.replaceState(history.state, '', location.pathname + (hash.has('error') || hash.has('error_code') ? '' : location.hash));
  const codigo = [le('error_code'), le('error')].find(c => /^[a-z0-9_]{1,40}$/.test(c || '')) || '';
  return { cancelou: le('error') === 'access_denied' && !/expired|disabled|banned/.test(codigo), codigo };
})();
const voltouComCodigo = /[?&]code=/.test(location.search);
const textoDoErro = e => e.cancelou
  ? L('A entrada foi cancelada antes do fim. Se quiser, tente de novo. O seu progresso continua neste aparelho.', 'Sign-in was cancelled before it finished. You can try again. Your progress is still on this device.')
  : L('A entrada não foi concluída: o serviço de contas devolveu um erro. Tente de novo ou escolha outra opção. O seu progresso continua neste aparelho.', 'Sign-in did not finish: the account service returned an error. Try again or choose another option. Your progress is still on this device.') + (e.codigo ? L(` (código: ${e.codigo})`, ` (code: ${e.codigo})`) : '');
const contaFora = () => L('O serviço de contas não respondeu. Confira a internet e tente de novo em alguns minutos. O seu progresso continua guardado neste aparelho.', 'The account service did not respond. Check your connection and try again in a few minutes. Your progress is still saved on this device.');
function avisarErroDaVolta() { if (erroDaVolta && !U) abrirConta(textoDoErro(erroDaVolta)); erroDaVolta = null; }

// ---------- a primeira missão é livre; para continuar, a pessoa entra ----------
// O jogo muda de tela pelo # do endereço. Este módulo carrega antes da tela inicial, então ouve a mudança primeiro: se a tela
// pedida precisa de conta e ninguém entrou, a tela atual fica como está e a janela de entrar abre. Quem já tem sessão guardada
// passa mesmo sem internet. Depois do login, a pessoa vai direto para a tela que tinha pedido.
// Em localhost a porta fica aberta, para os testes e para quem contribui; testes/porta.mjs a fecha com window.PORTA_FECHADA.
const LIVRE = ['m01a'];
const ABERTAS = ['mapa', 'mundo', 'diario', 'conquistas', 'certificado', 'abelha'];
const CHAVE_PEDIDA = 'honeybee-auto:pedida';
const portaAberta = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !window.PORTA_FECHADA;
const precisaEntrar = () => {
  const [, tela, id] = /^#\/([\w-]+)(?:\/([\w-]+))?/.exec(location.hash) || [];
  return !!tela && !portaAberta && !U && !temSessao() && !ABERTAS.includes(tela) && !LIVRE.includes(id);
};
let telaAtual = '#/', pedida = '';
function vigiar(ev) {
  if (!precisaEntrar()) { telaAtual = location.hash || '#/'; return; }
  pedida = location.hash;
  history.replaceState(history.state, '', location.pathname + location.search + telaAtual);
  ev?.stopImmediatePropagation();
  if (ev) pedirParaEntrar(); else { // na abertura, espera a tela inicial aparecer: ao ser desenhada, ela fecha as janelas abertas
    const espera = setInterval(() => { if (document.querySelector('.conta-btn')) { clearInterval(espera); setTimeout(pedirParaEntrar, 300); } }, 100);
  }
}
function pedirParaEntrar() { if (!U && !document.querySelector('dialog.conta')) abrirConta('', true); }
addEventListener('hashchange', vigiar);
vigiar();
// A sessão acabou (ou a pessoa saiu) com uma tela fechada aberta: volta ao início.
function conferirTela(pedir = true) {
  if (!precisaEntrar()) return;
  if (pedir) { pedida = location.hash; pedirParaEntrar(); }
  telaAtual = '#/'; location.hash = '#/';
}
function guardarPedida() { try { if (pedida) sessionStorage.setItem(CHAVE_PEDIDA, pedida); } catch { /* sem armazenamento */ } }
function irParaPedida() {
  try { pedida = sessionStorage.getItem(CHAVE_PEDIDA) || ''; sessionStorage.removeItem(CHAVE_PEDIDA); } catch { /* sem armazenamento */ }
  if (/^#\/[\w/-]+$/.test(pedida)) location.hash = pedida;
  pedida = '';
}


// Tira ?code=... do endereço depois da volta do login, sem perder a tela (#/...).
function limparEndereco() {
  if (/[?&](code|error|error_description)=/.test(location.search)) history.replaceState(history.state, '', location.pathname + location.hash);
}

async function entrou(ses) {
  if (!ses) { U = null; carregadoPara = null; situacao = 'fora'; aoMudar(); return; }
  if (carregadoPara === ses.user.id) return; // o mesmo login chega por mais de um caminho
  carregadoPara = ses.user.id;
  U = ses.user; situacao = 'sincronizando';
  limparEndereco();
  lido = false;
  aoMudar();
  await enviar();
  irParaPedida();
}

// Lê a linha da pessoa e junta com o que está no aparelho. Lê de novo antes de toda gravação: assim um aparelho que
// ficou aberto não apaga da nuvem o que outro fez. Se a leitura falhar, nada é gravado por cima da conta.
// Devolve { existe, atualizado, dados } ou null. Se a junção trouxe algo novo, avisa a tela (aoMudar).
async function ler() {
  const quem = U.id;
  const { data, error } = await comPrazo(sb.from(TABELA).select('dados, atualizado').eq('user_id', quem).maybeSingle());
  if (error || !U || U.id !== quem) return null;
  lido = true;
  const antes = JSON.stringify(E.progresso());
  E.juntarProgresso(data?.dados, true, U.id);
  if (JSON.stringify(E.progresso()) !== antes) aoMudar();
  return { existe: !!data, atualizado: data?.atualizado ?? null, dados: data?.dados ?? null };
}

// Gravação condicional: só grava se a linha ainda é a que foi lida (mesmo "atualizado"). Se outro aparelho gravou no
// meio, a condição falha: lê de novo, junta e tenta outra vez (até 3 vezes). Quando a conta não devolve a linha gravada,
// uma leitura de conferência garante que o que este aparelho tem ficou na conta.
// Devolve true só quando a conta confirmou a gravação. Uma gravação por vez (fila).
let fila = Promise.resolve(true);
function enviar() { const vez = fila.then(enviarJa, enviarJa); fila = vez.catch(() => false); return vez; }
async function enviarJa() {
  if (!sb || !U) return false;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const lida = await ler();
    if (!lida) { if (U) mudar('erro'); return false; }
    if (!U) return false;
    const quem = U.id, linha = { dados: E.progresso(), atualizado: new Date().toISOString() };
    const q = lida.existe && lida.atualizado
      ? sb.from(TABELA).update(linha).eq('user_id', quem).eq('atualizado', lida.atualizado).select('atualizado')
      : lida.existe ? sb.from(TABELA).upsert({ user_id: quem, ...linha }).select('atualizado')
        : sb.from(TABELA).insert({ user_id: quem, ...linha }).select('atualizado');
    const { data, error } = await comPrazo(q);
    if (!U || U.id !== quem) return false;
    if (error) { if (error.code === '23505' || error.code === 'PGRST116') continue; mudar('erro'); return false; } // outro aparelho criou a linha no meio
    if (Array.isArray(data) && !data.length) continue;                                                          // outro aparelho gravou no meio
    if (!Array.isArray(data)) {
      const { data: conf, error: e2 } = await comPrazo(sb.from(TABELA).select('dados').eq('user_id', quem).maybeSingle());
      if (!e2 && conf && !E.contem(conf.dados)) continue;
    }
    mudar('dentro');
    return true;
  }
  mudar('erro');
  return false;
}

// Chamado na abertura do jogo. Só conecta se já houver sessão (daqui ou de outro jogo) ou se a pessoa está voltando do login.
export async function iniciarConta(quandoMudar) {
  aoMudar = quandoMudar || aoMudar;
  E.quandoSalvar(() => { if (sb && U) { clearTimeout(envioT); envioT = setTimeout(enviar, 800); } });
  addEventListener('pagehide', () => { if (envioT && U) { clearTimeout(envioT); enviar(); } });
  if (!temSessao()) { avisarErroDaVolta(); return; }
  situacao = 'carregando';
  try {
    await conectar();
    const { data, error } = await sb.auth.getSession();
    if (error) throw error;
    limparEndereco();
    if (data.session) await entrou(data.session);
    else { situacao = 'fora'; aoMudar(); if (voltouComCodigo) erroDaVolta ||= { cancelou: false, codigo: '' }; }
  } catch {
    limparEndereco();
    situacao = 'fora'; aoMudar(); if (voltouComCodigo) erroDaVolta ||= { cancelou: false, codigo: '' };
  }
  avisarErroDaVolta(); conferirTela();
}

async function entrar(p) {
  if (navigator.onLine === false || !await provedoresAtivos()) throw new Error('rede'); // conta fora do ar: melhor avisar aqui do que abrir uma página de erro
  await conectar();
  guardarPedida();
  const { error } = await sb.auth.signInWithOAuth({ provider: p, options: { redirectTo: location.origin + location.pathname, ...(p === 'azure' ? { scopes: 'email profile' } : {}) } });
  if (error) throw error;
}

// Sai da conta. O progresso deste aparelho só é tirado daqui depois que a conta confirmou que ele foi gravado.
// Se a conta não confirmar em 6 s (sem internet, fora do ar), não sai: devolve 'sem-resposta' para a janela oferecer
// "sair mantendo o progresso neste aparelho" (ficar = true), que sai sem apagar nada daqui.
export const ESPERA_SAIR = 6000;
async function sair(ficar = false) {
  clearTimeout(envioT);
  const salvo = !ficar && sb && U ? await Promise.race([enviar(), new Promise(ok => { setTimeout(ok, ESPERA_SAIR, false); })]) : false;
  if (!salvo && !ficar) return 'sem-resposta';
  U = null; carregadoPara = null; situacao = 'fora';
  if (salvo) E.limparProgresso(); else E.esquecerNome(); // o nome do certificado nunca fica para a próxima pessoa
  const r = sb ? await Promise.race([sb.auth.signOut().catch(e => ({ error: e })), new Promise(ok => { setTimeout(ok, 3000, { error: 'tempo' }); })]) : null;
  if (r?.error) { try { localStorage.removeItem(CHAVE_SESSAO); } catch { /* sem armazenamento */ } } // sem rede, a biblioteca guardaria a sessão
  aoMudar(); conferirTela(false);
  return salvo ? 'salvo' : 'mantido';
}
export const contaConectada = () => !!(sb && U);
export function gravarAgora() { clearTimeout(envioT); return enviar(); }

function baixarDados() {
  const dados = {
    jogo: 'Honeybee.auto', exportado: new Date().toISOString(),
    conta: U ? { id: U.id, email: U.email || null, nome: nomeUsuario() || null, provedor: U.app_metadata?.provider || null, criada: U.created_at || null } : null,
    progresso: E.progresso(),
  };
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' })), download: 'honeybee-auto-meus-dados.json' });
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

async function apagarConta() {
  if (!sb || !U) return false;
  const { error } = await sb.rpc('apagar_minha_conta');
  if (error) return false;
  clearTimeout(envioT);
  U = null; carregadoPara = null; situacao = 'fora';
  E.limparProgresso();
  await sb.auth.signOut().catch(() => {});
  return true;
}

// ---------- certificado com código de validação (base comum do hub: /code-fauna/js/certificado.js) ----------
// O banco confere no progresso salvo na conta se o curso foi concluído; por isso o progresso é enviado antes.
let promessaCert = null;
export function carregarAjudanteCert() {
  if (window.CodeFaunaCertificado) return Promise.resolve(window.CodeFaunaCertificado);
  promessaCert = promessaCert || carregarScript('/code-fauna/js/vendor/qrcode.js')
    .then(() => carregarScript('/code-fauna/js/certificado.js'))
    .then(() => window.CodeFaunaCertificado)
    .catch(e => { promessaCert = null; throw e; });
  return promessaCert;
}
export async function emitirCertificado(nome) {
  if (!sb || !U) throw Object.assign(new Error('precisa_entrar'), { motivo: 'precisa_entrar' });
  clearTimeout(envioT);
  await enviar();
  let C;
  try { C = await carregarAjudanteCert(); } catch { throw Object.assign(new Error('rede'), { motivo: 'rede' }); }
  const cert = await C.emitir(sb, JOGO, nome);
  return { ...cert, qr: C.qrSvg(cert.codigo, { alt: L(`QR code para validar o certificado ${cert.codigo}`, `QR code to verify certificate ${cert.codigo}`) }) };
}

// ---------- tela ----------
const svg = (viewBox, paths) => {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', viewBox); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'marca-prov');
  paths.forEach(([fill, d]) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('fill', fill); p.setAttribute('d', d); s.append(p); });
  return s;
};
const MARCAS = {
  google: () => svg('0 0 48 48', [
    ['#EA4335', 'M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z'],
    ['#4285F4', 'M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z'],
    ['#FBBC05', 'M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z'],
    ['#34A853', 'M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z']]),
  github: () => svg('0 0 24 24', [['currentColor', 'M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 23.5 12C23.5 5.7 18.3.5 12 .5z']]),
  azure: () => svg('0 0 23 23', [['#f35325', 'M1 1h10v10H1z'], ['#81bc06', 'M12 1h10v10H12z'], ['#05a6f0', 'M1 12h10v10H1z'], ['#ffba08', 'M12 12h10v10H12z']]),
};
const NOME_PROV = { google: 'Google', github: 'GitHub', azure: 'Microsoft' };

// Botão do topo: "Entrar" ou a inicial de quem está conectado.
export function botaoConta() {
  const nome = nomeUsuario();
  const rot = U ? L(`Conta de ${nome}`, `${nome}'s account`) : L('Entrar', 'Sign in');
  return h('button', { class: `botao-icone conta-btn${U ? ' dentro' : ''}`, type: 'button', 'aria-label': rot, title: rot, onclick: () => abrirConta() },
    U ? h('span', { class: 'inicial', 'aria-hidden': 'true' }, (nome.trim()[0] || '?').toUpperCase()) : [icone('cracha'), h('span', { class: 'cb-tx', 'aria-hidden': 'true' }, L('Entrar', 'Sign in'))]);
}

export function abrirConta(erro = '', pedir = false) {
  const voltarFoco = document.activeElement;
  const fechar = () => { dlg.close(); dlg.remove(); if (voltarFoco?.isConnected) voltarFoco.focus?.(); };
  const corpo = h('div', { class: 'conta-corpo' });
  const dlg = h('dialog', { class: 'ajustes conta', 'aria-labelledby': 'ct-t' },
    h('div', { class: 'aj-cab' }, h('h2', { id: 'ct-t' }, U ? L('Sua conta', 'Your account') : pedir ? L('Entre para continuar', 'Sign in to continue') : L('Entrar na Code Fauna', 'Sign in to Code Fauna')),
      h('button', { class: 'botao-icone', type: 'button', 'aria-label': t('fechar'), onclick: fechar }, '✕')),
    corpo);
  dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  document.body.append(dlg);
  dlg.showModal();

  if (U) {
    let confirmar = false; const separado = cliqueSeparado();
    const frase = () => (situacao === 'erro'
      ? L('Não deu para sincronizar agora. O progresso continua salvo neste aparelho.', 'Could not sync right now. Your progress is still saved on this device.')
      : situacao === 'dentro' ? L('Progresso sincronizado com a conta.', 'Progress synced with your account.')
        : L('Sincronizando com a conta…', 'Syncing with your account…'));
    const estado = h('p', { class: 'small', role: 'status' }, frase());
    // a frase acompanha a conta enquanto a janela está aberta (nunca "sincronizado" antes da confirmação)
    let ultima = situacao;
    aoMudarJanela = () => { if (!dlg.isConnected) { aoMudarJanela = null; return; } if (situacao !== ultima && !estado.hasAttribute('data-fixo')) { ultima = situacao; estado.textContent = frase(); } };
    const aviso = h('p', { class: 'small aviso-apagar', hidden: true }, L('Isto apaga a conta Code Fauna inteira, com o progresso de todos os jogos e os certificados. Não dá para desfazer.', 'This deletes the whole Code Fauna account, with progress in every game and the certificates. It cannot be undone.'));
    const apagar = h('button', { class: 'btn perigo mini', type: 'button', onclick: async e => {
      if (!separado(e)) return;
      if (!confirmar) { confirmar = true; apagar.textContent = matchMedia('(pointer: coarse)').matches ? L('Tem certeza? Toque de novo para apagar', 'Are you sure? Tap again to delete') : L('Tem certeza? Clique de novo para apagar', 'Are you sure? Click again to delete'); aviso.hidden = false; return; }
      apagar.disabled = true;
      if (await apagarConta()) { anunciar(L('Conta apagada.', 'Account deleted.')); fechar(); aoMudar(); }
      else { apagar.disabled = false; estado.dataset.fixo = ''; estado.textContent = L('Não deu para apagar agora. Tente de novo.', 'Could not delete right now. Try again.'); }
    } }, L('Apagar minha conta', 'Delete my account'));
    const manter = h('button', { class: 'btn branco mini manter', type: 'button', hidden: true, onclick: async () => {
      await sair(true); anunciar(L('Você saiu. Seu progresso continua neste aparelho.', 'You signed out. Your progress stays on this device.')); fechar();
    } }, L('Sair mantendo o progresso neste aparelho', 'Sign out and keep the progress on this device'));
    corpo.append(
      h('p', {}, L('Conectado como', 'Signed in as'), ' ', h('b', {}, nomeUsuario() || L('sem nome', 'no name')), U.app_metadata?.provider ? ` (${NOME_PROV[U.app_metadata.provider] || U.app_metadata.provider})` : ''),
      estado,
      h('div', { class: 'acoes esq' },
        h('button', { class: 'btn branco mini', type: 'button', onclick: async e => {
          const b = e.currentTarget; b.disabled = true; estado.dataset.fixo = ''; estado.textContent = L('Gravando na conta antes de sair…', 'Saving to your account before signing out…');
          const r = await sair(); b.disabled = false;
          if (r === 'salvo') { anunciar(L('Você saiu. Seu progresso está guardado na conta.', 'You signed out. Your progress is saved in your account.')); fechar(); return; }
          estado.textContent = L('A conta não confirmou a gravação. Seu progresso continua neste aparelho.', 'Your account did not confirm the save. Your progress stays on this device.');
          estado.setAttribute('role', 'alert'); manter.hidden = false; manter.focus();
        } }, L('Sair', 'Sign out')),
        h('button', { class: 'btn branco mini', type: 'button', onclick: baixarDados }, L('Baixar meus dados', 'Download my data'))),
      manter, h('hr'), aviso, apagar);
    return;
  }

  // os botões aparecem na hora (nunca uma janela parada em "carregando"); quando a conta responde, some o que não estiver ligado
  const lista = h('div', { class: 'provedores', role: 'group', 'aria-label': L('Entrar com', 'Sign in with') });
  const falha = h('p', { class: 'small aviso-conta', role: 'alert', hidden: !erro }, erro);
  const botao = p => h('button', { class: `btn creme provedor prov-${p}`, type: 'button', 'data-prov': p, onclick: async e => {
    const b = e.currentTarget; b.disabled = true;
    falha.hidden = true;
    try { await entrar(p); } catch {
      b.disabled = false;
      falha.textContent = contaFora();
      falha.hidden = false;
    }
  } }, MARCAS[p](), L(`Entrar com ${NOME_PROV[p]}`, `Sign in with ${NOME_PROV[p]}`));
  lista.append(...(ativos && ativos.length ? ativos : NUVEM.provedores).map(botao));
  corpo.append(
    h('p', {}, L('A primeira missão é livre. Para continuar, entre com a sua conta: é grátis, e o que você já fez neste aparelho vai junto. O progresso fica salvo na nuvem, você continua em outro aparelho e pode emitir o certificado com código de validação. É a mesma conta dos outros jogos da Code Fauna.', 'The first mission is open to everyone. To go on, sign in with your account: it is free, and what you have already done on this device comes with you. Your progress is saved in the cloud, you can continue on another device and issue the certificate with a verification code. It is the same account as the other Code Fauna games.')),
    falha, lista,
    h('p', { class: 'small' }, L('Entre sempre com a mesma conta. Com outro e-mail, o jogo abre uma conta separada, sem o seu progresso.', 'Always sign in with the same account. With another email, the game opens a separate account, without your progress.')),
    h('p', { class: 'small' }, L('Guardamos o seu nome, e-mail, foto do perfil e progresso, só para salvar o seu jogo. Não mandamos e-mails. Dá para baixar ou apagar tudo quando quiser.', 'We store your name, email, profile picture and progress, only to save your game. We do not send emails. You can download or delete everything whenever you like.')));
  queueMicrotask(() => lista.querySelector('button')?.focus());
  provedoresAtivos().then(at => {
    // se não deu para saber quais estão ligados, ficam os três; o login avisa se algum não estiver
    if (!at && !erro) { falha.textContent = contaFora(); falha.hidden = false; }
    if (!at || !at.length) return;
    const tinhaFoco = lista.contains(document.activeElement);
    lista.querySelectorAll('button[data-prov]').forEach(b => { if (!at.includes(b.dataset.prov)) b.remove(); });
    if (tinhaFoco && !lista.contains(document.activeElement)) lista.querySelector('button')?.focus();
  });
}
