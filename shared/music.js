// Музыкальные наборы: проигрывание треков из music/ и обложки.
// Треки и подписи собирает tools/music-build.mjs из папки music_kits/.
// Играет один общий <audio>: после первого нажатия iOS разрешает ему играть и дальше,
// поэтому трек в чужом профиле включается сразу, без отдельного нажатия.

const BASE = new URL('../music/', import.meta.url).href;
const cat = () => (typeof window !== 'undefined' && window.GAME_CATALOG) || {};
const kit = id => (cat().MUSIC_KITS || []).find(k => k.id === id) || null;
const LIMIT = () => (cat().LIMITS || {}).MUSIC_CLIP_MAX || 30;

export const hasKit = id => !!kit(id);
export const trackURL = id => BASE + encodeURIComponent(id) + '.mp3';

// Отрезок [начало, конец] — свой или отрезок трека по умолчанию
export function clipOf(id, clip) {
  const k = kit(id);
  if (!k) return null;
  if (Array.isArray(clip) && clip.length === 2) {
    const s = +clip[0], e = +clip[1];
    if (Number.isFinite(s) && Number.isFinite(e) && s >= 0 && e <= k.dur && e - s > 0 && e - s <= LIMIT() + 0.05) return [s, e];
  }
  return Array.isArray(k.clip) ? k.clip.slice() : [0, Math.min(k.dur, LIMIT())];
}

// ---------------------------------------------------------------------
// Звук
// ---------------------------------------------------------------------
let el = null, ctx = null, gain = null, analyser = null;
const FADE = 0.35;
function setup() {
  if (el) return;
  el = new Audio();
  el.preload = 'auto';
  el.setAttribute('playsinline', '');
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    const src = ctx.createMediaElementSource(el);
    gain = ctx.createGain();
    gain.gain.value = 0;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.78;
    src.connect(gain); gain.connect(analyser); analyser.connect(ctx.destination);
  } catch (_) { ctx = null; gain = null; analyser = null; }
}
function setVol(v, sec) {
  if (gain) {
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(v, t + Math.max(0.01, sec));
  } else if (el) el.volume = Math.max(0, Math.min(1, v));
}
// крошечный беззвучный WAV — им «будим» плеер в первом нажатии
function silence() {
  const n = 800, b = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true);
  b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 16000, true);
  b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true);
  let s = '';
  new Uint8Array(b.buffer).forEach(x => { s += String.fromCharCode(x); });
  return 'data:audio/wav;base64,' + btoa(s);
}

let cur = null, tick = 0, token = 0;
const listeners = new Set();
const emit = () => listeners.forEach(fn => { try { fn(cur ? cur.id : null); } catch (_) { } });
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const current = () => (cur ? cur.id : null);
export const position = () => (cur && el ? el.currentTime : 0);

// Вызывать в обработчике нажатия: открывает звук для всех следующих запусков
let unlocked = false;
export function unlock() {
  setup();
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { });
  if (unlocked || cur) return;
  unlocked = true;
  if (!el.src) el.src = silence();
  const p = el.play();
  if (p && p.then) p.then(() => { if (!cur) el.pause(); }).catch(() => { unlocked = false; });
}

// play(id, { clip, loop, seconds, volume }) — играет отрезок трека
// clip: [начало, конец] (иначе отрезок по умолчанию); loop: по кругу;
// seconds: выключить через столько секунд
export function play(id, { clip = null, loop = true, seconds = 0, volume = 0.85 } = {}) {
  const k = kit(id);
  if (!k) return false;
  setup();
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { });
  const [start, end] = clipOf(id, clip);
  const my = ++token;
  clearInterval(tick);
  const url = trackURL(id);
  const fresh = el.src !== url;
  if (fresh) el.src = url;
  cur = { id, start, end, loop, volume, until: seconds ? performance.now() + seconds * 1000 : 0, fading: false };
  const seek = () => { if (my === token) { try { el.currentTime = start; } catch (_) { } } };
  if (el.readyState >= 1 && !fresh) seek(); else el.addEventListener('loadedmetadata', seek, { once: true });
  setVol(0, 0.01);
  const p = el.play();
  const begin = () => { if (my === token) setVol(volume, FADE); };
  if (p && p.then) p.then(begin).catch(() => { if (my === token) { cur = null; emit(); } });
  else begin();
  tick = setInterval(() => step(my), 60);
  emit();
  return true;
}
function step(my) {
  if (my !== token || !cur || cur.fading) return;
  const t = el.currentTime;
  const over = cur.until && performance.now() >= cur.until - FADE * 1000;
  if (over || t >= cur.end - FADE || el.ended) {
    if (!cur.loop || over) { stop(FADE); return; }
    // по кругу: гасим, прыгаем в начало отрезка, плавно включаем
    cur.fading = true;
    setVol(0, FADE * 0.8);
    setTimeout(() => {
      if (my !== token || !cur) return;
      try { el.currentTime = cur.start; } catch (_) { }
      if (el.paused) el.play().catch(() => { });
      cur.fading = false;
      setVol(cur.volume, FADE);
    }, FADE * 800);
  } else if (t < cur.start - 0.5 && el.readyState >= 1 && !el.seeking) {
    try { el.currentTime = cur.start; } catch (_) { }
  }
}
// Подвинуть отрезок на ходу (пока тянут ползунки)
export function setRange(start, end) {
  if (!cur) return;
  cur.start = start; cur.end = end;
  if (el.currentTime < start - 0.2 || el.currentTime > end) { try { el.currentTime = start; } catch (_) { } }
}
export function stop(fade = 0.4) {
  if (!cur) return;
  const my = ++token;
  clearInterval(tick);
  cur = null;
  emit();
  setVol(0, fade);
  setTimeout(() => { if (my === token) el.pause(); }, fade * 1000 + 30);
}
export function toggle(id, opts) {
  if (cur && cur.id === id) { stop(); return false; }
  return play(id, opts);
}

