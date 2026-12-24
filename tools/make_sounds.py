"""Makes the sounds that are computed instead of recorded: the safe, bullets on metal, and a bursting tire.

Run from the project folder:  python3 tools/make_sounds.py      (needs ffmpeg and numpy)
Metal rings at many unrelated pitches at once; each sound is a sum of such fading tones over filtered noise.
Volumes are set in dist/audio.js. The recorded sounds are made by tools/pack_sounds.py.
"""
import pathlib, subprocess, sys
import numpy as np

OUT = pathlib.Path(__file__).resolve().parent.parent / 'dist/assets/sounds'
R = 44100
rng = np.random.default_rng(5)

def blank(s): return np.zeros(int(s * R))
def t(s): return np.arange(int(s * R)) / R
def add(x, y, at, k=1.0):
    i = int(at * R); n = min(len(y), len(x) - i)
    if n > 0: x[i:i + n] += y[:n] * k
    return x
def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / R); s = np.fft.rfft(x)
    return np.fft.irfft(s / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / hi) ** 6), len(x))
def noise(s, lo, hi, fade): return band(rng.standard_normal(int(s * R)), lo, hi) * np.exp(-t(s) / fade)
def ring(s, tones, fade, bend=0):
    x = t(s); y = np.zeros_like(x)
    for f in tones:
        life = fade * (tones[0] / f) ** .6 * rng.uniform(.7, 1.2)
        y += np.sin(2 * np.pi * f * x * (1 + bend * np.exp(-x * 60)) + rng.uniform(0, 6)) * np.exp(-x / life) / len(tones) ** .5 * rng.uniform(.5, 1)
    return y
def mix(*L):
    x = np.zeros(max(map(len, L)))
    for y in L: x[:len(y)] += y
    return x
def modes(base, n): return [base * k * rng.uniform(.97, 1.03) for k in (1, 1.52, 2.14, 2.76, 3.41, 4.33, 5.37, 6.79, 8.2, 9.9)[:n]]
def room(x, s=.5, wet=.25):
    h = rng.standard_normal(int(s * R)) * np.exp(-t(s) / (s / 5)); h = band(h, 150, 5000); h /= np.sqrt((h ** 2).sum())
    n = len(x) + len(h); return x + wet * np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n)[:len(x)]

def wheel():  # the handle spins: ratchet clicks, quick at first and then slower, over a whirr
    x = blank(1.35); at = .02; gap = .034
    while at < 1.05:
        k = .55 + .45 * rng.random(); add(x, mix(noise(.03, 1800, 9000, .004) * .9, ring(.09, modes(1500 * rng.uniform(.95, 1.05), 5), .018)), at, k); at += gap; gap *= 1.05
    s = t(1.35); return room(x + band(rng.standard_normal(len(x)), 250, 900) * np.clip(s * 9, 0, 1) * np.exp(-s * 2.2) * .22, .3, .2)
def bolt():  # the bolts slide back: a scrape, then two heavy knocks
    x = blank(1.5); s = t(.22); add(x, band(rng.standard_normal(len(s)), 500, 3200) * np.sin(np.pi * s / .22) * .35, 0)
    for at, k in ((.20, 1), (.31, .7)): add(x, mix(ring(1.1, modes(118, 9), .22, .25), noise(.12, 60, 1400, .025) * 1.2), at, k)
    return room(x, .9, .35)
def swing():  # a heavy hinge: a low groan that wavers, with some grit in it
    n = 2.1; s = t(n); f = 74 + 26 * np.sin(2 * np.pi * .42 * s + .5) + 5 * np.sin(2 * np.pi * 5.3 * s); p = 2 * np.pi * np.cumsum(f) / R
    y = sum(np.sin(p * k + k) / k ** .8 for k in range(1, 15)); y = band(np.tanh(y * 1.6), 120, 2300); grip = .55 + .45 * np.sin(2 * np.pi * (3.1 * s + .6 * np.sin(4 * s)))
    env = np.clip(s / .25, 0, 1) * np.clip((n - s) / .7, 0, 1); return room((y * grip * .5 + band(rng.standard_normal(len(s)), 90, 380) * .8) * env, .8, .35)
