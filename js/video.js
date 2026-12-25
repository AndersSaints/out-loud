// Plays short pieces of a YouTube video: once, in a loop, or with a pause to repeat.
import { html, both } from './ui.js';
import { stop } from './speech.js';

let api;
const youtube = () => (api ??= new Promise((resolve, reject) => {
  window.onYouTubeIframeAPIReady = () => resolve(window.YT);
  const s = Object.assign(document.createElement('script'), { src: 'https://www.youtube.com/iframe_api' });
  s.onerror = () => { api = null; s.remove(); reject(new Error('YouTube did not load')); };
  document.head.append(s);
}));

const SAY = {
  listen: ['Listen to the whole piece.', 'Ouça o trecho inteiro.'],
  with: ['It repeats. Speak at the same time as the voice.', 'Ele se repete. Fale ao mesmo tempo que a voz.'],
  echo: ['Now you! Say it in the silence, then it plays again.', 'Agora você! Fale no silêncio, depois ele toca de novo.'],
  still: ['The video is not playing. Tap it once.', 'O vídeo está parado. Toque nele uma vez.'],
};

// onPiece(i): the student has worked with piece i, reported once per visit.
export async function clipPlayer(page, v, onPiece) {
  const tell = (q, m) => (page.querySelector(q).innerHTML = both(...m));
  let clip = 0, mode = null, timer = null, tube = null, still = 0;
  const used = new Set();

  const wait = (fn, ms) => { clearTimeout(timer); timer = setTimeout(() => page.isConnected && fn(), ms); };
  function watch() {
    const { from, to } = v.clips[clip], rate = tube.getPlaybackRate(), moving = [1, 3].includes(tube.getPlayerState());
    if (tube.getCurrentTime() < to) {
      // Phones do not let a page start a video by itself the first time.
      if (moving && still > 24) tell('.state', SAY[mode]);
      still = moving ? 0 : still + 1;
      if (still === 25) tell('.state', SAY.still);
      return wait(watch, 80);
    }
    tube.pauseVideo();
    if (mode === 'with') wait(start, 700);
    if (mode === 'echo') wait(start, ((to - from) / rate) * 1300 + 800);
  }
  function start() {
    const { from } = v.clips[clip];
    stop();
    still = 0;
    if (mode !== 'listen' && !used.has(clip)) { used.add(clip); onPiece(clip); }
    tube.setPlaybackRate(page.querySelector('.slowly').checked ? 0.75 : 1);
    tube.seekTo(from, true);
    tube.playVideo();
    wait(watch, 400);
  }
  function choose(i) {
    clip = i;
    clearTimeout(timer);
    page.querySelectorAll('[data-clip]').forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    tell('.tip', v.clips[i].tip);
  }

  page.addEventListener('click', e => {
    const c = e.target.closest('[data-clip]'), m = e.target.closest('[data-mode]');
    if (c) { choose(+c.dataset.clip); if (tube && mode) start(); }
    if (m && tube) {
      mode = m.dataset.mode;
      page.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('plain', b !== m));
      tell('.state', SAY[mode]);
      start();
    }
    if (tube && e.target.closest('.self .rec, .self [data-play], .self .both-voices')) { clearTimeout(timer); tube.pauseVideo(); }
  });
  choose(0);

  const broken = () => {
    tell('.state', ['The video did not load. Check your connection or choose another video.', 'O vídeo não carregou. Verifique sua conexão ou escolha outro vídeo.']);
    if (v.level[0] !== 'k') page.querySelector('.state').insertAdjacentHTML('beforeend', html`<a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">${both('Open it on YouTube', 'Abrir no YouTube')}</a>`);
  };
  try {
    const YT = await youtube();
    await new Promise(r => setTimeout(r)); // the second time YouTube is ready before this page is on the screen
    if (!page.isConnected) return;
    const p = new YT.Player(page.querySelector('#yt'), {
      host: 'https://www.youtube-nocookie.com', videoId: v.id, width: '100%', height: '100%',
      playerVars: { playsinline: 1, rel: 0, cc_load_policy: 1, cc_lang_pref: 'en', hl: 'en', start: Math.floor(v.clips[0].from) },
      events: { onReady: () => { tube = p; tell('.state', ['Choose a piece and press Listen.', 'Escolha um trecho e toque em Ouvir.']); }, onError: broken },
    });
  } catch { broken(); }
}
