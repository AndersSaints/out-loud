// Turns the data of a unit into the screens of each step.
import { html, both, icon, audio, big, line, square, cover, face, wordPicture } from './ui.js';
import { rounds, others, alike, course, wordOf } from './course.js';
import { faces } from './clips.js';
import { hideWord, plain, shuffle } from './text.js';
import { state } from './store.js';
import { passage } from './read.js';

export const some = (list, n) => shuffle(list).slice(0, n);
export const size = t => plain(t).length;
const gap = t => html`${t.split('___').map((p, i) => html`${i ? html`<span class="gap"><span class="sr">blank</span></span>` : ''}${p}`)}`;
export const rows = t => t.split(/\s(?=[A-Z]: )/).map((l, i) => html`${i ? html`<br>` : ''}${gap(l)}`);

export const ask = {
  meaning: ['What does it mean?', 'O que significa?'],
  hear: ['Listen. Which one is it?', 'Ouça. Qual é?'],
  way: ['Listen. How is it said?', 'Ouça. De que jeito foi dito?'],
  missing: ['Listen. Which word is missing?', 'Ouça. Que palavra falta?'],
  build: ['Listen and put the words in order', 'Ouça e coloque as palavras em ordem'],
  type: ['Write what you hear', 'Escreva o que você ouve'],
  choose: ['Choose the right words', 'Escolha as palavras certas'],
  better: ['Which one is right?', 'Qual está certa?'],
  say: ['Listen, then say it', 'Ouça e fale'],
  match: ['Tap the pairs', 'Toque nos pares'],
};

// From B2 on a word has an English meaning too, and the new ones have the Portuguese of the example after it.
export const wordsOf = u => u.words.map(([en, pt, example, more, last], i) => ({ en, pt, example, key: `${u.id}/${i}`, audio: `${u.id}/w${i}`, exampleAudio: `${u.id}/x${i}`, ...(/^(b2|c)/.test(u.id) ? { note: more, examplePt: last } : { examplePt: more }) }));

export const br = pt => html`<span lang="pt-BR">${pt}</span>`;
export const meaning = (w, list) => ({ kind: 'choose', ask: ask.meaning, audio: w.audio, word: w.key, options: [w, ...others(w, shuffle(list), 2)].map(x => br(x.pt)), why: html`<b>${w.en}</b>: ${br(w.pt)}` });
export const spelling = (w, list) => ({ kind: 'choose', ask: ['How do you say it?', 'Como se diz?'], text: br(w.pt), word: w.key, options: [w, ...others(w, shuffle(list), 2)].map(x => x.en), after: w.audio });
export const dictation = w => ({ kind: 'type', ask: ask.type, audio: w.audio, text: br(w.pt), word: w.key, answer: w.en });

export function missing(w, list) {
  const parts = hideWord(w.en, w.example);
  if (!parts || hideWord(parts.word, `${parts.before} ${parts.after}`)) return null; // still there a second time: it would give the answer away
  const written = w.en.split('/').map(f => f.trim()).find(f => f.toLowerCase() === parts.word.toLowerCase());
  return { kind: 'choose', ask: ask.missing, audio: w.exampleAudio, word: w.key, text: html`${parts.before}<span class="gap"><span class="sr">blank</span></span>${parts.after}`, options: [written, ...others(w, shuffle(list), 2).map(x => x.en.split(' / ')[0])], why: html`${w.example}` };
}
export const inOrder = (answer, src, pt) => size(answer) > 2 && size(answer) < 10 && !/[A-Z]:|\//.test(answer) && { kind: 'build', ask: ask.build, audio: src, answer, pt };

