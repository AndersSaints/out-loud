// Comparing what a student wrote or said with the right sentence.
// A list with no built-in names in it, so that words like "at", "find" or "constructor" are not found by accident.
const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const LONG = Object.assign(Object.create(null), NUMBERS, { 100: 'one hundred', '1st': 'first', '2nd': 'second', '3rd': 'third', "i'm": 'i am', "you're": 'you are', "we're": 'we are', "they're": 'they are', "won't": 'will not', "can't": 'can not', cannot: 'can not', "let's": 'let us', gonna: 'going to', wanna: 'want to', gotta: 'got to', kinda: 'kind of', okay: 'ok', yeah: 'yes', "it's": 'it is', "that's": 'that is', "he's": 'he is', "she's": 'she is', "what's": 'what is', "there's": 'there is' });
'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((t, i) => NUMBERS.slice(0, 10).forEach((n, j) => (LONG[(i + 2) * 10 + j] = j ? `${t} ${n}` : t)));

export const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
const spread = w => (LONG[w] ?? w.replace(/n't$/, ' not').replace(/'ll$/, ' will').replace(/'ve$/, ' have').replace(/'re$/, ' are').replace(/'/g, '')).split(' ');

export const sameText = (a, b) => plain(a).flatMap(spread).join(' ') === plain(b).flatMap(spread).join(' ');

// For each word of the target: was it heard, in the right order, in the best of the guesses?
export function heardWords(target, guesses) {
  const words = plain(target);
  let best = words.map(() => false);
  for (const g of guesses) {
    const said = plain(g.replace(/\$([\d.,]*\d)/g, '$1 dollars').replace(/%/g, ' percent')).flatMap(spread), want = words.map(spread);
    const table = Array.from({ length: want.length + 1 }, () => Array(said.length + 1).fill(0));
    const fits = (i, j) => want[i].every((w, k) => said[j + k] === w);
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

// One wrong, missing or extra letter for every six is a spelling slip, not a wrong answer.
export function almost(a, b) {
  const [x, y] = [a, b].map(t => plain(t).join(' '));
  let row = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const last = row;
    row = [i];
    for (let j = 1; j <= y.length; j++) row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (x[i - 1] !== y[j - 1]));
  }
  return row[y.length] <= Math.floor(y.length / 6);
}
