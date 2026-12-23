"""The score, made from sine waves and noise. 120 beats a minute; every time below is a beat, the same clock that drives the pictures."""
import sys, numpy as np, wave
OUT = sys.argv[1]; R = 48000; SPB = .5; N = 50 * R; rng = np.random.default_rng(7); TAU = 2 * np.pi
hz = lambda m: 440 * 2 ** ((m - 69) / 12); tt = lambda s: np.arange(int(s * R)) / R
def band(x, lo=0, hi=1e9, k=2):
    F = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / R); g = 1 / np.sqrt(1 + (f / hi) ** (2 * k)); g = g * (1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * k)) if lo else 1); return np.fft.irfft(F * (g if x.ndim == 1 else g[:, None]), len(x), axis=0)
noise = lambda s: rng.standard_normal(int(s * R))
def ends(x, a=.002, r=.01): n, m = max(1, int(a * R)), max(1, int(r * R)); x = x.copy(); x[:n] *= np.linspace(0, 1, n) if x.ndim == 1 else np.linspace(0, 1, n)[:, None]; x[-m:] *= np.linspace(1, 0, m) if x.ndim == 1 else np.linspace(1, 0, m)[:, None]; return x
class Bus:
    def __init__(s): s.x = np.zeros((N + 6 * R, 2))
    def add(s, y, b, g=1., pan=0., exact=None):
        i = int(round((b * SPB if exact is None else exact) * R)); y = np.asarray(y)
        if y.ndim == 1: a = (pan + 1) * np.pi / 4; y = np.stack([y * np.cos(a), y * np.sin(a)], 1) * 1.2
        if i < 0: y = y[-i:]; i = 0
        n = min(len(y), len(s.x) - i); s.x[i:i + n] += y[:n] * g
drum, bass, keys, pads, fx, room = Bus(), Bus(), Bus(), Bus(), Bus(), Bus()
def both(bus, y, b, g=1., pan=0., wet=.25): bus.add(y, b, g, pan); room.add(y, b, g * wet, pan * .6)

# ---- instruments
def tone(f, s, bright=6., d=3., dn=1.2, top=9000, odd=False, det=0.):               # a string of harmonics; the high ones fade first
    t = tt(s); y = np.zeros(len(t))
    for n in range(1, int(min(48, top / f)) + 1, 2 if odd else 1): y += np.sin(TAU * f * n * (1 + det) * t + n * .7) / n / np.sqrt(1 + (n / bright) ** 4) * np.exp(-t * (d + n * dn))
    return ends(y)
def mallet(m, s=1.1, v=1., hard=1.): t = tt(s); f = hz(m); return ends((np.sin(TAU * f * t + 1.6 * hard * np.exp(-t * 26) * np.sin(TAU * f * 4 * t)) * np.exp(-t * 5.5) + .22 * np.sin(TAU * f * 3.98 * t) * np.exp(-t * 16)) * v, .001)
def bell(m, s=2.6, v=1.): t = tt(s); f = hz(m); return ends((np.sin(TAU * f * t + 1.1 * np.exp(-t * 3) * np.sin(TAU * f * 3.5 * t)) * np.exp(-t * 2.1) + .3 * np.sin(TAU * f * 2 * t) * np.exp(-t * 3)) * v)
def felt(m, s=3., v=1.): t = tt(s); f = hz(m); return ends(sum(np.sin(TAU * f * n * np.sqrt(1 + .0004 * n * n) * t) * a * np.exp(-t * (1.3 + .9 * n)) for n, a in enumerate([1, .42, .2, .09, .05, .02], 1)) * v + band(noise(s), 200, 900) * np.exp(-t * 60) * .12 * v, .004)
def pad(ms, s, cut=1400, a=.5, r=.8, open_=0.):
    t = tt(s); out = np.zeros((len(t), 2))
    for m in ms:
        for c in (0, 1):
            for det in (-.0032, .0021, .0047):
                f = hz(m) * (1 + det * (1 if c else -1)); ph = rng.uniform(0, TAU)
                for n in range(1, int(min(26, 7000 / f)) + 1): lim = cut * (1 + open_ * t / s * 4); out[:, c] += np.sin(TAU * f * n * t + ph * n) / n / np.sqrt(1 + (n * f / lim) ** 4)
    e = np.minimum(1, t / a) * np.minimum(1, (s - t) / r); return out * (e ** 1.3)[:, None] / len(ms) / 3
