// The course index, the steps of a unit and what comes next.
import { state, won, PASS } from './store.js';
import { sameText } from './text.js';

const cache = {};
const take = (name, asked) => (cache[name] = asked.then(r => {
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r.json();
}).catch(e => { delete cache[name]; throw e; }));
export const load = name => cache[name] ?? take(name, fetch(`data/${name}.json`));
// js/address.js has asked for the course list already. If that went wrong, ask again.
if (globalThis.early) take('course', globalThis.early.then(r => r || fetch('data/course.json'))).catch(() => {});

// Before it is needed. If it fails now, the page that needs it asks again.
export const ahead = name => { load(name).catch(() => {}); };

export let course;
export const openCourse = async () => (course = await load('course'));

export const isKid = () => state.age === 'kid';
export const unitById = id => course.units.find(u => u.id === id);
export const levelOf = id => course.levels.find(l => l.id === (id[0] === 'k' ? `k${Math.ceil(Number(id.slice(2)) / 8)}` : id.slice(0, 2)));
export const unitsOf = level => course.units.filter(u => levelOf(u.id).id === level);
export const levels = kid => course.levels.filter(l => (l.id[0] === 'k') === kid);

// Words are learned in small rounds of about six. A unit has two sets of words: from the word "first" on, the groups of six they were written in.
export function rounds(n, first) {
  const count = Math.max(1, Math.round(first / 6)), size = first / count, more = Math.max(1, Math.round((n - first) / 6));
  return [...Array.from({ length: count }, (_, i) => [Math.round(i * size), Math.round((i + 1) * size)]),
    ...Array.from({ length: more }, (_, i) => [first + 6 * i, i === more - 1 ? n : first + 6 * (i + 1)])];
}

const step = (id, en, pt, min, skill) => ({ id, en, pt, min, skill });
const PARTS = [['Words and story', 'Palavras e história'], ['Listen, read, write, speak', 'Ouvir, ler, escrever, falar']];
export const LESSONS = [['The scene', 'A cena'], ['Sounds and sentences', 'Sons e frases'], ['Listen and talk', 'Ouvir e conversar'], ['Read and write', 'Ler e escrever'], ['Listen and react', 'Ouvir e reagir'], ['Speak freely', 'Falar com as suas palavras']];
export const SKILLS = { listening: ['Listening', 'Ouvir'], reading: ['Reading', 'Ler'], writing: ['Writing', 'Escrever'], speaking: ['Speaking', 'Falar'], words: ['Words and grammar', 'Palavras e gramática'] };

