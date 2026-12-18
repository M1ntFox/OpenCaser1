#!/usr/bin/env node
// Сборка музыкальных наборов из папки music_kits/.
//
//   node tools/music-build.mjs
//
// Положите в music_kits/ любые аудиофайлы (mp3, wav, flac, m4a, ogg…).
// Имя файла «Исполнитель - Название.mp3» станет подписью набора.
// Обложка: картинка с тем же именем (jpg/png/webp) или встроенная в файл.
//
// Что получается:
//   music/<id>.mp3, music/<id>.jpg — то, что отдаёт сайт
//   music/peaks.json               — волна трека для выбора отрезка
//   shared/catalog.js              — блок MUSIC_KITS (цены, длина, отрезок по умолчанию)
//   music_kits/kits.json           — список наборов: здесь можно править название,
//                                    исполнителя, жанр, цену, цвет и порядок в магазине,
//                                    потом запустить сборку ещё раз.
// Нужен ffmpeg в PATH.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] || path.join(ROOT, 'music_kits'));
const OUT = path.join(ROOT, 'music');
const CATALOG = path.join(ROOT, 'shared', 'catalog.js');
const LIST = path.join(SRC, 'kits.json');

const AUDIO = /\.(mp3|wav|flac|m4a|aac|ogg|oga|opus|webm|wma|aiff?)$/i;
const IMAGE = /\.(jpe?g|png|webp)$/i;
const CLIP_MAX = 30;
const PEAKS = 160;
const PRICES = [0, 50000, 100000, 150000, 200000, 300000, 400000, 500000, 700000, 1000000,
  1500000, 2000000, 2500000, 3000000, 4000000, 5000000, 6000000, 8000000, 10000000, 15000000];
// жанры из тегов файла → подпись в игре
const GENRES = { rusrap: 'Рэп', rap: 'Рэп', hiphop: 'Хип-хоп', 'hip-hop': 'Хип-хоп', trap: 'Трэп', phonk: 'Фонк', ruspop: 'Поп', pop: 'Поп',
  rock: 'Рок', rusrock: 'Рок', metal: 'Метал', epicmetal: 'Метал', powermetal: 'Метал', electronic: 'Электроника', dance: 'Дэнс', house: 'Хаус', techno: 'Техно' };
const genreOf = g => { const k = String(g || '').toLowerCase().replace(/[\s_]/g, ''); return GENRES[k] || (g ? String(g).trim() : 'Трек'); };
const COLORS = ['#ff4f9a', '#ffd23f', '#19c3e6', '#8a4dff', '#22b35e', '#ff6b2c', '#e4232b', '#2440f0'];

const run = (cmd, args) => execFileSync(cmd, args, { maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });
const probe = file => JSON.parse(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:format_tags=title,artist,genre:stream=codec_type', '-of', 'json', file]).toString());
const r1 = x => Math.round(x * 10) / 10;

const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
function slug(s) {
  const t = String(s).toLowerCase().split('').map(c => TR[c] ?? c).join('')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return (t || 'track').slice(0, 40).replace(/-+$/, '');
}
function guessMeta(file, tags) {
  const base = path.basename(file, path.extname(file)).replace(/_/g, ' ').trim();
  const m = base.split(/\s+[-–—]\s+/);
  // исполнитель — из имени файла, название — из тегов (там нет «prod. by …»)
  if (m.length >= 2) return { artist: m[0].trim(), name: (tags.title || m.slice(1).join(' - ')).trim() };
  return { artist: (tags.artist || 'Неизвестный исполнитель').trim(), name: (tags.title || base).trim() };
}

if (!fs.existsSync(SRC)) { console.error('Нет папки ' + SRC); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });

const files = fs.readdirSync(SRC).filter(f => AUDIO.test(f)).sort((a, b) => a.localeCompare(b, 'ru'));
const images = fs.readdirSync(SRC).filter(f => IMAGE.test(f));
let list = [];
try { list = JSON.parse(fs.readFileSync(LIST, 'utf8')); } catch (_) { }
if (!Array.isArray(list)) list = [];
list = list.filter(k => k && files.includes(k.file));
for (const f of files) {
  if (list.some(k => k.file === f)) continue;
  const tags = ((probe(path.join(SRC, f)).format || {}).tags) || {};
  const lower = Object.fromEntries(Object.entries(tags).map(([k, v]) => [k.toLowerCase(), v]));
  const meta = guessMeta(f, lower);
  let id = slug(`${meta.artist} ${meta.name}`), n = 2;
  while (list.some(k => k.id === id)) id = slug(`${meta.artist} ${meta.name}`) + '-' + n++;
  const i = list.length;
  list.push({ file: f, id, name: meta.name, artist: meta.artist, genre: genreOf(lower.genre), price: PRICES[Math.min(i, PRICES.length - 1)], color: null, vinyl: 'black' });
}