def kick(top=165, end=47, s=.42, d=9.): t = tt(s); f = end + (top - end) * np.exp(-t * 38); return ends(np.tanh(1.7 * np.sin(TAU * np.cumsum(f) / R)) * np.exp(-t * d) + band(noise(s), 1500, 9000) * np.exp(-t * 300) * .9, .0006, .04)
def boom(top=120, end=33, s=2., d=2.3, dirt=1.6): t = tt(s); f = end + (top - end) * np.exp(-t * 16); return ends(np.tanh(dirt * np.sin(TAU * np.cumsum(f) / R)) * np.exp(-t * d) + band(noise(s), 60, 700) * np.exp(-t * 11) * .7, .001, .1)
def clap(s=.32): t = tt(s); e = sum(np.where(t >= o, np.exp(-(t - o) * k), 0) for o, k in ((0, 260), (.011, 260), (.022, 21))); return ends(band(noise(s), 850, 7500) * e, .0005)
def hat(d=70., s=.16): return ends(band(noise(s), 7500, 15000) * np.exp(-tt(s) * d), .0005)
def shaker(s=.12): t = tt(s); return ends(band(noise(s), 4200, 11000) * np.sin(np.pi * np.minimum(1, t / s)) ** 2)
def rim(): t = tt(.09); return ends((np.sin(TAU * 1750 * t) + .6 * np.sin(TAU * 2630 * t)) * np.exp(-t * 90) + band(noise(.09), 2500, 9000) * np.exp(-t * 200) * .5, .0004)
def sweep(s, f0, f1, width=.35, peak=.6, curve=1.):                                  # air: noise whose colour moves with the object
    t = tt(s); u = t / s; f = f0 * (f1 / f0) ** (u ** curve); lo = band(noise(s), 0, max(60, width * min(f0, f1) + 120)); q = band(noise(s), 0, max(60, width * min(f0, f1) + 120)); ph = TAU * np.cumsum(f) / R; e = np.where(u < peak, (u / peak) ** 2.2, ((1 - u) / (1 - peak)) ** 1.6); y = (lo * np.cos(ph) + q * np.sin(ph)) * e; return ends(y / (np.abs(y).max() + 1e-9))
def boing(m, s=.55, bend=5., rate=9.): t = tt(s); f = hz(m + bend * np.exp(-t * 7) * np.cos(TAU * rate * t)); return ends(np.sin(TAU * np.cumsum(f) / R + .7 * np.sin(TAU * 2 * np.cumsum(f) / R)) * np.exp(-t * 7), .002)
def glide(m0, m1, s, shape=1.): t = tt(s); f = hz(m0 + (m1 - m0) * (t / s) ** shape); p = TAU * np.cumsum(f) / R; return ends((np.sin(p) + .35 * np.sin(2 * p) + .15 * np.sin(3 * p)) * np.minimum(1, t / .03))
def pop(m, s=.12): t = tt(s); f = hz(m) * (1 + 1.4 * (1 - np.exp(-t * 40))); return ends(np.sin(TAU * np.cumsum(f) / R) * np.exp(-t * 32), .001)
def flap(v=1.): s = .13; t = tt(s); return ends(band(noise(s), 250, 1900) * np.sin(np.pi * t / s) ** 1.5 * v)
K, CL, HH, HO, SH, RM = kick(), clap(), hat(), hat(16, .4), shaker(), rim(); hits = []
def beatkick(b, g=1.): drum.add(K, b, .85 * g); hits.append((b, g))