function wordRound(u, n, index, who) {
  const [from, to] = rounds(u.words.length, index.first)[n - 1], all = wordsOf(u), mine = all.slice(from, to);
  const cards = mine.map(w => ({ kind: 'card', ...w, exampleWho: who[w.exampleAudio], ipa: index.words[+w.key.split('/')[1]][4] }));
  const half = Math.ceil(mine.length / 2), mixed = shuffle(mine), order = w => inOrder(w.example, w.exampleAudio, w.examplePt);
  // after its card, a sentence comes back in one exercise only, so every exercise takes other words
  const built = mixed.find(order), gaps = mixed.filter(w => w !== built && missing(w, all)).slice(0, Math.min(3, mine.length - 2)), said = mixed.find(w => w !== built && !gaps.includes(w));
  const typed = mixed.find(w => size(w.en) < 3 && !w.en.includes('/')), asked = part => some(part.filter(w => w !== typed), 2).map(w => meaning(w, mine));
  return [...cards.slice(0, half), ...asked(mine.slice(0, half)), ...cards.slice(half), ...asked(mine.slice(half)),
    { kind: 'match', ask: ask.match, pairs: mine.reduce((out, w) => (out.some(x => alike(x, w)) ? out : [...out, w]), []).map(w => [w.en, w.pt, w.audio]) },
    ...gaps.map(w => missing(w, all)), ...(built ? [order(built)] : []), ...(typed ? [dictation(typed)] : []),
    { kind: 'say', ask: ask.say, who: who[said.exampleAudio], text: said.example, pt: said.examplePt, audio: said.exampleAudio }];
}

export const quiz = (list, look) => list.map(([q, options, pt]) => ({ kind: 'choose', ask: [q, pt], options, look }));
export const table = (list, u, letter) => html`<div class="table">${list.map(([en, pt], i) => html`<div>${audio(`${u.id}/${letter}${i}`, `Listen: ${en}`)}<p lang="en">${en}</p>${pt && html`<p class="pt" lang="pt-BR">${pt}</p>`}</div>`)}</div>`;
export const drill = ([text, options], more) => ({ kind: 'choose', ask: ask.choose, text: rows(text), options, why: rows(text.replace(/___/g, options[0])), ...more });
export const trap = ([bad, good, why]) => ({ kind: 'choose', ask: ask.better, options: [good, bad], why: html`<span lang="pt-BR">${why}</span>` });
const lines = u => u.scene.lines.map((l, i) => [...l, `${u.id}/l${i}`]);

export function pairs(u, who, picks = u.sound.pairs.map(() => (Math.random() < 0.5 ? 0 : 1))) {
  const { labels } = u.sound;   // the same words said in two ways: the student names the way
  return u.sound.pairs.map((p, i) => {
    const pick = picks[i];
    return { kind: 'choose', ask: labels ? ask.way : ask.hear, audio: `${u.id}/p${i}${'ab'[pick]}`, text: labels ? p[0] : null, options: labels ?? p, right: pick, keep: true, who: who[`${u.id}/p${i}${'ab'[pick]}`],
      why: html`${(labels ?? p).map((t, j) => html`<button type="button" class="chip" data-play="${u.id}/p${i}${'ab'[j]}">${icon('sound')}${t}</button> `)}` };
  });
}

// All six pairs, then four of them again with the other word.
function bothWays(u, who) {
  const first = pairs(u, who);
  return [...first, ...shuffle(pairs(u, who, first.map(s => 1 - s.right))).slice(0, 4)];
}

