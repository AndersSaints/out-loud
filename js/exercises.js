// Every kind of screen the player can show. kind(screen, ctx) returns an element.
// ctx.answer(ok, note) marks an answer, ctx.main(label, fn, ready, quiet) sets the big button.
import { html, node, both, icon, audio, big, slowly, says, line, heading, face, say, reveal, GO_ON } from './ui.js';
import { play } from './speech.js';
import { sameText, almost, plain, shuffle } from './text.js';
import { voice } from './voice.js';
import * as talk from './talk.js';
import { hear, story, transcript, fast } from './listen.js';
import { read } from './read.js';
import { recall, dialog, live, quick, timed } from './converse.js';
import { fix, plan, compose, mirror, judge } from './compose.js';

const CHECK = both('Check', 'Conferir');

const head = s => html`<div class="prompt">
  ${heading(s)}${s.pic}
  ${s.audio && html`<p class="listen">${s.who && face(s.who)}${big(s.audio, 'Listen again', !s.quiet)}${!s.short && slowly(s.audio)}</p>`}
  ${s.text && html`<p class="sentence">${s.text}</p>`}</div>`;
const mark = (el, ok) => {
  el.classList.add(ok ? 'right' : 'wrong');
  const box = el.querySelector('kbd');
  if (box) box.innerHTML = icon(ok ? 'check' : 'close');
};

// Letters of the longest word: long words on small pictures are written smaller.
const longest = text => Math.max(...text.split(/[\s-]+/).map(w => w.length));

// The first option is the right one in the data; it is shuffled here.
function choose(s, ctx) {
  const order = s.keep ? s.options.map((_, i) => i) : shuffle(s.options.map((_, i) => i));
  const box = node(html`<div class="exercise">${head(s)}<div class="options ${s.look}">${order.map((i, n) => html`<button type="button" class="option" data-i="${i}"><kbd aria-hidden="true">${n + 1}</kbd><span class="label">${s.options[i]}</span></button>`)}</div>${s.back && html`<details class="help back"><summary>${both('Look back at the text', 'Voltar ao texto')}</summary>${s.back}</details>`}</div>`);
  const right = s.right ?? 0;
  if (s.look === 'pics') box.querySelector('.options').style.setProperty('--letters', longest([...box.querySelectorAll('.label')].map(x => x.textContent).join(' ')));
  box.querySelector('.options').onclick = e => {
    const b = e.target.closest('.option');
    if (!b || box.dataset.done) return;
    box.dataset.done = 1;
    box.querySelectorAll('.option').forEach(o => {
      o.disabled = true;
      if (+o.dataset.i === right) mark(o, true);
    });
    const ok = +b.dataset.i === right;
    if (!ok) mark(b, false);
    if (s.after) setTimeout(() => box.isConnected && play(s.after), 350); // first the sound of the answer, then the word
    setTimeout(() => reveal(box.querySelector('.right'))); // the answer line takes room at the bottom
    ctx.answer(ok, html`${!ok && (s.why || s.look) && html`<p class="sr">Right answer: ${s.options[right]}</p>`}${s.why ? html`<p>${s.why}</p>` : !ok && !s.look && html`<p>${s.options[right]}</p>`}`);
  };
  ctx.main();
  return box;
}