# ---- 0 to 8: a dull move, then one with feeling
for i in range(6): both(fx, RM, i * .5, .42, 0, .15)
t = tt(1.375); fx.add(ends(np.sin(TAU * 220 * t) + .33 * np.sin(TAU * 660 * t) + .2 * np.sin(TAU * 1100 * t), .005, .01), .25, .13)
both(fx, tone(220, .12, 3, 18), 3, .4); fx.add(sweep(.36, 500, 3400, .3, .8), 3.08, .2, -.2); fx.add(glide(81, 45, .33, .7), 3.1, .05)
both(fx, pop(64), 3.9, .3, -.5); both(fx, glide(50, 74, .42, .8) * np.linspace(.3, 1, int(.42 * R)), 3.9, .06); both(fx, pop(76), 4.3, .3, -.2); both(fx, pop(83), 4.36, .3, .3)
pads.add(pad([50, 57, 62, 64, 69], 1.75, 500, .9, .05, 2.2), 4.5, .55); both(fx, sweep(.75, 180, 2600, .5, .55), 4.5, .3)
for i, m in enumerate([62, 66, 69, 74, 78]): both(keys, mallet(m), 4.6 + i * .16, .2, -.6 + i * .3)
both(fx, tone(110, .8, 9, 3, .5), 6.45, .3); both(fx, boing(57, .6, 3, 7), 6.5, .12)
t = tt(.42); fx.add(ends(np.sin(TAU * np.cumsum(90 + 90 * t / .42 + 9 * np.sin(TAU * 21 * t)) / R) * (t / .42), .01, .01), 6.35, .3); both(fx, sweep(.44, 300, 5200, .4, .72, .8), 7.17, .62, .1)

# ---- 8 to 16: squash and stretch
LINE = {8: [35, 47], 12: [31, 43], 24: [38, 50], 33: [38, 50], 37: [35, 47], 41: [33, 45], 44: [40, 52], 48: [33, 45], 52: [38, 50], 56: [43, 55], 76: [38, 50], 80: [35, 47], 82: [31, 43]}
def bassline(a, z, pat):
    root = None; b = a
    while b < z:
        for k in LINE:
            if k <= b: root = LINE[k]
        for off, o, ln, g in pat:
            if b + off < z: bass.add(tone(hz(root[o]), ln * SPB, 5.5, 2.4, .9, 3000) + .7 * np.sin(TAU * hz(root[0]) * tt(ln * SPB)) * np.exp(-tt(ln * SPB) * 2), b + off, .36 * g)
        b += 4
GROOVE = [(0, 0, .7, 1), (.75, 0, .4, .8), (1.5, 1, .4, .8), (2, 0, .6, 1), (2.75, 1, .3, .7), (3.25, 0, .3, .8), (3.5, 1, .45, .9)]
def beats(a, z, clap_=True, hats=True, open_=True):
    b = a
    while b < z:
        beatkick(b)
        if clap_ and int(b - a) % 2 == 1: drum.add(CL, b, .46); room.add(CL, b, .1)
        if hats: [drum.add(HH, b + o, g, .25) for o, g in ((.25, .13), (.75, .17), (0, .1)) if b + o < z]
        if open_ and b + .5 < z: drum.add(HO, b + .5, .19, -.2)
        b += 1
def stab(ms, b, s=.3, g=.2, bright=7): [both(keys, tone(hz(m), s, bright, 5, 1.6, 7000, det=d), b, g / len(ms) * 1.6, p, .35) for m in ms for d, p in ((-.003, -.5), (.003, .5))]
beats(8, 12); beats(13, 15); bassline(8, 11.9, GROOVE); bassline(12.55, 15, GROOVE)
for b in (8, 9.5, 11): stab([62, 66, 69, 73], b, .3, .3)
both(fx, boom(170, 45, .8, 6), 8, .6); both(fx, boing(43, .5, 7, 8), 8, .3)
for b, m in zip((8.5, 9, 9.5, 10, 10.5, 11), (59, 62, 64, 66, 69, 71)): both(fx, boing(m, .4, 4, 10), b, .26, (b - 9.75) * .35); both(keys, mallet(m + 12), b, .24, (b - 9.75) * .35)
both(fx, sweep(.45, 1800, 300, .4, .85), 11.15, .22); both(fx, boom(210, 38, 1.1, 4.5), 12, .95); both(fx, band(noise(.25), 300, 3500) * np.exp(-tt(.25) * 22), 12, .22); both(fx, glide(38, 74, .24, .6), 12.52, .13); both(fx, sweep(.4, 350, 4200, .4, .4), 12.5, .4)
for b, ms in ((13.5, [59, 62, 66]), (14, [62, 67, 71]), (14.6, [66, 71, 74])): stab(ms, b, .26, .42, 9); both(fx, sweep(.22, 700, 2400, .5, .5), b - .1, .2)
both(fx, glide(43, 91, .56, 1.6), 14.95, .07); both(fx, sweep(.62, 300, 6500, .35, .75, 1.3), 14.9, .5); [drum.add(CL, 15 + i * .125, .07 + .03 * i) for i in range(7)]

