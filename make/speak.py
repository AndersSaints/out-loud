"""How to read the texts. The voice only gets plain spelling, so names and words with two readings are respelled for it ("Resseefee").
The sounds tell the checker (listen.py) what it must hear. Signs: A=ay, I=eye, O=oh, W=ow, Y=oy, T=American tap, ʤ=j, ʧ=ch."""
import re
from lines import LINES

# name: (sounds, spelling for the voice). No spelling: the voice reads the name well as it is.
NAMES = {
 'São Paulo': ('sW pˈWlO', 'Sao Paulo'), 'Belo Horizonte': ('bˈɛlO ˌɔɹɪzˈɑnti', 'Bello Orizontee'), 'Minas Gerais': ('mˈinəs ʒəɹˈIs', 'Meenas Jerice'), 'Rua da Aurora': ('hˈuə də WɹˈɔɹA', 'Hoo-ah da Ow-rora'), 'Dona Marta': ('dˈOnə mˈɑɹtə', ''),
 'Recife': ('ɹəsˈifi', 'Resseefee'), "Davi": ('dɑvˈi', 'Dahvee'), 'Duarte': ('duˈɑɹtA', 'Duartay'), 'João': ('ʒuˈWn', 'Zhoo-own|Zhwown|Zhu-ow|Zhoo-ow'), 'Caio': ('kˈIO', ''), 'Rui': ('hˈui', 'Hooey'), 'Thiago': ('tiˈɑɡO', ''), 'Tee-AH-go': ('tˈiˈɑɡˈO', 'tee-ah-go'), 'Sérgio': ('sˈɛɹʤiO', 'Sairzhio'), 'Márcia': ('mˈɑɹsiə', ''), 'Paulo': ('pˈWlO', ''),
 'Camila': ('kəmˈilə', 'Cameela'), 'Minas': ('mˈinəs', 'Meenas'), 'Natal': ('nətˈɑl', 'Natahl'), 'Belém': ('bəlˈɛm', 'Belem'), 'Bahia': ('bəˈiə', 'Buh-eeya'), 'Curitiba': ('kˌʊɹətˈibə', ''), 'Florianópolis': ('flˌɔɹiənˈɑpəlɪs', 'Florianopolis'), 'Floripa': ('flɔɹˈipə', 'Floreepa'), 'Lopes': ('lˈOpɛs', 'Lopess'), 'Rua': ('hˈuə', 'Hooa'),
 'Lucía': ('lusˈiə', 'Luceea'), 'Sofía': ('sOfˈiə', 'Sofia'), 'Andrés': ('ɑndɹˈAs', 'Ahndrace'), 'Rodrigo': ('ɹɑdɹˈiɡO', ''), 'Emilio': ('ɪmˈiliO', 'Emeelio'), 'Hernán': ('ɛɹnˈɑn', 'Air-nahn'), 'Señora': ('sənjˈɔɹə', 'Senyora'), 'Ortiz': ('ɔɹtˈiz', ''), 'Teo': ('tˈAO', ''), 'Restrepo': ('ɹɛstɹˈApO', 'Rest-ray-po'), 'Marisol': ('mˌæɹisˈOl', '|Mari-sole|Marry-soul|Mahree-sole'), 'Medellín': ('mˌɛdəjˈin', 'Meh-deh-yeen'),
 'Valparaíso': ('vˌælpəɹˈIzO', 'Valparaiso'), 'Quispe': ('kˈispA', 'Keece-pay'), 'Amara': ('əmˈɑɹə', ''), 'Tereza': ('təɹˈAzə', 'Terayza'), 'Jonas': ('jˈOnəs', 'Yonas'), 'Eszter': ('ˈɛstəɹ', 'Ester'), 'Ilona': ('ɪlˈOnə', ''), 'Tisza': ('tˈisə', 'Tee-sah'), 'Nikos': ('nˈikOs', 'Neekos'), 'Petros': ('pˈɛtɹOs', ''), 'Stavros': ('stˈɑvɹOs', 'Stahv-ross'),
 'Hélène': ('ɛlˈɛn', 'Ellenne'), 'Tremblay': ('tɹˈɑmblA', 'Trom-blay'), 'Piotr': ('pjˈOTəɹ', 'Pyoter|Pyo-ter|Pyotter|Pyohter'), 'Otieno': ('ˌOtiˈAnO', 'Oti-ayno'), 'Lotte': ('lˈɑTə', 'Lotta|Lot-uh|Lottuh'), 'Mihai': ('mihˈI', 'Mee-high'), 'Emre': ('ˈɛmɹA', 'Emray'), 'Yilmaz': ('jˈɪlmɑz', 'Yil-mahz'), 'Izmir': ('ˈɪzmɪɹ', 'Izmeer'), 'Kwame': ('kwˈɑmA', ''), 'Mensah': ('mˈɛnsə', ''), 'Accra': ('əkɹˈɑ', 'Uh-crah'),
 'Wanjiru': ('wɑnʤˈiɹu', 'Wahn-jee-roo'), 'Kamau': ('kəmˈW', ''), 'Nakuru': ('nəkˈuɹu', 'Nah-koo-roo'), 'Gabor': ('ɡˈɑbɔɹ', 'Gah-bore'), 'Busan': ('busˈɑn', 'Boosahn'), 'Elif': ('əlˈif', 'Eleef'), 'Pavel': ('pˈɑvəl', 'Pahvel'), 'Jan': ('jˈɑn', 'Yahn'), 'Pieter': ('pˈiTəɹ', 'Peter'), 'Priya': ('pɹˈiə', 'Pree-ya'),
 'Dae-ho': ('dˈAhO', 'Day-ho'), 'Hoa': ('hwˈɑ', 'Hwa'), 'Min-jun': ('mˈɪnʤˈun', 'Min Joon'), 'Brno': ('bˈɜɹnO', 'Burno'), 'Gigil': ('ɡˈiɡil', 'Ghee-gheel|Geegeel'), 'gigil': ('ɡˈiɡil', 'ghee-gheel|geegeel'), 'Bia': ('bˈiə', ''), 'Bea': ('bˈi', 'Bee'), 'Luana': ('luˈɑnə', ''), 'Luanda': ('luˈɑndə', ''), 'Huey': ('hjˈui', ''), 'Efua': ('ɛfˈuə', 'Effooa'), 'Adwoa': ('ˈɑʤuə', 'Ahjuwa'),
 'Arequipa': ('ˌɑɹəkˈipə', 'Arakeepa|Ah-ra-keepa|Arra-keepa'), 'Cali': ('kˈɑli', 'Kolly'), 'Ana': ('ˈɑnə', 'Ahna'), 'Arjun': ('ˈɑɹʤun', 'Arjoon'), 'Nair': ('nˈIəɹ', 'Nire'), 'Pune': ('pˈunə', 'Poona'), 'Mithu': ('mˈitu', 'Meetoo'), 'Cebu': ('sAbˈu', 'Say-boo'), 'Dani': ('dˈæni', ''), 'Duda': ('dˈudə', ''), 'Eleni': ('ɛlˈɛni', 'Eh-lenny'), 'Farouk': ('fəɹˈuk', 'Fa-rook|Fuh-rook|Farook|Fa-ruke'), 'Fuentes': ('fwˈɛntɛs', 'Fwentess'),
 'Hana': ('hˈɑnə', 'Hahna'), 'Ibadan': ('ibˈɑdɑn', 'Ee-bah-dahn'), 'Ito': ('ˈitO', ''), 'Karim': ('kəɹˈim', ''), 'Lagos': ('lˈAɡɑs', 'Laygoss'), 'Lia': ('lˈiə', ''), 'Lima': ('lˈimə', ''), 'Lina': ('lˈinə', ''), 'Luis': ('luˈis', 'Loo-eece'), 'Mei': ('mˈA', ''), 'Monika': ('mˈɑnɪkə', ''), 'Oaxaca': ('wəhˈɑkə', ''), 'Rao': ('ɹˈW', ''), 'Ravi': ('ɹˈɑvi', ''), 'Renata': ('ɹənˈɑTə', ''), 'Rojas': ('ɹˈOhɑs', ''),
 'Samira': ('səmˈɪɹə', ''), 'Sato': ('sˈɑtO', ''), 'Siobhan': ('ʃɪvˈɔn', 'Shivawn'), 'Tico': ('tˈikO', ''), 'Theo': ('θˈiO', ''), 'Nina': ('nˈinə', ''), 'Tomate': ('tOmˈɑʧi', 'Toh-mah-chee'), 'Delroy': ('dˈɛlɹY', ''), 'Rosario': ('ɹOzˈɑɹiO', ''), 'Kenji': ('kˈɛnʤi', ''), 'Meera': ('mˈɪɹə', ''), 'Bram': ('bɹˈɑm', 'Brahm'), 'Brisbane': ('bɹˈɪzbən', '|Brizbun'),
 'Que saudade dessa cara feia': ('ki sWdˈɑʤi dˈɛsə kˈɑɹə fˈAə', 'Kee sow-dodgy dessa kahra fay-a|Kee sahw-dah-jee dessa kahra faya|Kee saow-dah-jee dessa kahra fay-uh'), 'Depois a gente dá um jeitinho': ('depˈYs ə ʒˈAnʧi dˈɑ un ʒAʧˈinju', 'Deh-poyce ah zhainchy dah oon zhaycheenyoo'), 'Está dormindo': ('ɪstˈɑ dɔɹmˈindu', 'Istah dormeen-doo'), 'seu teimoso': ('sˈAu tAmˈOzu', 'say-oo tay-mozoo'), 'bom apetite': ('bˈOn ˌɑpəʧˈiʧi', 'bone appacheechy'), 'Então': ('ɛntˈWn', 'Entown'),
 'saudade': ('sWdˈɑʤi', 'sow-dodgy|sahw-dah-jee|saow-dah-jee|sah-oo-dah-jee|sou-dah-jee'), 'Saudade': ('sWdˈɑʤi', 'Sow-dodgy|Sahw-dah-jee|Saow-dah-jee|Sah-oo-dah-jee|Sou-dah-jee'), 'Sow-dah-gee': ('sWdˈɑʤi', 'Sow-dodgy|Sahw-dah-jee|Saow-dah-jee|Sah-oo-dah-jee|Sou-dah-jee'), 'cafuné': ('kˌɑfunˈA', 'kah-foo-nay'), 'jeitinho': ('ʤAʧˈinju', 'zhay-cheen-yoo'), 'magro': ('mˈɑɡɹu', 'mah-groo'), 'brigadeiro': ('bɹˌiɡədˈAɹu', 'briga-day-roo'), 'parentes': ('pɑɹˈɛnʧɪs', 'pah-ren-cheese|parenchis|pah-rent-chis|pa-ren-chees'), 'querida': ('kAɹˈidə', 'kay-ree-dah'),
 'Whaddaya': ('wˌʌTəjˈə', '|Wuddaya|Whadda ya|Wudda-yuh'), "I'mma": ('ˈImə', ''), 'Lemme': ('lˈɛmi', 'Lemmee'), 'Gimme': ('ɡˈɪmi', ''), 'dunno': ('dənˈO', ''), 'wanna': ('wˈɑnə', ''), 'gonna': ('ɡˈʌnə', ''), 'kinda': ('kˈIndə', ''), 'sorta': ('sˈɔɹTə', ''), 'outta': ('ˈWTə', ''), 'gotta': ('ɡˈɑTə', ''), 'Gotcha': ('ɡˈɑʧə', ''),
 # names and phrases of the longer lessons
 'craic': ('kɹˈæk', 'crack'),
 'Porto Alegre': ('pˈɔɹTO əlˈɛɡɹi', 'Porto Allegree'), 'Alves': ('ˈɑlvəs', 'Ahlvess'), 'Amaral': ('ˌɑməɹˈɑl', 'Ahma-rahl'), 'Amari': ('əmˈɑɹi', ''), 'Aomori': ('Wmˈɔɹi', 'Ow-mori'), 'Beto': ('bˈɛtO', 'Betto'), 'Hola. Buenos días': ('ˈOlə bwˈAnOs dˈiəs', 'Ola. Bwenos deeas'), 'Hola': ('ˈOlə', 'Ola'), 'Brasília': ('bɹəzˈiliə', 'Brazeelia'), 'Ceará': ('sˌAəɹˈɑ', 'Say-ah-rah'), 'Chapada Diamantina': ('ʃəpˈɑdə diəmɑntˈinə', 'Shapahda Deeaman-teena'), 'Couto': ('kˈOtO', 'Koto'), 'Curupira': ('kˌuɹupˈiɹə', 'Kooroo-peera'), 'Dalva': ('dˈɑlvə', 'Dahlva'), 'Diaz': ('dˈiəz', 'Dee-az'),
 'Espírito Santo': ('ɪspˈɪɹitu sˈɑntu', 'Espeeritoo Sahntoo'), 'Festa Junina': ('fˈɛstə ʒunˈinə', 'Festa Zhooneena'), 'Fontes': ('fˈɑntɛs', 'Fontess'), 'Frieda': ('fɹˈidə', 'Freeda'), 'Graça': ('ɡɹˈɑsə', 'Grah-sa'), 'Jetibá': ('ʒˌɛʧibˈɑ', 'Zhetchee-bah'), 'Joaquim': ('ʒwɑkˈim', 'Zhwah-keem'), 'Zhwah-keem': ('ʒwˈɑkˈim', ''), 'Joe-a-kim': ('ʤˈOəkˈɪm', ''), 'Sigh-oh-ban': ('sˈIObˈæn', ''), 'shiv-awn': ('ʃˈɪvˈɔn', ''), 'Xanthe': ('zˈænθi', 'Zan-thee'), 'Zan-thee': ('zˈænθˈi', ''), 'Jorge': ('hˈɔɹhA', 'Hor-hay'), 'Klug': ('klˈuɡ', 'Kloog'), 'Lençóis': ('lɛnsˈYs', 'Len-soyce'), 'Lur-des': ('lˈʊɹʤˈis', 'Loor-jeece'), 'Vó Lurdes': ('vˈɔ lˈʊɹʤis', 'Vaw Loor-jeece'), 'Vô Tonico': ('vˈO tOnˈikO', 'Voh Toneeko'), 'São Luís': ('sˈW luˈis', 'Sao Loo-eece'),
 'Manaus': ('mənˈWs', 'Manouse'), 'Moraes': ('mɔɹˈIs', 'Mo-rice'), 'Moreira': ('mɔɹˈAɹə', 'Mo-ray-ra'), 'Murray': ('mˈɜɹi', ''), 'mutirão': ('mˌuʧiɹˈWn', 'moo-chee-rown'), 'Nazaré': ('nˌɑzəɹˈA', 'Nahza-ray'), 'Nilo': ('nˈilO', 'Neelo'), 'Nunes': ('nˈunɪs', 'Nooness'), 'Odete': ('OdˈɛT', 'Oh-dett'), 'Ouro Preto': ('ˈOɹu pɹˈAtu', 'Oroo Praytoo'), 'Pernambuco': ('pˌɜɹnəmbˈukO', 'Pernam-booko'), 'Pilar': ('pɪlˈɑɹ', 'Pee-lar'), 'roça': ('hˈɔsə', 'haw-sah'), 'Semmelweis': ('zˈɛməlvˌIs', 'Zemmel-vice'), 'Senhora': ('sənjˈɔɹə', 'Senyora'), 'Sergio': ('sˈɛɹʤiO', 'Sairzhio'), 'Socorro': ('sOkˈOhO', 'So-koho'), 'Sofia': ('sOfˈiə', ''), 'Souza': ('sˈOzə', 'Soza'), 'Thais': ('tɑˈis', 'Tah-eece'), 'Tiago': ('tiˈɑɡO', ''), 'Zé': ('zˈA', 'Zay'),
 'Ich bin, du bist': ('ˈɪk bˈɪn dˈu bˈɪst', 'Ick bin, doo bist'), 'Hör uff': ('hˈɜɹ ˈʊf', 'Hur oof'), 'Isch wars': ('ˈɪʃ vˈɑɹs', 'Ish varss'), 'Hör auf': ('hˈɜɹ ˈWf', 'Hur owf'), 'Ich war es': ('ˈɪk vˈɑɹ ˈɛs', 'Ick var ess'), 'Isch saa nix': ('ˈɪʃ zˈɑ nˈɪks', 'Ish zah nix'), 'Liebe Schwester': ('lˈibə ʃvˈɛstəɹ', 'Leeba shvester'), 'Eft! Ide': ('ˈɛft ˈId', 'Eft! Eyed'),
 'Mm-hm': ('ˌʌmhˈʌm', 'Mm-hmm|Um-hum'), 'Mm': ('ˈʌm', 'Mmm'), 'Hm': ('hˈʌm', 'Hmm'), 'Shh': ('ʃ', 'Shhh'), 'Ow': ('ˈW', '')}

