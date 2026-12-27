"""Writes data/course.json from the lesson files: titles, words with their place among the most spoken words, IPA and the tape.
Titles come from make/titles.txt. IPA needs the misaki package."""
import glob, json, os, re, sys, warnings
from speak import ALONE, AMERICAN, EVERYWHERE
warnings.filterwarnings('ignore')
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
spoken = json.load(open(f'{HERE}/spoken-words.json')); TOTAL = spoken['total']
COUNT = {k: c for k, c, _ in spoken['lemmas']}
FORM = {f: k for k, _, forms in spoken['lemmas'] for f in forms}
RANK = {k: i for i, k in enumerate((k for k, _, _ in spoken['lemmas'] if not k.startswith("'")), 1)}
SHORT = {"i'm": "i be", "don't": "do not", "it's": "it be", "you're": "you be", "that's": "that be", "can't": "can not", "i'll": "i will", "he's": "he be", "didn't": "do not", "we're": "we be", "she's": "she be", "i've": "i have", "what's": "what be", "there's": "there be", "let's": "let us", "doesn't": "do not", "you've": "you have", "they're": "they be", "i'd": "i would", "isn't": "be not", "won't": "will not", "we'll": "we will", "wouldn't": "would not", "wasn't": "be not", "you'll": "you will", "haven't": "have not", "couldn't": "could not", "we've": "we have", "you'd": "you would", "who's": "who be", "aren't": "be not", "shouldn't": "should not", "where's": "where be", "he'll": "he will", "it'll": "it will", "weren't": "be not", "how's": "how be", "here's": "here be", "she'll": "she will", "they'll": "they will", "hasn't": "have not", "we'd": "we would", "he'd": "he would", "they've": "they have", "would've": "would have", "hadn't": "have not", "she'd": "she would", "could've": "could have", "should've": "should have", "that'll": "that will", "they'd": "they would", "nobody's": "nobody be", "o'clock": "time"}
SPOKEN = {'going to': ['gonna'], 'want': ['wanna'], 'to': ['gotta'], 'kind': ['kinda'], 'yes': ['yeah', 'yep', 'yup'], 'okay': ['ok'], 'mom': ['mommy', 'mama'], 'dad': ['daddy'], 'you': ['ya'], 'goodbye': ['bye'], 'because': ['cause']}
lemma = lambda w: FORM.get(w, w)
tokens = lambda t: re.findall(r"[a-z'é]+", t.lower().replace('’', "'"))

def ipa_maker():
    from misaki import en
    g2p = en.G2P(trf=False, british=False)
    big = {'A': 'eɪ', 'I': 'aɪ', 'O': 'oʊ', 'W': 'aʊ', 'Y': 'ɔɪ', 'ʤ': 'dʒ', 'ʧ': 'tʃ', 'ᵊ': 'ə', 'T': 'ɾ', 'ɹ': 'r', 'ᵻ': 'ɪ'}
    onsets = set('pl pr bl br tr dr kl kr ɡl ɡr fl fr θr ʃr sl sm sn sp st sk sw tw dw kw hj bj fj kj mj pj vj spl spr str skr skw tʃ dʒ'.split())
    vowels = 'aeiouɑɔəɛɜɪʊʌæɐ'
    def stress(p):   # misaki marks the vowel; dictionaries mark the start of the syllable
        out = ''
        for ch in p:
            if ch in 'ˈˌ':
                run = re.search(rf'[^{vowels}ˈˌ]*$', out)[0]; before = out[:len(out) - len(run)]
                most = len(run) - 1 if ch == 'ˌ' and re.search('(?<![aeoɔ])[æɛɪʌʊ]$', before) else len(run)   # a short vowel keeps a consonant: head-ache, pass-port
                if most == 1 and run[-2:] in ('tʃ', 'dʒ'): most = 0
                k = next((k for k in range(min(3, most), 0, -1) if (len(run) == k and k == len(out)) or run[-k:] in onsets or (k == 1 and run[-1] != 'ŋ')), 0)
                out = out[:len(out) - k] + ch + (out[len(out) - k:] if k else '')
            else: out += ch
        return out
    split = {'handwriting': 'ˈhændˌraɪɾɪŋ', 'lifelong': 'ˈlaɪfˌlɔŋ', 'heartwarming': 'ˈhɑrtˌwɔrmɪŋ', 'weekend': 'ˈwikˌɛnd', 'our': 'ˈaʊər'}
    def ipa(word):
        if word in split: return split[word]
        p = ''.join(big.get(c, c) for c in ({**EVERYWHERE, **AMERICAN, **ALONE}.get(word.lower()) or g2p(word)[0]).replace('hw', 'w'))
        p = re.sub('tn(?=$|l)', 'tən', p)
        out = stress(p.replace('❓', '')).strip()
        return re.sub('[ˈˌ]', '', out) if len(re.findall(rf'(?:aɪ|eɪ|oʊ|aʊ|ɔɪ|[{vowels}])', out)) == 1 else out
    return ipa

