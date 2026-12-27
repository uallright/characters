#!/usr/bin/env python3
"""Soft music and small effects for a Puntey story, timed from the story file. No voice.

  sound.py story.json out.wav [--no-download]

The piano and strings are real recordings, fetched once from npm into ./samples (set SAMPLES to change the folder):
Salamander Grand Piano (Alexander Holm, CC BY 3.0) and the cello and violin of tonejs-instruments (CC BY 3.0).
Credit them wherever the film is published. If they can't be fetched, a simple built-in tone is used instead. Effects are synthesised."""
import json, os, re, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
if len(sys.argv) < 3: sys.exit(__doc__)
SR, OFFLINE = 44100, '--no-download' in sys.argv
story = json.load(open(sys.argv[1])); out = sys.argv[2]; scenes = story['scenes']
starts = np.cumsum([0] + [s.get('dur', 3) for s in scenes]).astype(float)
card = isinstance(story.get('endCard'), dict) and story['endCard'].get('text')
T = starts[-1] + (4 if card else 0); PAD = int((T + 6) * SR); rng = np.random.default_rng(7)
MUS, FX = np.zeros((2, PAD)), np.zeros((2, PAD))
tt = lambda d: np.arange(int(d * SR)) / SR
flt = lambda x, f, k: sosfilt(butter(2, f, k, fs=SR, output='sos'), x)
def add(buf, sig, t, pan=0., g=1.):
    i = int(max(0, t) * SR); sig = sig[:max(0, PAD - i)] * g
    buf[0, i:i + len(sig)] += sig * np.sqrt((1 - pan) / 2); buf[1, i:i + len(sig)] += sig * np.sqrt((1 + pan) / 2)
def env(n, a, r): x = np.arange(n) / SR; return np.clip(np.minimum(x / a, (n / SR - x) / r), 0, 1)

# ---------------- instruments
SAMPLES = os.environ.get('SAMPLES', 'samples')
PACK = {'piano': '@audio-samples/piano-velocity6@1.0.5', 'cello': 'tonejs-instrument-cello-mp3@1.1.1', 'violin': 'tonejs-instrument-violin-mp3@1.1.1'}
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def files(name): return [os.path.join(r, f) for r, _, fs in os.walk(os.path.join(SAMPLES, name)) for f in fs if re.match(r'[A-G](#|s|b)?\d(v\d+)?\.(ogg|mp3)$', f)]
def fetch(name):
    if files(name) or OFFLINE: return
    d = os.path.join(SAMPLES, name); os.makedirs(d, exist_ok=True)
    tgz = subprocess.run(['npm', 'pack', PACK[name], '--silent'], capture_output=True, text=True, timeout=180, check=True).stdout.split()[-1]
    subprocess.run(['tar', 'xzf', tgz, '-C', d], check=True); os.remove(tgz)
def bank(name):
    res = {}
    for f in files(name):
        b = os.path.basename(f)
        if name == 'cello' and b in ('F4.mp3', 'E2.mp3', 'As4.mp3'): continue  # out of tune
        m = re.match(r'([A-G])(#|s|b)?(\d)', b); k = 12 * (int(m[3]) + 1) + NOTE[m[1]] + (0 if not m[2] else -1 if m[2] == 'b' else 1)
        x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), np.float32).astype(float)
        x = x[max(0, np.argmax(np.abs(x) > .02 * np.abs(x).max()) - 200):]; res[k] = x / (np.sqrt(np.mean(x[:SR] ** 2)) + 1e-9) * .1
    return res
BANK = {}
for name in PACK:
    try: fetch(name); BANK[name] = bank(name)
    except Exception: BANK[name] = {}
REAL = all(BANK.values())
def raw(name, m, d):
    n = int(d * SR)
    if not REAL:  # built-in tone
        x = tt(d); f = 440 * 2 ** ((m - 69) / 12); s = sum(np.sin(2 * np.pi * f * k * x) / k ** 2 for k in (1, 2, 3)) * .11; return s * np.exp(-x / 1.1) if name == 'piano' else s * .7
    b = BANK[name]; k = min(b, key=lambda q: abs(q - m)); r = 2 ** ((m - k) / 12); y = np.interp(np.arange(int(min(d, len(b[k]) / r / SR) * SR)) * r, np.arange(len(b[k])), b[k])
    if name != 'piano' and len(y) < n:  # hold a string note: loop its steady middle with crossfades
        i, j = int(.3 * len(y)), int(.8 * len(y)); seg = y[i:j]; xf = len(seg) // 2; o = y[:j].copy(); w = np.sin(np.linspace(0, np.pi / 2, xf))
        while len(o) < n: o = np.concatenate([o[:-xf], o[-xf:] * w[::-1] + seg[:xf] * w, seg[xf:]])
        y = o[:n]
    return y
def piano(m, t, d=2.6, v=.4): y = flt(raw('piano', m, d), 1300 + 5000 * v, 'low'); add(MUS, y * env(len(y), .002, .5), t + rng.uniform(0, .012), np.clip((m - 64) / 80, -.5, .5), v)
def strings(ms, t, d, v=.1):
    for i, m in enumerate(ms): y = flt(raw('cello' if m < 57 else 'violin', m, d), 1800, 'low'); add(MUS, y * env(len(y), min(1.2, d / 3), min(1.5, d / 3)), t, (-.45, .45, 0)[i % 3], v)