# A word on its own: which reading is meant. index.py takes the phonetic spelling on the page from here too; SPELL is what the voice gets.
ALONE = {'and': 'ˈænd', 'than': 'ðˈæn', "you'll": 'jˈul', 'unless': 'ʌnlˈɛs', 'live': 'lˈɪv', 'close': 'klˈOz', 'use': 'jˈuz', 'read': 'ɹˈid', 'invite': 'ɪnvˈIt', 'graduate': 'ɡɹˈæʤʊˌAt', 'suspect': 'sˈʌspˌɛkt', 'progress': 'pɹˈɑɡɹəs', 'articulate': 'ɑɹtˈɪkjələt', 'separate': 'sˈɛpəɹˌAt', 'increase': 'ɪnkɹˈis', 'transport': 'tɹænspˈɔɹt', 'convict': 'kənvˈɪkt', 'conduct': 'kəndˈʌkt', 'intimate': 'ˈɪntəmət', 'elaborate': 'ɪlˈæbəɹət'}
SPELL = {'live': 'liv', 'close': 'cloze', 'use': 'yooz', 'read': 'reed', "you'll": 'yule', "we'll": 'weel', 'tear': 'teer', 'the': 'thuh', 'to': 'too', 'I': 'eye', 'articulate': 'articulet', 'nitpick': 'knitpick', 'island': 'eyeland'}
HEARD = {'nitpick': 'nˈɪtpɪk', 'island': 'ˈIlənd', 'the': 'ðˈə', 'to': 'tˈu', 'a': 'ə', 'or': 'ˈɔɹ', 'for': 'fˈɔɹ', 'at': 'ˈæt', 'us': 'ˈʌs', 'I': 'ˈI', 'project': 'pɹˈɑʤɛkt', 'projects': 'pɹˈɑʤɛkts', 'permit': 'pˈɜɹmɪt', 'contract': 'kˈɑntɹækt', 'refund': 'ɹˈifʌnd', 'discount': 'dˈɪskWnt', 'desert': 'dˈɛzəɹt', 'refuse': 'ɹəfjˈuz', 'address': 'ˈædɹɛs', 'perfect': 'pˈɜɹfɪkt', 'estimate': 'ˈɛstəmət', 'wind': 'wˈɪnd', 'tear': 'tˈɪɹ', 'minute': 'mˈɪnɪt', 'loose': 'lˈus', 'soot': 'sˈʊt', 'wooed': 'wˈud', 'shooed': 'ʃˈud', "we'll": 'wˈil'}

