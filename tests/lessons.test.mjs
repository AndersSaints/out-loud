// Opens every step of every unit the way the app does and checks that a student could really use it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url), here = p => fs.existsSync(new URL(p, root));
globalThis.fetch = async p => { const f = new URL(p, root); return { ok: fs.existsSync(f), json: async () => JSON.parse(fs.readFileSync(f, 'utf8')) }; };
const { openCourse, load, stepsOf, levelOf, wordOf } = await import('../js/course.js');
const { screensFor, tap, spelling } = await import('../js/screens.js');
const { clips } = await import('../js/clips.js');
const { plain } = await import('../js/text.js');
const course = await openCourse(), recorded = here('audio/tape.mp3'), drawn = here('img/icon.webp');
const text = v => String(v).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function check(s, at) {
  assert.ok(s, `${at}: empty screen`);
  if (s.ask) assert.ok(s.ask[0], `${at}: no question`);
  if (s.kind === 'choose') {
    const o = s.options.map(String);
    assert.ok(o.length >= 2 && o.every(Boolean), `${at}: options missing in "${text(s.text ?? s.ask[0])}"`);
    assert.equal(new Set(o).size, o.length, `${at}: two equal options: ${o.map(text)}`);
    assert.ok((s.right ?? 0) < o.length, `${at}: right answer missing`);
  }
  if (s.kind === 'build') assert.ok(s.answer.split(/\s+/).length > 2, `${at}: nothing to build in "${s.answer}"`);
  if (s.kind === 'match') for (const side of [0, 1]) assert.equal(new Set(s.pairs.map(p => String(p[side]))).size, s.pairs.length, `${at}: two equal tiles: ${s.pairs.map(p => text(p[side]))}`);
  if (s.kind === 'type') assert.ok(plain(s.answer).join(' ') === s.answer.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[-.,!?]/g, ' ').replace(/\s+/g, ' ').trim(), `${at}: cannot be typed: ${s.answer}`);
  for (const v of [s.pic, ...(s.options ?? [])]) assert.ok(!/@\w/.test(text(v ?? '')), `${at}: picture without a drawing: ${text(v)}`);
}

test('every step of every unit can be played', async () => {
  let n = 0;
  for (const u of course.units) {
    const data = await load(u.id), files = new Set(clips(data).map(c => `${u.id}/${c[0]}`));
    assert.equal(files.size, clips(data).length, `${u.id}: two recordings with one name`);
    for (let round = 0; round < 10; round++) for (const s of stepsOf(u)) for (const screen of screensFor(data, s.id, u)) {   // ten times: the screens are shuffled
      n++;
      check(screen, `${u.id} ${s.id}`);
      for (const [src] of JSON.stringify(screen).matchAll(/(?<!u\/)(?:[abc]\d|k)-\d\d\/[a-z]+\d*[ab]?/g)) assert.ok(files.has(src), `${u.id} ${s.id}: no recording is made for ${src}`);
    }
    if (recorded) for (const f of files) assert.ok(here(`audio/${f}.mp3`), `recording missing: ${f}`);
    if (drawn) assert.ok(here(`img/${u.id}.webp`), `picture missing: ${u.id}`);
    assert.ok(levelOf(u.id), `${u.id}: no level`);
  }
  console.log(`${n} screens checked`);
});

// The same sentence in three exercises of one step is boring: a card shows it once, one exercise may use it.
test('no step uses one sentence in more than two screens, or one word in more than three', async () => {
  for (const u of course.units) {
    const data = await load(u.id);
    for (let round = 0; round < 10; round++) for (const s of stepsOf(u)) {
      const seen = {};
      for (const x of screensFor(data, s.id, u)) {
        const about = x.kind === 'card' ? [x.audio, x.exampleAudio] : x.kind === 'match' ? x.pairs.map(p => p[2]) : [x.audio?.replace('/z', '/w'), x.after];
        for (const a of new Set(about.filter(Boolean))) seen[a] = (seen[a] ?? 0) + 1;
      }
      for (const [a, n] of Object.entries(seen)) assert.ok(n <= (/\/[wp]\d+[ab]?$/.test(a) ? 3 : 2), `${u.id} ${s.id}: ${a} comes ${n} times`);
    }
  }
});

test('the level test has five questions a level with one right answer', async () => {
  const all = await load('placement');
  assert.deepEqual(Object.keys(all), ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']);
  for (const [l, list] of Object.entries(all)) {
    assert.equal(list.length, 5, `${l}: ${list.length} questions`);
    for (const [q, o, src] of list) {
      assert.equal(new Set(o).size, 3, q);
      if (recorded && src) assert.ok(here(`audio/${src}.mp3`), src);
    }
  }
});

// From B2 on the course is in English only, so there the Portuguese may be missing.
test('no text is empty up to B1 and in the kids lessons', () => {
  for (const u of course.units.filter(u => /^(k|a|b1)/.test(u.id))) assert.doesNotMatch(fs.readFileSync(new URL(`data/${u.id}.json`, root), 'utf8'), /:\s*""|[[,]\s*""|\bnull\b/, u.id);
});

test('review never shows one answer twice', () => {
  for (const u of course.units) {
    const words = [0, 0].flatMap(() => u.words.map((_, i) => wordOf(`${u.id}/${i}`)));   // the album and the next lesson both bring the same words
    for (const w of words.slice(0, u.words.length)) {
      const o = (w.pic ? tap(w, words) : spelling(w, words)).options.map(text);
      assert.equal(new Set(o).size, o.length, `${w.key}: ${o}`);
    }
  }
});

test('every video has five pieces inside its length', async () => {
  const list = await load('videos');
  assert.equal(new Set(list.map(v => v.id)).size, list.length);
  for (const v of list) {
    assert.match(v.id, /^[\w-]{11}$/);
    assert.equal(v.clips.length, 5, v.title);
    if (/^(k|a|b1)/.test(v.level)) assert.ok(v.talk.every(q => q.length === 2), `${v.title}: a question without Portuguese`);
    for (const c of v.clips) assert.ok(c.from >= 0 && c.to > c.from && c.to <= v.seconds, `${v.title}: ${c.from}-${c.to}`);
  }
});
