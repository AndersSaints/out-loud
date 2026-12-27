// Opens every step of every unit the way the app does and checks that a student could really use it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url), here = p => fs.existsSync(new URL(p, root));
globalThis.fetch = async p => { const f = new URL(p, root); return { ok: fs.existsSync(f), json: async () => JSON.parse(fs.readFileSync(f, 'utf8')) }; };
const { openCourse, load, stepsOf, levelOf, wordOf, levels, testSteps } = await import('../js/course.js');
const { tap, spelling } = await import('../js/screens.js');
const { screensFor, testScreens } = await import('../js/skills.js');
const { clips, faces } = await import('../js/clips.js');
const { plain, typed } = await import('../js/text.js');
const course = await openCourse(), recorded = here('audio/tape.mp3');
const tests = levels(false).map(l => `${l.id}-test`), files = [...course.units.map(u => u.id), ...tests];   // every lesson file with recordings
const step3 = 'Do step 3 of "Change a lesson" in README.md.';
const text = v => String(v).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const missing = new Set();   // pictures
const open = async (u, step, i = course.units.indexOf(u)) => screensFor(await load(u.id), step, u, ['warm1', 'again'].includes(step) && await load(course.units[i - 1].id));

function check(s, at) {
  assert.ok(s, `${at}: empty screen`);
  if (s.ask) assert.ok(s.ask[0], `${at}: no question`);
  if (s.kind === 'choose') {
    const o = s.options.map(String);
    assert.ok(o.length >= 2 && o.every(Boolean), `${at}: options missing in "${text(s.text ?? s.ask[0])}"`);
    assert.equal(new Set(o).size, o.length, `${at}: two equal options: ${o.map(text)}`);
    assert.ok((s.right ?? 0) < o.length, `${at}: right answer missing`);
  }
  if (s.kind === 'build') assert.ok((s.letters ? s.answer : s.answer.split(/\s+/)).length > 2, `${at}: nothing to build in "${s.answer}"`);
  if (s.kind === 'match' || s.kind === 'memory') for (const side of [0, 1]) assert.equal(new Set(s.pairs.map(p => String(p[side]))).size, s.pairs.length, `${at}: two equal tiles: ${s.pairs.map(p => text(p[side]))}`);
  if (s.kind === 'order') assert.ok(s.pics.length > 2 && new Set(s.pics.map(p => String(p[0]))).size === s.pics.length && s.pics.every(p => p[1] && p[2] && p[3]), `${at}: pictures of the story`);
  if (s.kind === 'type') assert.ok(plain(s.answer).join(' ') === s.answer.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[-.,!?]/g, ' ').replace(/\s+/g, ' ').trim(), `${at}: cannot be typed: ${s.answer}`);
  if (s.kind === 'fix') {
    assert.equal(typed(s.given, s.answers, s.given), null, `${at}: nothing to correct in "${s.given}"`);
    for (const a of s.answers) assert.equal(typed(a, s.answers, s.given), 'right', `${at}: "${a}" is not accepted`);
  }
  if (s.kind === 'recall') assert.ok(s.cue && s.answer && s.audio && s.who, `${at}: ${s.answer}`);
  if (s.kind === 'judge') assert.ok(s.points.length >= 5 && s.points.every(p => p[0] && p[1]), at);
  if (s.kind === 'dialog' || s.kind === 'live') assert.ok(s.turns.length === (s.end ? 8 : 9) && s.turns.every((t, i) => (t.line || (!i && !s.end)) && t.cue[0] && t.mine) && (!s.end || s.end[0]) && s.me !== s.who, at);
  for (const [src] of JSON.stringify(s).matchAll(/img\/[\w/-]+\.webp/g)) here(src) || missing.add(src);
}