# Words with two readings inside a line: (pattern, sounds, spelling)
READ = [(r'\b[Rr]ead(?= in bed\b| a book\b| and sleep|, and I\b| a story\b| it again| into\b| the room| the next line| the idea|\.$)|(?<=meant to )read|(?<=to )read\b', 'ɹˈid', 'reed'),
 (r"(?<=He )read(?= your address| the message| two)|(?<=We )read(?= your)|(?<=they )read(?= the first)|(?<=committee )read|(?<=I )read(?= it in one night)|(?<=You )read(?= it\?)|(?<=I've )read|(?<=only )read|(?<=envelope, )read|(?<=Arjun )read|(?<=has )read|(?<=and )read(?= it to| the letter| novels)", 'ɹˈɛd', 'red'),
 (r'\b[Uu]sed to\b', 'jˈustə', 'yoosta'), (r"(?<=didn't )use to\b", 'jˈustə', '|used to'), (r'\buse to\b', 'jˈustə', ''), (r'\bAmend(?= it\b)', 'əmˈɛnd', 'Uh-mend'), (r'\bMs\.', 'mˈɪz', 'Miz'), (r'\blives(?= in\b)', 'lˈɪvz', ''), (r'\bhouses\b', 'hˈWzɪz', ''), (r'(?<=\bA )bow\b', 'bˈW', 'bough'), (r'\b[Ll]ive(?= music)|(?<=microphone been )live|(?<=[Ww]e were )live|(?<=[Gg]oing )live|(?<=[Oo]n )live\b|(?<=Monday, )live\b', 'lˈIv', 'lyve'), (r'\blive(?= and breathe)', 'lˈɪv', 'liv'), (r'\btear\b', 'tˈɪɹ', 'teer'), (r'\btears\b', 'tˈɪɹz', 'teers'), (r'\bused(?= two\b| the\b)', 'jˈuzd', 'yoozd'), (r'\bsay ah\b', 'sˈA ˈɑ', 'say ahh|say aah'), (r'\byooou\b', 'jˈu', 'youuu'),
 (r'\bgraduate(?= estimates)', 'ɡɹˈæʤuət', 'graduet'), (r'(?<=graduate )estimates\b', 'ˈɛstəmAts', ''), (r'(?<=two )separate\b', 'sˈɛpɹət', ''),
 (r'\bclose(?= early)', 'klˈOz', 'cloze'), (r'\bClose(?=, window)|(?<=window, )close', 'klˈOz', 'cloze'),
 (r'\ba record\b', 'ə ɹˈɛkəɹd', ''), (r'^to record\b', 'tə ɹɪkˈɔɹd', 'to re-cord'), (r'\ban? increase\b', 'ən ˈɪnkɹis', ''), (r'^to increase\b', 'tu ɪnkɹˈis', ''), (r'^a contract\b', 'ə kˈɑntɹækt', ''), (r'^to contract\b', 'tə kəntɹˈækt', ''), (r'^a project\b', 'ə pɹˈɑʤɛkt', ''), (r'^to project\b', 'tə pɹəʤˈɛkt', ''),
 (r'^a permit\b', 'ə pˈɜɹmɪt', ''), (r'^to permit\b|(?<=won\'t )permit', 'tə pəɹmˈɪt', ''), (r'\ban export\b|(?<=big )export\b', 'ˈɛkspɔɹt', ''), (r'^to export\b', 'tu ɪkspˈɔɹt', ''),
 (r'^to estimate$', 'tu ˈɛstəmAt', ''), (r'^an estimate$', 'ən ˈɛstəmət', 'an estimet'), (r'^to separate$', 'tə sˈɛpəɹAt', ''), (r'^separate rooms$', 'sˈɛpɹət ɹˈumz', ''), (r'^to graduate$', 'tə ɡɹˈæʤuAt', ''), (r'^a graduate$', 'ə ɡɹˈæʤuət', 'a graduet'), (r'^to duplicate$', 'tə dˈuplɪkAt', ''), (r'^a duplicate$', 'ə dˈuplɪkət', 'a duplicket'),
 (r'^to associate$', 'tu əsˈOʃiAt', ''), (r'^an associate$', 'ən əsˈOʃiət', 'an associet'), (r'^to moderate$', 'tə mˈɑdəɹAt', ''), (r'^a moderate price$', 'ə mˈɑdəɹət pɹˈIs', ''),
 (r'(?<=She )read(?= the letter)', 'ɹˈɛd', 'red'), (r'\b[Ll]ives\b', 'lˈɪvz', ''), (r'\b[Ll]ive\b', 'lˈɪv', ''), (r'\b[Uu]se\b', 'jˈuz', ''), (r'\b[Ee]xcuse(?= me\b)', 'ɪkskjˈuz', ''), (r"(?<=devil's )advocate\b", 'ˈædvəkət', ''), (r'\bbows(?= a little)', 'bˈWz', ''), (r'\bseparate(?= the facts)', 'sˈɛpəɹAt', ''),
 (r'\b[Cc]lose(?=,? (your|the|one|it|my|early|unless|window)\b)|(?<=window, )close\b', 'klˈOz', '')]

