# Карточки предметов для кнопки «Поделиться» → images/cards/<код>.jpg
#
#   python -X utf8 tools/cards/build.py            — все
#   python -X utf8 tools/cards/build.py Пепе Псы    — только предметы, в названии которых есть эти слова
#
# Название, цена и редкость берутся из shared/catalog.js, поэтому после изменения цен
# карточки нужно пересобрать. Для предметов, которые можно сплавить в NFT, рядом лежит
# вторая карточка <код>n.jpg — с ценой в PON. Рисует их Chrome или Edge без окна — теми же шрифтами, что в игре.
# Нужны node и Pillow.
import html
import json
import os
import pathlib
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'images' / 'cards'
SIZE, COLS = 800, 4          # карточка 800×800, на листе 4×4
BROWSERS = [r'C:\Program Files\Google\Chrome\Application\chrome.exe',
            r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe']

DUMP = """
const c = require('./shared/catalog.js'); globalThis.window = {}; require('./shared/anim.js');
const seen = new Set(), out = [];
for (const [k, v] of Object.entries(c.casesData)) for (const i of v.pool) {
  if (seen.has(i.name)) continue; seen.add(i.name);
  const a = window.ITEM_ANIM[i.icon];
  out.push({ code: c.itemCode(i.name), name: i.name, price: i.price, rarity: i.rarity, pic: a ? `images/anim/${a}.s.webp` : i.icon.replace('./', '') });
  // цена NFT — та же формула, что nftPriceFor в api/_lib/game.js
  if (i.price >= c.LIMITS.FUSE_MIN_PRICE) out.push({ ...out[out.length - 1], code: c.itemCode(i.name) + 'n', rarity: 'nft', price: Math.max(1, Math.round(i.price / c.LIMITS.NFT_STAR_DIVISOR)) });
}
console.log(JSON.stringify(out));
"""
RAR = {'common': ('Обычный', '#A9B1C3', '#6C7690', '#4A5270'), 'uncommon': ('Необычный', '#3FBF6A', '#2FA35A', '#176B38'),
       'rare': ('Редкий', '#3D8BFF', '#2F6BF2', '#1A3FB8'), 'epic': ('Эпический', '#B05CFF', '#9A45EE', '#5B1FA8'),
       'legendary': ('Легендарный', '#FFB020', '#FFA61A', '#D9520B'), 'nft': ('NFT', '', '#16B8C9', '#3B1C8C')}
STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9z" fill="#FFD23F" stroke="#0D0E1A" stroke-width="2" stroke-linejoin="round"/></svg>'
TON = f'<img src="{(ROOT / "images/logos/ton.svg").as_uri()}">'
CSS = """
*{box-sizing:border-box;margin:0}body{width:3200px;display:grid;grid-template-columns:repeat(4,800px);font-family:'Golos Text'}
.c{position:relative;width:800px;height:800px;overflow:hidden;color:#fff;background:radial-gradient(circle at 50% 42%,var(--a),var(--b) 78%);text-align:center}
.c::before{content:'';position:absolute;left:50%;top:42%;width:1500px;height:1500px;margin:-750px;background:repeating-conic-gradient(rgba(255,255,255,.17) 0 9deg,transparent 9deg 18deg)}
.gl{position:absolute;left:50%;top:42%;width:560px;height:560px;margin:-280px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.85),rgba(255,255,255,.25) 45%,transparent 70%)}
.logo{position:absolute;left:34px;top:30px;font:34px/1 'Dela Gothic One';background:#0D0E1A;border-radius:18px;padding:14px 20px 15px}
.logo b{color:#FFD23F;font-weight:400}
.rar{position:absolute;right:34px;top:32px;background:#fff;color:#0D0E1A;border:5px solid #0D0E1A;border-radius:18px;padding:8px 20px 10px;font:800 30px/1 'Golos Text'}
.c>img{position:absolute;left:50%;top:336px;width:430px;height:430px;transform:translate(-50%,-50%);object-fit:contain;filter:drop-shadow(0 16px 0 rgba(13,14,26,.28))}
.bt{position:absolute;left:34px;right:34px;bottom:34px;height:196px;background:#fff;color:#0D0E1A;border:6px solid #0D0E1A;border-radius:36px;box-shadow:0 10px 0 #0D0E1A;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:0 24px}
.bt h1{font-family:'Dela Gothic One';font-weight:400;line-height:1.08;text-wrap:balance}
.pr{display:flex;align-items:center;gap:12px;font:50px/1 'Dela Gothic One';white-space:nowrap}.pr svg,.pr img{width:56px;height:56px}
"""


def card(i):
    label, _, a, b = RAR[i['rarity']]
    n = len(i['name'])
    size = 50 if n <= 18 else 42 if n <= 24 else 35 if n <= 44 else 31
    price = f"{i['price']:,}".replace(',', ' ')
    pic = (ROOT / i['pic']).as_uri()
    coin = TON if i['rarity'] == 'nft' else STAR
    return (f'<div class="c" style="--a:{a};--b:{b}"><div class="gl"></div><img src="{pic}">'
            f'<div class="logo">CASE <b>BATTLE</b></div><div class="rar">{label}</div>'
            f'<div class="bt"><h1 style="font-size:{size}px">{html.escape(i["name"])}</h1><div class="pr">{coin}{price}</div></div></div>')


def sheet(job):
    n, items, tmp, exe = job
    rows = (len(items) + COLS - 1) // COLS
    page, shot = tmp / f'{n}.html', tmp / f'{n}.png'
    page.write_text('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Golos+Text:wght@800&display=block">'
                    f'<style>{CSS}</style><body>' + ''.join(map(card, items)), 'utf8')
    subprocess.run([exe, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=1',
                    f'--user-data-dir={tmp / f"p{n}"}', f'--window-size={SIZE * COLS},{SIZE * rows}', '--virtual-time-budget=8000',
                    f'--screenshot={shot}', page.as_uri()], check=True, capture_output=True, timeout=100)
    im = Image.open(shot).convert('RGB')
    for k, i in enumerate(items):
        x, y = k % COLS * SIZE, k // COLS * SIZE
        im.crop((x, y, x + SIZE, y + SIZE)).save(OUT / f"{i['code']}.jpg", quality=74, optimize=True, progressive=True)
    return len(items)


def main():
    exe = next(b for b in BROWSERS if os.path.exists(b))
    data = subprocess.run(['node', '-e', DUMP], cwd=ROOT, capture_output=True, check=True).stdout.decode('utf8')
    items = [i for i in json.loads(data) if len(sys.argv) < 2 or any(w.lower() in i['name'].lower() for w in sys.argv[1:])]
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
        step = COLS * COLS
        jobs = [(n, items[k:k + step], pathlib.Path(t), exe) for n, k in enumerate(range(0, len(items), step))]
        with ThreadPoolExecutor(3) as ex:
            done = sum(ex.map(sheet, jobs))
    total = sum(p.stat().st_size for p in OUT.glob('*.jpg'))
    print(f'готово {done}, в папке {total / 1e6:.1f} МБ')


main()
