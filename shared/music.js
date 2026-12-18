// Музыкальные наборы профиля (как music kit в CS2).
// Треки не файлы: каждый собирается прямо в браузере через WebAudio по «рецепту» —
// темп, лад, аккорды, ударные, бас, мелодия и тембры. Обложки рисуются на canvas.
// Список наборов и цены — в shared/catalog.js (MUSIC_KITS), здесь только звук и картинки.

// ---------------------------------------------------------------------
// Теория
// ---------------------------------------------------------------------
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11]
};
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function note(k, d, oct = 0) {
  const sc = SCALES[k.scale];
  const n = sc.length;
  const o = Math.floor(d / n);
  const i = ((d % n) + n) % n;
  return k.root + 12 * (o + oct) + sc[i];
}
const chordOf = (k, d, size) => Array.from({ length: size }, (_, i) => note(k, d + i * 2));

function rng(seedStr) {
  let h = 1779033703;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------
// Рецепты. Строки паттернов — 16 шагов (шестнадцатые) на такт:
//   '.' пауза, 'x' удар, 'X' акцент, '2'/'3' — дробь (две/три ноты в шаге)
//   бас: 'r' тоника, 'o' октава, 'f' квинта, '-' тянуть
//   аккорды и мелодия: 'x' нота, '-' тянуть
// ---------------------------------------------------------------------
export const RECIPES = {
  theme: {
    bpm: 112, swing: 0.5, scale: 'major', root: 61, prog: [0, 4, 5, 3], chordSize: 3,
    kit: 'pop',
    drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.', shaker: 'xxxxxxxxxxxxxxxx' },
    bass: { inst: 'pluckbass', pat: 'r.r.r.ror.r.r.o.' },
    chords: { inst: 'pad', pat: 'x---------------', gain: 0.05 },
    arp: { inst: 'square', rate: 2, gain: 0.035, oct: 1 },
    lead: { inst: 'saw', rhythm: 'x..x..x...x.x...x..x..x.x.......', gain: 0.07, oct: 1, delay: 0.25 },
    duck: 0.35, fill: true,
    vinyl: { color: '#1b1d33', style: 'black' }
  },
  podyezd: {
    bpm: 80, swing: 0.62, scale: 'dorian', root: 57, prog: [1, 4, 0, 5], chordSize: 4,
    kit: 'lofi', lofi: true,
    drums: { kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.xxx.x.' },
    bass: { inst: 'sub', pat: 'r------.r.f-----' },
    chords: { inst: 'epiano', pat: 'x-------x-----x-', gain: 0.07 },
    lead: { inst: 'epiano', rhythm: '..x...x.x.......x.....x...x.x...', gain: 0.06, oct: 1, delay: 0.3 },
    vinyl: { color: '#8a5a2b', style: 'clear' }
  },
  chip: {
    bpm: 150, swing: 0.5, scale: 'major', root: 60, prog: [0, 4, 5, 3], chordSize: 3,
    kit: 'chip',
    drums: { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx' },
    bass: { inst: 'tri', pat: 'r.o.r.o.r.o.f.o.' },
    arp: { inst: 'square', rate: 1, gain: 0.03, oct: 1 },
    lead: { inst: 'square', rhythm: 'x.x.x...x.x.x.x.x...x.x.x---x...', gain: 0.055, oct: 1, vib: 6 },
    fill: true,
    vinyl: { color: '#2ad46b', style: 'clear' }
  },
  mkad: {
    bpm: 98, swing: 0.5, scale: 'minor', root: 57, prog: [0, 5, 2, 6], chordSize: 3,
    kit: 'synth',
    drums: { kick: 'x...x...x...x...', snare: '....X.......X...', hat: 'xxxxxxxxxxxxxxxx', snareVerb: 0.9 },
    bass: { inst: 'sawbass', pat: 'rorororororororo' },
    chords: { inst: 'pad', pat: 'x---------------', gain: 0.055 },
    arp: { inst: 'saw', rate: 1, gain: 0.03, oct: 1, delay: 0.35 },
    lead: { inst: 'saw', rhythm: 'x-----x-x---x---x-------x-x-x---', gain: 0.065, oct: 1, vib: 4, delay: 0.4 },
    duck: 0.55, fill: true,
    vinyl: { color: '#ff3fa8', style: 'clear' }
  },
  phonk: {
    bpm: 140, swing: 0.54, scale: 'phrygian', root: 54, prog: [0, 0, 5, 1], chordSize: 3,
    kit: 'phonk',
    drums: { kick: 'x.....x...x.....', clap: '........x.......', hat: 'x.x.x.x3x.x.x.3x', open: '..............x.' },
    bass: { inst: '808', pat: 'r-----r---f-----', drive: 3 },
    lead: { inst: 'cowbell', rhythm: 'x.xx.x.xx.x.x.x.x.xx.x.xx.x.x.xx', gain: 0.09, oct: 1, tight: true },
    vinyl: { color: '#d4141f', style: 'splatter' }
  },
  trap: {
    bpm: 140, swing: 0.5, scale: 'minor', root: 56, prog: [0, 5, 3, 4], chordSize: 3,
    kit: 'trap',
    drums: { kick: 'x......x..x.....', clap: '........x.......', hat: 'x.x.x.3.x.x2x.x.', open: '......x.........' },
    bass: { inst: '808', pat: 'r------.r.-f----', drive: 1.4, glide: true },
    chords: { inst: 'pad', pat: 'x---------------', gain: 0.035 },
    lead: { inst: 'bell', rhythm: 'x..x..x.x...x...x..x..x.....x.x.', gain: 0.07, oct: 1, delay: 0.3 },
    vinyl: { color: '#8a4dff', style: 'clear' }
  },
  metro: {
    bpm: 172, swing: 0.5, scale: 'minor', root: 52, prog: [0, 5, 3, 6], chordSize: 4,
    kit: 'dnb',
    drums: { kick: 'x.........x.....', snare: '....x.......x...', hat: '..x...x...x...x.', shaker: 'x.xxx.xxx.xxx.xx', ghost: '.......x.x......' },
    bass: { inst: 'reese', pat: 'r-------r---f---' },
    chords: { inst: 'pad', pat: 'x---------------', gain: 0.045 },
    lead: { inst: 'pluck', rhythm: 'x...x.....x.....x...x...x.x.....', gain: 0.06, oct: 2, delay: 0.45 },
    fill: true,
    vinyl: { color: '#19c3e6', style: 'clear' }
  },
  jackpot: {
    bpm: 124, swing: 0.52, scale: 'minor', root: 57, prog: [0, 5, 3, 4], chordSize: 4,
    kit: 'house',
    drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', open: '..x...x...x...x.' },
    bass: { inst: 'pluckbass', pat: '..r...r...r..fo.' },
    chords: { inst: 'stab', pat: 'x..x..x...x..x..', gain: 0.06 },
    lead: { inst: 'bell', rhythm: '........x.x.x...x.x.....x...x...', gain: 0.05, oct: 2, delay: 0.3 },
    duck: 0.5, fill: true,
    vinyl: { color: '#f2b51d', style: 'gold' }
  }
};

export const hasKit = id => Object.prototype.hasOwnProperty.call(RECIPES, id);

// ---------------------------------------------------------------------
// Звук
// ---------------------------------------------------------------------
let ctx = null, master = null, analyser = null, revIn = null, noiseBuf = null, crackleBuf = null;

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 3.5;
  comp.attack.value = 0.004; comp.release.value = 0.2;
  master = ctx.createGain();
  master.gain.value = 0.0001;
  analyser = ctx.createAnalyser();
  analyser.fftSize = 128;
  analyser.smoothingTimeConstant = 0.8;
  master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);

  const len = ctx.sampleRate;
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;

  // «пластинка»: тихое шипение и редкие щелчки
  crackleBuf = ctx.createBuffer(1, len * 3, ctx.sampleRate);
  const cd = crackleBuf.getChannelData(0);
  for (let i = 0; i < cd.length; i++) {
    let v = (Math.random() * 2 - 1) * 0.04;
    if (Math.random() < 0.00035) v += (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6);
    cd[i] = v;
  }

  const conv = ctx.createConvolver();
  conv.buffer = impulse(2.6, 3);
  revIn = ctx.createGain();
  const revOut = ctx.createGain();
  revOut.gain.value = 0.3;
  revIn.connect(conv); conv.connect(revOut); revOut.connect(master);
  return ctx;
}

function impulse(sec, decay) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function driveCurve(k) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
}

