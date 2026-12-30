import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextReview, dueWords, streak, habit, isCopy } from '../js/store.js';
import { sameText, heardWords, hideWord, shuffle, typed, contains } from '../js/text.js';
import { hints } from '../js/hints.js';
import { clips } from '../js/clips.js';
import fs from 'node:fs';

test('a right answer moves a word further away, a wrong one brings it back today', () => {
  assert.deepEqual(nextReview([0, 0], true, 100), [1, 101]);
  assert.deepEqual(nextReview([3, 0], true, 100), [4, 116]);
  assert.deepEqual(nextReview([6, 0], true, 100), [6, 190]);
  assert.deepEqual(nextReview([5, 0], false, 100), [0, 100]);
  assert.deepEqual(nextReview(undefined, true, 100), [1, 101]);
});
test('only words that are due come up, oldest first', () => {
  assert.deepEqual(dueWords({ a: [1, 99], b: [1, 101], c: [2, 98] }, 100), ['c', 'a']);
});
test('the streak survives until the end of today', () => {
  assert.equal(streak({ 98: 1, 99: 2 }, 100), 2);
  assert.equal(streak({ 98: 1, 99: 2, 100: 1 }, 100), 3);
  assert.equal(streak({ 97: 1 }, 100), 0);
});
const on = (...list) => Object.fromEntries(list.map(d => [d, { step: 1 }]));
test('the streak forgives one missed day in any seven', () => {
  assert.equal(streak(on(95, 96, 98, 99, 100), 100), 5, 'the missed day itself does not count');
  assert.equal(streak(on(97, 98), 100), 2, 'yesterday was missed, today is not over yet');
  assert.equal(streak(on(96, 97), 100), 0, 'two missed days end it');
  assert.equal(streak(on(90, 91, 93, 94, 95, 96, 97, 98, 100), 100), 9, 'missed 92 and 99');
  assert.equal(streak(on(90, 91, 92, 94, 95, 96, 97, 98, 100), 100), 6, 'missed 93 and 99, both within seven days');
  assert.equal(streak({}, 100), 0);
});
test('a day with only a video is not a day of practice', () => {
  const video = { video: 2 };
  assert.equal(streak({ ...on(99), 100: video }, 100), 1);
  assert.equal(streak({ ...on(97, 99), 98: video }, 100), 2);
  assert.equal(streak({ 99: { video: 1, review: 1 } }, 100), 1);
  assert.equal(habit({ ...on(97, 99), 98: video }, 100).total, 2);
});
test('after a break all days still count, and the longest streak comes up only when it is reached again', () => {
  const before = on(80, 81, 82);
  assert.deepEqual(habit({}, 100), { total: 0, now: 0, longest: false, away: 0 });
  assert.deepEqual(habit(before, 82), { total: 3, now: 3, longest: false, away: 0 }, 'no break yet');
  assert.deepEqual(habit(before, 100), { total: 3, now: 0, longest: false, away: 18 });
  assert.deepEqual(habit({ ...before, ...on(99, 100) }, 100), { total: 5, now: 2, longest: false, away: 0 });
  assert.deepEqual(habit({ ...before, ...on(98, 99, 100) }, 100), { total: 6, now: 3, longest: true, away: 0 });
  assert.deepEqual(habit({ ...before, ...on(500) }, 100), { total: 3, now: 0, longest: false, away: 18 }, 'the clock of the phone was wrong once');
  assert.equal(habit(Object.fromEntries(Array.from({ length: 2e5 }, (_, d) => [d, { step: 1 }])), 100).total, 101, 'far too many days do not stop the course');
});
test('short forms, capitals and punctuation do not count as mistakes', () => {
  assert.ok(sameText("I'm fine, thanks!", 'i am fine thanks'));
  assert.ok(sameText("She won't come.", 'she will not come'));
  assert.ok(sameText('Three cups', '3 cups'));
  assert.ok(!sameText('I walk home.', 'I walked home.'));
});
test('heard words are marked in order, using the best guess', () => {
  assert.deepEqual(heardWords('Nice to meet you', ['nice meet you', 'ice to me']), [true, false, true, true]);
  assert.deepEqual(heardWords("I'm from Brazil", ['i am from brazil']), [true, true, true]);
  assert.deepEqual(heardWords('three trees', ['tree trees']), [false, true]);
  assert.deepEqual(heardWords('Hello', []), [false]);
});
test('the word is hidden as a whole word only', () => {
  assert.deepEqual(hideWord('or', 'For you or me?'), { before: 'For you ', word: 'or', after: ' me?' });
  assert.equal(hideWord('cat', 'A category'), null);
  assert.equal(hideWord('am / is / are', 'You are nice.').word, 'are');
});
test('numbers count the same in figures and in words', () => {
  assert.ok(heardWords('It is thirty-five dollars', ["it's $35"]).every(Boolean));
  assert.ok(heardWords('Seven thirty, please', ['7:30 please']).every(Boolean));
  assert.ok(sameText('nineteen', '19'));
});
test('only a real copy of the progress can be loaded', () => {
  const copy = { age: 'teen', help: true, level: 'a1', steps: { 'a1-01': { scene: 100 } }, words: { 'a1-01/0': [1, 20000] }, days: { 20000: { step: 1 } }, clips: { abc: [0, 2] } };
  assert.ok(isCopy(copy));
  assert.ok(isCopy({ ...copy, texts: { 'a1-01': { notes: ['a'], text: 'Hi' } } }));
  assert.ok(isCopy({ ...copy, days: { '-1': { step: 1 } } }), 'a phone in Brazil whose clock went back to 1970');
  for (const bad of [null, [], {}, { ...copy, level: 5 }, { ...copy, age: 'dog' }, { ...copy, steps: null }, { ...copy, words: { x: 'y' } }, { ...copy, words: { x: [1, null] } }, { ...copy, days: { 1: 1 } }, { ...copy, days: { yesterday: { step: 1 } } }, { ...copy, days: { '-1e15': { step: 1 } } }, { ...copy, days: { 20000.5: { step: 1 } } }, { ...copy, clips: { abc: 3 } }, { ...copy, texts: { x: 'y' } }]) assert.ok(!isCopy(bad), JSON.stringify(bad));
});
test('the Android app, for people aged 13 and over, never starts in the Kids course', async () => {
  const child = { age: 'kid', level: null, steps: {}, words: { 'k-01/0': [1, 20000] }, days: {}, clips: {} }, before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  assert.ok(isCopy(child), 'the website takes it');
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => JSON.stringify(child) }, configurable: true });
  globalThis.inApp = true;
  try {
    const { state, loadCopy } = await import('../js/store.js?app');
    assert.equal(state.age, null, 'the app asks for the age');
    assert.deepEqual(state.words, child.words, 'and loses nothing');
    state.age = 'adult';
    state.words = {};
    assert.ok(await loadCopy({ text: async () => JSON.stringify(child) }));
    assert.deepEqual([state.age, state.words], ['adult', child.words], "a child's saved copy brings its words, not the Kids course");
  } finally {
    delete globalThis.inApp;
    delete globalThis.localStorage;
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
  }
});
test('a corrected sentence counts only when the mistake is gone', () => {
  const is = (input, answers, given, what) => assert.equal(typed(input, answers, given), what, `${input} << ${given}`);
  is('i am from recife', ["I'm from Recife."], 'I from Recife.', 'right');
  is('Im from Recife', ["I'm from Recife."], 'I from Recife.', 'slip');
  is('I from Recife.', ["I'm from Recife."], 'I from Recife.', null);
  is('Its a dog.', ["It's a dog."], 'Its a dog.', null);         // the apostrophe was the point
  is("it's a dog", ["It's a dog."], 'Its a dog.', 'right');
  is('She is from brazil.', ['She is from Brazil.'], 'She is from brazil.', null);   // and here the capital letter
  is('She has a problen with the kitchen.', ['She has a problem with the kitchen.'], 'She have a problem with the kitchen.', 'slip');
  is('She haves a problem with the kitchen.', ['She has a problem with the kitchen.'], 'She have a problem with the kitchen.', null);
});
test('two spellings that sound the same are both right', () => {
  for (const [input, answer] of [['I sent you an e-mail', 'I sent you an email.'], ['Are you all right?', 'Are you alright?'], ['Good-bye!', 'Goodbye!'], ["It doesn't fit any more", "It doesn't fit anymore."], ['Is there wi-fi here', 'Is there wifi here?']]) assert.equal(typed(input, [answer]), 'right', input);
  assert.ok(heardWords('Goodbye, alright?', ['good bye all right']).every(Boolean));
});
test('British spelling and dates in numbers are right too', () => {
  for (const [a, b] of [["My mum's neighbours apologised.", "My mom's neighbors apologized."], ['The organisers practised at the theatre.', 'The organizers practiced at the theater.'], ['She cancelled my favourite colour.', 'She canceled my favorite color.'], ['the 5th of August', 'the fifth of August'], ['May 21st', 'May twenty-first'], ['the 30th', 'the thirtieth']]) assert.ok(sameText(a, b), a);
  for (const [a, b] of [['four', 'for'], ['our', 'or'], ['hour', 'our'], ['mum', 'man'], ['the 5th', 'the 15th'], ['calling', 'caling']]) assert.ok(!sameText(a, b), a);
});
test('phrases are found in a text, also with words in the gap', () => {
  assert.ok(contains("I'd like to thank you.", 'I would like'));
  assert.ok(contains('It was not only cold but also wet.', 'not only ... but also'));
  assert.ok(!contains('I like tea.', 'I would like'));
});
test('typical mistakes are found, right sentences stay quiet', () => {
  for (const bad of ['I have 25 years.', 'She like coffee.', 'I am agree with you.', 'Yesterday I go to the beach.', "I'm needing a rest."]) assert.ok(hints(bad).length, bad);
  for (const good of ["I'm twenty-five years old. She likes coffee, and I agree with you. Yesterday I went to the beach.", 'I got up at 8 a.m. today.', 'We met Mr. and Mrs. Lima in the U.S. last year.', 'The way you do it is great.', 'Are you like your father?', "I don't live there any more."]) assert.deepEqual(hints(good), [], good);
  for (const bad of ['I am here. then I left.', 'What do you are?', 'How old do you are?', 'Are you like pizza?', "I don't live there more."]) assert.ok(hints(bad).length, bad);
});
test('shuffle keeps every item', () => assert.deepEqual(shuffle([3, 1, 2]).sort(), [1, 2, 3]));
test('every lesson gives each recording its own name', () => {
  for (const id of ['a1-01', 'k-01']) {
    const names = clips(JSON.parse(fs.readFileSync(new URL(`../data/${id}.json`, import.meta.url)))).map(c => c[0]);
    assert.equal(new Set(names).size, names.length);
  }
});

