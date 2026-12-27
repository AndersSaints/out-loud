"""python make/audio.py make/clips.json [lessons] : records every clip that is missing or whose text changed. `python make/audio.py make/clips.json a1-03` does one lesson.
To get a new reading of a line that sounds wrong, delete its MP3 and start the script again. TAKES=40 in front of the command makes it try harder. In a run of some hours, REST=.2 keeps the graphics card cooler.
Ming (voices.py) reads each line several times. Every take is measured (listen.py): the sounds, the voice, the pauses, the tune. Whisper reads the best one back, and a line that is not clear is read again.
It can be stopped and started again. Needs ffmpeg, the tools listed in README.md and an Nvidia graphics card with 13 GB free; with a smaller BATCH, less."""
import collections, difflib, hashlib, json, os, re, subprocess, sys, time
import numpy as np
from speak import split, spellings, rises, groups, plain, written, STRESSED, LEAD, UK
from lines import moved

REST = float(os.environ.get('REST', 0))      # REST=.2: the graphics card pauses for a fifth of the time it worked, so it stays cooler in a long run
SR = 44100; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{ROOT}/audio'; LOG = f'{ROOT}/make/recorded.json'
# Beginners hear slower speech. PACE: sounds a second. A take that is faster than that is slowed down a little, never below SLOWEST. The voices themselves say 12 to 13 sounds a second.
PACE = {'k': 10.5, 'a1': 10.5, 'a2': 11.3, 'b1': 12.1, 'b2': 13.3, 'c1': 14, 'c2': 14}; SLOWEST = .88
HOW = {'nina': 'slow slow slow+- slow+- -+slow -+fast -+fast', 'leo': '72+72slow 72+72slow 72+72slow 72+80 72+80 80+90 80+90', 'grace': 'slow slow slow slow slow+- -+slow -+slow', 'george': 'slow slow slow slow slow+- -+slow -+slow',
       'maya': '68+68slow 68+68slow 68+68slow 68+76 68+76 76+86 76+86', 'sam': '72+72slow 72+72slow 72+72slow 72+80 72+80 80+90 80+90', 'walter': '80+80slow 80+80slow 80+80slow 80+90 80+90 90+100 90+100', 'priya': '75+75slow 75+75slow 75+75slow 75+83 75+83 83+93 83+93', 'kate': '92+92slow 92+92slow 92+92slow 92+100 92+100 100+110 100+110'}   # the ways of speaking to try at each level (a number: percent of the speed of the sample)
FEELING = {'melody': ['nina', 'nina surprised', 'nina calm'], '.': ['nina sad', 'nina calm', 'nina slow sad'], '!': ['nina happy', 'nina surprised', 'nina fast happy'], '?': ['nina surprised', 'nina happy'], 'soft': ['nina slow sad', 'nina sad'], 'rushed': ['nina fast'], 'deadpan': ['nina calm', 'nina sad'], 'pause': ['nina'], 'first': ['nina'], 'second': ['nina', 'nina happy', 'nina surprised', 'nina calm']}
def level_of(name): return 'k' if name[:1] == 'k' else name[:2] if name[:2] in PACE else 'b1'
def cast(name, text, who):
    """Who reads this line: (voices to try, change of speed or 0 = by the level, effect, number of takes)"""
    words = len(text.split()); level = level_of(name); man = name[-2:-1] in ('1', '3', '5'); many = 24 if text in STRESSED else 20 if re.search(r'/p\d[ab]$', name) else 10 if words < 3 else 6
    if who == 'word': return ['nina slow'], 1, '', many
    if who in HOW or who in ('max', 'maxword'): man = 'leo' if who[:3] == 'max' else who; how = HOW[man].split()[list(PACE).index(level)]; return [f"{man} {h.replace('slow', ' slow').strip() if h != '-' else ''}".strip() for h in how.split('+')], 1 if who == 'maxword' else 0, 'robot' if who[:3] == 'max' else '', many
    if who in ('british', 'american'): return [{'british': ('grace slow', 'george slow'), 'american': ('nina slow', 'leo 72')}[who][man]], 1, '', 12
    if who in ('arthur', 'clara', 'rosa', 'tico', 'girl', 'boy', 'tape'): return ['arthur-young 80' if who == 'tape' else who], 1, 'tape' if who == 'tape' else '', 10 if words < 3 else 8
    if who == 'mood': end = text.strip('"”')[-1:]; who = end if end in FEELING and not re.match(r'Fine\. |Oh, great\.', text) else '.'
    return FEELING[who], {'soft': .93, 'rushed': 1.1}.get(who, 1), '', 48 if who == 'second' else 24
