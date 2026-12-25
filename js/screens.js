// Turns the data of a unit into the screens of each step.
import { html, both, audio, hidden, pic } from './ui.js';
import { rounds, others, alike } from './course.js';
import { hideWord, plain, shuffle } from './text.js';
import { state } from './store.js';

const some = (list, n) => shuffle(list).slice(0, n);
const size = t => plain(t).length;
const gap = t => html`${t.split('___').map((p, i) => html`${i ? html`<span class="gap"><span class="sr">blank</span></span>` : ''}${p}`)}`;
export const rows = t => t.split(/\s(?=[A-Z]: )/).map((l, i) => html`${i ? html`<br>` : ''}${gap(l)}`);

const ask = {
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

const wordsOf = u => u.words.map(([en, pt, example, more], i) => ({ en, pt, example, key: `${u.id}/${i}`, audio: `${u.id}/w${i}`, exampleAudio: `${u.id}/x${i}`, ...(/^(b2|c)/.test(u.id) ? { note: more } : { examplePt: more }) }));

const br = pt => html`<span lang="pt-BR">${pt}</span>`;
export const meaning = (w, list) => ({ kind: 'choose', ask: ask.meaning, audio: w.audio, word: w.key, options: [w, ...others(w, shuffle(list), 2)].map(x => br(x.pt)), why: html`<b>${w.en}</b>: ${br(w.pt)}` });
export const spelling = (w, list) => ({ kind: 'choose', ask: ['How do you say it?', 'Como se diz?'], text: br(w.pt), word: w.key, options: [w, ...others(w, shuffle(list), 2)].map(x => x.en), after: w.audio });
export const dictation = w => ({ kind: 'type', ask: ask.type, audio: w.audio, text: br(w.pt), word: w.key, answer: w.en });

function missing(w, list) {
  const parts = hideWord(w.en, w.example);
  if (!parts || hideWord(parts.word, `${parts.before} ${parts.after}`)) return null; // still there a second time: it would give the answer away
  const written = w.en.split('/').map(f => f.trim()).find(f => f.toLowerCase() === parts.word.toLowerCase());
  return { kind: 'choose', ask: ask.missing, audio: w.exampleAudio, word: w.key, text: html`${parts.before}<span class="gap"><span class="sr">blank</span></span>${parts.after}`, options: [written, ...others(w, shuffle(list), 2).map(x => x.en.split(' / ')[0])], why: html`${w.example}` };
}
const inOrder = (answer, src, pt) => size(answer) > 2 && size(answer) < 10 && !/[A-Z]:|\//.test(answer) && { kind: 'build', ask: ask.build, audio: src, answer, pt };

function wordRound(u, n, index) {
  const [from, to] = rounds(u.words.length)[n - 1], all = wordsOf(u), mine = all.slice(from, to);
  const cards = mine.map(w => ({ kind: 'card', ...w, rank: index.words[+w.key.split('/')[1]][2], ipa: index.words[+w.key.split('/')[1]][4] }));
  const half = Math.ceil(mine.length / 2), mixed = shuffle(mine), order = w => inOrder(w.example, w.exampleAudio, w.examplePt);
  // after its card, a sentence comes back in one exercise only, so every exercise takes other words
  const built = mixed.find(order), gaps = mixed.filter(w => w !== built && missing(w, all)).slice(0, 3), said = mixed.find(w => w !== built && !gaps.includes(w));
  const typed = mixed.find(w => size(w.en) < 3 && !w.en.includes('/')), asked = part => some(part.filter(w => w !== typed), 2).map(w => meaning(w, mine));
  return [...cards.slice(0, half), ...asked(mine.slice(0, half)), ...cards.slice(half), ...asked(mine.slice(half)),
    { kind: 'match', ask: ask.match, pairs: mine.reduce((out, w) => (out.some(x => alike(x, w)) ? out : [...out, w]), []).map(w => [w.en, w.pt, w.audio]) },
    ...gaps.map(w => missing(w, all)), ...(built ? [order(built)] : []), ...(typed ? [dictation(typed)] : []),
    { kind: 'say', ask: ask.say, text: said.example, pt: said.examplePt, audio: said.exampleAudio }];
}

const quiz = (list, look) => list.map(([q, options, pt]) => ({ kind: 'choose', ask: [q, pt], options, look }));
const table = (list, u, letter) => html`<div class="table">${list.map(([en, pt], i) => html`<div>${audio(`${u.id}/${letter}${i}`, `Listen: ${en}`)}<p lang="en">${en}</p>${pt && html`<p class="pt" lang="pt-BR">${pt}</p>`}</div>`)}</div>`;
const drill = ([text, options], more) => ({ kind: 'choose', ask: ask.choose, text: rows(text), options, why: rows(text.replace(/___/g, options[0])), ...more });
const trap = ([bad, good, why]) => ({ kind: 'choose', ask: ask.better, options: [good, bad], why: html`<span lang="pt-BR">${why}</span>` });
const lines = u => u.scene.lines.map((l, i) => [...l, `${u.id}/l${i}`]);

function pairs(u, picks = u.sound.pairs.map(() => (Math.random() < 0.5 ? 0 : 1))) {
  const { labels } = u.sound;   // the same words said in two ways: the student names the way
  return u.sound.pairs.map((p, i) => {
    const pick = picks[i];
    return { kind: 'choose', ask: labels ? ask.way : ask.hear, audio: `${u.id}/p${i}${'ab'[pick]}`, text: labels ? p[0] : null, options: labels ?? p, right: pick, keep: true,
      why: html`${(labels ?? p).map((t, j) => html`<button type="button" class="chip" data-play="${u.id}/p${i}${'ab'[j]}">${t}</button> `)}` };
  });
}

// All six pairs, then four of them again with the other word.
function bothWays(u) {
  const first = pairs(u);
  return [...first, ...shuffle(pairs(u, first.map(s => 1 - s.right))).slice(0, 4)];
}

const main = {
  scene: u => [{ kind: 'scene', ask: ['Listen first. You do not need every word.', 'Ouça primeiro. Você não precisa entender tudo.'], place: u.scene.place, placePt: u.scene.placePt, lines: lines(u) }, ...quiz(u.scene.quiz)],
  pattern: u => [
    { kind: 'page', ask: [u.pattern.name], body: html`<p>${u.pattern.en}</p>${u.pattern.pt && html`<p class="pt note" lang="pt-BR">${u.pattern.pt}</p>`}${table(u.pattern.table, u, 't')}` },
    ...u.pattern.drills.slice(0, 5).map(d => drill(d)), ...shuffle(u.pattern.traps.map(trap)), ...u.pattern.drills.slice(5).map(d => drill(d)),
    ...some(u.pattern.table.map(([t, pt], i) => inOrder(t, `${u.id}/t${i}`, pt)).filter(Boolean), 2)],
  sound: u => [
    { kind: 'page', ask: [u.sound.name], body: html`<p>${u.sound.en}</p><p class="pt note" lang="pt-BR">${u.sound.pt}</p><h3>${both('Listen to the difference', 'Ouça a diferença')}</h3><div class="pairs">${u.sound.pairs.map((p, i) => html`<div>${p.map((t, j) => html`<button type="button" class="chip" data-play="${u.id}/p${i}${'ab'[j]}">${t}${u.sound.labels && html` <small>${u.sound.labels[j]}</small>`}</button>`)}</div>`)}</div>` },
    ...bothWays(u), ...u.sound.say.map((t, i) => ({ kind: 'say', ask: ask.say, text: t, audio: `${u.id}/s${i}` }))],
  story: u => [{ kind: 'story', title: u.story.title, text: u.story.text.map((p, i) => [...p, `${u.id}/r${i}`]) }, ...quiz(u.story.quiz)],
  shadow: u => {
    const l = lines(u);
    return [...l.map(([who, text, pt, src], i) => ({ kind: 'shadow', who: who.toLowerCase(), ask: [`${who}, line ${i + 1} of ${l.length}`], text, pt, audio: src, last: i === l.length - 1 })), { kind: 'role', lines: l }];
  },
  speak: u => {
    const who = state.age === 'teen' ? 'teen' : 'adult', t = u.speak[who], k = who[0], [me, ai, task] = u.speak.role;
    const prompt = `Let's practice English with a role-play. I am ${me}. You are ${ai}. My task: ${task}. I am a Brazilian student, level ${u.id.slice(0, 2).toUpperCase()}.${who === 'teen' ? ' I am a teenager, so keep every topic right for my age.' : ''} Start the conversation. Use short, natural sentences for my level and ask one question at a time. Do not translate. After about ten turns, stop and tell me: two things I said well, my three most important mistakes with the right version, and one word I should pronounce better.${u.id[0] === 'a' ? ' Write that last part in Portuguese.' : ''}`;
    return [
      { kind: 'page', ask: [t.task, t.pt], body: html`<p>${both('You will hear three questions. Answer aloud, in your own words.', 'Você vai ouvir três perguntas. Responda em voz alta, com suas palavras.')}</p><h3>${both('Useful for this talk', 'Útil para esta conversa')}</h3>${table(u.chunks, u, 'c')}` },
      ...t.ask.map((q, i) => ({ kind: 'question', ask: [`Question ${i + 1} of 3`, 'Responda em voz alta'], text: q, pt: t.askPt?.[i], audio: `${u.id}/q${k}${i}`, help: u.chunks.map(c => c[0]) })),
      { kind: 'page', ask: ['One good answer', 'Uma boa resposta'], body: html`<p class="listen">${audio(`${u.id}/m${k}`, 'Listen to the answer', 'big')}</p><p class="sentence">${t.model}${hidden(t.modelPt)}</p><p>${both('Now answer all three questions again, better than the first time.', 'Agora responda às três perguntas de novo, melhor que da primeira vez.')}</p>` },
      { kind: 'write', ask: u.write.slice(0, 2), model: u.write[2], pt: u.write[3] },
      { kind: 'chat', prompt, teen: who === 'teen' }];
  },
  check: u => {
    const w = shuffle(wordsOf(u)), p = u.pattern;
    return shuffle([...w.slice(0, 2).map(x => meaning(x, w)), ...w.slice(2).map(x => missing(x, w)).filter(Boolean).slice(0, 2), ...some(p.drills, 2).map(d => drill(d)),
      ...some(p.traps, 1).map(trap), ...some(pairs(u), 1), ...some(u.chunks.map(([t, pt], i) => inOrder(t, `${u.id}/c${i}`, pt)).filter(Boolean), 1),
      ...w.filter(x => size(x.en) === 1).slice(-1).map(dictation)]);
  },
};

export function screensFor(u, step, index) {
  if (u.id[0] === 'k') return kid(u, step);
  return step.startsWith('words') ? wordRound(u, +step.slice(5), index) : main[step](u);
}

// The kids path: pictures instead of translations.
// Options of the same sort: a drawing of "big" is not shown next to an elephant, which is big too.
export const tap = (w, list) => {
  const rest = [...new Map(list.map(x => [x.pic, x])).values()].filter(x => x.pic !== w.pic), alike = rest.filter(x => x.pic[0] === '@' === (w.pic[0] === '@'));
  return { kind: 'choose', look: 'pics', ask: ['Listen and tap', 'Ouça e toque'], audio: w.audio, short: true, word: w.key, options: [w, ...some(alike.length > 1 ? alike : rest, 2)].map(x => html`${pic(x.pic)}<span class="sr">${x.en}</span>`), why: html`<b>${w.en}</b>` };
};
function kid(u, step) {
  const words = u.words.map(([en, p, pt, example], i) => ({ en, pic: p, pt, example, key: `${u.id}/${i}`, audio: `${u.id}/w${i}`, exampleAudio: `${u.id}/x${i}` }));
  const mixed = shuffle(words), max = (w, i) => {
    const yes = Math.random() < 0.5, said = yes ? w : mixed[i + 5];   // his mistakes are five different words
    return { kind: 'choose', keep: true, look: 'pics', face: 'max', ask: ['Is Max right?', 'O Max acertou?'], pic: html`${pic(w.pic)}${w.pic[0] === '@' && html`<span class="sr" lang="pt-BR">${w.pt}</span>`}`, audio: said.audio.replace('/w', '/z'), short: true, word: w.key, options: [html`${pic('✅')}<span>Yes</span>`, html`${pic('❌')}<span>No</span>`], right: yes ? 0 : 1, after: w.audio, why: html`<b>${w.en}</b>` };
  };
  const meet = half => [...half.flatMap((w, i) => [{ kind: 'card', ...w, pic: pic(w.pic) }, ...(i % 2 ? [tap(half[i - 1], half)] : [])]), ...shuffle(half.filter((w, i) => i % 2 || i === half.length - 1)).map(w => tap(w, words))];
  const story = u.story.lines.map(([who, en, pt, p], i) => ({ kind: 'move', face: { Tico: 'tico', Max: 'max' }[who], ask: [who], pic: pic(p), text: en, pt, audio: `${u.id}/l${i}`, label: ['Next', 'Continuar'] }));
  return {
    meet1: () => meet(words.slice(0, 5)),
    meet2: () => meet(words.slice(5)),
    game: () => [...mixed.slice(0, 5).map(max), { kind: 'match', look: 'pics', ask: ['Find the pairs', 'Ache os pares'], pairs: mixed.slice(5).map(w => [w.en, html`${pic(w.pic)}<span class="sr" lang="pt-BR">${w.pt}</span>`, w.audio]) }, ...mixed.slice(0, 3).map(w => tap(w, words))],
    story: () => [...story, ...u.story.quiz.map(([q, pt, options], i) => ({ kind: 'choose', look: 'pics', ask: [q, pt], audio: `${u.id}/q${i}`, short: true, options: options.map(o => html`${pic(o)}${o[0] === '@' && html`<span class="sr">${o.slice(1)}</span>`}`) }))],
    move: () => shuffle([0, 1, 2, 3, 4]).flatMap((i, n) => [{ kind: 'move', face: 'tico', ask: ['Tico says…', 'O Tico manda…'], pic: pic(u.move[i][2]), text: u.move[i][0], pt: u.move[i][1], audio: `${u.id}/m${i}` }]),
    sing: () => [{ kind: 'page', ask: ['Sound', 'Som'], body: html`<p class="pt note" lang="pt-BR">${u.sound.pt}</p><div class="sound-words">${u.sound.words.map(([w, p], i) => html`<button type="button" class="tile" data-play="${u.id}/y${i}">${pic(p)}${w}</button>`)}</div>` },
      { kind: 'say', ask: ['Say it with me!', 'Fale comigo!'], text: u.sound.say, audio: `${u.id}/y` },
      { kind: 'chant', ask: ['Listen, then say it too!', 'Ouça e depois fale junto!'], lines: u.chant.map((l, i) => [l, `${u.id}/h${i}`]), pt: u.chantPt }],
    talk: () => [...u.phrases.map(([t, pt], i) => ({ kind: 'say', ask: ['Say it with me!', 'Fale comigo!'], text: t, pt, audio: `${u.id}/c${i}` })),
      ...u.talk.map(([q, pt, model], i) => ({ kind: 'question', face: 'tico', ask: ['Tico asks', 'O Tico pergunta'], text: q, pt, audio: `${u.id}/t${i}`, help: [html`${audio(`${u.id}/a${i}`, 'Listen to the answer')} ${model}`] }))],
  }[step]();
}