function env(g, t, peak, attack, hold, release) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  if (hold > 0) g.gain.setValueAtTime(peak, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  return t + attack + hold + release + 0.05;
}

function noise(t, end, dest) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.connect(dest);
  s.start(t, Math.random() * 0.5);
  s.stop(end);
  return s;
}

function filter(type, freq, q = 0.7) {
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  return f;
}

function send(node, song, dry, wet) {
  node.connect(dry);
  if (wet > 0) { const g = ctx.createGain(); g.gain.value = wet; node.connect(g); g.connect(revIn); }
}

// ---- ударные ----
function kick(song, t, acc) {
  const kit = song.k.kit;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const chip = kit === 'chip';
  o.type = chip ? 'square' : 'sine';
  const f0 = chip ? 200 : kit === 'lofi' ? 120 : 155, f1 = chip ? 45 : kit === 'trap' || kit === 'phonk' ? 38 : 44;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + (chip ? 0.06 : 0.11));
  const peak = (chip ? 0.35 : kit === 'lofi' ? 0.6 : 0.9) * (acc ? 1.1 : 1);
  const end = env(g, t, peak, 0.002, 0.02, chip ? 0.12 : kit === 'house' || kit === 'pop' ? 0.32 : 0.42);
  o.connect(g); g.connect(song.drums);
  o.start(t); o.stop(end);
  if (song.duck) {
    const d = song.duck.gain;
    d.cancelScheduledValues(t);
    d.setValueAtTime(1 - song.k.duck, t);
    d.linearRampToValueAtTime(1, t + 60 / song.k.bpm * 0.45);
  }
}

function snare(song, t, acc, gainMul = 1) {
  const kit = song.k.kit;
  const g = ctx.createGain();
  const hp = filter('highpass', kit === 'lofi' ? 1200 : 1800);
  const dur = kit === 'chip' ? 0.09 : kit === 'lofi' ? 0.14 : 0.18;
  const end = env(g, t, (kit === 'chip' ? 0.2 : 0.32) * (acc ? 1.2 : 1) * gainMul, 0.001, 0.01, dur);
  const n = noise(t, end, hp);
  void n;
  hp.connect(g);
  send(g, song, song.drums, (song.k.drums.snareVerb || 0.15) * gainMul);
  if (kit !== 'chip') {
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.06);
    const e2 = env(og, t, 0.16 * gainMul, 0.001, 0, 0.08);
    o.connect(og); og.connect(song.drums); o.start(t); o.stop(e2);
  }
}

function clap(song, t) {
  const g = ctx.createGain();
  const bp = filter('bandpass', 1300, 1.1);
  g.gain.setValueAtTime(0.0001, t);
  for (const dt of [0, 0.011, 0.023]) {
    g.gain.setValueAtTime(0.38, t + dt);
    g.gain.exponentialRampToValueAtTime(0.05, t + dt + 0.01);
  }
  g.gain.setValueAtTime(0.3, t + 0.034);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  noise(t, t + 0.26, bp);
  bp.connect(g);
  send(g, song, song.drums, 0.18);
}

