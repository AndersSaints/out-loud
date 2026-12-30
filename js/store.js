// Progress lives only in this browser (localStorage).
const KEY = 'outloud';
const empty = { age: null, help: true, sounds: true, level: null, steps: {}, words: {}, days: {}, clips: {}, texts: {}, voiceOk: false };
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* no storage: the course still works, progress is not kept */ }
export const state = { ...empty, ...saved };
const noKids = (age = null) => { if (globalThis.inApp && state.age === 'kid') state.age = age; };   // the Android app has no Kids course (js/address.js), so it asks for the age again
noKids();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* see above */ }
}

// The course is open in another tab too: take what that tab saved, so that this one does not write old progress over it.
globalThis.addEventListener?.('storage', e => { if (e.key === KEY && e.newValue) { Object.assign(state, JSON.parse(e.newValue)); noKids(); } });

// Is this file really a copy of somebody's progress?
const isMap = x => !!x && typeof x === 'object' && !Array.isArray(x), isPlain = x => Object(x) !== x;   // plain: a number, a text or null. A page that compares a score stops at an object
export const isCopy = c => isMap(c) && ['steps', 'words', 'days', 'clips'].every(k => isMap(c[k])) && [...Object.values(c.steps), ...Object.values(c.days)].every(m => isMap(m) && Object.values(m).every(isPlain)) && Object.keys(c.days).every(d => /^-?\d{1,5}$/.test(d)) && Object.values(c.clips).every(Array.isArray)
  && (c.texts === undefined || (isMap(c.texts) && Object.values(c.texts).every(t => isMap(t) && typeof t.text === 'string' && Array.isArray(t.notes) && t.notes.every(isPlain))))   // older copies have no texts
  && Object.values(c.words).every(w => Array.isArray(w) && w.length === 2 && w.every(Number.isInteger) && w[0] >= 0) && [null, 'kid', 'teen', 'adult'].includes(c.age) && isPlain(c.level) && (c.level === null || /^[abc][12]$/.test(c.level));

// Progress from the old address of the course, see js/address.js. What this browser already has at the new one stays. The old progress fills the gaps, empty texts and notes too, and of two scores the better one counts.
const join = (here, there) => isMap(here) && there ? { ...there, ...Object.fromEntries(Object.entries(here).map(([k, v]) => [k, join(v, there[k])])) }
  : there != null && (here == null || here === '' || here.every?.(v => v === '') || (typeof here === 'number' && there > here)) ? there : here;
if (isCopy(globalThis.moved)) { Object.assign(state, join(saved, { ...globalThis.moved, voiceOk: false })); save(); noKids(); }
if (globalThis.tapped) { state.age = globalThis.tapped; save(); }   // chosen before the app was here, see js/address.js

// Takes the progress from a saved copy. Each browser asks again before it sends a voice, so that answer stays out.
export async function loadCopy(file) {
  try {
    const copy = JSON.parse(await file.text()), { age } = state;
    if (!isCopy(copy)) return false;
    for (const k of Object.keys(state)) if (k in copy && k !== 'voiceOk') state[k] = copy[k];
    noKids(age);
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

// A day with only a video does not count: YouTube forbids rewards for watching its videos.
const counts = day => !!day && Object.keys(day).join() !== 'video';

// The days of practice: all of them, those of the streak now, whether an older streak was reached again, and the days since the last visit.
// The streak forgives one missed day in any seven, and today is not missed before it is over.
export function habit(days, now = today()) {
  const all = Object.keys(days).map(Number).filter(d => d <= now).sort((a, b) => a - b);   // a day after today: the clock was wrong once
  let total = 0, n = 0, recent = 0, best = 0, missed = -Infinity;   // recent: since the last missed day
  for (let d = all[0]; d <= now; d++) {
    if (counts(days[d])) { total++; recent++; best = Math.max(best, ++n); }
    else if (d < now) { if (d - missed < 7) n = recent; missed = d; recent = 0; }
  }
  return { total, now: n, longest: n > 1 && n < total && n === best, away: all.length && now - all[all.length - 1] };
}
export const streak = (days, now) => habit(days, now).now;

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
