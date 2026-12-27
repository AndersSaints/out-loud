// Writing: correcting a sentence, planning, writing the own text and looking at it again.
import { html, node, both, icon, big, slowly, face, line, heading, reveal, GO_ON } from './ui.js';
import { state, save } from './store.js';
import { typed, contains, plain, heardWords } from './text.js';
import { unitById, testName } from './course.js';
import { copyButton } from './talk.js';

const CHECK = both('Check', 'Conferir');
const count = t => t.split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;
const mine = id => (state.texts[id] ??= { notes: [], text: '' });

// The right sentence, with the words marked that the student did not write.
const compared = (right, input) => {
  const found = heardWords(right, [input]);
  return html`<span lang="en">${right.split(/\s+/).map((w, i) => html`${i ? ' ' : ''}${found[i] ? w : html`<mark>${w}</mark>`}`)}</span>`;
};

// Type a whole sentence: correct the one that is there (start), or change the one that is shown (given).
export function fix(s, ctx) {
  const box = node(html`<div class="exercise">${heading(s)}${s.audio ? html`<p class="listen">${face(s.who)}${big(s.audio, 'Listen again')}${slowly(s.audio)}</p>` : !s.start && html`<p class="sentence" lang="en">${s.given}</p>`}<label class="field"><span class="sr">Your sentence</span><textarea rows="2" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="en">${s.start}</textarea></label></div>`);
  const input = box.querySelector('textarea');
  const check = () => {
    input.disabled = true;
    const ok = typed(input.value, s.answers, s.given), near = [...s.answers].sort((a, b) => plain(b).filter(w => plain(input.value).includes(w)).length - plain(a).filter(w => plain(input.value).includes(w)).length)[0];
    input.classList.add(ok ? 'right' : 'wrong');
    ctx.answer(!!ok, html`${ok !== 'right' && html`<p>${ok && both('Watch the spelling:', 'Cuidado com a escrita:')} ${compared(near, input.value)}</p>`}${s.why && html`<p lang="pt-BR">${s.why}</p>`}`);
  };
  const fresh = () => ctx.main(CHECK, check, !!input.value.trim() && input.value !== s.start);
  input.oninput = fresh;
  input.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (input.value.trim() && input.value !== s.start) check(); } };
  fresh();
  return box;
}

// Four questions to collect ideas. The notes stay next to the text later.
export function plan(s, ctx) {
  const t = mine(s.unit);
  const box = node(html`<div class="reading">${heading(s)}<div class="panel task">${both(...s.task)}</div>
    <p>${both('A few words for each question are enough.', 'Bastam algumas palavras para cada pergunta.')}</p>
    ${s.questions.map((q, i) => html`<label class="note-line">${both(...q)}<input type="text" lang="en" autocomplete="off" value="${t.notes[i]}"></label>`)}</div>`);
  box.oninput = () => { mine(s.unit).notes = [...box.querySelectorAll('input')].map(i => i.value); save(); };
  ctx.main(both('Write my text', 'Escrever meu texto'), ctx.next);
  return box;
}

const quality = (n, [from, to]) => (n < from ? [`${n} words. Try to write at least ${from}.`, `${n} palavras. Tente escrever pelo menos ${from}.`]
  : n > to * 1.3 ? [`${n} words. That is long: can you cut something?`, `${n} palavras. Ficou longo: dá para cortar alguma coisa?`] : [`${n} words. A good length.`, `${n} palavras. Um bom tamanho.`]);

const ticks = list => html`<ul class="own-check">${list.map(c => html`<li><label><input type="checkbox">${both(...c)}</label></li>`)}</ul>`;

