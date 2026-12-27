// Listening: a player for many lines, hearing a text without the words, and reading along.
import { html, node, both, icon, audio, slowly, line, face, bubble, heading, reveal } from './ui.js';
import { play, stop, pause, resume, speed, fetchSound, stopped } from './speech.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

// One set of controls for several recordings. onLine(i) tells which one is playing (-1: none), onEnd() comes after the last one.
export function reel(sources, onLine = () => {}, onEnd = () => {}) {
  const box = node(html`<div class="reel"><button type="button" class="round back" aria-label="One line back">${icon('again')}</button><button type="button" class="play big go"></button><button type="button" class="chip pace" aria-pressed="false" aria-label="A little slower">0.85×</button><div class="track" aria-hidden="true"><i></i></div></div>`);
  const [back, go, pace, bar] = ['.back', '.go', '.pace', '.track i'].map(q => box.querySelector(q));
  let at = 0, run = 0, rate = 1, state = 'off', resting = false, wake = null;   // state: off, on or held
  const draw = () => {
    go.innerHTML = icon(state === 'on' ? 'pause' : 'play');
    go.setAttribute('aria-label', state === 'on' ? 'Pause' : 'Play');
    bar.style.width = `${(100 * at) / sources.length}%`;
  };
  const over = () => { state = 'off'; onLine(-1); draw(); };
  async function start(from) {
    const mine = ++run;
    stop();
    state = 'on';
    for (at = from; at < sources.length; at++) {
      draw();
      onLine(at);
      if (sources[at + 1]) fetchSound(sources[at + 1]);
      const ok = await play(sources[at], rate);
      if (mine !== run) return;
      if (!ok || !box.isConnected) return over(); // another button was pressed, or there is no sound: the place stays
      const now = stopped();
      resting = true;
      await wait(300);
      resting = false;
      if (mine === run && state === 'on' && now !== stopped()) return over();   // another button was pressed in the gap
      if (mine === run && state === 'held') await new Promise(r => { wake = r; });
      if (mine !== run || !box.isConnected) return;   // the student went on during the pause
    }
    over();
    onEnd();
  }
  go.onclick = () => {
    if (state === 'off') return start(at < sources.length ? at : 0);
    state = state === 'on' ? 'held' : 'on';
    if (state === 'held') pause();
    else if (wake) { wake(); wake = null; }
    else if (!resting) resume();
    draw();
  };
  back.onclick = () => start(Math.max(0, Math.min(at, sources.length) - 1));
  pace.onclick = () => {
    rate = rate === 1 ? 0.85 : 1;
    speed(rate);
    pace.setAttribute('aria-pressed', rate !== 1);
  };
  draw();
  return box;
}

// The whole text by ear, with two questions in mind. The face of the one who is speaking stands out.
export function hear(s, ctx) {
  const box = node(html`<div class="speak hearing">${heading(s)}
    <div class="cast">${s.cast.map(([name, who]) => html`<figure data-name="${name}">${face(who)}<figcaption>${name}</figcaption></figure>`)}</div>
    <div class="panel find"><h3>${both('Find out', 'Descubra')}</h3><ol>${s.find.map(q => html`<li>${both(...q)}</li>`)}</ol></div></div>`);
  const faces = box.querySelectorAll('.cast figure');
  let heard = false;
  const player = reel(s.lines.map(l => l[3]), i => {
    faces.forEach(f => f.classList.toggle('now', f.dataset.name === s.lines[i]?.[0]));
    if (i >= 0 && !heard) ctx.main(both('Skip', 'Pular'), ctx.next, true, true);
  }, () => {
    heard = true;
    ctx.main(both('Answer the questions', 'Responder às perguntas'), ctx.next);
  });
  box.querySelector('.cast').after(player);
  ctx.main(html`${icon('play')}${both('Listen to everything', 'Ouvir tudo')}`, () => player.querySelector('.go').click());
  return box;
}

const follow = (items, i) => {
  items.forEach((x, n) => x.classList.toggle('now', n === i));
  if (items[i]) reveal(items[i], 'center');
};

// A text to read while somebody reads it aloud: a story, a chapter, or what one person said.
export function story(s) {
  const name = s.name ?? s.who[0].toUpperCase() + s.who.slice(1);
  const box = node(html`<div class="reading story">${s.ask && heading(s)}${s.title && html`<h2 lang="en">${s.title}</h2>`}
    <div class="reader">${face(s.who)}<p>${both(`Read by ${name}`, `Voz: ${name}`)}</p></div>
    ${s.text.map(([p, pt, src]) => html`<div class="para">${audio(src, 'Play this paragraph')}<p lang="en">${line(p, pt)}</p></div>`)}</div>`);
  const paras = box.querySelectorAll('.para');
  box.querySelector('.reader').append(reel(s.text.map(t => t[2]), i => follow(paras, i)));
  return box;
}

// The same for a conversation: who said what.
export function transcript(s) {
  const names = s.cast.map(c => c[0]), who = Object.fromEntries(s.cast);
  const box = node(html`<div class="scene started">${heading(s)}<ol class="bubbles">${s.lines.map(l => bubble(l, names.indexOf(l[0]) % 2 && 'other', who[l[0]]))}</ol></div>`);
  const items = box.querySelectorAll('.bubble');
  box.querySelector('h2').after(reel(s.lines.map(l => l[3]), i => follow(items, i)));
  return box;
}

// How the words of a line sound when people speak: written, heard, and why.
export const fast = s => node(html`<div class="reading">${heading(s)}<p>${both('In real speech words hold hands. Listen, then say it the same way.', 'Na fala de verdade, as palavras se juntam. Ouça e depois fale do mesmo jeito.')}</p>
  <div class="table heard-as">${s.rows.map(([text, sounds, why, src]) => html`<div>${audio(src, `Listen: ${text}`)}<p><b lang="en">${text}</b> ${icon('right')} <span class="sounds-like">${sounds}</span></p><p lang="pt-BR">${why}</p><p>${slowly(src)}</p></div>`)}</div></div>`);
