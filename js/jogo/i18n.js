// Honeybee.auto: textos fixos da interface em PT e EN. tx() lê os textos {pt, en} do conteúdo.
const CHAVE_IDIOMA = 'code-fauna-idioma';
let lang = 'pt';
export const getLang = () => lang;
export function setLang(l, guardar = false) {
  lang = l === 'en' ? 'en' : 'pt';
  document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
  if (guardar) { try { localStorage.setItem(CHAVE_IDIOMA, lang); } catch { /* sem armazenamento */ } }
}
// Idioma: ?lang= na URL, depois o escolhido em qualquer jogo da Code Fauna, depois o do navegador.
export function idiomaInicial() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'pt') return q;
  try { const g = localStorage.getItem(CHAVE_IDIOMA); if (g === 'en' || g === 'pt') return g; } catch { /* nada */ }
  return /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en';
}
// o número nunca se separa do cifrão nem da unidade
const junta = x => x.replaceAll('R$ ', 'R$\u00a0').replace(/(\d) (?=(?:h|min|s|ms|kg|g|mil|reais|meses|dias|%)(?![\wÀ-ú]))/g, '$1\u00a0');
export const tx = o => junta(o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.pt ?? ''));
export const L = (pt, en) => { const x = lang === 'en' ? en : pt; return typeof x === 'string' ? junta(x) : x; };
// Dicas e metas dos laboratórios no celular/tablet (pointer: coarse): "toque" no lugar de "clique" e sem o caminho
// pelo teclado (Enter, Tab, setas), que lá não existe. Os textos que ensinam mouse e teclado (lições) não passam por aqui.
const TROCAS_TOQUE = [
  [/\s*Se preferir o teclado:[^.]*\./g, ''], [/\s*If you prefer the keyboard:[^.]*\./g, ''],
  [/\s*\((?:ou )?Tab até [^)]*\)/g, ''], [/\s*\(Tab to [^)]*\)/g, ''],
  [/\s*\(ou (?:escolher e apertar )?Enter\)/g, ''], [/\s*\(or (?:choose it and press )?Enter\)/g, ''],
  [/e aperte Enter/g, 'e toque em ✓'], [/and press Enter/g, 'and tap ✓'],
  [/clique com o botão direito/g, 'toque e segure'], [/Clique com o botão direito/g, 'Toque e segure'],
  [/[Rr]ight-click(?:ing)?/g, m => (m[0] === 'R' ? 'Long-press' : 'long-press') + (m.endsWith('ing') ? 'ing' : '')],
  [/duplo clique/g, 'toque duplo'], [/Duplo clique/g, 'Toque duplo'], [/double-click/g, 'double-tap'], [/Double-click/g, 'Double-tap'],
  [/\bClique\b/g, 'Toque'], [/\bclique\b/g, 'toque'], [/\bclicar\b/g, 'tocar'], [/\bClicar\b/g, 'Tocar'],
  [/\bClick\b/g, 'Tap'], [/\bclick\b/g, 'tap'], [/\bclicking\b/g, 'tapping'],
];
export const ehToque = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
export const praToque = o => { if (!ehToque() || o == null) return o; let s = tx(o); for (const [a, b] of TROCAS_TOQUE) s = s.replace(a, b); return s; };