test('every step of every unit can be played', async () => {
  let n = 0;
  const made = new Set((await Promise.all(course.units.map(async u => clips(await load(u.id)).map(c => `${u.id}/${c[0]}`)))).flat());   // a warm-up plays words of other units
  for (const u of course.units) {
    const data = await load(u.id), files = new Set(clips(data).map(c => `${u.id}/${c[0]}`));
    assert.equal(files.size, clips(data).length, `${u.id}: two recordings with one name`);
    for (let round = 0; round < 10; round++) for (const s of stepsOf(u)) {   // ten times: the screens are shuffled
      const at = `${u.id} ${s.id}`, screens = await open(u, s.id);
      assert.ok(screens.length >= ({ echo: 8, dictation: 6, again: 4, order: 2, name: 10 }[s.id.replace(/\d$/, '')] ?? 1), `${at}: only ${screens.length} screens`);
      for (const screen of screens) {
        n++;
        check(screen, at);
        for (const [src] of JSON.stringify(screen).matchAll(/(?<!u\/)(?:[abc]\d|k)-\d\d\/[a-z]+\d*[ab]?/g)) assert.ok(made.has(src), `${at}: no recording is made for ${src}`);
      }
    }
    if (recorded) for (const f of files) assert.ok(here(`audio/${f}.mp3`), `audio/${f}.mp3 is missing. ${step3}`);
    for (const src of [u.id, ...Object.values(faces(data)).filter(Boolean).map(who => `face/${who}`)]) here(`img/${src}.webp`) || missing.add(`img/${src}.webp`);
    assert.ok(levelOf(u.id), `${u.id}: no level`);
  }
  console.log(`${n} screens checked`);
  assert.ok(!missing.size, `${missing.size} pictures are missing:\n${[...missing].sort().join('\n')}`);
});

test('the final test of every level asks about all four skills and all twelve units', async () => {
  for (const id of tests) {
    const level = id.slice(0, 2), made = new Set(clips(await load(id)).map(c => `${id}/${c[0]}`)), steps = testSteps(level);
    assert.deepEqual(steps.map(s => s.id), ['listening', 'reading', 'words', 'writing', 'speaking']);
    for (let round = 0; round < 10; round++) for (const s of steps) {
      const screens = await testScreens(level, s.id), kinds = k => screens.filter(x => k.includes(x.kind)).length;
      for (const x of screens) {
        check(x, `${id} ${s.id}`);
        assert.ok(x.once, `${id} ${s.id}: a question comes back`);
        for (const [src] of JSON.stringify(x).matchAll(/[abc]\d-test\/[a-z]+\d*[ab]?/g)) assert.ok(made.has(src), `${id} ${s.id}: no recording is made for ${src}`);
      }
      assert.ok({ listening: kinds('hear') === 2 && kinds('choose') === 16 && kinds('type') === 12, reading: kinds('read') === 1 && kinds('choose') === 18, writing: kinds(['plan', 'compose', 'mirror', 'judge']) === 4,
        words: new Set(screens.map(x => x.unit).filter(Boolean)).size === 12 && kinds('fix') === 12 && screens.length === 48, speaking: kinds('live') === 2 && kinds('quick') === 8 && kinds('timed') === 1 && kinds('judge') === 1 }[s.id], `${id} ${s.id}: ${screens.map(x => x.kind)}`);
    }
    if (recorded) for (const f of made) assert.ok(here(`audio/${f}.mp3`), `audio/${f}.mp3 is missing. ${step3}`);
  }
});