FIRST = {'a greenhouse': 'a *green* house', 'a blackboard': 'a *black* board', 'a darkroom': 'a *dark* room', 'a hotdog': 'a *hot* dog', 'the White House': 'the *White* House', 'a blackbird': 'a *black* bird'}

def pieces(name, text, who):
    """A clip in pieces that are read one by one: [(who, text, silence after it)]. Two people talk in "A: ... B: ..."."""
    two = re.fullmatch(r'A: (.+) B: (.+)', text)
    if two: return [(who, two[1], .35), ({'nina': 'leo', 'leo': 'nina'}[who], two[2], 0)]
    level = level_of(name); most = 45 if len(text.split()) <= 18 else {'k': 9, 'a1': 9, 'a2': 9, 'b1': 18}.get(level, 45); return [(who, t, .45 if most < 45 else .35) for t in groups(text, most)]
def segments(parts):
    """The pieces of a line between its stops: [[text, sounds, stop after it, star]]"""
    out, parts = [], list(parts)
    for i, (a, b) in enumerate(zip(parts, parts[1:])):
        if a[1] and not b[1] and (m := re.match(r"['’]s\b", b[0])): parts[i] = (a[0] + m[0], a[1] + ('ɪz' if a[1][-1] in 'szʃʒʤʧ' else 's' if a[1][-1] in 'ptkfθ' else 'z'), *a[2:]); parts[i + 1] = (b[0][m.end():], *b[1:])     # "Tico" + "'s beak"
    for piece, sounds, _, star in parts:
        if sounds: out.append([piece, sounds, '', star]); continue
        for t in re.findall(r'[^,.!?;:]+|[,.!?;:]+', piece):
            if re.search(r'\w', t): t = t.strip(' "“”'); out.append([t, 'ə' if t in ('a', 'A') else '', '', star])
            elif out and not t.isspace(): out[-1][2] += t.strip(' "“”')
    return out

def runs(on):
    """Where nothing is heard: [(first, after the last)]"""
    d = np.diff(np.r_[0, ~on, 0].astype(int)); return list(zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1)))
