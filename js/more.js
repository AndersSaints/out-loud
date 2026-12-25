// Practice, videos, the tape, the plan, settings and the level test.
import { html, node, both, icon, hidden, homeScreen } from './ui.js';
import { state, save, finishStep, isCopy } from './store.js';
import { course, load, levels, isKid, unitsOf, nextUnit, levelOf, stepsOf } from './course.js';
import { player } from './lesson.js';
import { rows } from './screens.js';
import { voice } from './voice.js';

import { clipPlayer } from './video.js';

const minutes = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const videoLevels = () => (isKid() ? ['k1', 'k2', 'k3'] : ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']);

export async function practice() {
  const kid = isKid();
  return node(html`<div class="wrap page"><h1>${both('Practice', 'Praticar')}</h1>
    <ul class="doors">
      <li><a href="#/videos"><b>${both('Shadow real videos', 'Repetir vídeos do YouTube')}</b><span>${both('Copy short pieces of real speech.', 'Copie trechos curtos de fala real.')}</span></a></li>
      <li><a href="#/review"><b>${both('Review words', 'Revisar palavras')}</b><span>${both('The words that are due today.', 'As palavras que voltam hoje.')}</span></a></li>
      ${!kid && html`<li><a href="#/tape"><b>${both('The tape', 'A fita')}</b><span>${both('One real recording. How much do you understand today?', 'Uma gravação de verdade. Quanto você entende hoje?')}</span></a></li>`}
    </ul>
    <h2>${both(kid ? 'All the sounds' : 'All the sounds of the course', 'Todos os sons do curso')}</h2>
    ${levels(kid).map(l => html`<section data-level="${l.id}" class="sounds"><h3>${l.name}</h3><ul>${unitsOf(l.id).map(u => html`<li><a href="#/u/${u.id}/${kid ? 'sing' : 'sound'}">${u.sound}</a></li>`)}</ul></section>`)}</div>`);
}

// YouTube asks every site that uses its player to link to these.
const terms = () => { const link = (to, text) => html`<a href="${to}" target="_blank" rel="noopener">${text}</a>`, yt = 'https://www.youtube.com/t/terms', google = 'https://policies.google.com/privacy';
  return both(html`By using the videos you accept the ${link(yt, 'YouTube Terms of Service')} and the ${link(google, 'Google Privacy Policy')}.`, html`Ao usar os vídeos, você aceita os ${link(yt, 'Termos de Serviço do YouTube')} e a ${link(google, 'Política de Privacidade do Google')}.`); };

export async function videos() {
  const list = await load('videos'), at = isKid() ? '' : levelOf(nextUnit().id).id;
  return node(html`<div class="wrap page"><h1>${both('Shadow real videos', 'Repetir vídeos reais')}</h1>
    <p class="lead">${both('Listen to a short piece, speak with the voice, then say it alone. Five pieces per video.', 'Ouça um trecho curto, fale junto com a voz e depois sem ajuda. Cinco trechos por vídeo.')}</p>
    ${!Object.keys(state.clips).length && html`<p>${terms()}</p>`}
    ${videoLevels().map(l => html`<section data-level="${l}"><h2>${course.levels.find(x => x.id === l).name}${l === at && html` <small class="tag">${both('your level', 'seu nível')}</small>`}</h2>
      <ul class="videos">${list.filter(v => v.level === l).map(v => html`<li><a href="#/videos/${v.id}"><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy"><b lang="en">${v.title.split(' | ')[0]}</b><small>${v.channel}, ${minutes(v.seconds)}${state.clips[v.id] && html` ${icon('check')} ${state.clips[v.id].length}/5`}</small></a></li>`)}</ul></section>`)}</div>`);
}

export async function video(id) {
  const v = (await load('videos')).find(x => x.id === id);
  if (!v) return videos();
  const page = node(html`<article class="wrap page video" data-level="${v.level}">
    <p><a href="#/videos">${both('All videos', 'Todos os vídeos')}</a></p><h1 lang="en">${v.title.split(' | ')[0]}</h1><p>${v.channel}. ${v.about[0]} ${hidden(v.about[1])}</p>
    ${isKid() && html`<p class="note">${both('Watch with an adult.', 'Assista com um adulto.')}</p>`}
    <div class="frame"><div id="yt"></div></div>
    <div class="clip-nav" role="group" aria-label="Pieces">${v.clips.map((c, i) => html`<button type="button" class="chip" data-clip="${i}">${both(`Piece ${i + 1}`)}</button>`)}</div>
    <p class="coach tip"></p>
    <div class="modes"><button type="button" class="btn" data-mode="listen">${icon('sound')}${both('Listen', 'Ouvir')}</button><button type="button" class="btn plain" data-mode="with">${icon('repeat')}${both('Speak with it', 'Falar junto')}</button><button type="button" class="btn plain" data-mode="echo">${icon('mic')}${both('Repeat after it', 'Repetir depois')}</button>
      <label class="chip"><input type="checkbox" class="slowly">${both('Slowly', 'Devagar')}</label></div>
    <p class="coach state" aria-live="polite"></p>
    <h2>${both('Hear yourself', 'Ouça a sua voz')}</h2><div class="self"></div>
    <h2>${both('What to copy from this speaker', 'O que copiar deste falante')}</h2><p>${both(...v.copy)}</p>
    <h2>${both('Answer aloud', 'Responda em voz alta')}</h2><ul class="can">${v.talk.map(q => html`<li>${both(...q)}</li>`)}</ul></article>`);
  page.querySelector('.self').append(voice({ seconds: 60 }));
  clipPlayer(page, v, piece => {
    state.clips[id] = [...new Set([...state.clips[id] ?? [], piece])];
    finishStep(null, null, 0, 'video');
  });
  return page;
}

export function tape() {
  const words = course.tape, sure = ([, key]) => !key || state.words[key] || key.slice(0, 2) < (state.level ?? 'a1');
  const known = words.filter(sure).length;
  const page = node(html`<section class="wrap page tape"><h1>${both('The tape', 'A fita')}</h1>
    <p class="lead">${both('Harbor Street, 1987. A man called Arthur left this message, and it was never delivered.', 'Harbor Street, 1987. Um homem chamado Arthur deixou esta mensagem, e ela nunca foi entregue.')}</p>
    <p><button type="button" class="btn" data-play="tape">${icon('play')}${both('Play the tape', 'Tocar a fita')}</button></p>
    <p class="share"><b>${Math.round((known / words.length) * 100)}%</b> ${both('of its words are words you have learned.', 'das palavras dela você já aprendeu.')}</p>
    <p class="transcript" lang="en">${words.map(w => (sure(w) ? html`<span>${w[0]}</span> ` : html`<span class="blank"><span class="sr">unknown word</span>${'\u2002'.repeat(Math.ceil(w[0].length / 2))}</span> `))}</p>
    <p>${both('The rest appears as you learn. Come back at the end of every level.', 'O resto aparece conforme você aprende. Volte no fim de cada nível.')}</p></section>`);
  return page;
}

export function plan() {
  const hours = l => Math.round(unitsOf(l.id).reduce((n, u) => n + stepsOf(u).reduce((m, s) => m + s.min, 0), 0) / 60), main = levels(false), total = main.reduce((n, l) => n + hours(l), 0);
  return node(html`<article class="wrap page prose"><h1>${both('How long until I speak well?', 'Quanto tempo até falar bem?')}</h1>
    <p>${both(`This course holds about ${total} hours of guided lessons. Cambridge English counts about 200 hours of study to finish A2, and about 200 more for each level after that. The rest comes from what you do in English every day.`, `Este curso tem cerca de ${total} horas de lições guiadas. O Cambridge English calcula cerca de 200 horas de estudo para terminar o A2 e mais umas 200 para cada nível seguinte. O resto vem do que você faz em inglês todo dia.`)}</p>
    <div class="scroll"><table><thead><tr><th>${both('Level', 'Nível')}</th><th>${both('Lessons here', 'Lições aqui')}</th><th>${both('Words you know in everyday speech', 'Palavras conhecidas na fala do dia a dia')}</th><th>${both('At one hour a day', 'Com uma hora por dia')}</th></tr></thead>
      <tbody>${main.map(l => html`<tr data-level="${l.id}"><td><b>${l.name}</b></td><td>${hours(l)} h</td><td>${l.coverage}%</td><td>${both(...l.when)}</td></tr>`)}</tbody></table></div>
    <h2>${both('One hour a day', 'Uma hora por dia')}</h2>
    <ol class="can"><li>${both('5 minutes: review your words.', '5 minutos: revise suas palavras.')}</li><li>${both('10 minutes: one or two steps of a unit.', '10 minutos: uma ou duas etapas de uma unidade.')}</li><li>${both('10 minutes: shadow a video or a scene.', '10 minutos: repita um vídeo ou uma cena.')}</li><li>${both('15 minutes: talk, with a person or with an AI in voice mode.', '15 minutos: converse com uma pessoa ou com uma IA no modo de voz.')}</li><li>${both('20 minutes: series, music, games or podcasts in English that you enjoy.', '20 minutos: séries, músicas, jogos ou podcasts em inglês de que você gosta.')}</li></ol>
    <h2>${both('Will I sound like a native speaker?', 'Vou falar como um nativo?')}</h2>
    <p>${both('No course can promise that. What you can reach is easy, natural conversation: people understand you the first time, you find your words, and your accent does not get in the way. The students who get closest speak a little every day for years.', 'Nenhum curso pode prometer isso. O que dá para alcançar é uma conversa fácil e natural: as pessoas entendem você de primeira, as palavras vêm, e o sotaque não atrapalha. Quem chega mais perto fala um pouco todo dia, por anos.')}</p>
    <h2>${both('Where these numbers come from', 'De onde vêm estes números')}</h2>
    <ul class="can"><li><a href="https://support.cambridgeenglish.org/hc/en-gb/articles/202838506-Guided-learning-hours">Cambridge English: guided learning hours</a></li>
      <li><a href="https://en.wiktionary.org/wiki/Wiktionary:Frequency_lists/TV/2006/explanation">Wiktionary: word counts from 29 million words of TV and film</a> (CC BY-SA). ${both('The percentages are our own count over that list.', 'As porcentagens são uma contagem nossa sobre essa lista.')}</li>
      <li><a href="https://ora.ox.ac.uk/objects/uuid:3104cae1-3a6b-400a-b173-de44384238d2">Oxford review of shadowing studies</a>. ${both('Shadowing tends to help rhythm and fluency; for single sounds the results are mixed, so the course also trains sounds one by one.', 'Repetir junto costuma ajudar no ritmo e na fluência; para sons isolados os resultados variam, por isso o curso também treina cada som.')}</li>
      <li>${both('The voices and the pictures of the course are made by computer. The videos come from YouTube channels.', 'As vozes e as imagens do curso são feitas por computador. Os vídeos vêm de canais do YouTube.')}</li></ul></article>`);
}

export function settings() {
  const page = node(html`<section class="narrow page"><h1>${both('Settings', 'Ajustes')}</h1>
    <h2>${both('Who is learning?', 'Quem está aprendendo?')}</h2><div class="hear">${[['kid', 'Kids', 'Crianças'], ['teen', 'Teens', 'Adolescentes'], ['adult', 'Adults', 'Adultos']].map(([v, en, pt]) => html`<label class="chip"><input type="radio" name="age" value="${v}" ${state.age === v && html`checked`}>${both(en, pt)}</label>`)}</div>
    <h2>${both('Portuguese help', 'Ajuda em português')}</h2><label class="chip"><input type="checkbox" name="help" ${state.help && html`checked`}>${both('Show Portuguese under the English', 'Mostrar o português embaixo do inglês')}</label>
    ${!isKid() && html`<h2>${both('Your level', 'Seu nível')}</h2><p><a class="btn plain" href="#/start">${both('Change where I start', 'Mudar por onde eu começo')}</a></p>`}
    <h2>${both('Your progress', 'Seu progresso')}</h2><p>${both('It is saved only in this browser. Keep a copy if you change phones, clear the browser or move the course to the Home Screen.', 'Fica salvo só neste navegador. Guarde uma cópia se trocar de celular, limpar o navegador ou passar o curso para a Tela de Início.')}</p>${homeScreen()}
    <div class="hear"><button type="button" class="btn plain save">${both('Save a copy', 'Salvar uma cópia')}</button><label class="btn plain">${both('Load a copy', 'Carregar uma cópia')}<input type="file" accept="application/json,.json" class="sr"></label></div><p role="status"></p>
    <h2>${both('Privacy', 'Privacidade')}</h2><p>${both('The course has no accounts, no ads and no statistics. GitHub, which hosts the site, records the internet address (IP) of each visitor for security.', 'O curso não tem cadastro, anúncios nem estatísticas. O GitHub, que hospeda o site, registra o endereço de internet (IP) de cada visitante por segurança.')}</p>
    <p>${both('Your recordings stay on this device and disappear when you leave the page. If you press "Check my words", the browser sends what you say then to the company that makes it (Google for Chrome, Microsoft for Edge, Apple for Safari) to turn it into text.', 'Suas gravações ficam neste aparelho e somem quando você sai da página. Se você tocar em "Conferir a fala", o navegador envia o que você disser nessa hora para a empresa que o faz (Google no Chrome, Microsoft no Edge, Apple no Safari) para virar texto.')}</p>
    <p>${both('The videos use YouTube API Services, and their pictures come from YouTube. It can see that you opened the list of videos or a video, and may save cookies. YouTube may show ads in its videos.', 'Os vídeos usam os serviços de API do YouTube, e as imagens deles vêm do YouTube. Ele pode ver que você abriu a lista de vídeos ou um vídeo, e pode salvar cookies. O YouTube pode mostrar anúncios nos vídeos.')}</p><p>${terms()}</p>
    <p><a href="#/plan">${both('How this course works', 'Como este curso funciona')}</a></p></section>`);
  page.onchange = async e => {
    const { name, value, checked, files } = e.target;
    if (name === 'age') state.age = value;
    if (name === 'help') state.help = checked;
    if (files?.[0]) {
      const text = page.querySelector('[role=status]');
      try {
        const copy = JSON.parse(await files[0].text());
        if (!isCopy(copy)) throw new Error('not a copy');
        for (const k of Object.keys(state)) if (k in copy && k !== 'voiceOk') state[k] = copy[k]; // each browser asks again before it sends a voice
        page.querySelectorAll('[name=age]').forEach(r => (r.checked = r.value === state.age));
        page.querySelector('[name=help]').checked = state.help;
        text.innerHTML = both('Your progress is back.', 'Seu progresso voltou.');
      } catch { text.innerHTML = both('This file is not a copy of your progress.', 'Este arquivo não é uma cópia do seu progresso.'); return; }
    }
    save();
    dispatchEvent(new Event('settings'));
  };
  page.querySelector('.save').onclick = () => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' })), download: 'out-loud-progress.json' });
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return page;
}

// Five questions per level. Four right answers open the next level.
export async function test(at = 'a1') {
  const all = await load('placement'), order = Object.keys(all), here = at.toUpperCase();
  const screens = all[at].map(q => ({ kind: 'choose', ask: ['Choose the best answer', 'Escolha a melhor resposta'], text: rows(q[0]), audio: q[2], options: q[1], once: true }));
  return player({ title: 'Level test', back: '#/start', level: at, screens, finish: score => {
    const next = order[order.indexOf(at) + 1];
    if (score >= 80 && next) {
      const box = node(html`<div class="done-page"><h2>${both(`You already know level ${here}.`, `Você já sabe o nível ${here}.`)}</h2><p class="after"><button type="button" class="btn">${both('Go on with the test', 'Continuar o teste')}</button></p></div>`);
      box.querySelector('button').onclick = async () => {
        const more = await test(next);
        box.closest('.player').replaceWith(more);
        more.querySelector('.screen').focus();
      };
      return box;
    }
    state.level = at;
    save();
    return node(html`<div class="done-page" data-level="${at}"><h2>${both(`You start at level ${here}`, `Você começa no nível ${here}`)}</h2><p>${both('You can change this in the settings at any time.', 'Você pode mudar isso nos ajustes quando quiser.')}</p><p class="after"><a class="btn" href="#/">${both('Start', 'Começar')}</a></p></div>`);
  } });
}