// The same sentence in three exercises of one step is boring: a card shows it once, one exercise may use it.
test('no step uses one sentence in more than two screens, or one word in more than three', async () => {
  for (const u of course.units) {
    for (let round = 0; round < 10; round++) for (const s of stepsOf(u).filter(s => !/^(listen|read|write|talk\d|fluency|book)/.test(s.id))) {   // these work with one text all the way
      const seen = {};
      for (const x of await open(u, s.id)) {
        const about = x.kind === 'card' ? [x.audio, x.exampleAudio] : x.pairs ? x.pairs.map(p => p[2]) : [x.audio?.replace('/z', '/w'), x.after];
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
  for (const id of files.filter(id => /^(k|a|b1)/.test(id))) {
    const { book, ...rest } = JSON.parse(fs.readFileSync(new URL(`data/${id}.json`, root), 'utf8'));   // the book has no Portuguese from B1 on
    assert.doesNotMatch(JSON.stringify(rest), /[:[,]""|\bnull\b/, id);
    if (book && id[0] === 'a') assert.doesNotMatch(JSON.stringify(book), /[:[,]""/, `${id}: book`);
  }
});

test('review never shows one answer twice', () => {
  for (const u of course.units) {
    const words = [0, 0].flatMap(() => u.words.map((_, i) => wordOf(`${u.id}/${i}`)));   // the album and the next lesson both bring the same words
    for (const w of words.slice(0, u.words.length)) {
      const o = (w.kid ? tap(w, words) : spelling(w, words)).options.map(text);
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

test('every recording says the text of the lesson', async () => {
  const log = JSON.parse(fs.readFileSync(new URL('make/recorded.json', root), 'utf8')), old = [];
  for (const id of files) for (const [file, words] of clips(await load(id))) {
    const said = log[`${id}/${file}`]?.[2];
    if (said !== words) old.push(`audio/${id}/${file}.mp3 says "${said ?? ''}", the lesson says "${words}".`);
  }
  assert.ok(!old.length, `${old.join('\n')}\n${step3}`);
});

// The voices belong to people: nobody says "Thanks, Leo" with the voice of Leo.
test('nobody talks to himself', async () => {
  const names = { nina: 'Nina', leo: 'Leo', grace: 'Grace', arthur: 'Arthur', clara: 'Clara', maya: 'Maya', sam: 'Sam', walter: 'Walter', priya: 'Priya', george: 'George', kate: 'Kate', tico: 'Tico', max: 'Max', girl: 'Bia', boy: 'Lucas', rosa: 'Rosa' };
  const fine = ['c1-02/l3'], sign = /like Tico\b|Cold Max|([Ll]ove,|from|Ask for) Bia\b|Max and his friends/;   // Leo repeats what somebody said about him; "Fly like Tico!", a snowman, and the name under a letter or a poster
  for (const id of files) for (const [file, words, voice] of clips(await load(id)).filter(c => !/^[lc][ab]/.test(c[0]))) {   // in the conversations the author chose who speaks
    const name = names[voice], at = `${id}/${file}`;
    if (name && words.includes(name) && !fine.includes(at) && !sign.test(words)) assert.match(words, new RegExp(`(I'm|I am|name is|name's|[Ii]t's|[Tt]his is|me,) ${name}\\b`), `${at}: ${name} says "${words}"`);
  }
});

// When the student changes roles, Nina or Leo says the lines that were written for the student.
test('a partner who says another name is introduced with it', async () => {
  for (const id of files.filter(f => !f.endsWith('test'))) for (const [n, c] of ((await load(id)).conversations ?? []).entries()) {
    const said = c.turns.map(t => t[3].match(/(?:I'm|[Mm]y name is|[Tt]his is|[Ii]t's) ([A-Z][a-z]+)\b(?!')/)?.[1]).find(x => x && !/^(Brazilian)$/.test(x));
    if (said) assert.equal(c.as, said, `${id}, conversation ${n + 1}: write "as":"${said}" below its "name".`);
  }
});

test('the pictures are drawings, never emoji', () => {
  for (const dir of ['data', 'js', '.']) for (const f of fs.readdirSync(new URL(`${dir}/`, root)).filter(f => /\.(json|js|css|html|webmanifest)$/.test(f))) {
    const found = fs.readFileSync(new URL(`${dir}/${f}`, root), 'utf8').match(/(?![©®™])\p{Extended_Pictographic}/gu);
    assert.equal(found, null, `${dir}/${f}: ${found}`);
  }
});

// Word list, review and titles come from data/course.json.
test('data/course.json is up to date', () => {
  const read = p => fs.readFileSync(new URL(p, root), 'utf8'), names = Object.fromEntries(read('make/titles.txt').split('\n').filter(l => l.includes('|')).map(l => l.split(' | ')).map(([id, ...name]) => [id, name]));
  for (const c of course.units) {
    const u = JSON.parse(read(`data/${c.id}.json`)), pair = w => w.slice(0, 2);
    assert.deepEqual([c.title, c.pt, c.words.map(pair), c.can, c.pattern, c.sound, c.parents, c.first, c.more?.read, c.more?.listen], [...names[c.id], u.words.map(pair), u.can, u.pattern?.name, c.id[0] === 'k' ? u.sound.say : u.sound.name, u.parents, u.first, u.reading?.title, u.listening?.map(l => l.title)], `${c.id}: do step 2 of "Change a lesson" in README.md.`);
  }
});
