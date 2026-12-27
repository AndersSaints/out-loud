// The pages of the test at the end of a level.
import { html, node, both, icon, cover } from './ui.js';
import { state, save, finishStep } from './store.js';
import { levels, unitsOf, unitById, testSteps, testName, testReady, READY } from './course.js';
import { testScreens } from './skills.js';
import { player } from './lesson.js';
import { row } from './pages.js';

const HOW = {
  listening: ['Each day, play one listening text again without reading. Then read it while you listen.', 'Todo dia, ouça de novo um dos textos sem ler. Depois leia enquanto ouve.'],
  reading: ['Read one text or one chapter of the book again each day, without stopping.', 'Releia um texto ou um capítulo do livro por dia, de uma vez.'],
  words: ['Review your words every day and do the grammar steps of two units again.', 'Revise suas palavras todo dia e refaça a gramática de duas unidades.'],
  writing: ['Write two texts of this level again and ask somebody to correct them.', 'Escreva de novo dois textos deste nível e peça para alguém corrigir.'],
  speaking: ['Do the conversations and the quick questions of one unit again each day.', 'Refaça todo dia as conversas e as perguntas rápidas de uma unidade.'],
};

const after = level => { const all = levels(false); return all[all.findIndex(l => l.id === level) + 1]; };

function result(level, steps, got) {
  const next = after(level), weak = steps.filter(s => got[s.id] < READY);
  if (steps.some(s => got[s.id] == null)) return html`<h2>${both('How it works', 'Como funciona')}</h2><ul class="can panel">
    <li>${both('Five parts with new texts. They test what you learned in all twelve units.', 'Cinco partes com textos novos. Elas cobram o que você aprendeu nas doze unidades.')}</li>
    <li>${both('You can do each part on a different day. If you repeat a part, the better result counts.', 'Dá para fazer cada parte num dia diferente. Se repetir uma parte, vale o melhor resultado.')}</li>
    <li>${both(`With ${READY}% or more in every part you are ready for the next level.`, `Com ${READY}% ou mais em cada parte, dá para passar para o próximo nível.`)}</li>
    <li>${both('Nobody else sees your writing and speaking, so you judge them yourself, honestly.', 'Ninguém mais vê sua escrita e sua fala, então quem avalia é você, com sinceridade.')}</li></ul>`;
  if (!weak.length) return html`<h2>${next ? both(`You are ready for ${next.name.slice(0, 2)}`, `Tudo certo para começar o ${next.name.slice(0, 2)}`) : both('You finished the course', 'Você terminou o curso')}</h2><div class="panel">
    <p>${next ? both('All four skills are strong enough. Go on.', 'As quatro habilidades estão no ponto. Siga em frente.') : both('All four skills are strong. Now use your English: with people, with books, at work.', 'As quatro habilidades estão fortes. Agora use seu inglês: com pessoas, com livros, no trabalho.')}</p>
    <p><a class="btn" href="${next ? `#/u/${unitsOf(next.id)[0].id}` : '#/practice'}">${next ? both('Start the next level', 'Começar o próximo nível') : both('Keep practicing', 'Continuar praticando')}</a></p></div>`;
  return html`<h2>${both('Practice this first', 'Pratique isto primeiro')}</h2><ul class="can panel">${weak.map(s => html`<li><b>${both(s.en, s.pt)}</b>${both(...HOW[s.id])}</li>`)}</ul>`;
}

export function finalTest(level) {
  const l = levels(false).find(x => x.id === level), steps = testSteps(level), got = state.steps[`${level}-test`] ?? {}, now = steps.find(s => got[s.id] == null);
  return node(html`<article data-level="${level}">
    <header class="unit-head"><div class="wrap"><span class="sticker">${cover('page/final')}${testReady(level) && html`<span class="won">${icon('check')}<span class="sr">Done.</span></span>`}</span><div><h1>${both(...testName(level))}</h1><p><a href="#/course">${l.name}</a></p></div></div></header>
    <div class="wrap columns">
      <section><h2>${both('Five parts', 'Cinco partes')}</h2><ol class="steps panel">${steps.map(s => row(`#/final/${level}/${s.id}`, got[s.id] >= READY, both(s.en, s.pt), got[s.id] == null ? `${s.min} min` : `${got[s.id]}%`, s === now && 'now', s.id))}</ol></section>
      <section>${result(level, steps, got)}</section>
    </div></article>`);
}

export async function testPart(level, id) {
  const s = testSteps(level).find(x => x.id === id), [title] = testName(level);
  if (!s) return finalTest(level);
  return player({ title: `${title}: ${s.en}`, name: [s.en, s.pt], back: `#/final/${level}`, level, screens: await testScreens(level, id), finish: (score, results) => {
    finishStep(`${level}-test`, id, score, 'step');
    if (after(level) && testReady(level) && (state.level ?? 'a1') <= level) { state.level = after(level).id; save(); }   // "Today" goes on with the next level
    const again = [...new Set(results.filter(r => r.unit && !r.ok).map(r => r.unit))].sort().map(unitById), next = testSteps(level).find(x => state.steps[`${level}-test`][x.id] == null);
    return node(html`<div class="done-page" data-level="${level}">${score >= READY && html`<span class="mark">${icon('check')}</span>`}<h2>${score}%</h2>
      <p>${score >= READY ? both('This part is ready for the next level.', 'Nesta parte, você já pode passar para o próximo nível.') : both(...HOW[id])}</p>
      ${again.length > 0 && html`<p>${both('Look at these units again:', 'Reveja estas unidades:')}</p><ul class="uses">${again.map(u => html`<li><a href="#/u/${u.id}" lang="en">${u.title}</a></li>`)}</ul>`}
      <p class="after"><a class="btn" href="#/final/${level}${next ? `/${next.id}` : ''}">${next ? both(`Next: ${next.en}`, next.pt) : both('See my result', 'Ver meu resultado')}</a><a class="btn plain" href="#/final/${level}">${both('Stop here', 'Parar por aqui')}</a></p></div>`);
  } });
}