// Six lessons of about 25 to 60 minutes. The minutes of a step come from the lengths of its recordings and texts, one number for each level from A1 to C2.
const LEVEL = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
function sixLessons(u) {
  const m = u.more, r = rounds(u.words.length, u.first), cut = [0, .27, .54, .72, .9, 1].map(x => Math.round(r.length * x)), at = (...min) => min[LEVEL.indexOf(u.id.slice(0, 2))];
  const words = i => r.slice(cut[i], cut[i + 1]).map((_, n) => step(`words${cut[i] + n + 1}`, `Words, part ${cut[i] + n + 1}`, `Palavras, parte ${cut[i] + n + 1}`, at(4, 4, 3, 3, 3, 3), 'words'));
  const warm = i => step(`warm${i}`, 'Warm-up', 'Aquecimento', 2, 'words'), say = i => step(`say${i}`, 'Say it from memory', 'Diga de memória', 2, 'speaking');
  const listen = i => step(`listen${i}`, `Listening: ${m.listen[i - 1]}`, 'Ouça e entenda', at(12, 14, 16, 20, 24, 27), 'listening');
  const grammar = i => step(`grammar${i}`, `Grammar: ${m.grammar[i - 2]}`, 'Gramática', at(9, 9, 8, 8, 8, 7), 'words');
  const talk = i => step(`talk${i}`, `Conversation: ${m.talk[i - 1][0]}`, `Conversa: ${m.talk[i - 1][1]}`, at(4, 5, 5, 6, 6, 7), 'speaking');
  const echo = i => step(`echo${i}`, `Shadowing: ${m.listen[i - 1]}`, 'Repita com as vozes', at(3, 3, 4, 4, 4, 4), 'speaking');
  const swap = i => step(`swap${i}`, `Change roles: ${m.talk[i - 1][0]}`, `Troque de papel: ${m.talk[i - 1][1]}`, at(3, 4, 4, 4, 4, 5), 'speaking');
  return [
    [...(u.id === 'a1-01' ? [] : [warm(1), step('again', 'Questions from the last unit', 'Perguntas da última unidade', 2, 'speaking')]), step('scene', 'Watch the scene', 'Acompanhe a cena', 2, 'listening'), ...words(0),
      step('pattern', `Pattern: ${u.pattern}`, 'O padrão da frase', at(4, 5, 4, 4, 4, 4), 'words'), step('shadow', 'Shadow the scene', 'Repita com as vozes', at(6, 8, 8, 9, 10, 10), 'speaking'), say(1)],
    [warm(2), ...words(1), step('sound', `Sound: ${u.sound}`, 'Pronúncia', 4, 'speaking'), step('story', 'Story', 'História', at(2, 2, 2, 3, 3, 3), 'reading'), grammar(2), step('dictation', 'Write what you hear', 'Escreva o que você ouve', 3, 'writing')],
    [warm(3), ...words(2), listen(1), echo(1), talk(1), say(2)],
    [warm(4), ...words(3), step('read', `Reading: ${m.read}`, 'Leitura', at(12, 15, 17, 21, 23, 25), 'reading'), step('write', `Writing: ${m.write[0]}`, `Escrita: ${m.write[1]}`, at(12, 16, 19, 24, 25, 28), 'writing')],
    [warm(5), swap(1), ...words(4), grammar(3), listen(2), echo(2), talk(2)],
    [warm(6), step('retell', `In your own words: ${m.read}`, 'Conte com as suas palavras', at(3, 4, 6, 5, 5, 6), 'speaking'), step('book', `Book: ${m.book[1]}`, 'Um capítulo do livro', at(5, 7, 10, 12, 15, 17), 'reading'), swap(2), say(3),
      step('fluency', `Talk: ${m.topic[0]}`, `Fale sem parar: ${m.topic[1]}`, at(6, 7, 7, 7, 8, 8), 'speaking'), step('speak', 'Speak', 'Fale você', at(7, 7, 9, 9, 11, 11), 'speaking'), step('check', 'Final check', 'Teste final', 3, 'words')],
  ].flatMap((steps, i) => steps.map(s => ({ ...s, lesson: i + 1 })));
}

// The test at the end of a level. A part with 70% or more is good enough for the next level.
export const READY = 70;
const TEST = { listening: [14, 17, 21, 26, 31, 37], reading: [9, 12, 13, 14, 14, 14], words: [10, 10, 9, 9, 8, 8], writing: [9, 13, 17, 24, 25, 29], speaking: [9, 11, 12, 13, 14, 14] };
export const testSteps = level => Object.entries(TEST).map(([id, min]) => step(id, ...SKILLS[id], min[LEVEL.indexOf(level)], id));
export const testName = level => [`Final test ${level.toUpperCase()}`, `Prova final do ${level.toUpperCase()}`];
export const testReady = level => testSteps(level).every(s => state.steps[`${level}-test`]?.[s.id] >= READY);

