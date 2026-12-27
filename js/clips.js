// Every recording a lesson needs: [file name, text, voice]. The audio builder and the pages share this list.
// "voices" in a lesson names the lines that somebody else says: {"x0":"tico"}, or {"r":"nina"} for the whole story.
const say = { 'am / is / are': 'I am, you are, it is.', 'a / an': 'a cup, an egg', 'himself / herself': 'himself, herself', 'thanks / thank you': 'Thanks! Thank you!' };
const clean = t => say[t] ?? t.replace(/…/g, '...').replace(/([.!?])\s*\/\s*/g, '$1 ').replace(/\s*\/\s*/g, ', ');

const CAST = { Tico: 'tico', Max: 'max', Bia: 'girl', Lucas: 'boy', Rosa: 'rosa' };   // the people of the kids' stories

export function clips(u) {
  const out = [], n = Number(u.id.slice(3)), add = (file, text, voice) => out.push([file, clean(text), u.voices?.[file] ?? u.voices?.[file.match(/^[a-z]+/)[0]] ?? voice]);
  const turn = i => (i % 2 ? 'leo' : 'nina');
  if (!u.words) { spoken(u, add); return out; }   // the test at the end of a level
  u.words.forEach((w, i) => add(`w${i}`, w[0], 'word'));

  if (u.id[0] === 'k') {
    u.words.forEach((w, i) => { add(`x${i}`, w[2], 'nina'); add(`z${i}`, w[0], 'maxword'); });
    u.phrases.forEach((p, i) => add(`c${i}`, p[0], 'nina'));
    u.story.lines.forEach((l, i) => add(`l${i}`, l[1], CAST[l[0]] ?? 'nina'));
    u.story.quiz.forEach((q, i) => add(`q${i}`, q[0], 'nina'));
    u.move.forEach((m, i) => add(`m${i}`, m[0], 'tico'));
    u.chant.forEach((l, i) => add(`h${i}`, l, turn(i)));
    u.sound.words.forEach((w, i) => add(`y${i}`, [w].flat()[0], 'word'));
    add('y', u.sound.say, 'nina');
    u.talk.forEach((t, i) => { add(`t${i}`, t[0], 'tico'); add(`a${i}`, t[2], n % 2 ? 'girl' : 'boy'); });
    u.riddles.forEach((r, i) => add(`g${i}`, r[0], ['tico', 'girl', 'boy', 'nina', 'leo', 'grace'][i]));
    u.read.lines.forEach(([l], i) => { const [, name, words] = l.match(/^(Tico|Max|Bia|Lucas|Rosa): (.+)/) ?? []; add(`e${i}`, words ?? l, CAST[name] ?? u.read.voice); });   // in a chat everybody reads their own lines
    u.read.quiz.forEach((q, i) => add(`f${i}`, q[0], 'nina'));
    return out;
  }

  const narrator = ['grace', 'nina', 'leo'][n % 3], { styles } = u.sound, whole = u.id === 'c2-02' ? 'deadpan' : ['pause', 'melody', 'mood', 'soft'].find(s => s === styles?.[0]);
  const readers = ['leo', 'nina', 'grace'];
  u.words.forEach((w, i) => add(`x${i}`, w[2], i < (u.first ?? i + 1) ? readers[i % 3] : somebody(w[2], readers, i)));
  u.chunks.forEach((c, i) => add(`c${i}`, c[0], turn(i)));
  u.scene.lines.forEach((l, i) => add(`l${i}`, l[1], l[0].toLowerCase()));
  u.pattern.table.forEach((t, i) => add(`t${i}`, t[0], turn(i)));
  u.sound.pairs.forEach((p, i) => p.forEach((t, j) => add(`p${i}${'ab'[j]}`, t, styles?.[j] ?? (/\s/.test(t) ? 'nina' : 'word'))));
  u.sound.say.forEach((s, i) => add(`s${i}`, s, whole ?? turn(i)));
  u.story.text.forEach((p, i) => add(`r${i}`, p[0], narrator));
  ['teen', 'adult'].forEach((who, j) => {
    u.speak[who].ask.forEach((q, i) => add(`q${who[0]}${i}`, q, ['leo', 'grace'][j]));
    add(`m${who[0]}`, u.speak[who].model, ['nina', 'leo'][j]);
  });
  if (u.listening) more(u, add);
  return out;
}

