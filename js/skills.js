// The screens of the longer units: listening, reading, writing, conversations, more grammar and speaking from memory.
import { html, both, audio, line, face } from './ui.js';
import { screensFor as first, ask, some, size, br, wordsOf, missing, meaning, spelling, dictation, inOrder, quiz, table, drill, trap } from './screens.js';
import { rounds, stepsOf, unitsOf, load } from './course.js';
import { faces, partnerOf } from './clips.js';
import { hideWord, shuffle } from './text.js';
import { passage } from './read.js';

const GRAMMAR = ['Choose, then say the sentence aloud', 'Escolha e depois diga a frase em voz alta'];
const wordTable = (list, id, letter) => html`<div class="table words">${list.map(([en, pt, note], i) => html`<div>${audio(`${id}/${letter}${i}`, `Listen: ${en}`)}<p lang="en">${en}</p><p class="pt" lang="pt-BR">${pt}</p>${note && html`<p lang="en">${note}</p>`}</div>`)}</div>`;
const NEED = html`<h3>${both('Words that help you', 'Palavras que ajudam')}</h3>`;
const fixes = c => c.items.map(([given, answers]) => ({ kind: 'fix', ask: c.do, given, answers, start: '' }));

// Two questions about the topic and the student's own life, with a model answer to open afterwards.
const talkAbout = (list = [], src, who) => list.map(([text, pt, answer, answerPt], i) => ({ kind: 'question', ask: [`Your turn: question ${i + 1} of ${list.length}`, 'Agora você: responda em voz alta'], who: who[`${src}${i}a`], audio: `${src}${i}a`, text, pt, model: { who: who[`${src}${i}b`], text: answer, pt: answerPt, audio: `${src}${i}b` } }));

// A test has no words before the text and no exercises after it.
function listen(u, n, who) {
  const l = u.listening[n], ab = 'ab'[n], id = `${u.id}/`, cast = Object.entries(l.people), src = i => `${id}l${ab}${i}`;
  const lines = l.lines.map(([name, text, pt], i) => [name, text, pt, src(i)]);
  const caught = l.catch.map(([i, words]) => {
    const p = hideWord(words, l.lines[i][1]);
    return { kind: 'type', ask: ['Write the words that are missing', 'Escreva as palavras que faltam'], who: l.people[l.lines[i][0]], audio: src(i), text: html`${p.before}${words.split(/\s+/).map((_, k) => html`${k ? ' ' : ''}<span class="gap"><span class="sr">blank</span></span>`)}${p.after}`, answer: words, pt: l.lines[i][2] };
  });
  return [
    { kind: 'page', ask: [l.title], body: html`<p>${both(...l.intro)}</p><div class="cast">${cast.map(([name, voice]) => html`<figure>${face(voice)}<figcaption>${name}</figcaption></figure>`)}</div>${l.before && html`${NEED}${wordTable(l.before, u.id, `v${ab}`)}`}` },
    { kind: 'hear', ask: ['Listen without reading', 'Ouça sem ler'], cast, find: l.gist.map(q => [q[0], q[2]]), lines },
    ...quiz(l.gist),
    ...l.detail.map(([q, options, pt, from, to]) => ({ kind: 'choose', ask: [q, pt], audio: lines.slice(from, to + 1).map(x => x[3]).join(' '), options })),
    ...caught,
    ...(l.fast ? [{ kind: 'fast', ask: ['How it really sounds', 'Como soa de verdade'], rows: l.fast.map(([i, ...row]) => [...row, src(i)]) }] : []),
    ...(l.fast ?? []).map(([i]) => ({ kind: 'say', ask: ask.say, who: l.people[l.lines[i][0]], text: l.lines[i][1], pt: l.lines[i][2], audio: src(i) })),
    { kind: 'transcript', ask: ['Now listen and read', 'Agora ouça e leia'], cast, lines },
    ...talkAbout(l.talk, `${id}n${ab}`, who),
  ];
}