const T = {
  pt: {
    tentarDeNovo: 'Tentar de novo',
    titulo: 'Curso de automação de processos, jogando · Honeybee.auto',
    voltarCf: 'Voltar para a Code Fauna', ajustes: 'Ajustes', fechar: 'Fechar', idioma: 'Idioma', inicio: 'Início',
    lead: 'A Cooperativa Melia perde horas com tarefas repetidas toda semana. Com a Honey, uma abelha operária, você primeiro redesenha o processo e só depois automatiza, com gatilhos, regras, tratamento de falhas e uma pessoa aprovando o que importa.',
    comecar: 'Começar a jornada', continuar: 'Continuar', continuarMissao: 'Continuar: {m}', proximaMissao: 'Próxima missão:', primeiraVez: 'A primeira missão leva uns cinco minutos.',
    xp: 'XP', nivel: 'Nível', sequencia: 'Dias seguidos', meta: 'Meta da semana', metaDias: '{a} de {b} {b|dia|dias}', semMeta: 'Definir meta',
    slogan: 'Trabalhe melhor, em equipe.', estante: 'O favo da Cooperativa Melia', estanteTx: 'Cada célula é um mundo com três missões. Termine as três e a célula se enche de mel. O mel corre do primeiro favo ao último.',
    ato: 'Parte {n}', mundo: 'Mundo {n}', missoesDe: '{a} de {b} missões', travado: 'Conclua o mundo {n} para abrir', aberto: 'Aberto', completo: 'Completo',
    gavetas: 'Na colmeia', revisao: 'Revisão', revisaoTx: '{n} {n|pergunta|perguntas} para hoje', revisaoNada: 'Nada para hoje', diario: 'Caderno de fluxos', diarioTx: '{n} {n|regra anotada|regras anotadas}',
    conquistas: 'Selos', conquistasTx: '{a} de {b} selos', certificado: 'Certificado', certificadoTx: '{a}/{b} missões + projeto final', jaSei: 'Já sei um pouco', jaSeiTx: 'Teste rápido por parte',
    projeto: 'Projeto final', projetoTx: 'A operação da colmeia, antes e depois',
    sumario: 'Sumário', vaiSaber: 'Ao fim deste mundo você sabe', desafioAto: 'Desafio', nova: 'Nova', emAndamento: 'Em andamento', concluida: 'Concluída', pulada: 'Liberada pelo teste',
    jogar: 'Jogar', jogarDeNovo: 'Jogar de novo', retomar: 'Retomar', voltarEstante: 'Voltar ao favo',
    passo: 'Passo {a} de {b}', verificar: 'Verificar', seguir: 'Seguir', pedirDica: 'Dica', dicaN: 'Ver dica {a}', exemplo: 'Ver o raciocínio', comecarMissao: 'Começar a missão',
    certo: 'Isso!', quase: 'Quase', ainda: 'Ainda não', escolhaUma: 'Escolha uma opção antes de verificar.', escolhaAlgo: 'Marque pelo menos uma opção.', classifiqueTodos: 'Escolha um grupo para cada item.', preenchaTudo: 'Preencha todas as células.', digiteNumero: 'Escreva um número, como 12 ou 12,5.', treineAntes: 'Mexa na bancada antes de verificar.',
    certeza: 'Antes de verificar: quanta certeza você tem?', certeza1: 'Chute', certeza2: 'Acho que sim', certeza3: 'Tenho certeza',
    calibrou: 'Você tinha certeza e acertou: confiança bem calibrada.', surpresa: 'Você tinha certeza e não era isso. Ótimo: é a surpresa que mais ensina.',
    casoNovo: 'Situação nova', casoNovoTx: 'Agora sem a explicação: use o que a missão mostrou.', regraDiario: 'Para o caderno de fluxos', ideia: 'A ideia', termos: 'Palavras novas',
    fimTitulo: 'Missão concluída', fimXp: '+{n} XP', fimNivel: 'Marca da missão: {n}', nivel1: 'Feita com o exemplo', nivel2: 'Feita sem ajuda', nivel3: 'Sem ajuda, até no caso novo',
    nivelExp1: 'Você chegou até o fim, e com o exemplo isso também vale. Quando quiser, refaça sem ele e a marca sobe.', nivelExp2: 'Você resolveu as etapas sem ajuda. Para a marca máxima, jogue de novo errando no máximo uma pergunta e acerte também o caso novo sem dica.', nivelExp3: 'Marca máxima: resolveu tudo sem ajuda, até o caso novo.',
    proxima: 'Próxima missão', proximoMundo: 'Próximo mundo', paraEstante: 'Voltar ao favo', retomando: 'Você parou aqui da última vez.',
    ordemCima: 'Subir', ordemBaixo: 'Descer', posicao: 'posição {a} de {b}',
    textoMaior: 'Texto maior', contraste: 'Mais contraste', animacoes: 'Animações', sons: 'Sons', metricas: 'Métricas anônimas', metricasTx: 'Ajudam a descobrir onde as pessoas travam. Nada que você digita sai do aparelho.',
    apagar: 'Apagar meu progresso neste aparelho', apagarConta: 'Apagar meu progresso no Honeybee.auto, neste aparelho e na conta', apagarQ: 'Tem certeza? Clique de novo para apagar.', apagado: 'Progresso apagado.', sim: 'Ligado', nao: 'Desligado', auto: 'Seguir o sistema',
    rodape: 'Honeybee.auto faz parte da Code Fauna. Gratuito e de código aberto. A cooperativa, os personagens, as plataformas e os valores são fictícios: nada no jogo envia mensagem, mexe em conta ou conecta serviço real.', privacidade: 'Privacidade', termosUso: 'Termos de uso', ementa: 'Ementa', codigo: 'Código no GitHub',
    erroCarregar: 'O jogo não terminou de baixar. Pode ter sido a internet.', semArmazenamento: 'Este navegador não deixa guardar o progresso. Dá para jogar, mas ele some ao fechar.',
    oficina: 'Bancada livre', oficinaTx: 'Uma semana de pedidos para ligar e desligar peças', abelha: 'A abelha de verdade', quemHoney: 'Honey', quemGui: 'Gui', quemNeide: 'Dona Neide', quemJade: 'Jade',
    avisoSimulado: 'tudo aqui é simulado. Nenhum fluxo envia mensagem, mexe em conta ou conecta serviço de verdade.',
    nivelNome1: 'Operária curiosa', nivelNome2: 'Mapeadora de processos', nivelNome3: 'Montadora de gatilhos', nivelNome4: 'Tradutora de dados', nivelNome5: 'Guarda das falhas', nivelNome6: 'Medidora de ganhos', nivelNome7: 'Arquiteta da colmeia', nivelNome8: 'Guia da dança', nivelNome9: 'Fundadora do enxame', nivelNome10: 'Rainha dos fluxos',
  },
  en: {
    tentarDeNovo: 'Try again',
    titulo: 'Process automation course, as a game · Honeybee.auto',
    voltarCf: 'Back to Code Fauna', ajustes: 'Settings', fechar: 'Close', idioma: 'Language', inicio: 'Home',
    lead: 'The Melia Co-op loses hours every week to repetitive tasks. With Honey, a worker bee, you redesign the process first and only then automate it, with triggers, rules, failure handling and a person approving what matters.',
    comecar: 'Start the journey', continuar: 'Continue', continuarMissao: 'Continue: {m}', proximaMissao: 'Next mission:', primeiraVez: 'The first mission takes about five minutes.',
    xp: 'XP', nivel: 'Level', sequencia: 'Day streak', meta: 'Weekly goal', metaDias: '{a} of {b} {b|day|days}', semMeta: 'Set a goal',
    slogan: 'Work smarter, together.', estante: 'The Melia Co‑op honeycomb', estanteTx: 'Each cell is a world with three missions. Finish all three and the cell fills with honey. Honey runs from the first comb to the last.',
    ato: 'Part {n}', mundo: 'World {n}', missoesDe: '{a} of {b} missions', travado: 'Finish world {n} to open', aberto: 'Open', completo: 'Complete',
    gavetas: 'In the hive', revisao: 'Review', revisaoTx: '{n} {n|question|questions} for today', revisaoNada: 'Nothing for today', diario: 'Flow notebook', diarioTx: '{n} {n|rule|rules} written down',
    conquistas: 'Badges', conquistasTx: '{a} of {b} badges', certificado: 'Certificate', certificadoTx: '{a}/{b} missions + final project', jaSei: 'I know a bit', jaSeiTx: 'Quick test per part',
    projeto: 'Final project', projetoTx: 'The hive\'s operation, before and after',
    sumario: 'Contents', vaiSaber: 'By the end of this world you can', desafioAto: 'Challenge', nova: 'New', emAndamento: 'In progress', concluida: 'Completed', pulada: 'Unlocked by the test',
    jogar: 'Play', jogarDeNovo: 'Play again', retomar: 'Resume', voltarEstante: 'Back to the comb',
    passo: 'Step {a} of {b}', verificar: 'Check', seguir: 'Continue', pedirDica: 'Hint', dicaN: 'Show hint {a}', exemplo: 'See the reasoning', comecarMissao: 'Start the mission',
    certo: 'That\'s it!', quase: 'Almost', ainda: 'Not yet', escolhaUma: 'Pick an option before checking.', escolhaAlgo: 'Mark at least one option.', classifiqueTodos: 'Pick a group for each item.', preenchaTudo: 'Fill in every cell.', digiteNumero: 'Type a number, such as 12 or 12.5.', treineAntes: 'Change something on the bench before checking.',
    certeza: 'Before checking: how sure are you?', certeza1: 'Guess', certeza2: 'I think so', certeza3: 'I\'m sure',
    calibrou: 'You were sure and you were right: well-calibrated confidence.', surpresa: 'You were sure and it wasn\'t that. Great: this is the surprise that teaches most.',
    casoNovo: 'New situation', casoNovoTx: 'Now without the explanation: use what the mission showed.', regraDiario: 'For the flow notebook', ideia: 'The idea', termos: 'New words',
    fimTitulo: 'Mission complete', fimXp: '+{n} XP', fimNivel: 'Mission mark: {n}', nivel1: 'Done with the example', nivel2: 'Done without help', nivel3: 'No help, even in the new case',
    nivelExp1: 'You made it to the end, and with the example that counts too. Whenever you like, redo it without it and the mark goes up.', nivelExp2: 'You solved the steps without help. For the top mark, play again with one wrong answer at most, and also get the new case right without a hint.', nivelExp3: 'Top mark: you solved everything without help, even the new case.',
    proxima: 'Next mission', proximoMundo: 'Next world', paraEstante: 'Back to the comb', retomando: 'You stopped here last time.',
    ordemCima: 'Move up', ordemBaixo: 'Move down', posicao: 'position {a} of {b}',
    textoMaior: 'Larger text', contraste: 'More contrast', animacoes: 'Animations', sons: 'Sounds', metricas: 'Anonymous metrics', metricasTx: 'They help find where people get stuck. Nothing you type leaves your device.',
    apagar: 'Delete my progress on this device', apagarConta: 'Delete my Honeybee.auto progress, on this device and in my account', apagarQ: 'Are you sure? Click again to delete.', apagado: 'Progress deleted.', sim: 'On', nao: 'Off', auto: 'Follow the system',
    rodape: 'Honeybee.auto is part of Code Fauna. Free and open source. The co-op, characters, platforms and amounts are fictional: nothing in the game sends messages, touches accounts or connects to real services.', privacidade: 'Privacy', termosUso: 'Terms of use', ementa: 'Syllabus', codigo: 'Code on GitHub',
    erroCarregar: 'The game didn\'t finish downloading. It may have been the connection.', semArmazenamento: 'This browser won\'t let us save progress. You can play, but it is lost when you close it.',
    oficina: 'Open bench', oficinaTx: 'A week of orders to switch pieces on and off', abelha: 'The real honeybee', quemHoney: 'Honey', quemGui: 'Gui', quemNeide: 'Dona Neide', quemJade: 'Jade',
    avisoSimulado: 'everything here is simulated. No flow sends messages, touches accounts or connects to real services.',
    nivelNome1: 'Curious worker', nivelNome2: 'Process mapper', nivelNome3: 'Trigger builder', nivelNome4: 'Data translator', nivelNome5: 'Failure guard', nivelNome6: 'Gain measurer', nivelNome7: 'Hive architect', nivelNome8: 'Dance guide', nivelNome9: 'Swarm founder', nivelNome10: 'Queen of the flows',
  },
};

export function t(chave, vars) {
  let s = T[lang][chave] ?? T.pt[chave] ?? chave;
  // plural: {n|pergunta|perguntas} escolhe a forma pela quantidade
  if (vars) s = s.replace(/\{(\w+)\|([^|}]*)\|([^}]*)\}/g, (_, k, um, varios) => (Number(vars[k]) === 1 ? um : varios));
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

// nomes dos mundos (os mesmos da ementa, em conteudo/site.json)
export const NOME_MUNDO = [['Processo', 'Process'], ['Gatilho', 'Trigger'], ['Ações', 'Actions'], ['Regras', 'Conditions'], ['Dados', 'Transform'], ['Conexões', 'Connect'], ['Repetição', 'Retry'], ['Telas', 'RPA'], ['Plataforma', 'LowCode'], ['Agentes', 'Agents'], ['Medida', 'Measure'], ['Controle', 'Control']];
export const nomeMundo = n => L(...NOME_MUNDO[n - 1]);
