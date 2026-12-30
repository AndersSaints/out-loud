// The pages around the lessons.
import { html, node, both, icon, cover, square, wordPicture, homeScreen, GO_ON } from './ui.js';
import { state, save, loadCopy, dueWords, habit, today as day, answerWord, finishStep, PASS } from './store.js';
import { course, isKid, levels, unitsOf, levelOf, unitById, stepsOf, finished, nextStep, stepOk, nextUnit, wordOf, own, speechKnown, load, ahead, rounds, lessonsOf, practised, testSteps, testName, testReady, SKILLS } from './course.js';
import { player } from './lesson.js';
import { meaning, spelling, dictation, tap } from './screens.js';
import { screensFor } from './skills.js';
import { shuffle } from './text.js';

const number = u => Number(u.id.split('-')[1]);
const place = u => `${levelOf(u.id).name}, ${u.id[0] === 'k' ? 'lesson' : 'unit'} ${number(u)}`;
const done = (u, s) => state.steps[u.id]?.[s.id];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const learnedIn = u => u.words.filter((_, i) => state.words[`${u.id}/${i}`]).length;

// The picture of a unit, with a green check once the unit is finished.
const sticker = (u, more = '') => html`<span class="sticker ${more}">${cover(u.id)}${finished(u) && html`<span class="won">${icon('check')}<span class="sr">Done.</span></span>`}</span>`;

export const loadButton = (label, look = 'btn plain') => html`<label class="${look}">${label}<input type="file" name="copy" accept="application/json,.json" class="sr"></label>`;

// The first screen is part of index.html, so that new students see it before the app has loaded.
const first = document.querySelector('.welcome');
if (homeScreen()) first?.firstElementChild.append(node(homeScreen()));   // a phone may keep an older index.html for some minutes

export function welcome() {
  const news = first.querySelector('[role=status]'), copy = first.querySelector('[name=copy]');
  first.querySelector('.again').hidden = news.hidden = !!state.age;
  news.textContent = '';
  const go = to => { location.hash = to; dispatchEvent(new Event('hashchange')); }; // the address may be the right one already
  first.onclick = e => {
    const b = e.target.closest('[data-age]');
    if (!b) return;
    state.age = b.dataset.age;
    save();
    go(state.age === 'kid' || state.level ? '#/' : '#/start');
  };
  first.onchange = async () => {
    const [file] = copy.files;
    copy.value = '';   // so that the same file can be chosen again
    const ok = await loadCopy(file);
    if (ok && state.age) return go('#/');
    news.innerHTML = ok ? both('Your progress is back.', 'Seu progresso voltou.') : both('This file is not a copy of your progress.', 'Este arquivo não é uma cópia do seu progresso.');
    news.scrollIntoView({ block: 'nearest' });   // it is below the buttons, a small phone hides it
  };
  if (copy.files.length) first.onchange();   // chosen before the app was here
  return first;
}

export function start() {
  const choice = (href, level, body) => html`<a class="option" href="${href}" ${level && html`data-level="${level}"`}><span class="label">${body}</span>${icon('next')}</a>`;
  const page = node(html`<section class="narrow page"><h1>${both('Where do you want to start?', 'Por onde você quer começar?')}</h1>
    <div class="options">${choice('#/', 'a1', both('From zero', 'Do zero: nunca estudei ou esqueci tudo'))}${choice('#/test', null, both('Find my level', 'Fazer um teste curto e descobrir meu nível'))}</div>
    <h2>${both('Or choose a level', 'Ou escolha um nível')}</h2>
    <div class="options levels">${levels(false).map(l => choice('#/', l.id, both(l.name, l.does[1])))}</div></section>`);
  page.onclick = e => {
    const l = e.target.closest('[data-level]')?.dataset.level;
    if (l) { state.level = l; save(); }
  };
  return page;
}

const SIGN = { listening: 'sound', reading: 'album', writing: 'pen', speaking: 'mic', words: 'blocks' };
export const row = (href, ok, text, end, more = '', skill) => html`<li class="${ok ? 'done' : ''} ${more}"><a href="${href}"><span class="tick">${ok ? html`${icon('check')}<span class="sr">Done.</span>` : skill && html`${icon(SIGN[skill])}<span class="sr">${SKILLS[skill][0]}.</span>`}</span><span>${text}</span><small>${end}</small></a></li>`;
const time = min => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min` : ''}`);
const lessonNow = (u, s) => s && lessonsOf(u)[s.lesson - 1];
const named = (u, n) => (u.id[0] === 'k' ? [`Part ${n}`, `Parte ${n}`] : [`Lesson ${n}`, `Lição ${n}`]);