def longer(u):   # the names of the extra steps of a unit with six lessons
    if 'first' not in u: return {}
    return {'first': u['first'], 'more': {'listen': [l['title'] for l in u['listening']], 'grammar': [g['name'] for g in u['grammar']], 'read': u['reading']['title'], 'write': u['writing']['title'],
            'talk': [c['title'] for c in u['conversations']], 'topic': u['fluency']['talk']['topic'], 'book': [u['book']['book'], u['book']['chapter']]}}

def main():
    ipa = ipa_maker(); known, units, first = set(), [], {}
    levels = json.load(open(f'{HERE}/levels.json')); names = dict(l.rstrip('\n').split(' | ', 1) for l in open(f'{HERE}/titles.txt', encoding='utf8') if '|' in l)
    def covered():
        ok = lambda k: all(x in known for x in SHORT.get(k[1:], '?').split()) if k.startswith("'") else k in known
        return 100 * sum(c for k, c in COUNT.items() if ok(k)) / TOTAL
    for f in sorted(glob.glob(f'{ROOT}/data/*-[0-9][0-9].json')):
        try: u = json.load(open(f, encoding='utf8'))
        except json.JSONDecodeError as e: sys.exit(f'{f}: {e}')
        kid = u['id'][0] == 'k'
        if kid and units and units[-1]['id'][0] != 'k': known.clear()
        words = []
        for i, w in enumerate(u['words']):
            before = covered(); parts = tokens(w[0])
            for t in parts:
                known.add(lemma(t)); first.setdefault(lemma(t), f"{u['id']}/{i}")
                for x in SHORT.get(t, '').split(): known.add(x); first.setdefault(x, f"{u['id']}/{i}")
            for t in [*parts, w[0].lower()]:
                for x in SPOKEN.get(t, []): known.add(lemma(x)); first.setdefault(lemma(x), f"{u['id']}/{i}")
            one = len(parts) == 1 and '/' not in w[0]
            words.append([w[0], w[1], RANK.get(lemma(parts[0])) if one else None, round(covered() - before, 3), None if kid or not one else ipa(w[0])])
        title, pt = names[u['id']].split(' | ')
        units.append({'id': u['id'], 'title': title, 'pt': pt, 'words': words, 'can': u.get('can'), 'pattern': u.get('pattern', {}).get('name'),
                      'sound': u['sound']['say'] if kid else u['sound']['name'], 'parents': u.get('parents'), **longer(u)})
        level = next(l for l in levels if l['id'] == (f"k{(int(u['id'][2:]) + 7) // 8}" if kid else u['id'][:2])); level['coverage'] = round(covered())
    tape = []
    for t in open(f'{HERE}/tape.txt', encoding='utf8').read().split():
        ks = [k for x in tokens(t) for k in (SHORT[x].split() if x in SHORT else [lemma(x)])]
        keys = [first.get(k) for k in ks if k not in ('clara', 'arthur')]
        if None in keys: print(f'Note: "{t}" on the tape is not a word of the course, so its page always shows it.')
        tape.append([t, max([k for k in keys if k], default=None)])
    units = [{k: v for k, v in u.items() if v is not None} for u in units]
    json.dump({'levels': levels, 'units': units, 'tape': tape}, open(f'{ROOT}/data/course.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(len(units), 'units,', sum(len(u['words']) for u in units), 'words;', {l['id']: l.get('coverage') for l in levels})

if __name__ == '__main__': main()
