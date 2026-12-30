# Acessibilidade · Honeybee.auto

Meta: WCAG 2.2 nível AA no jogo, na ementa, nas aulas e na página 404. Este documento conta o que foi conferido e o que falta. **Não é uma declaração de conformidade.**

## Conferido em 30/12/2026, com a arte nova

- **Teste automático** (`testes/acessibilidade.mjs`, em todo pull request): axe-core com as regras WCAG 2.0 a 2.2, A e AA, mais boas práticas, em computador (1280 × 900), iPhone 13 emulado e 320 px, em português (com movimento reduzido) e inglês. Passa por início, mundo, caderno, selos, bancada livre, a abelha, certificado, revisão, projeto, cada tipo de pergunta e os quatro modelos de bancada, antes de responder, com aviso e com acerto: 180 telas e estados. Resultado: zero problemas.
- O mesmo teste reprova rolagem lateral e alvo de toque menor que 24 × 24 px.
- **Jogo inteiro** (`testes/jogo.mjs`): as 36 missões, o projeto, a bancada livre, a decisão perigosa e a falha de rede com "Tentar de novo".

## O que o jogo faz

- Tudo funciona por teclado; nada exige arrastar. A ordem se muda com botões Subir e Descer.
- Todo favo tem descrição em texto e os mesmos números em lista e tabela. Cada célula diz o número do evento e como ele terminou, em palavra, além do desenho.
- Acerto, erro e meta cumprida têm símbolo e texto, além da cor (✓ e "certo", ✕ e "não", hachura nas opções erradas).
- Contraste: texto grafite `#22201D` sobre papel `#F5F3EE`; o âmbar `#E39B1B` só aparece como fundo de texto grafite; texto em âmbar usa o âmbar escuro `#8F5507`; sobre grafite, texto papel ou âmbar.
- Foco visível: contorno grafite de 3 px com folga, desenhado no próprio elemento (as formas de hexágono ficam em camadas por baixo, para o recorte não cortar o contorno). Na missão, o rodapé de botões fica fora da área que rola, então não cobre o elemento focado.
- Alvos de toque de 44 px nos botões, nas opções e nos controles de número; nada menor que 24 × 24 px.
- A dança do requebrado da Honey e toda animação param com "reduzir movimento" do sistema ou com "Animações" desligado nos ajustes; o desenho fica parado.
- Caixas de marcar e chaves desenhadas como células do favo continuam sendo `input type=checkbox` de verdade; no modo de alto contraste do sistema voltam ao desenho do navegador.
- Se o aparelho não deixa guardar nada, uma faixa avisa; progresso que chega de outra aba ou da conta nunca redesenha a tela em uso (aparece "Mostrar agora").
- Texto maior, mais contraste, animações e sons nos ajustes. "Reduzir movimento" do sistema é respeitado.
- Sem tempo, ranking ou perda por ficar dias sem jogar.
- As aulas funcionam sem JavaScript.

- Em 320 px: sem rolagem lateral, texto corrido com 25 caracteres por linha ou mais e corpo do texto de 16 px nas telas até 360 px (o "texto maior" dos ajustes continua valendo).
- As etiquetas dos cartões e das figuras não quebram no separador: a linha nunca começa com "·".
## Falta

- Testar com leitores de tela de verdade (NVDA, VoiceOver e TalkBack).
- Testar com pessoas do público e em celulares reais, com zoom de 200%.

Encontrou uma barreira? Abra uma issue contando o aparelho, o navegador e a tela.