function routine(u, s) {
  const d = state.days[day()] ?? {}, due = dueWords(state.words).filter(own).length, l = lessonNow(u, s), ok = l ? d.lesson : d.step || d.talk;
  const test = !isKid() && levels(false).find(l => unitsOf(l.id).every(finished) && testSteps(l.id).some(x => state.steps[`${l.id}-test`]?.[x.id] == null)), [name, namePt] = testName(test?.id ?? '');
  const rows = [
    [due || d.review, d.review ? 'Review words' : `Review ${plural(Math.min(due, 20), 'word')}`, 'Revisar palavras', '#/review', 3, d.review],
    l ? [true, `${ok ? `One more ${u.more ? 'lesson' : 'part'}` : named(u, l.n)[0]}: ${l.en}`, l.pt, `#/u/${u.id}/${s.id}`, l.left, ok]
      : [true, ok ? "Today's lesson step" : 'Choose a unit', ok ? 'A etapa de hoje' : 'Escolha uma unidade', '#/course', 1, ok],
    [test, name, namePt, `#/final/${test?.id}`, test && testSteps(test.id).reduce((n, x) => n + (state.steps[`${test.id}-test`]?.[x.id] == null ? x.min : 0), 0)],
    [true, 'Shadow one video', 'Repetir um vídeo', '#/videos', 5, d.video],
    [!isKid(), 'Talk with an AI for five minutes', 'Conversar com uma IA', `#/u/${u.id}/speak`, 5, d.talk],
  ];
  return html`<ol class="routine panel">${rows.filter(r => r[0]).map(([, en, pt, href, min, done]) => row(href, done, both(en, pt), `${min} min`))}</ol>`;
}

// How long each skill was practised, as bars that can be compared.
function skills() {
  const sum = practised(), most = Math.max(...Object.values(sum));
  return most > 0 && html`<section class="four"><h2>${both('Your four skills', 'Suas quatro habilidades')}</h2><dl class="panel skills">${Object.entries(SKILLS).map(([k, name]) => html`<div><dt>${icon(SIGN[k])}${both(...name)}</dt><dd><span class="track" aria-hidden="true"><i style="width:${(100 * sum[k]) / most}%"></i></span><small>${time(sum[k])}</small></dd></div>`)}</dl></section>`;
}

export function home() {
  const u = nextUnit(); ahead(u.id);
  const s = nextStep(u), l = lessonNow(u, s), known = Object.keys(state.words).filter(own).length, { total, now, longest, away } = habit(state.days), share = speechKnown(), begun = state.steps[u.id];
  return node(html`<div>
    <section class="next" data-level="${levelOf(u.id).id}"><div class="wrap">
      ${sticker(u)}
      <div>${away >= 7 && html`<p class="hello">${both('Welcome back!', 'Que bom que você voltou!')}</p>`}<h1 lang="en">${u.title}</h1><p class="pt" lang="pt-BR">${u.pt}</p><p>${place(u)}${l && html`, ${named(u, l.n)[0].toLowerCase()} of ${lessonsOf(u).length}: <span class="keep">${l.left} minutes left</span>`}</p>
        <p class="go"><a class="btn light" href="#/u/${u.id}${s ? `/${s.id}` : ''}">${icon('play')}${s ? both(begun ? `Continue: ${s.en}` : 'Start', begun ? s.pt : 'Começar') : both('You finished the course. Open it again', 'Você terminou o curso. Abrir de novo')}</a>
        <a class="quiet" href="#/u/${u.id}">${isKid() ? both('See the whole lesson', 'Ver a lição toda') : both('See the whole unit', 'Ver a unidade toda')}</a></p></div></div></section>
    <div class="wrap columns today">
      <section><h2>${both('Your plan for today', 'Seu plano de hoje')}</h2>${routine(u, s)}</section>
      <section class="far"><h2>${both('Your English so far', 'Seu inglês até agora')}</h2><div class="panel">
        ${share >= 1 && html`<p class="share"><b>${share.toFixed(0)}%</b> ${both('of the words people say every day are words you have learned here.', 'das palavras que as pessoas falam no dia a dia você já aprendeu aqui.')}</p>
          <div class="track" role="img" aria-label="${share.toFixed(0)} percent"><i style="width:${share}%"></i></div>`}
        <p>${both(`${known ? `${plural(known, 'word')} in your album.` : 'Your first words will appear here after the first lesson.'}${total ? ` ${plural(total, 'day')} of practice.` : ''}`,
          `${known ? `${plural(known, 'palavra')} no seu álbum.` : 'Suas primeiras palavras vão aparecer aqui depois da primeira lição.'}${total ? ` ${plural(total, 'dia')} de prática.` : ''}`)}</p>
        ${now > 0 && html`<p class="flame">${icon('flame')}${both(`Your flame: ${plural(now, 'day')}${longest ? ', your longest so far' : ''}. It stays lit if you miss only one day in seven.`,
          `Sua chama: ${plural(now, 'dia')}${longest ? ', a mais longa até agora' : ''}. Ela continua acesa se você faltar só um dia a cada sete.`)}</p>`}
        ${!isKid() && Object.values(state.texts).some(t => t.text) && html`<p><a href="#/texts">${both('Read my own texts', 'Ler meus próprios textos')}</a></p>`}
        <p><a href="#/plan">${isKid() ? both('For parents: how does this course work?', 'Para os pais: como o curso funciona?') : both('How long until I speak well?', 'Quanto tempo até falar bem?')}</a></p></div></section>
      ${!isKid() && skills()}</div></div>`);
}