def shut():  # the door falls shut: a deep boom with a long ring
    x = blank(2.0); s = t(1.2); add(x, np.sin(2 * np.pi * (46 * s + 9 * (1 - np.exp(-s * 18)) / 18 * 6)) * np.exp(-s / .16) * 1.6, 0); add(x, noise(.25, 50, 1100, .04) * 1.4, 0); add(x, ring(1.8, modes(131, 10), .42), .004, .8); return room(x, 1.1, .4)
def clank(base):  # a bullet goes through sheet metal: a short tick and a tinny ring
    def f(): x = blank(.42); add(x, noise(.05, 1500, 12000, .006) * 1.6, 0); add(x, ring(.4, modes(base, 9), .055, .04), .001, .9); add(x, noise(.08, 120, 700, .018), 0, .8); return room(x, .2, .12)
    return f
def tire():  # a bang, and then the air runs out
    x = blank(1.7); add(x, noise(.2, 60, 5200, .022) * 2.4, 0); s = t(.3); add(x, np.sin(2 * np.pi * (70 * s + 3.5 * (1 - np.exp(-s * 30)))) * np.exp(-s / .05) * 1.4, 0)
    s = t(1.6); add(x, band(rng.standard_normal(len(s)), 2600, 9500) * np.exp(-s / .42) * np.clip(s / .03, 0, 1) * (.8 + .2 * np.sin(2 * np.pi * 23 * s)) * .42, .03); return x

# Loops: noise made in the frequency domain fits onto its own beginning. The game plays them from .2 s on and needs half a second more than the loop.
def ripple(n, lo, hi, tilt=0):
    f = np.fft.rfftfreq(int(n * R), 1 / R); a = np.where((f > lo) & (f < hi), np.maximum(f, 1) ** tilt, 0); return np.fft.irfft(a * np.exp(2j * np.pi * rng.random(len(f))), int(n * R))
def around(x): x = x / np.abs(x).max() * .8; return np.concatenate([x, x[:int(.5 * R)]])
def fire():  # a low roar that breathes, and wood that cracks
    n = 10; one = lambda x: x / x.std(); x = one(ripple(n, 40, 480, -.8)) * (1 + .35 * one(ripple(n, .1, 1.5))) + one(ripple(n, 500, 5000, -.6)) * .22; N = len(x)
    for _ in range(150):
        c = noise(.05, 900, 9000, rng.uniform(.0015, .008)); i = np.arange(len(c)) + rng.integers(N); np.add.at(x, i % N, c / np.abs(c).max() * rng.uniform(.6, 1) ** 3 * 7)
    return around(np.tanh(x / 5))
def water():  # a jet from a hose: a hiss, with splashing below it
    one = lambda x: x / x.std(); return around(one(ripple(6, 900, 9000, -.5)) * (1 + .1 * one(ripple(6, 2, 14))) + one(ripple(6, 160, 900, -.4)) * .55)
LOOPS = ('fire', 'water')

SOUNDS = {'fire': fire, 'water': water, 'safeWheel': wheel, 'safeBolt': bolt, 'safeSwing': swing, 'safeShut': shut, 'clank1': clank(890), 'clank2': clank(1130), 'clank3': clank(720), 'tire': tire}
for name in sys.argv[1:] or SOUNDS:
    x = SOUNDS[name]()
    if name not in LOOPS: x[-int(.03 * R):] *= np.linspace(1, 0, int(.03 * R))
    x = (x / np.abs(x).max() * .89 * 32767).astype('<i2')
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '96k', str(OUT / (name + '.mp3'))], input=x.tobytes(), check=True)
    print(name, round(len(x) / R, 2), 's')
