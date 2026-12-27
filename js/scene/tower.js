// Spinel's tower: an original art deco skyscraper with stone ribs, metal panels,
// stepped shoulders and a lit crown.
import * as THREE from 'three';
import { Batch, canvasTexture, seeded } from './kit.js';
import { CORNER, FLOOR, PITCH, PODIUM, ROOMS, TOWER, WINDOW } from './layout.js';

const EDGE = CORNER - PITCH * 1.5; // from the corner of a front to its first window bay
const STONE = '#ffffff';

export function buildTower(m, content, quality) {
  const group = new THREE.Group(), body = new Batch(), rnd = seeded(17);
  const many = { panel: [], frame: [], lit: [], dim: [], dark: [], tallFrame: [], tallLit: [], tallDim: [] };
  const place = new THREE.Matrix4(), turn = new THREE.Matrix4();

  // windows that belong to rooms are built by the rooms themselves
  const taken = new Set();
  for (const [id, r] of Object.entries(ROOMS)) if (r.y >= 0) for (const face of ['front', 'left']) for (let c = 0; c < 3; c++) taken.add(`${id === 'lobby' ? 'podium' : 'shaft'}-${face}:${r.number}:${c}`);

  // One side of a building: ribs from bottom to top, with windows and metal panels between them.
  // It starts at its corner (x, z) and runs right (front) or backwards (left).
  const front = (name, { x, z, y0, first, floors, length, side = 'front', accent = 3, cap = 1.1 }) => {
    const left = side === 'left', dir = left ? -1 : 1, cols = Math.floor((length - EDGE * 2 + 0.01) / PITCH);
    turn.makeRotationY(left ? -Math.PI / 2 : 0).setPosition(x, 0, z);
    const top = y0 + floors * FLOOR, height = top - y0;
    const add = (list, u, y, d, sx = 1, sy = 1) => list.push(new THREE.Matrix4().multiplyMatrices(turn, place.makeScale(sx, sy, 1).setPosition(u * dir, y, d)));
    const rib = (u, w, d, h = height, out = 0) => {
      const g = new THREE.BoxGeometry(w, h, d + out);
      g.applyMatrix4(place.makeTranslation(u * dir, y0 + h / 2, (out - d) / 2)); g.applyMatrix4(turn);
      body.add(g, m.limestone, { color: STONE });
    };
    const start = left ? 0.45 : 0, first0 = EDGE + 0.4;
    rib((start + first0) / 2, first0 - start, 0.45, height + cap * 0.55);
    for (let c = 1; c < cols; c++) {
      const u = EDGE + c * PITCH, big = c % accent === 0;
      rib(u, 0.8, 0.45);
      rib(u, big ? 0.46 : 0.2, 0.05, height + (big ? cap * 1.5 : cap * 0.4), big ? 0.3 : 0.11);
      if (big) rib(u, 0.2, 0.05, height + cap * 2.1, 0.42);
    }
    const end = EDGE + cols * PITCH - 0.4;
    rib((end + length) / 2, length - end, 0.45, height + cap * 0.55);
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const u = EDGE + (c + 0.5) * PITCH, y = y0 + f * FLOOR;
      if (f === 0) { const g = new THREE.BoxGeometry(WINDOW.w, WINDOW.sill, 0.27); g.applyMatrix4(place.makeTranslation(u * dir, y + WINDOW.sill / 2, -0.315)); g.applyMatrix4(turn); body.add(g, m.limestone, { color: '#cfc6b6' }); }
      const gap = f === floors - 1 ? FLOOR - WINDOW.h - WINDOW.sill : FLOOR - WINDOW.h;
      add(many.panel, u, y + WINDOW.sill + WINDOW.h + gap / 2, -0.315, 1, gap / (FLOOR - WINDOW.h));
      if (taken.has(`${name}-${side}:${first + f}:${c}`)) continue;
      const q = rnd();
      add(many.frame, u, y + WINDOW.sill + WINDOW.h / 2, -0.3);
      add(q < 0.36 ? many.lit : q < 0.55 ? many.dim : many.dark, u, y + WINDOW.sill + WINDOW.h / 2, -0.35);
    }
    // a band to finish the top
    const g = new THREE.BoxGeometry(length - (left ? 0.45 : 0), 0.7, 0.2); g.applyMatrix4(place.makeTranslation(((length + (left ? 0.45 : 0)) / 2) * dir, top + 0.2, -0.35)); g.applyMatrix4(turn); body.add(g, m.limestone, { color: STONE });
  };

  const floorsBetween = (a, b) => Math.round((b - a) / FLOOR);
  const T = TOWER.top, P = PODIUM, depth = TOWER.front - TOWER.back;
  const solid = (x0, x1, y0, y1, z0, z1, color = '#d9cfbd') => body.box(x1 - x0, y1 - y0, z1 - z0, m.limestone, (x0 + x1) / 2, y0, (z0 + z1) / 2, { color });

  /* ---------- shaft ---------- */
  const above = floorsBetween(P.top, T);
  front('shaft', { x: -15, z: 0, y0: P.top, first: 6, floors: above, length: 30 });
  front('shaft', { x: -15, z: 0, y0: P.top, first: 6, floors: above, length: depth, side: 'left' });
  solid(14.7, 15, P.top, T, -26, -0.45); solid(-15, 15, P.top, T, -26.2, -25.9);
  // core, set back behind the rooms so nothing shines through
  solid(-6.6, 14.6, P.top, T, -25.8, -8.6, '#6b655c'); solid(-6.6, -6.3, P.top, T, -8.6, -0.5, '#6b655c'); solid(-14.4, -6.6, P.top, T, -25.8, -8.6, '#6b655c');
  // lower wings
  const wing = P.top + 24 * FLOOR;
  front('wing', { x: -21, z: -15, y0: P.top, first: 6, floors: 24, length: 6.4, accent: 9 });
  front('wing', { x: -21, z: -15, y0: P.top, first: 6, floors: 24, length: 11, side: 'left' });
  solid(-20.6, -14.8, P.top, wing, -26, -15.5, '#6b655c');
  front('wing', { x: 15, z: -4, y0: P.top, first: 6, floors: 20, length: 9, accent: 9 });
  solid(15, 24, P.top, P.top + 20 * FLOOR, -26, -4.46);
  body.box(6.4, 0.3, 11, m.roofing, -17.8, wing - 0.1, -20.5); body.box(9, 0.3, 21.5, m.roofing, 19.5, P.top + 20 * FLOOR - 0.1, -15);

  /* ---------- podium and entrance ---------- */
  const lower = 8;
  front('podium', { x: -P.half, z: P.front, y0: lower, first: 2, floors: 4, length: P.half * 2 });
  front('podium', { x: -P.half, z: P.front, y0: lower, first: 2, floors: 4, length: P.front - P.back, side: 'left' });
  body.box(P.half * 2 - 1, 0.4, 33 - 1, m.roofing, 0, P.top - 0.3, -13.5);
  solid(P.half - 0.3, P.half, 0, P.top, P.back, P.front - 0.45);
  solid(-13.4, P.half - 0.4, 0, P.top - 0.4, P.back + 0.3, -6, '#6b655c'); solid(-13.4, -13.1, 0, P.top - 0.4, -6, P.front - 0.5, '#6b655c'); solid(-P.half + 0.5, -13.4, 0, P.top - 0.4, P.back + 0.3, -5.8, '#6b655c');
  const big = { ...ROOMS.lobby.window, sill: ROOMS.lobby.y + ROOMS.lobby.window.sill };
  for (const side of ['front', 'left']) {
    const left = side === 'left', dir = left ? -1 : 1, length = left ? P.front - P.back : P.half * 2, cols = Math.floor((length - EDGE * 2 + 0.01) / PITCH);
    turn.makeRotationY(left ? -Math.PI / 2 : 0).setPosition(-P.half, 0, P.front);
    const piece = (u, w, y, h, d, z, mat, color) => { const g = new THREE.BoxGeometry(w, h, d); g.applyMatrix4(place.makeTranslation(u * dir, y + h / 2, z)); g.applyMatrix4(turn); body.add(g, mat, { color }); };
    const s0 = left ? 0.45 : 0;
    piece((s0 + EDGE + 0.4) / 2, EDGE + 0.4 - s0, 0, lower, 0.45, -0.225, m.limestone, STONE);
    for (let c = 1; c < cols; c++) piece(EDGE + c * PITCH, 0.8, 0, lower, 0.45, -0.225, m.limestone, STONE);
    const end = EDGE + cols * PITCH - 0.4; piece((end + length) / 2, length - end, 0, lower, 0.45, -0.225, m.limestone, STONE);
    piece(length / 2 + s0 / 2, length - s0, 0, 0.75, 0.5, -0.2, m.stone, '#6a655f');
    piece(length / 2 + s0 / 2, length - s0, big.sill + big.h, lower - big.sill - big.h, 0.3, -0.3, m.limestone, STONE);
    piece(length / 2 + s0 / 2, length - s0, lower - 0.25, 0.5, 0.3, 0.02, m.limestone, STONE);
    for (let c = 0; c < cols; c++) {
      const u = EDGE + (c + 0.5) * PITCH;
      if (c < 3 || (!left && c > 6 && c < 11)) continue;
      const M = (d) => new THREE.Matrix4().multiplyMatrices(turn, new THREE.Matrix4().makeScale(1, big.h / WINDOW.h, 1).setPosition(u * dir, big.sill + big.h / 2, d));
      many.frame.push(M(-0.3)); (rnd() < 0.7 ? many.lit : many.dim).push(M(-0.35));
    }
  }
  entrance(body, m, P.front);

  /* ---------- terrace and the blocks above it ---------- */
  const A = T + 8 * FLOOR, B = A + 2 * FLOOR;
  body.box(29.4, 0.3, 25.4, m.roofing, 0, T - 0.3, -13);
  front('block', { x: -10, z: -8, y0: T, first: 40, floors: 8, length: 20, accent: 2, cap: 1.8 });
  front('block', { x: -10, z: -8, y0: T, first: 40, floors: 8, length: 14, side: 'left', accent: 2, cap: 1.8 });
  solid(-9.6, 10, T, A, -22, -8.5, '#6b655c'); solid(9.7, 10, T, A, -22, -8.45);
  front('block', { x: -6.8, z: -9.6, y0: A, first: 48, floors: 2, length: 13.6, accent: 2, cap: 1.6 });
  front('block', { x: -6.8, z: -9.6, y0: A, first: 48, floors: 2, length: 11, side: 'left', accent: 2, cap: 1.6 });
  solid(-6.4, 6.8, A, B, -20.6, -10.1, '#6b655c');
  body.box(20, 0.2, 14, m.roofing, 0, A - 0.1, -15); body.box(13.4, 0.2, 10.6, m.roofing, 0, B - 0.1, -15.1);

  // parapet around the terrace
  const low = (x0, x1, z0, z1, h = 1.02, color = STONE) => body.box(x1 - x0, h, z1 - z0, m.limestone, (x0 + x1) / 2, T, (z0 + z1) / 2, { color });
  low(-14.6, 14.6, -0.62, -0.42); low(-14.6, -14.4, -25.6, -0.6); low(14.4, 14.6, -25.6, -0.6);
  body.box(29.5, 0.13, 0.5, m.limestone, 0, T + 1.02, -0.5, { color: '#f4ecdc' }); for (const s of [-1, 1]) body.box(0.5, 0.13, 25, m.limestone, s * 14.5, T + 1.02, -13, { color: '#f4ecdc' });
  for (const y of [1.42, 1.75]) body.cyl(0.022, 0.022, 28.8, m.steel, 0, T + y, -0.5, { rz: Math.PI / 2, seg: 8 });
  for (let i = 0; i <= 12; i++) body.cyl(0.02, 0.02, 0.62, m.steel, -14.4 + i * 2.4, T + 1.14, -0.5, { seg: 8 });

  /* ---------- crown ---------- */
  const cz = -15.1;
  body.cyl(4.9, 5.2, 9.5, m.crown, 0, B, cz, { seg: 16 }); body.cyl(5.5, 5.5, 0.6, m.limestone, 0, B + 9.3, cz, { seg: 16 });
  body.cyl(3.7, 4.3, 5, m.crown, 0, B + 9.9, cz, { seg: 16 }); body.cyl(4, 4, 0.5, m.limestone, 0, B + 14.7, cz, { seg: 16 });
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2, X = Math.sin(a), Z = Math.cos(a);
    body.box(0.9, 7.4, 0.12, i % 2 ? m.glassLit : m.glassDim, X * 4.98, B + 1, cz + Z * 4.98, { ry: a, uv: 'keep' });
    if (i % 4 === 1 || i % 4 === 2) continue;
  }
  for (let i = 0; i < 8; i++) { // stepped fins
    const a = (i / 8) * Math.PI * 2, X = Math.sin(a), Z = Math.cos(a);
    for (const [out, w, h] of [[5.4, 1.5, 6.8], [4.95, 1.2, 10.6], [4.3, 1.0, 13.6]]) body.box(0.42, h, w, m.limestone, X * out, B, cz + Z * out, { ry: a });
  }
  body.lathe([[3.6, 0], [3.4, 1.2], [2.6, 2.8], [1.5, 3.9], [1.25, 4.2], [1.25, 5], [1.6, 5.1], [1.6, 5.5], [0.95, 5.8]], m.steel, 0, B + 15.2, cz, { seg: 24 });
  body.cyl(0.42, 0.95, 9, m.steel, 0, B + 20.9, cz, { seg: 14 }); body.cyl(0.14, 0.4, 11, m.steel, 0, B + 29.9, cz, { seg: 12 });
  for (const y of [23, 26, 29.6, 33]) body.cyl(0.8 - (y - 23) * 0.045, 0.8 - (y - 23) * 0.045, 0.22, m.steel, 0, B + y, cz, { seg: 14 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), new THREE.MeshStandardMaterial({ color: 0x400808, emissive: 0xff2030, emissiveIntensity: 1 }));
  beacon.position.set(0, B + 41, cz); group.add(beacon);

  terrace(body, m, T);
  const neon = buildSign(body, m, content.site.signName, T);
  group.add(neon);

  /* ---------- put it together ---------- */
  body.build(group, -1);
  const frame = new Batch();
  for (const s of [-1, 1]) frame.box(0.075, WINDOW.h, 0.1, m.frame, s * (WINDOW.w / 2 - 0.0375), -WINDOW.h / 2, 0);
  for (const y of [-WINDOW.h / 2, WINDOW.h / 2 - 0.075]) frame.box(WINDOW.w, 0.075, 0.1, m.frame, 0, y, 0);
  frame.box(0.07, WINDOW.h, 0.08, m.frame, 0, -WINDOW.h / 2, 0.01);
  for (const y of [0.32, -0.45]) frame.box(WINDOW.w, 0.04, 0.06, m.frame, 0, y, 0);
  const holder = new THREE.Group(); frame.build(holder);
  const pane = new THREE.PlaneGeometry(WINDOW.w, WINDOW.h);
  const spread = (geometry, material, list, shadow) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((x, i) => mesh.setMatrixAt(i, x));
    mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.renderOrder = -1; mesh.frustumCulled = false;
    group.add(mesh);
  };
  spread(new THREE.BoxGeometry(WINDOW.w, FLOOR - WINDOW.h, 0.27), m.spandrel, many.panel, true);
  spread(holder.children[0].geometry, m.frame, many.frame, quality.high);
  spread(pane, m.glassLit, many.lit); spread(pane, m.glassDim, many.dim); spread(pane, m.glass, many.dark);

  return {
    group, neon,
    update({ time, look, calm }) {
      m.crown.emissiveIntensity = look.lamps * 0.5;
      beacon.material.emissiveIntensity = (calm || Math.sin(time * 2.2) > 0.2 ? 6 : 0.4) * (0.25 + look.lamps);
    },
  };
}

