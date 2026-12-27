// Comparing what a student wrote or said with the right sentence.
// A list with no built-in names in it, so that words like "at", "find" or "constructor" are not found by accident.
const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const LONG = Object.assign(Object.create(null), NUMBERS, { 100: 'one hundred', '30th': 'thirtieth', '31st': 'thirty first', "i'm": 'i am', "you're": 'you are', "we're": 'we are', "they're": 'they are', "won't": 'will not', "can't": 'can not', cannot: 'can not', "let's": 'let us', gonna: 'going to', wanna: 'want to', gotta: 'got to', kinda: 'kind of', okay: 'ok', yeah: 'yes', alright: 'all right', goodnight: 'good night', goodbye: 'good bye', anymore: 'any more', email: 'e mail', emails: 'e mails', wifi: 'wi fi', tshirt: 't shirt', tshirts: 't shirts', grey: 'gray', programme: 'program', programmes: 'programs', licence: 'license', pyjamas: 'pajamas', maths: 'math', learnt: 'learned', burnt: 'burned', dreamt: 'dreamed', spelt: 'spelled', smelt: 'smelled' });
'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((t, i) => NUMBERS.slice(0, 10).forEach((n, j) => (LONG[(i + 2) * 10 + j] = j ? `${t} ${n}` : t)));
'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ').forEach((w, i) => {
  const end = ['st', 'nd', 'rd'][i] ?? 'th';
  LONG[i + 1 + end] = w;
  if (i < 9) LONG[i + 21 + end] = `twenty ${w}`;
});
// British spelling is right too. Both sides are changed the same way, so it does no harm that "promise" becomes "promize".
const BRITISH = [[/^practis/, 'practic'], [/^(\w{3,}[iy])s(e[ds]?|ers?|ing|ations?)$/, '$1z$2'], [/^(\w{3,})our/, '$1or'], [/^(\w{2,}[tb])re(s?)$/, '$1er$2'], [/^(\w{3,}[ae]l)l(ed|ing|ers?)$/, '$1$2'], [/^mum(s?)('|$)/, 'mom$1$2']];

export const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
const IS = /^(he|she|it|that|what|who|where|when|how|why|there|here|everyone|everybody|someone|somebody|nobody|everything|something|nothing)'s$/;
// A word as the list of words it stands for. Some short forms are open: "he's" is "he is" or "he has", "I'd" is "I would" or "I had".
const spread = word => {
  const w = BRITISH.reduce((x, [from, to]) => x.replace(from, to), word);
  const end = w.match(IS) ? [['is', 'has']] : /.'d$/.test(w) ? [['would', 'had']] : null;
  if (end) return [[w.replace(/'[sd]$/, '')], ...end];
  return (LONG[w] ?? w.replace(/n't$/, ' not').replace(/'ll$/, ' will').replace(/'ve$/, ' have').replace(/'re$/, ' are').replace(/'/g, '')).split(' ').map(x => [x]);
};
const slots = t => plain(t).flatMap(w => spread(w));
const fit = (a, b) => a.some(x => b.includes(x));

// Is the phrase in the text? "not only ... but also" may have words in the gap.
export const contains = (text, phrase) => { const t = slots(text); return phrase.split('...').map(slots).every(p => !p.length || t.some((_, i) => p.every((s, k) => t[i + k] && fit(s, t[i + k])))); };

export const sameText = (a, b) => { const x = slots(a), y = slots(b); return x.length === y.length && x.every((s, i) => fit(s, y[i])); };

// For each word of the target: was it heard, in the right order, in the best of the guesses?
export function heardWords(target, guesses) {
  const words = plain(target);
  let best = words.map(() => false);
  for (const g of guesses) {
    const said = slots(g.replace(/\$([\d.,]*\d)/g, '$1 dollars').replace(/%/g, ' percent')), want = words.map(w => spread(w));
    const table = Array.from({ length: want.length + 1 }, () => Array(said.length + 1).fill(0));
    const fits = (i, j) => want[i].every((s, k) => said[j + k] && fit(s, said[j + k]));
    for (let i = want.length - 1; i >= 0; i--)
      for (let j = said.length - 1; j >= 0; j--)
        table[i][j] = Math.max(table[i + 1][j], table[i][j + 1], fits(i, j) ? 1 + (table[i + 1][j + want[i].length] ?? 0) : 0);
    const hit = words.map(() => false);
    for (let i = 0, j = 0; i < want.length && j < said.length;) {
      if (fits(i, j) && table[i][j] === 1 + (table[i + 1][j + want[i].length] ?? 0)) { hit[i] = true; j += want[i].length; i++; }
      else if (table[i + 1][j] >= table[i][j + 1]) i++;
      else j++;
    }
    if (hit.filter(Boolean).length > best.filter(Boolean).length) best = hit;
  }
  return best;
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Hide a word (or any form of it) inside its example sentence. Returns null when it is not there.
export function hideWord(word, sentence) {
  const forms = word.split('/').map(f => f.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
  for (const f of forms) {
    const m = new RegExp(`(^|[^\\w'])${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w'])`, 'i').exec(sentence);
    if (!m) continue;
    const at = m.index + m[1].length;
    return { before: sentence.slice(0, at), word: sentence.slice(at, at + f.length), after: sentence.slice(at + f.length) };
  }
  return null;
}

// How many letters are wrong, missing or too many.
function distance(x, y) {
  let row = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const last = row;
    row = [i];
    for (let j = 1; j <= y.length; j++) row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (x[i - 1] !== y[j - 1]));
  }
  return row[y.length];
}

// One wrong letter for every six is a spelling slip, not a wrong answer.
export function almost(a, b) {
  const [x, y] = [a, b].map(t => plain(t).join(' '));
  return distance(x, y) <= Math.floor(y.length / 6);
}

// A sentence the student had to change or correct. Short forms, capitals and punctuation do not matter, unless they are what was wrong in the given sentence.
const tidy = t => t.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const SAME = [sameText, (a, b) => plain(a).join(' ') === plain(b).join(' '), (a, b) => [tidy(a), tidy(a).replace(/\.$/, '')].includes(tidy(b))];
// Returns "right", "slip" (only a missing apostrophe, or a letter in a word that was not the point) or null.
export function typed(input, answers, given = '') {
  const level = [0, 1].find(l => !answers.some(a => SAME[l](a, given))) ?? 2;
  if (answers.some(a => SAME[level](a, input))) return 'right';
  if (level) return null;
  const bare = t => plain(t).join(' ').replace(/'/g, ''), was = plain(given), mine = plain(input);
  const slip = a => { const want = plain(a); return want.length === mine.length && want.every((w, i) => w === mine[i] || (was.includes(w) && w.length > 3 && distance(w, mine[i]) === 1)); };
  return answers.some(a => !answers.some(x => bare(x) === bare(given)) && (bare(a) === bare(input) || slip(a))) ? 'slip' : null;
}
