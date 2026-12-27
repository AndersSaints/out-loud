"""Makes the short sounds and the music under the kids' songs out of free recordings of real instruments.

python make/sounds.py <folder with the recordings> [folder for the results]      writes sounds/*.mp3, needs numpy and ffmpeg

The recordings are CC0: marimba, vibes, harp, shaker and wind chimes from github.com/sgossner/VCSL, bass from github.com/sgossner/VSCO-2-CE.
"""
import re
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np

RATE = 44100
BEAT, BARS = .6, 8      # js/sounds.js counts the beats of the song with the same numbers
FILES = {'marimba': 'Marimba_hit', 'vibes': 'Vibes_soft', 'harp': 'EWHarp_Normal', 'bass': 'BKCtbss_Pizz'}      # what the recordings are called
SOURCE = Path(sys.argv[1])
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).resolve().parents[1] / 'sounds'
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    letter, sharp, octave = re.fullmatch(r'([A-G])(#?)(-?\d)', name).groups()
    return STEP[letter] + len(sharp) + 12 * (int(octave) + 1)


@lru_cache(None)
def read(path):
    """One recording, from the moment it can be heard, always equally loud."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', str(RATE), '-'], capture_output=True, check=True).stdout
    sound = np.frombuffer(raw, np.float32).astype(float)
    loud = np.abs(sound)
    sound = sound[max(0, int(np.argmax(loud > loud.max() * .03)) - 60):]
    return sound / np.sqrt((sound[:RATE // 4] ** 2).mean())


def pitch(sound, near):
    """The real pitch of a recording: some file names are an octave off, and a few recordings are out of tune."""
    part, size = sound[2000:2000 + RATE // 2], 1 << 19
    power = np.abs(np.fft.rfft(part * np.hanning(len(part)), size))

    def peak(m):
        low, high = (int(440 * 2 ** ((m + d - 69) / 12) * size / RATE) for d in (-.6, .6))
        return power[low:high].max(), low + int(np.argmax(power[low:high]))
    best = max((near - 12, near, near + 12), key=lambda m: peak(m)[0] + .5 * peak(m + 12)[0])
    return 69 + 12 * np.log2(peak(best)[1] * RATE / size / 440)


@lru_cache(None)
def bank(kind, layer):
    found = [(midi(re.search(r'_([A-G]#?\d)_', f.name)[1]), read(f)) for f in sorted(SOURCE.rglob(f'*{FILES[kind]}*_{layer}*.wav')) if '_Pizz_C1_' not in f.name]      # the low C of the bass slides
    real = [(pitch(sound, name), name, sound) for name, sound in found]
    return [(own, sound) for own, name, sound in real if abs((own - name + 6) % 12 - 6) < .2]


def note(kind, layer, name, seconds):
    """The nearest recording, played a little faster or slower until it has the right note."""
    own, sound = min(bank(kind, layer), key=lambda s: abs(s[0] - midi(name)))
    step = 2 ** ((midi(name) - own) / 12)
    out = np.interp(np.arange(min(int(seconds * RATE), int((len(sound) - 2) / step))) * step, np.arange(len(sound)), sound)
    return fade(out, .4)


def fade(sound, share):
    tail = int(len(sound) * share)
    return np.concatenate([sound[:len(sound) - tail], sound[len(sound) - tail:] * (np.cos(np.linspace(0, np.pi, tail)) * .5 + .5)])


def mix(seconds, parts, loop=False):
    """parts: (sound, start, dB). In a loop, what rings past the end comes back at the start. A small room lies around everything, and the rumble under the notes goes."""
    size = round(seconds * RATE)
    dry = np.zeros(size)
    for sound, at, db in parts:
        where = np.arange(len(sound)) + round(at * RATE)
        where, sound = (where % size, sound) if loop else (where[where < size], sound[where < size])
        np.add.at(dry, where, sound * 10 ** (db / 20))
    count = int(1.1 * RATE)
    room = np.exp(-np.linspace(0, 6.9, count)) * np.random.default_rng(3).normal(size=count)
    room[:int(.012 * RATE)] = 0
    hz = np.fft.rfftfreq(count, 1 / RATE)
    room = np.fft.irfft(np.fft.rfft(room) * hz / (hz + 250) / (1 + (hz / 3800) ** 2), count)
    n = size if loop else size + count
    turned = np.zeros(n)
    np.add.at(turned, np.arange(count) % n, room / np.sqrt((room ** 2).sum()))
    hz = np.fft.rfftfreq(n, 1 / RATE)
    sound = np.fft.irfft(np.fft.rfft(dry, n) * (1 + .2 * np.fft.rfft(turned, n)) * hz ** 4 / (hz ** 4 + 45 ** 4), n)[:size]
    return sound if loop else fade(sound, .25)


def loudness(sound):
    """The loudest 400 ms, weighted like the ear (LUFS)."""
    said = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-af', 'apad=pad_dur=1,ebur128', '-f', 'null', '-'],
                          input=sound.astype(np.float32).tobytes(), capture_output=True, check=True).stderr.decode()
    return max(float(v) for v in re.findall(r' M:\s*(-?[\d.]+)', said))


def write(name, sound, level):
    sound = sound * 10 ** ((level - loudness(sound / np.abs(sound).max()) - 20 * np.log10(np.abs(sound).max())) / 20)
    sound = np.tanh(sound / .8) * .8
    OUT.mkdir(exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', str(OUT / f'{name}.mp3')],
                   input=sound.astype(np.float32).tobytes(), check=True)
    print(f'{name:8} {len(sound) / RATE:5.2f} s  loudest {loudness(sound):6.1f} LUFS  peak {20 * np.log10(np.abs(sound).max()):5.1f} dB  {(OUT / f"{name}.mp3").stat().st_size / 1024:4.0f} KB')


def right():
    """Two notes up."""
    return mix(1, [(note('marimba', 'med', 'C5', .8), 0, 0), (note('marimba', 'med', 'G5', .9), .09, -1), (note('vibes', 'v1', 'C5', .7), 0, -9), (note('vibes', 'v1', 'G5', .9), .09, -8)])


def again():
    """Two soft notes down, like a cuckoo. Nobody is told off."""
    return mix(.9, [(note('marimba', 'soft', 'C5', .6), 0, 0), (note('marimba', 'soft', 'A4', .75), .15, -1)])


def done():
    parts = [(note('marimba', 'med', n, 1.2), i * .1, -i * .5) for i, n in enumerate(['C5', 'E5', 'G5', 'C6'])]
    return mix(2, parts + [(note('vibes', 'v1', n, 1.6), .3, -9) for n in ('C4', 'G4', 'E5')])


def sticker():
    """A roll that grows for 1.45 seconds; then the picture turns around and the chord comes."""
    burst, parts = 1.45, []
    at, i = 0, 0
    while at < burst - .03:
        chord = [('G4', 'D5'), ('A4', 'E5'), ('B4', 'F5')][int(3 * at / burst)]
        parts.append((note('marimba', 'soft', chord[i % 2], .4), at, -24 + 18 * at / burst))
        at, i = at + .085 - .025 * at / burst, i + 1
    chimes = read(next(SOURCE.rglob('windchimes_fastAsc1.wav')))
    chimes = chimes[:int(1.3 * RATE)] * np.linspace(.1, 1, len(chimes[:int(1.3 * RATE)]))
    parts.append((fade(chimes, .15), burst - len(chimes) / RATE, -17))
    parts += [(note('marimba', 'med', n, 1.8), burst, -2) for n in ('C4', 'G4', 'C5', 'E5')] + [(note('bass', 'v1', 'C2', 1.6), burst, -2)]
    parts += [(note('harp', 'v2', n, 2), burst + .035 * i, -8) for i, n in enumerate(['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6'])]
    parts += [(note('vibes', 'v1', n, 2.1), burst + at, -8) for n, at in (('C5', 0), ('G5', .14), ('C6', .28))]
    return mix(burst + 2.2, parts)


def song():
    """Eight bars that go round and round: bass on one and three, soft chords in between, a shaker. No tune, because somebody speaks over it."""
    parts, bars = [], [('C2', 'G2', 'E4 G4 C5'), ('A1', 'E2', 'E4 A4 C5'), ('F1', 'C2', 'F4 A4 C5'), ('G1', 'D2', 'D4 G4 B4')] * 2
    bars[6] = ('D2', 'A1', 'F4 A4 D5')
    down, up = (read(next(SOURCE.rglob(f'*Mid_ShakerHighFaster_{way}_rr1.wav')))[:int(.2 * RATE)] for way in ('Down', 'Up'))
    for b, (root, fifth, chord) in enumerate(bars):
        start = 4 * BEAT * b
        parts += [(note('bass', 'v1', root, .9), start, -6), (note('bass', 'v1', fifth, .7), start + 2 * BEAT, -8)]
        for beat, db in ((1, -9), (2.5, -13), (3, -9)):
            parts += [(note('marimba', 'soft', n, .45), start + beat * BEAT, db - i) for i, n in enumerate(chord.split())]
        parts += [(note('vibes', 'v1', chord.split()[b % 2 + 1], 2.4), start, -16)]
        parts += [(fade(down if i % 2 == 0 else up, .6), start + i * BEAT / 2, -20 if i % 4 == 2 else -25) for i in range(8)]
    once = mix(4 * BEAT * BARS, parts, loop=True)
    return np.concatenate([once, once[:RATE // 2]])      # the app jumps back a little after the end: no gap, whatever the decoder adds


if __name__ == '__main__':
    for name, level in (('right', -27), ('again', -30), ('done', -25), ('sticker', -21), ('song', -33)):      # the voices have about -20 at their loudest
        write(name, globals()[name](), level)
