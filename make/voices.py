"""The people of the course. Ming-3.0-tts reads for them, many lines at the same time on the graphics card.
Nina, Grace and George are voices that come with Ming. Leo, Arthur, Clara and Tico are invented: nobody's real voice (samples in make/voices). Max is Leo's voice turned into a robot."""
import os, subprocess, sys, tempfile
import numpy as np, torch
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.environ.get('MING', os.path.expanduser('~/Ming-3.0-tts')))
from loguru import logger; logger.remove()
from huggingface_hub import snapshot_download
from ming_tts import MingTTS
import tts_tasks
STEP = .08   # seconds of sound in one step
SAMPLES = {'leo': 'Yeah, I fixed it this morning. It took me about an hour, but it runs fine now. So, do you want to grab some lunch, or are you still working?',
           'arthur': "Well, sit down, sit down. I don't get many visitors these days. It was a long time ago, but I still remember every word of that letter.",
           'clara': 'Oh, my dear, I waited a long time for that letter. But I had a good life, you know. I would not change a single day of it.',
           'tico': 'Hello, hello! I am so happy to see you! Do you want to play with me? Look, a big yellow banana! Yummy, yummy!'}
BUILT_IN = {'nina': 'US_Emma', 'grace': 'UK_Charlotte', 'george': 'UK_George'}; SPEED = {'slow': '慢速', 'fast': '快速'}; FEEL = {'happy': '高兴', 'sad': '悲伤', 'calm': '中性', 'surprised': '惊讶'}

class Ming:
    def __init__(s):
        s.tts = MingTTS(snapshot_download('inclusionAI/Ming-3.0-tts-0.5B'), text_normalization=False)
        s.m, s.sr, s.known = s.tts.model, s.tts.sample_rate, {}
    def voice(s, name):
        """'nina', 'nina slow', 'nina happy' or 'leo 80' (his sample at 80 percent of its speed: he speaks as slowly as the sample)"""
        if name in s.known: return s.known[name]
        who, *how = name.split(); ways = {k: v for w in how for k, v in (('speed', SPEED.get(w)), ('emotion', FEEL.get(w))) if v}
        if who in BUILT_IN: v = dict(latent=None, spk=[torch.zeros(1, 192)], text=None, zero=True, instruction=tts_tasks.build_structured_instruction(ip=BUILT_IN[who], **ways), prompt=tts_tasks.build_tts_prompt(None))
        else:
            pace = next((int(w) / 100 for w in how if w.isdigit()), 1); torch.manual_seed(7)
            with tempfile.NamedTemporaryFile(suffix='.wav') as f:
                subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{HERE}/voices/{who}.wav', *(['-af', f'atempo={pace}'] if pace != 1 else []), f.name], check=True); latent, spk = s.tts.prepare_prompt(f.name, True)
            v = dict(latent=latent, spk=spk, text=SAMPLES[who], zero=False, instruction=tts_tasks.build_structured_instruction(**ways) if ways else None, prompt=tts_tasks.build_tts_prompt('English'))
        s.known[name] = v; return v
    @torch.inference_mode()
    def say(s, lines, limit=36, cfg=2.0):
        """lines = [(voice, text, seed)] -> a list of sounds (None when a line did not come to its end within `limit` seconds). A line sounds the same whatever is read with it."""
        m, d, B = s.m, s.m.device, len(lines); vs = [s.voice(l[0]) for l in lines]
        with torch.autocast('cuda', dtype=torch.bfloat16):
            rows = [m.prepare_input_embed(prompt=v['prompt'], text=l[1], spk_emb=[e.clone() for e in v['spk']], instruction=v['instruction'], prompt_latent=v['latent'], prompt_text=v['text'], use_zero_spk_emb=v['zero'])[1][0] for v, l in zip(vs, lines)]
            last = [torch.zeros(1, m.latent_dim, device=d) if v['latent'] is None else v['latent'][0, -1:].float() for v in vs]
            L = max(len(r) for r in rows); X = torch.zeros(B, L, rows[0].shape[-1], dtype=rows[0].dtype, device=d); M = torch.zeros(B, L, dtype=torch.long, device=d)
            for i, r in enumerate(rows): X[i, L - len(r):] = r; M[i, L - len(r):] = 1
            pos = (M.cumsum(-1) - 1).masked_fill(M == 0, 1); before = torch.stack(last).to(torch.bfloat16); cache = None; steps = int(limit / STEP)
            noise = torch.stack([torch.randn((steps, 1, m.latent_dim), generator=torch.Generator().manual_seed(int(l[2]))) for l in lines]).to(d, torch.bfloat16); still = torch.zeros((10, B, 1, m.latent_dim), device=d, dtype=torch.bfloat16)
            out, end = [], torch.zeros(B, dtype=torch.long, device=d)
            for step in range(steps):
                o = m.model.model(inputs_embeds=X, attention_mask=M, position_ids=pos, past_key_values=cache, use_cache=True); cache = o.past_key_values; z = o.last_hidden_state[:, -1:]
                x = m.flowloss.cfm.sample(noise=noise[:, step].to(z.dtype), c=z, latent_history=before.to(z.dtype), sde_noise=still, cfg_scale=cfg, patch_size=1, sigma=.25, temperature=0.); out.append(x)
                if step > 3:
                    stop = m.stop_head(z)[:, 0].float().softmax(-1)[:, 1] > .5; end = torch.where((end == 0) & stop, step + 1, end)
                    if step % 4 == 0 and bool((end > 0).all()): break
                X = m.linear_proj_audio(x); M = torch.cat([M, M.new_ones(B, 1)], 1); pos = pos[:, -1:] + 1; before = x
            Z = torch.cat(out, 1)
            out, same = [None] * B, {}
            for i, n in enumerate(end.tolist()):
                if n: same.setdefault(n, []).append(i)
            for n, rows in same.items():           # lines of the same length become sound together
                for k in range(0, len(rows), 32):
                    part = rows[k:k + 32]
                    for i, x in zip(part, m.audio.decode(Z[part, :n], past_key_values=None, use_cache=False, last_chunk=True)[0].float().cpu().numpy()): out[i] = x.reshape(-1)
            return out