# Words that lose a syllable when people say them. index.py uses them; AMERICAN ones are not for Grace, who is English.
EVERYWHERE = {'every': 'ˈɛvɹi', 'everything': 'ˈɛvɹiθˌɪŋ', 'favorite': 'fˈAvɹət', 'different': 'dˈɪfɹənt', 'difference': 'dˈɪfɹəns'}
AMERICAN = {'comfortable': 'kˈʌmftəɹbᵊl', 'uncomfortable': 'ˌʌnkˈʌmftəɹbᵊl', 'chocolate': 'ʧˈɑklət', 'controversial': 'kˌɑntɹəvˈɜɹʃəl'}

# Units that teach fast speech: the practice lines are recorded the way the lesson says people really say them.
FAST_UNITS = 'a2-02 a2-12 b1-04 b1-05 b1-08 b1-10 b2-06 b2-10 c1-02 c1-03 c1-05 c1-10 c1-12 c2-05 c2-12'.split()
FAST = [('did you', 'dˈɪʤə', 'didja'), ('would you', 'wˈʊʤə', 'wouldja'), ('could you', 'kˈʊʤə', 'couldja'), ("don't you", 'dˈOnʧə', 'doncha'), ("won't you", 'wˈOnʧə', 'woncha'), ("can't you", 'kˈænʧə', 'cancha'), ("didn't you", 'dˈɪdənʧə', 'didn-cha'), ("wouldn't you", 'wˈʊdənʧə', 'wouldn-cha'), ("aren't you", 'ˈɑɹnʧə', 'arncha'),
 ("weren't you", 'wˈɜɹnʧə', 'wurncha'), ("haven't you", 'hˈævənʧə', 'haven-cha'), ("hadn't you", 'hˈædənʧə', 'hadn-cha'), ('got you', 'ɡˈɑʧə', 'gotcha'), ('what do you', 'wˌʌTəjə', 'whaddaya'), ('want to', 'wˈɑnə', 'wanna'), ('have to', 'hˈæftə', 'hafta'), ('has to', 'hˈæstə', 'hasta'), ('supposed to', 'səpˈOstə', 'supposta'),
 (r'let me(?= \w)', 'lˈɛmi', 'lemmee'), ('give me', 'ɡˈɪmi', 'gimme'), ('kind of', 'kˈIndə', 'kinda'), ('sort of', 'sˈɔɹTə', 'sorta'), ('out of', 'ˈWTə', 'outta'), ("don't know", 'dənˈO', 'dunno'), ('tell him', 'tˈɛlɪm', "tell 'im"), ('told him', 'tˈOldɪm', "told 'im"), ('tell her', 'tˈɛləɹ', "tell 'er"), ('call him', 'kˈɔlɪm', "call 'im"), ('call her', 'kˈɔləɹ', "call 'er"), ('ask him', 'ˈæskɪm', "ask 'im"), ('ask her', 'ˈæskəɹ', "ask 'er"),
 ('give him', 'ɡˈɪvɪm', "give 'im"), ('gave him his', 'ɡˈAvɪm ɪz', "gave 'im 'is"), ('like her', 'lˈIkəɹ', "like 'er"), ('like his', 'lˈIkɪz', "like 'is"), ('see her', 'sˈiəɹ', "see 'er"), ('did he', 'dˈɪdi', "did 'e"), ('what her', 'wʌTəɹ', "what 'er"), ("what i'm", 'wʌTˈIm', ''), ('what i', 'wʌTˈI', ''), ('next day', 'nˈɛks dˈA', 'nex day'), ('next week', 'nˈɛks wˈik', 'nex week'), ('old man', 'ˈOl mˈæn', "ol' man"),
 ('kept quiet', 'kˈɛp kwˈIət', 'kep quiet'), ('last night', 'lˈæs nˈIt', 'lass night'), ('best friend', 'bˈɛs fɹˈɛnd', 'bess friend'), ('cold drink', 'kˈOl dɹˈɪŋk', 'cole drink'), ('must be', 'mˈʌs bi', 'muss be'), ('must say', 'mˈʌs sˈA', 'muss say'), ('first part', 'fˈɜɹs pˈɑɹt', 'firss part'), ('first day', 'fˈɜɹs dˈA', 'firss day'), ('last person', 'lˈæs pˈɜɹsən', 'lass person'), ('best trend', 'bˈɛs tɹˈɛnd', 'bess trend')]

