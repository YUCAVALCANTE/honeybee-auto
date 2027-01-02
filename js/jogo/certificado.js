// Honeybee.auto: certificado do curso (todas as missões jogáveis), com código de validação e QR pela base comum do hub
// (docs/certificados.md da Code Fauna: sigla HNY, emissão só para quem entrou e concluiu, conferida no banco).
// Sem conta, o certificado aparece sem código, com o aviso de que só o emitido pela conta é validável.
import { t, L, getLang } from './i18n.js';
import { h, anunciar, limpar, rodape } from './ui.js';
import * as E from './estado.js';
import { usuario, nomeUsuario, abrirConta, emitirCertificado, carregarAjudanteCert } from './conta.js';
import { calcularConquistas, selo, CONQUISTAS } from './conquistas.js';
const CONQ_PROJETO = CONQUISTAS.find(c => c.id === 'projeto');

// O curso fecha com todas as missões e, se o conteúdo tiver projeto final, com ele aprovado (missoes['projeto-final'])
export const cursoCompleto = C => C.ordem.every(id => E.estado().missoes[id]?.concluida) && (!C.projeto || !!E.estado().missoes[C.projeto.id]?.concluida);
const dataLonga = ms => new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms));

const MOTIVOS = {
  precisa_entrar: () => L('Entre com a sua conta Code Fauna para emitir o certificado com código de validação.', 'Sign in with your Code Fauna account to issue the certificate with a verification code.'),
  curso_incompleto: e => { const n = Math.max(1, (e.minimo || 0) - (e.feitos || 0)); return L(`A conta ainda mostra ${n} ${n === 1 ? 'missão' : 'missões'} por concluir. Se você acabou de terminar, espere alguns segundos e tente de novo.`, `Your account still shows ${n} ${n === 1 ? 'mission' : 'missions'} left. If you just finished, wait a few seconds and try again.`); },
  nome_invalido: () => L('O nome precisa ter de 2 a 80 caracteres.', 'The name must be 2 to 80 characters long.'),
  rede: () => L('Não deu para emitir agora. Tente de novo em instantes.', 'Could not issue it right now. Try again in a moment.'),
};