# ---- 16 to 24: weight, then waiting
pads.add(pad([40, 47, 52, 59], 2.1, 420, .5, .3), 15.9, .6)
for i, m in enumerate([88, 83, 86, 81]): both(keys, bell(m, 2., .5), 16 + i * .22, .1, (-1) ** i * .5, .8)
for b, g, e, d in ((17, .75, 44, 4.2), (18, .95, 38, 3.2), (19, 1.2, 31, 2.)): both(fx, boom(150, e, 1.6, d, 2.2), b, g, 0, .35); both(fx, np.tanh(2.5 * tone(hz(40 + (b == 17) * 7 + (b == 18) * 3), 1., 14, 2.2, .3)), b, .3); both(fx, band(noise(.4), 350, 2600) * np.exp(-tt(.4) * 14), b, .22 * g); both(fx, boing(38, .6, 5, 4.2), b + .02, .16)
t = tt(.28); fx.add(ends(np.sin(TAU * np.cumsum(70 + 40 * np.sin(TAU * 13 * t)) / R) * t / .28), 18.95 + .1, .16); both(fx, tone(165, .6, 14, 4, .3), 19.5, .4); both(fx, rim(), 19.5, .5); fx.add(sweep(.3, 2600, 260, .4, .6), 19.5, .4); both(fx, boom(160, 42, .7, 6), 20, .8)
for i, b in enumerate((20.5, 21.5, 22.5)): both(keys, tone(hz(50 + i), .5, 8, 5, 1.), b, .42, 0, .5); both(fx, boom(110, 55, .35, 12), b, .35); both(fx, pop(60 + i), b, .16)
for b in list(np.arange(20.5, 22.5, .5)) + list(np.arange(22.5, 23.5, .25)): fx.add(RM, b, .1 + .05 * (b - 20.5) / 3, .4 * (-1) ** int(b * 4))
t = tt(1.42); u = t / 1.42; fx.add(ends((np.sin(TAU * np.cumsum(hz(45 + 7 * u ** 2)) / R) + .5 * np.sin(TAU * np.cumsum(hz(52.05 + 7 * u ** 2)) / R)) * u ** 2 * (1 + .5 * np.sin(TAU * np.cumsum(5 + 9 * u) / R)), .01, .006), 20.9, .12); fx.add(sweep(1.35, 240, 1500, .3, .96, 1.5), 21, .22)