function grammar(u, n, who) {
  const g = u.grammar[n], ab = 'ab'[n], more = d => drill(d, { ask: GRAMMAR });
  return [
    { kind: 'page', ask: [g.name], body: html`<p>${g.en}</p><p class="pt note" lang="pt-BR">${g.pt}</p>${table(g.table, u, `t${ab}`)}` },
    ...g.drills.slice(0, 6).map(more), ...shuffle(g.traps.map(trap)), ...g.drills.slice(6).map(more), ...g.change.flatMap(fixes),
    ...g.oral.items.map(([cue, answer, pt], i) => ({ kind: 'recall', ask: g.oral.do, cue, cueAudio: `${u.id}/d${ab}${i}a`, cueWho: who[`${u.id}/d${ab}${i}a`], answer, pt, audio: `${u.id}/d${ab}${i}b`, who: who[`${u.id}/d${ab}${i}b`] })),
  ];
}

const marked = (text, word) => { const p = hideWord(word, text); return p ? html`${p.before}<mark>${p.word}</mark>${p.after}` : text; };
const TRUTH = [['true', both('True', 'Verdadeiro')], ['false', both('False', 'Falso')], ['not said', both('The text does not say', 'O texto não diz')]];

function read(u, who) {
  const r = u.reading, id = `${u.id}/`, back = html`<div lang="en">${passage(r)}</div>`, small = /^a/.test(u.id), text = r.text.map(([p, pt], i) => [p, pt, `${id}ra${i}`]);
  const aloud = [...r.text.keys()].sort((a, b) => Math.abs(size(r.text[a][0]) - 40) - Math.abs(size(r.text[b][0]) - 40))[0];   // a paragraph one can read in one go
  return [
    ...(r.before ? [{ kind: 'page', ask: [r.title], body: html`<p>${both('First look at these words. Then read the text once, without stopping.', 'Primeiro veja estas palavras. Depois leia o texto uma vez, sem parar.')}</p>${NEED}${wordTable(r.before, u.id, 'vr')}` }] : []),
    { kind: 'read', level: u.id.slice(0, 2), ask: ['Read it without stopping', 'Leia sem parar'], text: r },
    ...quiz(r.gist).map(q => ({ ...q, back })), ...quiz(r.detail).map(q => ({ ...q, back })),
    ...r.truth.map(([text, pt, answer, why]) => ({ kind: 'choose', keep: true, ask: ['True, false, or not in the text?', 'Verdadeiro, falso ou o texto não diz?'], text: line(text, pt), options: TRUTH.map(t => t[1]), right: TRUTH.findIndex(t => t[0] === answer), why: html`<span lang="${/^(b2|c)/.test(u.id) ? 'en' : 'pt-BR'}">${why}</span>`, back })),
    ...r.guess.map(([word, i, options]) => ({ kind: 'choose', ask: [`What does "${word}" mean here?`, 'O que significa aqui?'], text: marked(r.text[i][0], word), options: small ? options.map(br) : options })),
    ...(r.talk ? [{ kind: 'story', who: r.voice, ask: ['Now listen and read along', 'Agora ouça e acompanhe'], text },
      { kind: 'say', ask: ['Read this part aloud, like the voice', 'Leia esta parte em voz alta, como a gravação'], who: r.voice, text: r.text[aloud][2] ?? r.text[aloud][0], pt: r.text[aloud][1], audio: text[aloud][2], seconds: 60 }] : []),
    ...talkAbout(r.talk, `${id}nr`, who),
  ];
}

const fixing = w => [...w.correct.map(([given, answers, why]) => ({ kind: 'fix', ask: ['There is one mistake. Correct it.', 'Há um erro. Corrija.'], given, start: given, answers, why })), ...w.change.flatMap(fixes)];
function ownText(u) {
  const w = u.writing, unit = u.id, task = w.task;
  return [
    { kind: 'plan', ask: ['Plan your text', 'Planeje seu texto'], unit, task, questions: w.plan },
    { kind: 'compose', ask: ['Write your text', 'Escreva seu texto'], unit, task, length: w.length, use: w.use, check: w.check },
    { kind: 'mirror', ask: ['Compare', 'Compare'], unit, task, sample: w.sample, pt: w.samplePt },
  ];
}

function write(u) {
  const w = u.writing;
  return [
    { kind: 'page', ask: w.title, body: html`<p>${both(...w.situation)}</p><ol class="parts">${w.model.map(([en, pt, text], i) => html`<li>${audio(`${u.id}/wa${i}`, 'Listen to this part')}<div><small>${both(en, pt)}</small><p lang="en">${text}</p></div></li>`)}</ol>${w.modelPt && html`<details class="help"><summary>${both('The text in Portuguese', 'O texto em português')}</summary><p lang="pt-BR">${w.modelPt}</p></details>`}` },
    { kind: 'page', ask: ['Phrases you can use', 'Frases prontas para usar'], body: html`<dl class="phrases">${w.phrases.map(([en, pt]) => html`<div><dt lang="en">${en}</dt><dd lang="pt-BR">${pt}</dd></div>`)}</dl>` },
    { kind: 'match', ask: ask.match, pairs: some(w.phrases, 5).map(([en, pt]) => [en, pt]) },
    ...fixing(w), ...ownText(u),
  ];
}

