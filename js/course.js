// The course index, the steps of a unit and what comes next.
import { state, won, PASS } from './store.js';
import { sameText } from './text.js';

const cache = {};
export function load(name) {
  cache[name] ??= fetch(`data/${name}.json`).then(r => {
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return r.json();
  }).catch(e => { delete cache[name]; throw e; });
  return cache[name];
}

export let course;
export const openCourse = async () => (course = await load('course'));

export const isKid = () => state.age === 'kid';
export const unitById = id => course.units.find(u => u.id === id);
export const levelOf = id => course.levels.find(l => l.id === (id[0] === 'k' ? `k${Math.ceil(Number(id.slice(2)) / 8)}` : id.slice(0, 2)));
export const unitsOf = level => course.units.filter(u => levelOf(u.id).id === level);
export const levels = kid => course.levels.filter(l => (l.id[0] === 'k') === kid);

// Words are learned in small rounds of about six.
export function rounds(n) {
  const count = Math.max(1, Math.round(n / 6)), size = n / count;
  return Array.from({ length: count }, (_, i) => [Math.round(i * size), Math.round((i + 1) * size)]);
}

const step = (id, en, pt, min) => ({ id, en, pt, min });
export function stepsOf(u) {
  // the minutes were measured with the real recordings
  if (u.id[0] === 'k') return [
    step('meet1', 'New words', 'Palavras novas', 2), step('meet2', 'More new words', 'Mais palavras novas', 2),
    step('game', 'Games', 'Jogos', 2), step('story', 'Story', 'História', 2), step('move', 'Move!', 'Mexa-se!', 1),
    step('sing', 'Sound and chant', 'Som e rima', 1), step('talk', 'Talk', 'Fale', 2)];
  const r = rounds(u.words.length), by = (a, b, c) => ({ a, b, c }[u.id[0]]);
  return [step('scene', 'Watch the scene', 'Acompanhe a cena', 2),
    ...r.map((_, i) => step(`words${i + 1}`, r.length > 1 ? `Words, part ${i + 1}` : 'Words', r.length > 1 ? `Palavras, parte ${i + 1}` : 'Palavras', 3)),
    step('pattern', `Pattern: ${u.pattern}`, 'O padrão da frase', 4), step('sound', `Sound: ${u.sound}`, 'Pronúncia', 4),
    step('story', 'Story', 'História', by(2, 2, 3)), step('shadow', 'Shadow the scene', 'Repita com as vozes', by(6, 8, 10)),
    step('speak', 'Speak', 'Fale você', by(7, 9, 11)), step('check', 'Final check', 'Teste final', 2)];
}

export const finished = u => (u.id[0] === 'k' ? stepsOf(u).every(s => state.steps[u.id]?.[s.id] != null) : won(u.id));
export const nextStep = u => stepsOf(u).find(s => (state.steps[u.id]?.[s.id] ?? -1) < (s.id === 'check' ? PASS : 0));

// The next unit after the place where the student started.
export function nextUnit() {
  const list = course.units.filter(u => (u.id[0] === 'k') === isKid());
  const start = Math.max(0, list.findIndex(u => u.id.startsWith(state.level ?? '')));
  return list.slice(start).find(u => !finished(u)) ?? list.find(u => !finished(u)) ?? list.at(-1);
}

// Words are stored as "a1-01/3".
export const wordOf = key => {
  const [id, i] = key.split('/'), [en, pt, rank, share, ipa, pic] = unitById(id)?.words[+i] ?? [];
  return en && { key, en, pt, rank, share, ipa, pic, audio: `${id}/w${i}`, exampleAudio: `${id}/x${i}` };
};
export const speechKnown = () => Object.keys(state.words).reduce((sum, k) => sum + (wordOf(k)?.share ?? 0), 0);

// Two words that share a meaning cannot be options for each other.
const senses = w => (w.pt ?? '').toLowerCase().replace(/\([^)]*\)/g, '').split(/[,;/]/).map(s => s.trim().replace(/^[ao]s? | (de|com)$/g, '')).filter(Boolean);
export const alike = (a, b) => sameText(a.en, b.en) || senses(a).some(s => senses(b).includes(s));
export const others = (word, list, n) => list.reduce((out, w) => (out.length === n || [word, ...out].some(x => alike(x, w)) ? out : [...out, w]), []);
