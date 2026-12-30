// Record yourself, see your rhythm next to the speaker's, and let the browser check the words.
import { html, node, both, icon, reveal } from './ui.js';
import { canRecord, canCheck, record, shape, hear, play, stop } from './speech.js';
import { heardWords, plain } from './text.js';
import { isKid } from './course.js';
import { state, save } from './store.js';

const MIC = {
  // The Android app shows no page address. "Site Settings" is English on every phone.
  NotAllowedError: globalThis.inApp ? ['The microphone is blocked. Press and hold the Easy to Learn icon on your phone, tap "Site Settings" and then Microphone. Come back and try again. You can also just say it aloud and go on.', 'O microfone está bloqueado. No celular, segure o ícone do Easy to Learn, toque em "Site Settings" e depois em Microfone. Volte e tente de novo. Você também pode só falar em voz alta e continuar.']
    : ['The microphone is blocked. Tap the icon next to the page address to allow it, then try again. You can also just say it aloud and go on.', 'O microfone está bloqueado. Toque no ícone ao lado do endereço da página para liberar e tente de novo. Você também pode só falar em voz alta e continuar.'],
  NotFoundError: ['No microphone found. Say it aloud and go on.', 'Nenhum microfone encontrado. Fale em voz alta e continue.'],
};
const NO_CHECK = {
  'not-allowed': MIC.NotAllowedError,
  'audio-capture': MIC.NotFoundError,
  network: ['Checking your words needs the internet. Try again, or record and compare.', 'Conferir a fala precisa de internet. Tente de novo, ou grave e compare.'],
  other: ['The check did not work now. Try again, or record and compare. If it keeps failing, try Chrome.', 'A conferência não funcionou agora. Tente de novo, ou grave e compare. Se continuar, tente no Chrome.'],
};

const round = (name, en, pt) => html`<span class="dot">${icon(name)}</span>${both(en, pt)}`;
const bars = ({ bars: b }, className) => html`<svg class="${className}" viewBox="0 0 ${b.length * 4} 32" preserveAspectRatio="none" aria-hidden="true">${b.map((v, i) => html`<rect x="${i * 4}" y="${16 - Math.max(v, 0.05) * 16}" width="2.6" height="${Math.max(v, 0.05) * 32}" rx="1.300"/>`)}</svg>`;

function rhythm(mine, model) {
  const r = mine.seconds / model.seconds;
  if (r < 0.75) return ['You were faster than the speaker. Give the strong words more time.', 'Você foi mais rápido que o modelo. Dê mais tempo às palavras fortes.'];
  if (r > 1.35) return ['You took longer than the speaker. Link the words and try again.', 'Você demorou mais que o modelo. Junte as palavras e tente de novo.'];
  return ['You took about as long as the speaker. Now compare the tall bars: those are the strong words.', 'A duração ficou perto do modelo. Agora compare as barras altas: são as palavras fortes.'];
}

