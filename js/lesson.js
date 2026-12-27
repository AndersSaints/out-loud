// The lesson player: shows one screen at a time, brings mistakes back, and adds up the score.
import { html, node, both, icon, square, say, GO_ON } from './ui.js';
import { stop, release, fetchSound } from './speech.js';
import { load, sound } from './sounds.js';
import { kinds } from './exercises.js';

const RIGHT = both('Right!', 'Certo!'), NOT_YET = both('Not yet', 'Ainda não');
// The pictures, the faces and the first recording of the next screen are loaded while the student works on this one. More recordings would often be loaded for nothing.
const ready = s => {
  const all = JSON.stringify(s ?? '');
  [...all.matchAll(/(img\/[\w/-]+\.webp)|"(?:who|exampleWho|cueWho|modelWho|me)":"(\w+)"/g)].forEach(([, src, who]) => { new Image().src = src ?? `img/face/${who}.webp`; });
  const [, src] = all.match(/"(?:\w*[aA]udio|src)":"([\w-]+\/[\w-]+)"/) ?? [];
  if (src) fetchSound(src);
};

// screens: [{ kind, ...what that kind needs }]. finish(score, results) returns the last page.
export function player({ title, name = [title], back, level = '', screens, finish }) {
  const kid = level[0] === 'k';
  const page = node(html`<section class="player" data-level="${level}">
    <header class="player-top">
      <a class="round" href="${back}" aria-label="Leave this lesson">${icon('close')}</a>
      <p class="player-name">${both(...name)}</p><p class="count" aria-hidden="true"></p>
      <div class="track" role="progressbar" aria-label="${title}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
    </header>
    <div class="screen" tabindex="-1"></div>
    <footer class="player-foot"><div class="feedback" hidden></div><button type="button" class="btn plain second" hidden></button><button type="button" class="btn main"></button></footer>
  </section>`);
  const [body, foot, feedback, second, main] = ['.screen', '.player-foot', '.feedback', '.second', '.main'].map(q => page.querySelector(q));
  const queue = screens.map(s => ({ ...s })), results = [];
  let done = 0, asked = 0, right = 0, action = null, since = 0;

  function progress() {
    const all = done + queue.length, part = Math.round((done / (all || 1)) * 100);
    page.querySelector('.track i').style.width = `${part}%`;
    page.querySelector('.track').setAttribute('aria-valuenow', part);
    page.querySelector('.count').textContent = `${Math.min(done + 1, all + 1)} / ${all + 1}`;
  }

  // The button never disappears, so nothing jumps: it waits until there is something to do. quiet: the student should do something else first.
  function setMain(label = GO_ON, fn = null, on = !!fn, quiet = false) {
    if (fn !== action) since = performance.now();
    action = fn;
    second.hidden = true;
    main.innerHTML = label;
    main.disabled = !on;
    if (!on && [main, document.body].includes(document.activeElement)) body.focus({ preventScroll: true });   // a button that is off loses the keyboard
    main.classList.toggle('plain', quiet);
    main.onclick = e => { if (!e.isTrusted || e.timeStamp - since > 350) fn?.(); }; // the second half of a double tap would skip what has just appeared
  }

  // Another way on, next to the big button, until that one changes.
  function setSecond(label, fn) {
    second.innerHTML = label;
    second.onclick = fn;
    second.hidden = false;
  }

  function next() {
    stop();
    release();
    done++;
    if (queue.length) return open(queue.shift());
    page.classList.add('over');
    setMain();   // Enter on the last page must not finish the step a second time
    const end = finish(asked ? Math.round((right / asked) * 100) : 100, results);
    body.replaceChildren(end);
    foot.replaceChildren(end.querySelector('.after'));
    delete foot.dataset.ok;
    body.focus();
    sound(end.querySelector('.prize') ? 'sticker' : end.querySelector('.mark, .party') ? 'done' : '');
  }

  // Only the first try counts: first is false when a game went well in the end, but with wrong taps. What was wrong comes back a little later.
  function count(s, ok, first = ok) {
    if (!s.again) {
      asked++;
      right += first;
      results.push({ word: s.word, unit: s.unit, ok: first });
    }
    if (!ok && !s.again && !s.once) queue.splice(Math.min(3, queue.length), 0, { ...s, again: true });
  }

  function answer(s, ok, note, first) {
    count(s, ok, first);
    sound(ok ? 'right' : 'again');
    feedback.hidden = false;
    foot.dataset.ok = ok;
    feedback.innerHTML = html`${kid ? html`<span class="cheer">${square(`face/${ok ? 'tico-yes' : 'max-again'}`)}${ok && html`<span class="confetti">${Array(8).fill(html`<i></i>`)}</span>`}</span>` : html`<span class="mark">${icon(ok ? 'check' : 'repeat')}</span>`}<div><strong>${ok ? RIGHT : NOT_YET}</strong>${note}</div>`;
    say(ok ? 'Right!' : `Not yet. ${[...feedback.lastElementChild.children].slice(1).map(e => e.innerText).join(' ')}`);
    setMain(GO_ON, next);
    main.focus({ preventScroll: true });
  }

  function open(s) {
    progress();
    ready(queue[0]);
    feedback.hidden = true;
    delete foot.dataset.ok;
    setMain(GO_ON, next);
    since = performance.now();
    const view = kinds[s.kind](s, { main: setMain, second: setSecond, next, answer: (ok, note, first) => answer(s, ok, note, first), mark: (...list) => { list.forEach(ok => count(s, ok)); next(); } });
    body.replaceChildren(view);
    body.scrollTop = 0;
    body.focus({ preventScroll: true });
    setTimeout(() => view.isConnected && view.querySelector('[data-auto]')?.click()); // the first screen is not on the page yet
  }

  page.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('textarea')) return;
    const typing = e.target.matches('input');
    if (e.key === 'Enter' && !e.target.matches('button, a, summary, input[type=checkbox], .note-line input') && !main.disabled) { e.preventDefault(); main.click(); }
    else if (!typing && /^[1-9]$/.test(e.key)) body.querySelectorAll('.option')[e.key - 1]?.click();
    else if (!typing && e.key === 'r') body.querySelector('.play')?.click();
  });
  done = -1;
  next();
  load('right', 'again', 'done', 'sticker');
  return page;
}
