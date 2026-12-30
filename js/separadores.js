// Separador " · " de sobretítulos, rótulos e legendas: quando a linha quebra logo depois dele, o ponto some.
// Assim nenhuma linha termina nem começa com "·". Vale para o jogo e para as páginas de leitura.
const SEL = '.kicker, .rotulo, .legenda-prancha p, .cert-marca';
const PADRAO = /[ \u00a0]·[ \u00a0]/;

function preparar(el) {
  const andar = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nos = [];
  for (let n = andar.nextNode(); n; n = andar.nextNode()) if (PADRAO.test(n.textContent)) nos.push(n);
  for (const n of nos) {
    const partes = n.textContent.split(/[ \u00a0]·[ \u00a0]/), frag = document.createDocumentFragment();
    partes.forEach((p, i) => {
      if (i) { frag.append('\u00a0'); const sp = document.createElement('span'); sp.className = 'sep'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = '·'; frag.append(sp, ' '); }
      if (p) frag.append(p);
    });
    n.replaceWith(frag);
  }
}

// o primeiro caractere visível depois do separador: se está numa linha de baixo, o separador ficou no fim da linha
function inicioDepois(sep) {
  for (let n = sep.nextSibling; n; n = n.nextSibling) {
    if (n.nodeType === 3) { const k = n.textContent.search(/\S/); if (k < 0) continue; const r = document.createRange(); r.setStart(n, k); r.setEnd(n, k + 1); return r.getBoundingClientRect(); }
    if (n.nodeType === 1 && n.getClientRects().length) return n.getClientRects()[0];
  }
  return null;
}

function medir() {
  for (const sep of document.querySelectorAll('.sep')) {
    sep.classList.remove('sep-fim');
    const a = sep.getBoundingClientRect(), b = inicioDepois(sep);
    if (a.width && b && b.top > a.top + a.height / 2) sep.classList.add('sep-fim');
  }
}

let pedido = 0;
function agendar() {
  if (pedido) return;
  pedido = requestAnimationFrame(() => { pedido = 0; document.querySelectorAll(SEL).forEach(preparar); medir(); });
}

new MutationObserver(agendar).observe(document.body, { childList: true, subtree: true, characterData: true });
addEventListener('resize', agendar);
document.fonts?.ready.then(agendar);
agendar();