// src: the recording to compare with (optional). done(): called after each recording.
// Kids get no word check: the browser would send a child's voice to its maker.
export function voice({ text, src, seconds = 20, done = () => {} }) {
  const box = node(html`<div class="voice">
    <div class="voice-buttons">
      <button type="button" class="rec">${round('mic', 'Record', 'Gravar')}</button>
      ${canCheck && text && !isKid() && html`<button type="button" class="chip check">${both('Check my words', 'Conferir a fala')}</button>`}
    </div>
    <div class="voice-out" aria-live="polite"></div>
  </div>`);
  const rec = box.querySelector('.rec'), out = box.querySelector('.voice-out');
  let end = null, mine = null;
  new MutationObserver(() => reveal(out)).observe(box, { childList: true, subtree: true });
  const tell = m => (out.innerHTML = html`<p>${both(...m)}</p>`);

  async function finish() {
    if (!box.isConnected) return; // the student left while recording: do not touch the next screen
    const sound = await end();
    end = null;
    rec.classList.remove('live');
    rec.innerHTML = round('mic', 'Record again', 'Gravar de novo');
    if (mine) URL.revokeObjectURL(mine);
    mine = URL.createObjectURL(sound);
    const buttons = html`<div class="hear">${src && html`<button type="button" class="chip" data-play="${src}">${icon('sound')}${both('Speaker', 'Modelo')}</button>`}<button type="button" class="chip" data-play="${mine}">${icon('sound')}${both('You', 'Você')}</button>${src && html`<button type="button" class="chip both-voices">${icon('repeat')}${both('Both', 'Os dois')}</button>`}</div>`;
    try {
      const [a, b] = src ? await Promise.all([shape(src), shape(sound)]) : [null, await shape(sound)];
      out.innerHTML = b.seconds < 0.15 ? html`<p>${both('I could not hear you. Come closer to the microphone.', 'Não deu para ouvir. Chegue mais perto do microfone.')}</p>`
        : html`<div class="waves">${a && bars(a, 'model')}${bars(b, 'mine')}</div>${buttons}${a && html`<p>${both(...rhythm(b, a))}</p>`}`;
    } catch {
      out.innerHTML = buttons; // this browser cannot read its own recording: listening still works
    }
    if (box.isConnected) done();
  }

  box.start = async () => {
    if (end) return finish();
    if (!canRecord) { tell(MIC.NotFoundError); return done(); }
    try {
      const got = await record();
      if (!got) return;
      end = got;
      out.innerHTML = '';
      rec.classList.add('live');
      rec.innerHTML = round('stop', 'Stop', 'Parar');
      setTimeout(() => end === got && finish(), seconds * 1000);
    } catch (e) {
      if (!box.isConnected) return; // the student went on before answering the browser's question
      tell(MIC[e.name] ?? MIC.NotFoundError);
      done();
    }
  };
  rec.onclick = box.start;

  const b = box.querySelector('.check');
  const check = async () => {
    if (end) await finish();
    if (!box.isConnected) return; // never listen on the next page
    if (!state.voiceOk) {
      out.innerHTML = html`<p>${both('Your browser will send what you say to the company that makes the browser (Google, Microsoft or Apple), which turns it into text.', 'O navegador vai enviar o que você disser para a empresa responsável por ele (Google, Microsoft ou Apple), que transforma a fala em texto.')}</p><p><button type="button" class="chip agree">${both('OK, check my words', 'Certo, pode conferir')}</button></p>`;
      out.querySelector('.agree').onclick = () => { state.voiceOk = true; save(); check(); };
      return;
    }
    b.disabled = true;
    tell(['Listening. Say the sentence.', 'Ouvindo. Diga a frase.']);
    try {
      const guesses = await hear();
      if (!guesses.length) return tell(['I did not hear anything. Try again, closer to the microphone.', 'Não ouvi nada. Tente de novo, mais perto do microfone.']);
      const hits = heardWords(text, guesses), n = hits.filter(Boolean).length;
      out.innerHTML = html`<p class="heard">${plain(text).map((w, i) => html`<span class="${hits[i] ? 'yes' : 'no'}">${w}${!hits[i] && html`<span class="sr"> (not clear)</span>`}</span> `)}</p>
        <p>${both(...(n === hits.length ? ['Every word was clear.', 'Todas as palavras ficaram claras.'] : [`Understood ${n} of ${hits.length} words. Try the underlined ones again.`, `Deu para entender ${n} de ${hits.length} palavras. Tente de novo as sublinhadas.`]))}</p>`;
      if (box.isConnected) done();
    } catch (err) {
      tell(NO_CHECK[err.message] ?? NO_CHECK.other);
    } finally {
      b.disabled = false;
      if (box.isConnected && document.activeElement === document.body) b.focus(); // the button that was pressed is gone
    }
  };
  if (b) b.onclick = check;

  box.addEventListener('click', async e => {
    if (!e.target.closest('.both-voices')) return;
    stop();
    if (await play(src)) play(mine);
  });
  return box;
}
