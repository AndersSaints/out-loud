// Longer screens: the scene, the story, shadowing, answering questions and writing.
import { html, node, both, icon, audio, hidden, picture, heading, reveal } from './ui.js';
import { play, playAll, stop } from './speech.js';
import { voice } from './voice.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const bubble = ([who, en, pt, src]) => html`<li class="bubble ${who.toLowerCase()}">${picture(who.toLowerCase(), 'face')}<div><b>${who}</b><p>${en}${pt && hidden(pt)}</p></div>${audio(src, 'Play this line')}</li>`;

// Lines appear while they are spoken; the words show up after the voice has said them.
export function scene(s, ctx) {
  const box = node(html`<div class="scene">${heading(s)}<p class="place">${s.place} ${s.placePt && hidden(s.placePt)}</p><ol class="bubbles"></ol></div>`);
  const list = box.querySelector('ol');
  let playing = false;
  const finish = () => {
    playing = false;
    list.querySelectorAll('.new').forEach(b => b.classList.remove('new'));
    s.lines.slice(list.children.length).forEach(l => list.append(node(bubble(l))));
    ctx.main(both('Continue'), ctx.next);
  };
  ctx.main(html`${icon('play')}${both('Play the scene', 'Tocar a cena')}`, async () => {
    playing = true;
    ctx.main(both('Show all the text', 'Mostrar o texto todo'), () => { stop(); finish(); });
    for (const l of s.lines) {
      if (!playing || !box.isConnected) return;
      list.querySelector('.new')?.classList.remove('new');
      const b = node(bubble(l));
      b.classList.add('new');
      list.append(b);
      reveal(b, 'center');
      const ok = await play(l[3]);
      if (!playing) return;
      b.classList.remove('new');
      if (!ok) break;
      await wait(350);
    }
    if (box.isConnected) finish();
  });
  return box;
}

export function story(s) {
  const box = node(html`<div class="reading story"><h2>${s.title}</h2>
    <p><button type="button" class="btn plain all">${icon('play')}${both('Listen to the story', 'Ouvir a história')}</button></p>
    ${s.text.map(([p, pt, src], i) => html`<div class="para" data-n="${i}">${audio(src, 'Play this paragraph')}<div><p>${p}${pt && hidden(pt)}</p></div></div>`)}</div>`);
  const mark = n => box.querySelectorAll('.para').forEach((p, i) => p.classList.toggle('now', i === n));
  box.querySelector('.all').onclick = async () => { await playAll(s.text.map(t => t[2]), mark); mark(-1); };
  return box;
}

// One line at a time, led by the big button: listen, speak with the voice, then alone.
export function shadow(s, ctx) {
  const box = node(html`<div class="shadow">${heading(s)}${picture(s.who, 'face')}
    <p class="sentence big">${s.text}</p>${s.pt && html`<p>${hidden(s.pt)}</p>`}
    <fieldset class="speeds"><legend class="sr">Speed</legend>${[0.75, 1, 1.15].map(v => html`<label class="chip"><input type="radio" name="speed" value="${v}" ${v === 1 && html`checked`}>${v}×</label>`)}</fieldset>
    <p class="coach" aria-live="polite"></p></div>`);
  const coach = box.querySelector('.coach'), me = voice({ text: s.text, src: s.audio, done: () => ctx.main(both(s.last ? 'Continue' : 'Next line', s.last ? '' : 'Próxima fala'), ctx.next) });
  const speed = () => +box.querySelector('input:checked').value;
  const tell = (en, pt) => (coach.innerHTML = both(en, pt));
  const listen = async () => {
    tell('Listen. Notice the strong words.', 'Ouça. Repare nas palavras fortes.');
    await play(s.audio, speed());
  };
  const together = async () => {
    tell('Speak at the same time as the voice. It plays twice.', 'Fale ao mesmo tempo que a voz. Ela toca duas vezes.');
    ctx.main(html`${icon('mic')}${both('Now alone', 'Agora sem ajuda')}`, alone);
    if (await play(s.audio, speed())) { await wait(600); if (box.isConnected && !me.isConnected) play(s.audio, speed()); }
  };
  const alone = async () => {
    tell('Your turn, without the voice. Copy the rhythm.', 'Sua vez, sem a voz. Copie o ritmo.');
    box.append(me);
    ctx.main(both('Skip', 'Pular'), ctx.next);
    await me.start();
    if (box.isConnected && me.querySelector('.rec.live')) ctx.main(both('I said it', 'Já falei'), me.start);
  };
  box.querySelector('.speeds').onchange = listen;
  ctx.main(both('Speak with the voice', 'Falar junto com a voz'), together);
  setTimeout(() => box.isConnected && listen(), 200);
  return box;
}

