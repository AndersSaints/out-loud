// Playing, recording, comparing and checking speech.
const player = new Audio();
let finish = null, mic = null, ear = null;
let stops = 0, asks = 0; // they go up when the student leaves, so whatever is still waiting knows it is too late
const off = stream => stream?.getTracks().forEach(t => t.stop());

export function stop() {
  stops++;
  player.pause();
  finish?.(false);
  finish = null;
}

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
    player.onended = () => { finish = null; resolve(true); };
    player.onerror = () => { finish = null; dispatchEvent(new Event('nosound')); resolve(false); };
    player.src = src.startsWith('blob:') ? src : `audio/${src}.mp3`;
    player.playbackRate = rate;
    player.play().catch(() => { if (finish === resolve) finish = null; resolve(false); });
  });
}

export async function playAll(sources, onEach = () => {}, rate = 1) {
  for (let i = 0; i < sources.length; i++) {
    onEach(i);
    if (!await play(sources[i], rate)) return false;
    const now = stops;
    await new Promise(r => setTimeout(r, 250));
    if (now !== stops) return false;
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
