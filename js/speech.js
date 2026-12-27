// Playing, recording, comparing and checking speech.
const player = new Audio();
let finish = null, mic = null, ear = null;
let held = false; // true while the student has pressed pause
let stops = 0, asks = 0; // they go up when the student leaves, so whatever is still waiting knows it is too late
const off = stream => stream?.getTracks().forEach(t => t.stop());

export function stop() {
  stops++;
  player.pause();
  finish?.(false);
  finish = null;
}
export const stopped = () => stops;
// Headphones pulled out, a phone call or the pause key: the browser stops the recording and nobody would wait for its end any more.
player.onpause = () => { if (finish && !held && player.paused && !player.ended) stop(); };

// Turns the microphone off. Leaving a screen in the middle of a recording must not keep it open.
export function release() {
  asks++;
  off(mic);
  ear?.abort();
  mic = ear = null;
}

// Resolves true when the recording ends, false when it was stopped or could not play.
export function play(src, rate = 1) {
  stop();
  return new Promise(resolve => {
    finish = resolve;
    held = false;
    player.onended = () => { finish = null; resolve(true); };
    player.onerror = () => { finish = null; dispatchEvent(new Event('nosound')); resolve(false); };
    player.src = src.startsWith('blob:') ? src : `audio/${src}.mp3`;
    player.playbackRate = rate;
    player.play().catch(() => { if (finish === resolve) finish = null; resolve(false); });
  });
}

// For the player with pause: the recording waits where it is.
export const pause = () => { held = true; player.pause(); };
export const resume = () => { held = false; return player.play().catch(() => stop()); };
export const speed = rate => { player.playbackRate = rate; };
// Loads a recording before it is needed, so that it starts without a gap. Four players take turns, because phones allow a page only so many.
const early = Array.from({ length: 4 }, () => new Audio());
let turn = 0;
export const fetchSound = src => { const a = early[turn++ % early.length]; a.preload = 'auto'; a.src = `audio/${src}.mp3`; };

// Resolves false when something else is played or stopped during the wait.
const wait = ms => new Promise(resolve => { finish = resolve; setTimeout(() => { if (finish === resolve) { finish = null; resolve(true); } }, ms); });

// gap() is the pause before the next recording in milliseconds.
export async function playAll(sources, onEach = () => {}, rate = 1, gap = () => 250) {
  for (let i = 0; i < sources.length; i++) {
    onEach(i);
    if (sources[i + 1] && !sources[i + 1].startsWith('blob:')) fetchSound(sources[i + 1]);
    if (i && !await wait(gap())) return false;
    if (!await play(sources[i], rate)) return false;
  }
  return true;
}

export const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

// Resolves with the function that ends the recording, or null when the student left (or pressed twice) while the microphone was opening.
export async function record() {
  stop();
  release();
  const now = asks, stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  if (now !== asks) { off(stream); return null; }
  mic = stream;
  const rec = new MediaRecorder(stream), parts = [];
  rec.ondataavailable = e => parts.push(e.data);
  rec.start();
  return () => new Promise(resolve => {
    const end = () => { off(stream); resolve(new Blob(parts, { type: rec.mimeType })); };
    if (rec.state === 'inactive') return end();
    rec.onstop = end;
    rec.stop();
  });
}

let ctx;
// Loudness over time, without the silence at both ends, so two voices can be compared.
export async function shape(blobOrSrc, bars = 56) {
  const data = blobOrSrc instanceof Blob ? await blobOrSrc.arrayBuffer() : await (await fetch(`audio/${blobOrSrc}.mp3`)).arrayBuffer();
  ctx ??= new AudioContext();
  const sound = await ctx.decodeAudioData(data), x = sound.getChannelData(0), step = Math.floor(sound.sampleRate / 50);
  const level = [];
  for (let i = 0; i + step < x.length; i += step) {
    let sum = 0;
    for (let j = i; j < i + step; j++) sum += x[j] * x[j];
    level.push(Math.sqrt(sum / step));
  }
  const top = Math.max(...level, 1e-4), loud = level.map(v => v > Math.max(top * 0.08, 0.005)); // under 0.005 is the noise of the room
  const cut = level.slice(loud.indexOf(true), loud.lastIndexOf(true) + 1);
  const out = Array.from({ length: bars }, (_, i) => {
    const part = cut.slice(Math.floor(i * cut.length / bars), Math.max(Math.floor((i + 1) * cut.length / bars), Math.floor(i * cut.length / bars) + 1));
    return Math.max(...part, 0) / top;
  });
  return { bars: out, seconds: cut.length / 50 };
}

const Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canCheck = !!Recognizer;

// Resolves with what the browser understood (several guesses). Rejects with the browser's reason.
export function hear() {
  stop();
  return new Promise((resolve, reject) => {
    const r = (ear = new Recognizer());
    r.lang = 'en-US';
    r.maxAlternatives = 5;
    r.onresult = e => resolve([...e.results[0]].map(a => a.transcript));
    r.onerror = e => (e.error === 'no-speech' ? resolve([]) : reject(new Error(e.error)));
    r.onend = () => resolve([]);
    r.start();
  });
}
