// 3D-кейс: падает сверху, крутится пальцем, эффектно открывается.
// Three.js подгружается с CDN только когда кейс действительно нужен.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { skin, lidInside, decal } from './case3d-art.js';
import { STYLES, DEFAULT_STYLE, DEFAULT_SPOTS } from './case3d-styles.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const E = {
  lin: t => t,
  inQuad: t => t * t,
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: t => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
};

// Коробка со скруглёнными рёбрами (экструзия скруглённого прямоугольника с фаской)
function roundedBox(w, h, d, r, seg = 3) {
  r = Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01);
  const sw = w - 2 * r, sh = h - 2 * r, cr = Math.min(r * 0.8, sw / 2, sh / 2);
  const s = new THREE.Shape();
  s.moveTo(-sw / 2 + cr, -sh / 2);
  s.lineTo(sw / 2 - cr, -sh / 2); s.quadraticCurveTo(sw / 2, -sh / 2, sw / 2, -sh / 2 + cr);
  s.lineTo(sw / 2, sh / 2 - cr); s.quadraticCurveTo(sw / 2, sh / 2, sw / 2 - cr, sh / 2);
  s.lineTo(-sw / 2 + cr, sh / 2); s.quadraticCurveTo(-sw / 2, sh / 2, -sw / 2, sh / 2 - cr);
  s.lineTo(-sw / 2, -sh / 2 + cr); s.quadraticCurveTo(-sw / 2, -sh / 2, -sw / 2 + cr, -sh / 2);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r,
    bevelSegments: seg, curveSegments: 4
  });
  g.translate(0, 0, -Math.max(0.001, d - 2 * r) / 2);
  return g;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const radial = (stops) => canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
// Мягкое окружение для бликов на пластике
function makeEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 p; void main(){ float t = p.y * 0.5 + 0.5; gl_FragColor = vec4(mix(vec3(0.04,0.06,0.22), vec3(0.7,0.76,1.0), smoothstep(0.25, 1.0, t)), 1.0); }'
  }));
  sc.add(sky);
  const panel = (color, k, x, y, z, sx, sy) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.scale.set(sx, sy, 1); m.lookAt(0, 0, 0); sc.add(m);
  };
  panel(0xffffff, 7, -4, 5, 4, 4, 3);
  panel(0xff4f9a, 3, 6, 1, -2, 2, 5);
  panel(0x5b7cff, 3.5, -6, 0.5, -3, 2, 5);
  panel(0xffd23f, 2, 3, 4, 5, 2, 1.5);
  const tex = pm.fromScene(sc, 0.035).texture;
  sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  pm.dispose();
  return tex;
}

