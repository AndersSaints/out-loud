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
export const GO_ON = both('Continue', 'Continuar');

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
  right: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  pause: '<path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" fill="currentColor"/>',
  again: '<path d="M4.500 5v5h5M5 10a7.500 7.500 0 1 1-.500 4"/>',
  pen: '<path d="M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500zM13.500 7l3.500 3.500"/>',
  blocks: '<rect x="3.500" y="4" width="8" height="7" rx="1.500"/><rect x="12.500" y="13" width="8" height="7" rx="1.500"/><path d="M15 7.500h3.500V10M9 16.500H5.500V14"/>',
  star: '<path d="m12 3.500 2.600 5.300 5.900.900-4.300 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800-4.300-4.100 5.900-.900z"/>',
  copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 5.500v-1h-11v11h1"/>',
};
export const icon = name => new Safe(`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${DRAW[name]}</svg>`);

// Safari deletes what a site saved after 7 days of use without a visit, but not for a site opened from the Home Screen. Only iPhones and iPads have navigator.standalone.
export const homeScreen = () => navigator.standalone === false && html`<p class="note">${both('On an iPhone or iPad, tap Share, then Add to Home Screen, and always open the course from that icon. In the browser, your progress can disappear after 7 days without practice. Already started? First save a copy in Settings, then open the course from the new icon and load the copy.', 'No iPhone ou iPad, toque em Compartilhar, depois em Adicionar à Tela de Início, e abra o curso sempre por esse ícone. No navegador, seu progresso pode sumir depois de 7 dias sem praticar. Já começou? Antes, salve uma cópia em Ajustes. Depois abra o curso pelo novo ícone e carregue a cópia.')}</p>`;

// Any element with data-play plays that recording. One listener in app.js serves the whole course.
export const audio = (src, label = 'Listen', more = '') => html`<button type="button" class="play ${more}" data-play="${src}" aria-label="${label}">${icon('sound')}</button>`;
// The large one; it plays by itself when its screen opens.
export const big = (src, label = 'Listen again', auto = true) => html`<button type="button" class="play big" data-play="${src}" ${auto ? html`data-auto` : ''} aria-label="${label}">${icon('sound')}</button>`;
export const slowly = src => html`<button type="button" class="play slow" data-play="${src}" data-rate="0.7" aria-label="Listen slowly">${both('slow', 'devagar')}</button>`;
export const audios = (src, label) => html`<span class="plays">${audio(src, label)}${slowly(src)}</span>`;

// English with a button that shows the Portuguese. The button stays on the line of the last word.
export const line = (en, pt) => {
  if (!pt) return en;
  const [, start, last] = String(en).match(/^([^]*?)(\S*)$/);
  return html`<span class="line-pt">${start}<span class="keep">${last}<button type="button" class="ask-pt" data-reveal aria-expanded="false" aria-label="Show the Portuguese">${icon('translate')}</button></span><span class="tr" lang="pt-BR" hidden>${pt}</span></span>`;
};

// Every picture was drawn for the course: covers and scenes are 4:3, words, movements and faces are square. alt stays empty where the text says the same.
const img = (src, w, h, className, alt = '') => html`<img class="${className}" src="img/${src}.webp" alt="${alt}" width="${w}" height="${h}" loading="lazy">`;
export const cover = (id, className = '') => img(id, 896, 672, `cover ${className}`);
export const square = (id, className = '', alt) => img(id, 640, 640, `square ${className}`, alt);
export const face = (who, className = '') => img(`face/${who}`, 256, 256, `face ${className}`);
// A sentence next to the face of the person who says it.
export const says = (who, text, pt, src, label) => html`<div class="says">${who && face(who)}<div><p class="sentence" lang="en">${line(text, pt)}</p>${audios(src, label)}</div></div>`;
// A line of a conversation. who: the face, when it is not the name itself.
export const bubble = ([name, en, pt, src], side, who = name.toLowerCase()) => html`<li class="bubble ${side}">${face(who)}<div><b>${name}</b><p lang="en">${line(en, pt)}</p></div>${audio(src, 'Play this line')}</li>`;
// The picture of a word: "next to" is img/w/next-to.webp.
export const wordPicture = word => `w/${word.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

export const heading = s => html`<h2>${both(...s.ask)}</h2>`;

export function say(text) {
  const live = document.getElementById('live');
  live.textContent = '';
  live.textContent = text;
}
