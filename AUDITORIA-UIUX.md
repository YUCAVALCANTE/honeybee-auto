# Auditoria de interface · Honeybee.auto

Refeita em 30/12/2026, com a direção de arte nova: **prancha técnica da colmeia**, como pede o GDD ("colmeia hexagonal, fluxogramas; âmbar e grafite").

## A direção

- **Paleta**: grafite `#22201D` e `#57524B`, âmbar `#E39B1B` e âmbar escuro `#8F5507` (o âmbar de texto), papel `#F5F3EE` e cera `#E6E2DA`. Nada de madeira, régua, textura de cera ou moldura de caixa de colmeia.
- **Tipos**: Jost nos títulos, Atkinson Hyperlegible Next no texto, IBM Plex Mono nos rótulos de prancha, números e etiquetas.
- **Forma**: tudo nasce do hexágono e do fluxograma. Botões com pontas de hexágono, cartões com cantos cortados, a decisão como losango de fluxograma com as opções saindo dele em ramos, o mapa como um favo em que cada parte é uma coluna de células ligadas por setas.
- **Bichos**: Honey (*Apis mellifera*), Gui (*Xylocopa frontalis*), Jade (*Tetragonisca angustula*) e Dona Neide (*Eupetomena macroura*) desenhados como gravura de prancha científica, vistos de cima, sem rosto de mascote. Todos saem de código em `ferramentas/arte2/`.
- **Movimento**: a única animação de personagem é a dança do requebrado da Honey (o oito da dança das abelhas) quando a pessoa acerta. Para por completo com "reduzir movimento" do sistema ou com "Animações" desligado nos ajustes.

## Telas conferidas

Capturas em 1280 × 800 e 390 × 844 (e a página inteira das telas longas), mais a largura de 320 px medida em cada uma:

- início (sem progresso, no meio e com tudo feito), também em inglês;
- mundo; abertura da missão; cada tipo de pergunta (classificar, escolha, várias saídas, ordem, número) antes de responder, com acerto e com erro; os quatro modelos de bancada (processo, fluxo, plataforma, ROI); fim de missão e fim de mundo; diálogo de sair da missão;
- revisão; "Já sei um pouco" (escolha da parte e pergunta); projeto final (fechado, aberto, um passo e o parecer); certificado (incompleto, completo e impresso);
- bancada livre, a abelha de verdade, caderno de fluxos, selos, ajustes e entrar na conta;
- ementa, índice das aulas, uma aula e a página 404.

Nenhuma delas rola para o lado em 320, 390 ou 1280 px, e nenhuma deu erro no console.

## Segunda rodada: tudo na cara da prancha da colmeia

- Telas internas deixaram de parecer formulário: caderno de fluxos, aulas, conta numérica, plataformas, projeto e certificado viraram fluxogramas de células ligadas por conector, com losango de decisão onde há escolha.
- Uma só forma para cada coisa: células hexagonais para números, letras de opção, caixas de marcar (agora hexágonos) e chaves dos ajustes (célula alongada que acende em âmbar). Os hexágonos com contorno vêm de um desenho vetorial, sem o recorte que comia a borda.
- Diálogos (ajustes, conta, sair) com cantos chanfrados; os botões de sair têm a mesma largura. A janela de entrar mostra os botões na hora, sem "carregando".
- Ementa: sem os rótulos em cima do desenho; os mundos de cada parte ficam lado a lado, ligados por seta; o projeto final tem ícone próprio; os personagens ganham coluna larga; as perguntas mostram + e − para abrir.
- Aulas: o índice é o fluxo dos 12 mundos por parte; cada aula é um fluxo vertical (caso, ideia, tente antes, palavras, regra).
- Bancada livre e bancada de fluxo: passos sem conector solto, favo de eventos em grade regular, legenda, lista evento por evento e o código sempre à vista.
- Certificado com faixa âmbar, favos nos cantos, os 12 mundos como um fluxo até o projeto final, sem selo repetido; certificado incompleto com o favo de progresso.
- Mesmo cabeçalho (ajustes e Entrar) e mesmo rodapé em todas as páginas; o rodapé fica no fim da tela mesmo na 404.
- Texto: nada abaixo de 11 px, linhas equilibradas para não sobrar palavra sozinha, palavras curtas com hífen não quebram.
- Imagem de compartilhamento (`img/og.jpg`) gerada pelo `ferramentas/arte2/montar.py`, com cartão grande também no X.
- Em 320 px nenhum texto corrido fica com menos de 25 caracteres por linha: o retrato vai acima da fala, o veredito da ficha vira etiqueta na borda, o recuo diminui e as linhas não são mais equilibradas (o equilíbrio encurtava todas). Em telas mais largas as últimas palavras curtas ficam presas à anterior, sem palavra sozinha.
- Logo inteiro numa linha em qualquer largura (o tamanho segue a largura da coluna); a faixa do fluxo tem setas do mesmo tamanho e cabe em 768 px.
- A abelha dança parada no meio da corrida, sempre no mesmo lugar, sem cobrir "corrida"; os três personagens do fim de mundo ficam em células de favo encostadas.
- A tela de erro ao abrir tem o mesmo cabeçalho, rodapé e a Honey num hexágono, como a 404.

- Separador " · " de sobretítulos e legendas some quando a linha quebra nele (`js/separadores.js`): nenhuma linha começa nem termina com "·".
- Favo de eventos e favo de selos em fileiras (ou colunas) alternadas de verdade, centrados; na tabela do plano em 320 px cada dado vira uma linha.
## Conferências automáticas

- `testes/acessibilidade.mjs`: axe WCAG 2.2 AA mais boas práticas, no computador, no celular e em 320 px, em português (com movimento reduzido) e inglês: 180 telas e estados, nenhum problema.
- `testes/jogo.mjs`: 120 verificações do percurso completo, nenhuma falha.
- `testes/conta.mjs`: 55 verificações, nenhuma falha (inclui sair sem resposta da conta, progresso de outra pessoa, outra aba, armazenamento bloqueado e arquivo que não carrega).