// The student plays one of the people; the others answer with their voices.
export function role(s, ctx) {
  const people = [...new Set(s.lines.map(l => l[0]))];
  const box = node(html`<div class="scene"><h2>${both('Act the scene. Who are you?', 'Faça a cena. Quem é você?')}</h2>
    <div class="options pics">${people.map(p => html`<button type="button" class="option" data-who="${p}">${picture(p.toLowerCase(), 'face')}<span>${p}</span></button>`)}</div><ol class="bubbles"></ol></div>`);
  const list = box.querySelector('ol'), focus = () => box.closest('.screen').focus({ preventScroll: true });
  const step = async (who, i) => {
    if (i === s.lines.length) return ctx.main(both('Continue'), ctx.next);
    const l = s.lines[i], b = node(bubble(l));
    b.classList.toggle('me', l[0] === who);
    list.append(b);
    reveal(b, 'center');
    if (l[0] === who) return ctx.main(both('I said it', 'Já falei'), () => step(who, i + 1));
    ctx.main(both('Listen', 'Ouça'), null, false);
    focus();
    const heard = await play(l[3]);
    if (!box.isConnected) return;
    if (heard) step(who, i + 1);
    else ctx.main(both('Continue'), () => step(who, i + 1)); // no sound, or the student played another line
  };
  box.querySelector('.options').onclick = e => {
    const b = e.target.closest('.option');
    if (!b) return;
    box.querySelector('h2').innerHTML = both(`You are ${b.dataset.who}. Say your lines aloud.`, 'Diga suas falas em voz alta.');
    b.parentElement.remove();
    focus();
    step(b.dataset.who, 0);
  };
  ctx.main(both('Skip', 'Pular'), ctx.next);
  return box;
}

// The course asks, the student answers aloud.
export function question(s, ctx) {
  const box = node(html`<div>${heading(s)}<p class="listen"><button type="button" class="play big" data-play="${s.audio}" data-auto aria-label="Listen to the question again">${icon('sound')}</button></p>
    <p class="sentence big">${s.text}</p>${s.pt && html`<p>${hidden(s.pt)}</p>`}
    ${s.help && html`<details class="help" ${s.help.length === 1 && html`open`}><summary>${both('Need words?', 'Faltaram palavras?')}</summary><ul>${s.help.map(h => html`<li>${h}</li>`)}</ul></details>`}</div>`);
  box.append(voice({ seconds: 90 }));
  ctx.main(both('Continue'), ctx.next);
  return box;
}

export function write(s, ctx) {
  const box = node(html`<div class="reading">${heading(s)}<textarea rows="6" lang="en" aria-label="Your text" placeholder="Write here"></textarea>
    <div class="model" hidden><h3>${both('One good answer', 'Uma boa resposta')}</h3><p>${s.model}${hidden(s.pt)}</p><p>${both('Read both aloud. What would you change in yours?', 'Leia os dois em voz alta. O que você mudaria no seu?')}</p>
    <button type="button" class="btn plain copy">${icon('copy')}${both('Copy my text', 'Copiar meu texto')}</button></div></div>`);
  ctx.main(both('See one good answer', 'Ver uma boa resposta'), () => {
    box.querySelector('.model').hidden = false;
    ctx.main(both('Continue'), ctx.next);
  });
  copyButton(box.querySelector('.copy'), () => box.querySelector('textarea').value);
  return box;
}

export function copyButton(button, text) {
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text());
      button.innerHTML = html`${icon('check')}${both('Copied', 'Copiado')}`;
    } catch {
      button.innerHTML = both('Select the text and copy it by hand', 'Selecione o texto e copie à mão');
    }
  };
}

// A role-play to continue with any AI voice chat.
export function chat(s) {
  const box = node(html`<div class="reading"><h2>${both('Keep talking with an AI', 'Continue a conversa com uma IA')}</h2>
    <p>${both('Copy this text, paste it into the AI app you use, and turn on its voice mode. Talk for five minutes.', 'Copie este texto, cole no aplicativo de IA que você usa e ligue o modo de voz. Converse por cinco minutos.')}</p>
    ${s.teen && html`<p class="note">${both('Ask a parent before you use an AI app.', 'Peça a um responsável antes de usar um aplicativo de IA.')}</p>`}
    <blockquote>${s.prompt}</blockquote><button type="button" class="btn plain copy">${icon('copy')}${both('Copy the text', 'Copiar o texto')}</button></div>`);
  copyButton(box.querySelector('.copy'), () => s.prompt);
  return box;
}

// Tico calls a movement; the child does it.
export function move(s, ctx) {
  const box = node(html`<div class="kid-move">${heading(s)}<p>${s.pic}</p><p class="listen"><button type="button" class="play big" data-play="${s.audio}" data-auto aria-label="Listen again">${icon('sound')}</button></p><p class="sentence big">${s.text}</p><p class="pt" lang="pt-BR">${s.pt}</p></div>`);
  ctx.main(both(...(s.label ?? ['I did it!', 'Fiz!'])), ctx.next);
  return box;
}

// Lines light up one by one; the second time the child says them too.
export function chant(s, ctx) {
  const box = node(html`<div class="chant">${heading(s)}<ol>${s.lines.map(l => html`<li>${l[0]}</li>`)}</ol><p>${hidden(s.pt)}</p></div>`);
  const sing = async rate => {
    ctx.main(both('Continue'), ctx.next);
    await playAll(s.lines.map(l => l[1]), n => box.querySelectorAll('li').forEach((li, i) => li.classList.toggle('now', i === n)), rate);
    box.querySelectorAll('li').forEach(li => li.classList.remove('now'));
  };
  const row = node(html`<div class="voice-buttons"><button type="button" class="btn plain">${icon('play')}${both('Listen', 'Ouvir')}</button><button type="button" class="btn plain">${icon('play')}${both('Faster!', 'Mais rápido!')}</button></div>`);
  row.children[0].onclick = () => sing(1);
  row.children[1].onclick = () => sing(1.25);
  box.append(row);
  return box;
}
