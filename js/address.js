// Runs before anything is drawn. Somebody who has not started yet sees the first screen, which is part of index.html, while the app loads.
const root = document.documentElement, asFile = location.protocol === 'file:';
// The Android app opens the course with ?app=android. A course link tapped in another app comes without it. Then the referrer names the app, but a reload can lose that, so the address keeps it.
if (document.referrer.startsWith('android-app://com.creativemindplay.easytolearn')) history.replaceState(null, '', '?app=android' + location.hash);
window.inApp = /[?&]app=android\b/.test(location.search);
root.classList.toggle('app', inApp);
let kept = null;
try { kept = JSON.parse(localStorage.getItem('outloud')); } catch { /* no storage */ }
// The course moved in December 2026. The old address sends everybody to the new one, with the progress this browser keeps there. It travels after the #, which no server sees.
// An icon on the Home Screen of an iPhone or iPad stays at the old address: iOS keeps its progress apart, and would show the new address there as a foreign page.
const OLD = 'https://anderssaints.github.io/';
if (location.href.startsWith(OLD) && !navigator.standalone) location.replace(`https://learn.creativemindplay.com/${location.search}#moved=${encodeURIComponent(JSON.stringify([kept, location.hash]))}`);
else if (location.hash.startsWith('#moved=')) {
  let page;
  try { [window.moved, page] = JSON.parse(decodeURIComponent(location.hash.slice(7))); } catch { /* cut off on the way: opening the old link again brings it */ }
  // Anybody can write such a link, so ask when it does not come from the old address. In the Android app the browser does not say where it comes from.
  if (window.moved && !document.referrer.startsWith(OLD) && !confirm('This link brings progress from the old address of the course. Add it here?\n\nEste link traz o progresso do endereço antigo do curso. Adicionar aqui?')) window.moved = null;
  if (!kept?.age) kept = window.moved;   // js/store.js puts the two together
  history.replaceState(null, '', location.pathname + location.search + (/^#\//.test(page) ? page : ''));   // the page that the old link meant
}
if (inApp && kept?.age === 'kid') kept = null;   // the app is for people aged 13 and over, and it shares the progress of Chrome on the same phone
if (!asFile && !kept?.age) root.classList.add('new');

// The parts of the app load together, but only now: before the first screen can be drawn they would slow it down.
document.head.append(document.getElementById('soon').content);
// Somebody who comes back needs the course list as well. js/course.js takes it from here. A <link rel="preload"> would make Safari load it twice.
if (!asFile && kept?.age) window.early = fetch('data/course.json').then(r => r.ok && r, () => false);

// Opened as a file, browsers block the lessons and YouTube. On a weak connection the app itself may not arrive. Say so instead of showing a page that does nothing.
const tell = () => {
  root.classList.remove('new');
  document.querySelector('#wait > p').textContent = asFile ? 'Open the course through a web address, not as a file. The README file shows how. / Abra o curso por um endereço da web, não como arquivo. O arquivo README mostra como.'
    : 'The course did not load. Check your connection and reload the page. / O curso não carregou. Verifique a conexão e recarregue a página.';
};
if (asFile) addEventListener('DOMContentLoaded', tell);
addEventListener('error', e => { if (e.target.type === 'module') tell(); }, true);

// A tap on Kids, Teens or Adults before the app is here counts: js/store.js takes the age from here, and the app starts on the page that comes next.
addEventListener('click', e => {
  const age = root.classList.contains('new') && e.target.closest('[data-age]')?.dataset.age;
  if (!age || document.querySelector('[name=copy]').files.length) return;   // a saved copy chosen before brings its own age
  window.tapped = age;
  location.hash = age === 'kid' ? '#/' : '#/start';
  root.classList.remove('new');
}, true);