const main = {
  scene: u => [{ kind: 'scene', ask: ['Listen first. You do not need every word.', 'Ouça primeiro. Você não precisa entender tudo.'], pic: cover(u.id), place: u.scene.place, placePt: u.scene.placePt, lines: lines(u) }, ...quiz(u.scene.quiz).map(q => ({ ...q, pic: cover(u.id) }))],
  pattern: u => [
    { kind: 'page', ask: [u.pattern.name], body: html`<p>${u.pattern.en}</p>${u.pattern.pt && html`<p class="pt note" lang="pt-BR">${u.pattern.pt}</p>`}${table(u.pattern.table, u, 't')}` },
    ...u.pattern.drills.slice(0, 5).map(d => drill(d)), ...shuffle(u.pattern.traps.map(trap)), ...u.pattern.drills.slice(5).map(d => drill(d)),
    ...some(u.pattern.table.map(([t, pt], i) => inOrder(t, `${u.id}/t${i}`, pt)).filter(Boolean), 2)],
  sound: (u, who) => [
    { kind: 'page', ask: [u.sound.name], body: html`<p>${u.sound.en}</p><p class="pt note" lang="pt-BR">${u.sound.pt}</p><h3>${both('Listen to the difference', 'Ouça a diferença')}</h3><div class="pairs">${u.sound.pairs.map((p, i) => html`<div>${p.map((t, j) => html`<button type="button" class="chip" data-play="${u.id}/p${i}${'ab'[j]}">${t}${u.sound.labels && html` <small>${u.sound.labels[j]}</small>`}</button>`)}</div>`)}</div>` },
    ...bothWays(u, who), ...u.sound.say.map((t, i) => ({ kind: 'say', ask: ask.say, who: who[`${u.id}/s${i}`], text: t, audio: `${u.id}/s${i}` }))],
  story: (u, who) => [{ kind: 'story', who: who[`${u.id}/r0`], title: u.story.title, text: u.story.text.map((p, i) => [...p, `${u.id}/r${i}`]) }, ...quiz(u.story.quiz)],
  shadow: u => {
    const l = lines(u);
    return [...l.map(([who, text, pt, src], i) => ({ kind: 'shadow', who: who.toLowerCase(), ask: [`${who}, line ${i + 1} of ${l.length}`, `Fala ${i + 1} de ${l.length}`], text, pt, audio: src, last: i === l.length - 1 })), { kind: 'role', lines: l }];
  },
  speak: (u, who) => {
    const age = state.age === 'teen' ? 'teen' : 'adult', t = u.speak[age], k = age[0], [me, ai, task] = u.speak.role;
    const prompt = `Let's practice English with a role-play. I am ${me}. You are ${ai}. My task: ${task}. I am a Brazilian student, level ${u.id.slice(0, 2).toUpperCase()}.${age === 'teen' ? ' I am a teenager, so keep every topic right for my age.' : ''} Start the conversation. Use short, natural sentences for my level and ask one question at a time. Do not translate. After about ten turns, stop and tell me: two things I said well, my three most important mistakes with the right version, and one word I should pronounce better.${u.id[0] === 'a' ? ' Write that last part in Portuguese.' : ''}`;
    return [
      { kind: 'page', ask: [t.task, t.pt], body: html`<p>${both('You will hear three questions. Answer aloud, in your own words.', 'Você vai ouvir três perguntas. Responda em voz alta, com suas palavras.')}</p><h3>${both('Useful for this talk', 'Útil para esta conversa')}</h3>${table(u.chunks, u, 'c')}` },
      ...t.ask.map((q, i) => ({ kind: 'question', who: who[`${u.id}/q${k}${i}`], ask: [`Question ${i + 1} of 3`, 'Responda em voz alta'], text: q, pt: t.askPt?.[i], audio: `${u.id}/q${k}${i}`, help: u.chunks.map(c => c[0]) })),
      { kind: 'page', ask: ['One good answer', 'Uma boa resposta'], body: html`<p class="listen">${face(who[`${u.id}/m${k}`])}${big(`${u.id}/m${k}`, 'Listen to the answer')}</p><p class="sentence" lang="en">${line(t.model, t.modelPt)}</p><p>${both('Now answer all three questions again, better than the first time.', 'Agora responda às três perguntas de novo, melhor que da primeira vez.')}</p>` },
      { kind: 'write', ask: u.write.slice(0, 2), model: u.write[2], pt: u.write[3] },
      { kind: 'chat', prompt, teen: age === 'teen' }];
  },
  check: (u, who) => {
    const w = shuffle(wordsOf(u)), p = u.pattern;
    return shuffle([...w.slice(0, 2).map(x => meaning(x, w)), ...w.slice(2).map(x => missing(x, w)).filter(Boolean).slice(0, 2), ...some(p.drills, 2).map(d => drill(d)),
      ...some(p.traps, 1).map(trap), ...some(pairs(u, who), 1), ...some(u.chunks.map(([t, pt], i) => inOrder(t, `${u.id}/c${i}`, pt)).filter(Boolean), 1),
      ...w.filter(x => size(x.en) === 1).slice(-1).map(dictation)]);
  },
};