function entrance(b, m, z) {
  // bronze doors in a stepped black frame, a canopy and a fan of rays above them
  for (const [w, h, d] of [[11.4, 8.6, 0.25], [10.2, 9.4, 0.45], [8.8, 10.2, 0.65]]) b.box(w, h, d, m.stone, 0, 0, z + d / 2, { color: '#3a3836' });
  b.box(6.6, 5.0, 0.3, m.bronze, 0, 0.1, z + 0.62); b.box(6.2, 4.5, 0.1, m.glassLit, 0, 0.2, z + 0.78, { uv: 'keep' });
  for (let i = 0; i <= 4; i++) b.box(0.14, 4.6, 0.16, m.bronze, -3.1 + i * 1.55, 0.15, z + 0.82);
  for (const y of [1.1, 3.2, 4.6]) b.box(6.3, 0.1, 0.14, m.bronze, 0, y, z + 0.82);
  for (let i = -6; i <= 6; i++) { const a = i * 0.2; b.box(0.13, 3.1 - Math.abs(i) * 0.1, 0.1, m.bronze, Math.sin(a) * 1.7, 5.5 + Math.cos(a) * 1.65 - 1.5, z + 0.68, { rz: -a }); }
  b.box(8.4, 0.35, 3.2, m.bronze, 0, 5.05, z + 1.9); b.box(8.1, 0.06, 2.9, m.lampGlow, 0, 5.0, z + 1.9);
}