export function album() {
  const here = nextUnit();
  return node(html`<div class="album"><h1 class="sr">Course</h1>${levels(isKid()).map(l => html`<section class="level" data-level="${l.id}">
    <header><div class="wrap"><h2>${l.name}</h2><p>${both(...l.does)}</p></div></header>
    <ol class="slots wrap">${unitsOf(l.id).map(u => html`<li><a href="#/u/${u.id}" ${u === here && html`class="here" aria-current="true"`}>${sticker(u)}<span class="name"><span lang="en">${number(u)}. ${u.title}</span><span class="pt" lang="pt-BR">${u.pt}</span></span>${u === here && html`<span class="pill">${both('You are here', 'Você está aqui')}</span>`}</a></li>`)}${l.id[0] !== 'k' && html`<li><a href="#/final/${l.id}"><span class="sticker">${cover('page/final')}${testReady(l.id) && html`<span class="won">${icon('check')}<span class="sr">Done.</span></span>`}</span><span class="name"><span lang="en">${testName(l.id)[0]}</span><span class="pt" lang="pt-BR">${testName(l.id)[1]}</span></span></a></li>`}</ol></section>`)}
    ${!globalThis.inApp && html`<div class="wrap page"><p>${isKid() ? html`<a href="#/settings">${both('Ready for the teen and adult course?', 'Terminou? Mude para o curso de adolescentes.')}</a>` : html`<a href="#/settings">${both('Is this for a child? Change to the kids course.', 'É para uma criança? Mude para o curso infantil.')}</a>`}</p></div>`}</div>`);
}

export function unit(id) {
  const u = unitById(id);
  if (!u) return album();
  ahead(id);
  const next = nextStep(u), steps = list => html`<ol class="steps">${list.map(s => {
    const score = done(u, s);
    return row(`#/u/${id}/${s.id}`, stepOk(u, s), both(s.en, s.pt), score != null && s.id === 'check' ? `${score}%` : `${s.min} min`, s.id === next?.id && 'now', s.skill);
  })}</ol>`;
  return node(html`<article data-level="${levelOf(id).id}">
    <header class="unit-head"><div class="wrap">${sticker(u)}<div><h1 lang="en">${u.title}</h1><p class="pt" lang="pt-BR">${u.pt}</p><p><a href="#/course">${place(u)}</a></p></div></div></header>
    <div class="wrap columns">
      <section><h2>${u.more ? both('Six lessons', 'Seis lições') : both('Two parts', 'Duas partes')}</h2>${lessonsOf(u).map(l => html`<details class="panel lesson" ${(next?.lesson ?? 1) === l.n && html`open`}><summary>
          <span class="number ${l.left === 0 && 'full'}">${l.left ? l.n : html`${icon('check')}<span class="sr">Done.</span>`}</span>${both(l.en, l.pt)}<small>${l.left ? `${l.done ? `${l.done} of ${l.steps.length}, ` : ''}${l.left} min` : `${l.steps.length} of ${l.steps.length}`}</small></summary>${steps(l.steps)}</details>`)}</section>
      <section>${u.can && html`<h2>${both('After this unit you can', 'Depois desta unidade você consegue')}</h2><ul class="can panel">${u.can.map(c => html`<li>${both(...c)}</li>`)}</ul>`}
        ${u.parents && html`<h2>${both('For parents', 'Para os pais')}</h2><p class="panel" lang="pt-BR">${u.parents}</p>`}</section>
      <section class="all"><h2>${both('Words', 'Palavras')}</h2><div class="cards">${u.words.map((w, i) => wordCard(`${id}/${i}`))}</div></section>
    </div></article>`);
}

// A word of the album. Tapping it plays the word.
export function wordCard(key) {
  const w = wordOf(key), got = state.words[key], label = w.rank ? `No. ${w.rank}` : /^\S+ [^/]/.test(w.en) && 'phrase';
  return html`<button type="button" class="card ${w.kid ? 'drawn' : ''} ${got ? 'got' : ''}" data-play="${w.audio}">${w.kid ? square(wordPicture(w.en)) : html`<small>${label}</small>`}<b lang="en">${w.en}</b><span class="pt" lang="pt-BR">${w.pt}</span>${got && html`<span class="won">${icon('check')}<span class="sr">In your album.</span></span>`}</button>`;
}

export async function step(id, name) {
  const u = unitById(id), here = u && stepsOf(u).find(s => s.id === name);
  if (!here) return unit(id);
  const last = ['warm1', 'again'].includes(name) && course.units[course.units.indexOf(u) - 1];   // the first lesson brings back the unit before
  const screens = screensFor(await load(id), name, u, last && await load(last.id));
  return player({ title: `${u.title}: ${here.en}`, name: [here.en, here.pt].map(t => t.split(':')[0]), back: `#/u/${id}`, level: levelOf(id).id, screens, finish: (score, results) => stepDone(u, here, score, results) });
}

