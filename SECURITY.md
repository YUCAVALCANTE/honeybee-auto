# Segurança

Encontrou uma falha? Não abra uma issue pública. Use **Security → Report a vulnerability** neste repositório (aviso privado).

## O que o jogo faz para se proteger

- **Conta a partir da segunda missão.** Sem conta, o progresso fica só no navegador (`honeybee-auto:v1`) e nada de login é carregado. Com conta (Supabase, PKCE), cada pessoa só lê e grava a própria linha em `progresso_auto` (RLS).
- **Bancada livre só no aparelho** (`honeybee-auto:oficina`): o que se ajusta ali nunca é enviado, nem com conta.
- **Nada é chamado de verdade**: APIs, webhooks, telas e IA dos mundos 6, 8, 10 e 12 são simulados no navegador.
- **Certificado conferido no servidor**: o código com a sigla `HNY` exige as 36 missões e o projeto final (mínimo 37).
- **Métricas anônimas**: só eventos, nunca o que a pessoa digita. Dá para desligar; Do Not Track e Global Privacy Control são respeitados.
- **Content Security Policy** em todas as páginas, sem script ou estilo inline.
- **Biblioteca de login versionada** e conferida por SHA-256 no CI.
- **CI só de leitura**, com o teste de segurança comum da Code Fauna.