function talk(u, n) {
  const c = u.conversations[n], ab = 'ab'[n], id = `${u.id}/`, me = partnerOf(u, n);
  const s = { who: c.partner, me, name: c.name, place: c.place, goal: c.goal, end: [...c.end, `${id}c${ab}${c.turns.length}`], turns: c.turns.map(([text, pt, cue, mine, myPt], i) => ({ line: text, pt, cue, mine, myPt, src: `${id}c${ab}${i}`, mySrc: `${id}e${ab}${i}` })) };
  return [{ kind: 'dialog', ask: c.title, ...s }, { kind: 'live', ask: ['Again, in real time', 'De novo, em tempo real'], pace: { a: 1, b: .7, c: .55 }[u.id[0]], ...s }];
}

// Two days later the student speaks the partner's part, and the other person has the lines the student had.
function swap(u, n) {
  const c = u.conversations[n], ab = 'ab'[n], id = `${u.id}/`, other = partnerOf(u, n), name = other[0].toUpperCase() + other.slice(1);
  return [{ kind: 'dialog', ask: c.title, who: other, me: c.partner, name,
    place: ['You know this conversation. Today you speak the other part.', 'Você já conhece esta conversa. Hoje você faz o outro papel.'], goal: c.as ? [`Today ${name} is ${c.as}. Your part: ${c.name}`, `Hoje ${name} é ${c.as}. Seu papel: ${c.name}`] : [`You talk with ${name}. Your part: ${c.name}`, `Você conversa com ${name}. Seu papel: ${c.name}`],
    turns: [...c.turns, c.end].map(([mine, myPt], i) => ({ ...(i && { line: c.turns[i - 1][3], pt: c.turns[i - 1][4], src: `${id}e${ab}${i - 1}` }), cue: [c.swap ? c.swap[i] : html`Say in English: <span lang="pt-BR">“${myPt}”</span>`, ''], mine, myPt, mySrc: `${id}c${ab}${i}` })) }];
}

// Eight lines of a listening text, in their order, spoken together with the voices. Very short lines stay out, and long ones where there are enough others.
function echo(u, n) {
  const l = u.listening[n], all = l.lines.map(([name, text, pt], i) => ({ name, text, pt, audio: `${u.id}/l${'ab'[n]}${i}` })).filter(x => size(x.text) > 3);
  const most = Math.max(16, all.map(x => size(x.text)).sort((a, b) => a - b)[7] ?? 99), good = all.filter(x => size(x.text) <= most), from = Math.floor(Math.random() * Math.max(1, good.length - 7));
  return good.slice(from, from + 8).map((x, i, all) => ({ kind: 'shadow', who: l.people[x.name], ask: [`${x.name}, line ${i + 1} of ${all.length}`, `Fala ${i + 1} de ${all.length}`], text: x.text, pt: x.pt, audio: x.audio, last: i === all.length - 1 }));
}

// The reading text in the student's own words, then a look at what was left out.
function retell(u) {
  const r = u.reading;
  return [
    { kind: 'timed', seconds: { a: 45, b: 60, c: 90 }[u.id[0]], ask: ['Tell somebody about this text', 'Conte este texto para alguém'], topic: [r.title, r.titlePt], points: [...r.gist.map(q => [q[0], q[2]]), ['What do you remember best?', 'Do que você se lembra melhor?'], ['What do you think about it?', 'O que você acha disso?']], useful: r.before, help: ['Words from the text', 'Palavras do texto'] },
    { kind: 'page', ask: ['Read it again. What did you leave out?', 'Leia de novo. O que ficou de fora?'], body: html`<div lang="en">${passage(r, true)}</div>` },
  ];
}

