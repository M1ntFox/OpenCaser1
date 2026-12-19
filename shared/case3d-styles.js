// Вид каждого 3D-кейса — по его картинке в images/case_*/case_*.png.
//
// shape:  crate — пластиковый ящик с рёбрами и неоном снизу
//         trunk — сундук с бортиком, защёлками и уголками
//         suitcase — чемодан с ручкой и металлическими уголками
// pick:   какие предметы лежат внутри: номера в пуле кейса (catalog.js) — слева, по центру сзади, справа
// spots:  своя раскладка предметов (x, y над бортиком, z, размер s, наклон rot), иначе стандартная
// skin:   узор корпуса: scuff, graffiti, blocks, circuit, frost, stripes, ornament, chevron, metal
// lid:    что внутри крышки: foam, matrix, beach, graffiti, vi, snoop, screen, circuit, stripes, blocks, plain
// front / lidTop: надпись { text, style: graffiti | gold | print | emblem, color }

const CRATE = {
  shape: 'crate', w: 2.5, d: 1.7, h: 1.08, lidH: 0.46, depth: 0.7, wall: 0.17, lidOpen: 1.78,
  shell: '#1c2139', trim: '#151a2e', inner: '#20253f', rough: 0.68, clearcoat: 0.15, metalness: 0.04,
  skin: 'scuff', lid: 'foam', lidColor: '#1a1f36',
  neon: '#2F5BFF', glow: null, beam: '#b9ccff', light: '#8ea6ff', lightPower: 5
};
const TRUNK = {
  shape: 'trunk', w: 2.5, d: 1.65, h: 1.0, lidH: 0.4, depth: 0.66, wall: 0.15, lidOpen: 1.85,
  rough: 0.5, clearcoat: 0.35, metalness: 0.05, skin: 'scuff', lid: 'plain',
  metal: '#c9ced6', latches: true, corners: true,
  neon: null, glow: null, beam: '#ffe2a6', light: '#ffd08a', lightPower: 6
};
const SUITCASE = {
  shape: 'suitcase', w: 2.5, d: 1.6, h: 0.92, lidH: 0.6, depth: 0.62, wall: 0.13, lidOpen: 1.9,
  rough: 0.55, clearcoat: 0.25, metalness: 0.05, skin: 'stripes', lid: 'stripes',
  metal: '#c99a45', latches: true, corners: true, handle: true,
  neon: null, glow: null, beam: '#ffe9b0', light: '#ffd690', lightPower: 6
};

