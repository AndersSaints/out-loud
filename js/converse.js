// Speaking without a script: saying it from memory, talking with one partner, quick answers and talking against the clock.
import { html, node, both, icon, big, says, bubble, face, heading, reveal, GO_ON } from './ui.js';
import { play, playAll, record, canRecord, fetchSound } from './speech.js';

const SAID = both('I said it', 'Já falei');
const words = t => t.split(/\s+/).length;

// A bar that gets shorter. over resolves when the time is up or when end() is called.
function clock(seconds) {
  const box = node(html`<div class="clock"><span class="bar"><i style="animation-duration:${seconds}s"></i></span><b>${seconds}</b></div>`);
  let left = seconds, tick;
  box.over = new Promise(resolve => {
    box.end = () => { clearInterval(tick); resolve(); };
    tick = setInterval(() => {
      box.querySelector('b').textContent = --left;
      if (left <= 0 || !box.isConnected) box.end();
    }, 1000);
  });
  return box;
}

// Records while the clock runs. Without a microphone the student speaks all the same.
async function take(run, on = true) {
  let end = null;
  try { if (on && canRecord) end = await record(); } catch { /* the microphone is blocked or missing */ }
  await run();
  return end ? URL.createObjectURL(await end()) : null;
}

// The cue, a pause to say it aloud, then the answer. The student judges the own answer; what did not work comes back.
export function recall(s, ctx) {
  const box = node(html`<div class="speak recall">${heading(s)}${s.pic}${s.cueAudio && html`<p class="listen">${face(s.cueWho)}${big(s.cueAudio, 'Listen again')}</p>`}
    <p class="sentence big" lang="${s.cueAudio ? 'en' : 'pt-BR'}">${s.cue}</p></div>`);
  ctx.main(both('Show the answer', 'Ver a resposta'), () => {
    const answer = node(html`<div class="example">${says(s.who, s.answer, s.cueAudio && s.pt, s.audio, 'Listen to the answer')}</div>`);
    box.append(answer);
    reveal(answer);
    play(s.audio);
    ctx.main(both('I got it', 'Acertei'), () => ctx.mark(true));
    ctx.second(both('Not yet', 'Ainda não'), () => ctx.mark(false));
  });
  return box;
}

const partner = s => html`<p>${both(...s.place)}</p><div class="with">${face(s.who)}<div><b>${s.name}</b><p>${both(...s.goal)}</p></div></div>`;
const FINE = both('One way to say it', 'Um jeito de dizer');

// With help: the partner speaks, a cue tells what to say, then a model answer shows one way to say it. With changed roles the student begins and has the last word.
export function dialog(s, ctx) {
  const box = node(html`<div class="scene started">${heading(s)}${partner(s)}<ol class="bubbles"></ol></div>`), list = box.querySelector('ol');
  const put = item => { list.append(item); reveal(item, 'center'); return item; };
  const hear = async line => {
    const b = put(node(bubble(line, '', s.who)));
    b.classList.add('new');
    ctx.main(both('Listen', 'Ouça'), null, false);
    await play(line[3]);
    b.classList.remove('new');
  };
  const turn = async i => {
    const t = s.turns[i];
    if (t.line) await hear([s.name, t.line, t.pt, t.src]);
    if (!box.isConnected) return;
    const cue = put(node(html`<li class="cue">${icon('mic')}<p>${both(...t.cue)}</p></li>`));
    fetchSound(t.mySrc);
    ctx.main(SAID, async () => {
      cue.remove();
      put(node(bubble([FINE, t.mine, t.myPt, t.mySrc], 'other me', s.me)));
      ctx.main(both('Go on', 'Continuar'), () => (s.turns[i + 1] ? turn(i + 1) : s.end ? last() : ctx.next()));
      if (s.turns[i + 1]) fetchSound(s.turns[i + 1].src);
      play(t.mySrc);
    });
  };
  const last = async () => { await hear([s.name, ...s.end]); if (box.isConnected) ctx.main(GO_ON, ctx.next); };
  ctx.main(html`${icon('play')}${both('Start the conversation', 'Começar a conversa')}`, () => turn(0));
  return box;
}