function hat(song, t, open, gain = 1) {
  const g = ctx.createGain();
  const hp = filter('highpass', song.k.kit === 'lofi' ? 6000 : 7800);
  const end = env(g, t, (open ? 0.1 : 0.075) * gain * (song.k.kit === 'chip' ? 0.8 : 1), 0.001, 0, open ? 0.26 : 0.04);
  noise(t, end, hp);
  hp.connect(g); g.connect(song.drums);
}

function shaker(song, t, acc) {
  const g = ctx.createGain();
  const bp = filter('bandpass', 9000, 0.8);
  const end = env(g, t, acc ? 0.035 : 0.02, 0.006, 0, 0.05);
  noise(t, end, bp);
  bp.connect(g); g.connect(song.drums);
}

// ---- тональные инструменты ----
function voice(song, t, midi, dur, o) {
  const { inst, gain = 0.06, dest = song.synth, verb = 0.12, vib = 0, delay = 0 } = o;
  const f = mtof(midi);
  const g = ctx.createGain();
  let end;
  const oscs = [];
  const mk = (type, freq, detune = 0) => { const x = ctx.createOscillator(); x.type = type; x.frequency.setValueAtTime(freq, t); x.detune.value = detune; oscs.push(x); return x; };
  let head = g;

  switch (inst) {
    case 'square': case 'saw': {
      const lp = filter('lowpass', inst === 'saw' ? 2600 : 5200, 2);
      lp.frequency.setValueAtTime(inst === 'saw' ? 5200 : 6000, t);
      lp.frequency.exponentialRampToValueAtTime(inst === 'saw' ? 1500 : 3000, t + Math.min(0.3, dur + 0.05));
      const a = mk(inst === 'saw' ? 'sawtooth' : 'square', f, inst === 'saw' ? -7 : 0);
      a.connect(lp);
      if (inst === 'saw') mk('sawtooth', f, 7).connect(lp);
      lp.connect(g);
      end = env(g, t, gain, 0.004, Math.max(0, dur - 0.06), 0.09);
      break;
    }
    case 'pluck': {
      const lp = filter('lowpass', 900, 3);
      lp.frequency.setValueAtTime(6000, t);
      lp.frequency.exponentialRampToValueAtTime(500, t + 0.25);
      mk('sawtooth', f, -5).connect(lp); mk('square', f * 2, 5).connect(lp);
      lp.connect(g);
      end = env(g, t, gain, 0.002, 0, 0.5);
      break;
    }
    case 'bell': {
      mk('sine', f).connect(g);
      const h = mk('sine', f * 3.01); const hg = ctx.createGain(); hg.gain.setValueAtTime(0.45, t); hg.gain.exponentialRampToValueAtTime(0.01, t + 0.3); h.connect(hg); hg.connect(g);
      end = env(g, t, gain, 0.002, 0, 0.9);
      break;
    }
    case 'epiano': {
      // FM: модулятор 1:1 с затухающим индексом — мягкий «родес»
      const car = mk('sine', f);
      const mod = mk('sine', f);
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 1.6, t);
      mg.gain.exponentialRampToValueAtTime(f * 0.15, t + 0.6);
      mod.connect(mg); mg.connect(car.frequency);
      car.connect(g);
      end = env(g, t, gain, 0.006, Math.max(0, dur - 0.2), 0.7);
      break;
    }
    case 'pad': {
      const lp = filter('lowpass', 1400, 0.6);
      mk('sawtooth', f, -9).connect(lp); mk('sawtooth', f, 9).connect(lp); mk('triangle', f / 2).connect(lp);
      lp.connect(g);
      end = env(g, t, gain, 0.35, Math.max(0, dur - 0.35), 0.9);
      break;
    }
    case 'stab': {
      const lp = filter('lowpass', 3200, 0.8);
      mk('triangle', f).connect(lp); mk('square', f, 4).connect(lp);
      lp.connect(g);
      end = env(g, t, gain, 0.003, 0.05, 0.28);
      break;
    }
    case 'cowbell': {
      // фонковый «ковбелл» с высотой ноты
      const bp = filter('bandpass', f * 2.2, 2.5);
      mk('square', f * 1.5).connect(bp); mk('square', f * 2.24).connect(bp);
      bp.connect(g);
      end = env(g, t, gain, 0.001, 0.02, dur > 0.2 ? 0.4 : 0.22);
      break;
    }
    case 'tri': {
      mk('triangle', f).connect(g);
      end = env(g, t, gain, 0.003, Math.max(0, dur - 0.03), 0.04);
      break;
    }
    case 'sub': {
      mk('sine', f).connect(g);
      end = env(g, t, gain, 0.01, Math.max(0, dur - 0.1), 0.18);
      break;
    }
    case 'pluckbass': {
      const lp = filter('lowpass', 500, 4);
      lp.frequency.setValueAtTime(1800, t);
      lp.frequency.exponentialRampToValueAtTime(260, t + 0.18);
      mk('sawtooth', f).connect(lp); mk('sine', f).connect(g);
      lp.connect(g);
      end = env(g, t, gain, 0.003, Math.max(0, dur - 0.08), 0.1);
      break;
    }
    case 'sawbass': {
      const lp = filter('lowpass', 600, 5);
      lp.frequency.setValueAtTime(1400, t);
      lp.frequency.exponentialRampToValueAtTime(300, t + 0.12);
      mk('sawtooth', f).connect(lp);
      lp.connect(g);
      end = env(g, t, gain, 0.003, Math.max(0, dur - 0.05), 0.06);
      break;
    }
    case 'reese': {
      const lp = filter('lowpass', 520, 1.5);
      mk('sawtooth', f, -14).connect(lp); mk('sawtooth', f, 14).connect(lp); mk('sine', f / 2).connect(g);
      lp.connect(g);
      end = env(g, t, gain, 0.02, Math.max(0, dur - 0.1), 0.15);
      break;
    }
    case '808': {
      const o808 = mk('sine', f);
      if (o.glideFrom) {
        o808.frequency.setValueAtTime(mtof(o.glideFrom), t);
        o808.frequency.exponentialRampToValueAtTime(f, t + 0.09);
      }
      const ws = ctx.createWaveShaper();
      ws.curve = driveCurve(o.drive || 1.5);
      o808.connect(ws); ws.connect(g);
      end = env(g, t, gain, 0.004, Math.max(0, dur - 0.15), 0.35);
      break;
    }
    default:
      mk('sine', f).connect(g);
      end = env(g, t, gain, 0.005, dur, 0.1);
  }

  if (vib && dur > 0.15) {
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = vib; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(14, t + Math.min(dur, 0.5));
    lfo.connect(lg);
    for (const x of oscs) lg.connect(x.detune);
    lfo.start(t); lfo.stop(end);
  }
  for (const x of oscs) { x.start(t); x.stop(end); }
  send(head, song, dest, verb);
  if (delay && song.delayIn) { const dg = ctx.createGain(); dg.gain.value = delay; head.connect(dg); dg.connect(song.delayIn); }
}

