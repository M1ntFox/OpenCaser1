// Рисованные текстуры для 3D-кейсов: узоры корпуса, фоны крышек, надписи.
// Всё рисуется на canvas, без загрузки картинок.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const DISP = '"Dela Gothic One", sans-serif';
const BODY = '"Golos Text", sans-serif';

function rng(seed) {
  let s = seed % 2147483647 || 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function shade(hex, k) {
  const c = new THREE.Color(hex);
  if (k > 0) c.lerp(new THREE.Color('#ffffff'), k); else c.lerp(new THREE.Color('#000000'), -k);
  return '#' + c.getHexString();
}
function tex(w, h, draw, { repeat = null, flip = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.flipY = flip;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
const cache = new Map();
const cached = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

// ---------- потёртости поверх любого цвета ----------
function scuffOver(g, w, h, r, k = 1) {
  for (let i = 0; i < 1200 * k; i++) {
    g.fillStyle = `rgba(255,255,255,${0.012 + r() * 0.03})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < 800 * k; i++) {
    g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.06})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
  }
  g.lineCap = 'round';
  for (let i = 0; i < 60 * k; i++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI, l = 8 + r() * 40;
    g.strokeStyle = `rgba(255,255,255,${0.03 + r() * 0.06})`;
    g.lineWidth = 0.6 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}

// ---------- узоры корпуса (тайлятся, 1 плитка ≈ 1/repeat метра) ----------
// Возвращает { map, emissiveMap?, bumpMap? }
export function skin(kind, color, accent) {
  return cached(`skin:${kind}:${color}:${accent}`, () => {
    const r = rng(kind.length * 977 + color.length * 31);
    switch (kind) {
      case 'scuff':
        return { map: tex(512, 512, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); scuffOver(g, w, h, r); }, { repeat: 0.55, flip: false }) };
      case 'graffiti': {
        // тёмный пластик с неоновыми потёками и брызгами
        const draw = (g, w, h, glowOnly) => {
          g.fillStyle = glowOnly ? '#000' : color; g.fillRect(0, 0, w, h);
          if (!glowOnly) scuffOver(g, w, h, r, 0.6);
          const rr2 = rng(4242);
          g.fillStyle = accent; g.strokeStyle = accent;
          for (let i = 0; i < 16; i++) {
            const x = rr2() * w, len = 30 + rr2() * 150, wd = 4 + rr2() * 9;
            g.globalAlpha = glowOnly ? 0.9 : 0.85;
            g.fillRect(x - wd / 2, 0, wd, len);
            g.beginPath(); g.arc(x, len, wd * 0.8, 0, Math.PI * 2); g.fill();
          }
          for (let i = 0; i < 160; i++) {
            g.globalAlpha = 0.25 + rr2() * 0.6;
            g.beginPath(); g.arc(rr2() * w, rr2() * h, 0.8 + rr2() * 3.5, 0, Math.PI * 2); g.fill();
          }
          g.globalAlpha = 1;
          g.fillRect(0, 0, w, 10);
        };
        return {
          map: tex(512, 512, (g, w, h) => draw(g, w, h, false), { repeat: 0.45, flip: false }),
          emissiveMap: tex(512, 512, (g, w, h) => draw(g, w, h, true), { repeat: 0.45, flip: false })
        };
      }
      case 'blocks': {
        // пиксельная трава/листва как в Minecraft
        const N = 16;
        const pal = [shade(color, 0.18), shade(color, 0.08), color, shade(color, -0.12), shade(color, -0.25), shade(color, 0.3)];
        return {
          map: tex(256, 256, (g, w) => {
            const s = w / N;
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
              g.fillStyle = pal[Math.floor(r() * pal.length)];
              g.fillRect(x * s, y * s, s, s);
            }
            g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3;
            for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, w); g.moveTo(0, i * w / 4); g.lineTo(w, i * w / 4); g.stroke(); }
          }, { repeat: 1.1, flip: false })
        };
      }
      case 'circuit': {
        // тёмный корпус со светящимися дорожками схемы
        const paths = [];
        const rr2 = rng(777);
        for (let i = 0; i < 26; i++) {
          let x = Math.round(rr2() * 16) * 32, y = Math.round(rr2() * 16) * 32;
          const pts = [[x, y]];
          for (let k = 0; k < 4; k++) {
            const dir = Math.floor(rr2() * 4), l = (1 + Math.floor(rr2() * 4)) * 32;
            if (dir === 0) x += l; else if (dir === 1) x -= l; else if (dir === 2) y += l; else y -= l;
            if (rr2() < 0.4) { x += 32 * (rr2() < 0.5 ? 1 : -1); y += 32; }
            pts.push([x, y]);
          }
          paths.push(pts);
        }
        const draw = (g, w, h, glow) => {
          g.fillStyle = glow ? '#000' : color; g.fillRect(0, 0, w, h);
          if (!glow) scuffOver(g, w, h, r, 0.4);
          g.strokeStyle = accent; g.fillStyle = accent; g.lineJoin = 'round'; g.lineCap = 'round';
          for (const p of paths) {
            g.lineWidth = glow ? 6 : 5;
            g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
            const [ex, ey] = p[p.length - 1];
            g.beginPath(); g.arc(ex, ey, 8, 0, Math.PI * 2); g.fill();
          }
        };
        return {
          map: tex(512, 512, (g, w, h) => draw(g, w, h, false), { repeat: 0.5, flip: false }),
          emissiveMap: tex(512, 512, (g, w, h) => draw(g, w, h, true), { repeat: 0.5, flip: false })
        };
      }
      case 'frost': {
        // холодный металл, покрытый инеем
        return {
          map: tex(512, 512, (g, w, h) => {
            g.fillStyle = color; g.fillRect(0, 0, w, h);
            scuffOver(g, w, h, r, 0.8);
            for (let i = 0; i < 1300; i++) {
              g.fillStyle = `rgba(235,245,255,${0.05 + r() * 0.25})`;
              const s = 1 + r() * 3.5;
              g.fillRect(r() * w, r() * h, s, s);
            }
            g.strokeStyle = 'rgba(235,245,255,0.35)'; g.lineWidth = 1.2;
            for (let i = 0; i < 40; i++) {
              const x = r() * w, y = r() * h;
              for (let k = 0; k < 6; k++) {
                const a = k * Math.PI / 3, l = 6 + r() * 12;
                g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
              }
            }
          }, { repeat: 0.6, flip: false })
        };
      }
      case 'stripes': {
        // рифлёный чемодан: вертикальные полоски
        const draw = (g, w, h, bump) => {
          const n = 28, s = w / n;
          for (let i = 0; i < n; i++) {
            if (bump) {
              const gr = g.createLinearGradient(i * s, 0, (i + 1) * s, 0);
              gr.addColorStop(0, '#222'); gr.addColorStop(0.5, '#ddd'); gr.addColorStop(1, '#222');
              g.fillStyle = gr;
            } else {
              const gr = g.createLinearGradient(i * s, 0, (i + 1) * s, 0);
              gr.addColorStop(0, shade(color, -0.22)); gr.addColorStop(0.45, shade(color, 0.22)); gr.addColorStop(1, shade(color, -0.18));
              g.fillStyle = gr;
            }
            g.fillRect(i * s, 0, s, h);
          }
          if (!bump) scuffOver(g, w, h, r, 0.3);
        };
        return {
          map: tex(512, 512, (g, w, h) => draw(g, w, h, false), { repeat: 0.6, flip: false }),
          bumpMap: tex(512, 512, (g, w, h) => draw(g, w, h, true), { repeat: 0.6, flip: false })
        };
      }
      case 'ornament': {
        // тёмная кожа с золотыми завитками (Snoop)
        return {
          map: tex(512, 512, (g, w, h) => {
            g.fillStyle = color; g.fillRect(0, 0, w, h);
            scuffOver(g, w, h, r, 0.5);
            g.strokeStyle = accent; g.lineCap = 'round';
            for (let i = 0; i < 22; i++) {
              const x = r() * w, y = r() * h, s = 18 + r() * 34;
              g.globalAlpha = 0.25 + r() * 0.3; g.lineWidth = 2 + r() * 2;
              g.beginPath();
              for (let t = 0; t < 4.2; t += 0.15) {
                const rad = s * (1 - t / 5);
                g.lineTo(x + Math.cos(t * 1.6) * rad, y + Math.sin(t * 1.6) * rad);
              }
              g.stroke();
            }
            g.globalAlpha = 1;
          }, { repeat: 0.5, flip: false })
        };
      }
      case 'chevron': {
        // синяя кожа с узором из букв V (Superhero)
        return {
          map: tex(512, 512, (g, w, h) => {
            g.fillStyle = color; g.fillRect(0, 0, w, h);
            g.strokeStyle = accent; g.lineWidth = 6; g.lineJoin = 'round'; g.globalAlpha = 0.45;
            for (let y = 0; y < h + 64; y += 96) for (let x = (y / 96 % 2) * 64; x < w + 64; x += 128) {
              g.beginPath(); g.moveTo(x - 26, y - 18); g.lineTo(x, y + 18); g.lineTo(x + 26, y - 18); g.stroke();
            }
            g.globalAlpha = 1;
            scuffOver(g, w, h, r, 0.5);
          }, { repeat: 0.55, flip: false })
        };
      }
      case 'metal': {
        // шлифованное золото
        return {
          map: tex(512, 512, (g, w, h) => {
            g.fillStyle = color; g.fillRect(0, 0, w, h);
            for (let y = 0; y < h; y += 2) {
              g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.08})`;
              g.fillRect(0, y, w, 2);
            }
            scuffOver(g, w, h, r, 0.3);
          }, { repeat: 0.5, flip: false })
        };
      }
      default:
        return {};
    }
  });
}