// Put the words of a sentence in order, or the letters of a word.
function build(s, ctx) {
  const words = s.letters ? [...s.answer] : s.answer.split(/\s+/);
  const box = node(html`<div class="exercise">${head(s)}<div class="line ${s.letters && 'spell'}" aria-label="${s.letters ? 'Your word' : 'Your sentence'}"></div><div class="tiles ${s.letters && 'spell'}">${shuffle(words.map((_, i) => i)).map(i => html`<button type="button" class="tile">${words[i].replace(/[.,!?;:"]+$|^"/g, '')}</button>`)}</div></div>`);
  const line = box.querySelector('.line'), tiles = box.querySelector('.tiles');
  const check = () => {
    box.querySelectorAll('.tile').forEach(t => (t.disabled = true));
    const ok = plain([...line.children].map(t => t.textContent).join(s.letters ? '' : ' ')).join(' ') === plain(s.answer).join(' ');
    mark(line, ok);
    ctx.answer(ok, html`<p>${s.answer}</p>${s.pt && html`<p lang="pt-BR">${s.pt}</p>`}`);
  };
  box.onclick = e => {
    const t = e.target.closest('.tile');
    if (!t) return;
    const from = t.parentElement, at = [...from.children].indexOf(t);
    (from === line ? tiles : line).append(t);
    ctx.main(CHECK, check, !tiles.children.length);
    // A tile that moves loses the keyboard focus: give it to the next one.
    (from.children[at] ?? from.lastElementChild ?? (from === line ? t : box.closest('.player').querySelector('.main'))).focus({ preventScroll: true });
  };
  ctx.main(CHECK, check, false);
  return box;
}

// Write what you hear.
function type(s, ctx) {
  const box = node(html`<div class="exercise">${head(s)}<label class="field"><span class="sr">Your answer</span><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="en"></label></div>`);
  const input = box.querySelector('input');
  const check = () => {
    input.disabled = true;
    const exact = sameText(input.value, s.answer), near = !exact && almost(input.value, s.answer);
    mark(input, exact || near);
    ctx.answer(exact || near, html`${!exact && html`<p>${near && both('Watch the spelling:', 'Cuidado com a escrita:')} <b lang="en">${s.answer}</b></p>`}${s.pt && html`<p lang="pt-BR">${s.pt}</p>`}`);
  };
  ctx.main(CHECK, check, false);
  input.oninput = () => ctx.main(CHECK, check, !!input.value.trim());
  return box;
}

// Tap the two that go together. pairs: [[left, right, audio, word key]]. Who finds all pairs is right, however many tries it took.
function match(s, ctx) {
  const column = (side, items) => html`<div class="column">${items.map(i => html`<button type="button" class="tile" data-side="${side}" data-i="${i}" aria-pressed="false" lang="${side ? 'pt-BR' : 'en'}" style="--letters:${longest(s.pairs[i][side])}">${s.pairs[i][side]}</button>`)}</div>`;
  const ids = s.pairs.map((_, i) => i);
  const box = node(html`<div class="exercise">${head(s)}<div class="match ${s.look}" style="--pairs:${ids.length}">${column(0, shuffle(ids))}${column(1, shuffle(ids))}</div></div>`);
  let first = null, left = ids.length, clean = true;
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
    if (!same) return void (clean = false);
    if (--left) box.querySelector('.tile:enabled').focus({ preventScroll: true });
    else ctx.answer(true, html`<p>${both('You found all the pairs.', 'Você achou todos os pares.')}</p>`, clean);
  };
  ctx.main();
  return box;
}

// Cards face down, one with the picture and one with the word. Every card says its word when it turns.
function memory(s, ctx) {
  const cards = shuffle(s.pairs.flatMap((_, i) => [[i, 0], [i, 1]]));
  const box = node(html`<div class="exercise">${head(s)}<div class="memory">${cards.map(([i, side], n) => html`<button type="button" class="flip" data-i="${i}" aria-label="Card ${n + 1}"><span class="back">${face('tico')}</span><span class="front" lang="en" style="--letters:${longest(s.pairs[i][1])}">${s.pairs[i][side]}</span></button>`)}</div></div>`);
  let up = [], left = s.pairs.length;
  const turn = (b, on) => { b.classList.toggle('up', on); b.setAttribute('aria-label', `Card ${[...b.parentElement.children].indexOf(b) + 1}${on ? `: ${s.pairs[b.dataset.i][1]}` : ''}`); };
  const down = () => { up.forEach(b => turn(b, false)); up = []; };
  box.querySelector('.memory').onclick = e => {
    const b = e.target.closest('.flip');
    if (!b || b.matches('.right')) return;
    if (up.length === 2) down();   // two cards that do not match stay open until the next tap, so there is time to look
    if (b.matches('.up')) return;
    turn(b, true);
    up.push(b);
    play(s.pairs[b.dataset.i][2]);
    if (up.length < 2) return;
    const same = up[0].dataset.i === b.dataset.i;
    say(same ? 'Pair found' : 'Not a pair, try again');
    if (!same) return;
    up.forEach(x => { x.classList.add('right'); x.setAttribute('aria-label', `${x.getAttribute('aria-label')}, found`); });
    up = [];
    if (!--left) ctx.answer(true, html`<p>${both('You found all the pairs.', 'Você achou todos os pares.')}</p>`);
  };
  ctx.main();
  return box;
}