function learned(u, s, results) {
  const n = +s.id.replace(/\D/g, ''), all = u.words.map((_, i) => `${u.id}/${i}`);
  const mine = s.id.startsWith('words') ? all.slice(...rounds(u.words.length, u.first)[n - 1]) : s.id.startsWith('meet') ? (n === 1 ? all.slice(0, 5) : all.slice(5)) : [];
  const fresh = mine.filter(k => !state.words[k]);
  mine.forEach(k => {
    const ok = !results.some(r => r.word === k && !r.ok);
    if (!ok || !state.words[k]) answerWord(k, ok); // doing a step twice does not push the review further away
  });
  return fresh;
}
function stepDone(u, s, score, results) {
  const before = finished(u), fresh = learned(u, s, results), kid = u.id[0] === 'k', first = results.filter(r => r.ok).length, lesson = lessonsOf(u)[s.lesson - 1], last = lesson.left && lesson.steps.every(x => x.id === s.id || stepOk(u, x)) && (s.id !== 'check' || score >= PASS);
  finishStep(u.id, s.id, score, s.id === 'speak' || s.id === 'talk' ? 'talk' : 'step', ...(last ? ['lesson'] : []));
  const passed = s.id !== 'check' || score >= PASS, next = passed ? nextStep(u) : s, prize = !before && finished(u);
  const more = prize && !kid && u.id.slice(0, 2) >= (state.level ?? 'a1') && course.tape.filter(([, key]) => key?.startsWith(`${u.id}/`) && state.words[key]).length;   // like the tape page: lower levels count as known
  const page = node(html`<div class="done-page" data-level="${levelOf(u.id).id}">
    ${prize ? html`<div class="prize">${sticker(u)}<span class="confetti">${Array(16).fill(html`<i></i>`)}</span></div><h2>${both('A new sticker for your album!', 'Uma figurinha nova no seu álbum!')}</h2>`
      : html`${kid ? square('face/tico-yes', 'party') : passed && html`<span class="mark">${icon('check')}</span>`}<h2>${last ? both(`${named(u, lesson.n)[0]} is done!`, `${named(u, lesson.n)[1]} completa!`) : passed ? both('Done!', 'Pronto!') : both('Almost there', 'Quase lá')}</h2>`}
    ${results.length > 1 && (first || !kid) && html`<p>${both(`${first} of ${results.length} right the first time`, `${first} de ${results.length} certas de primeira`)}</p>`}
    ${!passed && html`<p>${both('You need 80% for the sticker. Review the words and the pattern, then try again.', 'Você precisa de 80% para ganhar a figurinha. Reveja as palavras e o padrão e tente de novo.')}</p>`}
    ${fresh.length > 0 && html`<p>${both('New in your album. The hard ones come back for review today, the others tomorrow.', 'Novas no seu álbum. As difíceis voltam para revisão ainda hoje, as outras amanhã.')}</p><div class="cards">${fresh.map(wordCard)}</div>`}
    ${more > 0 && html`<p class="opened">${both(`You now understand ${plural(more, 'more word')} on the old tape from 1987.`, `Agora você entende mais ${plural(more, 'palavra')} da fita antiga de 1987.`)}</p>`}
    ${(more > 0 || (prize && !kid && /-12$/.test(u.id))) && html`<p><a class="btn plain" href="#/tape">${icon('play')}${both('Listen to the tape', 'Ouvir a fita')}</a></p>`}
    <p class="after">${next ? html`<a class="btn" href="#/u/${u.id}/${next.id}">${next.id === s.id ? both('Try again', 'Tentar de novo') : both(`Next: ${next.en}`, next.pt)}</a>` : !kid && /-12$/.test(u.id) ? html`<a class="btn" href="#/final/${levelOf(u.id).id}">${both(`Next: ${testName(levelOf(u.id).id)[0]}`, testName(levelOf(u.id).id)[1])}</a>` : html`<a class="btn" href="#/">${GO_ON}</a>`}<a class="btn plain" href="#/u/${u.id}">${both('Stop here', 'Parar por aqui')}</a></p></div>`);
  page.querySelector('[href="#/tape"]')?.addEventListener('click', () => history.replaceState(null, '', `#/u/${u.id}`));   // Back from the tape opens the unit, not the check from question 1 again
  return page;
}