export function screensFor(u, step, index) {
  const who = faces(u);
  if (u.id[0] === 'k') return kid(u, step, who);
  return step.startsWith('words') ? wordRound(u, +step.slice(5), index, who) : main[step](u, who);
}

// The kids path: pictures instead of translations.
const shown = (word, more = '') => square(wordPicture(word), more);
// The three pictures come from one lesson, where they were drawn to look different. The word itself stays hidden: the child has to hear it.
export const tap = (w, list) => {
  const lesson = x => x.key.split('/')[0], rest = list.filter(x => x.en !== w.en), own = rest.filter(x => lesson(x) === lesson(w));
  return { kind: 'choose', look: 'pics', ask: ['Listen and tap', 'Ouça e toque'], audio: w.audio, short: true, word: w.key, options: [w, ...others(w, shuffle(own.length > 1 ? own : rest), 2)].map(x => html`${shown(x.en)}<span class="sr">${x.en}</span>`), why: html`<b lang="en">${w.en}</b>` };
};
// An answer is a word that has a picture, or [text, word of the picture].
const answers = o => { const [text, word] = [o].flat(); return html`${shown(word ?? text)}<span lang="en">${text}</span>`; };

// Words of the lessons before: four from the last one, four from any other. Half of them are heard, half are read.
function remember(u) {
  const [last, ...rest] = course.units.filter(x => x.id[0] === 'k' && x.id < u.id).reverse(), wordsOf = x => x.words.map((_, i) => wordOf(`${x.id}/${i}`));
  const list = [...some(wordsOf(last), rest.length ? 4 : 8), ...some(rest.flatMap(wordsOf), 4)], lesson = w => wordsOf(course.units.find(x => x.id === w.key.split('/')[0]));
  return list.map((w, i) => (i % 2 && !/^k-(01|21)/.test(w.key)   // hello, name, went or was cannot be named from a picture
    ? { kind: 'choose', ask: ['Which word is it?', 'Que palavra é?'], pic: small(w), word: w.key, options: [w, ...others(w, shuffle(lesson(w)), 2)].map(x => x.en), after: w.audio } : tap(w, lesson(w))));
}
const small = w => html`<div class="shown">${shown(w.en)}<span class="sr" lang="pt-BR">${w.pt}</span></div>`;

function reading(u, words) {
  const r = u.read, text = html`<div lang="en">${passage({ title: r.title[0], titlePt: r.title[1], text: r.lines }, true)}</div>`, aloud = r.lines.findIndex(l => size(l[0]) === Math.max(...r.lines.map(x => size(x[0]))));
  return [...some(words, 3).map(w => ({ ...tap(w, words), ask: ['Read and tap', 'Leia e toque'], audio: null, text: html`<span class="word-big" lang="en">${w.en}</span>`, after: w.audio })),
    { kind: 'page', ask: ['First read it by yourself', 'Primeiro leia você, sem ajuda'], body: text },
    ...r.quiz.map(([q, pt, options], i) => ({ kind: 'choose', look: 'pics', ask: [q, pt], audio: `${u.id}/f${i}`, short: true, quiet: true, options: options.map(answers), back: text })),
    { kind: 'story', who: r.voice, name: { girl: 'Bia', boy: 'Lucas' }[r.voice], ask: ['Now listen and read along', 'Agora ouça e acompanhe'], text: r.lines.map(([en, pt], i) => [en, pt, `${u.id}/e${i}`]) },
    { kind: 'say', open: true, who: r.voice, ask: ['Read this line aloud', 'Leia esta linha em voz alta'], text: r.lines[aloud][0], pt: r.lines[aloud][1], audio: `${u.id}/e${aloud}` }];
}

