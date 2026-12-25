"""Listens to recordings on the graphics card: which sounds are in them (wav2vec2), which words (Whisper), whose voice it is, how high and how long."""
import json, os, re, warnings
import numpy as np, torch, torchaudio
warnings.filterwarnings('ignore')
import espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
from phonemizer.backend import EspeakBackend
from phonemizer.separator import Separator
from transformers import Wav2Vec2ForCTC
from huggingface_hub import snapshot_download as hub   # downloads a model once
SAME = 'ɐ ə|ᵻ ɪ|i iː|ɑ ɑː|ɔ ɔː|u uː|oːɹ ɔːɹ|r ɹ|ɜ ɜː|o oʊ əʊ|e eɪ|a æ'   # signs for the same English sound
OLD = [('ɑɹ', 'ɑːɹ '), ('ɔɹ', 'ɔːɹ '), ('əɹ', 'ɚ '), ('ɜɹ', 'ɜː '), ('ɛɹ', 'ɛɹ '), ('ɪɹ', 'ɪɹ '), ('ʊɹ', 'ʊɹ '), ('A', 'eɪ '), ('I', 'aɪ '), ('O', 'oʊ '), ('W', 'aʊ '), ('Y', 'ɔɪ '), ('Q', 'əʊ '), ('ʤ', 'dʒ '), ('ʧ', 'tʃ '), ('T', 'ɾ '), ('ᵊl', 'əl '), ('ᵊ', 'ə '), ('ɑ', 'ɑː '), ('i', 'iː '), ('u', 'uː '), ('ɔ', 'ɔː ')]
def signs(p):
    """Sounds as speak.py writes them -> the signs of the recogniser"""
    out, p = [], re.sub('[ˈˌ ]', '', p); p = re.sub('(ɑ|ɔ|ə)ɹ(?=[aeiouæɑɔəɛɜɪʊʌAIOWY])', r'\1ɹɹ', p); p = re.sub('(ɛ|ɪ|ʊ)ɹ(?=[aeiouæɑɔəɛɜɪʊʌAIOWY])', r'\1-ɹ', p)
    while p:
        a, b = next(((a, b) for a, b in OLD if p.startswith(a)), (p[0], p[0])); out.append(b.strip()); p = p[len(a):]
    return [x for x in out if x != '-']

class Ear:
    """Sounds: compares a recording with the sounds it should have"""
    def __init__(s):
        folder = hub('facebook/wav2vec2-lv-60-espeak-cv-ft'); s.id = json.load(open(folder + '/vocab.json')); s.sign = {i: t for t, i in s.id.items()}; s.none = s.id['<pad>']
        s.net = Wav2Vec2ForCTC.from_pretrained(folder, torch_dtype=torch.float16).eval().cuda(); s.sep = Separator(phone=' ', word=' | '); s.books = {k: EspeakBackend(k, preserve_punctuation=False, with_stress=False) for k in ('en-us', 'en-gb')}
        s.group = {}
        for g in SAME.split('|'):
            a, *rest = [s.id[x] for x in g.split() if x in s.id]
            for b in rest: s.group[b] = a
    def expect(s, texts, accent='en-us'):
        """[[sounds of each word]] for each text"""
        plain = lambda p: re.sub(r'(?<!\S)(iə(?= l)|\S+)(?!\S)', lambda m: {'aɪə': 'aɪ ə', 'aɪɚ': 'aɪ ɚ', 'iə': 'iː' if p[m.end():m.end() + 2] == ' l' else 'iː ə', 'n̩': 'ə n', 'ʔ': 't'}.get(m[0], m[0]), p)   # signs the recogniser does not use
        return [[plain(w.strip()).split() for w in p.split('|') if w.strip()] for p in s.books[accent].phonemize(texts, separator=s.sep, strip=True)]
    @torch.inference_mode()
    def hear(s, waves, seconds=240):
        """16 kHz sounds -> for each one how likely every sound is over time (steps of 0.02 s). Batches of similar length."""
        order = sorted(range(len(waves)), key=lambda i: len(waves[i])); out = [None] * len(waves); i = 0; groups = list(s.group)
        while i < len(order):
            j = i
            while j < len(order) and (j - i + 1) * len(waves[order[j]]) <= seconds * 16000 or j == i: j += 1
            part = order[i:j]; n = [max(len(waves[k]), 1600) for k in part]; X = torch.zeros(len(part), max(n), device='cuda'); M = torch.zeros(len(part), max(n), dtype=torch.long, device='cuda')
            for r, k in enumerate(part): w = torch.as_tensor(waves[k], dtype=torch.float32, device='cuda'); X[r, :len(w)] = (w - w.mean()) / (w.std() + 1e-7); M[r, :n[r]] = 1
            L = s.net(X.half(), attention_mask=M).logits.float().log_softmax(-1); T = s.net._get_feat_extract_output_lengths(torch.tensor(n))
            for b, a in s.group.items(): L[..., a] = torch.logaddexp(L[..., a], L[..., b])
            L[..., groups] = -99.
            for r, k in enumerate(part): out[k] = L[r, :int(T[r])]
            i = j
        return out
    def align(s, L, words):
        """Puts the wanted sounds on the recording: (seconds from, to, how far from the wanted sounds) for each word, and what is left over after the last one. 0 is a perfect match, above 1 something is wrong."""
        ids = [[s.group.get(s.id[x], s.id[x]) for x in w if x in s.id] for w in words]; flat = [i for w in ids for i in w]
        if not flat or len(L) < len(flat) + sum(a == b for a, b in zip(flat, flat[1:])): return None
        path = torchaudio.functional.forced_align(L[None], torch.tensor([flat], device=L.device), blank=s.none)[0][0]
        miss = (L.max(-1).values - L.gather(1, path[:, None])[:, 0]).cpu().numpy(); path = path.cpu().numpy(); new = (path != s.none) & (path != np.r_[-1, path[:-1]]); spot = np.cumsum(new) - 1   # which sound each step belongs to
        first = np.flatnonzero(new); last = np.array([np.flatnonzero((spot == k) & (path != s.none))[-1] for k in range(len(flat))]); out, k, t = [], 0, 0
        for w in ids:
            if not w: out.append((t * .02, t * .02, 0.)); continue
            a, b = first[k], last[k + len(w) - 1] + 1; out.append((a * .02, b * .02 + .005, float(miss[t:b].sum()) / len(w))); t = b; k += len(w)
        return out, float(miss[t:].sum())
    def heard(s, L):
        k = L.argmax(-1).tolist(); return [s.sign[a] for a, b in zip(k, [None] + k) if a != b and s.sign[a] not in ('<pad>', '<s>', '</s>', '<unk>', '|')]

