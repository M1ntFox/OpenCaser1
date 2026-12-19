"""Анимированные подарки: Telegram-анимация (TGS) -> images/anim/*.avif, *.webp, *.s.webp + shared/anim.js

Что во что превращать — tools/gifts/map.json:  "case/item": "Gift|Model"
  "pepe/item5": "Plush Pepe|Midas Pepe"   модель NFT-подарка
  "romance/item3": "Witch Hat"            обычный (не улучшенный) подарок
  "bomj/item4": "#5168103777563050263"    простой подарок по id
  "my/item1": "file:stickers/cat.tgs|my-cat"  свой стикер .tgs или .gif (путь от папки проекта) и имя латиницей
  "gta6/item1": "custom:durov-jason"      самодельный, его собирает custom.py
Названия моделей — на t.me/nft/... или в https://api.changes.tg/models/<Gift>

Запуск:  pip install pillow rlottie-python
         python tools/gifts/build.py        (готовые файлы не пересобирает)
Анимации берутся из api.changes.tg; автор сервиса просит указать @GiftChanges в приложении.
"""
import concurrent.futures as F, io, json, os, re, tempfile, time, urllib.parse, urllib.request
from PIL import Image, ImageSequence

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'images', 'anim')
API = 'https://api.changes.tg'
q = lambda s: urllib.parse.quote(s, safe='')


def slug(v):
    if v.startswith('file:'): v = v.partition('|')[2] or os.path.splitext(os.path.basename(v))[0]
    if v.startswith('custom:'): return v[7:]
    names = {'#5170690322832818290': 'ring', '#5170521118301225164': 'diamond', '#5168103777563050263': 'rose', '#5170145012310081615': 'heart'}
    if v in names: return names[v]
    v = v.lower().replace("'", '').replace('’', '').replace('é', 'e')
    return re.sub(r'[^a-z0-9]+', '-', v).strip('-')


def source(v, tmp):
    """Путь к .tgs/.gif: свой файл или скачанный."""
    if v.startswith('file:'): return os.path.join(ROOT, v[5:].partition('|')[0])
    g, _, m = v.partition('|')
    url = f'{API}/model/{q(g)}/{q(m)}.tgs' if m else f'{API}/original/{q(g.lstrip("#"))}.tgs'
    for t in range(3):
        try:
            d = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=15).read()
            break
        except Exception:
            if t == 2: raise
            time.sleep(1)
    f = os.path.join(tmp, slug(v) + '.tgs')
    with open(f, 'wb') as h: h.write(d)
    return f


def frames(src, size, fps):
    if src.lower().endswith('.gif'):
        fs, ds = [], []
        for f in ImageSequence.Iterator(Image.open(src)):
            ds.append(f.info.get('duration', 40) or 40); fs.append(f.convert('RGBA'))
        d = sum(ds) / len(ds); step = max(1, round(1000 / fps / d))
        return [f.resize((size, size), Image.LANCZOS) for f in fs[::step]], round(d * step)
    from rlottie_python import LottieAnimation
    a = LottieAnimation.from_tgs(src)
    n, fr = a.lottie_animation_get_totalframe(), a.lottie_animation_get_framerate()
    step = max(1, round(fr / fps))
    # rlottie отдаёт цвет, уже умноженный на прозрачность («RGBa»): без перевода свечение выходит грязным
    return [Image.frombytes('RGBa', (512, 512), a.render_pillow_frame(frame_num=i, width=512, height=512).convert('RGBA').tobytes())
            .resize((size, size), Image.LANCZOS).convert('RGBA') for i in range(0, n, step)], round(1000 * step / fr)


def job(v):
    n = slug(v); out = lambda e: os.path.join(OUT, f'{n}.{e}')
    if all(os.path.exists(out(e)) for e in ('avif', 'webp', 's.webp')): return n, None
    if v.startswith('custom:'): return n, 'сначала запусти custom.py ' + n
    try:
        with tempfile.TemporaryDirectory() as tmp:
            src = source(v, tmp)
            for ext, size, fps, kw in (('avif', 320, 30, dict(quality=50, speed=7, max_threads=2)),
                                       ('webp', 256, 20, dict(quality=55, alpha_quality=40, method=3))):
                if os.path.exists(out(ext)): continue
                fs, d = frames(src, size, fps)
                fs[0].save(out(ext) + '.tmp', format=ext.upper(), save_all=True, append_images=fs[1:], duration=d, loop=0, **kw)
                os.replace(out(ext) + '.tmp', out(ext))
        im = Image.open(out('avif')); im.seek(0)
        im.convert('RGBA').resize((256, 256), Image.LANCZOS).save(out('s.webp'), quality=82)
        return n, None
    except Exception as e:
        return n, repr(e)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    with io.open(os.path.join(HERE, 'map.json'), encoding='utf8') as h: mp = json.load(h)
    vals = sorted(set(mp.values())); bad = {}
    with F.ProcessPoolExecutor(min(7, max(1, (os.cpu_count() or 2) // 2))) as p:
        for n, e in p.map(job, vals):
            if e: bad[n] = e; print('✖', n, e)
    icons = {}
    for k, v in mp.items():
        if slug(v) in bad: continue
        c, i = k.rsplit('/', 1)
        e = next((e for e in ('gif', 'png', 'webp') if os.path.exists(os.path.join(ROOT, 'images', 'case_' + c, f'{i}.{e}'))), 'png')
        icons[f'./images/case_{c}/{i}.{e}'] = slug(v)
    with io.open(os.path.join(ROOT, 'shared', 'anim.js'), 'w', encoding='utf8', newline='\n') as h:
        h.write('// Создано tools/gifts/build.py: картинка предмета → анимация в images/anim (.avif, .webp; .s.webp — стоп-кадр)\n')
        h.write('window.ITEM_ANIM = ' + json.dumps(icons, indent=1, sort_keys=True) + ';\n')
    print(f'Готово: {len(icons)} картинок, {len(vals) - len(bad)} анимаций, ошибок {len(bad)}')