# ---- 24 to 33: follow through, and one becomes many
both(fx, boom(190, 40, 1.2, 4), 24, .9); both(fx, sweep(.6, 700, 5000, .4, .18), 24, .5, -.3); beats(24, 27.2); bassline(24, 27.2, GROOVE)
for i in range(26): m = [62, 66, 69, 74, 76, 78, 81, 78][i % 8]; both(keys, mallet(m + (12 if i > 15 else 0), .5), 24 + i * .125, .16 * (1 - i / 60), np.sin(i * .55) * .8)
for b, p in ((24.55, .8), (25.2, 0), (25.75, -.8), (26.3, .3)): fx.add(sweep(.42, 420, 1500, .5, .5), b - .25, .24, p)
stab([62, 66, 69, 76], 24, .5, .4); fx.add(glide(50, 86, .56, 1.8), 27.2, .07); both(fx, sweep(.58, 500, 3800, .4, .92, 1.5), 27.15, .24); both(fx, pop(67, .2), 28.32, .5)
for k, m in enumerate((62, 64, 66, 69, 71, 74, 76, 78, 81)): b = 28.5 + k * .5; both(keys, mallet(m), b + .32, .34, [.3, -.3, 0, .4, 0, -.5, 0, 0, .6][k]); both(fx, rim(), b + .4, .16 + .02 * k); fx.add(flap(), b + .05, .2); drum.add(K, b + .42, .2 + .05 * k); [both(keys, mallet(m + d, .7), b + .32, .12) for d in ((), (7,), (4, 7), (4, 7, 12))[min(3, k // 2)]]
both(fx, sweep(1., 300, 5200, .35, .95, 1.4), 31, .26); [drum.add(CL, 32 + i * .125, .06 + .022 * i) for i in range(8)]

# ---- 33 to 44: rhythm
beats(33, 41); bassline(33, 41, GROOVE); both(fx, boom(180, 42, .9, 5), 33, .7)
SC = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88]
for b, st, d, p in ((33, 0, 1, 0), (34, 1, 1, -.7), (35, 9, -1, .7), (36, 2, 1, .7), (37, 10, -1, -.7)):
    for i in range(8): both(keys, mallet(SC[(st + d * i) % 12] + (12 if i % 4 == 3 else 0), .6), b + i * .09, .2 * (1 - i * .07), p * (1 - i / 4))
    both(fx, sweep(.35, 900, 3000, .5, .4), b, .13, p); stab([62, 66, 69, 73] if b < 37 else [59, 62, 66, 69], b, .22, .26)
for i in range(16): fx.add(RM, 38 + i * .05, .1, -.9 + i * .12); fx.add(flap(.7), 38 + i * .05, .14, -.9 + i * .12)
for i in range(8): stab([57, 62, 66] if i % 2 else [59, 64, 67], 39.35 + i * .165, .12, .24, 9); drum.add(SH, 39.35 + i * .165, .3, (-1) ** i * .6)
both(fx, sweep(.75, 600, 2600, .6, .5), 39.2, .3); [fx.add(RM, 41.1 + i * .05, .1, .8 - i * .15) for i in range(11)]; both(fx, boom(150, 45, .8, 5), 41.1, .45)
pads.add(pad([50, 57, 64, 66], 1.6, 600, .7, .2, 1.8), 41.2, .7); both(fx, sweep(.95, 220, 1800, .45, .8), 42.2, .34)

# ---- 44 to 60: depth, one landing a beat
beats(44, 52, True, True); bassline(44, 52, GROOVE)
for b, ms, l in ((44, [52, 59, 62, 66, 71], 2.1), (48, [57, 61, 64, 69, 71], 2.1), (52, [50, 57, 62, 66, 69], 2.1), (56, [55, 59, 62, 66, 71], 1.6)): pads.add(pad(ms, l, 1500, .12, .25), b, .85)
for b, m in zip(range(44, 53), (71, 74, 76, 78, 73, 76, 81, 78, 74)): both(keys, bell(m), b, .3, np.sin(b * 1.3) * .4, .5); both(keys, mallet(m - 12), b, .26); fx.add(boing(m - 24, .3, 3, 11), b, .13); [both(keys, mallet(m + 12, .4), b + .25 * q, .06 / q, .5 * (-1) ** q) for q in (1, 2, 3)]
both(fx, sweep(1.2, 180, 1300, .5, .7), 47.6, .42); both(fx, sweep(.8, 1600, 260, .5, .5), 51.6, .3); both(fx, boom(130, 36, 1.6, 2.6), 52.2, .7)
for i, m in enumerate((62, 66, 69, 74, 78)): b = 53 + i; beatkick(b); drum.add(CL, b + .5, .16); [both(keys, bell(m + d), b, .26 / (1 + d / 12), (i - 2) * .35, .5) for d in (0, 12)]; both(keys, mallet(m), b, .3); both(fx, boom(140, 55, .5, 8), b, .4); [drum.add(HH, b + .25 * q, .07, .3) for q in (1, 2, 3)]
bassline(52, 57.2, GROOVE); both(fx, glide(62, 93, .85, .5), 57.3, .04); both(fx, sweep(.95, 500, 3600, .4, .9, 1.4), 57.2, .32); both(fx, boom(120, 38, 2.2, 1.8), 59, .85, 0, .5); both(fx, sweep(.8, 2400, 300, .5, .12), 59, .22)

# ---- 60 to 76: it lives
for b, ms in ((59.2, [43, 50, 59, 62, 66, 69]), (64, [42, 50, 57, 62, 64, 69]), (68, [40, 52, 55, 62, 66, 71]), (72, [45, 52, 57, 62, 64, 69])): pads.add(pad(ms, 2.7, 900 if b < 68 else 1500, .6, .7, .4 if b < 72 else 1.6), b, .95)
for b, m, g in ((60, 78, .8), (61, 81, .8), (61.65, 78, .7), (62.5, 74, .8), (63.5, 76, .8), (64, 78, 1), (65, 81, .9), (65.5, 83, .8), (66.5, 81, .8), (67.5, 78, .7), (68, 83, 1), (69, 86, 1), (69.5, 85, .8), (70, 83, .8), (71, 81, 1), (71.5, 86, 1), (72, 88, 1.1), (73, 85, .9)): both(keys, felt(m, 2.8), b, .3 * g, np.sin(b) * .3, .6); both(keys, felt(m - 12, 2.8), b, .12 * g, 0, .6)
for b in (60.95, 61.35, 61.65, 61.95): both(fx, flap(), b, .5)
b = 62.2
while b < 75.6: many = min(1, max(0, (b - 63.6) / 2.4)) * (1 - .55 * (71 < b < 73.5)); fx.add(flap(.6 + .5 * rng.random()), b, .16 + .06 * many, rng.uniform(-.9, .9) * many + .4 * np.sin(b)); b += .625 - .5 * many + rng.uniform(-.02, .02)
fx.add(np.stack([sweep(3., 300, 900, .8, .5), sweep(3., 340, 1000, .8, .5)], 1), 64, .12)
for b in np.arange(68, 74, 1.): drum.add(kick(120, 45, .4, 9), b, .5); drum.add(SH, b + .5, .22, .3)
for i in range(18): both(keys, mallet(SC[(i * 5) % 12] + 12, .5), 69.6 + i * .11, .09, rng.uniform(-.8, .8), .5)
stab([57, 62, 64, 69], 71.5, .5, .3); both(fx, sweep(.6, 900, 4800, .5, .2), 73.5, .42); both(fx, boom(140, 45, .9, 4), 73.5, .55)
both(fx, sweep(.85, 260, 7000, .35, .97, 1.5), 74.35, .55); fx.add(glide(45, 81, .8, 1.7), 74.35, .07); [drum.add(CL, 74 + i * (.25 if i < 4 else .125) - (0 if i < 4 else -.5), .06 + .018 * i) for i in range(11)]

# ---- 76 to 84: all of it at once
both(fx, boom(200, 36, 2., 2.4, 2.2), 76, 1.1); both(fx, sweep(.7, 6000, 400, .5, .06), 76, .5); beats(76, 84); bassline(76, 84, GROOVE)
for b, ms in ((76, [50, 57, 62, 66, 69, 76]), (80, [47, 54, 62, 66, 69, 74]), (82, [43, 50, 59, 62, 66, 71])): pads.add(pad(ms, 2.05 if b < 80 else 1.05, 2600, .03, .08), b, .8); stab([m + 12 for m in ms[2:]], b, .4, .5, 9)
for i in range(32): both(keys, mallet([74, 78, 81, 86, 83, 81, 78, 76][i % 8] + (12 if i % 16 > 11 else 0), .45), 76 + i * .25, .19, np.sin(i * .9) * .7)
for b, m in ((76, 86), (76.75, 85), (77.5, 81), (78, 83), (79, 81), (79.5, 78), (80, 86), (80.75, 88), (81.5, 90), (82, 88), (82.75, 86), (83.25, 85), (83.5, 90)): both(keys, tone(hz(m - 12), .42, 8, 3, .8, 9000), b, .17, -.2, .4); both(keys, tone(hz(m - 12), .42, 8, 3, .8, 9000, det=.004), b, .17, .2, .4)
for b in range(77, 84): fx.add(sweep(.4, 500, 2100, .5, .5), b - .1, .2, (-1) ** b * .5)
both(fx, clap(), 83.75, .4); both(fx, kick(), 83.98, .7)

# ---- 84 to 100: silence, distance, and the last word
both(fx, sweep(1.15, 1500, 190, .55, .45), 84.25, .36); pads.add(pad([43, 55, 62, 66, 69], 4.3, 750, 1., 1.2), 85, .85)
for b, m in ((86, 74), (86.5, 78), (87, 81)): both(keys, felt(m, 3.), b, .34, 0, .6); both(fx, pop(m - 12), b, .1)
for i in range(8): both(keys, mallet([62, 66, 69, 71, 74, 76, 78, 81][i]), 87.6 + i * .32, .22, -.8 + i * .23, .5)
for i in range(8): both(keys, mallet([74, 78, 81, 83, 86, 88, 90, 93][i], .8), 90.4 + i * .26, .12, -.8 + i * .23, .6)
drum.add(kick(120, 45, .4, 9), 88, .4); drum.add(kick(120, 45, .4, 9), 90, .4); pads.add(pad([45, 57, 61, 64, 69], 1.5, 700, .5, .02, 1.6), 91, .7)
both(fx, sweep(.72, 260, 5600, .4, .97, 1.6), 92.55, .5); fx.add(glide(50, 86, .7, 2.), 92.6, .07)
both(fx, boom(190, 36.7, 3.2, 1.3, 2.), 94, 1.15, 0, .5); pads.add(pad([38, 50, 57, 62, 66, 69, 76], 3.05, 2400, .02, 1.8), 94, 1.); stab([62, 66, 69, 74, 78], 94, .7, .55, 9); both(fx, sweep(.6, 5000, 500, .5, .08), 94, .35)
for i, m in enumerate((38, 45, 50, 54, 57, 62)): b = 94.84 + i * .11; both(fx, boom(hz(m) * 2.4, hz(m), .45, 8), b, .42, -.6 + i * .24); both(keys, mallet(m + 24), b, .26, -.6 + i * .24)
both(fx, rim(), 96, .3, .6); both(keys, bell(86, 2.), 96, .42, .4, .7); both(keys, bell(93, 2.), 96.04, .2, .5, .7); [both(keys, mallet(m, .8), 96.5 + i * .25, .13, -.3 + i * .15, .7) for i, m in enumerate((78, 81, 86, 90))]

# ---- one room, the kick makes space, and a level that suits a phone and a cinema
duck = np.ones(len(bass.x))
for b, g in hits: i = int(b * SPB * R); n = int(.3 * R); e = 1 - .62 * g * np.exp(-tt(.3) * 11); duck[i:i + n] = np.minimum(duck[i:i + n], e[:len(duck[i:i + n])])
t = tt(2.6); ir = np.stack([band(noise(2.6), 220, 6500) for _ in (0, 1)], 1) * (np.exp(-t * 3.1) * np.minimum(1, t / .012))[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); n = 1 << 22; wet = np.fft.irfft(np.fft.rfft(room.x, n, axis=0) * np.fft.rfft(ir, n, axis=0), n, axis=0)[:len(room.x)]
hold = np.ones(len(wet)); a, z = int(23.62 * SPB * R), int(24 * SPB * R); hold[a:z] = np.linspace(1, .12, z - a) ** 2                     # the breath before the launch
mix = drum.x * 1. + bass.x * duck[:, None] * .85 + keys.x * (.35 + .65 * duck)[:, None] * 1.05 + pads.x * (.25 + .75 * duck)[:, None] * .5 + fx.x * .82 + wet * .62 * hold[:, None]
for name, bus in (('drums', drum.x), ('bass', bass.x), ('keys', keys.x), ('pads', pads.x * .5), ('effects', fx.x), ('room', wet * .62)): print(f'{name:8s} rms {20 * np.log10(np.sqrt((bus[:N] ** 2).mean()) + 1e-9):6.1f} dB  peak {20 * np.log10(np.abs(bus[:N]).max()):5.1f}')
mix = band(mix, 26)[:N]; mix = mix + .75 * band(mix, 2600, k=1)                                       # a little daylight on top
fade = np.ones(N); f = int(1.1 * R); fade[-f:] = np.cos(np.linspace(0, np.pi / 2, f)) ** 1.3; mix *= fade[:, None]
def limit(x, ceil=.84, look=.004, rel=.09):
    p = np.abs(x).max(1); w = int(look * R); need = np.minimum(1, ceil / np.maximum(p, 1e-9)); L = np.full(len(need) + 2 * w, 1.); L[w:-w] = need; g = np.lib.stride_tricks.sliding_window_view(L, 2 * w + 1).min(1); out = np.empty_like(g); c = 1.; k = np.exp(-1 / (rel * R)); gl = g.tolist(); o = [0.] * len(gl)
    for i, v in enumerate(gl): c = v if v < c else 1 - (1 - c) * k if 1 - (1 - c) * k < v else v; o[i] = c
    s = np.convolve(np.array(o), np.ones(w) / w, 'same'); return np.clip(x * s[:, None], -ceil, ceil)
gain = float(sys.argv[2]) if len(sys.argv) > 2 else 1.; y = limit(np.tanh(mix * gain * .8) / .8)
with wave.open(OUT, 'wb') as f: f.setnchannels(2); f.setsampwidth(3); f.setframerate(R); q = np.clip(np.round(y * 8388607), -8388608, 8388607).astype('<i4'); f.writeframes(q.view(np.uint8).reshape(-1, 4)[:, :3].tobytes())
print('peak', round(20 * np.log10(np.abs(y).max()), 2))
