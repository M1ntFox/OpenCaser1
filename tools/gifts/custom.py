"""Анимация самодельных подарков: своя картинка + движение оригинала Telegram.

  фигурки Дурова — картинка должна стоять ровно как оригинал; поворот головы и моргание берутся
                   у images/case_ton_whale/item4.gif, тело дышит, плащ и хвост развеваются
  кепка, очки    — анимация оригинала, в которую вставлен свой рисунок
  остальное      — объёмное покачивание самой картинки

Новая фигурка: положи PNG в images/case_.../, добавь строку в FIG ниже и "case/item": "custom:имя" в map.json.
Запуск:  pip install pillow rlottie-python numpy opencv-python-headless
         python tools/gifts/custom.py [имя ...]     (без имён — все)
         python tools/gifts/build.py                (обновит shared/anim.js)
"""
import concurrent.futures as F, copy, functools, gzip, json, os, sys, tempfile
import cv2, numpy as np
from PIL import Image, ImageSequence
import build as T

IMG = os.path.join(T.ROOT, 'images') + os.sep
N = 512
gy, gx = np.mgrid[0:N, 0:N].astype(np.float32)
Z = np.zeros((N, N), np.float32)
rgba = lambda im: np.asarray(im.convert('RGBA').resize((N, N), Image.LANCZOS))
png = lambda k: rgba(Image.open(f'{IMG}case_{k}.png'))
f2 = lambda x, y: np.dstack([x, y]).astype(np.float32)


