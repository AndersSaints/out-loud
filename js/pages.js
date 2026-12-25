// The pages around the lessons.
import { html, node, both, icon, picture, pic, homeScreen } from './ui.js';
import { state, save, dueWords, streak, today as day, answerWord, finishStep, PASS } from './store.js';
import { course, isKid, levels, unitsOf, levelOf, unitById, stepsOf, finished, nextStep, nextUnit, wordOf, speechKnown, load, rounds } from './course.js';
import { player } from './lesson.js';
import { screensFor, meaning, spelling, dictation, tap } from './screens.js';
import { shuffle } from './text.js';

const number = u => Number(u.id.split('-')[1]);
const done = (u, s) => state.steps[u.id]?.[s.id];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// The sticker of a unit: in colour once it has been earned, an empty numbered place before that.
const special = (u, extra = '') => html`<span class="special ${finished(u) ? 'won' : ''} ${extra}">${picture(u.id)}${finished(u) ? html`<span class="sr">Done.</span>` : html`<span class="slot">${number(u)}</span>`}</span>`;

export function welcome() {
  const page = node(html`<section class="welcome">
    <div><h1>Speak English from day one</h1><p class="lead" lang="pt-BR">Comece falando inglês no primeiro dia. Quem vai aprender?</p>
    <div class="who">
      <button type="button" class="btn who-btn" data-age="kid">${picture('tico')}${both('Kids', '6 a 11 anos')}</button>
      <button type="button" class="btn who-btn" data-age="teen">${picture('nina')}${both('Teens', '12 a 17 anos')}</button>
      <button type="button" class="btn who-btn" data-age="adult">${picture('leo')}${both('Adults', '18 anos ou mais')}</button>
    </div>${homeScreen()}</div></section>`);
  page.onclick = e => {
    const b = e.target.closest('[data-age]');
    if (!b) return;
    state.age = b.dataset.age;
    save();
    location.hash = state.age === 'kid' || state.level ? '#/' : '#/start';
    dispatchEvent(new Event('hashchange')); // the address may be the right one already
  };
  return page;
}

export function start() {
  const page = node(html`<section class="narrow"><h1>${both('Where do you want to start?', 'Por onde você quer começar?')}</h1>
    <div class="options"><a class="option" href="#/" data-level="a1"><span>${both('From zero', 'Do zero: nunca estudei ou esqueci tudo')}</span></a>
    <a class="option" href="#/test"><span>${both('Find my level', 'Fazer um teste curto e descobrir meu nível')}</span></a></div>
    <h2>${both('Or choose a level', 'Ou escolha um nível')}</h2>
    <div class="options">${levels(false).map(l => html`<a class="option" href="#/" data-level="${l.id}"><span>${both(l.name, l.does[1])}</span></a>`)}</div></section>`);
  page.onclick = e => {
    const l = e.target.closest('[data-level]')?.dataset.level;
    if (l) { state.level = l; save(); }
  };
  return page;
}

function routine(u, s) {
  const d = state.days[day()] ?? {}, due = dueWords(state.words).length, lesson = d.step || d.talk;
  const rows = [
    [due || d.review, d.review ? 'Review words' : `Review ${plural(Math.min(due, 20), 'word')}`, 'Revisar palavras', '#/review', 3, d.review],
    [true, lesson ? "Today's lesson step" : s?.en ?? 'Choose a unit', lesson ? 'A etapa de hoje' : s?.pt ?? 'Escolha uma unidade', s ? `#/u/${u.id}/${s.id}` : '#/course', s?.min ?? 1, lesson],
    [true, 'Shadow one video', 'Repetir um vídeo', '#/videos', 5, d.video],
    [!isKid(), 'Talk with an AI for five minutes', 'Conversar com uma IA', `#/u/${u.id}/speak`, 5, d.talk],
  ];
  return html`<ol class="routine">${rows.filter(r => r[0]).map(([, en, pt, href, min, ok]) => html`<li class="${ok ? 'done' : ''}"><a href="${href}"><span class="tick">${ok ? icon('check') : ''}</span><span>${both(en, pt)}</span><small>${ok ? 'done' : `${min} min`}</small></a></li>`)}</ol>`;
}

