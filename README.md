![Honeybee, a abelha de cera e papel, ao lado de um favo em que o mel corre de célula em célula e do nome Honeybee.auto](img/og.jpg)

# Honeybee.auto

**Trabalhe melhor, em equipe.** · *Work smarter, together.*

Jogo gratuito para aprender **automação de processos** com Honeybee, uma abelha (*Apis mellifera*) da Cooperativa Melia, uma colmeia inventada que perde horas com tarefas repetidas toda semana. Faz parte da [Code Fauna](https://yucavalcante.com/code-fauna/).

[Jogar](https://yucavalcante.com/honeybee-auto/) · [Ementa](https://yucavalcante.com/honeybee-auto/ementa/) · [Aulas para ler](https://yucavalcante.com/honeybee-auto/aulas/) · [In English](#in-english)

## O que tem

- **12 mundos, 36 missões e um projeto final**: processo, gatilho, ações, regras, dados, conexões, repetição, telas, plataforma, agentes, medida e controle.
- **Bancadas em que o fluxo vira um favo**: cada evento é uma célula. Cheia de mel quando deu certo, rachada quando seguiu com erro, separada quando alguém precisa olhar, escura quando se perdeu. Quatro modelos: processo, fluxo, retorno (ROI) e plataforma. Os mesmos números aparecem em lista e em tabela.
- **Bancada livre**: um fluxo para mexer sem metas, com uma semana inteira de eventos. Fica só no aparelho.
- **Controle primeiro**: cortar a aprovação humana ou o registro de um fluxo é decisão perigosa. A simulação para e mostra o risco.
- Português e inglês, celular e computador, teclado e leitor de tela, sem instalar nada. Certificado gratuito de 14 horas.

> As plataformas, sistemas e empresas do jogo são inventados. Os mundos 6, 8, 10 e 12 simulam APIs, telas e IA: nada é chamado de verdade. O jogo não indica ferramenta nem promete economia.

## Como rodar

```sh
python3 -m http.server 8765
# abra http://localhost:8765/
```

## Como é feito

HTML, CSS e JavaScript puros, sem etapa de build. O conteúdo é escrito em Python e vira JSON e páginas.

| Pasta | O que tem |
| --- | --- |
| `ferramentas/ato1.py` a `ato4.py`, `projeto_final.py` | missões e projeto, em PT e EN |
| `ferramentas/gerar_conteudo.py` | gera `conteudo/jogo.json` |
| `ferramentas/gerar_paginas.py` | gera `index.html`, `ementa/`, `aulas/` e `404.html` |
| `ferramentas/arte/` | a arte de cera e papel, desenhada por código |
| `js/jogo/fluxos.js` | os modelos de processo, fluxo, ROI e plataforma, em funções puras |
| `js/jogo/favos.js`, `js/jogo/bancada.js` | o favo, a lista e os números de cada bancada |
| `supabase/esquema.sql` | tabela do progresso para quem usa a conta opcional |

## Testes

```sh
python3 ferramentas/gerar_conteudo.py --conferir
python3 ferramentas/gerar_paginas.py --conferir
python3 ferramentas/conferir_respostas.py
node testes/fluxos.mjs    # os casos dos modelos e todas as bancadas
node testes/textos.mjs
npm install --no-save playwright axe-core
node testes/jogo.mjs http://localhost:8765/
node testes/conta.mjs http://localhost:8765/
node testes/acessibilidade.mjs http://localhost:8765/
```

## In English

**Honeybee.auto** is a free game that teaches **process automation** with Honeybee, a honeybee in a made-up cooperative hive. Twelve worlds, 36 missions and a final project go from mapping a process and cutting useless steps to triggers, rules, data mapping, webhooks, safe retries, UI automation, AI with human approval, honest ROI and a flow someone else can maintain. Every bench turns the flow into a honeycomb, with the same numbers in a list and a table. Play at <https://yucavalcante.com/honeybee-auto/?lang=en>.

## Licença

Código sob [AGPL-3.0](LICENSE). Textos e imagens sob [CC BY-NC-SA 4.0](LICENSE-CONTEUDO). Criado por [Yury Cavalcante](https://yucavalcante.com/).