// Pictures of a story, tapped in the right order. Every right picture says its line.
function order(s, ctx) {
  const box = node(html`<div class="exercise">${head(s)}<div class="options pics">${shuffle(s.pics.map((_, i) => i)).map(i => html`<button type="button" class="option" data-i="${i}"><kbd aria-hidden="true">${i + 1}</kbd><span class="label">${s.pics[i][0]}<span class="sr" lang="pt-BR">${s.pics[i][3]}</span></span></button>`)}</div><div class="spoken-line" aria-live="polite"></div></div>`);
  let next = 0, clean = true;
  box.querySelector('.options').onclick = e => {
    const b = e.target.closest('.option:enabled');
    if (!b) return;
    if (+b.dataset.i !== next) {
      b.classList.add('wrong');
      setTimeout(() => b.classList.remove('wrong'), 500);
      clean = false;
      return say('Not this one, try again');
    }
    const [, src, text, pt] = s.pics[next++];
    b.classList.add('right');
    b.disabled = true;
    play(src);
    const said = box.querySelector('.spoken-line');
    said.innerHTML = html`<p class="sentence" lang="en">${text}</p><p class="pt" lang="pt-BR">${pt}</p>`;
    setTimeout(() => reveal(said));   // the answer line takes room at the bottom
    if (next === s.pics.length) ctx.answer(true, html`<p>${both('That is the story!', 'Essa é a história!')}</p>`, clean);
    else box.querySelector('.option:enabled').focus({ preventScroll: true });
  };
  ctx.main();
  return box;
}

// A new word: hear it, see it in a sentence, say it.
const card = s => node(html`<div class="new-word ${s.pic ? 'drawn' : ''}">
    <div class="word-card">${s.pic}
      <div><h2 lang="en">${s.en}</h2>${s.ipa && html`<i>/${s.ipa}/</i>`}
      ${s.note ? html`<p class="meaning" lang="en">${line(s.note, s.pt)}</p>` : html`<p class="meaning" lang="pt-BR">${s.pt}</p>`}</div>
      ${big(s.audio, 'Listen to the word again')}</div>
    ${says(s.exampleWho, s.example, s.examplePt, s.exampleAudio, 'Listen to the sentence')}
  </div>`);

// Explanations, tables and tips: only reading and listening.
const page = s => node(html`<div class="reading">${heading(s)}${s.body}</div>`);

// Say a sentence: record and compare, or let the browser check the words.
function sayIt(s, ctx) {
  const box = node(html`<div class="speak">${heading(s)}${s.who && face(s.who)}<p class="sentence ${s.text.length > 90 ? '' : 'big'}" lang="en">${s.open ? s.text : line(s.text, s.pt)}</p>${s.open && s.pt && html`<p class="pt" lang="pt-BR">${s.pt}</p>`}<p class="listen">${audio(s.audio, 'Listen')}${slowly(s.audio)}</p></div>`);
  if (!s.quiet) box.querySelector('.play').dataset.auto = '';
  box.append(voice({ text: s.text, src: s.audio, seconds: s.seconds, done: () => ctx.main(GO_ON, ctx.next) }));
  ctx.main(both('I said it', 'Já falei'), ctx.next, true, true);
  return box;
}

export const kinds = { choose, build, type, match, memory, order, card, page, say: sayIt, ...talk, hear, story, transcript, fast, read, recall, dialog, live, quick, timed, fix, plan, compose, mirror, judge };