# ---------------- music: each scene's mood picks its chords, how busy the piano is, and how much string sound there is
WHITE = {'calm', 'happy', 'relieved', 'proud', 'hopeful', 'asleep'}
LIGHT = [[48, 55, 64, 67], [45, 52, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62]]
DARK = [[45, 52, 57, 60], [41, 53, 57, 60], [50, 53, 57, 62], [40, 52, 56, 59]]
TOP = [[76, 74, 72], [72, 76, 79], [77, 76, 72], [74, 71, 74]]
TENSE = {'anxious': 1, 'panic': 1, 'angry': .8, 'worried': .5, 'thinking': .3}
blocks = []
for s, a, b in zip(scenes, starts, starts[1:]):
    mood = s.get('mood', 'neutral'); end = s.get('to', {}).get('mood')
    if end and (end in WHITE) != (mood in WHITE): m = min(b, a + s.get('at', (b - a) * .3) + .3); blocks += [(a, m, mood), (m, b, end)]
    else: blocks.append((a, b, end or mood))
bar_i = 0
for a, b, mood in blocks:
    good = mood in WHITE; tense = TENSE.get(mood, 0); n = max(1, round((b - a) / 3.2)); L = (b - a) / n
    for i in range(n):
        t = a + i * L; ch = (LIGHT if good else DARK)[bar_i % 4]; top = TOP[bar_i % 4]; bar_i += 1
        piano(ch[0], t, L + 1, .3); step = L / (6 if good else 4)
        for j in range(1, 6 if good else 4): piano(ch[(1, 2, 3, 2, 1)[j - 1]], t + j * step, 2, .2)
        if good:
            for j, m in enumerate(top): piano(m, t + (0, 2, 4)[j] * step, 2.6, .34 if j == 0 else .28)
        elif mood != 'panic': piano(top[0] - 7 if tense else top[0] - 12, t + step * 2, 3, .2)
        strings([ch[0], ch[2]] + ([ch[2] + 1] if tense >= .8 else [ch[3]]), t - .2, L + 1, .06 + .07 * tense if not good else .055)
end = starts[-1]
for j, m in enumerate((48, 55, 64, 72)): piano(m, (end if card else max(0, end - 1.6)) + j * .22, 3.5, .26)

# ---------------- effects
def hit(t, f, d, g, pan=0., nz=.5): n = int(d * SR * 7); x = np.arange(n) / SR; add(FX, (np.sin(2 * np.pi * f * x) + nz * flt(rng.standard_normal(n), min(f * 8, 9000), 'low')) * np.exp(-x / d) * g, t, pan)
def ding(t, pan): [hit(t + i * .1, f, .16, .05, pan, 0) for i, f in enumerate((1174, 1568))]
def heart(t, g): hit(t, 52, .07, .4 * g, 0, .1); hit(t + .24, 48, .06, .26 * g, 0, .1)
clock = False; prev = None
for s, a, b in zip(scenes, starts, starts[1:]):
    d = b - a; mood = s.get('to', {}).get('mood') or s.get('mood', 'neutral')
    for it in s.get('bg', []):
        pan = float(np.clip((it.get('x', .5) - .5) * 1.4, -.8, .8)); p = it.get('prop')
        if p == 'door' and it.get('knock'): [hit(a + .4 + i * .22, 150, .035, .3, pan) for i in range(3)]
        if p in ('clock', 'alarm_clock'): [hit(a + .1 + i, 1900 if i % 2 else 2400, .006, .06, pan) for i in range(int(d))]
        if p == 'chat':
            n = len(it.get('lines', []))
            if prev is not None and n > prev: ding(a + .25, pan)
            prev = n
        if p == 'phone':
            for m in it.get('msgs', []) + it.get('notes', []):
                if isinstance(m, dict) and m.get('at', 0) > 0 and not m.get('me'): ding(a + m['at'] * d, pan)
        ty = it.get('type'); ty = [[ty.get('from', 0), ty.get('to', 1), ty.get('text', '')]] if isinstance(ty, dict) else ty if isinstance(ty, list) else []
        for x in ty: [hit(a + d * (x[0] + (x[1] - x[0]) * (j + .5) / len(x[2])), 1900, .005, .07, pan) for j in range(len(x[2]))]
    if s.get('walk') or s.get('run'): st = .3 if s.get('run') else .5; [hit(a + i * st, 95, .03, .13, (-.1, .1)[i % 2]) for i in range(int(d / st))]
    if mood in ('anxious', 'panic'): [heart(a + i * (.75 if mood == 'panic' else 1), .55) for i in range(int(d / (.75 if mood == 'panic' else 1)))]

# ---------------- mix
def verb(x, d, wet): n = int(d * SR); h = flt(rng.standard_normal(n), 5000, 'low') * np.exp(-np.arange(n) / SR / (d / 4)); h /= np.sqrt((h ** 2).sum()); return np.stack([fftconvolve(c, h)[:PAD] * wet for c in x])
N = int(T * SR); mix = (MUS + verb(MUS, 2.4, .3) + (FX + verb(FX, .9, .15)) * .9)[:, :N]; k = min(N, SR); mix[:, -k:] *= np.linspace(1, 0, k) ** 1.4
mix = np.tanh(mix / np.abs(mix).max() * 1.1) * .8
with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print(f'{out}: {T:.1f}s')
print('Credit needed: Piano: Salamander Grand Piano by Alexander Holm. Strings: tonejs-instruments. Both CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), edited.' if REAL else 'Note: the instrument recordings could not be loaded, so a simple built-in tone was used. No music credit needed.')