// Whole sentences by ear. No big numbers and no names: nobody can hear how they are written.
const UNHEARD = /\d|[^.!?] (?!I\b)[A-Z]|[:/]|percent|dollar|hundred|thousand|million|Ms\.|Davi|Stonehenge|Worcestershire|cafuné|bom apetite/;
const dictate = (words, who) => some(words.filter(w => size(w.example) > 4 && size(w.example) < 12 && !UNHEARD.test(w.example)), 6)
  .map(w => ({ kind: 'fix', ask: ['Write the sentence you hear', 'Escreva a frase que você ouviu'], who: who[w.exampleAudio], audio: w.exampleAudio, given: '', answers: [w.example], why: w.examplePt }));

const SECONDS = { a: 10, b: 12, c: 16 };
const quickly = (i, all) => [`Quick question ${i + 1} of ${all.length}`, 'Responda rápido, em voz alta'];
function fluency(u, who) {
  const f = u.fluency, id = `${u.id}/`, t = f.talk;
  return [
    ...f.questions.map(([text, pt, model, modelPt], i) => ({ kind: 'quick', ask: quickly(i, f.questions), who: who[`${id}fa${i}`], audio: `${id}fa${i}`, text, pt, seconds: SECONDS[u.id[0]], modelWho: who[`${id}fb${i}`], model, modelPt, modelAudio: `${id}fb${i}` })),
    ...[60, 45, 30].map((seconds, i) => ({ kind: 'timed', seconds, topic: t.topic, points: t.points, useful: t.useful, ask: [['Talk about it for one minute', 'Fale por um minuto'], ['The same in 45 seconds', 'O mesmo em 45 segundos'], ['And now in 30 seconds', 'E agora em 30 segundos']][i] })),
    { kind: 'story', ask: ['One way to tell it', 'Um jeito de contar'], who: who[`${id}fm`], text: [[t.model, t.modelPt, `${id}fm`]] },
  ];
}

function book(u) {
  const b = u.book, id = `${u.id}/`, back = html`<div lang="en" class="passage">${b.text.map(([p]) => html`<p>${p}</p>`)}</div>`;
  return [
    { kind: 'page', ask: [b.book], body: html`<p>${both(...b.sofar)}</p>${NEED}${wordTable(b.words, u.id, 'vk')}` },
    { kind: 'story', who: b.voice, title: b.chapter, text: b.text.map(([p, pt], i) => [p, pt, `${id}ba${i}`]) },
    ...quiz(b.quiz).map(q => ({ ...q, back })),
    { kind: 'question', ask: ['What do you think?', 'O que você acha?'], who: b.voice, audio: `${id}bn`, text: b.next[0], pt: b.next[1] },
  ];
}

// The words of the lessons before this one, the newest first.
function learnedBefore(u, index, lesson) {
  const r = rounds(u.words.length, index.first), all = wordsOf(u);
  return stepsOf(index).filter(s => s.lesson < lesson && s.id.startsWith('words')).reverse().flatMap(s => all.slice(...r[s.id.slice(5) - 1]));
}
const pointsBefore = (u, lesson) => [u.pattern, ...(u.grammar ?? [])].slice(0, lesson > 5 ? 3 : lesson > 2 ? 2 : 1);

// Eight quick things from the lessons before.
function warm(u, index, lesson, before) {
  const from = lesson > 1 ? u : before, words = lesson > 1 ? learnedBefore(u, index, lesson) : wordsOf(before), points = pointsBefore(from, lesson > 1 ? lesson : 6);
  const mixed = [...shuffle(words.slice(0, 12)), ...shuffle(words.slice(12))], used = new Set(), take = (n, ok, make) => mixed.filter(w => !used.has(w) && ok(w)).slice(0, n).map(w => { used.add(w); return make(w); });
  return shuffle([
    ...take(2, () => true, w => spelling(w, words)), ...take(1, () => true, w => meaning(w, words)), ...take(2, w => missing(w, words), w => missing(w, words)),
    ...take(1, w => inOrder(w.example, w.exampleAudio, w.examplePt), w => inOrder(w.example, w.exampleAudio, w.examplePt)), ...take(1, w => size(w.en) < 3 && !w.en.includes('/'), dictation),
    ...some(points.at(-1).drills, 1).map(d => drill(d)), ...some(points[Math.floor(Math.random() * points.length)].traps, 1).map(trap)]);
}

