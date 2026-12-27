// Finds typical mistakes of Brazilians in a text, without internet. It knows patterns, not grammar: it can miss mistakes, and a text without hints is not proof.
// Each rule: [what to look for, what to tell the student, found words that are fine, sentence up to there that makes them fine].
const DAY = 'monday|tuesday|wednesday|thursday|friday|saturday|sunday', MONTH = 'january|february|april|june|july|september|october|november|december';
const PAST = 'went|was|were|saw|had|came|took|bought|ate|made|said|knew|got|gave|thought|told|found|left|met|spoke|wrote|slept|forgot|lost|paid|sent|\\w{3,}ed';
const EASY = 'big|small|cheap|old|young|tall|short|fast|cold|hot|easy|happy|nice|long|high|rich|near|strong|funny|good|bad';
const ONES = 'I|you|he|she|it|we|they', KIN = 'mother|father|mom|dad|sister|brother|friend|boss|neighbor|wife|husband|teacher|uncle|aunt|cousin|grandmother|grandfather|son|daughter';
const NOW = 'go|goes|buy|buys|eat|eats|take|takes|travel|play|visit|watch|meet|come|work|study|arrive|drink|cook|walk|call|make|have|has|do|sleep|write|send|pay|speak|talk|stay|is|are|am';
const VERB = 'buy|go|read|do|be|see|get|make|learn|study|speak|know|find|call|give|take|have|eat|travel|play|leave|visit|live|become|improve|talk|say|write|try|send|pay';
const JOB = 'student|teacher|doctor|engineer|lawyer|nurse|waiter|waitress|designer|programmer|dentist|artist|actor|driver|musician|journalist|developer|intern|architect|accountant|chef';
const NUMBER = '\\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty';
const FIX = 'becouse because|becose because|becuase because|wich which|whit with|diferent different|diference difference|beatiful beautiful|beautifull beautiful|confortable comfortable|adress address|responsability responsibility|responsable responsible|oportunity opportunity|necessery necessary|comunication communication|comunicate communicate|recieve receive|tomorow tomorrow|tommorow tomorrow|greatful grateful|writting writing|studing studying|begining beginning|realy really|finaly finally|usualy usually|familly family|importante important|interessant interesting|intresting interesting|gramar grammar|espanish Spanish|brasil Brazil|brasilian Brazilian|brazillian Brazilian|portugues Portuguese|profissional professional|atention attention|enviroment environment|goverment government|definately definitely|untill until|truely truly|alot a_lot|thier their|freind friend|frend friend|sucess success|accomodation accommodation|wellcome welcome|seperate separate|posible possible|imposible impossible|excelent excellent|expend spend|travell travel|knowlege knowledge|tecnology technology|inteligent intelligent|musics music|problema problem|musica music|informations information|advices advice|homeworks homework|furnitures furniture|equipments equipment|knowledges knowledge|luggages luggage|childrens children|childs children|womans women|differents different|importants important|difficults difficult|interestings interesting|eated ate|goed went|comed came|buyed bought|taked took|maked made|thinked thought|runned ran|writed wrote|speaked spoke|gived gave|knowed knew|feeled felt|sleeped slept|catched caught|teached taught|bringed brought|falled fell|finded found|drinked drank|drived drove|swimmed swam|readed read|cutted cut|losed lost|meeted met|payed paid|sended sent|spended spent|winned won|builded built|sitted sat|standed stood|telled told|selled sold|breaked broke|choosed chose|forgetted forgot';
const SPELLING = Object.assign(Object.create(null), Object.fromEntries(FIX.split('|').map(p => p.split(' ').map(w => w.replace('_', ' ')))));

