// Progress lives only in this browser (localStorage).
const KEY = 'outloud';
const empty = { age: null, help: true, sounds: true, level: null, steps: {}, words: {}, days: {}, clips: {}, texts: {}, voiceOk: false };
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* no storage: the course still works, progress is not kept */ }
export const state = { ...empty, ...saved };

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* see above */ }
}
if (globalThis.tapped) { state.age = globalThis.tapped; save(); }   // chosen before the app was here, see js/address.js

// The course is open in another tab too: take what that tab saved, so that this one does not write old progress over it.
globalThis.addEventListener?.('storage', e => { if (e.key === KEY && e.newValue) Object.assign(state, JSON.parse(e.newValue)); });

// Is this file really a copy of somebody's progress?
const isMap = x => !!x && typeof x === 'object' && !Array.isArray(x);
export const isCopy = c => isMap(c) && ['steps', 'words', 'days', 'clips'].every(k => isMap(c[k])) && [...Object.values(c.steps), ...Object.values(c.days)].every(isMap) && Object.values(c.clips).every(Array.isArray)
  && (c.texts === undefined || (isMap(c.texts) && Object.values(c.texts).every(t => isMap(t) && typeof t.text === 'string' && Array.isArray(t.notes))))   // older copies have no texts
  && Object.values(c.words).every(w => Array.isArray(w) && w.length === 2 && w.every(Number.isFinite)) && [null, 'kid', 'teen', 'adult'].includes(c.age) && (c.level === null || /^[abc][12]$/.test(c.level));

// Takes the progress from a saved copy. Each browser asks again before it sends a voice, so that answer stays out.
export async function loadCopy(file) {
  try {
    const copy = JSON.parse(await file.text());
    if (!isCopy(copy)) return false;
    for (const k of Object.keys(state)) if (k in copy && k !== 'voiceOk') state[k] = copy[k];
    save();
    return true;
  } catch { return false; }
}

export const today = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);

// Spaced review: a right answer moves the word up a box, a wrong one sends it back to the start.
const DAYS = [0, 1, 3, 7, 16, 35, 90];
export function nextReview([box] = [0], ok, now = today()) {
  const b = ok ? Math.min(box + 1, DAYS.length - 1) : 0;
  return [b, now + (ok ? DAYS[b] : 0)];
}
export const dueWords = (words, now = today()) =>
  Object.keys(words).filter(k => words[k][1] <= now).sort((a, b) => words[a][1] - words[b][1] || words[a][0] - words[b][0]);

export function answerWord(key, ok) {
  state.words[key] = nextReview(state.words[key], ok);
  save();
}

export function streak(days, now = today()) {
  let n = 0;
  for (let d = days[now] ? now : now - 1; days[d]; d--) n++;
  return n;
}

// kinds say what was practised today: step, lesson, review, video or talk.
export function finishStep(unit, step, score, ...kinds) {
  if (unit) {
    const u = (state.steps[unit] ??= {});
    u[step] = Math.max(u[step] ?? 0, score);
  }
  const d = (state.days[today()] ??= {});
  for (const kind of kinds) d[kind] = (d[kind] ?? 0) + 1;
  save();
}

export const PASS = 80;
export const won = id => (state.steps[id]?.check ?? 0) >= PASS;