// Portuguese first: say it in English, then hear whether it was right.
const fromPortuguese = list => list.map(([answer, pt, src, who]) => ({ kind: 'recall', ask: ['Say it in English', 'Diga em inglês'], cue: pt, answer, audio: src, who }));
function say(u, index, n, who) {
  if (n === 1) return fromPortuguese(u.chunks.map(([en, pt], i) => [en, pt, `${u.id}/c${i}`, who[`${u.id}/c${i}`]]));
  const words = learnedBefore(u, index, n === 2 ? 3 : 6).filter(w => w.examplePt && size(w.example) < 11), part = n === 2 ? words : words.filter(w => +w.key.split('/')[1] >= index.first);
  return fromPortuguese(some(part.length > 7 ? part : words, 10).map(w => [w.example, w.examplePt, w.exampleAudio, who[w.exampleAudio]]));
}

// The final check of a longer unit asks about all six lessons.
function check(u, index, who) {
  const words = shuffle(wordsOf(u).slice(index.first)), l = listen(u, Math.random() < .5 ? 0 : 1, who).filter(s => s.kind === 'type');
  return shuffle([...first(u, 'check', index).slice(0, 7), ...words.slice(0, 2).map(w => spelling(w, words)), ...words.slice(2).filter(w => missing(w, words)).slice(0, 2).map(w => missing(w, words)),
    ...u.grammar.flatMap(g => some(g.drills, 2).map(d => drill(d))), ...some(l, 1)]);
}

export function screensFor(u, step, index, before) {
  const [, name, digit] = step.match(/^(\D+)(\d*)$/), n = digit - 1, who = faces(u);
  if (!index.more) return first(u, step, index);
  switch (name) {
    case 'warm': return warm(u, index, +digit, before);
    case 'say': return say(u, index, +digit, who);
    case 'listen': return listen(u, n, who);
    case 'grammar': return grammar(u, n - 1, who);
    case 'read': return read(u, who);
    case 'write': return write(u);
    case 'talk': return talk(u, n);
    case 'swap': return swap(u, n);
    case 'echo': return echo(u, n);
    case 'retell': return retell(u);
    case 'dictation': return dictate(learnedBefore(u, index, 3), who);
    case 'again': return some(fluency(before, faces(before)).filter(s => s.kind === 'quick'), 4).map((s, i, all) => ({ ...s, ask: quickly(i, all) }));
    case 'fluency': return fluency(u, who);
    case 'book': return book(u);
    case 'check': return check(u, index, who);
    default: return first(u, step, index);
  }
}

// The test at the end of a level: the same exercises with new texts, without help and without a second try.
const SPOKEN = [
  ['I understood the questions the first time.', 'Entendi as perguntas de primeira.'], ['I answered without long silences.', 'Respondi sem longos silêncios.'],
  ['I got what I needed in the first conversation.', 'Consegui o que eu precisava na primeira conversa.'], ['I said more than yes or no.', 'Falei mais do que sim ou não.'],
  ['I talked for the whole minute.', 'Falei o minuto inteiro.'], ['Somebody who speaks no Portuguese would understand me.', 'Quem não fala português me entenderia.'],
];

// Two words and one sentence from every unit of the level.
function fromUnit(u) {
  const all = wordsOf(u), old = some(all.slice(0, u.first), 1)[0], late = shuffle(all.slice(u.first)), short = late.find(w => size(w.en) < 3 && !w.en.includes('/'));
  return [spelling(old, all), short ? dictation(short) : spelling(late[0], all), drill(some([u.pattern, ...u.grammar].flatMap(g => g.drills), 1)[0])].map(s => ({ ...s, unit: u.id }));
}

export async function testScreens(level, part) {
  const u = await load(`${level}-test`), who = faces(u), judge = (ask, points) => ({ kind: 'judge', ask, points });
  const screens = await {
    listening: () => [...listen(u, 0, who), ...listen(u, 1, who)],
    reading: () => read(u, who),
    words: async () => shuffle([...fixing(u.writing), ...(await Promise.all(unitsOf(level).map(x => load(x.id)))).flatMap(fromUnit)]),
    writing: () => [...ownText(u), judge(['Now judge your text', 'Agora avalie o seu texto'], u.writing.check)],
    speaking: () => [...[0, 1].map(n => ({ ...talk(u, n)[1], ask: u.conversations[n].title })), ...fluency(u, who).filter(s => s.kind !== 'timed' || s.seconds === 60), judge(['How did it go?', 'Como foi?'], SPOKEN)],
  }[part]();
  return screens.map(s => ({ ...s, once: true }));
}