// Nobody talks about Leo with the voice of Leo.
const somebody = (text, voices, i) => [0, 1, 2].map(k => voices[(i + k) % voices.length]).find(v => !text.toLowerCase().includes(v));

// The recordings of the longer units.
const ASKERS = ['maya', 'sam', 'leo', 'walter', 'priya', 'nina', 'kate', 'grace'];   // Nina answers the even ones, Leo the others
export const partnerOf = (u, i) => u.voices?.['e' + 'ab'[i]] ?? (u.conversations[i].partner === ['nina', 'leo'][i] ? ['leo', 'nina'][i] : ['nina', 'leo'][i]);   // who says the model answers of the student
function more(u, add) {
  const { grammar, listening, reading, writing, book } = u, talk = (list, name) => list.forEach(([q, , a], i) => { add(`${name}${i}a`, q, ['grace', 'leo'][i]); add(`${name}${i}b`, a, ['leo', 'nina'][i]); });
  grammar.forEach((g, n) => {
    g.table.forEach((t, i) => add(`t${'ab'[n]}${i}`, t[0], somebody(t[0], ['nina', 'leo'], i) ?? 'grace'));
    g.oral.items.forEach(([cue, answer], i) => { add(`d${'ab'[n]}${i}a`, cue, somebody(cue, ['leo', 'grace'], n)); add(`d${'ab'[n]}${i}b`, answer, somebody(answer, ['nina', 'leo'], n)); });
  });
  listening.forEach((l, n) => {
    l.before.forEach((w, i) => add(`v${'ab'[n]}${i}`, w[0], 'word'));
    talk(l.talk, `n${'ab'[n]}`);
  });
  reading.before.forEach((w, i) => add(`vr${i}`, w[0], 'word'));
  reading.text.forEach(([p, , spoken], i) => add(`ra${i}`, spoken ?? p, reading.voice));
  talk(reading.talk, 'nr');
  writing.model.forEach((m, i) => add(`wa${i}`, m[2], 'nina'));
  spoken(u, add);
  book.text.forEach((p, i) => add(`ba${i}`, p[0], book.voice));
  book.words.forEach((w, i) => add(`vk${i}`, w[0], 'word'));
  add('bn', book.next[0], book.voice);
}

// What people say to each other and to the student.
function spoken(u, add) {
  u.listening.forEach((l, n) => l.lines.forEach(([name, text], i) => add(`l${'ab'[n]}${i}`, text, l.people[name])));
  u.conversations.forEach((c, n) => {
    [...c.turns, c.end].forEach((t, i) => add(`c${'ab'[n]}${i}`, t[0], c.partner));
    c.turns.forEach((t, i) => add(`e${'ab'[n]}${i}`, t[3], partnerOf(u, n)));
  });
  u.fluency.questions.forEach(([q, , a], i) => { add(`fa${i}`, q, ASKERS[i]); add(`fb${i}`, a, ['nina', 'leo'][i % 2]); });
  add('fm', u.fluency.talk.model, 'nina');
}

// Whose face stands next to a recording: always the one who is heard. Nina reads the single words and all the special readings (pause, melody, mood).
const PEOPLE = ['nina', 'leo', 'grace', 'arthur', 'clara', 'maya', 'sam', 'walter', 'priya', 'george', 'kate', 'tico', 'max', 'girl', 'boy', 'rosa'], OTHER = { maxword: 'max', british: null, american: null };
export const faces = u => Object.fromEntries(clips(u).map(([file, , voice]) => [`${u.id}/${file}`, voice in OTHER ? OTHER[voice] : PEOPLE.includes(voice) ? voice : 'nina']));