// ---------- внутренняя сторона крышки ----------
// Рисуется «как видно открытую крышку спереди»: верх картинки — дальний край крышки.
export function lidInside(kind, color, accent, text) {
  return cached(`lid:${kind}:${color}:${accent}:${text}`, () => {
    const r = rng(kind.length * 131 + 9);
    const W = 512, H = 340;
    const out = { emissive: false };
    out.map = tex(W, H, (g, w, h) => {
      switch (kind) {
        case 'matrix': {
          g.fillStyle = '#020a04'; g.fillRect(0, 0, w, h);
          g.font = `bold 15px monospace`; g.textAlign = 'center';
          for (let x = 8; x < w; x += 13) {
            const head = r() * h;
            for (let y = 0; y < h; y += 15) {
              const d = (head - y + h) % h;
              g.fillStyle = `rgba(60,255,120,${Math.max(0.12, 1 - d / 200)})`;
              g.fillText(String.fromCharCode(0x30A0 + Math.floor(r() * 90)), x, y);
            }
          }
          out.emissive = true;
          break;
        }
        case 'beach': {
          const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
          sky.addColorStop(0, '#2f8fe8'); sky.addColorStop(1, '#bfe8ff');
          g.fillStyle = sky; g.fillRect(0, 0, w, h);
          g.fillStyle = '#ffe58a'; g.beginPath(); g.arc(w * 0.22, h * 0.25, 30, 0, Math.PI * 2); g.fill();
          const sea = g.createLinearGradient(0, h * 0.55, 0, h * 0.78);
          sea.addColorStop(0, '#1fb5d6'); sea.addColorStop(1, '#58e0d9');
          g.fillStyle = sea; g.fillRect(0, h * 0.55, w, h * 0.25);
          g.fillStyle = '#f4d38a'; g.fillRect(0, h * 0.78, w, h);
          const palm = (x, s, lean) => {
            g.strokeStyle = '#6b4a2b'; g.lineWidth = 9 * s; g.lineCap = 'round';
            g.beginPath(); g.moveTo(x, h * 0.86); g.quadraticCurveTo(x + lean * 0.5, h * 0.5, x + lean, h * 0.3); g.stroke();
            g.fillStyle = '#1f8f4a';
            for (let i = 0; i < 6; i++) {
              const a = -Math.PI / 2 + (i - 2.5) * 0.55;
              g.beginPath(); g.ellipse(x + lean + Math.cos(a) * 34 * s, h * 0.3 + Math.sin(a) * 18 * s + 10, 42 * s, 11 * s, a, 0, Math.PI * 2); g.fill();
            }
          };
          palm(w * 0.78, 1.1, 30); palm(w * 0.9, 0.8, -20);
          break;
        }
        case 'graffiti': {
          g.fillStyle = color; g.fillRect(0, 0, w, h);
          scuffOver(g, w, h, r, 0.5);
          drawTag(g, w / 2, h / 2, text || 'Tag', 150, accent, 'graffiti', w - 60);
          break;
        }
        case 'vi': {
          const bg = g.createLinearGradient(0, 0, w, h);
          bg.addColorStop(0, '#1d1037'); bg.addColorStop(1, '#2a0f3f');
          g.fillStyle = bg; g.fillRect(0, 0, w, h);
          const gr = g.createLinearGradient(0, h * 0.2, 0, h * 0.8);
          gr.addColorStop(0, '#ff9a5a'); gr.addColorStop(0.5, '#ff3ea5'); gr.addColorStop(1, '#8b3dff');
          g.font = `210px ${DISP}`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.shadowColor = '#ff3ea5'; g.shadowBlur = 30;
          g.fillStyle = gr; g.fillText(text || 'VI', w / 2, h / 2 + 10);
          g.shadowBlur = 0;
          out.emissive = true;
          break;
        }
        case 'snoop': {
          g.fillStyle = color; g.fillRect(0, 0, w, h);
          g.globalAlpha = 0.35; g.fillStyle = shade(color, 0.25);
          for (let i = 0; i < 7; i++) {
            const x = 30 + i * 75, y = h * (0.35 + r() * 0.2);
            g.fillRect(x - 3, y, 6, h - y);
            for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.6; g.beginPath(); g.ellipse(x + Math.cos(a) * 20, y + Math.sin(a) * 10, 24, 6, a, 0, Math.PI * 2); g.fill(); }
          }
          g.globalAlpha = 1;
          drawTag(g, w / 2, h * 0.42, text || 'Snoop', 120, accent, 'gold', w - 70);
          break;
        }
        case 'screen': {
          const gr = g.createLinearGradient(0, 0, w, h);
          gr.addColorStop(0, '#0b0c10'); gr.addColorStop(0.5, '#17181f'); gr.addColorStop(1, '#08090c');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
          g.fillStyle = 'rgba(255,255,255,0.05)';
          g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.45, 0); g.lineTo(w * 0.25, h); g.lineTo(0, h); g.fill();
          break;
        }
        case 'circuit': {
          g.fillStyle = color; g.fillRect(0, 0, w, h);
          g.strokeStyle = accent; g.lineWidth = 3; g.globalAlpha = 0.55;
          for (let i = 0; i < 18; i++) {
            let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y);
            for (let k = 0; k < 3; k++) { if (r() < 0.5) x += (r() - 0.5) * 200; else y += (r() - 0.5) * 140; g.lineTo(x, y); }
            g.stroke();
          }
          g.globalAlpha = 1;
          out.emissive = true;
          break;
        }
        case 'stripes': {
          for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? shade(color, -0.12) : shade(color, 0.08); g.fillRect(i * w / 24, 0, w / 24, h); }
          g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 18, w, 18);
          break;
        }
        case 'blocks': {
          const s = 32;
          for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = shade(color, (r() - 0.5) * 0.4); g.fillRect(x, y, s, s); }
          break;
        }
        case 'plain': {
          g.fillStyle = color; g.fillRect(0, 0, w, h);
          scuffOver(g, w, h, r, 0.3);
          const gl = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6);
          gl.addColorStop(0, 'rgba(255,255,255,0.18)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gl; g.fillRect(0, 0, w, h);
          break;
        }
        default: { // foam — ложемент с выемками
          g.fillStyle = color; g.fillRect(0, 0, w, h);
          const hole = (x, y, ww, hh, rad) => {
            rr(g, x, y, ww, hh, rad); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fill();
            g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.10)'; g.stroke();
            rr(g, x + 6, y + 6, ww - 12, hh - 12, rad * 0.7); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.stroke();
          };
          hole(26, 26, 150, 288, 18); hole(196, 26, 290, 120, 18); hole(196, 166, 130, 148, 18); hole(346, 166, 140, 148, 18);
        }
      }
      // рамка-тень по краю, чтобы читалась глубина
      const v = g.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, 'rgba(0,0,0,0.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.35)');
      g.fillStyle = v; g.fillRect(0, 0, w, h);
    });
    return out;
  });
}