export function telaCertificado(C, raiz) {
  const st = E.estado();
  const total = C.ordem.length;
  const feitas = C.ordem.filter(id => st.missoes[id]?.concluida).length;
  const voltar = h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante'));
  const titulo = L('Certificado', 'Certificate');

  const projetoFalta = C.projeto && !st.missoes[C.projeto.id]?.concluida;
  const bloqueado = (falta, ...resto) => h('section', { class: 'papel cert-falta' }, selo(CONQ_PROJETO, false), h('div', { class: 'cf-tx' }, h('p', { class: 'fim-xp' }, falta), ...resto));
  // o favo de progresso: os 12 mundos e o projeto final, cada célula cheia conforme as missões feitas
  const favo = () => h('ol', { class: 'cert-favo', 'aria-label': L(`Progresso: ${feitas} de ${total} missões`, `Progress: ${feitas} of ${total} missions`) },
    C.mundos.map(m => { const k = m.missoes.filter(id => st.missoes[id]?.concluida).length, nn = String(m.numero).padStart(2, '0');
      return h('li', { class: k === m.missoes.length ? 'cheia' : k ? 'meia' : 'vazia' }, h('span', { class: 'cfv-cel', 'aria-hidden': 'true' }, h('img', { src: `img/glifo-${nn}.svg`, alt: '', width: 34, height: 34 })), h('span', { class: 'cfv-tx' }, h('b', {}, `${t('mundo', { n: m.numero })}`), ` ${k}/${m.missoes.length}`)); }),
    C.projeto ? h('li', { class: `cfv-proj ${projetoFalta ? 'vazia' : 'cheia'}` }, h('span', { class: 'cfv-cel', 'aria-hidden': 'true' }, h('img', { src: 'img/glifo-projeto.svg', alt: '', width: 34, height: 34 })), h('span', { class: 'cfv-tx' }, h('b', {}, t('projeto')), projetoFalta ? L(' a fazer', ' to do') : ' ✓')) : null);
  if (feitas === total && projetoFalta) {
    limpar(raiz).append(h('article', { class: 'pagina-cert envelope' }, voltar,
      h('h1', { tabindex: '-1' }, titulo),
      bloqueado(L('Falta o projeto final', 'Only the final project left'), h('p', { class: 'lead' }, L(`Você concluiu as ${total} missões. Falta o projeto final, aprovado com ${C.projeto.minimo} de 100 pontos. No fim, a Honey confere e assina.`, `You've completed all ${total} missions. The final project is left, passed with ${C.projeto.minimo} out of 100 points. At the end, Honey checks it and signs it.`))), favo(),
      h('div', { class: 'acoes esq' }, h('a', { class: 'btn laranja', href: '#/projeto' }, L('Fazer o projeto final', 'Do the final project')))), rodape());
    return;
  }
  if (feitas < total) {
    limpar(raiz).append(h('article', { class: 'pagina-cert envelope' }, voltar,
      h('h1', { tabindex: '-1' }, titulo),
      bloqueado(L(`falta${total - feitas > 1 ? 'm' : ''} ${total - feitas} ${total - feitas > 1 ? 'missões' : 'missão'}`, `${total - feitas} mission${total - feitas > 1 ? 's' : ''} left`), h('p', { class: 'lead' }, L(`Você concluiu ${feitas} de ${total} missões. O certificado sai quando as ${total} estiverem concluídas${C.projeto ? ' e o projeto final for aprovado' : ''}.`, `You have completed ${feitas} of ${total} missions. The certificate is available once all ${total} are complete${C.projeto ? ' and the final project is passed' : ''}.`)),
      h('p', { class: 'small' }, L('Com a conta Code Fauna, ele vem com um código e um QR code que qualquer pessoa pode conferir.', 'With a Code Fauna account, it comes with a code and a QR code anyone can verify.'))), favo(),
      h('div', { class: 'acoes esq' }, h('a', { class: 'btn laranja', href: '#/' }, L('Seguir a jornada', 'Continue the journey')))), rodape());
    return;
  }

  const quando = Math.max(...[...C.ordem, ...(C.projeto ? [C.projeto.id] : [])].map(id => st.missoes[id].concluidaEm || Date.now()));
  const notaProjeto = C.projeto ? st.missoes[C.projeto.id]?.nota : null;
  const nomeTxt = h('span', { class: 'cert-nome' });
  const nomeAtual = () => (st.ajustes.nome?.trim() || nomeUsuario() || '').slice(0, 80);
  const pintarNome = () => { nomeTxt.textContent = st.certificado?.nome || nomeAtual() || L('(seu nome)', '(your name)'); };
  const campo = h('input', { id: 'cert-nome', type: 'text', maxlength: '80', autocomplete: 'name', value: nomeAtual() });
  campo.addEventListener('input', () => { E.ajustar('nome', campo.value.slice(0, 80)); if (!st.certificado) pintarNome(); });
  const validacao = h('div', { class: 'cert-validacao', hidden: true });
  const status = h('div', { class: 'cert-status', 'aria-live': 'polite' });
  const carga = h('p', { class: 'cert-carga', hidden: true });

  function mostrarCodigo(cert) {
    limpar(validacao);
    const qr = h('div', { class: 'cert-qr' });
    if (cert.qr) {
      const doc = new DOMParser().parseFromString(cert.qr, 'image/svg+xml');
      if (doc.documentElement?.nodeName === 'svg') qr.append(document.importNode(doc.documentElement, true));
    }
    const url = cert.url || `https://yucavalcante.com/code-fauna/validar/?c=${encodeURIComponent(cert.codigo)}`;
    validacao.append(qr, h('div', {},
      h('p', { class: 'cert-codigo-rot' }, L('Código de validação', 'Verification code')),
      h('p', { class: 'cert-codigo' }, cert.codigo),
      h('p', { class: 'cert-verifique' }, L('Confira a autenticidade em', 'Verify at'), ' ', h('a', { href: url }, 'yucavalcante.com/code-fauna/validar/'))));
    validacao.hidden = false;
    pintarNome();
  }

  const emitir = h('button', { class: 'btn laranja', type: 'button', onclick: async () => {
    emitir.disabled = true;
    limpar(status).append(h('p', {}, L('Emitindo…', 'Issuing…')));
    try {
      const cert = await emitirCertificado(campo.value.trim() || nomeAtual());
      st.certificado = { codigo: cert.codigo, nome: cert.nome, url: cert.url, qr: cert.qr, em: cert.emitido_em };
      E.salvar();
      mostrarCodigo(st.certificado);
      const ok = L('Certificado emitido.', 'Certificate issued.');
      limpar(status).append(h('p', { class: 'ok' }, ok));
      anunciar(`${ok} ${cert.codigo}`);
    } catch (e) {
      limpar(status).append(h('p', { class: 'erro' }, e.texto || (MOTIVOS[e.motivo] || MOTIVOS.rede)(e)),
        e.motivo === 'precisa_entrar' ? h('button', { class: 'btn branco mini', type: 'button', onclick: () => abrirConta() }, L('Entrar', 'Sign in')) : null);
    } finally { emitir.disabled = false; }
  } }, st.certificado?.codigo ? L('Emitir de novo (o código continua o mesmo)', 'Issue again (same code)') : L('Emitir com código', 'Issue with code'));

  // o nome vem primeiro e sozinho: o que se digita aparece no papel na hora; a conta é um convite à parte, depois do certificado
  const blocoNome = h('section', { class: 'cartao cert-nome-bloco' },
    h('p', { class: 'cert-campo' }, h('label', { for: 'cert-nome' }, L('Seu nome aparece assim', 'Your name appears like this')), campo,
      h('small', {}, L('O certificado logo abaixo muda enquanto você digita.', 'The certificate below changes as you type.'))));
  const blocoEmitir = usuario()
    ? h('section', { class: 'cartao cert-emitir' },
        h('h2', {}, L('Certificado com código de validação', 'Certificate with verification code')),
        h('p', {}, L(`O banco confere no progresso salvo na sua conta se as ${total} missões${C.projeto ? ' e o projeto final' : ''} foram concluídos e gera um código único, com QR code. Sai com o nome escrito acima; emitir de novo corrige o nome até 2 vezes, nos 7 dias depois da emissão, e mantém o código.`, `The database checks the progress saved in your account for all ${total} missions${C.projeto ? ' and the final project' : ''} and generates a unique code, with a QR code. It uses the name typed above; issuing again fixes the name up to 2 times, within 7 days of issue, and keeps the code.`)),
        h('div', { class: 'acoes esq' }, emitir), status)
    : h('section', { class: 'cartao cert-emitir cert-convite' },
        h('h2', {}, L('Quer um código de validação?', 'Want a verification code?')),
        h('p', {}, L('Entre na sua conta Code Fauna e o certificado ganha um código e um QR code que qualquer pessoa pode conferir. É opcional: sem conta, ele pode ser impresso do mesmo jeito, só não tem código.', 'Sign in to your Code Fauna account and the certificate gets a code and a QR code anyone can verify. It is optional: without an account it can be printed just the same, only without a code.')),
        h('div', { class: 'acoes esq' }, h('button', { class: 'btn branco', type: 'button', onclick: () => abrirConta() }, L('Entrar na conta Code Fauna', 'Sign in to Code Fauna'))));

  const conquistas = calcularConquistas(C, st).filter(c => c.ganha);
  const certificado = h('section', { class: 'certificado', 'aria-labelledby': 'cert-h' },
    h('span', { class: 'cert-canto cc-a', 'aria-hidden': 'true' }), h('span', { class: 'cert-canto cc-b', 'aria-hidden': 'true' }),
    h('p', { class: 'cert-marca' }, h('img', { src: 'img/marca.svg', alt: '', width: 28, height: 28 }), h('span', { class: 'cm-tx' }, 'Code Fauna · Honeybee.auto')),
    h('h2', { id: 'cert-h' }, L('Certificado de conclusão', 'Certificate of completion')),
    h('p', { class: 'cert-texto' }, L('Certificamos que', 'This certifies that'), ' ', nomeTxt, ' ',
      L(`concluiu as ${total} missões dos ${C.mundos.length} mundos de Honeybee.auto\u00a0· Automação de processos, com o projeto final “${C.projeto ? C.projeto.titulo.pt.replace(/^(\S+) (\S+)/, '$1\u00a0$2') : ''}”${notaProjeto ? ` (${notaProjeto}\u00a0de\u00a0100\u00a0pontos)` : ''}.`,
        `completed all ${total} missions across the ${C.mundos.length} worlds of Honeybee.auto\u00a0· Process automation, with the final project “${C.projeto ? C.projeto.titulo.en.replace(/^(\S+) (\S+)/, '$1\u00a0$2') : ''}”${notaProjeto ? ` (${notaProjeto}\u00a0out of\u00a0100\u00a0points)` : ''}.`)),
    // os 12 mundos como um fluxo só, que termina no projeto final
    h('ol', { class: 'cert-fluxo', 'aria-hidden': 'true' }, C.mundos.map(m => h('li', {}, h('img', { src: `img/mundo-${String(m.numero).padStart(2, '0')}.svg`, alt: '', width: 120, height: 120 }))), h('li', { class: 'cf-fim' }, h('img', { src: 'img/projeto.svg', alt: '', width: 120, height: 120 }))),
    h('p', { class: 'cert-temas' }, L('Mapa as-is e to-be · gatilhos por evento, agenda e consulta · ações e parâmetros · regras e tabelas de decisão · mapeamento e normalização de dados · APIs e webhooks · repetição, idempotência e fila de erros · RPA e seus limites · comparação de plataformas · agentes de IA com aprovação humana · ROI e payback · permissões, registros e manutenção', 'As-is and to-be maps · event, scheduled and polling triggers · actions and parameters · rules and decision tables · data mapping and normalisation · APIs and webhooks · retries, idempotency and error queues · RPA and its limits · comparing platforms · AI agents with human approval · ROI and payback · permissions, logs and maintenance')),
    carga, h('p', { class: 'cert-data' }, dataLonga(quando)), validacao,
    h('div', { class: 'cert-pe' }, h('figure', { class: 'fala-fig cert-honey', 'aria-hidden': 'true' }, h('img', { src: 'img/honey.svg', alt: '', width: 300, height: 290 })), h('p', { class: 'cert-assina' }, h('b', {}, 'Honey'), h('small', {}, L('abelha operária e arquiteta de fluxos da Cooperativa Melia', 'worker bee and flow architect of the Melia Co-op'))), h('img', { class: 'cert-lacre', src: 'img/projeto.svg', alt: '', width: 120, height: 120 })));

  pintarNome();
  if (st.certificado?.codigo) mostrarCodigo(st.certificado);
  // carga horária: a mesma tabela de todos os jogos, no ajudante do hub (só aparece se ele responder)
  carregarAjudanteCert().then(CF => {
    const hrs = CF?.cargaHoraria?.('auto');
    if (hrs) { carga.textContent = L(`Carga horária: ${hrs} h`, `Workload: ${hrs} h`); carga.hidden = false; }
  }).catch(() => {});

  limpar(raiz).append(h('article', { class: 'pagina-cert envelope' }, voltar,
    h('h1', { tabindex: '-1' }, titulo),
    blocoNome, certificado,
    h('p', { class: 'cert-nota' }, L('Honeybee.auto é um jogo gratuito e de código aberto da Code Fauna. Este certificado registra a conclusão das atividades; não é um diploma nem acreditação profissional.', 'Honeybee.auto is a free, open-source Code Fauna game. This certificate records completion of the activities; it is not a diploma or professional accreditation.')),
    blocoEmitir,
    conquistas.length ? h('div', { class: 'cert-selos' }, h('p', { class: 'kicker' }, L('Selos ganhos', 'Badges earned')), conquistas.map(c => h('span', { class: 'cert-selo' }, selo(c, true), h('small', {}, L(c.nome.pt, c.nome.en))))) : null,
    h('div', { class: 'acoes esq' }, h('button', { class: 'btn branco', type: 'button', onclick: () => print() }, L('Imprimir ou salvar em PDF', 'Print or save as PDF')))), rodape());
}
