"""Звуки игры: живые записи из tools/sounds/src → слои → sounds/*.mp3

Записи: Kenney (kenney.nl) и rubberduck (opengameart.org), лицензия CC0 — можно без указания автора.
Запуск:  pip install numpy   (и нужен ffmpeg)
         python tools/sounds/build.py
"""
import os, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'sounds'); SR = 44100
rng = np.random.default_rng(7)


def src(n, rate=1.0, a=0, b=None):
    """Запись целиком или кусок a..b секунд; rate — выше/ниже тоном; тишина в начале срезана, пик = 1."""
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(HERE, 'src', n + '.ogg'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    x = x[int(a * SR):int(b * SR) if b else None]; x = x[np.argmax(np.abs(x) > .04 * np.abs(x).max()):]
    if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    k = min(len(x), 200); x = x.copy(); x[-k:] *= np.linspace(1, 0, k); return x / np.abs(x).max()

def band(x, lo=0, hi=SR / 2):
    X = np.fft.rfft(x, len(x) + 4096); f = np.fft.rfftfreq(len(x) + 4096, 1 / SR)
    g = 1 / np.sqrt(1 + (f / hi) ** 4); g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4) if lo else 1
    return np.fft.irfft(X * g)[:len(x)]

def fade(x, t): n = min(len(x), int(t * SR)); x = x.copy(); x[-n:] *= np.linspace(1, 0, n) ** 2; return x

def room(x, t=.5, wet=.15):
    """Небольшое помещение, чтобы слои звучали вместе."""
    n = int(t * SR); ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 6.9, n)); ir[:int(.008 * SR)] = 0; ir = band(ir, 200, 5000); ir /= np.sqrt((ir ** 2).sum())
    L = len(x) + n; y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L); y *= wet; y[:len(x)] += x; return y

def mix(*layers):
    """Слои (когда, громкость, звук)"""
    y = np.zeros(max(int(t * SR) + len(x) for t, _, x in layers))
    for t, g, x in layers: i = int(t * SR); y[i:i + len(x)] += g * x
    return y

def save(name, x, peak, hp=40):
    x = band(x, hp, 15000); x = np.tanh(1.5 * x / np.abs(x).max()); x *= peak / np.abs(x).max()
    e = np.where(np.abs(x) > .002)[0]; x = fade(x[:e[-1] + 1], .03)
    p = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', p], input=x.astype(np.float32).tobytes(), check=True)
    print(f'{name:10s} {len(x) / SR:5.2f} с  {os.path.getsize(p) // 1024:3d} КБ')

st = lambda n: 2 ** (n / 12)
NOTE = lambda: src('jingles_STEEL00', a=.105)                  # одна нота стального барабана (ре-диез)
def chord(notes, step, hold):                                  # арпеджио из живых нот, последняя звучит дольше
    n = NOTE(); L = [np.interp(np.arange(0, len(n) - 1, st(k)), np.arange(len(n)), n) for k in notes]
    return mix(*[(i * step, .8 + .2 * (i == len(L) - 1), band(x, 120, 5200)) for i, x in enumerate(L)], *[(len(L) * step, .42, band(x, 120, 4200)) for x in L[:hold]])
def coins(n, span, seed=3):                                    # монеты сыплются: разные записи, тон и громкость
    r = np.random.default_rng(seed); A = [src('handleCoins'), src('handleCoins2'), src('chips-stack-1'), src('chips-handle-6')]; out = []
    for i in range(n):
        x = A[r.integers(len(A))]; k = r.uniform(.9, 1.18); out.append((span * (i / n) ** .85 + r.uniform(0, .03), r.uniform(.35, .8) * (1 - .5 * i / n), np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)))
    return band(mix(*out), 300, 9000)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    body = band(src('sfx100v2_wood_04'), 150, 2500)
    for i, (s, r) in enumerate((('sfx100v2_switch_01', 1), ('sfx100v2_switch_02', .95), ('sfx100v2_switch_01', 1.1)), 1):
        save(f'tick{i}', mix((0, .6, band(src(s, r), 300, 6500)), (0, .8, src('sfx100v2_wood_04', 1.15 * r) if i != 2 else body)), .5, 120)
    low = band(src('sfx100v2_wood_hit_01', .8), 40, 900)
    save('thud', room(mix((0, 1, low), (0, .5, src('sfx100v2_wood_hit_02', .85)), (.012, .12, src('metalLatch', .8))), .35, .18), .85)
    save('open', room(mix((0, .75, src('metalLatch')), (.05, .6, src('sfx100v2_metal_hit_01', .9)), (.09, .55, band(src('sfx100v2_wood_hit_02', .9), 40, 1500)), (.1, .28, src('creak3')), (.12, .32, fade(band(src('sfx100v2_air_02', .85), 150, 4500), .5))), .6, .2), .8)
    save('coin', room(mix((0, .8, src('handleCoins')), (.02, .45, src('chips-stack-3'))), .3, .1), .55, 150)
    save('chips', room(mix((0, .8, src('chips-stack-1', .9)), (.07, .7, src('chip-lay-3')), (.12, .6, src('chips-stack-3', .95))), .3, .12), .55, 80)
    for i, s in enumerate(('card-place-1', 'card-place-3', 'card-place-4'), 1):
        save(f'card{i}', room(mix((0, .35, band(src('card-slide-7'), 300, 7000)), (.11, .9, src(s)), (.11, .5, band(src('card-place-1', .9), 60, 1500))), .25, .1), .6, 60)
    save('pop', src('drop_002', .9), .4)
    air = fade(band(src('sfx100v2_air_01', 1.1, b=1.1), 120, 5000), .4)[::-1]
    save('merge', room(mix((0, .8, air * np.linspace(.1, 1, len(air)) ** 1.5), (.02, .3, src('chips-handle-4', .8)), (len(air) / SR - .03, .9, low), (len(air) / SR - .03, .5, src('sfx100v2_metal_hit_01', .75))), .6, .2), .7)
    save('item', room(mix((0, .7, chord([-3, 4], .1, 0)), (0, .25, body), (.1, .3, src('handleCoins2'))), .5, .16), .6)
    save('win', room(mix((0, .85, chord([-8, -4, -1, 4], .095, 2)), (.3, .28, coins(6, .6))), .8, .2), .7)
    save('jackpot', room(mix((0, .55, low), (0, .25, fade(band(src('sfx100v2_air_02', .7), 150, 4000), .6)), (.04, .95, chord([-13, -8, -4, -1, 4, 8], .1, 4)), (.45, .4, coins(18, 1.5))), 1.1, .25), .85)
    save('level', room(mix((0, .9, chord([-6, -1, 3, 6], .12, 3)), (0, .3, body)), .9, .22), .65)
    save('gift', room(mix((0, .55, src('cards-pack-open-1')), (.28, .8, chord([-1, 3, 8], .09, 1))), .6, .18), .6)
    piz = src('jingles_PIZZA11', st(-5)); save('fail', room(mix((0, .55, low), (.05, .9, band(piz, 80, 3000))), .5, .18), .65)