const peaks = {};
const out = [];
for (const k of list) {
  const src = path.join(SRC, k.file);
  if (!/^[a-z0-9-]{1,48}$/.test(k.id)) throw new Error(`Плохой id «${k.id}» у ${k.file}: только латиница, цифры и дефис`);
  const mp3 = path.join(OUT, k.id + '.mp3');
  if (!fs.existsSync(mp3) || fs.statSync(mp3).mtimeMs < fs.statSync(src).mtimeMs) {
    process.stdout.write(`  ${k.file} → music/${k.id}.mp3 … `);
    run('ffmpeg', ['-y', '-v', 'error', '-i', src, '-map', '0:a:0', '-vn', '-ac', '2', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', mp3]);
    console.log('ok');
  }
  const dur = r1(parseFloat(probe(mp3).format.duration));

  // обложка: картинка рядом с тем же именем, иначе встроенная в файл
  const jpg = path.join(OUT, k.id + '.jpg');
  const base = path.basename(k.file, path.extname(k.file));
  const img = images.find(f => path.basename(f, path.extname(f)) === base);
  let cover = false;
  try {
    if (img) run('ffmpeg', ['-y', '-v', 'error', '-i', path.join(SRC, img), '-vf', 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512', '-frames:v', '1', '-q:v', '3', jpg]);
    else run('ffmpeg', ['-y', '-v', 'error', '-i', src, '-map', '0:v:0', '-vf', 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512', '-frames:v', '1', '-q:v', '3', jpg]);
    cover = fs.existsSync(jpg);
  } catch (_) { if (fs.existsSync(jpg)) fs.unlinkSync(jpg); }

  // цвет пластинки — средний цвет обложки (ярче), если цвет не задан руками
  let color = k.color;
  if (!/^#[0-9a-f]{6}$/i.test(color || '')) {
    color = COLORS[out.length % COLORS.length];
    if (cover) {
      const px = run('ffmpeg', ['-v', 'error', '-i', jpg, '-vf', 'scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
      const mx = Math.max(px[0], px[1], px[2]) || 1, f = Math.min(2.2, 230 / mx);
      color = '#' + [0, 1, 2].map(i => Math.min(255, Math.round(px[i] * f)).toString(16).padStart(2, '0')).join('');
    }
  }

  // волна и самые громкие 30 секунд (обычно припев) — отрезок по умолчанию
  const RATE = 2000;
  const raw = run('ffmpeg', ['-v', 'error', '-i', mp3, '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-']);
  const pcm = new Int16Array(raw.buffer, raw.byteOffset, raw.length >> 1);
  const rms = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += pcm[i] * pcm[i]; return Math.sqrt(s / Math.max(1, b - a)); };
  const bins = Array.from({ length: PEAKS }, (_, i) => rms(Math.floor(i * pcm.length / PEAKS), Math.floor((i + 1) * pcm.length / PEAKS)));
  const top = Math.max(...bins) || 1;
  peaks[k.id] = bins.map(v => Math.round(v / top * 100));
  const sec = Array.from({ length: Math.ceil(pcm.length / RATE) }, (_, i) => rms(i * RATE, Math.min(pcm.length, (i + 1) * RATE)));
  const W = Math.min(CLIP_MAX, Math.floor(dur));
  let best = 0, bestSum = -1;
  for (let s = 0; s + W <= sec.length; s++) {
    let sum = 0;
    for (let j = s; j < s + W; j++) sum += sec[j];
    if (sum > bestSum) { bestSum = sum; best = s; }
  }
  const clip = [best, Math.min(dur, best + W)];

  out.push({ id: k.id, name: String(k.name), artist: String(k.artist), genre: String(k.genre || 'Трек'), price: Math.max(0, Math.floor(+k.price || 0)), dur, clip, cover, color: color.toLowerCase(), vinyl: ['black', 'clear', 'splatter', 'gold'].includes(k.vinyl) ? k.vinyl : 'black' });
  k.color = k.color || null;
}

// подчищаем файлы удалённых треков
const keep = new Set(out.flatMap(k => [k.id + '.mp3', k.id + '.jpg']).concat('peaks.json'));
for (const f of fs.readdirSync(OUT)) if (!keep.has(f)) fs.unlinkSync(path.join(OUT, f));

fs.writeFileSync(path.join(OUT, 'peaks.json'), JSON.stringify(peaks));
fs.writeFileSync(LIST, JSON.stringify(list, null, 2) + '\n');

const block = '  // <music-kits> собирается tools/music-build.mjs из папки music_kits/ — руками не править\n' +
  '  const MUSIC_KITS = [\n' + out.map(k => '    ' + JSON.stringify(k)).join(',\n') + '\n  ];\n  // </music-kits>';
let cat = fs.readFileSync(CATALOG, 'utf8');
const re = /( *\/\/ <music-kits>[^\n]*\n)?  const MUSIC_KITS = \[[\s\S]*?\n  \];(\n  \/\/ <\/music-kits>)?/;
if (!re.test(cat)) throw new Error('Не нашёл MUSIC_KITS в shared/catalog.js');
cat = cat.replace(re, block);
fs.writeFileSync(CATALOG, cat);

console.log(`Готово: ${out.length} трек(ов).`);
for (const k of out) console.log(`  ${k.id}: ${k.artist} — ${k.name}, ${Math.floor(k.dur / 60)}:${String(Math.round(k.dur % 60)).padStart(2, '0')}, ${k.price ? k.price + ' ⭐' : 'бесплатно'}, отрезок ${k.clip[0]}–${k.clip[1]} с, обложка: ${k.cover ? 'есть' : 'нарисуем'}`);
