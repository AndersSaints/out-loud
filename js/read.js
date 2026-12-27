// Reading: the text on its page, and reading it once with the clock running.
import { html, node, both, line, heading, GO_ON } from './ui.js';

const GOAL = { a1: 80, a2: 100, b1: 130, b2: 160, c1: 190, c2: 220 };   // words a minute to aim for
const words = t => t.split(/\s+/).filter(Boolean).length;

// The text as it was sent, printed or written. open: with the Portuguese behind a button.
export const passage = (r, open = false) => html`<article class="passage">
  ${r.head && html`<dl>${r.head.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`}<h3>${r.titlePt ? line(r.title, r.titlePt) : r.title}</h3>
  ${r.text.map(([p, pt]) => html`<p>${open ? line(p, pt) : p}</p>`)}</article>`;

export function read(s, ctx) {
  const since = performance.now(), goal = GOAL[s.level];
  const box = node(html`<div class="reading">${heading(s)}<div lang="en">${passage(s.text)}</div><div class="pace-result" hidden></div></div>`);
  ctx.main(both('I have finished reading', 'Terminei de ler'), () => {
    const pace = Math.round(s.text.text.reduce((n, [p]) => n + words(p), 0) / ((performance.now() - since) / 60000)), out = box.querySelector('.pace-result');
    const tip = pace > 450 ? ['That was very quick. Did you read everything? You can still scroll up.', 'Foi muito rápido. Você leu tudo? Ainda dá para voltar no texto.']
      : pace < goal ? [`A good goal at this level is about ${goal}. Read groups of words, and do not stop at a word you do not know.`, `Uma boa meta neste nível é cerca de ${goal}. Leia grupos de palavras e não pare numa palavra que você não conhece.`]
        : [`That is a good speed at this level. The goal is about ${goal}.`, `É uma boa velocidade neste nível. A meta é cerca de ${goal}.`];
    out.innerHTML = html`<p class="share">${pace <= 450 && html`<b>${pace}</b> ${both('words a minute', 'palavras por minuto')}`}</p><p>${both(...tip)}</p>`;
    out.hidden = false;
    out.scrollIntoView({ block: 'nearest' });
    ctx.main(GO_ON, ctx.next);
  });
  return box;
}
