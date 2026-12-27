// Short sounds for answers and prizes, and the music under the kids' songs. The files come from make/sounds.py.
import { state } from './store.js';

const HALF_BAR = 1.2, LOOP = 19.2; // seconds: the beat and the length of the song in make/sounds.py
const ready = {}; // name: the decoded sound, null while it loads
let out;

export async function load(...names) {
  for (const name of names.filter(n => !(n in ready))) {
    ready[name] = null;
    try { ready[name] = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await (await fetch(`sounds/${name}.mp3`)).arrayBuffer()); } catch { delete ready[name]; }
  }
}

// Returns null when sounds are off. A sound that is not loaded yet stays silent: too late is worse than not at all.
export function sound(name, options) {
  if (!state.sounds || !ready[name]) return null;
  out ??= new AudioContext();
  out.resume(); // phones let a page make sounds only after a tap
  const volume = new GainNode(out), node = new AudioBufferSourceNode(out, { buffer: ready[name], ...options });
  node.connect(volume).connect(out.destination);
  node.start();
  return { from: out.currentTime, end() { volume.gain.setTargetAtTime(0, out.currentTime, .15); node.stop(out.currentTime + 1); } };
}

// The music goes round until end(). gap() is the time in milliseconds until the next beat where a line may begin, with a breath before it.
export function music(rate) {
  const song = sound('song', { loop: true, loopStart: .1, loopEnd: .1 + LOOP, playbackRate: rate }), half = HALF_BAR / rate;
  return song && { end: song.end, gap: () => { const t = out.currentTime - song.from; return (Math.ceil((t + .2) / half) * half - t) * 1000; } };
}