// ---------------------------------------------------------------------
// Песня: планировщик с упреждением (ноты ставятся в очередь на ~0.2 c вперёд)
// ---------------------------------------------------------------------
function patLen(pat, i) {
  let n = 1;
  while (i + n < pat.length && pat[i + n] === '-') n++;
  return n;
}

function makeMotif(k, id, salt) {
  // мелодия в ступенях от тоники текущего аккорда: идёт за гармонией
  const r = rng(id + salt);
  const out = [];
  let d = [0, 2, 4][Math.floor(r() * 3)];
  for (let i = 0; i < k.lead.rhythm.length; i++) {
    if (k.lead.rhythm[i] !== 'x') { out.push(null); continue; }
    const roll = r();
    if (roll < 0.35) d = [0, 2, 4, 7][Math.floor(r() * 4)];
    else d += roll < 0.7 ? (r() < 0.5 ? -1 : 1) : (r() < 0.5 ? -2 : 2);
    d = Math.max(-2, Math.min(9, d));
    out.push(d);
  }
  return out;
}

class Song {
  constructor(id, { fromBar = 0 } = {}) {
    this.id = id;
    this.k = RECIPES[id];
    const k = this.k;
    this.bus = ctx.createGain();
    this.bus.gain.value = 1;
    let tail = this.bus;
    if (k.lofi) {
      const lp = filter('lowpass', 3400, 0.5);
      this.bus.connect(lp);
      tail = lp;
      this.crackle = ctx.createBufferSource();
      this.crackle.buffer = crackleBuf;
      this.crackle.loop = true;
      const cg = ctx.createGain(); cg.gain.value = 0.5;
      this.crackle.connect(cg); cg.connect(master);
      this.crackleGain = cg;
      this.crackle.start();
    }
    tail.connect(master);
    this.drums = ctx.createGain();
    this.drums.gain.value = 0.9;
    this.drums.connect(this.bus);
    this.synth = ctx.createGain();
    this.synth.connect(this.bus);
    if (k.duck) {
      this.duck = ctx.createGain();
      this.synth.disconnect();
      this.synth.connect(this.duck);
      this.duck.connect(this.bus);
    }
    // дилэй на 3/16 с обратной связью
    const dl = ctx.createDelay(1.5);
    dl.delayTime.value = (60 / k.bpm) * 0.75;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    const dlp = filter('lowpass', 2600);
    this.delayIn = ctx.createGain();
    this.delayIn.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(this.bus);
    this.motifs = k.lead ? [makeMotif(k, id, 'a'), makeMotif(k, id, 'b')] : null;
    this.step = fromBar * 16;
    this.next = ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
  }

  stepDur(s) {
    const base = 60 / this.k.bpm / 4;
    const sw = this.k.swing || 0.5;
    return s % 2 === 0 ? base * 2 * sw : base * 2 * (1 - sw);
  }

  tick() {
    const ahead = ctx.currentTime + 0.2;
    // если вкладка спала и мы отстали — не играем пропущенное пачкой
    if (this.next < ctx.currentTime - 0.1) this.next = ctx.currentTime + 0.05;
    while (this.next < ahead) {
      this.play(this.step, this.next);
      this.next += this.stepDur(this.step);
      this.step++;
    }
  }

