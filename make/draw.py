"""Draws a new picture in the style of the course, or repairs one. Needs an Nvidia graphics card and the tools listed in README.md.
  python make/draw.py w/cow "One white cow with black spots, seen from the side."                    six versions, drafts/w-cow-1.png to -6.png
  python make/draw.py k-05/l3 "On the left the robot Max waves. On the right the cat sits." max cat   the names at the end: who or what must look as in make/looks
  python make/draw.py fix k-05/l3 4 "The cat has one tail."                                           six repairs of version 4 (0: of the picture in the course)
  python make/draw.py keep w/cow 3                                                                    version 3 goes to img/w/cow.webp
Say what we see: who is where, one action, the colours. The same command again draws more versions."""
import glob, json, os, re, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DRAFTS = f'{ROOT}/drafts'; LOOKS = f'{ROOT}/make/looks'
INK = 'Picture-book illustration. Clean confident dark-teal ink outlines of even weight, flat colors with one soft shadow tone and one small highlight, rounded simple shapes, light from the top left. Limited palette: sunflower yellow, tomato red, teal, leaf green, cream.'
PAPER = np.array([253, 247, 233.])     # --paper in style.css

def size(name): return (640, 640) if re.match(r'w/|k-\d\d/m', name) else (896, 672)     # words and moves are square; stories and covers are wide

def prompt(name, text, who, said):
    looks = f"The characters look exactly like in the reference images: {'; '.join(said)}. Each of them appears only once." if said else ''
    if any(w.startswith('tico') for w in who): looks += ' The toucan Tico has exactly two wings and exactly two feet.'
    if any(w.startswith('max') for w in who): looks += ' The robot Max has exactly two arms and exactly two legs.'
    letters = '' if '"' in text else ' No text, no letters.'
    if size(name) == (640, 640): return f"{INK} Picture card for a children's dictionary: {text} Large in the center, filling most of the picture. Plain flat pale cream background, small soft shadow. {looks} Nothing else.{letters}"
    return f'{INK} Scene from a picture book: {text} {looks} Simple clear composition, the characters large in the foreground, a calm uncluttered background that fills the whole picture.{letters}'

def paper(im):
    """A plain background gets exactly the colour of the page. None: the picture has a real background."""
    a = np.asarray(im, float); m = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)]), 0)
    if np.abs(m - PAPER).max() > 28: return None
    a = a * (PAPER / m); d = np.abs(a - PAPER).max(2, keepdims=True)
    return Image.fromarray(np.clip(PAPER + (a - PAPER) * np.clip((d - 5) / 12, 0, 1), 0, 255).round().astype('uint8'))

def file(name, n): return f"{DRAFTS}/{name.replace('/', '-')}-{n}.png"

def versions(name, order, pictures):
    import torch
    from diffusers import Flux2KleinPipeline
    pipe = Flux2KleinPipeline.from_pretrained('black-forest-labs/FLUX.2-klein-4B', dtype=torch.bfloat16); pipe.enable_model_cpu_offload(); wide, high = size(name); os.makedirs(DRAFTS, exist_ok=True)
    first = 1 + max([int(f[:-4].rsplit('-', 1)[1]) for f in glob.glob(file(glob.escape(name), '*'))], default=0)
    for n in range(first, first + 6):
        pipe(prompt=order, image=pictures or None, width=wide, height=high, num_inference_steps=4, guidance_scale=1.0, generator=torch.Generator('cuda').manual_seed(n)).images[0].save(file(name, n)); print(file(name, n))

def draw(name, text, *names):
    looks = json.load(open(f'{LOOKS}/looks.json')); pictures = []
    if wrong := [w for w in names if w not in looks]: sys.exit(f"not in make/looks: {', '.join(wrong)}. There are: {', '.join(sorted(looks))}")
    for w in names: im = Image.open(f'{LOOKS}/{w}.webp').convert('RGB'); im.thumbnail((384, 480) if im.height > im.width else (512, 384), Image.LANCZOS); pictures.append(im)
    versions(name, prompt(name, text.strip(), names, [looks[w].format(f'image {i}') for i, w in enumerate(names, 1)]), pictures)

def fix(name, n, text):
    old = f'{ROOT}/img/{name}.webp' if n == '0' else file(name, n)
    versions(name, f'{text.strip()} Keep everything else exactly as it is: the same drawing, the same lines, the same colors, the same characters in the same places.', [Image.open(old).convert('RGB').resize(size(name), Image.LANCZOS)])

def keep(name, n):
    im = Image.open(file(name, n)).convert('RGB'); out = f'{ROOT}/img/{name}.webp'; os.makedirs(os.path.dirname(out), exist_ok=True); (paper(im) or im).save(out, quality=82, method=6); print(out)

if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    {'fix': fix, 'keep': keep}[sys.argv[1]](*sys.argv[2:]) if sys.argv[1] in ('fix', 'keep') else draw(*sys.argv[1:])