export function words() {
  const kid = isKid(), due = dueWords(state.words).filter(own).length, now = nextUnit();
  const known = Object.keys(state.words).filter(own).length, total = course.units.filter(u => own(u.id)).reduce((n, u) => n + u.words.length, 0);
  return node(html`<div class="wrap page"><h1>${both('Your word album', 'Seu álbum de palavras')}</h1>
    <p class="lead">${both(`${known} of ${total} words.${kid ? '' : ' The number on each card is its place among the most spoken words in English.'}`, `${known} de ${total} palavras.${kid ? '' : ' O número de cada cartão é a posição da palavra entre as mais faladas do inglês.'}`)}</p>
    <p>${due ? html`<a class="btn" href="#/review">${both(`Review ${plural(Math.min(due, 20), 'word')}`, 'Revisar palavras')}</a>` : known ? both('Nothing to review now. Come back tomorrow.', 'Nada para revisar agora. Volte amanhã.') : both('The first words arrive with your first lesson.', 'As primeiras palavras chegam com a primeira lição.')}</p>
    ${levels(kid).map(l => html`<section class="book" data-level="${l.id}"><h2>${l.name}</h2>${unitsOf(l.id).map(u => { const n = learnedIn(u); return html`<details class="panel" ${(u === now || n > 0) && html`open`}><summary>${cover(u.id)}<span class="name"><span lang="en">${u.title}</span><span class="track"><i style="width:${(100 * n) / u.words.length}%"></i></span></span><small>${n} / ${u.words.length}</small></summary><div class="cards">${u.words.map((_, i) => wordCard(`${u.id}/${i}`))}</div></details>`; })}</section>`)}</div>`);
}

export function review() {
  const keys = dueWords(state.words).filter(own).slice(0, 20);
  if (!keys.length) return node(html`<section class="narrow page"><h1>${both('Nothing to review now', 'Nada para revisar agora')}</h1><p>${both('Words come back one day after you learn them, then after 3, 7, 16, 35 and 90 days.', 'As palavras voltam um dia depois que você aprende, e depois em 3, 7, 16, 35 e 90 dias.')}</p><p><a class="btn" href="#/">${both('Back to today', 'Voltar para hoje')}</a></p></section>`);
  const u = nextUnit(), all = keys.map(wordOf).filter(Boolean);
  const pool = shuffle([...new Set([...Object.keys(state.words), ...u.words.map((_, i) => `${u.id}/${i}`)])].map(wordOf).filter(Boolean));
  const screens = all.map(w => {
    const box = state.words[w.key][0];
    return w.kid ? tap(w, pool.filter(x => x.kid)) : box > 3 && !w.en.includes('/') ? dictation(w) : box > 1 ? spelling(w, pool) : meaning(w, pool);
  });
  return player({ title: 'Review', name: ['Review', 'Revisão'], back: '#/', level: levelOf(u.id).id, screens, finish: (score, results) => {
    results.filter(r => r.word).forEach(r => answerWord(r.word, r.ok));
    finishStep(null, null, 0, 'review');
    const ok = results.filter(r => r.ok).length;
    return node(html`<div class="done-page"><span class="mark">${icon('check')}</span><h2>${both('Review done', 'Revisão feita')}</h2><p>${both(`${ok} of ${results.length} words remembered`, `${ok} de ${results.length} palavras lembradas`)}</p><p class="after"><a class="btn" href="#/">${GO_ON}</a></p></div>`);
  } });
}