const fft = new Uint8Array(64);
export function levels(n) {
  if (!cur) return new Array(n).fill(0);
  if (!analyser) {
    // без WebAudio эквалайзер просто «дышит»
    const t = performance.now() / 1000;
    return Array.from({ length: n }, (_, i) => 0.35 + 0.3 * Math.sin(t * (3 + i * 0.7) + i));
  }
  analyser.getByteFrequencyData(fft);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = Math.floor(Math.pow(i / n, 1.6) * 40) + 1, b = Math.floor(Math.pow((i + 1) / n, 1.6) * 40) + 2;
    let s = 0;
    for (let j = a; j < b; j++) s += fft[j];
    out.push(s / (b - a) / 255);
  }
  return out;
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(0.1); });
}

// Волна трека для выбора отрезка
let peaksJob = null;
export function peaks(id) {
  if (!peaksJob) peaksJob = fetch(BASE + 'peaks.json').then(r => (r.ok ? r.json() : {})).catch(() => { peaksJob = null; return {}; });
  return peaksJob.then(p => (p && p[id]) || null);
}

// ---------------------------------------------------------------------
// Обложки: своя картинка трека или нарисованная по названию
// ---------------------------------------------------------------------
const DISP = "'Dela Gothic One','Arial Black',Impact,sans-serif";
const BODY = "'Golos Text',system-ui,sans-serif";
function fitText(g, text, font, maxW, size) {
  let s = size;
  g.font = `${s}px ${font}`;
  while (g.measureText(text).width > maxW && s > 10) { s -= 2; g.font = `${s}px ${font}`; }
  return s;
}
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function paint(g, W, k) {
  const h = hash(k.id);
  g.fillStyle = k.color; g.fillRect(0, 0, W, W);
  const sh = g.createLinearGradient(0, 0, W, W);
  sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = sh; g.fillRect(0, 0, W, W);
  // орнамент-пластинка: кольца со смещённым центром (у каждого трека своё место)
  const cx = W * (0.3 + (h % 40) / 100), cy = W * (0.3 + ((h >> 6) % 16) / 100);
  g.strokeStyle = 'rgba(13,14,26,.5)';
  let i = 0;
  for (let r = W * 0.07; r < W * 0.95; r += W * 0.042) { g.lineWidth = W * (i++ % 3 ? 0.006 : 0.012); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
  g.fillStyle = '#0D0E1A'; g.beginPath(); g.arc(cx, cy, W * 0.055, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, W * 0.016, 0, 7); g.fill();
  // подпись
  g.fillStyle = '#0D0E1A'; g.fillRect(0, W * 0.72, W, W * 0.28);
  g.textAlign = 'left'; g.fillStyle = '#fff';
  const title = k.name.toUpperCase();
  fitText(g, title, DISP, W * 0.88, W * 0.1);
  g.fillText(title, W * 0.06, W * 0.85);
  g.fillStyle = k.color; g.font = `800 ${W * 0.05}px ${BODY}`;
  g.fillText(k.artist.toUpperCase().slice(0, 32), W * 0.06, W * 0.935);
}
const covers = new Map();
export async function coverURL(id, size = 384) {
  const k = kit(id);
  if (!k) return '';
  if (k.cover) return BASE + encodeURIComponent(id) + '.jpg';
  const key = id + ':' + size;
  if (covers.has(key)) return covers.get(key);
  const job = (async () => {
    try { await Promise.all([document.fonts.load(`40px 'Dela Gothic One'`), document.fonts.load(`800 40px 'Golos Text'`)]); } catch (_) { }
    const c = document.createElement('canvas');
    c.width = c.height = size;
    paint(c.getContext('2d'), size, k);
    return c.toDataURL('image/jpeg', 0.86);
  })();
  covers.set(key, job);
  return job;
}