// ---------- надписи ----------
// style: graffiti (неон с потёками), gold (золотое тиснение), print (белая печать), emblem (круглый значок)
export function drawTag(g, cx, cy, text, size, color, style, maxW) {
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (style === 'print') {
    g.font = `700 ${size}px ${BODY}`;
    while (g.measureText(text).width > maxW && size > 12) { size -= 2; g.font = `700 ${size}px ${BODY}`; }
    g.fillStyle = color; g.globalAlpha = 0.92; g.fillText(text, cx, cy);
    g.restore();
    return;
  }
  if (style === 'emblem') {
    const R = size * 0.55;
    const gr = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    gr.addColorStop(0, shade(color, 0.35)); gr.addColorStop(1, shade(color, -0.35));
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
    g.lineWidth = R * 0.12; g.strokeStyle = shade(color, -0.45); g.stroke();
    g.font = `${R * 1.25}px ${DISP}`; g.fillStyle = shade(color, -0.5); g.fillText(text, cx, cy + R * 0.06);
    g.restore();
    return;
  }
  g.translate(cx, cy);
  if (style === 'graffiti') g.transform(1, -0.08, -0.18, 1, 0, 0);
  g.font = `${size}px ${DISP}`;
  while (g.measureText(text).width > maxW && size > 20) { size -= 4; g.font = `${size}px ${DISP}`; }
  g.lineJoin = 'round';
  if (style === 'gold') {
    const gr = g.createLinearGradient(0, -size / 2, 0, size / 2);
    gr.addColorStop(0, '#fff3b0'); gr.addColorStop(0.45, color); gr.addColorStop(1, shade(color, -0.45));
    g.lineWidth = size * 0.16; g.strokeStyle = '#2a1d06'; g.strokeText(text, 0, 0);
    g.fillStyle = gr; g.fillText(text, 0, 0);
    g.lineWidth = 2; g.strokeStyle = 'rgba(255,245,200,0.6)'; g.strokeText(text, 0, -2);
  } else {
    g.shadowColor = color; g.shadowBlur = size * 0.25;
    g.lineWidth = size * 0.2; g.strokeStyle = shade(color, -0.6); g.strokeText(text, 0, 0);
    g.shadowBlur = 0;
    g.fillStyle = color; g.fillText(text, 0, 0);
    g.lineWidth = size * 0.05; g.strokeStyle = shade(color, 0.55); g.strokeText(text, 0, 0);
    // потёки
    const w = g.measureText(text).width;
    const r = rng(text.length * 99);
    g.fillStyle = color;
    for (let i = 0; i < 6; i++) {
      const x = -w / 2 + r() * w, len = size * (0.2 + r() * 0.5), d = size * 0.06;
      g.fillRect(x - d / 2, size * 0.3, d, len);
      g.beginPath(); g.arc(x, size * 0.3 + len, d * 0.9, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
}

// Табличка-надпись на прозрачном фоне (для передней стенки и крышки)
export function decal(text, style, color, aspect = 2.2) {
  return cached(`decal:${text}:${style}:${color}:${aspect}`, () => {
    const H = 256, W = Math.round(H * aspect);
    return tex(W, H, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      drawTag(g, w / 2, h / 2, text, style === 'emblem' ? h * 0.85 : h * 0.62, color, style, w - 40);
    });
  });
}