export function home() {
  const u = nextUnit(), s = nextStep(u), known = Object.keys(state.words).length, days = streak(state.days), share = speechKnown();
  return node(html`<div>
    <section class="next" data-level="${levelOf(u.id).id}"><div class="wrap">
      <div><h1 lang="en">${u.title}</h1><p lang="pt-BR">${u.pt}</p><p>${levelOf(u.id).name}, ${isKid() ? 'lesson' : 'unit'} ${number(u)}</p>
        <a class="btn light" href="#/u/${u.id}${s ? `/${s.id}` : ''}">${icon('play')}${s ? both(state.steps[u.id] ? `Continue: ${s.en}` : 'Start', s.pt) : both('You finished the course. Open it again', 'Você terminou o curso. Abrir de novo')}</a>
        <a class="quiet" href="#/u/${u.id}">${isKid() ? both('See the whole lesson', 'Ver a lição toda') : both('See the whole unit', 'Ver a unidade toda')}</a></div>
      ${special(u, 'big')}</div></section>
    <div class="wrap columns">
      <section><h2>${both('Your plan for today', 'Seu plano de hoje')}</h2>${routine(u, s)}</section>
      <section><h2>${both('Your English so far', 'Seu inglês até agora')}</h2>
        ${share >= 1 && html`<p class="share"><b>${share.toFixed(0)}%</b> ${both('of the words people say every day are words you have learned here.', 'das palavras que as pessoas falam no dia a dia você já aprendeu aqui.')}</p>
          <div class="track" role="img" aria-label="${share.toFixed(0)} percent"><i style="width:${share}%"></i></div>`}
        ${known ? html`<p>${both(`${plural(known, 'word')} in your album.${days ? ` ${plural(days, 'day')} in a row.` : ''}`, `${plural(known, 'palavra')} no seu álbum.${days ? ` ${plural(days, 'dia')} em seguida.` : ''}`)}</p>`
          : html`<p>${both('Your first words will appear here after the first lesson.', 'Suas primeiras palavras vão aparecer aqui depois da primeira lição.')}</p>`}
        <p><a href="#/plan">${both('How long until I speak well?', 'Quanto tempo até falar bem?')}</a></p></section>
    </div></div>`);
}

export function album() {
  return node(html`<div class="album">${levels(isKid()).map(l => html`<section class="level" data-level="${l.id}"><div class="wrap">
    <header><h2>${l.name}</h2><p>${both(...l.does)}</p></header>
    <ol class="slots">${unitsOf(l.id).map(u => html`<li><a href="#/u/${u.id}" ${u === nextUnit() && html`class="here" aria-current="true"`}>${special(u)}<span lang="en">${u.title}</span></a></li>`)}</ol></div></section>`)}
    <div class="wrap"><p>${isKid() ? html`<a href="#/settings">${both('Ready for the teen and adult course?', 'Terminou? Mude para o curso de adolescentes.')}</a>` : html`<a href="#/settings">${both('Is this for a child? Change to the kids course.', 'É para uma criança? Mude para o curso infantil.')}</a>`}</p></div></div>`);
}