# Lines where one word must win, marked with *. What is said before "|" makes the voice stress that word or begin clearly, and is cut off again.
STRESS = ['Did you eat it? | Me? No! Well... one banana.', 'Listen to this. | "People here don\'t like me," he thought, and he ate alone for three days, especially the cake.', 'Listen to this. | "Cheap" has a bad connotation, so we say "affordable."', "You never called him. | I *did* call him.", "She doesn't like it. | She *does* like it.", "You didn't even try. | We *did* try.", "You don't know. | I *do* know.", "It doesn't work. | It *does* work.", "I don't look tired. | You *do* look tired.", "You don't care. | I *do* care.", "She didn't warn me. | She *did* warn you.", "It doesn't make a difference. | It *does* make a difference.",
 '*Never* have I felt so nervous.', 'Not only did we *find* it, we actually *played* it.', 'Not *my* house, *our* house.', "We don't need a *bigger* harbor, we need a *better* one.", 'She lives in a green *house*, not in a *greenhouse*.', "The question isn't whether we *can* build, it's whether we *should*.", "I'm not against *new* homes, I'm against homes that nobody on this street can *afford*.", 'No. *You* taste it.',
 'Look! What is that? | a green *house*', 'Look! What is that? | a black *board*', 'Look! What is that? | a dark *room*', 'Look! What is that? | a hot *dog*', 'Look! What is that? | the white *house*', 'Look! What is that? | a black *bird*']