def sm(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def pre(a):
    p = a.astype(np.float32).copy(); p[..., :3] *= p[..., 3:] / 255; return p

def unpre(w):
    al = np.clip(w[..., 3:], 0, 255)
    return np.clip(np.dstack([np.where(al > 1, w[..., :3] / np.maximum(al, 1) * 255, 0), al]), 0, 255).astype(np.float32)

def samp(m, f):
    f = f.astype(np.float32); return cv2.remap(m, gx + f[..., 0], gy + f[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

def warp(a, f):
    f = f.astype(np.float32); return unpre(cv2.remap(pre(a), gx + f[..., 0], gy + f[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT))

def over(a, b):
    x = a[..., 3:] / 255; y = b[..., 3:] / 255 * (1 - x); o = x + y
    return np.dstack([np.where(o > 1e-3, (a[..., :3] * x + b[..., :3] * y) / np.maximum(o, 1e-3), 0), o * 255]).astype(np.float32)

def poly(p, blur=1.2):
    m = np.zeros((N, N), np.uint8); cv2.fillPoly(m, [np.array(p, np.int32)], 255, cv2.LINE_AA)
    return cv2.GaussianBlur(m, (0, 0), blur).astype(np.float32) / 255

def ell(cx, cy, rx, ry, blur):
    m = np.zeros((N, N), np.uint8); cv2.ellipse(m, (cx, cy), (rx, ry), 0, 0, 360, 255, -1, cv2.LINE_AA)
    return cv2.GaussianBlur(m, (0, 0), blur).astype(np.float32) / 255


# ---------- фигурки ----------
JAW = [(60, 236), (112, 236), (122, 258), (137, 269), (160, 274), (205, 274), (280, 267), (335, 251), (370, 234), (388, 214), (400, 205)]
FIG = {  # src — картинка; cape — плащ; tail — длинные волосы; dy — голова выше оригинала; jaw — своя линия подбородка
    'durov-patriot': dict(src='superhero/item5', cape=1),
    'durov-iron-man': dict(src='superhero/item3'),
    'durov-spider-man': dict(src='superhero/item4'),
    'durov-jason': dict(src='gta6/item1', jaw=[(60, 236), (112, 236), (122, 258), (137, 272), (160, 279), (205, 279), (222, 272), (280, 267), (335, 251), (370, 234), (388, 214), (400, 205)]),
    'durov-lucia': dict(src='gta6/item2', dy=-10, tail=1, jaw=[(60, 300), (150, 300), (150, 252), (180, 259), (230, 257), (270, 243), (309, 230), (314, 256), (332, 272), (350, 285), (352, 300), (440, 300), (440, 200)])}
TURN, SHUT = 26, 24  # кадр оригинала с поворотом головы и кадр с закрытыми глазами


@functools.lru_cache(2)
def base(dy):
    """Кадры оригинала и плавное движение головы: откуда в первом кадре взялся каждый пиксель."""
    fs = []
    for i, f in enumerate(ImageSequence.Iterator(Image.open(IMG + 'case_ton_whale/item4.gif'))):
        if i > TURN + 1: break
        a = rgba(f); fs.append(cv2.warpAffine(a, np.float32([[1, 0, 0], [0, 1, dy]]), (N, N), flags=cv2.INTER_CUBIC) if dy else a)
    D = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); D.setFinestScale(0)
    flat = lambda a: cv2.cvtColor((a[..., :3] * (a[..., 3:] / 255.) + np.array([255, 0, 255]) * (1 - a[..., 3:] / 255.)).astype(np.uint8), cv2.COLOR_RGB2GRAY)
    g = [flat(f) for f in fs]; raw = [f2(Z, Z)]
    for t in range(1, len(fs)):
        d = D.calc(g[t], g[t - 1], None); acc = d + samp(raw[-1], d); raw.append(cv2.medianBlur(acc, 5) if t % 3 == 0 else acc)
    B = lambda x, y: np.stack([x ** i * y ** j for i in range(5) for j in range(5 - i)], -1)
    X, Y = (gx - 240) / 160, (gy - 140) / 130; hm = poly([(400, 0), (60, 0)] + [(x, y + dy) for x, y in JAW])
    full = B(np.clip(X, -.95, .95), np.clip(Y, -1, 1)).reshape(N * N, -1); S = [raw[0]]
    for fl in raw[1:]:
        m = samp(hm, fl) > .9; m[::2] = False; m[:, 1::2] = False; A = B(X[m], Y[m]); o = []
        for c in (0, 1):
            b = fl[..., c][m]; w = np.ones(len(b), np.float32)
            for _ in range(5):
                W = A * w[:, None]; s = np.linalg.solve(W.T @ A + 1e-3 * np.eye(A.shape[1]), W.T @ b); w = 1 / np.maximum(1, np.abs(A @ s - b) / 1.2) ** 2
            o.append((full @ s).reshape(N, N))
        S.append(f2(*o))
    return fs, S


def figure(name, ts=range(150)):
    c = FIG[name]; dy0 = c.get('dy', 0); tail = c.get('tail'); cu = png(c['src']).astype(np.float32); fs, S = base(dy0); jaw = c.get('jaw', JAW)
    head = cu.copy(); head[..., 3] *= poly([(440 if tail else 400, 0), (60, 0)] + jaw)
    line = lambda j: np.interp(np.arange(N), [p[0] for p in j], [p[1] for p in j]) + 3
    yy = line(JAW) + dy0
    if tail: yy = line([(150, 252), (180, 259), (230, 257), (270, 243), (310, 230)])
    elif 'jaw' in c: yy = np.maximum(yy, line(jaw))
    body = cu.copy()  # под подбородком продолжаем тело отражением
    for x in range(N):
        y0 = int(yy[x]); body[:y0, x] = 0
        if not tail: body[y0 - 40:y0, x] = cu[y0:y0 + 40, x][::-1]
        elif 237 <= x <= 268: body[y0 - 25:y0 + 3, x] = cu[y0 + 3, x]  # только шея
    L = 165 if tail else 150; body[:, :L, 3] *= gy[:, :L] > (304 if tail else 285)
    if tail: body[:259, 212:236] = 0; body[:264, :180] = 0; body[..., 3] *= 1 - poly([(302, 0), (440, 0), (440, 300), (348, 300), (346, 285), (329, 274), (308, 260), (302, 248)])
    sk = (slice(205, 235), slice(215, 265)); gain = np.median(cu[sk][..., :3], (0, 1)) / np.median(fs[0][sk][..., :3], (0, 1))
    eyes = np.maximum(ell(224, 199 + dy0, 28, 25, 2), ell(122, 204 + dy0, 12, 20, 2))[..., None]
    @functools.lru_cache(None)
    def lids(i):
        g = -S[i].copy()
        for _ in range(12): g = -samp(S[i], g)
        return np.clip(samp(fs[i], g).astype(np.float32)[..., :3] * gain, 0, 255)
    out = []
    for t in ts:
        ph = 2 * np.pi * t / 150; p = TURN * (sm(t, 12, 48) - sm(t, 92, 132)); i = int(p); fl = S[i] * (1 - p + i) + S[i + 1] * (p - i)
        d = min(abs(t - 40), abs(t - 112)); h = head.copy()
        if d < 7:
            h[..., :3] = h[..., :3] * (1 - eyes) + lids(int(round(SHUT - d * 1.9))) * eyes
        if tail:
            q = sm(gx, 325, 420) * sm(gy, 40, 240); h = warp(h, f2(q * 9 * np.sin(4 * ph - gy * .02), q * 5 * np.sin(4 * ph - gx * .02)))
        H = warp(h, fl + f2(Z, Z + 2.4 * np.sin(3 * ph - .5)))
        up = sm(470 - gy, 0, 200); fx, fy = -3 * p / TURN * up, 2.4 * np.sin(3 * ph) * up
        if c.get('cape'):
            q = sm(gx, 355, 470) * sm(gy, 245, 300); fy = fy + q * 13 * np.sin(5 * ph - (gx - 355) * .035) + q * 5 * np.sin(2 * ph); fx = fx + q * 6 * np.sin(5 * ph - (gy - 250) * .03)
        out.append(over(H, warp(body, f2(fx, fy))))
    return out


# ---------- кепка и очки ----------
def lottie(gift):
    with tempfile.TemporaryDirectory() as tmp:
        with gzip.open(T.source(gift, tmp)) as h: return json.load(h)

def layers(j, keep=None, drop=()):
    from rlottie_python import LottieAnimation
    k = copy.deepcopy(j)
    for l in k['layers']:
        if l['ty'] == 4 and ((keep and l['ind'] not in keep) or l['ind'] in drop): l['shapes'] = []
        if keep: l.pop('tt', None); l.pop('td', None)
    with tempfile.TemporaryDirectory() as tmp:
        f = os.path.join(tmp, 'x.tgs')
        with gzip.open(f, 'wb') as h: h.write(json.dumps(k).encode())
        a = LottieAnimation.from_tgs(f); return [np.asarray(a.render_pillow_frame(frame_num=i, width=N, height=N).convert('RGBA')) for i in range(0, 180, 2)]

def follow(ms):
    """Как слой сдвинулся относительно первого кадра (аффинные матрицы)."""
    M = [np.float32([[1, 0, 0], [0, 1, 0]])]; b = [cv2.GaussianBlur(m[..., 3], (0, 0), 2) for m in ms]
    for x in b[1:]:
        w = cv2.findTransformECC(b[0], x, cv2.invertAffineTransform(M[-1]).astype(np.float32), cv2.MOTION_AFFINE, (3, 80, 1e-5), None, 5)[1]
        M.append(cv2.invertAffineTransform(w).astype(np.float32))
    return M

aff = lambda p, M: cv2.warpAffine(p, M, (N, N), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)

def cap():
    j = lottie("Durov's Cap"); body, logo = layers(j, drop=[5]), layers(j, keep=[5]); cu = png('gta6/item4'); hsv = cv2.cvtColor(cu[..., :3], cv2.COLOR_RGB2HSV)
    n, lab, st, _ = cv2.connectedComponentsWithStats(((hsv[..., 1] > 110) & (hsv[..., 2] > 120) & (cu[..., 3] > 200)).astype(np.uint8))
    m = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 60]).astype(np.uint8)
    vi = cu.copy(); vi[..., 3] = cv2.GaussianBlur(cv2.dilate(m, np.ones((5, 5))) * 255, (0, 0), .8); vi = pre(vi)
    return [over(unpre(aff(vi, M)), b.astype(np.float32)) for b, M in zip(body, follow(logo))]

def glasses():
    j = lottie("Durov's Glasses"); cu = png('gta6/item5'); L = [layers(j, keep=[k]) for k in (2, 4)]; main, al, ar, fr = [layers(j, keep=k) for k in ([10], [11], [12], [10, 11, 12])]
    b = lambda a: cv2.GaussianBlur(a[..., 3], (0, 0), 2)
    w = cv2.findTransformECC(b(fr[0]), b(cu), np.float32([[1, 0, 0], [0, 1, 0]]), cv2.MOTION_AFFINE, (3, 200, 1e-6), None, 5)[1]
    tex = unpre(aff(pre(cu), w)); tex[..., 3] = 255; blue, vio, pink = np.float32([40, 120, 225]), np.float32([150, 70, 215]), np.float32([255, 25, 145])
    def tint(a, col):
        f = a.astype(np.float32); lum = f[..., :3].max(2, keepdims=True) / 255; f[..., :3] = np.clip(col * (.72 + .75 * lum) + 255 * np.clip(lum - .55, 0, 1) * .9, 0, 255); return f
    Ms = [follow(l) for l in L]; out = []
    for t in range(90):
        ys, xs = np.where(np.maximum(L[0][t][..., 3], L[1][t][..., 3]) > 127); k, c = np.linalg.lstsq(np.c_[xs, np.ones(len(xs))], ys.astype(np.float32), rcond=None)[0]
        v = np.clip((gy - (k * gx + c)) / 62 + .5, 0, 1)[..., None]; col = np.where(v < .5, blue + (vio - blue) * v * 2, vio + (pink - vio) * (v * 2 - 1))
        o = over(tint(al[t], blue * .6 + vio * .4), tint(ar[t], vio * .35 + pink * .65)); o = over(tint(main[t], col), o)
        g = np.clip(main[t][..., :3].astype(np.float32).max(2, keepdims=True) - 185, 0, 70) * 1.2
        for M, l in zip(Ms, L):
            x = cv2.warpAffine(tex, M[t], (N, N), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
            o = over(np.dstack([np.minimum(x[..., :3] + g, 255), cv2.GaussianBlur(cv2.erode(l[t][..., 3], np.ones((3, 3))), (0, 0), .7)]).astype(np.float32), o)
        out.append(o)
    return out


# ---------- остальное ----------
def rot(a, deg, cx, cy, s=1, dx=0, dy=0):
    M = cv2.getRotationMatrix2D((float(cx), float(cy)), float(deg), s); M[0, 2] += dx; M[1, 2] += dy
    return unpre(cv2.warpAffine(pre(a), M, (N, N), flags=cv2.INTER_CUBIC))

def shine(a, pos, w, k):
    g = np.exp(-((gx * .9 + gy * .42 - pos) / w) ** 2)[..., None] * k; a = a.astype(np.float32).copy(); a[..., :3] = a[..., :3] * (1 - g) + 255 * g; return a

def can(i):
    a = png(f'dornado/item{i}'); ys, xs = np.where(a[..., 3] > 128); y0, y1 = ys.min(), ys.max(); H = y1 - y0; cx, r = (xs.min() + xs.max()) / 2, (xs.max() - xs.min()) / 2
    u = np.clip((gx - cx) / r, -1, 1); e = .96; out = []
    lab = (sm(gy, y0 + H * .085, y0 + H * .12) * (1 - sm(gy, y0 + H * .93, y0 + H * .97)) * (1 - sm(np.abs(u), .84, .95)))[..., None]
    for t in range(90):
        ph = 2 * np.pi * t / 90; s = np.sin(np.arcsin(u) - np.radians(10) * np.sin(ph)); s = np.where(np.abs(s) > e, np.sign(s) * (2 * e - np.abs(s)), s)
        f = a * (1 - lab) + warp(a, f2((cx + r * s - gx) * (np.abs(gx - cx) < r), Z)) * lab; f[..., 3] = a[..., 3]
        out.append(rot(shine(f, 60 + 11 * t, 22, .4) if t < 70 else f, 4 * np.sin(ph), cx, y1, .96, 0, -5 * abs(np.sin(ph))))
    return out

def shirt():
    a = png('gta6/item3'); u = (gx - 256) / 200; arm = sm(np.abs(u), .62, .8) * sm(gy, 150, 420); out = []
    for t in range(90):
        ph = 2 * np.pi * t / 90; s = np.sin(ph)
        f = warp(a, f2(-20 * s * np.clip(1 - u * u, 0, 1) + 10 * np.sin(ph - .9) * arm, 5 * np.sin(2 * ph) * sm(gy, 60, 460) + 6 * s * u)); out.append(rot(f, 3 * np.sin(ph - .3), 256, 60, .95, 6 * s))
    return out

def case():
    a = png('romance/item11'); out = []
    for t in range(90):
        k = np.clip((t - 12) / 22, 0, 1); j = np.sin(np.pi * k); sq = .05 * j - .07 * np.exp(-((t - 9) / 4) ** 2) - .07 * np.exp(-((t - 37) / 4) ** 2)
        f = shine(a, 60 + 27 * (t - 48), 24, .45) if 48 < t < 74 else a
        f = rot(f, 6 * np.sin(2 * np.pi * k) * j, 256, 330, .88, 0, 12 - 34 * j); out.append(warp(f, f2((gx - 256) * (1 / (1 - sq * .7) - 1), (gy - 412) * (1 / (1 + sq) - 1))))
    return out

def bear():
    a = png('standart/item4'); X, Y = gx - 256, gy - 250; w = (1 - sm(gy, 212, 268)) * sm(gx, 100, 150); out = []
    for t in range(120):
        ph = 2 * np.pi * t / 120; th = np.radians(5 * np.sin(ph)); c, s = np.cos(th), np.sin(th); f = a; b = max(0, 1 - min(abs(t - 40), abs(t - 88)) / 5)
        if b:
            q = Z.copy(); h = 17 - 13 * b  # веко: глаз сжимается по высоте, мех вокруг растягивается
            for ex, ey in ((232, 182), (324, 193)):
                v = np.abs(gy - ey); src = np.where(v < h, v * 17 / h, np.where(v < 23, 17 + (v - h) * 6 / (23 - h), v)); q += np.sign(gy - ey) * (src - v) * (1 - sm(np.abs(gx - ex), 18, 23))
            f = warp(a, f2(Z, q))
        fx = (c * X + s * Y - X) * w - 7 * np.sin(ph) * w * np.clip(1 - (X / 130) ** 2 - ((gy - 150) / 110) ** 2, 0, 1)
        out.append(rot(warp(f, f2(fx, (-s * X + c * Y - Y) * w + 3 * np.sin(2 * ph) * sm(470 - gy, 0, 220))), 0, 256, 256, .97))
    return out


ALL = {**{n: functools.partial(figure, n) for n in FIG}, 'gta-cap': cap, 'gta-glasses': glasses, 'gta-shirt': shirt, 'briefcase': case, 'bear-rambo': bear,
       **{'dornado-' + n: functools.partial(can, i) for i, n in enumerate(('storm', 'bubble', 'mango', 'skill', 'apple'), 1)}}

def job(n):
    cv2.setNumThreads(2); fs = [Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)) for a in ALL[n]()]; out = lambda e: os.path.join(T.OUT, f'{n}.{e}')
    for ext, size, idx, d, kw in (('avif', 320, range(len(fs)), 33, dict(quality=50, speed=7, max_threads=2)),
                                  ('webp', 256, [int(i * 1.5) for i in range(len(fs) * 2 // 3)], 50, dict(quality=55, alpha_quality=40, method=3))):
        g = [fs[i].resize((size, size), Image.LANCZOS) for i in idx]
        g[0].save(out(ext) + '.tmp', format=ext.upper(), save_all=True, append_images=g[1:], duration=d, loop=0, **kw); os.replace(out(ext) + '.tmp', out(ext))
    fs[0].resize((256, 256), Image.LANCZOS).save(out('s.webp'), quality=82)
    return n, len(fs), os.path.getsize(out('avif')) // 1024, os.path.getsize(out('webp')) // 1024

if __name__ == '__main__':
    with F.ProcessPoolExecutor(min(5, max(1, (os.cpu_count() or 2) // 2))) as p:
        for r in p.map(job, sys.argv[1:] or list(ALL)): print('%s: %d кадров, avif %d КБ, webp %d КБ' % r, flush=True)
