// Starts the course, shows the right page for each address, and plays every recording button.
import { html, node, both, icon } from './ui.js';
import { state, streak } from './store.js';
import { play, playAll, stop, release } from './speech.js';
import { openCourse, isKid, ahead } from './course.js';
import * as pages from './pages.js';
import * as more from './more.js';
import { texts } from './compose.js';
import { finalTest, testPart } from './final.js';

const main = document.getElementById('main'), wait = document.getElementById('wait');
const routes = [
  [/^$/, pages.home, 'Today'], [/^who$/, pages.welcome, 'Who is learning?'], [/^start$/, pages.start, 'Start'], [/^test$/, () => more.test(), 'Level test'],
  [/^course$/, pages.album, 'Course'], [/^u\/([\w-]+)$/, pages.unit, 'Unit'], [/^u\/([\w-]+)\/(\w+)$/, pages.step, 'Lesson'],
  [/^words$/, pages.words, 'Words'], [/^review$/, pages.review, 'Review'], [/^practice$/, more.practice, 'Practice'],
  [/^videos$/, more.videos, 'Videos'], [/^videos\/([\w-]+)$/, more.video, 'Video'], [/^tape$/, more.tape, 'The tape'],
  [/^final\/([abc][12])$/, finalTest, 'Final test'], [/^final\/([abc][12])\/(\w+)$/, testPart, 'Final test'],
  [/^texts$/, texts, 'My texts'], [/^plan$/, more.plan, 'Plan'], [/^settings$/, more.settings, 'Settings'],
];

function frame() {
  document.body.classList.toggle('no-pt', !state.help);
  document.body.classList.toggle('kids', isKid());
  const days = streak(state.days), here = location.hash.replace(/^#\/?/, '').split('/')[0];
  const link = (to, name, en, pt, also = []) => html`<a href="#/${to}" ${[to, ...also].includes(here) && html`aria-current="page"`}>${icon(name)}${both(en, pt)}</a>`;
  document.getElementById('nav').innerHTML = html`${link('', 'home', 'Today', 'Hoje')}${link('course', 'album', 'Course', 'Curso', ['u', 'final'])}${link('practice', 'practice', 'Practice', 'Praticar', ['videos', 'tape', 'review', 'texts'])}${link('words', 'words', 'Words', 'Palavras')}`;
  document.getElementById('who').innerHTML = html`${{ kid: 'Kids', teen: 'Teens', adult: 'Adults' }[state.age]}<span class="sr">, change who is learning</span>`;
  document.getElementById('days').innerHTML = days ? html`${icon('flame')}<span class="sr">Your flame:</span><b>${days}</b><span class="sr">${days === 1 ? 'day' : 'days'}</span>` : '';
}

const trouble = e => {
  console.error(e);
  const page = node(html`<section class="narrow page"><h1>${both('This page did not load', 'Esta página não carregou')}</h1><p>${both('Check your connection and try again.', 'Verifique sua conexão e tente de novo.')}</p><button type="button" class="btn">${both('Try again', 'Tentar de novo')}</button></section>`);
  page.querySelector('button').onclick = go;
  return page;
};

let turn = 0, slow;
async function go() {
  const mine = ++turn, path = location.hash.replace(/^#\/?/, '');
  stop();
  release();
  clearTimeout(slow);
  slow = setTimeout(() => {   // the next page still has to load something: say so, or the tap looks dead
    frame();
    document.body.classList.remove('in-lesson');
    wait.replaceChildren(wait.firstElementChild);   // only the text: go() would take the hidden first screen in it for open
    main.replaceChildren(wait);
  }, 300);
  let page, title = 'Easy to Learn';
  try {
    const found = routes.find(([r]) => r.test(path)) ?? routes[0];
    const open = state.age ? found[1] : pages.welcome;
    if (open === pages.welcome) ahead('course'); else await openCourse();
    page = await open(...(path.match(found[0]) ?? []).slice(1));
    const h = page.querySelector('h1');
    title = `${(h?.querySelector('.two > span') ?? h)?.textContent ?? found[2]} | Easy to Learn`;
  } catch (e) { page = trouble(e); }
  if (mine !== turn) return;
  clearTimeout(slow);
  frame();
  document.title = title;
  document.body.classList.toggle('in-lesson', page.matches('.player, .welcome'));
  document.documentElement.classList.remove('new');
  const there = page.isConnected, focus = there ? document.activeElement : page.querySelector('.screen') ?? main;   // the first screen is there before the app: it stays as the student has left it
  main.replaceChildren(page);
  if (!there) scrollTo(0, 0);
  focus.focus({ preventScroll: true });
}

const noSound = document.getElementById('no-sound');
addEventListener('nosound', () => { noSound.hidden = false; });
document.addEventListener('click', async e => {
  noSound.hidden = true;
  const b = e.target.closest('[data-play]'), r = e.target.closest('[data-reveal]'), a = e.target.closest('a');
  if (a?.hash && a.hash === location.hash) go(); // a link to the page that is already open starts it again
  if (r) {
    const text = r.closest('.line-pt').querySelector('.tr');
    text.hidden = !text.hidden;
    r.setAttribute('aria-expanded', !text.hidden);
  }
  if (e.target.closest('.skip')) { e.preventDefault(); main.focus(); }
  if (!b) return;
  document.querySelectorAll('.playing').forEach(p => p.classList.remove('playing'));
  b.classList.add('playing');
  const ok = await playAll(b.dataset.play.split(' '), undefined, +(b.dataset.rate ?? 1));   // some buttons play several lines
  b.classList.remove('playing');
  if (ok) b.dataset.heard = 1;
});
addEventListener('hashchange', go);
addEventListener('settings', frame);
go();