export function unit(id) {
  const u = unitById(id);
  if (!u) return album();
  const next = nextStep(u);
  return node(html`<article data-level="${levelOf(id).id}">
    <header class="unit-head"><div class="wrap"><div><h1 lang="en">${u.title}</h1><p lang="pt-BR">${u.pt}</p><p><a href="#/course">${levelOf(id).name}</a>, ${id[0] === 'k' ? 'lesson' : 'unit'} ${number(u)}</p></div>${special(u, 'big')}</div></header>
    <div class="wrap columns">
      <section><h2>${both('Steps', 'Etapas')}</h2><ol class="steps">${stepsOf(u).map(s => {
        const score = done(u, s), ok = score != null && (s.id !== 'check' || score >= PASS);
        return html`<li class="${ok ? 'done' : ''} ${s === next || s.id === next?.id ? 'now' : ''}"><a href="#/u/${id}/${s.id}"><span class="tick">${ok && html`${icon('check')}<span class="sr">Done.</span>`}</span><span>${both(s.en, s.pt)}</span><small>${score != null && s.id === 'check' ? `${score}%` : `${s.min} min`}</small></a></li>`;
      })}</ol></section>
      <section>${u.can && html`<h2>${both('After this unit you can', 'Depois desta unidade você consegue')}</h2><ul class="can">${u.can.map(c => html`<li>${both(...c)}</li>`)}</ul>`}
        ${u.parents && html`<h2>Para os pais</h2><p lang="pt-BR">${u.parents}</p>`}
        <h2>${both('Words', 'Palavras')}</h2><div class="stickers">${u.words.map((w, i) => sticker(`${id}/${i}`))}</div></section>
    </div></article>`);
}

export function sticker(key) {
  const w = wordOf(key), got = state.words[key], label = w.rank ? `No. ${w.rank}` : /^\S+ [^/]/.test(w.en) && 'phrase';
  return html`<button type="button" class="sticker ${got ? 'got' : ''}" data-play="${w.audio}" lang="en">${w.pic ? pic(w.pic) : label && html`<small>${label}</small>`}<b>${w.en}</b><span class="pt" lang="pt-BR">${w.pt}</span>${got && html`<span class="sr">In your album.</span>`}</button>`;
}

export async function step(id, name) {
  const u = unitById(id), here = u && stepsOf(u).find(s => s.id === name);
  if (!here) return unit(id);
  const screens = screensFor(await load(id), name, u);
  return player({ title: `${u.title}: ${here.en}`, back: `#/u/${id}`, level: levelOf(id).id, screens, finish: (score, results) => stepDone(u, here, score, results) });
}

function learned(u, s, results) {
  const n = +s.id.slice(-1), all = u.words.map((_, i) => `${u.id}/${i}`);
  const mine = s.id.startsWith('words') ? all.slice(...rounds(u.words.length)[n - 1]) : s.id.startsWith('meet') ? (n === 1 ? all.slice(0, 5) : all.slice(5)) : [];
  const fresh = mine.filter(k => !state.words[k]);
  mine.forEach(k => {
    const ok = !results.some(r => r.word === k && !r.ok);
    if (!ok || !state.words[k]) answerWord(k, ok); // doing a step twice does not push the review further away
  });
  return fresh;
}
function stepDone(u, s, score, results) {
  const before = finished(u), fresh = learned(u, s, results), kind = s.id === 'speak' || s.id === 'talk' ? 'talk' : 'step';
  finishStep(u.id, s.id, score, kind);
  const passed = s.id !== 'check' || score >= PASS, next = nextStep(u);
  const prize = !before && finished(u);
  return node(html`<div class="done-page" data-level="${levelOf(u.id).id}">
    ${prize ? html`<div class="stick">${special(u, 'big')}</div><h2>${both('A new sticker for your album!', 'Uma figurinha nova no seu álbum!')}</h2>`
      : html`<h2>${passed ? both('Done!', 'Pronto!') : both('Almost there', 'Quase lá')}</h2>`}
    ${results.length > 0 && html`<p>${both(`${results.filter(r => r.ok).length} of ${results.length} right the first time`, `${results.filter(r => r.ok).length} de ${results.length} certas de primeira`)}</p>`}
    ${!passed && html`<p>${both('You need 80% for the sticker. Review the words and the pattern, then try again.', 'Você precisa de 80% para ganhar a figurinha. Reveja as palavras e o padrão e tente de novo.')}</p>`}
    ${fresh.length > 0 && html`<p>${both('New in your album. The hard ones come back for review today, the others tomorrow.', 'Novas no seu álbum. As difíceis voltam para revisão ainda hoje, as outras amanhã.')}</p><div class="stickers stick">${fresh.map(sticker)}</div>`}
    ${prize && /-12$/.test(u.id) && html`<p><a class="btn plain" href="#/tape">${icon('play')}${both('Listen to the tape again', 'Ouvir a fita de novo')}</a></p>`}
    <p class="after">${next ? html`<a class="btn" href="#/u/${u.id}/${next.id}">${next.id === s.id ? both('Try again', 'Tentar de novo') : both(`Next: ${next.en}`, next.pt)}</a>` : html`<a class="btn" href="#/">${both('Continue', 'Continuar')}</a>`}<a class="btn plain" href="#/u/${u.id}">${both('Stop here', 'Parar por aqui')}</a></p></div>`);
}

