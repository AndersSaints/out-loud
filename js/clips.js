// Every recording a lesson needs: [file name, text, voice]. The audio builder and the pages share this list.
const say = { 'am / is / are': 'I am, you are, it is.', 'a / an': 'a cup, an egg', 'himself / herself': 'himself, herself', 'thanks / thank you': 'Thanks! Thank you!' };
const clean = t => say[t] ?? t.replace(/…/g, '...').replace(/([.!?])\s*\/\s*/g, '$1 ').replace(/\s*\/\s*/g, ', ');

export function clips(u) {
  const out = [], n = Number(u.id.slice(3)), add = (file, text, voice) => out.push([file, clean(text), voice]);
  const turn = i => (i % 2 ? 'leo' : 'nina');
  u.words.forEach((w, i) => add(`w${i}`, w[0], 'word'));

  if (u.id[0] === 'k') {
    u.words.forEach((w, i) => { add(`x${i}`, w[3], 'nina'); add(`z${i}`, w[0], 'maxword'); });
    u.phrases.forEach((p, i) => add(`c${i}`, p[0], 'nina'));
    u.story.lines.forEach((l, i) => add(`l${i}`, l[1], { Tico: 'tico', Max: 'max' }[l[0]] ?? 'nina'));
    u.story.quiz.forEach((q, i) => add(`q${i}`, q[0], 'nina'));
    u.move.forEach((m, i) => add(`m${i}`, m[0], 'tico'));
    u.chant.forEach((l, i) => add(`h${i}`, l, turn(i)));
    u.sound.words.forEach((w, i) => add(`y${i}`, w[0], 'word'));
    add('y', u.sound.say, 'nina');
    u.talk.forEach((t, i) => { add(`t${i}`, t[0], 'tico'); add(`a${i}`, t[2], 'nina'); });
    return out;
  }

  const narrator = ['grace', 'nina', 'leo'][n % 3], { styles } = u.sound, whole = u.id === 'c2-02' ? 'deadpan' : ['pause', 'melody', 'mood', 'soft'].find(s => s === styles?.[0]);
  u.words.forEach((w, i) => add(`x${i}`, w[2], ['leo', 'nina', 'grace'][i % 3]));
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
  return out;
}
