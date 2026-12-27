// Longer screens: the scene, shadowing, answering questions and writing.
import { html, node, both, icon, big, says, bubble, line, face, heading, reveal, GO_ON } from './ui.js';
import { play, playAll, stop } from './speech.js';
import { load, music } from './sounds.js';
import { voice } from './voice.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const people = lines => [...new Set(lines.map(l => l[0]))];

// Lines appear while they are spoken; the words show up after the voice has said them.
export function scene(s, ctx) {
  const box = node(html`<div class="scene">${s.pic}${heading(s)}<p class="place" lang="en">${line(s.place, s.placePt)}</p><ol class="bubbles"></ol></div>`);
  const list = box.querySelector('ol'), names = people(s.lines);
  names.forEach(n => { new Image().src = `img/face/${n.toLowerCase()}.webp`; });
  const draw = l => node(bubble(l, names.indexOf(l[0]) % 2 && 'other'));
  let playing = false;
  const finish = () => {
    playing = false;
    list.querySelectorAll('.new').forEach(b => b.classList.remove('new'));
    s.lines.slice(list.children.length).forEach(l => list.append(draw(l)));
    ctx.main(GO_ON, ctx.next);
  };
  ctx.main(html`${icon('play')}${both('Play the scene', 'Tocar a cena')}`, async () => {
    playing = true;
    box.classList.add('started');
    ctx.main(both('Show all the text', 'Mostrar o texto todo'), () => { stop(); finish(); }, true, true);
    for (const l of s.lines) {
      if (!playing || !box.isConnected) return;
      list.querySelector('.new')?.classList.remove('new');
      const b = draw(l);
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

// One line at a time, led by the big button: listen, speak with the voice, then alone.
export function shadow(s, ctx) {
  const box = node(html`<div class="speak shadow">${heading(s)}${face(s.who)}
    <p class="sentence big" lang="en">${line(s.text, s.pt)}</p>
    <fieldset class="speeds"><legend class="sr">Speed</legend>${[0.75, 1, 1.15].map(v => html`<label class="chip"><input type="radio" name="speed" value="${v}" ${v === 1 && html`checked`}>${v}×</label>`)}</fieldset>
    <p class="coach" aria-live="polite"></p></div>`);
  const coach = box.querySelector('.coach'), me = voice({ text: s.text, src: s.audio, done: () => ctx.main(s.last ? GO_ON : both('Next line', 'Próxima fala'), ctx.next) });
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
    ctx.main(both('Skip', 'Pular'), ctx.next, true, true);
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
  const box = node(html`<div class="scene started"><h2>${both('Act the scene. Who are you?', 'Interprete a cena. Quem é você?')}</h2>
    <div class="options roles">${people(s.lines).map(p => html`<button type="button" class="option" data-who="${p}">${face(p.toLowerCase())}<span>${p}</span></button>`)}</div><ol class="bubbles"></ol></div>`);
  const list = box.querySelector('ol'), focus = () => box.closest('.screen').focus({ preventScroll: true });
  const step = async (who, i) => {
    if (i === s.lines.length) return ctx.main(GO_ON, ctx.next);
    const l = s.lines[i], b = node(bubble(l, l[0] === who && 'other me'));
    list.append(b);
    reveal(b, 'center');
    if (l[0] === who) return ctx.main(both('I said it', 'Já falei'), () => step(who, i + 1));
    ctx.main(both('Listen', 'Ouça'), null, false);
    focus();
    const heard = await play(l[3]);
    if (!box.isConnected) return;
    if (heard) step(who, i + 1);
    else ctx.main(GO_ON, () => step(who, i + 1)); // no sound, or the student played another line
  };
  box.querySelector('.options').onclick = e => {
    const b = e.target.closest('.option');
    if (!b) return;
    box.querySelector('h2').innerHTML = both(`You are ${b.dataset.who}. Say your lines aloud.`, 'Diga suas falas em voz alta.');
    b.parentElement.remove();
    focus();
    step(b.dataset.who, 0);
  };
  ctx.main(both('Skip', 'Pular'), ctx.next, true, true);
  return box;
}

// The course asks, the student answers aloud. model: how another child answers.
export function question(s, ctx) {
  const box = node(html`<div class="speak">${heading(s)}<p class="listen">${face(s.who)}${big(s.audio, 'Listen to the question again')}</p>
    <p class="sentence big" lang="en">${s.open ? s.text : line(s.text, s.pt)}</p>${s.open && html`<p class="pt" lang="pt-BR">${s.pt}</p>`}</div>`);
  box.append(voice({ seconds: 90, done: () => ctx.main(GO_ON, ctx.next) }));
  if (s.help) box.append(node(html`<details class="help"><summary>${both('Need words?', 'Faltaram palavras?')}</summary><ul lang="en">${s.help.map(h => html`<li>${h}</li>`)}</ul></details>`));
  if (s.model) {
    const own = both('Use your own words. For example:', 'Responda do seu jeito. Por exemplo:'), one = says(s.model.who, s.model.text, s.model.pt, s.model.audio, 'Listen to the answer');
    box.append(node(s.open ? html`<div class="example"><p>${own}</p>${one}</div>` : html`<details class="help"><summary>${both('One good answer', 'Uma boa resposta')}</summary>${one}</details>`));
  }
  ctx.main(both('I said it', 'Já falei'), ctx.next, true, true);
  return box;
}

export function write(s, ctx) {
  const box = node(html`<div class="reading">${heading(s)}<textarea rows="6" lang="en" aria-label="Your text" placeholder="Write here / Escreva aqui"></textarea>
    <div class="model" hidden><h3>${both('One good answer', 'Uma boa resposta')}</h3><p lang="en">${line(s.model, s.pt)}</p><p>${both('Read both aloud. What would you change in yours?', 'Leia os dois em voz alta. O que você mudaria no seu?')}</p>
    <button type="button" class="btn plain copy">${icon('copy')}${both('Copy my text', 'Copiar meu texto')}</button></div></div>`);
  ctx.main(both('See one good answer', 'Ver uma boa resposta'), () => {
    box.querySelector('.model').hidden = false;
    ctx.main(GO_ON, ctx.next);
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
    <blockquote lang="en">${s.prompt}</blockquote><button type="button" class="btn plain copy">${icon('copy')}${both('Copy the text', 'Copiar o texto')}</button></div>`);
  copyButton(box.querySelector('.copy'), () => s.prompt);
  return box;
}

// One line of the kids' story: the picture, the face of the one who speaks, and what is said.
export const tale = s => node(html`<div class="tale"><div class="shot">${s.pic}${big(s.audio)}</div><div class="spoken">${face(s.who)}<div>${heading(s)}<p class="sentence big" lang="en">${s.text}</p><p class="pt" lang="pt-BR">${s.pt}</p></div></div></div>`);

// The same picture again; now the child says the line.
export function act(s, ctx) {
  const box = tale(s);
  box.append(voice({ text: s.text, src: s.audio, done: () => ctx.main(GO_ON, ctx.next) }));
  ctx.main(both('I said it', 'Já falei'), ctx.next, true, true);
  return box;
}

// Tico calls a movement; the child does it.
export function move(s, ctx) {
  ctx.main(both('I did it!', 'Fiz!'), ctx.next);
  return node(html`<div class="tale moving"><div class="spoken">${face(s.who)}${heading(s)}</div><div class="shot">${s.pic}${big(s.audio)}</div><p class="sentence big" lang="en">${s.text}</p><p class="pt" lang="pt-BR">${s.pt}</p></div>`);
}

// Lines light up one by one, with music; the second time the child says them too.
export function chant(s) {
  load('song');
  const box = node(html`<div class="chant">${heading(s)}${s.pic}<div class="voice-buttons"><button type="button" class="btn plain" data-speed="1">${icon('play')}${both('Listen', 'Ouvir')}</button><button type="button" class="btn plain" data-speed="1.25">${icon('play')}${both('Faster!', 'Mais rápido!')}</button></div>
    <ol lang="en">${s.lines.map(l => html`<li>${l[0]}</li>`)}</ol><p class="pt" lang="pt-BR">${s.pt}</p></div>`);
  const lines = box.querySelectorAll('li');
  let run = 0;
  box.onclick = async e => {
    const b = e.target.closest('[data-speed]');
    if (!b) return;
    const mine = ++run, rate = +b.dataset.speed, song = music(rate);
    await playAll(s.lines.map(l => l[1]), n => { lines.forEach((li, i) => li.classList.toggle('now', i === n)); lines[n].scrollIntoView({ block: 'nearest' }); }, rate, song?.gap);
    song?.end();
    if (mine === run) lines.forEach(li => li.classList.remove('now'));
  };
  return box;
}