export const STYLES = {
  // ---------- ящики с неоном ----------
  bomj: {
    ...CRATE, pick: [3, 0, 5],
    spots: [
      { x: -0.92, y: 0.12, z: 0.18, s: 1.5, rot: 0.32 },
      { x: 0.02, y: 0.78, z: -0.45, s: 1.2, rot: 0.08 },
      { x: 0.88, y: 0.2, z: 0.22, s: 1.42, rot: -0.1 }
    ]
  },
  standart: {
    ...TRUNK, pick: [3, 5, 6], shell: '#a3561c', trim: '#6e3710', inner: '#4a240a', metal: '#e0b64a',
    skin: 'scuff', rough: 0.45, clearcoat: 0.5, lid: 'plain', lidColor: '#b8631f', latches: false,
    glow: '#ffb52a', beam: '#ffe6ae', light: '#ffcf7a',
    front: { text: 'POOR', style: 'graffiti', color: '#ffe27a' },
    spots: [{ x: -0.64, y: 0.3, z: 0.14, s: 1.25, rot: 0.06 }, { x: 0.02, y: 0.62, z: -0.3, s: 1.5, rot: 0 }, { x: 0.64, y: 0.28, z: 0.16, s: 1.2, rot: -0.04 }]
  },
  romance: {
    ...TRUNK, pick: [3, 2, 5], shell: '#8f1f33', trim: '#5e1222', inner: '#430c18', metal: '#f0c8d0',
    skin: 'scuff', rough: 0.45, clearcoat: 0.5, lid: 'plain', lidColor: '#a32540', latches: false,
    glow: '#ff4766', beam: '#ffd2da', light: '#ff9fb0',
    front: { text: 'LOVE', style: 'graffiti', color: '#ffb3c4' },
    spots: [{ x: -0.64, y: 0.3, z: 0.14, s: 1.25, rot: 0.06 }, { x: 0.02, y: 0.62, z: -0.3, s: 1.5, rot: 0 }, { x: 0.64, y: 0.28, z: 0.16, s: 1.2, rot: -0.04 }]
  },
  manager: {
    ...TRUNK, pick: [2, 8, 6], shell: '#1c6f78', trim: '#124a52', inner: '#0d383f', metal: '#b8dfe4',
    skin: 'scuff', rough: 0.45, clearcoat: 0.5, lid: 'plain', lidColor: '#1f808b', latches: false,
    glow: '#38f2ff', beam: '#d2fbff', light: '#93f0ff',
    front: { text: 'BOSS', style: 'graffiti', color: '#7dfbff' },
    spots: [{ x: -0.64, y: 0.3, z: 0.14, s: 1.25, rot: 0.06 }, { x: 0.02, y: 0.62, z: -0.3, s: 1.5, rot: 0 }, { x: 0.64, y: 0.28, z: 0.16, s: 1.2, rot: -0.04 }]
  },
  rich: {
    ...TRUNK, pick: [1, 0, 7], shell: '#2a2415', trim: '#1a160c', inner: '#1d180c', metal: '#d9ae4a',
    skin: 'scuff', rough: 0.45, clearcoat: 0.5, lid: 'plain', lidColor: '#4a3a14', latches: false,
    glow: '#ffb81f', beam: '#ffeab0', light: '#ffd67a',
    front: { text: 'RICH', style: 'graffiti', color: '#ffd24a' },
    spots: [{ x: -0.64, y: 0.3, z: 0.14, s: 1.25, rot: 0.06 }, { x: 0.02, y: 0.62, z: -0.3, s: 1.5, rot: 0 }, { x: 0.64, y: 0.28, z: 0.16, s: 1.2, rot: -0.04 }]
  },
  bourgeois: {
    ...CRATE, pick: [1, 3, 7], shell: '#1f3f86', trim: '#18326c', inner: '#1a2f63', lidColor: '#1c3878',
    rough: 0.5, clearcoat: 0.35, beam: '#cfe0ff', light: '#a8c2ff'
  },
  lux: {
    ...CRATE, pick: [0, 3, 6], shell: '#211a36', trim: '#18122a', inner: '#1c1630', lidColor: '#1d1730',
    neon: '#7a3cff', rough: 0.45, clearcoat: 0.5, beam: '#ffc8f0', light: '#e7a6ff'
  },
  chernuar: {
    ...CRATE, pick: [4, 1, 7], shell: '#17181c', trim: '#0e0f12', inner: '#13261a',
    neon: null, glow: '#1fbf5a', lid: 'matrix', beam: '#9dffc0', light: '#5dff9a',
    front: { text: 'case battle', style: 'print', color: '#ffffff' }
  },
  frosty: {
    ...CRATE, pick: [2, 3, 1], shell: '#3a4250', trim: '#5d6878', inner: '#2c3440', lidColor: '#3a4452',
    skin: 'frost', lid: 'plain', neon: '#ff5a1f', rough: 0.6, clearcoat: 0.4,
    beam: '#d8f2ff', light: '#9fdcff', lightPower: 6
  },

  // ---------- сундуки ----------
  night: {
    ...TRUNK, pick: [3, 5, 0], shell: '#0f1a1f', trim: '#0a1215', inner: '#0b1417',
    skin: 'graffiti', accent: '#22d6cf', lid: 'plain', lidColor: '#10191d', metal: '#9aa3ab',
    glow: '#22d6cf', beam: '#a8fff9', light: '#5ff3ea',
    front: { text: 'Night', style: 'graffiti', color: '#22d6cf' },
    lidTop: { text: 'Night', style: 'graffiti', color: '#22d6cf' },
    spots: [{ x: -0.85, y: 0.32, z: -0.05, s: 1.35, rot: 0.08 }, { x: 0.05, y: 0.02, z: 0.35, s: 0.8, rot: -0.1 }, { x: 0.82, y: 0.3, z: 0.1, s: 1.4, rot: -0.08 }]
  },
  summer: {
    ...TRUNK, pick: [1, 0, 6], shell: '#1e6fd9', trim: '#1858b0', inner: '#1a5fc0',
    rough: 0.35, clearcoat: 0.7, latches: false, corners: false, lid: 'beach',
    glow: '#3da0ff', beam: '#fff2b8', light: '#ffe08a',
    spots: [{ x: -0.95, y: 0.12, z: 0.2, s: 1.2, rot: 0.15 }, { x: 0.0, y: 0.6, z: -0.3, s: 1.65, rot: 0 }, { x: 0.82, y: 0.15, z: 0.25, s: 1.25, rot: -0.1 }]
  },
  pink: {
    ...TRUNK, pick: [1, 7, 2], shell: '#f0679f', trim: '#d9558a', inner: '#e65a93',
    rough: 0.38, clearcoat: 0.6, latches: false, corners: false, lid: 'plain', lidColor: '#f58ab5',
    glow: '#ff6fb0', beam: '#ffd6ea', light: '#ffb3d6',
    spots: [{ x: -0.85, y: 0.15, z: 0.2, s: 1.15, rot: 0.1 }, { x: 0.05, y: 0.62, z: -0.3, s: 1.7, rot: 0 }, { x: 0.85, y: 0.12, z: 0.25, s: 1.15, rot: -0.1 }]
  },
  pepe: {
    ...TRUNK, pick: [4, 1, 3], shell: '#d63a32', trim: '#b52d27', inner: '#7a1f1b', metal: '#c0c6cc',
    rough: 0.4, clearcoat: 0.5, lid: 'graffiti', lidColor: '#3a3f45', lidAccent: '#7ee0c9', lidText: 'Pepe',
    glow: '#ff5a4a', beam: '#fff0c0', light: '#ffcf8a',
    front: { text: 'Nft', style: 'graffiti', color: '#62e0b4' }
  },
  snoop: {
    ...TRUNK, pick: [1, 12, 0], shell: '#1f4a35', trim: '#173a29', inner: '#163324', metal: '#c9a14a',
    skin: 'ornament', accent: '#d9b25a', lid: 'snoop', lidColor: '#183d2b', lidAccent: '#e0b84f', lidText: 'Snoop',
    glow: '#3ccf7a', beam: '#ffe9a6', light: '#ffd27a',
    front: { text: 'Snoop', style: 'gold', color: '#e0b84f' }
  },
  sweet: {
    ...TRUNK, pick: [0, 1, 4], shell: '#b0406f', trim: '#7a2549', inner: '#5a1a38', metal: '#ffe3a0',
    skin: 'scuff', rough: 0.45, clearcoat: 0.5, lid: 'plain', lidColor: '#c2547f', latches: false,
    glow: '#ff6a9c', beam: '#ffd6e4', light: '#ffa9c6',
    front: { text: 'SWEET', style: 'graffiti', color: '#fff0a8' },
    spots: [{ x: -0.64, y: 0.3, z: 0.14, s: 1.25, rot: 0.06 }, { x: 0.02, y: 0.62, z: -0.3, s: 1.5, rot: 0 }, { x: 0.64, y: 0.28, z: 0.16, s: 1.2, rot: -0.04 }]
  },
  winter: {
    ...TRUNK, pick: [3, 0, 5], shell: '#3f6f9c', trim: '#27496c', inner: '#1c3a5a', metal: '#dcecf8',
    skin: 'frost', rough: 0.45, clearcoat: 0.5, lid: 'plain', lidColor: '#3a6a98', latches: false,
    glow: '#4fc4ff', beam: '#dff4ff', light: '#a9dcff',
    front: { text: 'WINTER', style: 'graffiti', color: '#8fe6ff' },
    spots: [{ x: -0.64, y: 0.3, z: 0.14, s: 1.25, rot: 0.06 }, { x: 0.02, y: 0.62, z: -0.3, s: 1.5, rot: 0 }, { x: 0.64, y: 0.28, z: 0.16, s: 1.2, rot: -0.04 }]
  },
  magic: {
    ...TRUNK, pick: [2, 1, 3], shell: '#43227a', trim: '#2a1450', inner: '#220f44', metal: '#8d7ab0',
    skin: 'scuff', rough: 0.45, clearcoat: 0.5, lid: 'plain', lidColor: '#4a2688', latches: false,
    glow: '#6dff4a', beam: '#dcffd0', light: '#b0ff9a',
    front: { text: 'MAGIC', style: 'graffiti', color: '#8dff6a' },
    spots: [{ x: -0.64, y: 0.3, z: 0.14, s: 1.25, rot: 0.06 }, { x: 0.02, y: 0.62, z: -0.3, s: 1.5, rot: 0 }, { x: 0.64, y: 0.28, z: 0.16, s: 1.2, rot: -0.04 }]
  },
  shiny: {
    ...TRUNK, pick: [1, 0, 6], shell: '#1d5a3c', trim: '#123a27', inner: '#0f3322', metal: '#e0b64a',
    skin: 'metal', rough: 0.45, clearcoat: 0.5, lid: 'plain', lidColor: '#226b48', latches: false,
    glow: '#ffc23a', beam: '#ffeeb8', light: '#ffd98a',
    front: { text: 'SHINY', style: 'graffiti', color: '#ffd24a' },
    spots: [{ x: -0.64, y: 0.3, z: 0.14, s: 1.25, rot: 0.06 }, { x: 0.02, y: 0.62, z: -0.3, s: 1.5, rot: 0 }, { x: 0.64, y: 0.28, z: 0.16, s: 1.2, rot: -0.04 }]
  },
  legends: {
    ...TRUNK, pick: [2, 1, 12], shell: '#16224a', trim: '#0c1430', inner: '#101b45', metal: '#d9ae4a',
    skin: 'metal', metalness: 0.4, rough: 0.38, clearcoat: 0.7, lid: 'plain', lidColor: '#1b2c6b', latches: false,
    glow: '#ffc23a', beam: '#ffe9ae', light: '#ffd67a', lightPower: 7,
    front: { text: 'LEGENDS', style: 'graffiti', color: '#ffc83a' },
    lidTop: { text: 'LEGENDS', style: 'graffiti', color: '#ffc83a' },
    spots: [{ x: -0.64, y: 0.3, z: 0.14, s: 1.25, rot: 0.06 }, { x: 0.02, y: 0.66, z: -0.3, s: 1.65, rot: 0 }, { x: 0.64, y: 0.28, z: 0.16, s: 1.2, rot: -0.04 }]
  },
  dogs: {
    ...TRUNK, pick: [2, 0, 3], shell: '#2b151a', trim: '#170b0e', inner: '#2a0a10', metal: '#b3202c',
    skin: 'metal', metalness: 0.35, rough: 0.42, clearcoat: 0.6, lid: 'plain', lidColor: '#3a0c14', latches: false,
    glow: '#ff2a35', beam: '#ffb9a8', light: '#ff8a70', lightPower: 7,
    front: { text: 'DOGS', style: 'graffiti', color: '#ff3b45' },
    lidTop: { text: 'DOGS', style: 'graffiti', color: '#ff3b45' },
    spots: [{ x: -0.6, y: 0.3, z: 0.14, s: 1.35, rot: 0.06 }, { x: 0.02, y: 0.66, z: -0.3, s: 1.7, rot: 0 }, { x: 0.62, y: 0.28, z: 0.16, s: 1.3, rot: -0.04 }]
  },
  minicraft: {
    ...TRUNK, pick: [5, 4, 1], shell: '#2f7a22', trim: '#2a5a1e', inner: '#5b2a7a', metal: '#d4a63c',
    skin: 'blocks', lid: 'blocks', lidColor: '#3f8a2c', rough: 0.85, clearcoat: 0,
    glow: '#6bdc3c', beam: '#e6ffb0', light: '#c7ff7a',
    spots: [{ x: -0.85, y: 0.05, z: 0.25, s: 1.2, rot: 0 }, { x: 0.15, y: 0.6, z: -0.3, s: 1.7, rot: 0 }, { x: 0.85, y: 0.05, z: 0.3, s: 1.0, rot: -0.1 }]
  },
  gta6: {
    ...TRUNK, pick: [0, 2, 1], gradient: ['#ff8a5c', '#c03ad6'], lidGradient: ['#7a2fd6', '#2f5ae0'],
    shell: '#e0559a', trim: '#8a2fb0', inner: '#2a1440', metal: '#c9a14a',
    rough: 0.35, clearcoat: 0.7, skin: null, lid: 'vi', lidText: 'VI',
    glow: '#ff4fa0', beam: '#ffd0f0', light: '#ff9ad8',
    spots: [{ x: -0.8, y: 0.45, z: 0.05, s: 1.55, rot: 0.04 }, { x: 0.0, y: 0.2, z: -0.25, s: 1.2, rot: 0 }, { x: 0.8, y: 0.45, z: 0.1, s: 1.55, rot: -0.04 }]
  },
  mechta: {
    ...TRUNK, pick: [4, 0, 2], shell: '#c9a24a', trim: '#a8873a', inner: '#1a1a1e', metal: '#e0c070',
    skin: 'metal', metalness: 0.85, rough: 0.32, clearcoat: 0.3, latches: false, corners: false,
    lid: 'screen', glow: '#ffcf5a', beam: '#fff0c0', light: '#ffd98a',
    front: { text: '₿', style: 'emblem', color: '#d9b45a' }
  },
  dornado: {
    ...TRUNK, pick: [4, 3, 0, 1], shell: '#1a1325', trim: '#120d1a', inner: '#140f1d', metal: '#8a7aa8',
    skin: 'circuit', accent: '#a34dff', lid: 'screen', latches: false, corners: false,
    glow: '#a34dff', beam: '#e6c8ff', light: '#c18aff',
    spots: [{ x: -0.95, y: 0.3, z: 0.12, s: 1.3, rot: 0.12 }, { x: -0.32, y: 0.42, z: -0.12, s: 1.35, rot: 0.04 }, { x: 0.32, y: 0.42, z: -0.12, s: 1.35, rot: -0.04 }, { x: 0.95, y: 0.3, z: 0.12, s: 1.3, rot: -0.12 }]
  },

  // ---------- чемоданы ----------
  ton: {
    ...SUITCASE, pick: [1, 2, 0], shell: '#e8b84a', trim: '#c9952f', inner: '#b98a2e', lidColor: '#e3b247',
    glow: '#ffcf5a'
  },
  ton_whale: {
    ...SUITCASE, pick: [0, 4, 1], shell: '#a9b8e8', trim: '#8b9bd0', inner: '#7f8fc6', lidColor: '#a3b2e4',
    glow: '#8fb0ff', beam: '#e0eaff', light: '#b9cdff'
  },
  superhero: {
    ...SUITCASE, pick: [3, 2, 1], shell: '#24418f', trim: '#1a3272', inner: '#1d3575', lidColor: '#22408a',
    skin: 'chevron', accent: '#4f6fd0', lid: 'plain', metal: '#d4a64a',
    glow: '#4f7bff', beam: '#d8e4ff', light: '#a9c0ff'
  }
};

export const DEFAULT_STYLE = { ...CRATE, pick: [0, 1, 2] };

export const DEFAULT_SPOTS = {
  1: [{ x: 0, y: 0.45, z: 0, s: 1.4, rot: 0 }],
  2: [{ x: -0.6, y: 0.3, z: 0.05, s: 1.35, rot: 0.1 }, { x: 0.6, y: 0.3, z: 0.05, s: 1.35, rot: -0.1 }],
  3: [{ x: -0.85, y: 0.22, z: 0.12, s: 1.3, rot: 0.14 }, { x: 0.02, y: 0.55, z: -0.35, s: 1.3, rot: 0 }, { x: 0.85, y: 0.22, z: 0.15, s: 1.3, rot: -0.12 }],
  4: [{ x: -0.95, y: 0.3, z: 0.12, s: 1.2, rot: 0.12 }, { x: -0.32, y: 0.45, z: -0.15, s: 1.2, rot: 0 }, { x: 0.32, y: 0.45, z: -0.15, s: 1.2, rot: 0 }, { x: 0.95, y: 0.3, z: 0.12, s: 1.2, rot: -0.12 }]
};
