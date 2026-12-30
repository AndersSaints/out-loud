// Practice, videos, the tape, the plan, settings and the level test.
import { html, node, both, icon, cover, line, homeScreen } from './ui.js';
import { state, save, finishStep, loadCopy } from './store.js';
import { course, load, levels, isKid, unitsOf, nextUnit, levelOf, stepsOf, testSteps, SKILLS, READY } from './course.js';
import { player } from './lesson.js';
import { rows } from './screens.js';
import { voice } from './voice.js';
import { clipPlayer } from './video.js';
import { loadButton } from './pages.js';

const minutes = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const videoLevels = () => (isKid() ? ['k1', 'k2', 'k3'] : ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']);

export async function practice() {
  const kid = isKid(), door = (to, pic, title, text) => html`<li><a href="#/${to}">${cover(`page/${pic}`)}<span class="name"><b>${both(...title)}</b><span>${both(...text)}</span></span></a></li>`;
  return node(html`<div class="wrap page"><h1>${both('Practice', 'Praticar')}</h1>
    <ul class="doors">
      ${door('videos', 'videos', ['Shadow real videos', 'Repetir vídeos reais'], ['Copy short pieces of real speech.', 'Copie trechos curtos de fala real.'])}
      ${door('review', kid ? 'review-kids' : 'review', ['Review words', 'Revisar palavras'], ['The words that are due today.', 'As palavras que voltam hoje.'])}
      ${!kid && door('texts', 'texts', ['My texts', 'Meus textos'], ['Everything you have written in the lessons.', 'Tudo o que você escreveu nas lições.'])}
      ${!kid && door('tape', 'tape', ['The tape', 'A fita'], ['One message from 1987. How much do you understand today?', 'Uma mensagem de 1987. Quanto você entende hoje?'])}
    </ul>
    <h2>${both(kid ? 'All the sounds' : 'All the sounds of the course', 'Todos os sons do curso')}</h2>
    ${levels(kid).map(l => html`<section data-level="${l.id}" class="sounds"><h3>${l.name}</h3><ul class="panel">${unitsOf(l.id).map(u => html`<li><a href="#/u/${u.id}/${kid ? 'sing' : 'sound'}">${icon('sound')}<span lang="en">${u.sound}</span></a></li>`)}</ul></section>`)}</div>`);
}

// YouTube asks every site that uses its player to link to these.
const terms = () => { const link = (to, text) => html`<a href="${to}" target="_blank" rel="noopener">${text}</a>`, yt = 'https://www.youtube.com/t/terms', google = 'https://policies.google.com/privacy';
  return both(html`By using the videos you accept the ${link(yt, 'YouTube Terms of Service')} and the ${link(google, 'Google Privacy Policy')}.`, html`Ao usar os vídeos, você aceita os ${link(yt, 'Termos de Serviço do YouTube')} e a ${link(google, 'Política de Privacidade do Google')}.`); };

export async function videos() {
  const list = await load('videos'), at = isKid() ? '' : levelOf(nextUnit().id).id;
  const page = node(html`<div class="wrap page"><h1>${both('Shadow real videos', 'Repetir vídeos reais')}</h1>
    <p class="lead">${both('Listen to a short piece, speak with the voice, then say it alone. Five pieces per video.', 'Ouça um trecho curto, fale junto com a voz e depois sem ajuda. Cinco trechos por vídeo.')}</p>
    ${videoLevels().map(l => html`<section data-level="${l}"><h2>${course.levels.find(x => x.id === l).name}${l === at && html` <span class="pill">${both('Your level', 'Seu nível')}</span>`}</h2>
      <ul class="videos">${list.filter(v => v.level === l).map(v => html`<li><a href="#/videos/${v.id}"><span class="still"><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy">${icon('play')}</span><b lang="en">${v.title.split(' | ')[0]}</b><small>${v.channel}, ${minutes(v.seconds)}${state.clips[v.id] && html` ${icon('check')} ${state.clips[v.id].length} / 5`}</small></a></li>`)}</ul></section>`)}
    <p class="fine">${terms()}</p></div>`);
  page.addEventListener('error', e => e.target.remove(), true); // no picture from YouTube: the play sign stays
  return page;
}

export async function video(id) {
  const v = (await load('videos')).find(x => x.id === id);
  if (!v) return videos();
  const page = node(html`<article class="wrap page video" data-level="${v.level}">
    <p><a href="#/videos">${both('All videos', 'Todos os vídeos')}</a></p><h1 lang="en">${v.title.split(' | ')[0]}</h1><p>${v.channel}. ${line(v.about[0], v.about[1])}</p>
    ${isKid() && html`<p class="note">${both('Watch with an adult.', 'Assista com um adulto.')}</p>`}
    <div class="frame"><div id="yt"></div></div>
    <div class="clip-nav" role="group" aria-label="Pieces">${v.clips.map((c, i) => html`<button type="button" class="chip" data-clip="${i}">${both(`Piece ${i + 1}`, `Trecho ${i + 1}`)}</button>`)}</div>
    <p class="coach tip"></p>
    <div class="modes"><button type="button" class="btn plain" data-mode="listen">${icon('sound')}${both('Listen', 'Ouvir')}</button><button type="button" class="btn plain" data-mode="with">${icon('repeat')}${both('Speak with it', 'Falar junto')}</button><button type="button" class="btn plain" data-mode="echo">${icon('mic')}${both('Repeat after it', 'Repetir depois')}</button>
      <label class="switch"><input type="checkbox" class="slowly">${both('Slowly', 'Devagar')}</label></div>
    <p class="coach state" aria-live="polite"></p>
    <h2>${both('Hear yourself', 'Ouça a sua voz')}</h2><div class="self"></div>
    <h2>${both('What to copy from this speaker', 'O que copiar deste falante')}</h2><p>${both(...v.copy)}</p>
    <h2>${both('Answer aloud', 'Responda em voz alta')}</h2><ul class="can panel">${v.talk.map(q => html`<li>${both(...q)}</li>`)}</ul></article>`);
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
  return node(html`<section class="wrap page tape">${cover('page/tape')}<div><h1>${both('The tape', 'A fita')}</h1>
    <p class="lead">${both('Harbor Street, 1987. A man called Arthur left this message, and it was never delivered.', 'Harbor Street, 1987. Um homem chamado Arthur deixou esta mensagem, e ela nunca foi entregue.')}</p>
    <p><button type="button" class="btn" data-play="tape">${icon('play')}${both('Play the tape', 'Tocar a fita')}</button></p>
    <p class="share"><b>${Math.round((known / words.length) * 100)}%</b> ${both('of its words are words you have learned.', 'das palavras dela você já aprendeu.')}</p>
    <p class="transcript panel" lang="en">${words.map(w => (sure(w) ? html`<span>${w[0]}</span> ` : html`<span class="blank"><span class="sr">unknown word</span>${'\u2002'.repeat(Math.ceil(w[0].length / 2))}</span> `))}</p>
    <p>${both('The rest appears as you learn.', 'O resto aparece conforme você aprende.')}</p></div></section>`);
}

// The same page for the kids course speaks to the parents.
function parents() {
  const parts = levels(true), list = parts.flatMap(l => unitsOf(l.id)), long = Math.round(list.reduce((n, u) => n + stepsOf(u).reduce((m, s) => m + s.min, 0), 0) / list.length);
  return node(html`<article class="wrap page prose"><h1>${both('For parents: how this course works', 'Para os pais: como o curso funciona')}</h1>
    <p>${both(`The kids course has ${list.length} lessons in ${parts.length} levels and teaches ${list.reduce((n, u) => n + u.words.length, 0)} words. One lesson takes about ${long} minutes and has two parts. One part a day is enough.`, `O curso infantil tem ${list.length} lições em ${parts.length} níveis e ensina ${list.reduce((n, u) => n + u.words.length, 0)} palavras. Uma lição leva uns ${long} minutos e tem duas partes. Uma parte por dia basta.`)}</p>
    <h2>${both('What happens in a lesson', 'O que acontece em uma lição')}</h2>
    <ol class="can panel"><li>${both('Ten new words, each with its own picture, voice and sentence.', 'Dez palavras novas, cada uma com imagem, voz e frase próprias.')}</li><li>${both('Games: is the robot Max right? Find the pairs, and play memory.', 'Jogos: o robô Max acertou? Ache os pares e jogue o jogo da memória.')}</li><li>${both('A picture story with Tico and Max. Later your child puts its pictures in order.', 'Uma história em imagens com o Tico e o Max. Depois a criança põe as figuras em ordem.')}</li><li>${both('Movement: Tico says it, your child does it.', 'Movimento: o Tico manda, a criança faz.')}</li><li>${both('Listening: riddles and little messages. Which picture is it?', 'Ouvir: charadas e recadinhos. Qual é a figura?')}</li><li>${both('Reading: a note, a sign, a recipe or a postcard, with three questions.', 'Ler: um bilhete, uma placa, uma receita ou um cartão-postal, com três perguntas.')}</li><li>${both('Writing: letters, words and whole sentences.', 'Escrever: letras, palavras e frases inteiras.')}</li><li>${both('One English sound that is hard for Brazilians, and a chant.', 'Um som do inglês difícil para brasileiros, e uma rima.')}</li><li>${both('Speaking: your child says the word for every picture and acts the story. Then Tico asks and your child answers aloud.', 'Falar: a criança diz a palavra de cada figura e faz os personagens da história. Depois o Tico pergunta e ela responde em voz alta.')}</li></ol>
    <h2>${both('How you can help', 'Como você pode ajudar')}</h2>
    <ul class="can panel"><li>${both('Let your child say every word aloud, more than once. Mistakes are part of it.', 'Deixe a criança dizer cada palavra em voz alta, mais de uma vez. Errar faz parte.')}</li><li>${both('Each lesson page has one idea for the week, for home.', 'A página de cada lição traz uma ideia para fazer em casa durante a semana.')}</li><li>${both('Watch the videos together: they open in the YouTube player and may show ads.', 'Assistam aos vídeos juntos: eles abrem no player do YouTube e podem mostrar anúncios.')}</li><li>${both('The words come back for review by themselves. Three minutes a day keep them fresh.', 'As palavras voltam sozinhas para revisão. Três minutos por dia bastam para não esquecer.')}</li></ul>
    <h2>${both('After the last lesson', 'Depois da última lição')}</h2>
    <p>${both('The teen course starts from zero at level A1, so nothing is missing. You can change the course in the settings without losing any progress.', 'O curso de adolescentes começa do zero, no nível A1, então nada fica faltando. Você muda de curso nos ajustes, e o progresso continua salvo.')}</p>
    <p>${both('The voices and the pictures of the course are made with AI. The microphone stays off until your child taps Record, and the recording never leaves this device.', 'As vozes e as imagens do curso são feitas com inteligência artificial. O microfone só liga quando a criança toca em Gravar, e a gravação não sai deste aparelho.')}</p></article>`);
}

// What a unit holds for each skill.
const DOING = {
  listening: ['Two listening texts in every unit, first without reading', 'Dois áudios em cada unidade, primeiro sem ler'],
  reading: ['A text and a chapter of a book in every unit', 'Um texto e um capítulo de um livro em cada unidade'],
  writing: ['A text of your own in every unit, with help to correct it', 'Um texto seu em cada unidade, com ajuda para corrigir'],
  speaking: ['Conversations, repeating with the voices, sounds, and talking against the clock', 'Conversas, repetir com as vozes, sons e falar contra o relógio'],
  words: ['New words in small groups, and grammar you use right away', 'Palavras novas em grupos pequenos e gramática para usar na hora'],
};

export function plan() {
  if (isKid()) return parents();
  const main = levels(false), all = l => [...unitsOf(l.id).flatMap(stepsOf), ...testSteps(l.id)], time = steps => Math.round(steps.reduce((n, s) => n + s.min, 0) / 60), hours = l => time(all(l)), total = time(main.flatMap(all));
  return node(html`<article class="wrap page prose"><h1>${both('How long until I speak well?', 'Quanto tempo até falar bem?')}</h1>
    <p>${both(`This course holds about ${total} hours of guided lessons. Cambridge English estimates about 200 hours of study to finish A2, and about 200 more for each level after that. The rest comes from what you do in English every day.`, `Este curso tem cerca de ${total} horas de lições guiadas. O Cambridge English calcula cerca de 200 horas de estudo para terminar o A2 e mais umas 200 para cada nível seguinte. O resto vem do que você faz em inglês todo dia.`)}</p>
    <div class="panel scroll"><table><thead><tr><th>${both('Level', 'Nível')}</th><th>${both('Lessons here', 'Lições aqui')}</th><th>${both('Words you know in everyday speech', 'Palavras conhecidas na fala do dia a dia')}</th><th>${both('At one hour a day', 'Com uma hora por dia')}</th></tr></thead>
      <tbody>${main.map(l => html`<tr data-level="${l.id}"><th scope="row">${l.name}</th><td>${hours(l)} h</td><td>${l.coverage}%</td><td>${both(...l.when)}</td></tr>`)}</tbody></table></div>
    <h2>${both('All four skills', 'As quatro habilidades')}</h2>
    <div class="panel scroll"><table><tbody>${Object.entries(DOING).map(([id, what]) => html`<tr><th scope="row">${both(...SKILLS[id])}</th><td>${time(main.flatMap(all).filter(s => s.skill === id))} h</td><td>${both(...what)}</td></tr>`)}</tbody></table></div>
    <p>${both(`Each level ends with a test of all of them, with texts you have not seen. With ${READY}% in every part you are ready for the next level.`, `Cada nível termina com uma prova de todas elas, com textos que você ainda não viu. Com ${READY}% em cada parte, dá para passar para o próximo nível.`)}</p>
    <h2>${both('One hour a day', 'Uma hora por dia')}</h2>
    <ol class="can panel"><li>${both('5 minutes: review your words.', '5 minutos: revise suas palavras.')}</li><li>${both('30 to 60 minutes: one lesson. You can stop halfway and go on later. A unit has six lessons, so it takes about a week.', 'De 30 a 60 minutos: uma lição. Dá para parar no meio e continuar depois. Cada unidade tem seis lições, então ela leva mais ou menos uma semana.')}</li><li>${both('10 minutes: talk, with a person or with an AI in voice mode.', '10 minutos: converse com uma pessoa ou com uma IA no modo de voz.')}</li><li>${both('In your free time: series, music, games or podcasts in English that you enjoy.', 'No tempo livre: séries, músicas, jogos ou podcasts em inglês de que você gosta.')}</li></ol>
    <p>${both('With one lesson a day you finish the whole course in about a year and a half. The table counts every hour of English, in the course and outside it.', 'Com uma lição por dia, você termina o curso inteiro em cerca de um ano e meio. A tabela conta todas as horas de inglês, dentro e fora do curso.')}</p>
    <h2>${both('Will I sound like a native speaker?', 'Vou falar como quem nasceu falando inglês?')}</h2>
    <p>${both('No course can promise that. What you can reach is easy, natural conversation: people understand you the first time, you find your words, and your accent does not get in the way. The students who get closest speak a little every day for years.', 'Nenhum curso pode prometer isso. O que dá para alcançar é uma conversa fácil e natural: as pessoas entendem você de primeira, as palavras vêm, e o sotaque não atrapalha. Quem chega mais perto fala um pouco todo dia, por anos.')}</p>
    <h2>${both('Where these numbers come from', 'De onde vêm estes números')}</h2>
    <ul class="can"><li><a href="https://support.cambridgeenglish.org/hc/en-gb/articles/202838506-Guided-learning-hours">Cambridge English: guided learning hours</a></li>
      <li><a href="https://en.wiktionary.org/wiki/Wiktionary:Frequency_lists/TV/2006/explanation">Wiktionary: word counts from 29 million words of TV and film</a> (CC BY-SA). ${both('We calculated the percentages ourselves from that list.', 'Calculamos as porcentagens a partir dessa lista.')}</li>
      <li><a href="https://ora.ox.ac.uk/objects/uuid:3104cae1-3a6b-400a-b173-de44384238d2">Oxford review of shadowing studies</a>. ${both('Shadowing tends to help rhythm and fluency; for single sounds the results are mixed, so the course also trains sounds one by one.', 'Repetir junto costuma ajudar no ritmo e na fluência; para sons isolados os resultados variam, por isso o curso também treina cada som.')}</li>
      <li>${both('The voices and the pictures of the course are made with AI, and the people in its stories and texts are invented. The videos come from YouTube channels.', 'As vozes e as imagens do curso são feitas com inteligência artificial, e as pessoas das histórias e dos textos são inventadas. Os vídeos vêm de canais do YouTube.')}</li></ul></article>`);
}

export function settings() {
  const page = node(html`<section class="narrow page settings"><h1>${both('Settings', 'Ajustes')}</h1>
    <div class="panel"><h2>${both('Who is learning?', 'Quem está aprendendo?')}</h2><div class="hear">${[['kid', 'Kids', 'Crianças'], ['teen', 'Teens', 'Adolescentes'], ['adult', 'Adults', 'Adultos']].slice(globalThis.inApp ? 1 : 0).map(([v, en, pt]) => html`<label class="chip"><input type="radio" name="age" value="${v}" ${state.age === v && html`checked`}>${both(en, pt)}</label>`)}</div>
      ${!isKid() && html`<p><a class="btn plain" href="#/start">${both('Change where I start', 'Mudar por onde eu começo')}</a></p>`}</div>
    <div class="panel"><h2>${both('Portuguese help', 'Ajuda em português')}</h2><label class="switch"><input type="checkbox" name="help" ${state.help && html`checked`}>${both('Show Portuguese under the English', 'Mostrar o português embaixo do inglês')}</label></div>
    <div class="panel"><h2>${both('Sounds', 'Sons')}</h2><label class="switch"><input type="checkbox" name="sounds" ${state.sounds && html`checked`}>${isKid() ? both('A short sound after each answer, and music under the songs', 'Um som curto depois de cada resposta e música nas canções') : both('A short sound after each answer', 'Um som curto depois de cada resposta')}</label></div>
    <div class="panel"><h2>${both('Your progress', 'Seu progresso')}</h2><p>${globalThis.inApp ? both('It is saved only in the browser of this phone. Keep a copy if you change phones or clear the browser.', 'Fica salvo só no navegador deste celular. Guarde uma cópia se trocar de celular ou limpar o navegador.')
      : both('It is saved only in this browser. Keep a copy if you change phones, clear the browser or move the course to the Home Screen.', 'Fica salvo só neste navegador. Guarde uma cópia se trocar de celular, limpar o navegador ou passar o curso para a Tela de Início.')}</p>${homeScreen()}
      <div class="hear"><button type="button" class="btn plain save">${both('Save a copy', 'Salvar uma cópia')}</button>${loadButton(both('Load a copy', 'Carregar uma cópia'))}</div><p role="status"></p></div>
    <div class="panel"><h2>${both('Privacy', 'Privacidade')}</h2><p>${both('The course has no accounts, no ads and no statistics. GitHub, which hosts the site, records the internet address (IP) of each visitor for security.', 'O curso não tem cadastro, anúncios nem estatísticas. O GitHub, que hospeda o site, registra o endereço de internet (IP) de cada visitante por segurança.')}</p>
      <p>${both('Your recordings stay on this device and disappear when you leave the page. If you press "Check my words", the browser sends what you say then to the company that makes the browser (Google for Chrome, Microsoft for Edge, Apple for Safari) to turn it into text.', 'Suas gravações ficam neste aparelho e somem quando você sai da página. Se você tocar em "Conferir a fala", o navegador envia o que você disser nessa hora para a empresa responsável por ele (Google no Chrome, Microsoft no Edge, Apple no Safari) para virar texto.')}</p>
      <p>${both('The videos use YouTube API Services, and their pictures come from YouTube. It can see that you opened the list of videos or a video, and may save cookies. YouTube may show ads in its videos.', 'Os vídeos usam os serviços de API do YouTube, e as imagens deles vêm do YouTube. Ele pode ver que você abriu a lista de vídeos ou um vídeo, e pode salvar cookies. O YouTube pode mostrar anúncios nos vídeos.')}</p><p>${terms()}</p>${globalThis.inApp && html`<p><a href="/out-loud-privacy.html">${both('Privacy policy', 'Política de privacidade')}</a></p>`}</div>
    <p><a href="#/plan">${both('How this course works', 'Como este curso funciona')}</a></p></section>`);
  page.onchange = async e => {
    const { name, value, checked, files } = e.target;
    if (name === 'age') state.age = value;
    if (name === 'help' || name === 'sounds') state[name] = checked;
    if (name === 'copy') {
      const ok = await loadCopy(files[0]);
      page.querySelectorAll('[name=age]').forEach(r => (r.checked = r.value === state.age));
      for (const k of ['help', 'sounds']) page.querySelector(`[name=${k}]`).checked = state[k];
      page.querySelector('[role=status]').innerHTML = ok ? both('Your progress is back.', 'Seu progresso voltou.') : both('This file is not a copy of your progress.', 'Este arquivo não é uma cópia do seu progresso.');
      if (!ok) return;
    }
    save();
    dispatchEvent(new Event('settings'));
  };
  page.querySelector('.save').onclick = () => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' })), download: 'easy-to-learn-progress.json' });
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return page;
}

// Five questions per level. Four right answers open the next level.
export async function test(at = 'a1') {
  const all = await load('placement'), order = Object.keys(all), here = at.toUpperCase();
  const screens = all[at].map(q => ({ kind: 'choose', ask: ['Choose the best answer', 'Escolha a melhor resposta'], text: rows(q[0]), audio: q[2], options: q[1], once: true }));
  return player({ title: 'Level test', back: '#/start', level: at, name: ['Level test', 'Teste de nível'], screens, finish: score => {
    const next = order[order.indexOf(at) + 1];
    if (score >= 80 && next) {
      const box = node(html`<div class="done-page"><h2>${both(`You already know what level ${here} teaches.`, `Você já domina o nível ${here}.`)}</h2><p class="after"><button type="button" class="btn">${both('Go on with the test', 'Continuar o teste')}</button></p></div>`);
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