// The same conversation at the speed of life: no text, a few seconds for every answer.
export function live(s, ctx) {
  const box = node(html`<div class="speak live">${heading(s)}${s.once && html`<div class="panel">${both(...s.place)}<p class="task">${both(...s.goal)}</p></div>`}<div class="cast"><figure>${face(s.who)}<figcaption>${s.name}</figcaption></figure></div>
    <p class="coach" aria-live="polite">${both('Listen, then you have a few seconds to answer. You will not see the words.', 'Ouça: depois você tem alguns segundos para responder. Sem texto.')}</p>
    <div class="turn"></div>
    ${canRecord && html`<label class="switch"><input type="checkbox" checked>${both('Record my answers', 'Gravar minhas respostas')}</label>`}
    <details class="help"><summary>${both('What can I say?', 'O que eu posso dizer?')}</summary><ol class="points">${s.turns.map(t => html`<li>${both(...t.cue)}</li>`)}</ol></details></div>`);
  const [who, coach, spot, on] = ['figure', '.coach', '.turn', '.switch input'].map(q => box.querySelector(q)), wasOn = () => on?.checked;
  let mine = [];
  const hear = async src => { who.classList.add('now'); const ok = await play(src); who.classList.remove('now'); return ok; };
  const go = async () => {
    spot.replaceChildren();
    mine.forEach(m => m && URL.revokeObjectURL(m));
    mine = [];
    box.querySelector('.switch')?.setAttribute('hidden', '');
    const here = location.hash;
    for (const t of s.turns) {
      coach.innerHTML = both('Listen', 'Ouça');
      ctx.main(both('Listen', 'Ouça'), null, false);
      await hear(t.src);
      if (!box.isConnected || location.hash !== here) return;   // no microphone for a student who has left
      mine.push(await take(async () => {
        if (!box.isConnected) return;
        const time = clock(Math.round(3 + words(t.mine) * s.pace));
        coach.innerHTML = both('Your turn!', 'Sua vez!');
        spot.replaceChildren(time);
        ctx.main(SAID, time.end);
        await time.over;
        spot.replaceChildren();
      }, wasOn()));
      if (!box.isConnected) return;
    }
    await hear(s.end[2]);
    if (!box.isConnected) return;
    coach.innerHTML = both('You did it: a whole conversation in English.', 'Você conseguiu: uma conversa inteira em inglês.');
    spot.innerHTML = html`<div class="hear">${mine.some(Boolean) && html`<button type="button" class="chip all">${icon('sound')}${both('Hear the conversation', 'Ouvir a conversa')}</button>`}<button type="button" class="chip more">${icon('repeat')}${both('Once more', 'Mais uma vez')}</button></div>
      ${s.once && html`<details class="help"><summary>${both('Read the conversation', 'Ler a conversa')}</summary><ol class="bubbles">${s.turns.map(t => html`${bubble([s.name, t.line, t.pt, t.src], '', s.who)}${bubble([FINE, t.mine, t.myPt, t.mySrc], 'other me', s.me)}`)}${bubble([s.name, ...s.end], '', s.who)}</ol></details>`}`;
    spot.querySelector('.all')?.addEventListener('click', () => playAll([...s.turns.flatMap((t, i) => [t.src, mine[i]]), s.end[2]].filter(Boolean)));
    spot.querySelector('.more').onclick = go;
    ctx.main(GO_ON, ctx.next);
  };
  ctx.main(html`${icon('play')}${both('Start', 'Começar')}`, go);
  ctx.second(both('Skip', 'Pular'), ctx.next);
  return box;
}

// A question out of nowhere, a few seconds, then one possible answer.
export function quick(s, ctx) {
  const box = node(html`<div class="speak">${heading(s)}<p class="listen">${face(s.who)}${big(s.audio, 'Listen to the question again', false)}</p><div class="turn"></div></div>`), spot = box.querySelector('.turn');
  const answer = () => {
    spot.replaceWith(node(html`<div class="example"><p class="sentence big" lang="en">${s.text}</p>${s.pt && html`<p class="pt" lang="pt-BR">${s.pt}</p>`}${says(s.modelWho, s.model, s.modelPt, s.modelAudio, 'Listen to the answer')}</div>`));
    reveal(box.lastElementChild);
    ctx.main(GO_ON, ctx.next);
    play(s.modelAudio);
  };
  const ask = async () => {
    fetchSound(s.modelAudio);
    await play(s.audio);
    if (!box.isConnected) return;
    const time = clock(s.seconds);
    spot.replaceChildren(time);
    ctx.main(SAID, time.end);
    await time.over;
    if (box.isConnected) answer();
  };
  ctx.main(both('Listen', 'Ouça'), null, false);
  setTimeout(() => box.isConnected && ask(), 250);
  return box;
}

// The same talk in 60, 45 and 30 seconds: every round is more fluent.
export function timed(s, ctx) {
  const box = node(html`<div class="speak">${heading(s)}<p class="sentence big">${both(...s.topic)}</p>
    <ol class="panel points">${s.points.map(p => html`<li>${both(...p)}</li>`)}</ol><div class="turn"></div>
    <details class="help"><summary>${both(...(s.help ?? ['Useful phrases', 'Frases úteis']))}</summary><ul>${s.useful.map(([en, pt]) => html`<li>${both(en, pt)}</li>`)}</ul></details></div>`), spot = box.querySelector('.turn');
  let sound = null;
  const go = async () => {
    spot.replaceChildren();
    if (sound) URL.revokeObjectURL(sound);
    ctx.main(both('One moment', 'Um momento'), null, false);
    sound = await take(async () => {
      if (!box.isConnected) return;
      const time = clock(s.seconds);
      spot.replaceChildren(time);
      reveal(time);
      ctx.main(both('I am done', 'Terminei'), time.end, true, true);
      await time.over;
    });
    if (!box.isConnected) return;
    spot.innerHTML = html`<div class="hear">${sound && html`<button type="button" class="chip" data-play="${sound}">${icon('sound')}${both('Hear yourself', 'Ouvir você')}</button>`}<button type="button" class="chip more">${icon('repeat')}${both('Once more', 'Mais uma vez')}</button></div>`;
    spot.querySelector('.more').onclick = go;
    ctx.main(GO_ON, ctx.next);
  };
  ctx.main(html`${icon('mic')}${both('Start', 'Começar')}`, go);
  ctx.second(both('Skip', 'Pular'), ctx.next);
  return box;
}
