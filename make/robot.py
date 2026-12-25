"""A friendly robot: the melody moves in clear steps and the voice gets a small metal ring. robot(x, sr, step) -> sound"""
import numpy as np, pyworld as pw
def robot(x, sr, hz=190., step=2., move=.6, ring=.35):
    x = np.pad(np.asarray(x, dtype=np.float64), (0, int(.05 * sr))); f0, t = pw.harvest(x, sr, f0_floor=70, f0_ceil=600, frame_period=5.); f0 = pw.stonemask(x, f0, t, sr)
    sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr); v = f0 > 0
    if v.sum() < 10: return x.astype('float32')
    semi = 12 * np.log2(f0[v] / np.median(f0[v])) * move; k = 9; semi = np.convolve(np.pad(semi, k // 2, 'edge'), np.ones(k) / k, 'valid')[:v.sum()]
    n = np.round(semi / step) * step; g = f0.copy(); g[v] = hz * 2 ** (n / 12); y = pw.synthesize(g, sp, np.clip(ap * .55, 1e-4, 1), sr, 5.)[:len(x)]
    d1, d2 = int(.0051 * sr), int(.0083 * sr); z = y.copy(); z[d1:] += ring * y[:-d1]; z[d2:] -= .7 * ring * y[:-d2]; z = z * (1 - .18 * (np.sin(2 * np.pi * 55 * np.arange(len(z)) / sr) > 0))
    return (z / max(1e-6, np.abs(z).max()) * .8).astype('float32')