function terrace(b, m, T) {
  const r = seeded(12);
  // paving
  for (let x = 0; x < 15; x++) for (let z = 0; z < 4; z++) b.box(1.9, 0.05, 1.78, m.stone, -13.5 + x * 1.93, T, -1.55 - z * 1.81, { color: ['#d3c8b4', '#c4b9a6', '#cbc0ad'][(x * 5 + z * 3) % 3] });
  // coin telescope
  for (const x of [-4.4, 8.6]) {
    b.cyl(0.2, 0.26, 0.06, m.steel, x, T + 0.05, -1.35, { seg: 24 }); b.cyl(0.055, 0.075, 1.15, m.steel, x, T + 0.1, -1.35, { seg: 18 });
    b.box(0.34, 0.34, 0.4, m.steel, x, T + 1.25, -1.35, { r: 0.13, seg: 5, rx: 0.08 }); b.ball(0.2, m.steel, x, T + 1.5, -1.38);
    for (const s of [-1, 1]) { b.cyl(0.062, 0.072, 0.22, m.steel, x + s * 0.085, T + 1.5, -1.12, { rx: Math.PI / 2, seg: 20 }); b.cyl(0.05, 0.05, 0.02, m.glass, x + s * 0.085, T + 1.5, -1.0, { rx: Math.PI / 2, seg: 20 }); b.cyl(0.018, 0.018, 0.2, m.iron, x + s * 0.22, T + 1.38, -1.42, { rx: 0.9, seg: 10 }); }
  }
  // planters with clipped bushes
  for (const x of [-9.4, -6.6, 5.6, 11.4]) {
    b.box(1.3, 0.62, 0.72, m.limestone, x, T + 0.05, -6.6, { color: '#c9bfae' }); b.box(1.16, 0.04, 0.6, m.soil, x, T + 0.66, -6.6);
    for (let i = 0; i < 240; i++) { const a = r() * 6.28, t = Math.acos(2 * r() - 1), k = 0.86 + r() * 0.18; b.add(new THREE.CircleGeometry(1, 6), m.leaf, { x: x + Math.sin(t) * Math.cos(a) * 0.62 * k, y: T + 1.18 + Math.cos(t) * 0.55 * k, z: -6.6 + Math.sin(t) * Math.sin(a) * 0.38 * k, rx: r() * 3, ry: r() * 6, scale: 0.075 + r() * 0.03, color: ['#ffffff', '#cfe3a4', '#8fb573'][(r() * 3) | 0], uv: 'keep' }); }
  }
  // bench
  for (let k = 0; k < 5; k++) b.box(2.2, 0.04, 0.09, m.timber, -8, T + 0.48, -2.3 + k * 0.105, { color: '#d9a878' });
  for (const s of [-1, 1]) b.box(0.07, 0.44, 0.48, m.iron, -8 + s * 0.9, T + 0.05, -2.1);
  // string of bulbs from the block to the railing
  for (const [x0, x1] of [[-13.6, -8.8], [13.6, 8.8]]) {
    const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push([x0 + (x1 - x0) * k, T + 3.1 + k * 0.7 - Math.sin(k * Math.PI) * 0.7, -0.6 - k * 7.3]); }
    b.tube(pts, 0.012, m.iron, { steps: 30, seg: 4 }); pts.slice(1, -1).forEach(([x, y, z]) => b.ball(0.06, m.lampGlow, x, y - 0.08, z, { seg: 8, rings: 6 }));
    b.cyl(0.035, 0.035, 3.1, m.iron, x0, T, -0.6, { seg: 10 });
  }
}

