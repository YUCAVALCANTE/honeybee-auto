// Honeybee.auto: aviso de rede lenta. Carrega cedo (async, no <head>, sem esperar as folhas de estilo) e, se o jogo
// ainda não abriu 8,5 s depois de a página começar a carregar, mostra "Ainda carregando… sua conexão está lenta" com
// "Tentar de novo". Nada é cancelado: o download continua, e o aviso some quando o jogo chega.
(() => {
  const mostrar = () => {
    const app = document.getElementById('app');
    if (!app) { setTimeout(mostrar, 300); return; }
    if (!app.querySelector('.carregando') || document.getElementById('aviso-lento')) return;
    let en = /[?&]lang=en/.test(location.search);
    if (!en && !/[?&]lang=pt/.test(location.search)) { try { en = localStorage.getItem('code-fauna-idioma') === 'en'; } catch { /* sem armazenamento */ } }
    const aviso = document.createElement('p');
    aviso.id = 'aviso-lento'; aviso.className = 'aviso-faixa'; aviso.setAttribute('role', 'status');
    const bt = document.createElement('button');
    bt.type = 'button'; bt.className = 'btn mini branco'; bt.textContent = en ? 'Try again' : 'Tentar de novo';
    bt.addEventListener('click', () => location.reload());
    aviso.append(en ? 'Still loading… your connection is slow. ' : 'Ainda carregando… sua conexão está lenta. ', bt);
    app.before(aviso);
    const olho = new MutationObserver(() => { if (!app.querySelector('.carregando')) { aviso.remove(); olho.disconnect(); } });
    olho.observe(app, { childList: true, subtree: true });
  };
  setTimeout(mostrar, Math.max(0, 8500 - performance.now()));
})();
