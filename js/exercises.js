// Every kind of screen the player can show. kind(screen, ctx) returns an element.
// ctx.answer(ok, note) marks an answer, ctx.main(label, fn, ready) sets the big button.
import { html, node, both, icon, audio, audios, hidden, heading, say } from './ui.js';
import { play } from './speech.js';
import { sameText, almost, plain, shuffle } from './text.js';
import { voice } from './voice.js';
import * as talk from './talk.js';

const head = s => html`
  ${heading(s)}
  ${s.pic && html`<p>${s.pic}</p>`}
  ${s.audio && html`<p class="listen">${html`<button type="button" class="play big" data-play="${s.audio}" ${s.quiet ? '' : html`data-auto`} aria-label="Listen again">${icon('sound')}</button>`}${!s.short && html`<button type="button" class="play slow" data-play="${s.audio}" data-rate="0.7" aria-label="Listen slowly">${icon('sound')}<small>slow</small></button>`}</p>`}
  ${s.text && html`<p class="sentence">${s.text}</p>`}`;

// The first option is the right one in the data; it is shuffled here.
function choose(s, ctx) {
  const order = s.keep ? s.options.map((_, i) => i) : shuffle(s.options.map((_, i) => i));
  const box = node(html`<div>${head(s)}<div class="options ${s.look}">${order.map((i, n) => html`<button type="button" class="option" data-i="${i}"><kbd>${n + 1}</kbd><span>${s.options[i]}</span></button>`)}</div></div>`);
  const right = s.right ?? 0;
  box.querySelector('.options').onclick = e => {
    const b = e.target.closest('.option');
    if (!b || box.dataset.done) return;
    box.dataset.done = 1;
    box.querySelectorAll('.option').forEach(o => {
      o.disabled = true;
      if (+o.dataset.i !== right) return;
      o.classList.add('right');
      o.insertAdjacentHTML('beforeend', icon('check'));
    });
    const ok = +b.dataset.i === right;
    if (!ok) b.classList.add('wrong');
    if (s.after) play(s.after);
    ctx.answer(ok, html`${!ok && (s.why || s.look) && html`<p class="sr">Right answer: ${s.options[right]}</p>`}${s.why ? html`<p>${s.why}</p>` : !ok && !s.look && html`<p>${s.options[right]}</p>`}`);
  };
  ctx.main();
  return box;
}