def measure(a):
    """What one take is like. y: the sound at 16 kHz; at: (from, to, how far) of each word; skip: words that were only said to lead in; stops: the stop after each word; stars: words that must win. Times in steps of 0.01 s."""
    import listen
    y, at, skip, stops, stars = a; e = 10 * np.log10(np.convolve(y ** 2, np.ones(320) / 320, 'same')[::160] + 1e-10); T = lambda s: min(int(s * 100), len(e) - 1)
    top = np.percentile(e[T(at[skip][0]):T(at[-1][1]) + 1], 95); on = e > top - 36; i, j = T(at[skip][0]), T(at[-1][1])
    before = T(at[skip - 1][1]) if skip else 0
    if skip: low = before + int(np.argmin(e[before:i + 1])); i = min(max(i, low), low + int(np.argmax(on[low:])))
    else:
        while i > 0 and on[i - 1] and T(at[0][0]) - i < 25: i -= 1
    clean = float(top - e[max(before, i - 4):max(i, before + 1)].max())
    while j < len(e) - 1 and on[j + 1] and j - T(at[-1][1]) < 50: j += 1
    noise = .01 * ((0 if skip else on[:max(0, i - 4)].sum()) + on[j + 5:].sum()); print_, hz, _ = listen.voice(y[max(0, i - 2) * 160:(j + 3) * 160]); hz = np.r_[np.zeros(max(0, i - 2)), hz, np.zeros(len(e))][:len(e)]
    voiced = (hz > 0) & (e > top - 30); st = np.where(voiced, 12 * np.log2(np.maximum(hz, 1) / 200), np.nan); base = np.nanmedian(st) if voiced.any() else 0
    gaps, tunes, begin = [], [], skip
    for k in range(skip, len(at)):
        if k < len(at) - 1:
            lo, hi = T((at[k][0] + at[k][1]) / 2), T(at[k + 1][0]) + 6; r = max(runs(on[lo:hi]), key=lambda q: q[1] - q[0], default=None); near = slice(max(lo, T(at[k][1]) - 5), hi); low = int(np.argmin(e[near])) + near.start
            gaps.append((k, (r[1] - r[0]) * .01 if r else 0., (lo + (r[0] + r[1]) / 2 if r else low) * .01, float(top - e[low]), stops[k]))
        if re.search(r'[.?!]', stops[k]) or k == len(at) - 1:
            v = st[T(at[begin][0]):(T(at[k][1]) if k < len(at) - 1 else j) + 8]; v = v[~np.isnan(v)]; tunes.append((float(np.median(v[-6:]) - np.median(v)), float(np.percentile(v, 95) - np.percentile(v, 5)), float(np.median(v))) if len(v) > 8 else (0., 0., base)); begin = k + 1
    prom = 0.
    if any(stars[skip:]):
        q = []
        for k in range(skip, len(at)):
            s = slice(T(at[k][0]), max(T(at[k][1]), T(at[k][0]) + 3) + 3); v = st[s][~np.isnan(st[s])]; q.append((np.percentile(v, 90) if len(v) > 2 else -9, np.percentile(e[s], 90), np.log2(at[k][1] - at[k][0] + .04), stars[k]))
        me, you = [a for a in q if a[3]], [a for a in q if not a[3]]; prom = min((a[0] - max(b[0] for b in you)) / 3 + (a[1] - max(b[1] for b in you)) / 4 for a in me) if you else 0.
    return dict(a=i * .01, b=(j + 1) * .01, clean=clean, noise=float(noise), print=print_, gaps=gaps, tunes=tunes, prom=float(prom), mid=float(base), sec=(j + 1 - i) * .01)