const RULES = [
  // age, to be, the missing it
  [`\\b(?:have|has|had) (?:${NUMBER}|\\w+-\\w+) years(?= old|[.,!?]|$| and\\b)`, 'Idade é com o verbo to be: I am 20 years old.'],
  [`\\b(?:I am|I'm|he is|he's|she is|she's) (?:${NUMBER}|\\w+-\\w+) years(?=[.,!?]|$| and\\b)`, 'Falta old: I am 20 years old. Ou só: I am 20.'],
  [`\\bwith (?:${NUMBER}) years\\b(?! (?:of|in))`, 'Para dizer "com dez anos", use when: when I was ten.'],
  ['\\b(?:am|are|is|\'m|\'re) agree\\b', 'Agree já é o verbo: I agree.'],
  ['\\b(?:I am|I\'m|he is|she is|they are|we are|you are) (?:work|live|have|go|study|want|need|know|love|speak|think|play|eat|understand)\\b|\\b(?:was|were) (?:listen|arrive|walk|go|study|wait|watch|sleep|talk|speak|eat|think|look|work|play|write)\\b', 'Um verbo só: I work, ou I am working. "I am work" não existe.', /was look$/i],
  ['\\b(?:I am|I\'m|you are|you\'re|we are|we\'re|they are|they\'re|he is|he\'s|she is|she\'s) (?:not )?(?:needing|wanting|knowing|understanding|preferring|believing)\\b', 'Need, want, know e understand não usam -ing, nem para falar de agora: I need help.'],
  ['(?:^|[,;] |\\b(?:and|but|because|so) )(?:I|he|she|we|they) (?!(?:bring|sing|ring|swing|cling|spring|string|sting|being)\\b)\\w+ing\\b', 'Falta o verbo to be antes do -ing: I am going.'],
  ['^(?:Is|Was) (?!(?:it|he|she|I|that|this|there)\\b)[^?]*[.!]$|^Is from\\b', 'Em inglês a frase precisa de alguém antes do verbo: It is…, He is…'],
  ['\\b(?:because|if|seems that) (?:is|was) (?:a|an|the|very|not|important|good|difficult|easy|raining|late|cold|hot|necessary|possible|expensive|beautiful|cheap|better|nice|my|fun|far)\\b|(?:^|[,;] |\\b(?:and|but|because|so) )I think (?:is|was)\\b', 'Falta o it: because it is…, I think it is…'],
  ['^(?:Have|Has) (?:many|much|a lot of|two|three|(?:a|an|some) (?:park|store|bank|school|beach|restaurant|bakery|hospital|problem|river|people|places))\\b|^Had (?:many|a lot of) (?:people|things|places|cars|animals)\\b', 'Para dizer "tem", "há" ou "havia", use there is, there are, there was.', /^Have (?:two|three)$/],
  [`\\b(?:there is|there's|there was|there isn't) (?:many|any (?:eggs|people|books|friends|tickets|chairs|shoes)|${NUMBER}|several|people)\\b(?! (?:hundred|thousand|dollars|percent))`, 'Com plural use there are (no passado: there were).'],
  ['\\b(?:we|they|you) was\\b', 'Com we, you e they, use were: we were tired.', null, /ing (?:to |for |with )?(?:you|they) was$/i],
  ['\\b(?:these|those) is\\b|^this are\\b', 'These e those são plural: these are my keys.', null, /\bof (?:these|those) is$/i],
  [`\\b(?:I'm|I am|he's|he is|she's|she is) (?:${JOB})(?=[.,!?]|$| (?:in|at|and|but)\\b)`, 'Profissão no singular pede a ou an: I am a student.'],
  // verbs after no, do, does, did, can
  [`\\bno am\\b|\\b(?:${ONES}) no (?!longer\\b|doubt\\b|matter\\b|more\\b)\\w+`, 'Para negar, use don\'t ou doesn\'t: I don\'t work. Com to be: I\'m not.', null, /\b(?:gives?|gave|shows?|told|tell|do|does|did|offers?|leaves?|left|brings?|say|is|was|makes?|costs?) (?:you|it) no \w+$/i],
  [`\\bdid(?:n't| not| I| you| he| she| it| we| they) (?:${PAST})\\b`, 'Depois de did ou didn\'t, o verbo volta à forma simples: didn\'t go, did you see.', /(?:need|feed|speed|succeed|proceed|exceed|bleed|breed|embed)$/i, /\b(?:he|she|it|we|they|I|you) did \w+ \w+$/i],
  ['\\b(?:doesn\'t|does not|does (?:he|she|it|your \\w+|the \\w+)) (?:goes|likes|has|wants|works|lives|needs|knows|speaks|makes|does|says|gets|eats|plays|studies|thinks|loves)\\b', 'Depois de does ou doesn\'t, o verbo fica sem s: he doesn\'t like.'],
  ['\\b(?:he|she) (?:don\'t|do not)\\b', 'Com he e she, use doesn\'t.'],
  ['(?:\\b[\\w\']+ )?\\b(?:he|she) (?:have|go|like|want|need|work|live|know|think|say|make|play|study|speak|love|eat|get)\\b', 'Com he e she, o verbo ganha s: she likes, he has, she goes.', /^(?:did|does|do|can|could|will|would|should|must|may|might|to|that|is|was|what's|\w+n't|let|make|made|and|or|whether|than|not|never) /i, /\b(?:suggest|recommend|insist|demand|ask|important|essential|necessary)\w* (?:that )?(?:he|she) \w+$/i],
  [`\\b(?:${ONES}) (?:can|can't|cannot|could|couldn't|must|should|will|won't|would|might) to \\w+`, 'Depois de can, must, should e will não vai to: I can go.', / to (?:the|a|my|his|her|your|our)$/i, new RegExp(`\\b(?:what|all|everything|whatever|best|than|as|much|way|that|if|anything|little|and) (?:${ONES}) \\w+ to \\w+$`, 'i')],
  ['\\b(?:can|could|will|must|should|would|might|going to) (?:goes|has|does|makes|works|speaks|says|gets|gives|takes|comes|fixes|brings|knows|helps|wants|eats|studies)\\b', 'Depois de can, will e going to, o verbo fica sem s.'],
  ['\\bwill can\\b', 'Will e can não vão juntos: I will be able to go.'],
  ['\\b(?:do|does|did) (?:you|they|we|he|she|it) (?:are|is|was|were|can|must|should)\\b', 'Com to be, can e must não se usa do: Are you…? Can you…?', null, /\b(?:way|how|what|all|everything|whatever) (?:I|you|they|we|he|she|it|people) (?:do|does|did) \w+ \w+$/i],
  ['(?:\\b[\\w\']+ )?\\bare you (?!like (?:your|my|his|her|a|an|him|me|us|them)\\b)(?:like|want|have|know|need|work|live|speak|agree)\\b', 'Para perguntar com um verbo comum, use do: Do you like…?', /^(?:what|who|how) /i],
  [`\\bdo (?:he|she)\\b|\\bdoes (?:you|they|we|I)\\b|^Do (?:your|my|his|her|the) (?:${KIN}) `, 'Do vai com I, you, we, they; does vai com uma pessoa ou coisa só: Does your mom work?', /^do (?:he|she)$/],
  ['^(?:Where|What|Why|When|How) (?:you|they|we|he|she) (?!\'|are|is|can|will)\\w+[^.!,]*\\?$|^(?:Where|What|Who|How) (?:you|they|we|he|she|it) (?:are|is|was|were)\\b[^.!]*\\?$', 'Na pergunta, o verbo auxiliar vem antes da pessoa: Where do you live? Where are you?'],
  ['\\bhow much (?:costs?|far)\\b', 'Pergunte assim: How much is it? How much does it cost? How far is it?'],
  ['^(?:Yes, |Sure, )?(?:I|we|they) (?:like|want|love|need)(?: a lot| very much)?[.!]$', 'Falta o it: I like it. Na resposta curta: Yes, I do.'],
  [`\\bI (?:born|borned)\\b|\\bwas borned\\b|\\bI am born\\b|\\b(?:he|she|we|they|${KIN}) born\\b`, 'Nascer é to be born: I was born in 2005.', null, /\b(?:was|were|is|are|be|not|never|yet|been) (?:\w+ )?\w+ born$/i],
  ['\\b(?:make|makes|made|let|lets|let\'s) (?:(?:me|you|him|her|us|them) )?to (?!the\\b|a\\b|my\\b|order\\b|measure\\b|date\\b|last\\b|be\\b)\\w+', 'Depois de make e let, o verbo vem sem to: she made me laugh, let\'s go.', /^(?:make|makes|made|let|lets) to /i],
  [`\\b(?:I|you|we|they|he|she) (?:want|wants|need|needs) (?:${VERB})\\b`, 'Want e need pedem to antes do verbo: I want to learn.', / (?:call|say|try|play|pay)$/i],
  ['\\bwant(?:s|ed)? that (?:I|you|he|she|we|they)\\b|\\bwish that you (?:come|go|are|stay)\\b', '"Quero que você vá" é I want you to go, sem that.'],
  ['\\b(?:avoid|enjoy|finish|mind)(?:ed|s|es)? to \\w+', 'Depois deste verbo vem -ing: I enjoy reading.'],
  ['\\b(?:after|before|without|instead of|how about|what about|good at|succeed(?:ed)? in) to \\w+|\\bsucceed(?:ed)? to\\b', 'Depois de preposição, o verbo ganha -ing: without eating, how about going?', null, /\b(?:the \w+|day|week|night) (?:after|before) to \w+$/i],
  ['\\blook(?:ing)? forward to (?:see|meet|hear|go|visit|work|talk|be|have|get|start|learn)\\b|\\b(?:I\'m|I am|we\'re|we are|they\'re|get|getting|got) used to (?:drive|live|work|wake|get|eat|speak|have|be|do|go|sleep|study|cook)\\b', 'Aqui to é preposição e pede -ing: looking forward to seeing you, I\'m used to driving.'],
  ['\\brather to\\b', 'Depois de would rather, o verbo vem sem to: I\'d rather stay.', null, /\bor rather to$/i],
  ['\\bsuggest(?:ed|s)? (?:you|him|her|me|them|us) to\\b', 'Suggest não leva to: I suggest you wait.'],
  // which time
  ['\\b(?:I|we|they) (?:work|live|study|know) [^.!?,]{0,30}\\bsince\\b', 'O que começou no passado e continua pede have: I have lived here since 2020.'],
  ['\\bsince (?:\\d+|two|three|four|five|six|seven|eight|nine|ten|many|some) (?:years|months|weeks|days|hours)\\b(?! ago)', 'Para a duração use for: for three years. Since marca o começo: since 2020.'],
  ['\\bduring (?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|many|some|several) (?:hours?|minutes|days|weeks|months|years)\\b', 'Para dizer quanto tempo durou, use for: for two hours.'],
  ['\\b(?:have|has|\'ve) (?:\\w+ )?(?:been|seen|gone|done|eaten|bought|met|had|visited|started|worked|traveled|arrived) (?:[^.!?,]+ )?(?:yesterday|last (?:year|week|night|month)|\\w+ (?:days|years|weeks|months|hours) ago)\\b', 'Com yesterday, last year ou ago, use o passado simples: I saw him yesterday.', /\b(?:since|until|from|than|after|before|what|who|the)\b/i, /\b(?:should|would|could|might|must|may)(?:n't| not)? have /i],
  [`(?:^|[,;] |\\b(?:and|but|because|so) )(?:yesterday|last (?:year|week|night|month|summer|weekend)),? (?:${ONES}) (?:${NOW})\\b|^(?:${ONES}) (?:${NOW}) (?:(?!(?:${ONES}|that|from|since)\\b)[\\w']+ ){0,6}(?:yesterday|last (?:year|week|night|month|summer|weekend))\\b`, 'Yesterday e last… pedem o passado: yesterday I went, we saw it last week.'],
  ['\\b(?:have|has|had|\'ve) (?:went|saw|came|took|ate|gave|knew|wrote|drove|spoke|began|fell|chose|broke)\\b', 'Depois de have e had vem o particípio: gone, seen, taken, written.', /had (?:came|gave|fell)$/i],
  [`\\bif (?:${ONES}) (?:will|would)\\b(?! (?:like|mind|please|rather|prefer|excuse)|[,.!?])|\\b(?:when|as soon as|until|before|after|in case) (?:${ONES}) will\\b`, 'Depois de if e when, o verbo não leva will nem would: if it rains, when I arrive, if I had time.', null, /\b(?:ask|know|dunno|wonder|sure|see|tell|told|doubt|say|said|check|matter|remember|idea|guess|decide|find out|care|day|time|moment|understand)\w*,? (?:\w+ ){0,3}(?:if|when|before) \w+ (?:will|would)$/i],
  ['\\bif I was you\\b', 'Para dar conselho: If I were you, I would…'],
  ['\\bI wish (?:\\w+ )?(?:am|is|are|can|will|have)\\b', 'Depois de wish o verbo vai para o passado: I wish I were there, I wish I could.', /wish (?:to|you all|them|him|her)\b/i],
  ['(?:^|[,;] |\\b(?:and|but|because) )I use to (?!\\w+ing\\b)\\w+', 'Used to só existe no passado. Para hoje, use usually: I usually run.'],
  ['\\b(?:should|could|would|might|must)(?:n\'t)? (?:of(?! course)|had)\\b', 'Escreva have: you should have called. Na fala soa como "of".'],
  ['\\b(?:don\'t|doesn\'t) (?:live|work|study|smoke|go|talk|speak|play) (?:\\w+ ){0,3}more(?=[.!,]|$)', '"Não… mais" é anymore: I don\'t live there anymore.', / any more$/i],
  // prepositions
  ['\\bdepend(?:s|ed|ing)? (?:of|from)\\b', 'Depend pede on: it depends on you.'],
  ['\\binterested (?:on|for|about)\\b', 'Interested pede in: interested in music.'],
  ['\\b(?:I|you|we|they|he|she|really|don\'t|doesn\'t) likes? of\\b', 'Like não leva of: I like music.'],
  ['\\blisten(?:s|ed|ing)? (?:music|songs|the|my|a|this|rock|podcasts|you|me|him)\\b', 'Listen pede to: listen to music.'],
  ['\\bwait(?:ed|ing|s)? (?:me|you|him|her|us|them|the|my)\\b', 'Wait pede for: wait for me.', /wait the [\w]+$/i],
  ['\\blook(?:ed|ing)? (?:the|this|my|me)\\b(?! (?:up|over|way|part|direction|week|month|morning|afternoon|evening|weekend|year|time|same))', 'Look pede at: look at me.'],
  ['\\bthink(?:s|ing)? in (?:you|it|him|her|them|my)\\b', 'Pensar em alguém ou em algo é think about: I think about you.'],
  ['\\bdream(?:s|ed|t|ing)? with\\b', 'Sonhar com é dream about: I dreamed about you.'],
  ['\\bmarried with\\b(?! (?:\\w+ )?(?:kids|children|child|baby))', 'Casado com é married to.'],
  ['\\b(?:good|bad) in (?:english|math|sports|soccer|football|languages|music|\\w+ing)\\b', 'Bom em é good at: good at math.', /in (?:morning|evening|spring|being|king)$/i],
  ['\\bparticipat(?:e|ed|es|ing) (?:of|on)\\b', 'Participate pede in, ou use take part in.'],
  ['\\barriv(?:e|ed|es|ing) to\\b(?! (?:find|see|a scene))', 'Arrive pede in (cidade, país) ou at (lugar): arrive at school.'],
  ['\\b(?:go|goes|went|going|come|came|return|returned) (?:to|in|at) home\\b|\\barriv(?:e|ed|es|ing) (?:in|at) home\\b', 'Home vai sem preposição: go home, arrive home.'],
  ['\\b(?:am|\'m|is|are|was|were|stay|stayed|work|study) in home\\b', 'Em casa é at home.'],
  ['\\b(?:close|near) of\\b|\\bnear from\\b|\\bnext the\\b|\\bin front the\\b', 'Perto de é near ou close to; ao lado de é next to; na frente de é in front of.'],
  ['\\bdifferent of\\b', 'Diferente de é different from.'],
  ['\\bsimilar with\\b|\\baccustomed with\\b', 'Aqui a preposição é to: similar to, accustomed to.'],
  ['\\bdespite of\\b|\\bdespite (?:it|he|she|they|we|I) \\w+', 'Despite vai direto com a coisa: despite the rain. Com uma frase inteira, use although.'],
  ['\\balthough [^.!?]*, but\\b', 'Escolha um só: although ou but.'],
  ['\\bprefer \\w+ than\\b', 'Prefer pede to: I prefer tea to coffee.'],
  ['\\benter(?:s|ed)? in (?:the|my|a|this)\\b', 'Enter vai sem preposição: enter the room.'],
  ['\\bdiscuss(?:ed|ing|es)? about\\b', 'Discuss vai sem about: discuss the plan.'],
  ['\\b(?:ask(?:ed|s)?|tells?|told) to (?:me|him|them|us|her|my)\\b', 'Ask e tell vão sem to: ask him, she told me.'],
  ['\\bexplain(?:ed|s)? (?:me|him|us|them|you)\\b', 'Explain pede to: explain it to me.'],
  ['\\b(?:say|said|says) (?:me|him|us)\\b(?! \\w+,)', 'Dizer a alguém é tell: she told me.'],
  ['\\b(?:say|said|tell|told|explain|explained|give|gave|show|showed) (?:it )?for (?:me|you|him|her|us|them)\\b', 'Aqui "para" é to: say it to me, give it to him.'],
  ['\\bhelp(?:ed|s)? (?:me|you|him|her|us|them) in (?:math|english|my|the|this|history|homework)\\b', 'Ajudar em é help with: help me with math.'],
  ['\\bturn to (?:left|right)\\b|\\bgo to straight\\b', 'Vai sem to: turn left, go straight.'],
  ['\\bof foot\\b|\\b(?:minutes|hours?|go|goes|went|travel|come|came) of (?:bus|car|train|plane|bike)\\b', 'De ônibus é by bus; a pé é on foot.'],
  [`\\b(?:in|at) (?:the )?(?:${DAY})s?\\b(?!'s| (?:market|paper|class|meeting|game|show|night|edition))`, 'Dia da semana pede on: on Monday.'],
  [`\\b(?:on|at) (?:${MONTH})\\b(?! (?:\\d|the|first|second|third|parties|\\w+th\\b|\\w+-))`, 'Mês pede in: in January.'],
  ['\\bin the weekends?\\b', 'Fim de semana pede on: on the weekend.'],
  ['\\b(?:at|on) the (?:morning|afternoon|evening)(?=[.,!?]|$| (?:I|we|he|she|they|you|it|and|because|with|the)\\b)', 'Use in: in the morning. Só night pede at: at night.'],
  ['\\bin (?:noon|midnight)\\b', 'Use at: at noon, at midnight.'],
  ['\\b(?:in|on) next (?:week|month|year|weekend)\\b|\\bon last (?:week|night|month|year|weekend)\\b', 'Com next e last não vai preposição: next week, last year.'],
  ['\\bin (?:the )?(?:tv|internet|instagram|youtube|facebook|whatsapp|tiktok)\\b(?! (?:room|show|series|studio|business|news|and|guide|world|age))', 'Use on: on TV, on the internet, on Instagram.'],
  ['\\bfor to\\b|\\bfor (?:buy|learn|make|see|get|do|speak|eat|be|know|have|meet|improve|finish)\\b(?! or)', 'Para dizer "para fazer", use só to: to learn, to buy.'],
  ['\\b(?:switch|turn|put|take|pick|throw|write|fill|try) (?:on|off|up|out|away|down) (?:it|them)\\b', 'It e them ficam no meio: turn it off, pick them up.'],
  [`\\bthe \\w+ of my (?:${KIN})\\b(?!'s| (?:and|who))|\\bthe \\w+ of me\\b`, 'Com pessoas, use \'s: my sister\'s car. E "o meu" é my: my room.', /the (?:rest|best|better|most|half|photo|picture|front|part|side|sight|kind|voice|death|help|end|face|all|name|two|three|rest|size|memory|image|thought|idea|day|age|birth|love|top|back) of/i],
  // words that are often mixed up
  ['\\bmak(?:e|es|ing) (?:my |the |your |his |her )?homework\\b', 'Lição de casa é com do: do homework.'],
  ['\\bma(?:ke|kes|de|king) (?:a )?part(?:y|ies)\\b', 'Fazer uma festa é have a party ou throw a party.', /part(?:y|ies) (?:plan|food|hat)/i],
  ['\\bma(?:ke|kes|de|king) (?:a |some |many |more )?questions?\\b|\\b(?:do|did|does|doing) (?:a|some|many) questions?\\b', 'Fazer uma pergunta é ask a question.'],
  ['\\bma(?:ke|kes|de|king) (?:a |an )?(?:course|exam|test)\\b', 'Fazer um curso ou uma prova é take a course, take a test.'],
  ['\\bma(?:ke|kes|de|king) (?:sports?|exercises?)\\b', 'Fazer esporte é do sports, play sports ou exercise.'],
  ['\\b(?:do|did|does|doing) a (?:mistake|decision|phone call)\\b', 'Use make: make a mistake, make a decision.'],
  ['\\bassist(?:ed|ing|s)? (?:to )?(?:a |the |my )?(?:movies?|film|tv|class|classes|game|show|series|videos?)\\b', 'Assist é ajudar. Assistir é watch (filme) ou attend (aula).'],
  ['\\bI pretend to (?:travel|study|learn|work|buy|visit|go|live|speak|improve|finish|start)\\b', 'Pretend é fingir. Pretender é plan to ou intend to.'],
  ['\\bknow (?:new|other|different) (?:people|places|countries|cultures|cities|friends)\\b', 'Conhecer gente é meet; conhecer lugares é visit ou see.'],
  ['\\bknow the world\\b', 'Conhecer o mundo é see the world.'],
  ['\\b(?:lose|lost|loses|losing) (?:the|my|a) (?:bus|train|flight|class|plane)\\b(?! of)', 'Perder o ônibus, o voo ou a aula é miss.'],
  ['\\bremember(?:s|ed)? me (?:of|to|that|my)\\b', 'Lembrar alguém de algo é remind: it reminds me of…'],
  ['\\bborrow(?:ed)? me\\b', 'Emprestar é lend: lend me. Borrow é pegar emprestado.'],
  ['\\blearn(?:ed|s)? (?:me|him|her|them|us) (?:to|how|that)\\b', 'Ensinar é teach: she taught me.'],
  ['\\bus(?:e|es|ed|ing) (?!to\\b)(?:\\w+ ){0,2}(?:glasses|jeans|dress|uniform|shoes|jacket|coat|suit|skirt|t-shirt)\\b', 'Usar roupa ou óculos é wear.'],
  ['\\btake (?:breakfast|lunch|dinner)\\b(?! (?:to|with|back|home|orders))', 'Tomar café da manhã, almoçar e jantar é have: have breakfast.'],
  ['\\bpass(?:ed|es)? (?:the |my |a )?(?:weekend|holidays?|vacation|christmas|summer|time (?:with|in|at))\\b', 'Passar tempo é spend: spend the weekend.'],
  ['\\bgo(?:es|ing)? to (?:shopping|swimming|dancing|camping|running|fishing)\\b|\\bwent to (?:shopping|swimming|dancing|camping|fishing)\\b', 'Go + atividade vai sem to: go shopping, go swimming.'],
  ['\\b(?:to|in|at) the shopping\\b(?! (?:mall|center|list|bag|cart|street|district))', 'O shopping é mall: at the mall.'],
  ['\\bgo(?:es|ing)? to the (?:work|bed)\\b', 'Sem the: go to work, go to bed. Também go to school, quando é para estudar.'],
  ['\\ba travel\\b(?! (?:agency|agent|guide|app|blog|bag|writer|book|card|plan|company|show|magazine|ban|mug|pillow|day|channel|site|story|time|journal|diary))', 'Uma viagem é a trip. Travel é o verbo.'],
  ['\\bI have (?:a |one |some )?doubts?\\b(?! about)', 'Tirar uma dúvida é ask a question: I have a question.'],
  ['\\b(?:am|\'m|is|are) with (?:hungry|hunger|cold|fear|afraid|headache|sleep|thirst)\\b|\\bhave (?:hunger|hungry|thirst|thirsty|sleep|fear)\\b', 'Fome, frio, sede, medo e sono são com to be: I am hungry, I am afraid.'],
  ['\\bhow many years (?:do|does|did)? ?\\w+ (?:have|has)\\b', 'Para perguntar a idade: How old are you?'],
  ['\\b(?:hope|think) no(?=[.!,]|$)', 'Aqui a negativa é not: I hope not. I don\'t think so.'],
  ['\\bin (?:the )?name of my\\b', 'Em nome de alguém é on behalf of: on behalf of my family.'],
  // articles, plurals, much and many
  ['\\bthe (?:my|your|his|our|their)\\b|\\b(?:is|are) the (?:mine|yours|hers|ours|theirs)\\b', 'Antes de my, your, his e mine não vai the: my house, it\'s mine.'],
  ['\\bis (?:my|your|our|their)[.!?]$', 'Sozinho no fim da frase é mine, yours, ours, theirs.'],
  ['\\bthe (?:life|society|happiness) (?:is|has|can)\\b', 'Quando se fala em geral, não vai the: Life is short.'],
  ['\\bpeople (?:(?:here|there) )?(?:is|was|has|likes|wants|goes|thinks|needs|says|knows)\\b', 'People é plural: people are, people like.', null, /\b(?:of|for|with|to|about|by|from|than) (?:\w+ ){0,3}people \w+$/i],
  ['\\bmuch (?:people|friends|things|books|problems|years|days|times|students|places|countries|cities|cars|words|children|animals|games|clothes|bananas|apples|eggs|sandwiches|brothers|sisters|hours|minutes|dogs|cats|languages|classes|dollars|tickets)\\b', 'Com o que se pode contar, use many: many people.'],
  ['\\bmany (?:money|water|homework|information|coffee|traffic|salt|sugar|time|work)\\b', 'Com o que não se conta, use much ou a lot of: a lot of money.', null, /\bmany (?:time|work|coffee|water)$/i],
  ['\\bthis (?:people|things|books|children|words|places|days|years|problems|shoes|friends|cars|houses|women|men|clothes)\\b', 'Com plural use these: these books.'],
  ['\\bthese (?:thing|book|child|word|place|day|year|problem|house|car|friend|man|woman|person|week|movie)\\b', 'Com singular use this: this book.'],
  ['\\b(?:every|each) (?:days|people|years|things|times|weeks|months|books|friends|words|places|countries|students)\\b', 'Depois de every vem singular: every day.'],
  ['\\banother (?:people|things|places|countries|cities|words|friends|students|books|problems|days|times)\\b', 'Com plural use other: other people.'],
  ['\\bothers (?:people|things|places|countries|cities|words|friends|students|books|problems|days|times)\\b', 'Antes de um nome, other fica sem s: other people.'],
  ['(?:\\b\\w+ )?\\ball (?:days|weeks|mornings|nights|months)\\b', 'Todos os dias é every day. All day é o dia inteiro.', /^(?:of|above) /i],
  ['\\ban? (?:information|advice|homework|furniture|news|bread|money|luggage|rice|software|feedback)(?=[.,!?]|$| (?:about|that|for|to|and|from|new|in)\\b)', 'Esta palavra não se conta, então não leva a: some information, some bread.'],
  ['\\ba (?:\\w+ )?(?:pants|jeans|shorts|scissors|sunglasses)\\b', 'Esta palavra é plural em inglês: red pants, sem a. Ou: a pair of pants.'],
  ['\\ban? (?:\\w+ )?(?:girl|boy|city|house|car|dog|person|woman|man|movie|book|place|furniture|teacher) (?:famous|beautiful|big|small|expensive|new|old|interesting|important|intelligent|French|Brazilian|Italian)(?=[.,!?]|$)', 'A qualidade vem antes: a famous city, a new car.', null, /\b(?:make|makes|made|making|find|finds|keep) (?:\w+ ){1,4}$/i],
  ['\\b(?:isn\'t|aren\'t|don\'t|doesn\'t|didn\'t) (?:have |want |need )?some (?!of|people|day|times)\\w+', 'Depois de not, some vira any: we don\'t have any milk.'],
  [`\\b(?:${MONTH}|May) (?:one|two|three|four|five|six|seven|eight|nine|ten)\\b|\\bthe day (?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten)\\b|\\bthe floor (?:\\d|two|three|four)|\\bthe (?:two|three|four|five) floor\\b`, 'Datas e andares pedem número de ordem: May third, on the 10th, the second floor.'],
  // comparing and how much
  ['\\bmore (?:better|worse|bigger|smaller|easier|cheaper|faster|older|younger|taller|shorter|happier|hotter|colder|nicer|stronger|harder|longer|richer|busier|safer|funnier)\\b', 'Com -er não vai more: better, easier.'],
  [`\\bmore (?:${EASY})(?= than|[.,!?]|$)`, 'Adjetivo curto ganha -er: bigger, cheaper. Good vira better, bad vira worse.'],
  [`\\bthe most (?:${EASY})\\b|\\bthe more (?:nice|close|${EASY}) (?!the\\b)\\w+`, 'Adjetivo curto ganha -est: the biggest, the nicest. Good vira the best, bad vira the worst.'],
  ['\\b(?:better|bigger|smaller|easier|cheaper|faster|older|younger|taller) that (?:me|you|him|us|them|the|my|his|her)\\b', 'Para comparar, use than: bigger than me.'],
  ['\\b(?:best|biggest|most \\w+) \\w+ of the (?:world|city|country|class|school)\\b', 'Depois de "o mais…", o lugar vem com in: the best pizza in the world.'],
  ['\\bas \\w+ than\\b', 'Tão… quanto é as… as: as tall as me.'],
  ['\\blike if (?:he|she|I|it|we|they|you|nobody|nothing|everything)\\b', '"Como se" é as if: as if nobody was there.', null, /\b(?:what|how)\b[^.!?]* like if \w+$/i],
  ['\\b(?:is|are|was|am|\'s|\'m|\'re) (?:so )?much (?:good|beautiful|nice|happy|big|important|interesting|difficult|easy|expensive|tired|cold|hot)\\b', 'Antes de um adjetivo use very: very good.'],
  ['\\btoo much (?:hot|cold|big|small|expensive|tired|old|young|late|early|difficult|easy|far|heavy|long|good|loud)\\b', 'Antes de um adjetivo vai só too: too hot.'],
  ['\\benough (?:old|big|good|tall|strong|warm|fast|rich|young|smart|long)(?=[.,!?]|$| (?:to|for)\\b)', 'Enough vem depois do adjetivo: old enough.'],
  ['\\bvery (?:fantastic|amazing|awesome|delicious|wonderful|excellent|perfect|terrible|huge|enormous|fascinating)\\b', 'Esta palavra já é forte. Use really no lugar de very: really delicious.'],
  ['\\ba so \\w+', 'Tão… com um nome é such a: such a beautiful day.'],
  ['\\bsuch (?:tall|big|good|nice|beautiful|happy|tired|expensive|difficult)(?=[.,!?]|$)', 'Sem nome depois, use so: he is so tall.'],
  ['\\bI very (?:like|love|want|enjoy)\\b|\\b(?:like|love)s? too much\\b', 'Use really: I really like it. Ou: I like it very much.'],
  ['\\b(?:like|love|enjoy)s? very much (?!and\\b|but\\b|when\\b|because\\b|to be\\b|that\\b|in\\b|at\\b|on\\b|if\\b|as\\b|for\\b)\\w+', 'Very much vai no fim: I like music very much.'],
  ['\\b(?:speaks?|sings?|plays?|dances?|cooks?|drives?|writes?) (?:english |portuguese |very |so |really |the \\w+ ){0,3}good(?=[.,!?]|$| and\\b| but\\b)', 'Para dizer como se faz, use well: she speaks well.'],
  ['\\b(?:don\'t|doesn\'t|didn\'t|can\'t|won\'t|couldn\'t|haven\'t|hasn\'t) (?:\\w+ )?(?:nothing|nobody|no one|nowhere|never|hardly|no (?!to\\b|and\\b|or\\b|matter\\b|longer\\b|one\\b|more\\b|less\\b)\\w+)\\b', 'Uma negação basta: I don\'t know anything. Ou: I know nothing.'],
  ['\\b(?:don\'t|doesn\'t|didn\'t|isn\'t|am not|\'m not) [^.!?,]* too[.!]', '"Também não" é either: I don\'t like it either.', /too (?:much|many)/i],
  // the place of always, never, usually
  ['\\b(?:I|we|you|they) (?:always|never|usually|often|sometimes) (?:am|are)\\b|\\b(?:he|she|it) (?:always|never|usually|often|sometimes) is\\b', 'Com to be, always e never vêm depois: I am always tired.'],
  ['\\b(?:wake up|get up|go|eat|study|work|get) (?:always|usually|never)\\b', 'Always, usually e never vêm antes do verbo: I always get up at six.'],
  // time words
  ['\\bthis night\\b|\\btoday (?:at )?night\\b', 'Hoje à noite é tonight.'],
  ['\\btoday morning\\b|\\btoday (?:afternoon|evening)\\b', 'Hoje de manhã é this morning.'],
  ['\\byesterday (?:at )?night\\b', 'Ontem à noite é last night.'],
  // a and an
  ['\\ba (?=[aeiou])(?!(?:and|or|is|in|on|at|of|are|as|if|it|am|us|up|I|e|i|o|u|a)\\b)(?!uni(?!m|n)|use|usual|usa|euro|one\\b|once|ut|ub|ur[aio])\\w+', 'Antes de som de vogal use an: an apple.'],
  ['\\ba (?:hour|honest|honor)\\b', 'O h de hour e honest não tem som, então use an: an hour.'],
  ['\\ban (?=[bcdfgjklmnpqrstvwyz])\\w+', 'Antes de som de consoante use a: a book.', /^an [A-Z]{2,}|^an [A-Z]$/],
  ['\\ban (?:university|uniform|useful|european|one-|unit|user)', 'O som inicial aqui é de consoante (iu, uan), então use a: a university.'],
].map(([find, why, fine, before]) => ({ find: new RegExp(find, 'gi'), why, fine, before }));

// These look at capital letters and signs, so they need the text exactly as it was typed.
const EXACT = [
  [/(?:^|\s)i(?=\s|'m|'ll|'ve|'d|$)/g, 'Eu, I, é sempre maiúsculo.'],
  [/\b[Mm]y name [A-Z][a-z]+/g, 'Falta o verbo: My name is Ana.'],
  [new RegExp(`\\b(?:${DAY}|${MONTH}|english|portuguese|brazilian|brazil|american|christmas)\\b`, 'g'), 'Dias, meses, países e línguas começam com letra maiúscula.'],
  [/(?:^|[^.][.!?]\s+)[a-z]\w*/g, 'Cada frase começa com letra maiúscula.', /\b(?:Mrs?|Ms|Dr|St|[ap]\.m|U\.S|e\.g|i\.e|etc|vs)\.\s+\w+$/i],
  [/\w+ +[,.!?](?!\.)/g, 'O sinal gruda na palavra de antes, sem espaço.'],
  [/\w[,!?](?=[A-Za-z])/g, 'Depois do sinal vem um espaço.'],
];

// The hints for a text in the order of the text: [{ found, why }]
export function hints(text, most = 6) {
  const clean = text.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\.{3}/g, '…  '), out = [];   // three dots do not end a sentence
  const add = (at, found, why) => out.push({ at, found: found.trim(), why });
  for (const s of clean.matchAll(/[^.!?\n]+[.!?]*/g)) {
    const start = s.index + s[0].length - s[0].trimStart().length, sentence = s[0].trim();
    for (const { find, why, fine, before } of RULES) for (const m of sentence.matchAll(find)) {
      if (!fine?.test(m[0]) && !before?.test(sentence.slice(0, m.index + m[0].length))) add(start + m.index, m[0].replace(/^[,;] /, ''), why);
    }
  }
  for (const [find, why, before] of EXACT) for (const m of clean.matchAll(find)) if (!before?.test(clean.slice(0, m.index + m[0].length))) add(m.index, m[0].replace(/^[^.][.!?]/, ''), why);
  for (const m of clean.matchAll(/[a-z]+/gi)) if (SPELLING[m[0].toLowerCase()]) add(m.index, m[0], `Escreva: ${SPELLING[m[0].toLowerCase()]}`);
  const seen = new Set();
  return out.sort((a, b) => a.at - b.at).filter(h => !seen.has(h.why) && seen.add(h.why)).slice(0, most).map(({ found, why }) => ({ found, why }));
}