test('words that are also names inside JavaScript are treated like any other word', () => {
  const t = 'At the constructor I find some keys with every map';
  assert.ok(sameText(t, `${t}.`));
  assert.ok(heardWords(t, [t]).every(Boolean));
  assert.ok(sameText('7 keys', 'seven keys'));
  assert.ok(sameText('a cliche in a cafe', 'a cliché in a café'));
});
test('the app has no pattern that stops older iPhones', () => {
  for (const f of fs.readdirSync('js')) assert.doesNotMatch(fs.readFileSync(`js/${f}`, 'utf8'), /\(\?<[=!]/, `${f}: Safari before 16.4 cannot read (?<= and (?<!`);
  const css = fs.readFileSync('style.css', 'utf8').replace(/@supports[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '');
  assert.doesNotMatch(css, /color-mix|underline wavy/, 'style.css: Safari before 16.2 shows nothing for color-mix(), so it needs a plain colour outside @supports');
});
test('index.html tells every browser not to translate the course', () => {
  const page = fs.readFileSync('index.html', 'utf8');
  assert.match(page, /<head>[^]*<meta name="google" content="notranslate">[^]*<\/head>/);   // Chrome's automatic translation asks only for this
  assert.match(page, /<html [^>]*translate="no"/);                                          // Google's translator, when somebody taps "Translate"
  assert.match(page, /<body [^>]*translate="no"/);                                          // Firefox starts at the body and does not look above it
});
test('index.html announces every part of the app, so that all of them load at the same time', () => {
  const parts = new Set(), follow = f => { if (parts.has(f)) return; parts.add(f); for (const [, next] of fs.readFileSync(`js/${f}`, 'utf8').matchAll(/^(?:import|export)\b[^'"]*from '\.\/([\w-]+\.js)'/gm)) follow(next); };
  follow('app.js');
  const announced = [...fs.readFileSync('index.html', 'utf8').matchAll(/<link rel="modulepreload" href="js\/([\w-]+\.js)">/g)].map(m => m[1]);
  assert.deepEqual(announced.sort(), [...parts].filter(f => f !== 'app.js').sort());
});
test('the music under the songs keeps the beat of make/sounds.py', () => {
  const read = f => fs.readFileSync(f, 'utf8'), [, beat, bars] = read('make/sounds.py').match(/^BEAT, BARS = ([\d.]+), (\d+)/m), [, half, loop] = read('js/sounds.js').match(/HALF_BAR = ([\d.]+), LOOP = ([\d.]+)/);
  assert.equal(+half, 2 * beat);
  assert.equal(+loop, +(4 * beat * bars).toFixed(3));
  for (const name of ['right', 'again', 'done', 'sticker', 'song']) assert.ok(fs.statSync(`sounds/${name}.mp3`).size > 5000, name);
  assert.ok(Math.abs(fs.statSync('sounds/song.mp3').size / 8000 - loop - .5) < .2, 'sounds/song.mp3 is older than make/sounds.py: run it again'); // 64 kbit/s
});