// Letters that sound alike are never offered together.
const SOUNDS = ['ckqsxz', 'bp', 'dt', 'fv', 'gj', 'mn', 'lr', 'hwy'];
function letterGap(w) {
  const at = some([...w.en].map((c, i) => (/[bcdfgklmnprstv]/.test(c) ? i : -1)).filter(i => i >= 0), 1)[0], c = w.en[at], others = some([...'bdfgklmnprst'].filter(x => !SOUNDS.find(g => g.includes(c)).includes(x)), 2);
  return { kind: 'choose', look: 'letters', ask: ['Which letter is missing?', 'Que letra falta?'], pic: small(w), audio: w.audio, short: true, word: w.key, text: html`<span class="word-big" lang="en">${w.en.slice(0, at)}<span class="gap"><span class="sr">blank</span></span>${w.en.slice(at + 1)}</span>`, options: [c, ...others], why: html`<b lang="en">${w.en}</b>` };
}

function writing(u, words, lines) {
  const short = shuffle(words.filter(w => /^[a-z]{3,8}$/i.test(w.en))), older = +u.id.slice(2) > 16, last = some(u.talk, 1)[0];
  const sentences = shuffle([...u.phrases.map(([text, pt], i) => ({ text, pt, audio: `${u.id}/c${i}` })), ...lines]).filter(l => /^[^.!?:]+[.!?]$/.test(l.text) && inOrder(l.text)).slice(0, 2);
  return [...short.slice(0, 3).map(w => ({ kind: 'build', letters: true, ask: ['Listen and put the letters in order', 'Ouça e coloque as letras em ordem'], pic: small(w), audio: w.audio, short: true, word: w.key, answer: w.en, pt: w.pt })),
    ...short.slice(3).filter(w => older || /[bcdfgklmnprstv]/.test(w.en)).slice(0, 2).map(w => (older ? { kind: 'type', ask: ask.type, pic: small(w), audio: w.audio, short: true, word: w.key, answer: w.en, pt: w.pt } : letterGap(w))),
    ...sentences.map(l => inOrder(l.text, l.audio, l.pt)),
    ...(older ? [{ kind: 'write', ask: last.slice(0, 2), model: last[2] }] : [])];
}

// The story again: four pictures from its beginning to its end, then three from in between. Pictures that follow each other look too much alike.
function inTime(u, lines) {
  const start = u.story.scenes ?? lines.map((_, i) => i), gap = Math.floor((start.length - 1) / 3), at = i => lines[start[i]];   // start: the line where each picture begins
  return [[0, 1, 2, 3].map(i => i * gap), [0, 1, 2].map(i => i * gap + 1)].map(list => ({ kind: 'order', ask: ['Tap the pictures in the order of the story', 'Toque nas figuras na ordem da história'], pics: list.map(at).map(l => [l.pic, l.audio, l.text, l.pt]) }));
}