class Reader:
    """Words: Whisper writes down what it hears"""
    def __init__(s):
        from faster_whisper import WhisperModel; from faster_whisper.tokenizer import Tokenizer
        s.w = WhisperModel('mobiuslabsgmbh/faster-whisper-large-v3-turbo', device='cuda', compute_type='float16'); s.tok = Tokenizer(s.w.hf_tokenizer, True, task='transcribe', language='en'); s.prompt = s.w.get_prompt(s.tok, [], without_timestamps=True)
    def read(s, waves, n=48, frames=3000):
        """16 kHz sounds of up to 30 s -> what is said"""
        out = []
        for i in range(0, len(waves), n):
            f = [s.w.feature_extractor(np.pad(np.asarray(w, 'float32'), 3200))[:, :frames] for w in waves[i:i + n]]; X = np.stack([np.pad(a, ((0, 0), (0, frames - a.shape[1])), constant_values=a.min()) for a in f])
            out += [s.tok.decode(r.sequences_ids[0]).strip() for r in s.w.model.generate(s.w.encode(X), [s.prompt] * len(X), beam_size=3, max_length=300, suppress_blank=True)]
        return out

F = None
def start():
    global F, pm; import parselmouth as pm, onnxruntime as ort; torch.set_num_threads(1); o = ort.SessionOptions(); o.intra_op_num_threads = o.inter_op_num_threads = 1
    F = ort.InferenceSession(hub('inclusionAI/Ming-3.0-tts-0.5B') + '/campplus.onnx', o, providers=['CPUExecutionProvider'])
def voice(y):
    """Whose voice (a print to compare), how high and how loud (dB) every 0.01 s, of a 16 kHz sound"""
    import torchaudio.compliance.kaldi as kaldi
    z = torch.tensor(y[None]); z = z if z.shape[1] > 8000 else z.repeat(1, 1 + 8000 // z.shape[1]); f = kaldi.fbank(z, num_mel_bins=80, dither=0, sample_frequency=16000); v = F.run(None, {F.get_inputs()[0].name: (f - f.mean(0, keepdim=True))[None].numpy()})[0].reshape(-1)
    p = pm.Sound(np.asarray(y, 'float64'), 16000).to_pitch_ac(time_step=.01, pitch_floor=60, pitch_ceiling=650, very_accurate=False); e = np.convolve(y ** 2, np.ones(320) / 320, 'same')[::160]
    hz = np.zeros(len(e), 'float32'); at = np.clip(np.round(p.xs() * 100).astype(int), 0, len(hz) - 1); hz[at] = p.selected_array['frequency']; return v / np.linalg.norm(v), hz, 10 * np.log10(e + 1e-10)
def pool(n=14):
    import multiprocessing as mp; os.environ['OMP_NUM_THREADS'] = '1'; return mp.get_context('spawn').Pool(n, start)