function rrPath(p, w, h, r) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  p.moveTo(-w / 2 + r, -h / 2);
  p.lineTo(w / 2 - r, -h / 2); p.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  p.lineTo(w / 2, h / 2 - r); p.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  p.lineTo(-w / 2 + r, h / 2); p.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  p.lineTo(-w / 2, -h / 2 + r); p.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return p;
}
// Полая «рамка» (стенки ящика без дна и крышки), низ на y=0, верх на y=h
function trayGeo(w, d, h, wall, r, bevel) {
  const shape = rrPath(new THREE.Shape(), w - 2 * bevel, d - 2 * bevel, r);
  shape.holes.push(rrPath(new THREE.Path(), w - 2 * wall + 2 * bevel, d - 2 * wall + 2 * bevel, Math.max(0.03, r - wall)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, h - 2 * bevel), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 3, curveSegments: 6
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return g;
}

async function fontsReady() {
  try {
    await Promise.race([
      Promise.all([document.fonts.load('96px "Dela Gothic One"'), document.fonts.load('700 36px "Golos Text"')]),
      new Promise(r => setTimeout(r, 1200))
    ]);
  } catch (_) { }
}

export const hasStyle = key => Object.prototype.hasOwnProperty.call(STYLES, key);

export async function mountCase3D(host, opts = {}) {
  const S = { ...DEFAULT_STYLE, ...(STYLES[opts.style] || {}) };
  const cb = name => (...a) => { try { opts[name] && opts[name](...a); } catch (_) { } };
  const onLand = cb('onLand'), onOpen = cb('onOpen'), onTouch = cb('onTouch'), onTap = cb('onTap');

  await fontsReady();

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', 'Кейс в 3D, можно покрутить');
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const CAM = { y: 2.4, z: 7.6, look: 0.95 };

  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1f5a, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(-3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff7ab8, 1.6); rim.position.set(4, 3, -4); scene.add(rim);

  // ---------- модель (по стилю кейса, см. case3d-styles.js) ----------
  const W = S.w, D = S.d, BASE = S.neon ? 0.12 : 0.04, BODY = S.h, LIDH = S.lidH;
  const TOP = BASE + BODY;
  const FLOOR = TOP - S.depth;
  const R = S.shape === 'crate' ? 0.24 : S.shape === 'suitcase' ? 0.2 : 0.12;

  const skinTex = S.skin ? skin(S.skin, S.shell, S.accent || S.trim) : {};
  const shellOpts = {
    color: skinTex.map ? 0xffffff : S.shell, map: skinTex.map || null,
    roughness: S.rough, metalness: S.metalness, clearcoat: S.clearcoat, clearcoatRoughness: 0.4,
    vertexColors: !!S.gradient
  };
  if (skinTex.emissiveMap) Object.assign(shellOpts, { emissiveMap: skinTex.emissiveMap, emissive: new THREE.Color(S.accent), emissiveIntensity: 1.2 });
  if (skinTex.bumpMap) Object.assign(shellOpts, { bumpMap: skinTex.bumpMap, bumpScale: 1.2 });
  const shell = new THREE.MeshPhysicalMaterial(shellOpts);
  const lidShell = S.lidGradient ? new THREE.MeshPhysicalMaterial({ ...shellOpts, vertexColors: true }) : shell;
  const trimSkin = S.skin === 'scuff' || S.skin === 'frost' ? skin(S.skin, S.trim) : {};
  const trim = new THREE.MeshPhysicalMaterial({
    color: trimSkin.map ? 0xffffff : S.trim, map: trimSkin.map || null, roughness: Math.min(1, S.rough + 0.08),
    metalness: S.metalness, clearcoat: S.clearcoat * 0.6, clearcoatRoughness: 0.5
  });
  const metal = new THREE.MeshStandardMaterial({ color: S.metal || '#c9ced6', roughness: 0.3, metalness: 0.85 });
  const neonColor = new THREE.Color(S.neon || S.glow || '#3D6BFF');
  const neon = new THREE.MeshStandardMaterial({ color: neonColor, emissive: neonColor, emissiveIntensity: 1, roughness: 0.3, toneMapped: false });
  const lightColor = new THREE.Color(S.light);
  const innerMat = new THREE.MeshStandardMaterial({ color: S.inner, roughness: 0.9, emissive: lightColor, emissiveIntensity: 0 });
  const lidArt = lidInside(S.lid, S.lidColor || S.inner, S.lidAccent || S.accent || S.light, S.lidText);
  const foamMat = new THREE.MeshStandardMaterial({
    map: lidArt.map, roughness: 0.9, emissive: lidArt.emissive ? 0xffffff : lightColor,
    emissiveMap: lidArt.emissive ? lidArt.map : null, emissiveIntensity: lidArt.emissive ? 0.9 : 0
  });

  const root = new THREE.Group();
  const squash = new THREE.Group();
  root.add(squash);
  scene.add(root);
  const add = (geo, mat, x, y, z, parent = squash) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const gradientize = (geo, y0, y1, [c0, c1]) => {
    const p = geo.attributes.position, col = new Float32Array(p.count * 3);
    const a = new THREE.Color(c0), b = new THREE.Color(c1), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { c.copy(a).lerp(b, clamp((p.getY(i) - y0) / (y1 - y0), 0, 1)); col.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  };

  // неон под дном
  if (S.neon) add(roundedBox(W - 0.14, BASE, D - 0.14, 0.05), neon, 0, BASE / 2, 0);
  // полый корпус: стенки + дно внутри
  const bodyGeo = trayGeo(W, D, BODY, S.wall, R, 0.06);
  if (S.gradient) gradientize(bodyGeo, 0, BODY, S.gradient);
  add(bodyGeo, shell, 0, BASE, 0);
  add(roundedBox(W - 2 * S.wall - 0.1, 0.06, D - 2 * S.wall - 0.1, 0.03), innerMat, 0, FLOOR - 0.03, 0);
  add(roundedBox(W - 2 * S.wall - 0.1, BODY - S.depth, D - 2 * S.wall - 0.1, 0.03), innerMat, 0, BASE + (BODY - S.depth) / 2, 0);

  // декоративные части по форме
  const corner = (x, y, z, s, parent) => add(roundedBox(s, s, s, s * 0.3), metal, x, y, z, parent);
  if (S.shape === 'crate') {
    add(trayGeo(W + 0.14, D + 0.14, 0.17, S.wall + 0.08, R + 0.04, 0.06), trim, 0, TOP - 0.17, 0);
    add(trayGeo(W + 0.08, D + 0.08, 0.2, S.wall + 0.05, R + 0.03, 0.06), trim, 0, BASE, 0);
    const ribH = BODY - 0.42, ribY = BASE + 0.2 + ribH / 2;
    const ribF = roundedBox(0.18, ribH, 0.1, 0.04), ribS = roundedBox(0.1, ribH, 0.18, 0.04), post = roundedBox(0.26, BODY - 0.3, 0.26, 0.09);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add(ribF, trim, sx * (W / 2 - 0.48), ribY, sz * (D / 2 + 0.025));
      add(ribS, trim, sx * (W / 2 + 0.025), ribY, sz * (D / 2 - 0.36));
      add(post, trim, sx * (W / 2 - 0.1), BASE + 0.15 + (BODY - 0.3) / 2, sz * (D / 2 - 0.1));
    }
    add(trayGeo(W + 0.03, D + 0.03, 0.045, 0.1, R + 0.01, 0.012), trim, 0, BASE + BODY * 0.47, 0);
  } else if (S.shape === 'trunk') {
    add(trayGeo(W + 0.12, D + 0.12, 0.16, S.wall + 0.07, R + 0.04, 0.05), trim, 0, TOP - 0.16, 0);
    add(trayGeo(W + 0.1, D + 0.1, 0.18, S.wall + 0.06, R + 0.04, 0.05), trim, 0, BASE, 0);
    if (S.corners) for (const sx of [-1, 1]) for (const sz of [-1, 1]) corner(sx * (W / 2 + 0.02), BASE + 0.12, sz * (D / 2 + 0.02), 0.26);
  } else {
    add(trayGeo(W + 0.05, D + 0.05, 0.08, S.wall + 0.04, R + 0.02, 0.03), metal, 0, TOP - 0.08, 0);
    if (S.corners) for (const sx of [-1, 1]) for (const sz of [-1, 1]) corner(sx * (W / 2 - 0.04), BASE + 0.12, sz * (D / 2 - 0.04), 0.3);
    if (S.handle) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 12, 28, Math.PI), metal);
      h.rotation.z = Math.PI; h.position.set(0, BASE + BODY * 0.62, D / 2 + 0.1); squash.add(h);
      for (const sx of [-1, 1]) add(roundedBox(0.16, 0.14, 0.12, 0.04), metal, sx * 0.34, BASE + BODY * 0.62, D / 2 + 0.05);
    }
  }

  // надпись спереди
  const frontY = S.shape === 'suitcase' ? BASE + BODY * 0.3 : BASE + BODY * 0.46;
  if (S.front) {
    const aspect = S.front.style === 'emblem' ? 1 : 2.2;
    const fw = S.front.style === 'emblem' ? 0.62 : S.shape === 'crate' ? 1.3 : Math.min(W * 0.72, 1.75);
    add(new THREE.PlaneGeometry(fw, fw / aspect), new THREE.MeshStandardMaterial({
      map: decal(S.front.text, S.front.style, S.front.color, aspect), transparent: true, roughness: 0.5,
      metalness: S.front.style === 'gold' || S.front.style === 'emblem' ? 0.6 : 0,
      emissive: S.front.style === 'graffiti' ? new THREE.Color(S.front.color) : 0x000000,
      emissiveMap: S.front.style === 'graffiti' ? decal(S.front.text, S.front.style, S.front.color, aspect) : null,
      emissiveIntensity: S.front.style === 'graffiti' ? 0.35 : 0
    }), 0, frontY, D / 2 + (S.shape === 'crate' ? 0.065 : 0.008));
  }

  // защёлки: ось внизу, при открытии откидываются вперёд
  const latches = [];
  const LATCH_X = S.shape === 'crate' ? 0.72 : 0.78;
  if (S.latches) {
    const latchGeo = roundedBox(0.2, 0.42, 0.07, 0.03);
    const zOff = S.shape === 'trunk' ? 0.1 : S.shape === 'suitcase' ? 0.06 : 0.1;
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * LATCH_X, TOP - 0.26, D / 2 + zOff);
      add(latchGeo, metal, 0, 0.21, 0, pivot);
      add(roundedBox(0.26, 0.12, 0.08, 0.03), metal, 0, -0.02, -0.02, pivot);
      squash.add(pivot);
      latches.push(pivot);
    }
  }

  // крышка: ось на заднем верхнем ребре
  const lidPivot = new THREE.Group();
  const LZ = D / 2 + (S.shape === 'crate' ? 0.07 : 0.05);
  lidPivot.position.set(0, TOP, -LZ);
  squash.add(lidPivot);
  const LW = W + (S.shape === 'crate' ? 0.14 : 0.1), LD = D + (S.shape === 'crate' ? 0.14 : 0.1);
  const lidRing = trayGeo(LW, LD, LIDH, S.wall + 0.06, R + 0.04, 0.06);
  const lidPlate = roundedBox(LW, 0.12, LD, 0.06);
  if (S.lidGradient) { gradientize(lidRing, 0, LIDH, S.lidGradient); gradientize(lidPlate, -0.06, 0.06, [S.lidGradient[1], S.lidGradient[1]]); }
  add(lidRing, lidShell, 0, 0, LZ, lidPivot);
  add(lidPlate, lidShell, 0, LIDH - 0.06, LZ, lidPivot);
  if (S.shape === 'crate') {
    add(trayGeo(W + 0.16, D + 0.16, 0.12, S.wall + 0.1, R + 0.05, 0.05), trim, 0, 0, LZ, lidPivot);
    add(roundedBox(W - 0.55, 0.07, D - 0.55, 0.035), trim, 0, LIDH + 0.01, LZ, lidPivot);
    for (const sx of [-1, 1]) add(roundedBox(0.18, 0.1, D + 0.18, 0.04), trim, sx * (W / 2 - 0.48), LIDH - 0.02, LZ, lidPivot);
  } else if (S.shape === 'trunk') {
    add(trayGeo(LW + 0.04, LD + 0.04, 0.12, S.wall + 0.08, R + 0.05, 0.04), trim, 0, 0, LZ, lidPivot);
    if (S.corners) for (const sx of [-1, 1]) for (const sz of [-1, 1]) corner(sx * (LW / 2), LIDH - 0.08, LZ + sz * (LD / 2), 0.24, lidPivot);
  } else {
    add(trayGeo(LW + 0.02, LD + 0.02, 0.07, S.wall + 0.05, R + 0.03, 0.03), metal, 0, 0, LZ, lidPivot);
    if (S.corners) for (const sx of [-1, 1]) for (const sz of [-1, 1]) corner(sx * (LW / 2 - 0.06), LIDH - 0.1, LZ + sz * (LD / 2 - 0.06), 0.3, lidPivot);
  }
  if (S.lidTop) {
    const lt = add(new THREE.PlaneGeometry(1.6, 1.6 / 2.2), new THREE.MeshStandardMaterial({
      map: decal(S.lidTop.text, S.lidTop.style, S.lidTop.color, 2.2), transparent: true, roughness: 0.5,
      emissive: new THREE.Color(S.lidTop.color), emissiveMap: decal(S.lidTop.text, S.lidTop.style, S.lidTop.color, 2.2), emissiveIntensity: 0.7
    }), 0, LIDH + 0.008, LZ, lidPivot);
    lt.rotation.x = -Math.PI / 2;
  }
  // внутренняя сторона крышки: картинка читается, когда крышка открыта
  const lidInner = add(new THREE.PlaneGeometry(W - 2 * S.wall - 0.1, D - 2 * S.wall - 0.1), foamMat, 0, LIDH - 0.125, LZ, lidPivot);
  lidInner.rotation.x = Math.PI / 2;

  // свечение со дна
  const lc = lightColor;
  const lrgba = a => `rgba(${Math.round(lc.r * 255)},${Math.round(lc.g * 255)},${Math.round(lc.b * 255)},${a})`;
  const glowTex = radial([[0, 'rgba(255,250,230,1)'], [0.35, lrgba(0.9)], [0.75, lrgba(0.45)], [1, lrgba(0)]]);
  const inside = add(new THREE.PlaneGeometry(W - 0.5, D - 0.5), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), 0, FLOOR + 0.01, 0);
  inside.rotation.x = -Math.PI / 2;
  const innerLight = new THREE.PointLight(lightColor, 0, 7, 1.6);
  innerLight.position.set(0, TOP + 0.3, 0.3);
  squash.add(innerLight);

  // луч света
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uAmt: { value: 0 }, uColor: { value: new THREE.Color(S.beam) } },
    vertexShader: `varying vec2 vUv; varying float vFace;
      void main(){ vUv = uv; vec3 n = normalize(normalMatrix * normal); vFace = abs(n.z);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime; uniform float uAmt; uniform vec3 uColor; varying vec2 vUv; varying float vFace;
      void main(){ float h = pow(1.0 - vUv.y, 1.7);
      float streak = 0.55 + 0.45 * sin(vUv.x * 62.0 + uTime * 1.7) * sin(vUv.x * 23.0 - uTime * 1.1);
      float a = h * pow(vFace, 1.4) * streak * uAmt * 0.8;
      gl_FragColor = vec4(uColor * a, a); }`
  });
  const beamGeo = new THREE.CylinderGeometry(1.25, 0.82, 4.2, 48, 1, true);
  beamGeo.translate(0, 2.1, 0);
  const beam = add(beamGeo, beamMat, 0, FLOOR, 0);
  beam.scale.set(1, 0.001, 1);
  beam.visible = false;

  // содержимое: лежит в кейсе как на картинке
  const pool = opts.pool || [];
  const picks = (S.pick || []).map(i => pool[i]).filter(Boolean);
  const spots = S.spots && S.spots.length === picks.length ? S.spots : (DEFAULT_SPOTS[picks.length] || DEFAULT_SPOTS[3]);
  const loader = new THREE.TextureLoader();
  const items = picks.map((src, i) => {
    const mat = new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const s = new THREE.Sprite(mat);
    loader.load(src, t => {
      t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true;
      const img = t.image; if (img && img.width && img.height) s.userData.aspect = img.width / img.height;
    });
    s.visible = false;
    s.renderOrder = 2;
    s.userData = { ...spots[i], phase: i * 2.1, aspect: 1 };
    squash.add(s);
    return s;
  });

  // искры
  const dotTex = radial([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.85)'], [1, 'rgba(255,255,255,0)']]);
  function particles(n, color, size, blending) {
    const pos = new Float32Array(n * 3).fill(-100);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: dotTex, color, size, transparent: true, depthWrite: false, blending, sizeAttenuation: true, toneMapped: false });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return { pts, pos, vel: new Float32Array(n * 3), life: new Float32Array(n), n, next: 0 };
  }
  const sparks = particles(110, 0xffe39a, 0.12, THREE.AdditiveBlending);
  squash.add(sparks.pts);
  const dust = particles(40, 0xe9edff, 0.2, THREE.NormalBlending);
  scene.add(dust.pts);
  function emit(sys, x, y, z, vx, vy, vz, life) {
    const i = sys.next; sys.next = (sys.next + 1) % sys.n;
    sys.pos.set([x, y, z], i * 3); sys.vel.set([vx, vy, vz], i * 3); sys.life[i] = life;
  }
  function stepParticles(sys, dt, grav, drag) {
    for (let i = 0; i < sys.n; i++) {
      if (sys.life[i] <= 0) continue;
      sys.life[i] -= dt;
      const k = i * 3;
      if (sys.life[i] <= 0) { sys.pos[k + 1] = -100; continue; }
      sys.vel[k + 1] -= grav * dt;
      const f = Math.exp(-drag * dt);
      sys.vel[k] *= f; sys.vel[k + 1] *= f; sys.vel[k + 2] *= f;
      sys.pos[k] += sys.vel[k] * dt; sys.pos[k + 1] += sys.vel[k + 1] * dt; sys.pos[k + 2] += sys.vel[k + 2] * dt;
    }
    sys.pts.geometry.attributes.position.needsUpdate = true;
  }

  // пол: тень и неоновый отсвет
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.2), new THREE.MeshBasicMaterial({
    map: radial([[0, 'rgba(5,6,25,0.75)'], [0.55, 'rgba(5,6,25,0.35)'], [1, 'rgba(5,6,25,0)']]), transparent: true, depthWrite: false
  }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; scene.add(shadow);
  const nc = neonColor;
  const hasFloorGlow = !!(S.neon || S.glow);
  const rgba = a => `rgba(${Math.round(nc.r * 255)},${Math.round(nc.g * 255)},${Math.round(nc.b * 255)},${a})`;
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.2), new THREE.MeshBasicMaterial({
    map: radial([[0, rgba(1)], [0.3, rgba(0.8)], [0.6, rgba(0.3)], [1, rgba(0)]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
  }));
  floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = 0.004; scene.add(floorGlow);

  // ---------- состояние и анимации ----------
  const REST = -0.42, FRONT = -0.22;
  const P = { y: 6, squash: 1, lid: 0, latch: 0, glow: 0, beam: 0, items: 0, cam: 0, shake: 0 };
  let rotY = REST + 2.4, vel = 0, tilt = 0, tiltTarget = 0;
  let state = 'hidden', seq = 0, camShake = 0, lastTouch = 0, nextPeek = 4;
  let time = 0, raf = 0, alive = true, last = performance.now();
  root.visible = false;

  const tweens = new Set();
  function tween(dur, fn, ease = E.lin) {
    return new Promise(res => tweens.add({ t: 0, dur, fn, ease, res }));
  }
  function kill() { for (const tw of tweens) tw.res(); tweens.clear(); }
  const wait = s => tween(s, () => { });
  const nearest = target => target + Math.round((rotY - target) / (Math.PI * 2)) * Math.PI * 2;

  function landDust(power) {
    for (let i = 0; i < Math.round(26 * power); i++) {
      const a = Math.random() * Math.PI * 2, sp = (1.2 + Math.random() * 1.6) * power;
      emit(dust, Math.cos(a) * 1.3, 0.08 + Math.random() * 0.15, Math.sin(a) * 0.9, Math.cos(a) * sp, 0.5 + Math.random() * 0.8, Math.sin(a) * sp * 0.7, 0.5 + Math.random() * 0.35);
    }
    camShake = power;
  }

  async function drop() {
    const my = ++seq; kill();
    Object.assign(P, { y: 5.6, squash: 1, lid: 0, latch: 0, glow: 0, beam: 0, items: 0, cam: 0, shake: 0 });
    root.visible = true;
    state = 'dropping';
    const r0 = REST + 2.4 + Math.random() * 0.6;
    rotY = r0; vel = 0;
    await tween(0.6, (e, p) => { P.y = lerp(5.6, 0, e); rotY = lerp(r0, REST, E.outCubic(p)); }, E.inQuad);
    if (my !== seq) return;
    landDust(1); onLand(1);
    await tween(0.8, (_, p) => {
      P.y = p < 0.4 ? Math.sin(Math.PI * p / 0.4) * 0.32 : 0;
      P.squash = 1 - 0.24 * Math.exp(-6.5 * p) * Math.cos(p * 17);
    });
    if (my !== seq) return;
    P.squash = 1; P.y = 0;
    state = 'idle'; lastTouch = time; nextPeek = time + 3.5;
  }

  function hop() {
    if (state !== 'idle' || tweens.size) return;
    const my = seq;
    tween(0.6, (_, p) => {
      if (my !== seq) return;
      P.y = p < 0.45 ? Math.sin(Math.PI * p / 0.45) * 0.28 : 0;
      P.squash = 1 - 0.14 * Math.exp(-6 * p) * Math.cos(p * 16 + 1.2);
      P.latch = p < 0.45 ? Math.sin(Math.PI * p / 0.45) * 0.25 : 0;
    }).then(() => { if (my === seq) { P.y = 0; P.squash = 1; P.latch = 0; landDust(0.4); onLand(0.4); } });
    vel += (Math.random() < 0.5 ? -1 : 1) * 5;
  }

  function peek() {
    const my = seq;
    tween(0.7, (_, p) => {
      if (my !== seq) return;
      const k = Math.sin(Math.PI * p);
      P.lid = 0.09 * k; P.glow = 0.55 * k; P.latch = 0.18 * k;
    }).then(() => { if (my === seq) { P.lid = 0; P.glow = 0; P.latch = 0; } });
  }

  // Пока сервер думает — кейс трясётся от нетерпения
  function charge() {
    const my = ++seq; kill();
    state = 'charging';
    const s = { ...P }, r0 = rotY, r1 = nearest(FRONT);
    vel = 0;
    tween(0.25, e => { P.lid = s.lid * (1 - e); P.items = s.items * (1 - e); P.beam = s.beam * (1 - e); P.glow = s.glow * (1 - e); P.latch = s.latch * (1 - e); P.cam = s.cam * (1 - e); P.y = s.y * (1 - e); });
    tween(0.45, e => { rotY = lerp(r0, r1, e); }, E.outCubic);
    tween(0.35, e => { if (my === seq) P.shake = e; });
  }
  function calm() {
    const my = ++seq; kill();
    tween(0.3, e => { P.shake = 1 - e; }).then(() => { if (my === seq) { P.shake = 0; state = 'idle'; lastTouch = time; } });
  }

  // Открытие: защёлки, крышка, свет, предметы. Промис — когда пора показать ленту.
  async function burst() {
    const my = ++seq; kill();
    state = 'open';
    const sh = P.shake;
    tween(0.12, e => { P.shake = sh * (1 - e); });
    onOpen();
    tween(0.2, e => { P.latch = e; }, E.outBack);
    await wait(0.1);
    if (my !== seq) return;
    tween(0.5, (_, p) => {
      P.y = p < 0.34 ? Math.sin(Math.PI * p / 0.34) * 0.24 : 0;
      P.squash = 1 - 0.2 * Math.exp(-6 * p) * Math.cos(p * 15);
    });
    tween(0.6, e => { P.lid = e; }, E.outBack);
    tween(0.35, e => { P.glow = e; });
    beam.visible = true;
    tween(0.7, e => { P.beam = e; }, E.outCubic);
    tween(0.8, e => { P.cam = e; }, E.inOutCubic);
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 0.7, up = 3 + Math.random() * 3.5;
      emit(sparks, Math.cos(a) * r, FLOOR + 0.2, Math.sin(a) * r * 0.6, Math.cos(a) * (0.6 + Math.random() * 1.6), up, Math.sin(a) * (0.4 + Math.random()), 0.8 + Math.random() * 0.7);
    }
    await wait(0.12);
    if (my !== seq) return;
    tween(0.95, e => { P.items = e; }, E.outBack);
    await wait(0.6);
    if (my !== seq) return;
    // луч гаснет до мягкого свечения, чтобы было видно рисунок в крышке
    tween(1.4, e => { if (my === seq) P.beam = 1 - 0.7 * e; }, E.inOutCubic);
  }

  async function reset() {
    const my = ++seq; kill();
    state = 'closing';
    const s = { ...P };
    tween(0.35, e => { P.items = s.items * (1 - e); }, E.inQuad);
    tween(0.45, e => { P.beam = s.beam * (1 - e); P.glow = s.glow * (1 - e); P.cam = s.cam * (1 - e); P.shake = 0; });
    await wait(0.22);
    if (my !== seq) return;
    await tween(0.3, e => { P.lid = s.lid * (1 - e); }, E.inQuad);
    if (my !== seq) return;
    landDust(0.35); onLand(0.5);
    tween(0.22, e => { P.latch = s.latch * (1 - e); }, E.inQuad);
    await tween(0.45, (_, p) => { P.squash = 1 - 0.1 * Math.exp(-7 * p) * Math.cos(p * 18); });
    if (my !== seq) return;
    P.squash = 1; beam.visible = false;
    state = 'idle'; lastTouch = time; nextPeek = time + 4;
  }

  // ---------- пальцем ----------
  let drag = null;
  function down(e) {
    if (state === 'hidden') return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), tLast: performance.now(), moved: 0 };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
    vel = 0;
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const now = performance.now();
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
    const dt = Math.max(0.008, (now - drag.tLast) / 1000);
    const d = dx * 0.012;
    rotY += d;
    vel = lerp(vel, d / dt, 0.5);
    tiltTarget = clamp(tiltTarget + dy * 0.004, -0.22, 0.28);
    drag.x = e.clientX; drag.y = e.clientY; drag.tLast = now;
    if (drag.moved > 6) { lastTouch = time; onTouch(); }
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = drag.moved < 8 && performance.now() - drag.t0 < 350;
    if (performance.now() - drag.tLast > 90) vel = 0;
    drag = null; tiltTarget = 0;
    lastTouch = time;
    if (tap) { onTap(); hop(); }
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  // ---------- размер ----------
  function resize() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = Math.max(1, 1.35 / camera.aspect);
    CAM.z = 7.6 * fit; CAM.y = 2.4 * Math.min(fit, 1.25);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // ---------- кадр ----------
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; time += dt;

    for (const tw of [...tweens]) {
      tw.t += dt;
      const p = Math.min(1, tw.t / tw.dur);
      tw.fn(tw.ease(p), p);
      if (p >= 1) { tweens.delete(tw); tw.res(); }
    }

    if (!drag && state !== 'charging') {
      rotY += vel * dt;
      vel *= Math.exp(-2.6 * dt);
      if (state === 'idle' && time - lastTouch > 2.6 && Math.abs(vel) < 0.3) {
        rotY += (nearest(REST) - rotY) * (1 - Math.exp(-1.4 * dt));
      }
    }
    if (state === 'idle' && !drag && !tweens.size && time > nextPeek && time - lastTouch > 3) { peek(); nextPeek = time + 5 + Math.random() * 3; }
    tilt += (tiltTarget - tilt) * (1 - Math.exp(-8 * dt));

    const sway = state === 'idle' && !drag ? Math.sin(time * 0.8) * 0.05 : 0;
    root.position.y = P.y;
    root.rotation.set(tilt, rotY + sway, 0);
    if (P.shake > 0) {
      root.rotation.z = Math.sin(time * 41) * 0.04 * P.shake;
      root.position.x = Math.sin(time * 53) * 0.03 * P.shake;
    } else root.position.x = 0;
    const s = P.squash * (P.shake > 0 ? 1 - 0.035 * P.shake * (0.5 + 0.5 * Math.sin(time * 22)) : 1);
    squash.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));

    lidPivot.rotation.x = -S.lidOpen * P.lid + (P.shake > 0 ? Math.abs(Math.sin(time * 33)) * -0.05 * P.shake : 0);
    latches.forEach((l, i) => { l.rotation.x = 2.5 * P.latch + (P.shake > 0 ? Math.sin(time * 47 + i) * 0.12 * P.shake : 0); });

    inside.material.opacity = clamp(P.glow, 0, 1);
    innerLight.intensity = S.lightPower * P.glow + (P.beam > 0 ? Math.sin(time * 9) * 0.6 * P.glow : 0);
    innerMat.emissiveIntensity = 0.35 * P.glow;
    foamMat.emissiveIntensity = lidArt.emissive ? 0.9 : 0.12 * P.glow;
    beamMat.uniforms.uTime.value = time;
    beamMat.uniforms.uAmt.value = clamp(P.beam, 0, 1.2);
    beam.scale.set(lerp(0.6, 1, P.beam), Math.max(0.001, P.beam), lerp(0.6, 1, P.beam));
    beam.visible = P.beam > 0.002;
    neon.emissiveIntensity = 1 + 0.5 * P.glow + (P.shake > 0 ? Math.sin(time * 30) * 0.8 * P.shake : 0);

    items.forEach(sp => {
      const k = P.items, u = sp.userData;
      sp.visible = k > 0.01;
      if (!sp.visible) return;
      const kk = clamp(k, 0, 1.2);
      const bob = Math.sin(time * 1.9 + u.phase) * 0.05 * clamp(k, 0, 1);
      sp.position.set(u.x * (0.6 + 0.4 * kk), lerp(FLOOR - 0.2, TOP + u.y, k) + bob, u.z);
      const sc = u.s * clamp(k * 1.15, 0, 1.12);
      sp.scale.set(sc * Math.min(1, u.aspect), sc / Math.max(1, u.aspect), 1);
      sp.material.opacity = clamp(k * 2.5, 0, 1);
      sp.material.rotation = u.rot + Math.sin(time * 1.3 + u.phase) * 0.06;
    });

    if (state === 'open' && P.beam > 0.5 && Math.random() < dt * 30) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 0.8;
      emit(sparks, Math.cos(a) * r, FLOOR + 0.2, Math.sin(a) * r * 0.6, (Math.random() - 0.5) * 0.4, 0.9 + Math.random() * 1.3, (Math.random() - 0.5) * 0.3, 1.4 + Math.random());
    }
    stepParticles(sparks, dt, 1.4, 0.9);
    stepParticles(dust, dt, 1.2, 3.2);
    dust.pts.material.opacity = 0.75;

    const air = clamp(P.y / 5, 0, 1);
    shadow.scale.setScalar(lerp(1, 0.35, air) / Math.sqrt(P.squash));
    shadow.material.opacity = lerp(1, 0.15, air);
    floorGlow.scale.setScalar(lerp(1, 0.4, air) * (1 + 0.1 * P.glow));
    floorGlow.visible = hasFloorGlow;
    floorGlow.material.opacity = Math.min(1, lerp(S.neon ? 1 : 0.55, 0.1, air) + 0.15 * P.glow);

    camShake *= Math.exp(-7 * dt);
    const cz = CAM.z - 1.0 * P.cam, cy = CAM.y + 0.35 * P.cam;
    camera.position.set(Math.sin(time * 61) * 0.05 * camShake, cy + Math.sin(time * 47) * 0.04 * camShake, cz);
    camera.lookAt(0, CAM.look + 0.45 * P.cam, 0);

    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  function dispose() {
    alive = false; ++seq; kill();
    cancelAnimationFrame(raf);
    ro.disconnect();
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up);
    canvas.removeEventListener('pointercancel', up);
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) { for (const k of Object.keys(m)) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }
    });
    if (scene.environment) scene.environment.dispose();
    renderer.dispose();
    try { renderer.forceContextLoss(); } catch (_) { }
    canvas.remove();
  }

  return { drop, charge, calm, burst, reset, dispose, get state() { return state; } };
}
