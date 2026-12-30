// Honeybee.auto: telas de leitura (a abelha de verdade) e a bancada livre: uma semana de pedidos da cooperativa
// para ligar e desligar as peças do motor de fluxos, sem metas. O que se mexe na bancada livre fica só neste aparelho.
import { t, L } from './i18n.js';
import { h, limpar, rico, rodape, bicho, nomeQuem, ESPECIE } from './ui.js';
import { pranchaHoney } from './prancha.js';
import * as E from './estado.js';
import { bancada } from './bancada.js';
import { inicial } from './fluxos.js';

const voltar = () => h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante'));

export function telaAbelha(raiz) {
  const V = [
    [L('Uma operária, muitas funções', 'One worker, many jobs'), L('Na *Apis mellifera*, a operária muda de trabalho com a idade: limpa células, alimenta larvas, constrói favos, guarda a entrada e, por último, sai para buscar néctar e pólen. Ninguém manda na colmeia inteira: cada uma responde ao que encontra.', 'In *Apis mellifera*, a worker changes jobs as she ages: she cleans cells, feeds larvae, builds comb, guards the entrance and, last of all, flies out for nectar and pollen. Nobody runs the whole hive: each bee responds to what she finds.')],
    [L('O favo é um fluxo bem desenhado', 'The comb is a well-designed flow'), L('A célula hexagonal guarda o máximo de mel com o mínimo de cera, e cada parede serve a duas células. Nada sobra, nada se repete: é o redesenho antes da automação.', 'The hexagonal cell holds the most honey with the least wax, and each wall serves two cells. Nothing is left over, nothing is repeated: it is redesign before automation.')],
    [L('Um aviso que chega a quem precisa', 'A message that reaches whoever needs it'), L('Na dança do requebrado, a abelha que achou flores mostra às outras a direção e a distância. Karl von Frisch decifrou essa dança e dividiu o Nobel de 1973. É um alerta que alguém lê, com o dado de que precisa.', 'In the waggle dance, the bee that found flowers shows the others the direction and distance. Karl von Frisch decoded this dance and shared the 1973 Nobel Prize. It is an alert someone reads, with the data they need.')],
    [L('Abelhas africanizadas, com franqueza', 'Africanised bees, frankly'), L('A maior parte das abelhas *Apis* do Brasil é africanizada: mistura das europeias com africanas trazidas em 1956 para pesquisa, cujos enxames escaparam no ano seguinte. Defendem a colmeia com mais vigor. Enxame não se mexe sem apicultor.', 'Most *Apis* bees in Brazil are Africanised: a mix of European bees and African ones brought in 1956 for research, whose swarms escaped the following year. They defend the hive more vigorously. A swarm is not to be touched without a beekeeper.')],
    [L('Quem mais está na história', 'Who else is in the story'), L('A **jataí** (*Tetragonisca angustula*) é uma abelha sem ferrão nativa; guardas pairam na entrada do ninho conferindo quem chega, como a Jade confere acessos. A **mamangava** (*Xylocopa*) é grande e cava o ninho na madeira, como o Gui, que quer fazer tudo sozinho. O **beija-flor-tesoura** (*Eupetomena macroura*), da Dona Neide, é comum nas cidades brasileiras e defende as flores do seu território.', 'The **jataí** (*Tetragonisca angustula*) is a native stingless bee; guards hover at the nest entrance checking who arrives, just as Jade checks access. The **carpenter bee** (*Xylocopa*) is large and digs its nest in wood, like Gui, who wants to do everything himself. The **swallow-tailed hummingbird** (*Eupetomena macroura*), Dona Neide, is common in Brazilian cities and defends the flowers in its territory.')],
    [L('O que é inventado', 'What is made up'), L('A Cooperativa Melia, as plataformas “Favo Flow”, “Enxame” e “Cera Low-code” e todos os números das missões são fictícios. Abelhas de verdade não preenchem planilha.', 'The Melia Co-op, the platforms “Favo Flow”, “Enxame” and “Cera Low-code” and every number in the missions are fictional. Real bees don\'t fill in spreadsheets.')]];
  limpar(raiz).append(h('div', { class: 'pagina' }, voltar(), h('article', { class: 'papel' }, h('p', { class: 'kicker' }, 'Apis mellifera'), h('h1', { tabindex: '-1' }, t('abelha')), pranchaHoney('prancha-abelha'),
    V.map(([a, b], i) => h('section', { class: 'verbete' }, h('h2', {}, h('span', { class: 'vb-n', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')), a), rico(b),
      i === 4 ? h('ul', { class: 'turma-pr' }, ['gui', 'jade', 'neide'].map(q => h('li', {}, h('figure', { class: 'fala-fig' }, bicho(q)), h('b', {}, nomeQuem(q)), h('small', {}, h('i', {}, ESPECIE[q]))))) : null))), rodape()));
  raiz.querySelector('h1').focus();
}

// ---------- bancada livre ----------
const CHAVE = 'honeybee-auto:oficina';
const ev = (id, pt, en, t, k = {}) => ({ id, nome: { pt, en }, t, ...k });
// uma semana de pedidos da loja da cooperativa (t em minutos desde segunda, 0 h)
export const SEMANA = {
  titulo: { pt: 'Uma semana de pedidos da Cooperativa Melia', en: 'A week of orders at the Melia Co-op' },
  nota: { pt: 'Segunda a domingo. A loja avisa por webhook, mas também aceita consulta a cada 15 min ou mais. Há reenvios, uma transportadora que oscila, um limite de taxa, datas em dd/mm/aaaa e pedidos de atacado que precisam de pessoa.', en: 'Monday to Sunday. The shop notifies by webhook, but also accepts polling every 15 min or more. There are resends, a carrier that wobbles, a rate limit, dates in dd/mm/yyyy and wholesale orders that need a person.' },
  horizonte: 10080, webhook: true, limiteConsulta: 15, minRevisao: 3, minManual: 5, atrasoManual: 240,
  passos: [{ pt: 'Pedido pago', en: 'Order paid' }, { pt: 'Validar e mapear', en: 'Validate and map' }, { pt: 'Regra de valor', en: 'Value rule' }, { pt: 'Etiqueta e nota', en: 'Label and invoice' }, { pt: 'Fila e alerta', en: 'Queue and alert' }],
  eventos: [
    ev('e1', 'Pedido 2101, 4 potes', 'Order 2101, 4 jars', 540, { valor: 120 }),
    ev('e2', 'Pedido 2101, reenviado pela loja', 'Order 2101, resent by the shop', 541, { dup: 'e1', valor: 120 }),
    ev('e3', 'Pedido 2102, transportadora oscilou', 'Order 2102, carrier wobbled', 620, { falhas: 1, valor: 90 }),
    ev('e4', 'Pedido 2103, data em dd/mm/aaaa', 'Order 2103, date in dd/mm/yyyy', 1500, { formato: 'br', valor: 60 }),
    ev('e5', 'Pedido 2104, sem CEP', 'Order 2104, no postcode', 1620, { falta: true, valor: 75 }),
    ev('e6', 'Pedido 2105, atacado de R$ 2.400', 'Order 2105, R$ 2,400 wholesale', 2900, { valor: 2400, deveHumano: true }),
    ev('e7', 'Pedido 2106, 12 potes', 'Order 2106, 12 jars', 3000, { valor: 380 }),
    ev('e8', 'Pedido 2107, tempo esgotado depois de criar a etiqueta', 'Order 2107, timeout after creating the label', 3100, { falhas: 1, parcial: true, valor: 150 }),
    ev('e9', 'Pedido 2108, resposta 429', 'Order 2108, 429 response', 4400, { falhas: 2, precisaEspera: true, valor: 210 }),
    ev('e10', 'Pedido 2109, CEP que não existe', 'Order 2109, postcode that does not exist', 4500, { falhas: 'sempre', valor: 95 }),
    ev('e11', 'Pedido 2110, 30 potes', 'Order 2110, 30 jars', 5800, { valor: 950 }),
    ev('e12', 'Pedido 2110, reenviado pela loja', 'Order 2110, resent by the shop', 5803, { dup: 'e11', valor: 950 }),
    ev('e13', 'Pedido 2111, transportadora fora do ar', 'Order 2111, carrier down', 7200, { falhas: 3, valor: 130 }),
    ev('e14', 'Pedido 2112, atacado de R$ 1.600', 'Order 2112, R$ 1,600 wholesale', 7300, { valor: 1600, deveHumano: true }),
    ev('e15', 'Pedido 2113, data em dd/mm/aaaa', 'Order 2113, date in dd/mm/yyyy', 8700, { formato: 'br', valor: 85 }),
    ev('e16', 'Pedido 2114, presente de R$ 1.200', 'Order 2114, R$ 1,200 gift order', 9900, { valor: 1200 }),
  ],
  campos: [
    { id: 'gatilho', rot: { pt: 'Gatilho', en: 'Trigger' }, tipo: 'opc', ini: 'manual', ops: [['manual', { pt: 'Manual', en: 'Manual' }], ['horario', { pt: 'Agendado', en: 'Scheduled' }], ['consulta', { pt: 'Consulta', en: 'Polling' }], ['evento', { pt: 'Evento', en: 'Event' }]] },
    { id: 'intervalo', rot: { pt: 'Intervalo do agendado ou da consulta', en: 'Scheduled or polling interval' }, tipo: 'num', ini: 60, passo: 15, min: 5, max: 1440, un: { pt: 'min', en: 'min' } },
    { id: 'validar', rot: { pt: 'Validar campos obrigatórios', en: 'Validate required fields' }, tipo: 'liga', ini: false },
    { id: 'mapa', rot: { pt: 'Formato de data esperado', en: 'Expected date format' }, tipo: 'opc', ini: 'iso', ops: [['br', { pt: 'dd/mm/aaaa', en: 'dd/mm/yyyy' }], ['iso', { pt: 'aaaa-mm-dd', en: 'yyyy-mm-dd' }]] },
    { id: 'limite', rot: { pt: 'Acima deste valor, vai para uma pessoa', en: 'Above this value, goes to a person' }, tipo: 'dinheiro', ini: 5000, passo: 100, min: 0, max: 10000 },
    { id: 'tentativas', rot: { pt: 'Tentativas extras', en: 'Extra attempts' }, tipo: 'num', ini: 0, passo: 1, min: 0, max: 6 },
    { id: 'espera', rot: { pt: 'Espera entre tentativas', en: 'Wait between attempts' }, tipo: 'opc', ini: 'fixa', ops: [['fixa', { pt: 'Fixa, 1 segundo', en: 'Fixed, 1 second' }], ['crescente', { pt: 'Crescente, com jitter', en: 'Growing, with jitter' }]] },
    { id: 'chave', rot: { pt: 'Chave de idempotência', en: 'Idempotency key' }, tipo: 'liga', ini: false },
    { id: 'filaErros', rot: { pt: 'Fila de erros', en: 'Error queue' }, tipo: 'liga', ini: false },
    { id: 'alerta', rot: { pt: 'Alerta para uma pessoa', en: 'Alert to a person' }, tipo: 'liga', ini: false },
  ],
};
const ler = () => { try { const j = JSON.parse(localStorage.getItem(CHAVE)); if (j && typeof j.v === 'object') return j; } catch { /* sem armazenamento */ } return null; };

export function telaOficina(C, raiz) {
  const salvo = ler(), b = bancada({ modelo: 'fluxo', metas: [], cenario: SEMANA }), ids = new Set(SEMANA.campos.map(k => k.id));
  let mudancas = salvo?.n || 0;
  const guardar = () => { try { localStorage.setItem(CHAVE, JSON.stringify({ v: b.valores(), n: mudancas })); } catch { /* sem armazenamento */ } if (Math.min(5, mudancas) > (E.estado().ajustes.oficina || 0)) E.ajustar('oficina', Math.min(5, mudancas)); };
  if (salvo) b.resolver(Object.fromEntries(Object.entries(salvo.v).filter(([k]) => ids.has(k))));
  b.el.addEventListener('bancada-mudou', () => { mudancas++; guardar(); });
  const zerar = h('button', { type: 'button', class: 'btn branco', onclick: () => { b.resolver(inicial(SEMANA)); } }, L('Voltar ao fluxo do Gui', 'Back to Gui\'s flow'));
  limpar(raiz).append(h('div', { class: 'pagina larga' }, voltar(), h('article', { class: 'papel oficina' }, h('h1', { tabindex: '-1' }, t('oficina')),
    h('p', { class: 'lead' }, L('Sem metas e sem nota: o fluxo de pedidos de uma semana inteira da cooperativa. Ligue e desligue as peças e veja cada célula do favo mudar. Comece pelo fluxo do Gui, todo manual.', 'No goals and no score: a whole week of the co-op\'s order flow. Switch pieces on and off and watch each cell of the comb change. Start from Gui\'s flow, all manual.')),
    h('p', { class: 'lembrete' }, h('b', {}, L('Só na simulação: ', 'Simulation only: ')), t('avisoSimulado')),
    b.el, h('p', { class: 'acoes' }, zerar), h('p', { class: 'small' }, L('O que você mexe aqui fica só neste aparelho.', 'What you change here stays on this device only.')))), rodape());
  raiz.querySelector('h1').focus();
}