// Put the words of a sentence in order.
function build(s, ctx) {
  const words = s.answer.split(/\s+/);
  const box = node(html`<div>${head(s)}<div class="line" aria-label="Your sentence"></div><div class="tiles">${shuffle(words.map((_, i) => i)).map(i => html`<button type="button" class="tile">${words[i].replace(/[.,!?;:"]+$|^"/g, '')}</button>`)}</div></div>`);
  const line = box.querySelector('.line'), tiles = box.querySelector('.tiles');
  const check = () => {
    box.querySelectorAll('.tile').forEach(t => (t.disabled = true));
    const ok = plain([...line.children].map(t => t.textContent).join(' ')).join(' ') === plain(s.answer).join(' ');
    line.classList.add(ok ? 'right' : 'wrong');
    ctx.answer(ok, html`<p>${s.answer}</p>${s.pt && html`<p lang="pt-BR">${s.pt}</p>`}`);
  };
  box.onclick = e => {
    const t = e.target.closest('.tile');
    if (!t) return;
    const from = t.parentElement, at = [...from.children].indexOf(t);
    (from === line ? tiles : line).append(t);
    ctx.main(both('Check', 'Conferir'), check, !tiles.children.length);
    // A tile that moves loses the keyboard focus: give it to the next one.
    (from.children[at] ?? from.lastElementChild ?? (from === line ? t : box.closest('.player').querySelector('.main'))).focus({ preventScroll: true });
  };
  ctx.main(both('Check', 'Conferir'), check, false);
  return box;
}

// Write what you hear.
function type(s, ctx) {
  const box = node(html`<div>${head(s)}<label class="field"><span class="sr">Your answer</span><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="en"></label></div>`);
  const input = box.querySelector('input');
  const check = () => {
    input.disabled = true;
    const exact = sameText(input.value, s.answer), near = !exact && almost(input.value, s.answer);
    input.classList.add(exact || near ? 'right' : 'wrong');
    ctx.answer(exact || near, html`${!exact && html`<p>${near ? 'Watch the spelling: ' : ''}${s.answer}</p>`}${s.pt && html`<p lang="pt-BR">${s.pt}</p>`}`);
  };
  ctx.main(both('Check', 'Conferir'), check, false);
  input.oninput = () => ctx.main(both('Check', 'Conferir'), check, !!input.value.trim());
  return box;
}

// Tap the two that go together. pairs: [[left, right, audio, word key]]
function match(s, ctx) {
  const column = (side, items) => html`<div class="column">${items.map(i => html`<button type="button" class="tile" data-side="${side}" data-i="${i}" aria-pressed="false" lang="${side ? 'pt-BR' : 'en'}">${s.pairs[i][side]}</button>`)}</div>`;
  const ids = s.pairs.map((_, i) => i);
  const box = node(html`<div>${head(s)}<div class="match ${s.look}">${column(0, shuffle(ids))}${column(1, shuffle(ids))}</div></div>`);
  let first = null, left = ids.length, slips = 0;
  const pick = (t, on) => { t.classList.toggle('picked', on); t.setAttribute('aria-pressed', on); };
  box.querySelector('.match').onclick = e => {
    const b = e.target.closest('.tile');
    if (!b) return;
    if (b.dataset.side === '0' && s.pairs[b.dataset.i][2]) play(s.pairs[b.dataset.i][2]);
    if (!first || first.dataset.side === b.dataset.side) {
      if (first) pick(first, false);
      first = b;
      return pick(b, true);
    }
    const same = first.dataset.i === b.dataset.i;
    for (const t of [first, b]) {
      pick(t, false);
      if (same) { t.disabled = true; t.classList.add('right'); } else { t.classList.add('wrong'); setTimeout(() => t.classList.remove('wrong'), 500); }
    }
    first = null;
    say(same ? 'Pair found' : 'Not a pair, try again');
    if (!same) slips++;
    else if (--left) box.querySelector('.tile:enabled').focus({ preventScroll: true });
    else ctx.answer(slips < 3, slips ? html`<p>${slips} ${slips === 1 ? 'slip' : 'slips'}</p>` : '');
  };
  ctx.main();
  return box;
}

// A new word: hear it, see it in a sentence, say it.
function card(s, ctx) {
  const box = node(html`<div class="new-word">
    <div class="word-sticker">${s.pic ? s.pic : s.rank && html`<small>No. ${s.rank}</small>`}
      <b>${s.en}</b>${s.ipa && html`<i>/${s.ipa}/</i>`}
      <p class="${s.note ? '' : 'pt'}" lang="${s.note ? 'en' : 'pt-BR'}">${s.note || s.pt}</p>${s.note && html`<p>${hidden(s.pt)}</p>`}
      <button type="button" class="play big" data-play="${s.audio}" data-auto aria-label="Listen to the word again">${icon('sound')}</button></div>
    <p class="sentence">${audios(s.exampleAudio, 'Listen to the sentence')}<span>${s.example}</span>${s.examplePt && hidden(s.examplePt)}</p>
  </div>`);
  return box;
}

// Explanations, tables and tips: only reading and listening.
const page = s => node(html`<div class="reading">${heading(s)}${s.body}</div>`);

// Say a sentence: record and compare, or let the browser check the words.
function sayIt(s, ctx) {
  const box = node(html`<div>${heading(s)}<div class="say"><p class="sentence big">${s.text}</p>${s.pt && html`<p>${hidden(s.pt)}</p>`}<p class="listen">${audios(s.audio, 'Listen')}</p></div></div>`);
  if (!s.quiet) box.querySelector('.play').dataset.auto = '';
  box.append(voice({ text: s.text, src: s.audio }));
  return box;
}

export const kinds = { choose, build, type, match, card, page, say: sayIt, ...talk };