  play(step, t) {
    const k = this.k, D = k.drums;
    const bar = Math.floor(step / 16), pos = step % 16, lb = bar % 8, loop = Math.floor(bar / 8);
    const intro = loop === 0 && lb < 2;
    const sixteenth = 60 / k.bpm / 4;
    const chordDeg = k.prog[Math.floor(lb / 2) % k.prog.length];
    const fill = k.fill && lb === 7 && pos >= 12;

    // ударные
    const hit = (pat) => pat && pat[pos] !== '.' ? pat[pos] : null;
    let c;
    if ((c = hit(D.kick)) && !(intro && lb === 0)) kick(this, t, c === 'X');
    if (!intro) {
      if ((c = hit(D.snare)) && !fill) snare(this, t, c === 'X');
      if (hit(D.clap) && !fill) clap(this, t);
      if (hit(D.ghost)) snare(this, t, false, 0.35);
      if (hit(D.open)) hat(this, t, true);
    }
    if (fill) snare(this, t, pos === 15, 0.5 + (pos - 12) * 0.15);
    if ((c = hit(D.hat))) {
      const n = c === '3' ? 3 : c === '2' ? 2 : 1;
      for (let i = 0; i < n; i++) hat(this, t + (sixteenth / n) * i, false, intro ? 0.6 : 1);
    }
    if ((c = hit(D.shaker)) && !intro) shaker(this, t, pos % 4 === 2);

    // бас
    if (k.bass && !intro) {
      const p = k.bass.pat;
      const ch = p[pos];
      if (ch === 'r' || ch === 'o' || ch === 'f') {
        const root = note(k, chordDeg, -2);
        const midi = ch === 'o' ? root + 12 : ch === 'f' ? note(k, chordDeg + 4, -2) : root;
        const len = patLen(p, pos) * sixteenth;
        const glideFrom = k.bass.glide && pos === 8 ? midi + 7 : null;
        const gain = k.bass.inst === '808' ? 0.5 : k.bass.inst === 'sub' ? 0.32 : k.bass.inst === 'reese' ? 0.2 : 0.16;
        voice(this, t, midi, len, { inst: k.bass.inst, gain, verb: 0, drive: k.bass.drive, glideFrom, dest: k.bass.inst === 'sawbass' || k.bass.inst === 'pluckbass' ? this.synth : this.bus });
      }
    }

    // аккорды
    if (k.chords && k.chords.pat[pos] === 'x') {
      const len = patLen(k.chords.pat, pos) * sixteenth * (k.chords.pat.length === 16 && pos === 0 && k.chords.inst === 'pad' ? 2 : 1);
      // пэд держит аккорд два такта
      if (!(k.chords.inst === 'pad' && lb % 2 === 1)) {
        for (const m of chordOf(k, chordDeg, k.chordSize)) voice(this, t, m, len, { inst: k.chords.inst, gain: k.chords.gain, verb: 0.3 });
      }
    }

    // арпеджио по нотам аккорда
    if (k.arp && !intro && pos % k.arp.rate === 0) {
      const tones = chordOf(k, chordDeg, 3);
      const seq = [0, 1, 2, 1, 2, 0, 1, 2];
      const i = (pos / k.arp.rate) % seq.length;
      const up = (Math.floor(pos / 8) % 2) * 12;
      voice(this, t, tones[seq[i]] + 12 * k.arp.oct + up, sixteenth * k.arp.rate * 0.9, { inst: k.arp.inst, gain: k.arp.gain, verb: 0.15, delay: k.arp.delay || 0 });
    }

    // мелодия: фраза на два такта, AABA
    if (k.lead && !(loop === 0 && lb < 4)) {
      const phrase = this.motifs[lb >= 6 ? 1 : 0];
      const i = (lb % 2) * 16 + pos;
      const d = phrase[i];
      if (d !== null && d !== undefined) {
        const len = patLen(k.lead.rhythm, i) * sixteenth;
        voice(this, t, note(k, chordDeg + d, k.lead.oct), k.lead.tight ? Math.min(len, sixteenth * 1.5) : len, {
          inst: k.lead.inst, gain: k.lead.gain, verb: 0.22, vib: k.lead.vib || 0, delay: k.lead.delay || 0
        });
      }
    }
  }

  stop(fade) {
    clearInterval(this.timer);
    const t = ctx.currentTime;
    this.bus.gain.setValueAtTime(this.bus.gain.value, t);
    this.bus.gain.linearRampToValueAtTime(0.0001, t + fade);
    if (this.crackleGain) this.crackleGain.gain.linearRampToValueAtTime(0.0001, t + fade);
    setTimeout(() => {
      try { this.crackle && this.crackle.stop(); } catch (_) { }
      try { this.bus.disconnect(); this.delayIn.disconnect(); } catch (_) { }
    }, (fade + 2.5) * 1000);
  }
}

// ---------------------------------------------------------------------
// Плеер (одна песня за раз)
// ---------------------------------------------------------------------
let song = null, endTimer = 0;
const listeners = new Set();
const emit = () => listeners.forEach(fn => { try { fn(song ? song.id : null); } catch (_) { } });

export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const current = () => (song ? song.id : null);

// Вызывать из обработчика нажатия: браузер разрешает звук только после жеста
export function unlock() {
  const c = audio();
  if (c && c.state === 'suspended') c.resume();
  return !!c;
}

export function play(id, { fromBar = 0, seconds = 0, volume = 0.85 } = {}) {
  if (!hasKit(id) || !audio()) return false;
  if (ctx.state === 'suspended') ctx.resume();
  clearTimeout(endTimer);
  if (song) song.stop(0.25);
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
  master.gain.linearRampToValueAtTime(volume, t + 0.3);
  song = new Song(id, { fromBar });
  if (seconds > 0) endTimer = setTimeout(() => stop(1.6), seconds * 1000);
  emit();
  return true;
}

export function stop(fade = 0.4) {
  clearTimeout(endTimer);
  if (!song) return;
  song.stop(fade);
  song = null;
  emit();
}

export function toggle(id, opts) {
  if (song && song.id === id) { stop(); return false; }
  return play(id, opts);
}