export function words() {
  const kid = isKid(), here = id => (id[0] === 'k') === kid, due = dueWords(state.words).length;
  const known = Object.keys(state.words).filter(here).length, total = course.units.filter(u => here(u.id)).reduce((n, u) => n + u.words.length, 0);
  const page = node(html`<div class="wrap page"><h1>${both('Your word album', 'Seu álbum de palavras')}</h1>
    <p>${both(`${known} of ${total} words.${kid ? '' : ' The number on each sticker is its place among the most spoken words in English.'}`, `${known} de ${total} palavras.${kid ? '' : ' O número de cada figurinha é a posição dela entre as palavras mais faladas do inglês.'}`)}</p>
    <p>${due ? html`<a class="btn" href="#/review">${both(`Review ${plural(Math.min(due, 20), 'word')}`, 'Revisar palavras')}</a>` : known ? both('Nothing to review now. Come back tomorrow.', 'Nada para revisar agora. Volte amanhã.') : both('The first stickers arrive with your first lesson.', 'As primeiras figurinhas chegam com a primeira lição.')}</p>
    ${levels(kid).map(l => html`<section data-level="${l.id}"><h2>${l.name}</h2>${unitsOf(l.id).map(u => html`<details ${u === nextUnit() || u.words.some((_, i) => state.words[`${u.id}/${i}`]) ? html`open` : ''}><summary><span lang="en">${u.title}</span><small>${u.words.filter((_, i) => state.words[`${u.id}/${i}`]).length}/${u.words.length}</small></summary><div class="stickers">${u.words.map((_, i) => sticker(`${u.id}/${i}`))}</div></details>`)}</section>`)}</div>`);
  return page;
}

export function review() {
  const keys = dueWords(state.words).slice(0, 20);
  if (!keys.length) return node(html`<section class="narrow page"><h1>${both('Nothing to review now', 'Nada para revisar agora')}</h1><p>${both('Words come back one day after you learn them, then after 3, 7, 16, 35 and 90 days.', 'As palavras voltam um dia depois que você aprende, e depois em 3, 7, 16, 35 e 90 dias.')}</p><p><a class="btn" href="#/">${both('Back to today', 'Voltar para hoje')}</a></p></section>`);
  const u = nextUnit(), all = keys.map(wordOf).filter(Boolean);
  const pool = shuffle([...new Set([...Object.keys(state.words), ...u.words.map((_, i) => `${u.id}/${i}`)])].map(wordOf).filter(Boolean));
  const screens = all.map(w => {
    const box = state.words[w.key][0];
    return w.pic ? tap(w, pool.filter(x => x.pic)) : box > 3 && !w.en.includes('/') ? dictation(w) : box > 1 ? spelling(w, pool) : meaning(w, pool);
  });
  return player({ title: 'Review', back: '#/', screens, finish: (score, results) => {
    results.filter(r => r.word).forEach(r => answerWord(r.word, r.ok));
    finishStep(null, null, 0, 'review');
    const ok = results.filter(r => r.ok).length;
    return node(html`<div class="done-page"><h2>${both('Review done', 'Revisão feita')}</h2><p>${both(`${ok} of ${results.length} words remembered`, `${ok} de ${results.length} palavras lembradas`)}</p><p class="after"><a class="btn" href="#/">${both('Continue', 'Continuar')}</a></p></div>`);
  } });
}
