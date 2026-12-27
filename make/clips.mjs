// node make/clips.mjs > clips.json : every recording the lessons need, with its text and voice
import fs from 'node:fs';
import { clips } from '../js/clips.js';

const data = new URL('../data/', import.meta.url), out = [['tape', fs.readFileSync(new URL('tape.txt', import.meta.url), 'utf8').trim(), 'tape']];
for (const f of fs.readdirSync(data).filter(f => /^([abc]\d|k)-(\d\d|test)\.json$/.test(f)).sort()) {
  let u;
  try { u = JSON.parse(fs.readFileSync(new URL(f, data), 'utf8')); } catch (e) { console.error(`data/${f}: ${e.message}`); process.exit(1); }
  for (const [name, text, voice] of clips(u)) out.push([`${u.id}/${name}`, text, voice]);
}
process.stdout.write(JSON.stringify(out));
