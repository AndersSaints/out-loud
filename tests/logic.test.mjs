import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextReview, dueWords, streak, isCopy } from '../js/store.js';
import { sameText, heardWords, hideWord, shuffle } from '../js/text.js';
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
  for (const bad of [null, [], {}, { ...copy, level: 5 }, { ...copy, age: 'dog' }, { ...copy, steps: null }, { ...copy, words: { x: 'y' } }, { ...copy, words: { x: [1, null] } }, { ...copy, days: { 1: 1 } }, { ...copy, clips: { abc: 3 } }]) assert.ok(!isCopy(bad), JSON.stringify(bad));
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