export function stepsOf(u) {
  if (u.id[0] !== 'k') return sixLessons(u);
  return [
    [...(u.id === 'k-01' ? [] : [step('warm', 'Do you remember?', 'Você lembra?', 1, 'words')]), step('meet1', 'New words', 'Palavras novas', 1, 'words'), step('meet2', 'More new words', 'Mais palavras novas', 2, 'words'),
      step('game', 'Games', 'Jogos', 2, 'words'), step('story', 'Story', 'História', 2, 'listening'), step('memory', 'Memory game', 'Jogo da memória', 1, 'words'), step('move', 'Move!', 'Mexa-se!', 1, 'listening')],
    [step('order', 'The story in order', 'A história em ordem', 1, 'listening'), step('listen', 'Listen and guess', 'Ouça e adivinhe', 2, 'listening'), step('read', 'Read', 'Leia', 3, 'reading'), step('write', 'Write', 'Escreva', 2, 'writing'), step('name', 'Say the words', 'Diga as palavras', 2, 'speaking'),
      step('sing', 'Sound and chant', 'Som e rima', 1, 'speaking'), step('act', 'Act the story', 'Encene a história', 2, 'speaking'), step('talk', 'Talk', 'Fale', 2, 'speaking')],
  ].flatMap((steps, i) => steps.map(s => ({ ...s, lesson: i + 1 })));
}

// These seven steps give a child the sticker. The others came later, so nobody lost one.
const STICKER = ['meet1', 'meet2', 'game', 'story', 'move', 'sing', 'talk'];
export const finished = u => (u.id[0] === 'k' ? STICKER.every(s => state.steps[u.id]?.[s] != null) : won(u.id));
export const stepOk = (u, s) => (state.steps[u.id]?.[s.id] ?? -1) >= (s.id === 'check' ? PASS : 0);
export const nextStep = u => stepsOf(u).find(s => !stepOk(u, s));

// The six lessons of a unit, or the two parts of a kids' lesson: [{ n, en, pt, steps, done, left }], done and left in steps and minutes.
export const lessonsOf = u => (u.id[0] === 'k' ? PARTS : LESSONS).map(([en, pt], i) => {
  const steps = stepsOf(u).filter(s => s.lesson === i + 1), open = steps.filter(s => !stepOk(u, s));
  return { n: i + 1, en, pt, steps, done: steps.length - open.length, left: open.reduce((n, s) => n + s.min, 0) };
});

// Minutes of finished steps for each skill, over the whole course.
export function practised() {
  const sum = Object.fromEntries(Object.keys(SKILLS).map(k => [k, 0]));
  for (const [id, done] of Object.entries(state.steps)) for (const s of id[0] === 'k' ? [] : id.endsWith('-test') ? testSteps(id.slice(0, 2)) : unitById(id) ? stepsOf(unitById(id)) : []) if (done[s.id] != null) sum[s.skill] += s.min;
  return sum;
}

// The next unit after the place where the student started.
export function nextUnit() {
  const list = course.units.filter(u => (u.id[0] === 'k') === isKid());
  const start = Math.max(0, list.findIndex(u => u.id.startsWith(state.level ?? '')));
  return list.slice(start).find(u => !finished(u)) ?? list.find(u => !finished(u)) ?? list.at(-1);
}

// Words are stored as "a1-01/3".
export const wordOf = key => {
  const [id, i] = key.split('/'), [en, pt, rank, share, ipa] = unitById(id)?.words[+i] ?? [];
  return en && { key, en, pt, rank, share, ipa, kid: id[0] === 'k', audio: `${id}/w${i}`, exampleAudio: `${id}/x${i}` };
};
// A child and an adult may share one phone: each of them sees only their own words.
export const own = key => (key[0] === 'k') === isKid();
export const speechKnown = () => Object.keys(state.words).filter(own).reduce((sum, k) => sum + (wordOf(k)?.share ?? 0), 0);

// Two words that share a meaning cannot be options for each other.
const senses = w => (w.pt ?? '').toLowerCase().replace(/\([^)]*\)/g, '').split(/[,;/]/).map(s => s.trim().replace(/^[ao]s? | (de|com)$/g, '')).filter(Boolean);
export const alike = (a, b) => sameText(a.en, b.en) || senses(a).some(s => senses(b).includes(s));
export const others = (word, list, n) => list.reduce((out, w) => (out.length === n || [word, ...out].some(x => alike(x, w)) ? out : [...out, w]), []);
