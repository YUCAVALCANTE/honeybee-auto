// Honeybee.auto: abre o jogo. Se algum arquivo não chegar (internet caiu no meio), mostra o que houve no padrão da
// página 404: cabeçalho e rodapé de sempre, a Honey na célula e o botão "Tentar de novo". Tudo aqui é texto fixo,
// porque os módulos do jogo podem ser justamente o que não chegou.
(() => {
  const falhou = () => {
    const app = document.getElementById('app'); if (!app || !app.querySelector('.carregando')) return;
    const en = document.documentElement.lang.startsWith('en') || /[?&]lang=en/.test(location.search);
    const T = (pt, eng) => (en ? eng : pt);
    const topo = document.getElementById('topo');
    if (topo && !topo.firstChild) {
      topo.innerHTML = `<div class="topo-in">
  <a class="voltar-cf" href="/code-fauna/" aria-label="${T('Voltar para todos os jogos da Code Fauna', 'Back to all Code Fauna games')}"><span aria-hidden="true">‹</span><span class="vt" aria-hidden="true"> Code Fauna</span></a>
  <a class="marca" href="./"><img src="img/marca.svg" alt="" width="28" height="28"><span>Honeybee<b>.auto</b></span></a>
  <nav class="topo-acoes" aria-label="${T('Atalhos', 'Shortcuts')}"><div class="lang" role="group" aria-label="${T('Idioma', 'Language')}">
    <a href="?lang=pt" lang="pt" aria-label="PT, Português"${en ? '' : ' aria-current="true"'}>PT</a><a href="?lang=en" lang="en" aria-label="EN, English"${en ? ' aria-current="true"' : ''}>EN</a></div>
  <button type="button" class="botao-icone" data-modulo="ajustes" aria-label="${T('Ajustes', 'Settings')}"><svg viewBox="0 0 24 24" class="ico" aria-hidden="true" focusable="false"><path d="M19.19 10.24 L21.89 10.51 L21.89 13.49 L19.19 13.76 L18.33 15.84 L20.05 17.93 L17.93 20.05 L15.84 18.33 L13.76 19.19 L13.49 21.89 L10.51 21.89 L10.24 19.19 L8.16 18.33 L6.07 20.05 L3.95 17.93 L5.67 15.84 L4.81 13.76 L2.11 13.49 L2.11 10.51 L4.81 10.24 L5.67 8.16 L3.95 6.07 L6.07 3.95 L8.16 5.67 L10.24 4.81 L10.51 2.11 L13.49 2.11 L13.76 4.81 L15.84 5.67 L17.93 3.95 L20.05 6.07 L18.33 8.16 Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  <button type="button" class="botao-icone conta-btn" data-modulo="conta" aria-label="${T('Entrar', 'Sign in')}" title="${T('Entrar', 'Sign in')}"><svg viewBox="0 0 24 24" class="ico" aria-hidden="true" focusable="false"><path d="M6 3h12v18H6zM9 3v3h6V3M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M9 18c.6-1.8 1.7-2.5 3-2.5s2.4.7 3 2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="cb-tx" aria-hidden="true">${T('Entrar', 'Sign in')}</span></button></nav></div>`;
      // ajustes e Entrar: se o módulo chegar, abre; se não chegar, é a mesma falha, e a página tenta abrir de novo
      topo.querySelector('[data-modulo="ajustes"]').addEventListener('click', () => import('./jogo/ajustes.js').then(m => m.abrirAjustes()).catch(() => location.reload()));
      topo.querySelector('[data-modulo="conta"]').addEventListener('click', () => import('./jogo/conta.js').then(m => m.abrirConta()).catch(() => location.reload()));
    }
    const sec = document.createElement('div');
    sec.className = 'pagina';
    sec.innerHTML = `<section class="papel perdida erro-carga" role="alert" aria-labelledby="erro-t">
  <figure class="fala-fig perdida-fig" aria-hidden="true"><img src="img/honey.svg" alt="" width="300" height="290"></figure>
  <div><p class="kicker">${T('Abertura interrompida', 'Loading interrupted')}</p><h1 id="erro-t" tabindex="-1">${T('O jogo não terminou de abrir', 'The game didn\'t finish loading')}</h1>
  <p>${T('Uma parte não chegou. O seu progresso está guardado neste aparelho. Confira a conexão e tente de novo.', 'Part of it didn\'t arrive. Your progress is saved on this device. Check your connection and try again.')}</p>
  <p class="acoes"><button type="button" class="btn laranja">${T('Tentar de novo', 'Try again')}</button><a class="btn branco" href="aulas/">${T('Ler as aulas enquanto isso', 'Read the lessons meanwhile')}</a></p></div></section>`;
    sec.querySelector('button').addEventListener('click', () => location.reload());
    const pe = document.createElement('footer');
    pe.className = 'rodape';
    pe.innerHTML = `<p>${T('Honeybee.auto faz parte da Code Fauna. Gratuito e de código aberto. A cooperativa, os personagens, as plataformas e os valores são fictícios: nada no jogo envia mensagem, mexe em conta ou conecta serviço real.', 'Honeybee.auto is part of Code Fauna. Free and open source. The co-op, the characters, the platforms and the values are fictional: nothing in the game sends messages, touches accounts or connects real services.')}</p>
<p class="links"><a href="/code-fauna/">${T('Todos os jogos da Code Fauna', 'All Code Fauna games')}</a><a href="ementa/">${T('Ementa', 'Syllabus')}</a><a href="aulas/">${T('Aulas para ler', 'Lessons to read')}</a><a href="#/abelha" data-recarrega>${T('A abelha de verdade', 'The real honeybee')}</a><a href="#/oficina" data-recarrega>${T('Bancada livre', 'Open bench')}</a><a href="https://github.com/YUCAVALCANTE/honeybee-auto">${T('Código no GitHub', 'Code on GitHub')}</a><a href="/code-fauna/privacidade/">${T('Privacidade', 'Privacy')}</a><a href="/code-fauna/termos/">${T('Termos de uso', 'Terms of use')}</a></p>`;
    // as telas do próprio jogo pedem o jogo inteiro: o link troca o endereço e abre a página de novo
    pe.querySelectorAll('[data-recarrega]').forEach(x => x.addEventListener('click', e => { e.preventDefault(); location.hash = x.getAttribute('href'); location.reload(); }));
    app.replaceChildren(sec, pe);
    app.classList.add('com-erro');
    sec.querySelector('h1').focus();
  };
  if (/[?&]lang=en/.test(location.search) || (!/[?&]lang=pt/.test(location.search) && (() => { try { return localStorage.getItem('code-fauna-idioma') === 'en'; } catch { return false; } })())) { const p = document.querySelector('.pular'); if (p) p.textContent = 'Skip to content'; }
  // o aviso de rede lenta (aos 9 s, sem cancelar nada) é do js/lento.js, que chega antes deste arquivo
  import('./jogo/app.js').catch(falhou);
})();