def pcm(cmd, x): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *cmd, '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True).stdout, '<f4').copy()
TAPE = ['-f', 'lavfi', '-i', f'anoisesrc=color=pink:amplitude=0.012:sample_rate={SR}', '-filter_complex', '[0:a]rubberband=pitch=1.12:formant=shifted,highpass=f=220,lowpass=f=3800,vibrato=f=1.1:d=0.05,acompressor=threshold=0.12:ratio=3[a];[a][1:a]amix=inputs=2:duration=first:normalize=0']
def fade(x, a=.008, b=.03): x = x.copy(); a, b = min(int(a * SR), len(x)), min(int(b * SR), len(x)); x[:a] *= np.linspace(0, 1, a); x[len(x) - b:] *= np.linspace(1, 0, b); return x
def save(a):
    """Cuts and joins the pieces, changes the speed or the voice, makes every recording equally loud and writes the MP3. Returns the seconds.
    Longer lines are saved at 24 kHz: up to 8 kHz they sound the same, and all levels together stay under the 1 GB that GitHub Pages allows."""
    path, parts, effect = a; out = []
    for x, begin, end, breaks, after, speed in parts:
        t = max(0, begin - .04); piece = []
        for at, silence in breaks: piece += [fade(x[int(t * SR):int(at * SR)], b=.012), np.zeros(int(silence * SR))]; t = at
        x = np.concatenate(piece + [fade(x[int(t * SR):int((end + .1) * SR)])]).astype('float32')
        if speed != 1: x = fade(pcm(['-af', f'atempo={speed:.3f}'], x))       # atempo keeps the voice; rubberband changes it
        out += [x, np.zeros(int(after * SR))]
    x = np.concatenate(out[:-1] + [np.zeros(int(.06 * SR))]).astype('float32')
    if effect == 'robot': from robot import robot; x = robot(x, SR)
    if effect == 'tape': x = pcm(TAPE, np.r_[x, np.zeros(SR // 2, 'float32')])
    v = np.convolve(np.abs(x), np.ones(441) / 441, 'same') > .01; r = np.sqrt((x[v] ** 2).mean()) if v.any() else .05; x = fade(x * min(.09 / max(r, 1e-4), .95 / max(np.abs(x).max(), 1e-4)))
    os.makedirs(os.path.dirname(path), exist_ok=True); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *(['-ar', '24000', '-abr', '1', '-b:a', '36k'] if len(x) > 2.5 * SR else ['-b:a', '64k']), '-f', 'mp3', path + '.part'], input=x.astype('<f4').tobytes(), check=True); os.replace(path + '.part', path); return round(len(x) / SR, 2)
def work(a): return (measure if a[0] == 'measure' else save)(a[1])

QUIET = {',': .35, '...': .75}   # the silence at each stop in the lessons about pauses; .5 at the others
def cost(line, t, best):
    """How good is this take? Lower is better."""
    who, last = line['who'], line['stops'][-1]; near = lambda v: min(.35, max(0, v))
    c = t['far'] + .08 * t['worst'] + .15 * t['odd'] + .7 * (best['like'] - t['like']) + .6 * max(0, abs(np.log(t['sec'] / best['sec'])) - .12) + 3 * t['noise'] + .15 * max(0, 3 - t['rival']) + max(0, 36 - t['clean']) / 20      # rival: how much better its own word fits than the other word of the pair (cup / cap); clean: how quiet it is just before the cut, so that nothing starts suddenly
    for (end, wide, mid), s in zip(t['tunes'], line['sentences']):
        if who in ('melody', 'second'): c += .08 * max(0, 5 - end) if rises(s) else .08 * max(0, end + 5) if s[-1:] != '?' else 0
        elif who != 'mood': c += .1 * near((2 - end) / 6) / .35 if rises(s) else .15 * near((end + 1) / 6) / .35 if s[-1:] != '?' and who not in ('pause', 'soft', 'rushed') else 0
    if len(line['text'].split()) < 3 and who not in FEELING and who != 'mood': c += .04 * max(0, abs(t['mid'] - best['mid']) - 2)
    high = np.mean([m + w / 3 for _, w, m in t['tunes']])
    if who == 'mood': c += {'!': -.06, '?': -.04}.get(line['text'].strip('"”')[-1] if line['voices'][0] != 'nina sad' else '.', .06) * high
    if not line['speed']: c += .4 * max(0, np.log(line['wish'] / t['sec']))      # rather a slow take than a stretched one
    if who == 'deadpan': c += .06 * np.mean([w for _, w, _ in t['tunes']])
    if who == 'soft': c += .04 * high - .5 * np.log(t['sec'])
    if who == 'rushed': c += .5 * np.log(t['sec'])
    if who == 'second': c += 3 * sum(max(0, gap - .06) for _, gap, *_ in t['gaps'])
    if who == 'pause': c += sum(max(0, 30 - dip) / 30 if stop else 3 * max(0, gap - .12) for _, gap, _, dip, stop in t['gaps'])
    return float(c - .15 * np.clip(t['prom'], -4, 4))

def record(clips, ming, ear, reader, P, rivals, again={}, partners=()):
    """Reads, measures and chooses. again: how often a line was thrown away, so it gets new takes. partners: the other words of the pairs, only to compare with. Returns {name: [pieces to save, score, the takes, effect]}, without the lines that no take could read"""
    import torch, torchaudio; lines, size = [], int(os.environ.get('BATCH', 384))   # a smaller BATCH needs less memory on the card
    for name, text, who in [*clips, *partners]:
        for k, (w, t, after) in enumerate(pieces(name, text, who)):
            voices, speed, effect, takes = cast(name, t, w); takes = max(takes, int(os.environ.get('TAKES', 0))); parts = split(name, FIRST.get(t, t), w); shown = split(name, t, w) if t in FIRST else parts; lead = LEAD.get(t) or ('The word is:' if w in ('word', 'maxword') and not re.search('[.,!?]', t) else '')
            say = spellings(shown); led = [f"{lead} {s[0].upper() if lead[-1] in '.!?' else s[0]}{s[1:]}" for s in say] if lead else []      # the beginning is cut off again
            if led: say = led if t in LEAD or re.search(r'/p\d[ab]$', name) else [*dict.fromkeys(say + [s[0].upper() + s[1:] for s in say] + led)]      # a single word: "tell.", "Tell." and "The word is: tell."; which one is clearest differs from word to word
            if w == 'second': say += [re.sub(r' (\w+\.)$', r', \1', s) for s in say]             # "A green, house." makes the second word stronger
            if w == 'pause' and ', ' in t: say += [s.replace(', ', '... ') for s in say]       # a comma is often read without a pause
            lines.append(dict(name=name, k=k, who=w, text=t, after=after, voices=voices, speed=speed, effect=effect, takes=takes, say=say, led=led, lead=segments(split('', lead, w)) if lead else [], own=segments(parts), sentences=re.findall(r'[^.!?]+[.!?]*', plain(t)) or [t], accent='en-gb' if w in UK else 'en-us', tried=[], good=False if [name, text, who] in partners else None))
    text = sorted({s[0] for l in lines for s in l['lead'] + l['own'] if not s[1]}); book = {a: dict(zip(text, ear.expect(text, a))) for a in {'en-us'} | {l['accent'] for l in lines}}; from listen import signs
    def words(segs, accent):
        out = []
        for seg in segs:
            sounds = [signs(seg[1])] if seg[1] else book[accent].get(seg[0]) or [[]]; out += [dict(sounds=s, stop=seg[2] if i == len(sounds) - 1 else '', star=seg[3], odd=bool(seg[1])) for i, s in enumerate(sounds)]
        return out
    def fit(l, t, L):
        """How far are the sounds of a take from the line? None: it cannot be compared"""
        fits = [(r, w) for w in l['words'] if (r := ear.align(L, [q['sounds'] for q in w]))]
        if not fits: return None
        (at, tail), w = min(fits, key=lambda f: sum(q[2] * max(1, len(z['sounds'])) for q, z in zip(f[0][0], f[1]))); n = sum(len(q['sounds']) for q in w) or 1; total = sum(a[2] * len(q['sounds']) for a, q in zip(at, w))
        t.update(far=(total + tail) / n, worst=max(a[2] for a in at), odd=max([a[2] for a, q in zip(at, w) if q['odd']], default=0.), rival=9.); other = rivals.get(l['name']); r = ear.align(L, sounds[other]) if other in sounds and sounds[other] != sounds[l['name']] else None
        if r: t['rival'] = sum(a[2] * len(s) for a, s in zip(r[0], sounds[other])) + r[1] - total - tail
        return at, w
    for l in lines: l['words'] = [words(l['own'], a) for a in dict.fromkeys((l['accent'], 'en-us'))]; l['front'] = words(l['lead'], l['accent']); l['stops'] = [w['stop'] for w in l['words'][0]]; l['wish'] = .4 * len(l['sentences']) - .2 + sum(len(w['sounds']) for w in l['words'][-1]) / PACE[level_of(l['name'])]
    sounds = {l['name']: [w['sounds'] for w in l['words'][0]] for l in lines}
    for go in range(3):
        jobs = []
        for l in lines:
            if l['good'] is None:
                n = l['takes'] if len(l['say']) == 1 or l['takes'] > 6 else 8
                for t in range(n * go, n * (go + 1)): jobs.append((l, l['voices'][t % len(l['voices'])], l['say'][(t // len(l['voices'])) % len(l['say'])], int(hashlib.md5(f"{l['name']}{l['k']}{t + 1000 * again.get(l['name'], 0)}".encode()).hexdigest()[:7], 16)))
        if not jobs: break
        jobs.sort(key=lambda j: len(j[2])); i = 0
        while i < len(jobs):
            part = jobs[i:i + size]; long = max(len(j[2].split()) for j in part); part = part[:max(16, 24 * size // max(24, long))]; i += len(part)
            began = time.time(); X = ming.say([j[1:] for j in part], limit=2 + .7 * long); time.sleep(REST * (time.time() - began))
            ok = [(j, x) for j, x in zip(part, X) if x is not None and len(x) > SR // 5]; part, X = zip(*ok) if ok else ((), ())
            Y = [torchaudio.functional.resample(torch.from_numpy(x).cuda(), SR, 16000).cpu().numpy() for x in X]; ask, keep = [], []
            Ls = ear.hear(Y)
            for (l, voice, said, _), x, y, L in zip(part, X, Y, Ls):
                t = dict(x=x, y=y, said=said, voice=voice); front = l['front'] if said in l['led'] else []
                if front: r = ear.align(L, [q['sounds'] for q in front + l['words'][0]]); at, w = (r[0], front + l['words'][0]) if r else (None, None)
                else: at, w = fit(l, t, L) or (None, None)
                if at: keep.append((l, t)); ask.append(('measure', (y, at, len(front), [q['stop'] for q in w], [q['star'] for q in w])))
            Ms = P.map(work, ask, chunksize=4)
            for (l, t), m in zip(keep, Ms): t.update(m)
            cut = [(l, t) for l, t in keep if 'far' not in t]      # after a lead-in: listen again, only to what will be kept
            for (l, t), L in zip(cut, ear.hear([np.pad(t['y'][max(0, int((t['a'] - .04) * 16000)):int((t['b'] + .1) * 16000)], 1600) for _, t in cut])): fit(l, t, L)
            for l, t in keep:
                if 'far' in t: l['tried'].append(t)
        people = collections.defaultdict(list)
        for l in lines:
            for t in l['tried']: people[t['voice'].split()[0]].append(t)
        for who, ts in people.items(): long = [t['print'] for t in ts if t['sec'] > 1.5] or [t['print'] for t in ts]; ref = np.mean(long, 0); ref /= np.linalg.norm(ref); [t.update(like=float(t['print'] @ ref)) for t in ts]
        for l in lines:
            if l['good'] is None and l['tried']:
                best = dict(like=max(t['like'] for t in l['tried']), sec=np.median([t['sec'] for t in l['tried']]), mid=np.median([t['mid'] for t in people[l['voices'][0].split()[0]]]))
                for t in l['tried']: t['cost'] = cost(l, t, best)
                ts = sorted(l['tried'], key=lambda t: t['cost']); l['tried'] = ts[:8] + [t for t in ts[8:] if 'heard' in t]
        torch.cuda.empty_cache()
        for turn in range(4):                      # Whisper reads the best take, then the next one if that is not clear
            now = [(l, next((t for t in l['tried'] if 'heard' not in t), None)) for l in lines if l['good'] is None]; now = [(l, t) for l, t in now if t]
            if not now: break
            read_back(ear, reader, now, max(8, size // 4))
            for l, t in now:
                odd = any(w['odd'] for w in l['words'][0]) and t['odd'] < .7 and t['clear'] >= .7     # Whisper cannot spell "saudade": there the sounds decide
                if (t['clear'] >= (.93 if len(l['text'].split()) > 2 else .99) or odd) and t['far'] < max(.8, min(q['far'] for q in l['tried']) + .15) and t['noise'] < .05 and t['worst'] < 3 and t['clean'] > 30: l['good'] = t
    out, lost = collections.defaultdict(lambda: [[], 9., []]), set()
    for l in lines:
        t = l['good'] or min((t for t in l['tried'] if 'clear' in t), key=lambda t: t['cost'] + 2 * (1 - t['clear']), default=None)
        if t is None: lost.add(l['name']); continue
        breaks = [(at, q - gap) for _, gap, at, _, stop in t['gaps'] if stop and (q := QUIET.get(stop, .5)) > gap + .03] if l['who'] == 'pause' else []
        r = out[l['name']]; speed = l['speed'] or float(np.clip(t['sec'] / l['wish'], SLOWEST, 1)); r[0].append((t['x'], t['a'], t['b'], breaks, l['after'], speed if speed < .97 or speed > 1 else 1)); t['speed'] = r[0][-1][-1]; r[1] = min(r[1], t['clear'] if l['good'] else min(t['clear'], .89)); r[2].append(t); r[3:] = [l['effect']]
    return {n: r for n, r in out.items() if n not in lost}
def read_back(ear, reader, now, n):
    """Whisper writes down what it hears in each take. t['clear']: how much of the line that is, 1 = every sound. A quick look first, a full one (30 s window) for what is not clear."""
    same = {'ː': '', 'ᵻ': 'ɪ', 'ɐ': 'ə', 'ɔ': 'ɑ', 'ɾ': 't'}; one = lambda words: [re.sub('[ːᵻɐɔɾ]', lambda m: same[m[0]], x) for w in words for x in w]
    text = [one(w) for w in ear.expect([written(l['text'])[0] for l, _ in now])]; own = [one(w['sounds'] for w in l['words'][-1]) for l, _ in now]; Y = [t['y'][max(0, int((t['a'] - .1) * 16000)):int((t['b'] + .2) * 16000)] for _, t in now]
    for k, t in enumerate(t for _, t in now): t['clear'] = 0.
    for frames, todo in ((1000, [k for k, y in enumerate(Y) if len(y) < 16000 * 7]), (3000, range(len(now)))):
        todo = [k for k in todo if now[k][1]['clear'] < .99]; heard = reader.read([Y[k] for k in todo], n, frames) if todo else []; said = ear.expect([w for h in heard for w in written(h)]) if heard else []
        for k, h, *ws in zip(todo, heard, said[::2], said[1::2]):
            c = max(difflib.SequenceMatcher(None, a, one(w), autojunk=False).ratio() for a in (text[k], own[k]) for w in ws); now[k][1].update(heard=h, clear=c) if c > now[k][1]['clear'] or 'heard' not in now[k][1] else 0

UNREAD = re.compile(r"\d(?!(?:st|nd|rd|th)\b)[a-z]|\d[A-Z]{2}|[A-Za-z]\d|\d[-/]\d|(?<![\d:.,])0\d|[A-Z]\$|[£€]|\$0|\$[\d.,]+ (?:hundred|thousand|million|billion)|\$\d+\.\d\b|\$[\d,]{3,}\.(?!00)\d\d")      # the 80s, 5PM, A4, 555-0123, 007, R$10, $2.5 million, $100.50
def trouble(clips):
    """Lines that cannot be read, would be read wrongly or would be saved under the name of another line"""
    known = {'word', 'mood', 'max', 'maxword', 'british', 'american', 'arthur', 'clara', 'rosa', 'tico', 'girl', 'boy', 'tape', *HOW, *FEELING}; out = [f'{n}: two lines have this name. Do two lessons in data/ have the same "id"?' for n, k in collections.Counter(c[0] for c in clips).items() if k > 1]
    for n, t, w in clips:
        if not t.strip(): out.append(f'{n}: the text is empty')
        elif w not in known: out.append(f'{n} "{t}": there is no voice called "{w}"')
        elif w not in ('nina', 'leo') and re.fullmatch(r'A: .+ B: .+', t): out.append(f'{n} "{t}": only Nina and Leo can say "A: ... B: ..."')
        elif m := UNREAD.search(t): out.append(f'{n} "{t}": the voice cannot read "{m[0]}". Write the number in words')
    return out
assert len(trouble([['a', 'In the 80s.', 'leo'], ['a', ' ', 'leo'], ['b', 'Hi.', 'bob'], ['c', 'A: Hi. B: Hi.', 'grace'], ['d', 'At 9:05 on the 21st, 1,000 for $2.05.', 'nina'], ['e', 'It is 5PM.', 'leo'], ['f', 'A4 paper costs $100.50.', 'leo']])) == 7

def write(done):
    with open(LOG + '.part', 'w') as f: json.dump(done, f, ensure_ascii=False)
    os.replace(LOG + '.part', LOG)
def main():
    clips = json.load(open(sys.argv[1])); only = sys.argv[2:]; done = json.load(open(LOG)) if os.path.exists(LOG) else {}; names = {c[0] for c in clips}; texts = {n: t for n, t, _ in clips}
    if wrong := set(only) - {n.split('/')[0] for n in names}: sys.exit(f"no such lesson: {', '.join(sorted(wrong))}")
    if len(set(done) - names) > len(done) / 2: sys.exit('Most recordings are not in this list, so they would be deleted. Is the list complete?')
    if bad := trouble(clips) + moved(texts): sys.exit('\n'.join(bad))
    gone = {n for n in set(done) - names if not only or n.split('/')[0] in only}
    def key(n, t, w): return hashlib.md5(repr([(q, p, cast(n, q, p)[:3], LEAD.get(q), spellings(split(n, q, p))) for p, q, _ in pieces(n, t, w)]).encode()).hexdigest()[:12]
    def own(c): e = done.get(c[0], ['']); return e[0] == 'own' and e[2] == c[1]      # somebody recorded this sentence with their own voice
    todo = [c for c in clips if (not only or c[0].split('/')[0] in only) and (not os.path.exists(f'{OUT}/{c[0]}.mp3') or done.get(c[0], [''])[0] != key(*c) and not own(c))]
    again = {c[0]: (done[c[0]] + [0])[5] + 1 for c in todo if done.get(c[0], [''])[0] == key(*c)}      # the text is the same but the MP3 is gone: somebody did not like it
    def share(clips):
        """Copies what the same voice has read already in another lesson. Returns the lines that nobody has read"""
        have = {e[0]: n for n, e in done.items() if e[0] != 'own' and os.path.exists(f'{OUT}/{n}.mp3')}; left, copies = [], []
        place = lambda n: re.sub(r'\d+[ab]?$', '', n)      # lesson and list: a person's recording moves with its sentence
        mine = {(place(n), e[2]): n for n, e in done.items() if e[0] == 'own' and texts.get(n) != e[2] and os.path.exists(f'{OUT}/{n}.mp3')}      # only when the sentence is not there any more
        for c in clips:
            n = mine.get((place(c[0]), c[1])) or (None if c[0] in again else have.get(key(*c)))
            if not n: left.append(c); continue
            with open(f'{OUT}/{n}.mp3', 'rb') as f: copies.append((c[0], f.read(), done[n][:5]))      # read all first: a copy may overwrite the source of a later one
        for name, sound, entry in copies:
            os.makedirs(os.path.dirname(f'{OUT}/{name}'), exist_ok=True); done[name] = entry
            with open(f'{OUT}/{name}.mp3', 'wb') as f: f.write(sound)
        write(done); return left
    todo = share(todo)
    if gone:      # only now: a recording of a line that moved up has been copied
        for n in gone: del done[n]; f = f'{OUT}/{n}.mp3'; os.path.exists(f) and os.remove(f)
        write(done)
    first = {key(*c): c for c in reversed(todo)}; twins = [c for c in todo if first[key(*c)] is not c]; todo = [c for c in todo if first[key(*c)] is c]
    if not todo: return print('nothing new to record')
    from listen import Ear, Reader, pool; P = pool(int(os.environ.get('CPUS', 14))); from voices import Ming
    ming, ear, reader = Ming(), Ear(), Reader(); start = time.time(); order = {'k': 0, 'a': 1, 'b': 2, 'c': 3, 't': 4}; todo.sort(key=lambda c: (order[c[0][0]], c[0].split('/')[0])); rivals = {n: n[:-1] + 'ba'['ab'.index(n[-1])] for n in names if re.search(r'/p\d[ab]$', n)}
    size = 800
    for i in range(0, len(todo), size):
        part = todo[i:i + size]; now = {c[0] for c in part}; out = record(part, ming, ear, reader, P, rivals, again, [c for c in clips if c[0] not in now and rivals.get(c[0]) in now]); good = [c for c in part if c[0] in out]
        for n in now & set(again): done[n] = [*done[n][:5], again[n]]      # other takes next time
        for n, _, _ in good: n in again or done.pop(n, None)      # if it is stopped while it saves, these lines are read again
        write(done)
        for k, ((n, t, w), s) in enumerate(zip(good, P.imap(work, [('save', (f'{OUT}/{n}.mp3', out[n][0], out[n][3])) for n, _, _ in good], chunksize=2)), 1):
            done[n] = [key(n, t, w), round(out[n][1], 2), t, ' '.join(q['heard'] for q in out[n][2]), s, *([again[n]] if n in again else [])]
            if k % 50 == 0: write(done)
        write(done)
        for n, t, _ in part:
            if n not in out: print(f'NOT RECORDED: {n} "{t}". Change the text, or spell it in make/speak.py.')
            elif done[n][1] < .9: print(f'Listen to audio/{n}.mp3: "{t}" was heard as "{done[n][3]}"')
        n = i + len(part); print(f'{100 * n // len(todo)}%: {n} of {len(todo)} recordings, {(time.time() - start) / 60:.0f} minutes', flush=True)
    for n, t, _ in share(twins): print(f'NOT RECORDED: {n} "{t}". Start this script again.')
if __name__ == '__main__': main()
