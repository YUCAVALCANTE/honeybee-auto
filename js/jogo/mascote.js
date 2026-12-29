// Honeybee.auto: a Honeybee viva. Parada, respira numa tira de dez quadros da pintura em encáustica (img/honey-normal-tira.webp);
// cada humor tem a sua pose desenhada (atenta, apontando, pensando, preocupada, comemorando, voando). Com "reduzir movimento" fica o primeiro quadro.
import { h, bicho, nomeQuem } from './ui.js';

export const POSES = ['feliz', 'preocupa', 'pensa', 'aponta', 'voa', 'comemora'];
export function honeyVivo(classe = '') {
  const el = h('div', { class: `honey-vivo ${classe}`, 'aria-hidden': 'true' }, h('i', { class: 'ev-normal' }), POSES.map(p => h('i', { class: `ev-${p}` })));
  let tempo = null;
  return { el, reagir(tipo) {
    clearTimeout(tempo); el.classList.remove(...POSES);
    if (!tipo) return;
    el.classList.add(tipo);
    if (tipo === 'preocupa' && !el.classList.contains('no-palco')) tempo = setTimeout(() => el.classList.remove(tipo), 2600);
  } };
}
// O guia das telas focadas: a Honeybee de corpo inteiro, de pé na cena, e o balão de cera com o rabicho tocando nela.
// dizer(texto) troca a fala; reagir(humor) troca a pose.
export function guia(limpar, rico) {
  const vivo = honeyVivo('no-palco'), balao = h('div', { class: 'balao', role: 'status' });
  const el = h('div', { class: 'guia' }, h('div', { class: 'guia-fala' }, balao), vivo.el);
  return { el, balao, dizer(txt) { limpar(balao).append(rico(txt)); }, reagir(x) { vivo.reagir(x); el.dataset.humor = x || ''; } };
}
export { bicho, nomeQuem };