// уровни для эквалайзера (0..1)
const fft = new Uint8Array(64);
export function levels(n) {
  if (!analyser || !song) return new Array(n).fill(0);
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

// ---------------------------------------------------------------------
// Обложки
// ---------------------------------------------------------------------
const DISP = "'Dela Gothic One','Arial Black',Impact,sans-serif";
const BODY = "'Golos Text',system-ui,sans-serif";

function fitText(g, text, font, maxW, size) {
  let s = size;
  g.font = `${s}px ${font}`;
  while (g.measureText(text).width > maxW && s > 10) { s -= 2; g.font = `${s}px ${font}`; }
  return s;
}
function grain(g, W, a = 0.06) {
  const r = rng('grain');
  for (let i = 0; i < W * 6; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${a * r()})`;
    g.fillRect(r() * W, r() * W, 2, 2);
  }
}
function star(g, cx, cy, R, r, n = 5) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n, rad = i % 2 ? r : R;
    g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  g.closePath();
}

const PAINT = {
  theme(g, W) {
    g.fillStyle = '#2440F0'; g.fillRect(0, 0, W, W);
    g.fillStyle = 'rgba(255,255,255,.13)';
    for (let y = 0; y < W; y += 18) for (let x = (y / 18) % 2 ? 9 : 0; x < W; x += 18) { g.beginPath(); g.arc(x, y, 3.2 * (1 - y / W) + 0.6, 0, 7); g.fill(); }
    g.fillStyle = '#FF4F9A'; g.beginPath(); g.arc(W * 0.62, W * 0.42, W * 0.27, 0, 7); g.fill();
    g.lineWidth = W * 0.02; g.strokeStyle = '#0D0E1A'; g.stroke();
    star(g, W * 0.5, W * 0.43, W * 0.27, W * 0.12);
    g.fillStyle = '#FFD23F'; g.fill(); g.lineJoin = 'round'; g.stroke();
    g.fillStyle = '#fff';
    fitText(g, 'CASE BATTLE', DISP, W * 0.86, W * 0.12);
    g.textAlign = 'center'; g.lineWidth = W * 0.018; g.strokeText('CASE BATTLE', W / 2, W * 0.86); g.fillText('CASE BATTLE', W / 2, W * 0.86);
    g.font = `700 ${W * 0.045}px ${BODY}`; g.fillText('OPENCASER · MUSIC KIT', W / 2, W * 0.94);
  },
  podyezd(g, W) {
    const sky = g.createLinearGradient(0, 0, 0, W);
    sky.addColorStop(0, '#1b1440'); sky.addColorStop(0.6, '#4b2a6b'); sky.addColorStop(1, '#a3507a');
    g.fillStyle = sky; g.fillRect(0, 0, W, W);
    g.fillStyle = '#ffe7b0'; g.beginPath(); g.arc(W * 0.8, W * 0.17, W * 0.07, 0, 7); g.fill();
    g.fillStyle = '#1b1440'; g.beginPath(); g.arc(W * 0.83, W * 0.15, W * 0.065, 0, 7); g.fill();
    const r = rng('podyezd');
    g.fillStyle = '#17112e'; g.fillRect(W * 0.08, W * 0.28, W * 0.6, W * 0.72);
    g.fillStyle = '#120d25'; g.fillRect(W * 0.68, W * 0.4, W * 0.3, W * 0.6);
    for (let row = 0; row < 9; row++) for (let col = 0; col < 6; col++) {
      const lit = r() < 0.28 || (row === 6 && col === 2);
      g.fillStyle = lit ? (r() < 0.5 ? '#ffc56b' : '#ffdf9a') : '#261d45';
      g.fillRect(W * (0.12 + col * 0.093), W * (0.32 + row * 0.072), W * 0.06, W * 0.045);
    }
    // кот в окне третьего этажа
    g.fillStyle = '#17112e';
    const cx = W * (0.12 + 2 * 0.093) + W * 0.03, cy = W * (0.32 + 6 * 0.072) + W * 0.045;
    g.beginPath(); g.ellipse(cx, cy - W * 0.012, W * 0.016, W * 0.014, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(cx - W * 0.016, cy - W * 0.02); g.lineTo(cx - W * 0.01, cy - W * 0.036); g.lineTo(cx - W * 0.004, cy - W * 0.024); g.fill();
    g.beginPath(); g.moveTo(cx + W * 0.016, cy - W * 0.02); g.lineTo(cx + W * 0.01, cy - W * 0.036); g.lineTo(cx + W * 0.004, cy - W * 0.024); g.fill();
    grain(g, W, 0.1);
    g.fillStyle = '#ffe9d1'; g.textAlign = 'left';
    g.font = `600 ${W * 0.05}px ${BODY}`; g.fillText('тихий сосед', W * 0.07, W * 0.11);
    g.font = `800 ${W * 0.075}px ${BODY}`; g.fillText('подъезд,', W * 0.07, W * 0.19);
    g.fillStyle = '#ffc56b'; g.fillText('3 этаж', W * 0.07, W * 0.265);
  },
  chip(g, W) {
    g.fillStyle = '#0a0f0a'; g.fillRect(0, 0, W, W);
    const P = W / 32;
    g.fillStyle = '#123018';
    for (let i = 0; i <= 32; i++) { g.fillRect(i * P, 0, 1, W); g.fillRect(0, i * P, W, 1); }
    const heart = ['..XX...XX..', '.XXXX.XXXX.', 'XXXXXXXXXXX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '..XXXXXXX..', '...XXXXX...', '....XXX....', '.....X.....'];
    heart.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== 'X') return;
      g.fillStyle = (x + y) % 5 === 0 ? '#7dff9e' : '#2ad46b';
      g.fillRect((10.5 + x) * P, (6 + y) * P, P, P);
    }));
    g.fillStyle = '#e6ffe9'; g.fillRect(12.5 * P, 7 * P, P, P);
    g.fillStyle = 'rgba(0,0,0,.25)';
    for (let y = 0; y < W; y += 4) g.fillRect(0, y, W, 2);
    g.textAlign = 'center'; g.fillStyle = '#2ad46b';
    fitText(g, '8 БИТ В КАРМАНЕ', "'Courier New',monospace", W * 0.9, W * 0.085);
    g.font = `bold ${parseFloat(g.font)}px 'Courier New',monospace`;
    g.fillText('8 БИТ В КАРМАНЕ', W / 2, W * 0.78);
    g.fillStyle = '#7dff9e'; g.font = `bold ${W * 0.045}px 'Courier New',monospace`;
    g.fillText('ТЕТРИС ПЕТРОВИЧ  ▶ PRESS START', W / 2, W * 0.88);
  },
  mkad(g, W) {
    const sky = g.createLinearGradient(0, 0, 0, W * 0.6);
    sky.addColorStop(0, '#120634'); sky.addColorStop(1, '#ff3fa8');
    g.fillStyle = sky; g.fillRect(0, 0, W, W * 0.6);
    const sun = g.createLinearGradient(0, W * 0.2, 0, W * 0.6);
    sun.addColorStop(0, '#ffe45c'); sun.addColorStop(1, '#ff4f9a');
    g.save(); g.beginPath(); g.arc(W / 2, W * 0.46, W * 0.24, Math.PI, 0); g.clip();
    g.fillStyle = sun; g.fillRect(0, 0, W, W);
    g.fillStyle = '#ff3fa8';
    for (let i = 0; i < 6; i++) g.fillRect(0, W * (0.36 + i * 0.022), W, W * (0.004 + i * 0.002));
    g.restore();
    g.fillStyle = '#14052e'; g.fillRect(0, W * 0.46, W, W * 0.54);
    g.strokeStyle = '#ff3fa8'; g.lineWidth = 2;
    for (let i = -10; i <= 10; i++) { g.beginPath(); g.moveTo(W / 2 + i * W * 0.02, W * 0.46); g.lineTo(W / 2 + i * W * 0.16, W); g.stroke(); }
    for (let i = 0; i < 9; i++) { const y = W * 0.46 + Math.pow(i / 8, 2.2) * W * 0.54; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // фары на МКАДе
    g.fillStyle = '#fff3c4';
    for (let i = 0; i < 14; i++) { const p = i / 14, x = W * (0.47 - p * 0.3), y = W * 0.46 + p * p * W * 0.5; g.fillRect(x, y, 3 + p * 6, 2 + p * 3); }
    g.fillStyle = '#ff2a2a';
    for (let i = 0; i < 14; i++) { const p = i / 14, x = W * (0.53 + p * 0.3), y = W * 0.46 + p * p * W * 0.5; g.fillRect(x, y, 3 + p * 6, 2 + p * 3); }
    const chrome = g.createLinearGradient(0, W * 0.06, 0, W * 0.2);
    chrome.addColorStop(0, '#ffffff'); chrome.addColorStop(0.5, '#8fd3ff'); chrome.addColorStop(0.52, '#2b2f77'); chrome.addColorStop(1, '#e0f4ff');
    g.textAlign = 'center';
    fitText(g, 'НОЧНОЙ МКАД', DISP, W * 0.9, W * 0.12);
    g.save(); g.translate(W / 2, W * 0.18); g.transform(1, 0, -0.18, 1, 0, 0);
    g.lineWidth = W * 0.012; g.strokeStyle = '#1a0a40'; g.strokeText('НОЧНОЙ МКАД', 0, 0);
    g.fillStyle = chrome; g.fillText('НОЧНОЙ МКАД', 0, 0); g.restore();
    g.fillStyle = '#ffe45c'; g.font = `italic 700 ${W * 0.05}px ${BODY}`; g.fillText('Neon Бабушка', W / 2, W * 0.26);
  },
  phonk(g, W) {
    g.fillStyle = '#0b0405'; g.fillRect(0, 0, W, W);
    const r = rng('smoke');
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = W * 0.4 + r() * W * 0.6, rad = W * (0.08 + r() * 0.18);
      const s = g.createRadialGradient(x, y, 0, x, y, rad);
      s.addColorStop(0, `rgba(200,30,40,${0.08 + r() * 0.12})`); s.addColorStop(1, 'rgba(200,30,40,0)');
      g.fillStyle = s; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // следы шин
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = W * 0.035; g.setLineDash([W * 0.012, W * 0.008]);
    for (const off of [0, W * 0.07]) { g.beginPath(); g.arc(W * 0.2, W * 1.05, W * 0.62 + off, -1.35, -0.25); g.stroke(); }
    g.setLineDash([]);
    g.textAlign = 'center';
    const chrome = g.createLinearGradient(0, W * 0.3, 0, W * 0.5);
    chrome.addColorStop(0, '#fff'); chrome.addColorStop(0.48, '#b8b8c8'); chrome.addColorStop(0.5, '#3a3a48'); chrome.addColorStop(1, '#dcdce8');
    fitText(g, 'KOBRA', DISP, W * 0.86, W * 0.24);
    g.shadowColor = '#ff1a2a'; g.shadowBlur = W * 0.05;
    g.fillStyle = chrome; g.fillText('KOBRA', W / 2, W * 0.46);
    g.shadowBlur = 0;
    g.fillStyle = '#ff1a2a'; g.font = `${W * 0.13}px ${DISP}`; g.fillText('808', W / 2, W * 0.6);
    g.fillStyle = '#f2f2f2'; g.font = `800 ${W * 0.05}px ${BODY}`; g.fillText('ДРИФТ НА ДЕВЯТКЕ', W / 2, W * 0.9);
    grain(g, W, 0.12);
  },
  trap(g, W) {
    const bg = g.createRadialGradient(W / 2, W * 0.4, 0, W / 2, W * 0.4, W * 0.8);
    bg.addColorStop(0, '#6b2fd6'); bg.addColorStop(1, '#16072e');
    g.fillStyle = bg; g.fillRect(0, 0, W, W);
    const r = rng('sparkle');
    for (let i = 0; i < 28; i++) {
      const x = r() * W, y = r() * W * 0.75, s = W * (0.008 + r() * 0.025);
      g.fillStyle = r() < 0.3 ? '#ffd23f' : '#fff';
      star(g, x, y, s, s * 0.25, 4); g.fill();
    }
    // цепь с бриллиантами
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI * (0.12 + 0.76 * i / 18), x = W / 2 + Math.cos(a) * W * 0.36, y = W * 0.16 + Math.sin(a) * W * 0.42;
      g.fillStyle = i % 2 ? '#ffd23f' : '#e8f6ff';
      g.beginPath(); g.arc(x, y, W * 0.022, 0, 7); g.fill();
      g.strokeStyle = '#0d0e1a'; g.lineWidth = 2; g.stroke();
    }
    g.fillStyle = '#ffd23f'; star(g, W / 2, W * 0.62, W * 0.09, W * 0.04); g.fill(); g.strokeStyle = '#0d0e1a'; g.lineWidth = 4; g.stroke();
    g.textAlign = 'center'; g.fillStyle = '#fff';
    fitText(g, 'КЕЙС ЗА КЕЙСОМ', DISP, W * 0.9, W * 0.1);
    g.shadowColor = '#000'; g.shadowOffsetY = W * 0.01;
    g.fillText('КЕЙС ЗА КЕЙСОМ', W / 2, W * 0.86);
    g.shadowOffsetY = 0;
    g.fillStyle = '#ffd23f'; g.font = `800 ${W * 0.05}px ${BODY}`; g.fillText('LIL ЗВЁЗДОЧКА', W / 2, W * 0.94);
  },
  metro(g, W) {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, W, W);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#8d5b2d'; g.lineWidth = W * 0.03;
    g.beginPath(); g.arc(W / 2, W * 0.45, W * 0.2, 0, 7); g.stroke();
    const lines = [
      ['#e4232b', [[0.05, 0.1], [0.35, 0.3], [0.65, 0.6], [0.95, 0.75]]],
      ['#2b9b48', [[0.1, 0.85], [0.35, 0.6], [0.55, 0.35], [0.6, 0.05]]],
      ['#1f6fd1', [[0.02, 0.45], [0.3, 0.45], [0.7, 0.45], [0.98, 0.3]]],
      ['#f39223', [[0.5, 0.02], [0.45, 0.25], [0.45, 0.7], [0.3, 0.98]]],
      ['#8a3ea6', [[0.98, 0.05], [0.7, 0.3], [0.55, 0.62], [0.75, 0.98]]]
    ];
    g.lineWidth = W * 0.026;
    for (const [col, pts] of lines) {
      g.strokeStyle = col; g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * W) : g.moveTo(x * W, y * W)));
      g.stroke();
      for (const [x, y] of pts.slice(1, -1)) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x * W, y * W, W * 0.02, 0, 7); g.fill(); g.lineWidth = W * 0.008; g.stroke(); g.lineWidth = W * 0.026; }
    }
    g.fillStyle = '#0d0e1a'; g.fillRect(0, W * 0.78, W, W * 0.22);
    g.fillStyle = '#fff'; g.textAlign = 'left';
    fitText(g, 'МЕТРО ДО УТРА', DISP, W * 0.86, W * 0.09);
    g.fillText('МЕТРО ДО УТРА', W * 0.07, W * 0.88);
    g.fillStyle = '#e4232b'; g.font = `800 ${W * 0.045}px ${BODY}`; g.fillText('М  САБВУФЕР · 172 BPM', W * 0.07, W * 0.95);
  },
  jackpot(g, W) {
    const bg = g.createRadialGradient(W / 2, W * 0.45, 0, W / 2, W * 0.45, W * 0.75);
    bg.addColorStop(0, '#d0182f'); bg.addColorStop(1, '#3d0410');
    g.fillStyle = bg; g.fillRect(0, 0, W, W);
    const gold = g.createLinearGradient(0, W * 0.25, 0, W * 0.65);
    gold.addColorStop(0, '#fff1a8'); gold.addColorStop(0.45, '#f2b51d'); gold.addColorStop(0.55, '#a8700a'); gold.addColorStop(1, '#ffd96a');
    g.fillStyle = gold;
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    rr(W * 0.1, W * 0.27, W * 0.8, W * 0.36, W * 0.05); g.fill();
    g.strokeStyle = '#0d0e1a'; g.lineWidth = W * 0.012; g.stroke();
    for (let i = 0; i < 3; i++) {
      g.fillStyle = '#fff'; rr(W * (0.15 + i * 0.245), W * 0.31, W * 0.21, W * 0.28, W * 0.025); g.fill(); g.stroke();
      g.fillStyle = '#e0142a'; g.textAlign = 'center'; g.font = `${W * 0.2}px ${DISP}`; g.fillText('7', W * (0.255 + i * 0.245), W * 0.53);
    }
    const r = rng('coins');
    for (let i = 0; i < 10; i++) {
      const x = r() * W, y = W * (0.7 + r() * 0.12), s = W * (0.03 + r() * 0.03);
      g.fillStyle = gold; g.beginPath(); g.ellipse(x, y, s, s * 0.45, 0, 0, 7); g.fill(); g.lineWidth = 2; g.stroke();
    }
    g.fillStyle = gold; g.textAlign = 'center';
    fitText(g, 'ДЖЕКПОТ', DISP, W * 0.8, W * 0.14);
    g.lineWidth = W * 0.014; g.strokeStyle = '#3d0410'; g.strokeText('ДЖЕКПОТ', W / 2, W * 0.2); g.fillText('ДЖЕКПОТ', W / 2, W * 0.2);
    g.fillStyle = '#fff1a8'; g.font = `800 ${W * 0.045}px ${BODY}`; g.fillText('ОДНОРУКИЙ БАНДИТ', W / 2, W * 0.94);
  }
};

const covers = new Map();
// Картинка обложки (data URL), рисуется один раз
export async function coverURL(id, size = 384) {
  const key = id + ':' + size;
  if (covers.has(key)) return covers.get(key);
  const job = (async () => {
    try { await Promise.all([document.fonts.load(`40px 'Dela Gothic One'`), document.fonts.load(`800 40px 'Golos Text'`)]); } catch (_) { }
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    (PAINT[id] || PAINT.theme)(g, size);
    return c.toDataURL('image/jpeg', 0.86);
  })();
  covers.set(key, job);
  return job;
}