STRESSED, LEAD = {}, {}
for line in STRESS: lead, bar, rest = line.rpartition(' | '); STRESSED[rest.replace('*', '')] = rest; LEAD[rest.replace('*', '')] = lead
SHOUT = re.compile(r"\b(?!(?:TV|OK|ID|CD|UK|US|USA|DNA|CEO|DIY)\b)[A-Z]{2,}\b(?:'[A-Z]+\b)?|(?<=[A-Z] )A(?= [A-Z]{2})")

ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def number(n):
    if n >= 10 ** 6: return number(n // 10 ** 6) + ' million' + (' ' + number(n % 10 ** 6) if n % 10 ** 6 else '')
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('-' + ONES[n % 10] if n % 10 else '')
    if n % 100 == 0 and n % 1000: return number(n // 100) + ' hundred'
    if n < 1000 or n % 1000 and (1100 < n < 2000 or 2009 < n < 10000): return f"{number(n // 100)} {'oh ' if n % 100 < 10 else ''}{number(n % 100)}"
    return number(n // 1000) + ' thousand' + (' ' + number(n % 1000) if n % 1000 else '')
ORDER = {'one': 'first', 'two': 'second', 'three': 'third', 'five': 'fifth', 'eight': 'eighth', 'nine': 'ninth', 'twelve': 'twelfth'}
def order(n): head, last = re.fullmatch(r'(.*?)(\w+)', number(n)).groups(); return head + (ORDER.get(last) or (last[:-1] + 'ieth' if last[-1] == 'y' else last + 'th'))
def figures(t):
    """$1.50, 9:05, 7:00 p.m., 1,000, 50%, 2.5 and 21st: how a person says them. Bare numbers stay for plain()."""
    two = lambda x: 'oh ' + x[1] if x[0] == '0' else x; t = re.sub(r'(?<=\d),(?=\d{3})', '', t); t = re.sub(r'(?<=\d)[:.]00(?= ?[ap]\.?m\b)', '', t)
    t = re.sub(r'\$(\d+)(?:\.(\d\d))?(?!\d)', lambda m: f"{'a dollar' if m[1] == '1' else m[1]} {two(m[2])}" if m[2] and m[2] != '00' else 'one dollar' if m[1] == '1' else m[1] + ' dollars', t)
    t = re.sub(r'\b(\d\d?):(\d\d)\b', lambda m: m[1] + (" o'clock" if m[2] == '00' else ' ' + two(m[2])), t); t = re.sub(r'(?<=\d) ?([ap])\.m\.?(?=(\s+[A-Z]|["”]?$)?)', lambda m: f" {m[1].upper()} M{'' if m[2] is None else '.'}", t)
    t = re.sub(r'(\d+)\.(\d+)', lambda m: f"{m[1]} point {' '.join(m[2])}", t.replace('%', ' percent')); return re.sub(r'\b(\d+)(?:st|nd|rd|th)\b', lambda m: order(int(m[1])), t)
def written(text):
    """What Whisper writes ("$1.50", "19,000", "4:16"), in words. "2014" has two readings."""
    t = figures(text); return [plain(a).replace('"', ' ').strip() or 'x' for a in (t, re.sub(r'\b(\d)(\d{3})\b', lambda m: f"{m[1]} thousand {int(m[2]) or ''}", t))]
def plain(text):
    """Digits, letters and capitals as a person reads them"""
    t = figures(text.replace('’', "'").replace('…', '...')); t = re.sub(r'(\d+)([A-Z])\b', r'\1 \2', t); t = re.sub(r'\d+', lambda m: number(int(m[0])), t)
    t = t.replace('"th"', 'T H').replace(' = ', ' equals ').replace('_', ' '); t = re.sub(r'\b(?=\w*[a-z][A-Z])(?!YouTube|iPhone|Mc)\w+', lambda m: re.sub('(?<=[a-z])(?=[A-Z])', ' ', m[0]), t); t = re.sub(r'\b([A-Z])\., ', r'\1, ', t); t = re.sub(r'(?<!(?i:side) )(?<!(?i:plan) )\b([A-HJ-Z])\. (?=[A-Z][a-z])', r'\1 ', t)
    return SHOUT.sub(lambda m: m[0].capitalize() if m.start() == 0 or t[m.start() - 2:m.start()] in ('. ', '! ', '? ') else m[0].lower(), t)
for a, b in {'"Clara, 1987."': '"Clara, nineteen eighty-seven."', '"C., 1987." Nina': '"C, nineteen eighty-seven." Nina', 'since 2016.': 'since twenty sixteen.', 'to 300 people': 'to three hundred people', 'flat 3B sticking': 'flat three B sticking', 'da Aurora, 214.': 'da Aurora, two fourteen.', 'A. Hale.': 'A Hale.', 'So do I. Bring it.': 'So do I. Bring it.', 'We need a plan B. Now!': 'We need a plan B. Now!', 'Plan B. Turn to side B. Then stop.': 'Plan B. Turn to side B. Then stop.', 'drum. BOOM!': 'drum. Boom!', 'your ON button': 'your on button', 'He wrote: IT ISN\'T A PLAN.': "He wrote: it isn't a plan.", 'A DNA test': 'A DNA test', 'DIY_Diego: NightOwl = me': 'DIY Diego: Night Owl equals me', 'Side B. Is it': 'Side B. Is it', 'on the TV': 'on the TV',
             'It is $1.50.': 'It is a dollar fifty.', '$18, please': 'eighteen dollars, please', '$2.05 or $1': 'two oh five or one dollar', 'at 9:05': 'at nine oh five', 'At 7:00.': "At seven o'clock.", 'At 7:00 p.m. we eat': 'At seven P M we eat', 'It opens at 9 a.m.': 'It opens at nine A M.',
             '1,000 dollars': 'one thousand dollars', '50% off': 'fifty percent off', '2.5 miles': 'two point five miles', 'the 21st, the 2nd, the 30th': 'the twenty-first, the second, the thirtieth', '2,500,000': 'two million five hundred thousand'}.items(): assert plain(a) == b, (a, plain(a))
for a, b in {'$1.15': 'a dollar fifteen', '$18.': 'eighteen dollars.', '19,000': 'nineteen thousand', '2014': 'two thousand fourteen', '4:16': 'four sixteen', '3000': 'three thousand'}.items(): assert b in written(a), (a, written(a))

HELP = r"((do|does|did|is|are|am|was|were|can|could|will|would|shall|should|may|might|must|have|has|had)(n't)?|can't|won't)\b"; ASK = r'\b(wha\w*|where|who|whose|when|why|how|which)\b'
def rises(text):
    """Does the voice go up at the end? "Do you like it?", "Sugar?" and "Tea, please?" do. "Where is it?", "Tea or coffee?" and "Nice, isn't it?" do not."""
    last = re.split(r'(?<=[.!?])["”]?\s+["“]?', text.strip(' "”.').replace('’', "'"))[-1].lower()
    if not last.endswith('?') or re.search(r'\bor\b', last) or re.search(rf',\s*{HELP}\s+\w+\?$', last): return False
    first = re.sub(r'^((and|but|so|then|well|oh|hey|wait|sorry|okay|now|yes|no|please)\b,?\s*|\w+,\s+)+', '', last)
    return not re.match(ASK, first) and bool(re.match(HELP, first) or not re.search(ASK, last))
for yes in 'Do you like it?', 'Sugar?', 'Can I have tea, please?', 'Not yet. And you?', 'Can you tell me why?', 'Are you sad? ...': assert rises(yes), yes
for no in 'Where is it?', 'Tea or coffee?', "Nice, isn't it?", 'And what did you say?', 'I like it.', 'Do you? I do.': assert not rises(no), no

def sentences(text):
    """The sentences of a text. Not cut after "Mr." or "Dr.", and not in "Who's there?" she asked."""
    return re.split(r'(?<!\b(?:Mr|Ms|Dr|St)\.)(?<!\bMrs\.)(?:(?<=[.!?])|(?<=[.!?]["”]))\s+(?=["“]?[A-Z0-9])', text)
assert sentences('Hi, Mr. Hale. "Who?" she said. "Me?" Yes, Dr. Li!') == ['Hi, Mr. Hale.', '"Who?" she said.', '"Me?"', 'Yes, Dr. Li!']
def groups(text, most=45):
    """A long text in pieces the voice can say in one go: whole sentences, up to about `most` words"""
    out = []
    for s in sentences(text):
        if out and len((out[-1] + ' ' + s).split()) <= most: out[-1] += ' ' + s
        else: out.append(s)
    if len(out) > 1 and len(out[-1].split()) < min(8, most / 2): out[-2:] = [' '.join(out[-2:])]
    return out

def rules(name, text, who):
    """What needs help in this line: [(pattern, sounds, spelling, flags)]"""
    unit, _, clip = name.partition('/'); r = [(a, p, s, re.I) for a, p, s, names in LINES if name in names] + [(rf"(?<![\w-]){re.escape(w)}(?![\w-])", p, s, 0) for w, (p, s) in NAMES.items() if w in text] + [(a, p, s, 0) for a, p, s in READ if a and p]
    if unit in FAST_UNITS and clip[:1] in 'ps': r = [(rf"(?<![\w'])" + a + r"(?![\w'])", p, s, re.I) for a, p, s in FAST] + r
    if unit[:2] in ('k-', 'a1', 'a2'): r += [(r'\b[Gg]oing to(?= [a-z])', 'ɡˈOɪŋ tə', '|going too', 0), (r'\b[Ww]ant to(?= [a-z])', 'wˈɑnt tə', '|want too', 0)]      # beginners hear "going to", later "gonna" is fine
    r += [(rf'\b{w}\b', p, '', re.I) for w, p in ({**EVERYWHERE, **({} if who in UK else AMERICAN)}).items()]
    return r
UK = ('grace', 'george', 'kate', 'british'); BRITISH = [(r'\b[Ss]chedule\b', 'ʃˈɛdjul', '', 0)]
def split(name, text, who):
    """[(piece, sounds, spellings, star)]: what the lists above say about each piece of the line. No sounds: an ordinary piece. Star: this word must win."""
    word = re.sub(r'[.!?]$', '', text)
    if not any(name in names for *_, names in LINES) and (word in {**ALONE, **HEARD} or word.lower() in ALONE and ' ' not in word): return [(word, {**HEARD, **ALONE}.get(word) or ALONE[word.lower()], SPELL.get(word, ''), False)]
    t = plain(STRESSED.get(text, text)); found = []
    for pattern, sounds, spelling, flags in [(r'\*[^*]+\*', '', '', 0)] + (BRITISH if who in UK else []) + rules(name, t, who):
        for m in re.finditer(pattern, t, flags):
            if all(m.end() <= a or m.start() >= b for a, b, *_ in found): found.append((m.start(), m.end(), sounds, spelling))
    out, at = [], 0
    for a, b, sounds, spelling in sorted(found): out += [(t[at:a], '', '', False), (t[a:b].strip('*'), sounds, spelling, t[a] == '*')]; at = b
    return [p for p in out + [(t[at:], '', '', False)] if p[0]]
def spellings(parts):
    """What the voice may get: the text with names and special words respelled, one version for each spelling, and the plain text"""
    like = lambda s, p: s[0].upper() + s[1:] if p[0].isupper() and s else s; most = max(p[2].count('|') + 1 for p in parts); out = []
    for i in [*range(most), None]:
        t = ''.join((like(p[2].split('|')[i % (p[2].count('|') + 1)], p[0]) if i is not None else '') or p[0] for p in parts).strip(); t += '' if re.search(r'[.!?]["”]?$', t) else '.'
        if t not in out: out.append(t)
    return out
if __name__ == '__main__':
    for n, t, w in (('a1-01/x2', 'I am from Recife.', 'grace'), ('a1-02/w13', 'live', 'word'), ('b2-06/s3', 'Did you tell your mom what you wished for?', 'leo'), ('c1-07/r4', 'Arjun read all six pages, slowly.', 'nina'), ('b2-01/l8', 'They had the word PERMIT in capital letters.', 'grace'), ('b2-06/l7', 'It is saudade.', 'nina'), ('c1-01/p0b', 'I did call him.', 'nina'), ('a2-12/p1b', 'I used two eggs.', 'nina')): print(spellings(split(n, t, w)), split(n, t, w))