function kid(u, step, who) {
  const words = u.words.map(([en, pt, example], i) => ({ en, pt, example, key: `${u.id}/${i}`, audio: `${u.id}/w${i}`, exampleAudio: `${u.id}/x${i}` }));
  const lines = u.story.lines.map(([name, text, pt], i) => ({ name, text, pt, who: who[`${u.id}/l${i}`], audio: `${u.id}/l${i}`, ask: name === 'Story' ? ['Story', 'História'] : [name],
    pic: cover(`${u.id}/l${u.story.scenes ? u.story.scenes.findLastIndex(from => from <= i) : i}`) }));   // scenes: the line where each picture starts
  const mixed = shuffle(words), max = (w, i) => {
    const yes = Math.random() < 0.5, said = yes ? w : mixed[i + 5];   // his mistakes are five different words
    return { kind: 'choose', keep: true, look: 'yesno', who: 'max', ask: ['Is Max right?', 'O Max acertou?'], pic: html`<div class="shown">${shown(w.en)}<span class="sr" lang="pt-BR">${w.pt}</span></div>`, audio: said.audio.replace('/w', '/z'), short: true, word: w.key, options: [html`${icon('check')}${both('Yes', 'Sim')}`, html`${icon('close')}${both('No', 'Não')}`], right: yes ? 0 : 1, after: w.audio, why: html`<b lang="en">${w.en}</b>` };
  };
  const meet = half => [...half.flatMap((w, i) => [{ kind: 'card', ...w, exampleWho: who[w.exampleAudio], pic: shown(w.en) }, ...(i % 2 ? [tap(half[i - 1], half)] : [])]), ...shuffle(half.filter((w, i) => i % 2 || i === half.length - 1)).map(w => tap(w, words))];
  return {
    warm: () => remember(u),
    memory: () => [{ kind: 'memory', ask: ['Turn two cards. Find the picture and its word.', 'Vire duas cartas. Ache a figura e a palavra dela.'], pairs: mixed.slice(0, 6).map(w => [shown(w.en), w.en, w.audio]) }],
    order: () => inTime(u, lines),
    name: () => mixed.map(w => ({ kind: 'recall', ask: ['Say it in English', 'Diga em inglês'], pic: html`<div class="shown">${shown(w.en)}</div>`, cue: w.pt, who: who[w.audio], answer: w.en, audio: w.audio })),
    listen: () => u.riddles.map(([text, pt, answer], i) => {
      const w = words.find(x => x.en === answer);
      return { kind: 'choose', look: 'pics', ask: ['Listen. Which one is it?', 'Ouça. Qual é?'], who: who[`${u.id}/g${i}`], audio: `${u.id}/g${i}`, word: w.key, options: [w, ...others(w, shuffle(words), 2)].map(x => answers(x.en)), why: line(text, pt) };
    }),
    read: () => reading(u, words),
    write: () => writing(u, words, lines),
    act: () => lines.filter(l => l.name !== 'Story').map(l => ({ kind: 'act', ...l })),
    meet1: () => meet(words.slice(0, 5)),
    meet2: () => meet(words.slice(5)),
    game: () => [...mixed.slice(0, 5).map(max), { kind: 'match', look: 'pics', ask: ['Find the pairs', 'Ache os pares'], pairs: mixed.slice(5).map(w => [w.en, html`${shown(w.en)}<span class="sr">${w.pt}</span>`, w.audio]) }, ...mixed.slice(0, 3).map(w => tap(w, words))],
    story: () => [...lines.map(l => ({ kind: 'tale', ...l })),
      ...u.story.quiz.map(([q, pt, options], i) => ({ kind: 'choose', look: 'pics', ask: [q, pt], audio: `${u.id}/q${i}`, short: true, options: options.map(answers) }))],
    move: () => shuffle([0, 1, 2, 3, 4]).map(i => ({ kind: 'move', who: 'tico', ask: ['Tico says…', 'O Tico manda…'], pic: square(u.move[i][2] ? wordPicture(u.move[i][2]) : `${u.id}/m${i}`), text: u.move[i][0], pt: u.move[i][1], audio: `${u.id}/m${i}` })),
    sing: () => [{ kind: 'page', ask: ['Tap and listen', 'Toque e ouça'], body: html`<div class="sound-words">${u.sound.words.map((w, i) => { const [text, word] = [w].flat(); return html`<button type="button" class="tile" data-play="${u.id}/y${i}">${shown(word ?? text)}<span lang="en">${text}</span></button>`; })}</div><p class="note" lang="pt-BR">${u.sound.pt}</p>` },
      { kind: 'say', open: true, who: who[`${u.id}/y`], ask: ['Say it with me!', 'Fale comigo!'], text: u.sound.say, audio: `${u.id}/y` },
      { kind: 'chant', ask: ['Listen, then say it too!', 'Ouça e depois fale junto!'], pic: cover('page/songs'), lines: u.chant.map((l, i) => [l, `${u.id}/h${i}`]), pt: u.chantPt }],
    talk: () => [...u.phrases.map(([t, pt], i) => ({ kind: 'say', open: true, who: who[`${u.id}/c${i}`], ask: ['Say it with me!', 'Fale comigo!'], text: t, pt, audio: `${u.id}/c${i}` })),
      ...u.talk.map(([q, pt, model], i) => ({ kind: 'question', open: true, who: 'tico', ask: ['Tico asks', 'O Tico pergunta'], text: q, pt, audio: `${u.id}/t${i}`, model: { who: who[`${u.id}/a${i}`], text: model, audio: `${u.id}/a${i}` } }))],
  }[step]();
}
