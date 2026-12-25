// Small helpers for building pages. Everything put into html`` is escaped, unless it is html`` itself.
class Safe extends String {}
const escape = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const show = v => (v == null || typeof v === 'boolean' ? '' : Array.isArray(v) ? v.map(show).join('') : v instanceof Safe ? v : escape(v));
export const html = (parts, ...values) => new Safe(parts.reduce((out, part, i) => out + show(values[i - 1]) + part));

// New content may start below the fold on a small screen.
export const reveal = (el, block = 'nearest') => el.scrollIntoView({ block, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

export function node(markup) {
  const t = document.createElement('template');
  t.innerHTML = String(markup).trim();
  return t.content.firstElementChild;
}

// English first, Portuguese under it. The Portuguese disappears when the student turns help off.
export const both = (en, pt) => html`<span class="two"><span>${en}</span>${pt && html`<span class="pt" lang="pt-BR">${pt}</span>`}</span>`;

const DRAW = {
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  sound: '<path d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  flame: '<path d="M12 3c1 3.500 5.500 5.500 5.500 10.500a5.500 5.500 0 0 1-11 0c0-2 1-3.500 2.200-4.500.3 1.600 1 2.300 1.800 2.500C10 8.500 10.500 5.500 12 3z"/>',
  home: '<path d="m4 11.500 8-7 8 7M6 10v9.500h12V10"/>',
  album: '<path d="M12 6.500c-2-1.500-4.500-2-8-2v13c3.500 0 6 .5 8 2 2-1.500 4.500-2 8-2v-13c-3.500 0-6 .5-8 2zM12 6.500v13"/>',
  practice: '<path d="M4.500 15v-2.500a7.500 7.500 0 0 1 15 0V15"/><rect x="3.500" y="14" width="4" height="6" rx="1.500"/><rect x="16.500" y="14" width="4" height="6" rx="1.500"/>',
  words: '<path d="M5 5h14v9l-5 5H5zM14 19v-5h5"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  translate: '<path d="M3.500 6.500h9M8 4.500v2M5 12.500c3-1 5-3.500 5.500-6M6.500 9c1 2 2.500 3.200 4.500 3.800M12.500 19.500l4-10 4 10M14 16.500h5"/>',
  repeat: '<path d="M5 11V9.500A3.500 3.500 0 0 1 8.500 6H18l-3-3M19 13v1.500a3.500 3.500 0 0 1-3.500 3.500H6l3 3"/>',
  copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 5.500v-1h-11v11h1"/>',
};
export const icon = name => new Safe(`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${DRAW[name]}</svg>`);

// Any element with data-play plays that recording. One listener in app.js serves the whole course.
// Safari deletes what a site saved after 7 days of use without a visit, but not for a site opened from the Home Screen. Only iPhones and iPads have navigator.standalone.
export const homeScreen = () => navigator.standalone === false && html`<p class="note">${both('On an iPhone or iPad, tap Share, then Add to Home Screen, and always open the course from that icon. In the browser, your progress can disappear after 7 days without practice. Already started? First save a copy in Settings, then load it in the new icon.', 'No iPhone ou iPad, toque em Compartilhar, depois em Adicionar à Tela de Início, e abra o curso sempre por esse ícone. No navegador, seu progresso pode sumir depois de 7 dias sem praticar. Já começou? Antes, salve uma cópia em Ajustes e depois carregue no novo ícone.')}</p>`;

export const audio = (src, label = 'Listen', more = '') => html`<button type="button" class="play ${more}" data-play="${src}" aria-label="${label}">${icon('sound')}</button>`;
export const audios = (src, label) => html`<span class="plays">${audio(src, label)}<button type="button" class="play slow" data-play="${src}" data-rate="0.7" aria-label="${label ?? 'Listen'}, slowly">${icon('sound')}<small>slow</small></button></span>`;

// A translation that stays hidden until the student asks for it.
export const hidden = pt => pt && html`<button type="button" class="ask-pt" data-reveal aria-expanded="false" aria-label="Show the Portuguese">${icon('translate')}</button><span class="tr" lang="pt-BR" hidden>${pt}</span>`;

export const picture = (id, className = '') => html`<img class="${className}" src="img/${id}.webp" alt="" width="320" height="320" loading="lazy">`;

// Pictures for the kids: an emoji, or a small drawing for ideas no emoji shows (@in, @tall, @first).
const BOX = (x, y, w = 32) => `<rect x="${x}" y="${y}" width="${w}" height="22" rx="2" fill="#f2a71b"/><path d="M${x} ${y + 7}h${w}"/>`, BALL = (x, y, r = 10, c = '#d9433a') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const TREE = (x, h, c) => `<path d="M${x} 58v-14"/><ellipse cx="${x}" cy="${48 - h / 2}" rx="${h > 30 ? 12 : 8}" ry="${h / 2}" fill="${c}"/>`, OFF = '#d5dcda';
const PLACE = (n, mark) => `<rect x="14" y="6" width="36" height="36" rx="7" fill="#2a8f96"/>${mark}` + [0, 1, 2, 3].map(i => BALL(11 + i * 14, 54, 4.5, i === n ? '#2a8f96' : OFF)).join('');
const digit = n => `<text x="32" y="34" text-anchor="middle" font-size="28" font-weight="800" fill="#fff" stroke="none">${n}</text>`;
const IDEAS = {
  '@in': `<path d="M16 34l6-9h20l6 9" fill="#c9850f"/>${BALL(32, 28)}${BOX(16, 34)}`, '@on': BALL(32, 22) + BOX(16, 32), '@under': `${BALL(32, 47)}<path d="M8 22h48v6H8zM13 28v29M51 28v29" fill="#f2a71b"/>`,
  '@behind': BALL(44, 26, 11) + BOX(10, 30), '@next to': BOX(5, 35, 28) + BALL(48, 47), '@big': BALL(24, 34, 21) + BALL(55, 50, 5, OFF), '@small': BALL(24, 34, 21, OFF) + BALL(55, 50, 5),
  '@table': '<path d="M12 36v20M52 36v20M22 36v11M42 36v11"/><path d="M15 25h34l8 11H7z" fill="#f2a71b"/>', '@desk': '<rect x="11" y="10" width="7" height="15" fill="#d9433a"/><rect x="18" y="14" width="7" height="11" fill="#2a8f96"/><path d="M11 32v25"/><rect x="35" y="32" width="19" height="24" fill="#c9850f"/><path d="M35 44h19M42 38h5M42 50h5"/><rect x="6" y="25" width="52" height="7" rx="2" fill="#f2a71b"/>',
  '@sky': '<rect x="5" y="9" width="54" height="46" rx="8" fill="#8fcfe6"/><path d="M17 44a6 6 0 0 1 1-12 9 9 0 0 1 17-1 6.500 6.500 0 0 1 4 13z" fill="#fff"/><path d="M38 21q3-4 6 0 3-4 6 0M22 20q2-3 4.500 0 2.500-3 4.500 0"/>', '@dirty': '<path d="M23 9 7 18l6 11 6-3v30h26V26l6 3 6-11-16-9a9.500 7 0 0 1-18 0z" fill="#fff"/><g fill="#8a5a2b" stroke="none"><circle cx="28" cy="30" r="4.500"/><circle cx="37" cy="40" r="6"/><circle cx="25" cy="47" r="3.500"/><circle cx="39" cy="27" r="2.500"/><circle cx="48" cy="20" r="3"/></g>',
  '@tall': TREE(20, 40, '#3c9a5f') + TREE(46, 18, OFF), '@first': PLACE(0, digit(1)), '@then': PLACE(1, digit(2)), '@next': PLACE(2, digit(3)), '@finally': PLACE(3, '<path d="M25 37V12M25 13h16l-4 6 4 6H25" fill="#fff" stroke="#fff"/>'),
};
export const pic = e => html`<span class="big-pic">${IDEAS[e] ? new Safe(`<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="#17343a" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${IDEAS[e]}</svg>`) : e}</span>`;

// The task of a screen, with the face of the one who speaks when there is one.
export const heading = s => html`<h2 class="${s.face ? 'faced' : ''}">${s.face && picture(s.face, 'face')}${both(...s.ask)}</h2>`;

export function say(text) {
  const live = document.getElementById('live');
  live.textContent = '';
  live.textContent = text;
}