// The own text. Checking shows typical mistakes and five questions; the text can be changed and checked as often as the student likes.
export function compose(s, ctx) {
  const t = mine(s.unit);
  const box = node(html`<div class="reading compose">${heading(s)}<div class="panel task">${both(...s.task)}${t.notes.some(Boolean) && html`<ul class="can">${t.notes.filter(Boolean).map(n => html`<li lang="en">${n}</li>`)}</ul>`}</div>
    <label class="field"><span class="sr">Your text</span><textarea rows="9" lang="en" spellcheck="false" autocorrect="off" placeholder="Write here / Escreva aqui">${t.text}</textarea></label>
    <p class="amount"></p>
    <h3>${both('Try to use these', 'Tente usar estas')}</h3><ul class="uses">${s.use.map(u => html`<li lang="en">${icon('check')}${u}</li>`)}</ul><div class="results"></div></div>`);
  const [area, amount, out] = ['textarea', '.amount', '.results'].map(q => box.querySelector(q)), uses = box.querySelectorAll('.uses li');
  const loading = import('./hints.js').catch(() => null); // without a connection there are no hints, but the lesson goes on
  async function check() {
    const found = (await loading)?.hints(area.value);
    out.innerHTML = html`<div class="panel"><h3>${both(...quality(count(area.value), s.length))}</h3>
      ${found?.length ? html`<p>${both('Look at these places again:', 'Olhe de novo estes pontos:')}</p><ul class="hints">${found.map(h => html`<li><b lang="en">${h.found}</b><span lang="pt-BR">${h.why}</span></li>`)}</ul>`
        : found && html`<p>${both('I found no common mistakes. This check cannot see everything, so read your text aloud once.', 'Não achei erros típicos. Esta conferência não vê tudo, então leia seu texto em voz alta uma vez.')}</p>`}
      ${!s.once && html`<h3>${both('Your own check', 'Sua conferência')}</h3>${ticks(s.check)}`}</div>`;
    reveal(out, 'start');
    ctx.main(both('My text is ready', 'Meu texto está pronto'), ctx.next);
  }
  const fresh = () => {
    const n = count(area.value);
    amount.innerHTML = both(`${n} of ${s.length[0]} to ${s.length[1]} words`, `${n} de ${s.length[0]} a ${s.length[1]} palavras`);
    uses.forEach((li, i) => li.classList.toggle('used', contains(area.value, s.use[i])));
    ctx.main(both('Check my text', 'Conferir meu texto'), check, n >= (s.once ? s.length[0] : 5));
    if (n < 5 && !s.once) ctx.second(both('Later', 'Depois'), ctx.next);
  };
  area.oninput = () => { mine(s.unit).text = area.value; save(); fresh(); };
  fresh();
  return box;
}

const teacher = (id, text, task) => `Please correct my English text. I am a Brazilian student, level ${id.slice(0, 2).toUpperCase()}.${state.age === 'teen' ? ' I am a teenager.' : ''} The task was: "${task}" First tell me one thing that is good. Then show my text with the corrections, and explain my three most important mistakes${id[0] === 'a' ? ' in Portuguese' : ' in simple English'}. Do not write a new text for me.\n\nMy text:\n${text}`;

// The own text next to another good one, and a way to have it corrected.
export function mirror(s, ctx) {
  const { text } = mine(s.unit);
  const box = node(html`<div class="reading">${heading(s)}
    ${text && html`<h3>${both('Your text', 'Seu texto')}</h3><p class="panel own" lang="en">${text}</p>`}
    <h3>${both('Another good text', 'Outro bom texto')}</h3><div class="panel"><p class="own" lang="en">${line(s.sample, s.pt)}</p></div>
    <p>${both('What did the other text do that you can use next time?', 'O que o outro texto fez que você pode usar da próxima vez?')}</p>
    ${text && html`<h3>${both('Do you want a teacher to look at it?', 'Quer que alguém corrija?')}</h3><p>${both('Copy this and send it to an AI, or show your text to your teacher.', 'Copie e mande para uma IA, ou mostre o texto para o seu professor.')}</p>
      <p><button type="button" class="btn plain copy">${icon('copy')}${both('Copy my text with a request to correct it', 'Copiar meu texto com o pedido de correção')}</button></p>`}</div>`);
  const b = box.querySelector('.copy');
  if (b) copyButton(b, () => teacher(s.unit, text, s.task[0]));
  ctx.main(GO_ON, ctx.next);
  return box;
}

// The student judges the own work: every tick counts like a right answer.
export function judge(s, ctx) {
  const box = node(html`<div class="reading">${heading(s)}<p>${both('Check only what is really true. What you leave unchecked is what you practice next.', 'Marque só o que é verdade mesmo. O que ficar em branco é o que você vai praticar.')}</p><div class="panel">${ticks(s.points)}</div></div>`);
  ctx.main(both('Finish', 'Terminar'), () => ctx.mark(...[...box.querySelectorAll('input')].map(i => i.checked)));
  return box;
}

// The page with everything the student has written.
export function texts() {
  const list = Object.entries(state.texts).filter(([id, t]) => t.text && (unitById(id)?.more || id.endsWith('-test'))).reverse();
  const page = node(html`<div class="wrap page narrow"><h1>${both('My texts', 'Meus textos')}</h1>
    ${list.length ? list.map(([id, t]) => { const u = unitById(id), level = id.slice(0, 2); return html`<article class="panel" data-level="${level}"><h2>${both(...(u ? u.more.write : testName(level)))}</h2>${u && html`<p><small lang="en">${u.title}</small></p>`}<p class="own" lang="en">${t.text}</p>
      <p class="hear"><a class="chip" href="#/${u ? `u/${id}/write` : `final/${level}/writing`}">${icon('pen')}${both('Write it again', 'Escrever de novo')}</a><button type="button" class="chip copy" data-id="${id}">${icon('copy')}${both('Copy', 'Copiar')}</button></p></article>`; })
      : html`<p>${both('The texts you write in the lessons will be here.', 'Os textos que você escrever nas lições vão ficar aqui.')}</p><p><a class="btn" href="#/">${both('Back to today', 'Voltar para hoje')}</a></p>`}</div>`);
  page.querySelectorAll('.copy').forEach(b => copyButton(b, () => state.texts[b.dataset.id].text));
  return page;
}