// The big neon name on its steel frame
function buildSign(b, m, text, T) {
  const width = 14.5, cw = 2048, ch = 460, height = (width * ch) / cw, y = T + 6.1, z = -5.6;
  for (const dy of [-1.45, -0.5, 0.5, 1.45]) b.box(width + 0.4, 0.09, 0.09, m.iron, 0, y + dy, z);
  for (let i = 0; i <= 8; i++) {
    const x = -width / 2 + (i * width) / 8;
    b.box(0.1, 7.7, 0.1, m.iron, x, T, z);
    if (i % 2 === 0) b.box(0.07, 6.7, 0.07, m.iron, x, T - 0.1, z - 1.15, { rx: 0.36 });
    if (i < 8) for (const s of [-1, 1]) b.box(0.045, Math.hypot(width / 8, 3.4), 0.045, m.iron, x + width / 16, T + 2.75 - Math.hypot(width / 8, 3.4) / 2, z, { rz: s * Math.atan2(width / 8, 3.4) });
  }
  const make = (glow) => canvasTexture(cw, ch, (c) => {
    let size = 340;
    do { c.font = `${size}px "Tilt Neon", sans-serif`; size -= 6; } while (c.measureText(text).width > cw * 0.92);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const ty = ch * 0.53;
    if (glow) { c.shadowColor = '#ff2f63'; c.fillStyle = '#ff2f63'; for (const blur of [70, 34]) { c.shadowBlur = blur; c.fillText(text, cw / 2, ty); } return; }
    c.lineJoin = 'round';
    c.strokeStyle = '#ff2f63'; c.lineWidth = 18; c.strokeText(text, cw / 2, ty);
    c.strokeStyle = c.fillStyle = '#ffbccb'; c.lineWidth = 5; c.fillText(text, cw / 2, ty); c.strokeText(text, cw / 2, ty);
  });
  const geo = new THREE.PlaneGeometry(width, height), group = new THREE.Group();
  const tube = new THREE.MeshBasicMaterial({ map: make(false), transparent: true, depthWrite: false });
  const halo = new THREE.MeshBasicMaterial({ map: make(true), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const back = new THREE.Mesh(geo, halo), face = new THREE.Mesh(geo, tube);
  back.renderOrder = 5; face.renderOrder = 6; face.position.z = 0.05;
  group.add(back, face); group.position.set(0, y, z + 0.14);
  let flicker = 1, next = 4;
  group.userData.update = (time, power, calm) => {
    if (!calm && time > next) { flicker = Math.random() < 0.55 ? 0.25 : 1; next = time + (flicker < 1 ? 0.05 + Math.random() * 0.08 : Math.random() < 0.3 ? 0.1 : 5 + Math.random() * 9); }
    const p = power * (calm ? 1 : flicker);
    tube.color.setScalar(0.7 + p * 0.9); halo.color.setScalar(p * 0.3);
    group.userData.power = p;
  };
  return group;
}
