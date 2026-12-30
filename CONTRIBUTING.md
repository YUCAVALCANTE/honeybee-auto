# Como contribuir

1. Abra uma issue contando o que quer mudar.
2. Faça um fork, crie uma branch com nome descritivo e mande um pull request para a `main`, dizendo o que muda e como testar.
3. Missões ficam em `ferramentas/ato1.py` a `ato4.py`; o projeto, em `ferramentas/projeto_final.py`. Depois de editar:

   ```sh
   python3 ferramentas/gerar_conteudo.py
   python3 ferramentas/gerar_paginas.py
   python3 ferramentas/conferir_respostas.py
   node testes/fluxos.mjs
   ```

   Nunca edite à mão `conteudo/jogo.json`, `index.html`, `ementa/`, `aulas/` ou `404.html`. Ao mudar `css/`, suba `V` em `gerar_paginas.py`.
4. Rode os testes do README. O check `conteudo` precisa passar.

## Regras de conteúdo

- Todo texto em português e inglês. Linguagem simples; termo técnico explicado na hora.
- Conta refeita em `testes/fluxos.mjs`: na bancada, o cenário inicial não cumpre as metas e a solução cumpre todas.
- Controle: cortar aprovação humana, registro ou alerta é decisão perigosa. A simulação para, mostra o risco e nunca vira piada.
- Nenhuma empresa, marca, plataforma ou pessoa real. APIs, telas e IA são sempre simuladas e avisadas como tal. Sem indicação de ferramenta nem promessa de economia.
- A Honey é uma *Apis mellifera*: expressões novas partem do mesmo desenho, em `ferramentas/arte2/abelha.py` (Gui, Jade e Dona Neide em `ferramentas/arte2/bichos.py`); depois rode `python3 ferramentas/arte2/montar.py`.

O currículo segue o [GDD do Honeybee.auto](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/honeybee-auto.md).

Ao contribuir, você concorda em licenciar o código sob AGPL-3.0 e o conteúdo sob CC BY-NC-SA 4.0.
