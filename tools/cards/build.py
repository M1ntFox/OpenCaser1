# Карточки предметов для кнопки «Поделиться» → images/cards/<код>.jpg
#
#   python -X utf8 tools/cards/build.py            — все
#   python -X utf8 tools/cards/build.py Пепе Псы    — только предметы, в названии которых есть эти слова
#
# Название, цена и редкость берутся из shared/catalog.js, поэтому после изменения цен
# карточки нужно пересобрать. Для предметов, которые можно сплавить в NFT, рядом лежит
# вторая карточка <код>n.jpg — с ценой в PON. Рисует их Chrome или Edge без окна — тем же шрифтом, что в игре.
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
RAR = {'common': ('Обычный', '#97979F'), 'uncommon': ('Необычный', '#4CAF6A'), 'rare': ('Редкий', '#4A8DF0'),
       'epic': ('Эпический', '#A067E0'), 'legendary': ('Легендарный', '#E8A93A'), 'nft': ('NFT', '#2FA8E5')}
STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9z" fill="#FFC53D"/></svg>'
TON = f'<img src="{(ROOT / "images/logos/ton.svg").as_uri()}">'
CSS = """
*{box-sizing:border-box;margin:0}body{width:3200px;display:grid;grid-template-columns:repeat(4,800px);font-family:'Golos Text'}
.c{position:relative;width:800px;height:800px;overflow:hidden;color:#F3F3F4;background:radial-gradient(circle at 50% 39%,color-mix(in srgb,var(--rc) 62%,#121214),#121214 64%);text-align:center}
.c::after{content:'';position:absolute;inset:20px;border:4px solid var(--rc);border-radius:56px}
.logo{position:absolute;left:0;right:0;top:58px;font:700 30px/1 'Golos Text';color:#fff}
.c>img{position:absolute;left:50%;top:318px;width:400px;height:400px;transform:translate(-50%,-50%);object-fit:contain}
.bt{position:absolute;left:60px;right:60px;bottom:62px;height:216px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:14px}
.rar{font:700 26px/1 'Golos Text';padding:9px 18px;border-radius:99px;color:#fff;background:color-mix(in srgb,var(--rc) 78%,#000)}
.bt h1{font-family:'Golos Text';font-weight:800;line-height:1.1;text-wrap:balance}
.pr{display:flex;align-items:center;gap:12px;font:700 44px/1 'Golos Text';white-space:nowrap}.pr svg,.pr img{width:44px;height:44px}
"""


def card(i):
    label, color = RAR[i['rarity']]
    n = len(i['name'])
    size = 52 if n <= 22 else 46 if n <= 30 else 38
    price = f"{i['price']:,}".replace(',', ' ')
    pic = (ROOT / i['pic']).as_uri()
    coin = TON if i['rarity'] == 'nft' else STAR
    return (f'<div class="c" style="--rc:{color}"><div class="logo">Case Battle</div><img src="{pic}"><div class="bt"><div class="rar">{label}</div>'
            f'<h1 style="font-size:{size}px">{html.escape(i["name"])}</h1><div class="pr">{coin}{price}</div></div></div>')


def sheet(job):
    n, items, tmp, exe = job
    rows = (len(items) + COLS - 1) // COLS
    page, shot = tmp / f'{n}.html', tmp / f'{n}.png'
    page.write_text('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@700;800&display=block">'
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
