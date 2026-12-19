"""Фоновая музыка: трек → бесшовная петля для игры.

  python tools/sounds/bgm.py <файл> <имя> [длина петли в секундах]   → tools/sounds/bgm/<имя>.mp3 (выбор в DEV-панели локальной игры)
  python tools/sounds/bgm.py --use <имя>                             → sounds/bgm.mp3; длину, которую он напечатает, вписать в BGM в index.html

Файл хранит петлю с запасом 0,25 с по краям (повтор её же начала и конца), поэтому тишина,
которую mp3 добавляет в начало, не слышна: игра крутит отрезок 0,25 … 0,25 + длина.
"""
import json, os, shutil, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); DIR = os.path.join(HERE, 'bgm'); LIST = os.path.join(DIR, 'list.json'); SR = 44100; PAD = SR // 4
lst = json.load(open(LIST, encoding='utf8')) if os.path.exists(LIST) else {}

if sys.argv[1] == '--use':
    shutil.copy(os.path.join(DIR, sys.argv[2] + '.mp3'), os.path.join(HERE, '..', '..', 'sounds', 'bgm.mp3')); print('len:', lst[sys.argv[2]]); sys.exit()

path, name = sys.argv[1:3]
run = lambda *a, **k: subprocess.run(['ffmpeg', '-hide_banner', *a], capture_output=True, **k)
x = np.frombuffer(run('-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-').stdout, np.float32).astype(float)
L = min(len(x), round(float(sys.argv[3]) * SR)) if len(sys.argv) > 3 else len(x)
y = x[:L].copy(); tail = x[L:][:L]; y[:len(tail)] += tail                        # хвост последней ноты ложится на начало
k = int(.006 * SR); w = np.linspace(0, 1, k); y[:k] *= w; y[-k:] *= w[::-1]      # чтобы стык не щёлкал
X = np.fft.rfft(y); f = np.fft.rfftfreq(L, 1 / SR); y = np.fft.irfft(X / np.sqrt(1 + (f / 9000) ** 4) * (f > 35), L)  # мягче верх: это фон
loud = float([l for l in run('-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'ebur128', '-f', 'null', '-', input=y.astype(np.float32).tobytes()).stderr.decode(errors='ignore').splitlines() if 'I:' in l][-1].split()[1])
y *= 10 ** ((-20 - loud) / 20); y = np.where(np.abs(y) > .8, np.sign(y) * (.8 + .2 * np.tanh((np.abs(y) - .8) / .2)), y)
z = np.r_[y[-PAD:], y, y[:PAD]]
run('-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(DIR, name + '.mp3'), input=z.astype(np.float32).tobytes(), check=True)
lst[name] = round(L / SR, 4); json.dump(lst, open(LIST, 'w', encoding='utf8'), indent=1)
print(name, lst[name], 'с,', os.path.getsize(os.path.join(DIR, name + '.mp3')) // 1024, 'КБ, было', loud, 'LUFS')
