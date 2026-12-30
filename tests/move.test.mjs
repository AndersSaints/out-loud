import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const script = fs.readFileSync(new URL('../js/address.js', import.meta.url), 'utf8'), OLD = 'https://anderssaints.github.io/out-loud/', NEW = 'https://learn.creativemindplay.com/';
const progress = { age: 'teen', help: false, sounds: true, level: 'a2', steps: { 'a1-01': { scene: 100, check: 90 }, 'a1-02': { scene: 80 } }, words: { 'a1-01/0': [3, 20800] }, days: { 20816: { step: 2 } }, clips: { abc: [0, 2] }, texts: { 'a1-01': { notes: ['café "1"'], text: 'It’s 100% ok & #1 \ud83d' } }, voiceOk: true };

// js/address.js in a browser that has just the parts it uses. says: the visitor's answer when the course asks.
function visit(href, { kept = null, referrer = '', says = false, standalone } = {}) {
  const { protocol, pathname, search, hash } = new URL(href), seen = { asked: 0 }, part = { classList: { add() {}, toggle() {} }, append() {} };
  const browser = { navigator: { standalone }, location: { href, protocol, pathname, search, hash, replace: to => { seen.to = to; } }, history: { replaceState: (a, b, to) => { seen.left = to; } }, localStorage: { getItem: () => JSON.stringify(kept) },
    document: { referrer, documentElement: part, head: part, getElementById: () => part }, confirm: () => { seen.asked++; return says; }, fetch: async () => ({}), addEventListener() {} };
  browser.window = browser;
  vm.runInNewContext(script, browser);
  return { ...seen, moved: browser.moved && JSON.parse(JSON.stringify(browser.moved)) };
}
// js/store.js in a browser that keeps some progress already, with what came from the old address. Gives back what is saved after that.
async function open(kept, moved, tapped, inApp) {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let saved = JSON.stringify(kept);
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => saved, setItem: (k, v) => { saved = v; } }, configurable: true });
  Object.assign(globalThis, { moved, tapped, inApp });
  try { await import(`../js/store.js?${Math.random()}`); return JSON.parse(saved); } finally {
    for (const k of ['moved', 'tapped', 'inApp', 'localStorage']) delete globalThis[k];
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
  }
}

test('the old address sends a student to the same lesson at the new one, with the progress', async () => {
  const { to } = visit(`${OLD}?app=android#/u/a1-02/sound`, { kept: progress });
  assert.ok(to.startsWith(`${NEW}?app=android#moved=`), to);
  const there = visit(to, { referrer: 'https://anderssaints.github.io/' });
  assert.deepEqual([there.asked, there.left, there.to], [0, '/?app=android#/u/a1-02/sound', undefined]);
  assert.deepEqual(await open(null, there.moved), { ...progress, voiceOk: false }, 'each address asks again before it sends a voice');
  const stranger = visit(visit(OLD).to, { referrer: 'https://anderssaints.github.io/' });
  assert.deepEqual([stranger.moved, stranger.left], [null, '/'], 'somebody who never started');
  assert.equal(visit(`${OLD}#/words`, { kept: progress, standalone: true }).to, undefined, 'an icon on an iPhone stays: its progress is kept apart');
});
test('what is already at the new address stays, the old progress fills the gaps, and the better score counts', async () => {
  const kept = { age: 'adult', help: true, sounds: false, level: null, steps: { 'a1-01': { scene: 60 }, 'b1-01': { scene: 70 } }, words: { 'a1-01/0': [1, 20820], 'b1-01/4': [1, 20820] }, days: { 20819: { step: 1 } }, clips: { abc: [] }, texts: { 'a1-01': { notes: ['', ''], text: '' }, 'b1-01': { notes: [], text: 'New.' } }, voiceOk: true };
  const both = { age: 'adult', help: true, sounds: false, level: 'a2', steps: { 'a1-01': { scene: 100, check: 90 }, 'a1-02': { scene: 80 }, 'b1-01': { scene: 70 } }, words: { 'a1-01/0': [1, 20820], 'b1-01/4': [1, 20820] }, days: { 20816: { step: 2 }, 20819: { step: 1 } }, clips: progress.clips, texts: { ...progress.texts, 'b1-01': { notes: [], text: 'New.' } }, voiceOk: true };
  assert.deepEqual(await open(kept, progress), both);
  assert.deepEqual(await open(both, progress), both, 'the old link opened once more changes nothing');
  assert.equal((await open(null, { ...progress, age: null }, 'kid')).age, 'kid', 'a choice on the first screen counts');
  assert.equal((await open(null, { ...progress, age: 'kid' }, null, true)).age, 'kid', 'the app has no Kids course, but it shares the progress with the browser of the phone, which has one');
});
test('a link with progress from somebody else asks first, and a damaged one does no harm', async () => {
  const link = `${NEW}#moved=${encodeURIComponent(JSON.stringify([progress, '#moved=again']))}`;
  for (const referrer of ['', 'https://anderssaints.github.io.example.com/', 'android-app://com.creativemindplay.easytolearn/']) assert.deepEqual([visit(link, { referrer }).asked, visit(link, { referrer }).moved], [1, null], referrer);
  const yes = visit(link, { says: true });
  assert.deepEqual([yes.moved, yes.left], [progress, '/'], 'and leaves no such link in the address');
  for (const cut of [link.slice(0, -40), `${NEW}#moved=`, `${NEW}#moved=5`, `${NEW}#moved=%`]) assert.deepEqual([visit(cut).moved, visit(cut).left], [undefined, '/'], cut);
  const kept = { ...progress, level: null, steps: {}, words: {}, texts: {} };   // room for the bad parts
  for (const bad of [undefined, 5, {}, { ...progress, steps: 5 }, { ...progress, days: null }, { ...progress, words: { 'a1-01/0': [-5, 0] } }, { ...progress, level: ['a1'] }, { ...progress, steps: { 'a1-01': { check: {} } } }, { ...progress, texts: { 'a1-01': { notes: [{}], text: '' } } }]) assert.deepEqual(await open(kept, bad), kept, JSON.stringify(bad)?.slice(0, 200));
  const gaps = { ...progress, steps: { 'a1-01': { scene: null } }, texts: { 'a1-01': { notes: [null, 'x'], text: '' } }, voiceOk: false };
  assert.deepEqual(await open(null, gaps), gaps, 'empty places are normal: somebody wrote only the second note');
});
