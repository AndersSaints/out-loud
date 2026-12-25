// The lesson player: shows one screen at a time, brings mistakes back, and adds up the score.
import { html, node, both, icon, say } from './ui.js';
import { stop, release } from './speech.js';
import { kinds } from './exercises.js';

// screens: [{ kind, ...what that kind needs }]. finish(score, results) returns the last page.
export function player({ title, back, level, screens, finish }) {
  const page = node(html`<section class="player" data-level="${level}">
    <header class="player-top">
      <a class="round" href="${back}" aria-label="Leave this lesson">${icon('close')}</a>
      <div class="track" role="progressbar" aria-label="${title}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
    </header>
    <div class="screen" tabindex="-1"></div>
    <footer class="player-foot"><div class="feedback" hidden></div><button type="button" class="btn main"></button></footer>
  </section>`);
  const [body, foot, feedback, main] = ['.screen', '.player-foot', '.feedback', '.main'].map(q => page.querySelector(q));
  const queue = screens.map(s => ({ ...s })), results = [];
  let done = 0, asked = 0, right = 0, action = null, since = 0;

  function progress() {
    const part = Math.round((done / (done + queue.length || 1)) * 100);
    page.querySelector('.track i').style.width = `${part}%`;
    page.querySelector('.track').setAttribute('aria-valuenow', part);
  }

  function setMain(label, fn, ready = true) {
    if (fn !== action) since = performance.now();
    action = fn;
    main.hidden = !label;
    main.innerHTML = label ?? '';
    main.disabled = !ready;
    main.onclick = e => { if (!e.isTrusted || e.timeStamp - since > 350) fn?.(); }; // the second half of a double tap would skip what has just appeared
    foot.hidden = !label && feedback.hidden;
  }

  function next() {
    stop();
    release();
    done++;
    if (queue.length) return open(queue.shift());
    progress();
    page.querySelector('.track').style.visibility = 'hidden';
    const end = finish(asked ? Math.round((right / asked) * 100) : 100, results);
    body.replaceChildren(end);
    foot.replaceChildren(end.querySelector('.after'));
    foot.hidden = false;
    delete foot.dataset.ok;
    body.focus();
  }

  function answer(s, ok, note) {
    if (!s.again) {
      asked++;
      right += ok;
      results.push({ word: s.word, ok });
    }
    if (!ok && !s.again && !s.once) queue.splice(Math.min(3, queue.length), 0, { ...s, again: true });
    feedback.hidden = false;
    foot.dataset.ok = ok;
    feedback.innerHTML = html`<strong>${icon(ok ? 'check' : 'repeat')}${ok ? 'Right!' : 'Not yet'}</strong>${note && html`<div>${note}</div>`}`;
    say(ok ? 'Right!' : `Not yet. ${feedback.lastElementChild.textContent}`);
    setMain(both('Continue'), next);
    main.focus({ preventScroll: true });
  }

  function open(s) {
    progress();
    feedback.hidden = true;
    delete foot.dataset.ok;
    setMain(both('Continue'), next);
    since = performance.now();
    const view = kinds[s.kind](s, { main: setMain, next, answer: (ok, note) => answer(s, ok, note) });
    body.replaceChildren(view);
    body.scrollTop = 0;
    body.focus({ preventScroll: true });
    setTimeout(() => view.isConnected && view.querySelector('[data-auto]')?.click()); // the first screen is not on the page yet
  }

  page.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('textarea')) return;
    const typing = e.target.matches('input');
    if (e.key === 'Enter' && !e.target.matches('button, a, summary') && !main.hidden && !main.disabled) { e.preventDefault(); main.click(); }
    else if (!typing && /^[1-9]$/.test(e.key)) body.querySelectorAll('.option')[e.key - 1]?.click();
    else if (!typing && e.key === 'r') body.querySelector('.play')?.click();
  });
  done = -1;
  next();
  return page;
}
