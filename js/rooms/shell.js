// The empty corner room every floor starts from: floor, walls, ceiling, six windows,
// a door, and soft shading in the corners. Measured from the window the camera uses.
import * as THREE from 'three';
import { Batch, canvasTexture, rectShape } from '../scene/kit.js';
import { CORNER, PITCH, ROOM } from '../scene/layout.js';

const Y0 = ROOM.floor, SKIN = 0.12; // floor height, thickness of the inner wall
let shadeEdge, shadeBlob;

const shadeMat = (map, opacity) => new THREE.MeshBasicMaterial({ map, color: 0x000000, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

// Soft dark patch under furniture, so it sits on the floor instead of hovering.
export function contactShadow(parent, x, z, w, d, opacity = 0.55, y = 0.106) {
  shadeBlob ??= canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shadeMat(shadeBlob, opacity));
  p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.renderOrder = 1;
  parent.add(p);
  return p;
}

function cornerShade(parent, H) {
  shadeEdge ??= canvasTexture(4, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.35, 'rgba(0,0,0,0.32)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 4, 128);
  });
  const w = ROOM.half * 2, d = ROOM.front - ROOM.back, zc = (ROOM.front + ROOM.back) / 2, mat = shadeMat(shadeEdge, 0.34);
  const strip = (len, size, x, y, z, rx, ry, rz) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(len, size), mat);
    p.rotation.set(rx, ry, rz, 'YXZ'); p.position.set(x, y, z); p.renderOrder = 1; parent.add(p);
  };
  const b = ROOM.back + 0.012, s = H * 0.26, hw = ROOM.half - 0.012, top = Y0 + H;
  strip(w, s, 0, top - s / 2, b, 0, 0, 0);
  strip(w, s * 0.7, 0, Y0 + s * 0.35, b, 0, 0, Math.PI);
  strip(H, s, -hw + s / 2, Y0 + H / 2, b, 0, 0, Math.PI / 2);
  strip(H, s, hw - s / 2, Y0 + H / 2, b, 0, 0, -Math.PI / 2);
  strip(w, s, 0, 0.108, ROOM.back + s / 2, -Math.PI / 2, 0, 0);
  strip(d, s, hw, top - s / 2, zc, 0, -Math.PI / 2, 0);
  strip(d, s * 0.7, hw, Y0 + s * 0.35, zc, 0, -Math.PI / 2, Math.PI);
}

export function buildShell(parent, all, room, theme) {
  const m = all.in, b = new Batch(), outer = new Batch(), outside = parent.userData.outside, hw = ROOM.half, back = ROOM.back, H = room.height, win = room.window;
  const depth = ROOM.front - back, zc = (ROOM.front + back) / 2, top = Y0 + H;
  const wall = { color: theme.wall }, trim = { color: theme.trim ?? '#eee7d8' }, low = { color: theme.wainscot ?? theme.wall };
  const wallMat = theme.wallMaterial ? m[theme.wallMaterial] : m.wall;
  b.box(hw * 2 + 0.4, 0.05, depth + 0.4, m[theme.floor ?? 'parquet'], 0, Y0 - 0.05, zc, { swap: false, uv: 'metres', color: theme.floorColor ?? '#ffffff' });
  b.box(hw * 2 + 0.6, 0.12, depth + 0.6, m.matte, 0, top, zc, { color: theme.ceiling ?? '#f2ece0' });
  b.box(hw * 2 + 0.6, H + 0.2, 0.2, wallMat, 0, Y0 - 0.1, back - 0.1, wall);
  b.box(0.2, H + 0.2, depth + 0.6, wallMat, hw + 0.1, Y0 - 0.1, zc, wall);

  /* ---------- the two outside walls ---------- */
  // Both are drawn the same way: `u` along the wall, `d` from its outer face into the building.
  const glass = new THREE.MeshStandardMaterial({ color: 0x5d7182, roughness: 0.06, transparent: true, depthWrite: false, emissive: 0xffffff, emissiveMap: all.glassLit.emissiveMap, emissiveIntensity: 0 });
  const panes = [], leaves = [];
  const sides = [
    { at: new THREE.Matrix4(), from: -hw - 0.05, to: hw + 0.2, spots: [-PITCH, 0, PITCH], d: -ROOM.front },
    { at: new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-CORNER, 0, 0), from: back - 0.2, to: ROOM.front + 0.05, spots: [-1.8, -1.8 - PITCH, -1.8 - PITCH * 2], d: CORNER - hw, left: true },
  ];
  const move = new THREE.Matrix4();
  for (const side of sides) {
    const put = (w, h, dd, mat, u, y, d, opts = {}) => {
      const geo = new THREE.BoxGeometry(w, h, dd);
      return (mat === m.frame ? outer : b).add(geo, mat, { uv: 'metres', ...opts, matrix: new THREE.Matrix4().multiplyMatrices(side.at, move.makeTranslation(u, y + h / 2, -d)) });
    };
    const s = rectShape(side.from, Y0 - 0.05, side.to, top + 0.05), y1 = win.sill + win.h;
    for (const u of side.spots) s.holes.push(rectShape(u - win.w / 2 + 0.02, win.sill + 0.02, u + win.w / 2 - 0.02, y1 - 0.02));
    const face = new THREE.ExtrudeGeometry(s, { depth: SKIN, bevelEnabled: false });
    b.add(face, wallMat, { uv: 'metres', ...wall, matrix: new THREE.Matrix4().multiplyMatrices(side.at, move.makeTranslation(0, 0, -side.d)) });
    for (const u of side.spots) {
      const middle = !side.left && u === 0, f = { color: '#f4eee2' };
      // deep reveal, sill and architrave
      for (const q of [-1, 1]) { put(0.025, win.h, 0.26, m.matte, u + q * (win.w / 2 - 0.0125), win.sill, 0.4, f); put(0.11, win.h + 0.16, 0.035, m.satin, u + q * (win.w / 2 + 0.035), win.sill - 0.05, side.d + 0.015, f); }
      put(win.w, 0.025, 0.26, m.satin, u, y1 - 0.025, 0.4, f); put(win.w + 0.34, 0.12, 0.045, m.satin, u, y1 - 0.02, side.d + 0.02, f);
      put(win.w + 0.26, 0.045, 0.3, m.satin, u, win.sill - 0.02, 0.45, f);
      if (middle) continue;
      // steel window with slim bars
      const W = win.w, h = win.h, y = win.sill;
      for (const q of [-1, 1]) put(0.06, h, 0.08, m.frame, u + q * (W / 2 - 0.03), y, 0.3);
      for (const k of [0, 1]) put(W, 0.06, 0.08, m.frame, u, y + k * (h - 0.06), 0.3);
      put(0.055, h, 0.07, m.frame, u, y, 0.3);
      for (const k of h > 4 ? [0.2, 0.4, 0.6, 0.8] : [0.31, 0.63]) put(W, 0.03, 0.05, m.frame, u, y + h * k, 0.3);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.04, h - 0.04), glass);
      p.applyMatrix4(new THREE.Matrix4().multiplyMatrices(side.at, move.makeTranslation(u, y + h / 2, -0.31))); p.renderOrder = 3;
      panes.push(p);
      if (!side.left) continue;
      // radiator below, curtains at the sides
      if (win.sill < 0.7) { for (let i = 0; i < 13; i++) put(0.07, 0.4, 0.11, m.satin, u - 0.54 + i * 0.09, Y0 + 0.07, side.d + 0.13, { color: '#ebe6da' }); }
      if (theme.curtain) for (const q of [-1, 1]) for (let i = 0; i < 5; i++) {
        const g = new THREE.CylinderGeometry(0.028, 0.036, H - 0.34, 10); g.translate(0, (H - 0.34) / 2, 0);
        b.add(g, m.linen, { uv: 'metres', color: theme.curtain, matrix: new THREE.Matrix4().multiplyMatrices(side.at, move.makeTranslation(u + q * (W / 2 + 0.08 + i * 0.05), Y0 + 0.03, -side.d - 0.09 - (i % 2) * 0.03)) });
      }
    }
    if (side.left && theme.curtain) { const g = new THREE.CylinderGeometry(0.014, 0.014, depth - 0.2, 10).rotateZ(Math.PI / 2); b.add(g, m.brass, { uv: 'local', matrix: new THREE.Matrix4().multiplyMatrices(side.at, move.makeTranslation(zc, Y0 + H - 0.29, -side.d - 0.11)) }); }
  }

  // The middle window: two tall leaves that swing inwards when the camera arrives
  for (const q of [-1, 1]) {
    const leaf = new THREE.Group(), l = new Batch(), w = win.w / 2 - 0.012, h = win.h - 0.02;
    const mid = -q * w / 2;
    for (const e of [0, 1]) l.box(0.06, h, 0.06, m.frame, -q * (0.03 + e * (w - 0.06)), 0, 0);
    for (const k of [0, 1]) l.box(w, 0.06, 0.06, m.frame, mid, k * (h - 0.06), 0);
    for (const k of h > 4 ? [0.2, 0.4, 0.6, 0.8] : [0.31, 0.63]) l.box(w, 0.03, 0.045, m.frame, mid, h * k, 0);
    if (q > 0) l.cyl(0.012, 0.012, 0.13, m.brass, -q * (w - 0.03), h * 0.42, -0.05, { seg: 10 });
    l.build(leaf);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), glass); p.position.set(mid, h / 2, -0.01); p.renderOrder = 3; leaf.add(p); panes.push(p);
    leaf.position.set(q * (win.w / 2 - 0.004), win.sill + 0.01, -0.3); leaf.userData.side = q;
    leaves.push(leaf);
  }

  /* ---------- door in the back wall ---------- */
  if (theme.door !== false) {
    const x = theme.door ?? 2.75, w = 0.92, h = H > 4 ? 2.7 : 2.12, z = back + 0.02, f = { color: theme.doorColor ?? '#f0e9da' };
    b.box(w, h, 0.05, m.satin, x, Y0, z, f);
    for (const [a, c] of [[0.14, 0.62], [0.9, h - 1.05]]) { b.box(w - 0.24, c, 0.02, m.satin, x, Y0 + a, z + 0.032, f); b.box(w - 0.32, c - 0.08, 0.022, m.satin, x, Y0 + a + 0.04, z + 0.04, { color: theme.doorColor ?? '#e6dfcf' }); }
    for (const q of [-1, 1]) for (const [k, o] of [[0.12, 0.05], [0.05, 0.075]]) b.box(k, h + 0.1, o * 2, m.satin, x + q * (w / 2 + k / 2 + (k < 0.1 ? 0.12 : 0)), Y0, back + o / 2, f);
    b.box(w + 0.34, 0.14, 0.13, m.satin, x, Y0 + h, back + 0.05, f); b.box(w + 0.44, 0.045, 0.2, m.satin, x, Y0 + h + 0.14, back + 0.07, f);
    b.box(0.05, 0.22, 0.012, m.brass, x - w / 2 + 0.075, Y0 + 0.92, z + 0.036); b.cyl(0.013, 0.013, 0.05, m.brass, x - w / 2 + 0.075, Y0 + 1.06, z + 0.055, { rx: Math.PI / 2, seg: 12 }); b.box(0.13, 0.02, 0.018, m.brass, x - w / 2 + 0.125, Y0 + 1.05, z + 0.08, { r: 0.008 });
  }

  /* ---------- panelling, skirting and a stepped plaster cornice ---------- */
  const doorX = theme.door ?? 2.75, gap = theme.door === false ? null : [doorX - 0.66, doorX + 0.66];
  const runs = gap ? [[-hw, gap[0]], [gap[1], hw]] : [[-hw, hw]];
  for (const [a, c] of runs) {
    const w = c - a, x = (a + c) / 2;
    if (w < 0.05) continue;
    b.box(w, 0.13, 0.03, m.satin, x, Y0, back + 0.03, theme.wainscot ? low : trim);
    if (!theme.wainscot) continue;
    const ph = 0.86, n = Math.max(1, Math.round(w / 0.82)), pw = w / n;
    b.box(w, ph, 0.02, m.satin, x, Y0, back + 0.01, low); b.box(w, 0.045, 0.055, m.satin, x, Y0 + ph, back + 0.0275, low);
    if (pw > 0.4) for (let i = 0; i < n; i++) for (const [fw, fh, dx, dy] of [[pw - 0.16, 0.025, 0, 0.2], [pw - 0.16, 0.025, 0, ph - 0.1], [0.025, ph - 0.3, -(pw - 0.16) / 2, 0.2], [0.025, ph - 0.3, (pw - 0.16) / 2, 0.2]]) b.box(fw, fh, 0.018, m.satin, a + pw * (i + 0.5) + dx, Y0 + dy, back + 0.028, low);
  }
  b.box(0.03, 0.13, depth, m.satin, hw - 0.03, Y0, zc, theme.wainscot ? low : trim); b.box(0.03, 0.13, depth, m.satin, -hw + 0.015, Y0, zc, trim);
  if (theme.wainscot) { b.box(0.02, 0.86, depth, m.satin, hw - 0.01, Y0, zc, low); b.box(0.055, 0.045, depth, m.satin, hw - 0.0275, Y0 + 0.86, zc, low); }
  const big = H > 4 ? 2 : 1;
  for (const [k, size] of [[0, 0.17], [1, 0.1], [2, 0.05]]) {
    const y = top - 0.05 * big * (k + 1), w = size * big;
    b.box(hw * 2, 0.05 * big, w, m.matte, 0, y, back + w / 2, trim);
    b.box(w, 0.05 * big, depth, m.matte, hw - w / 2, y, zc, trim);
    if (H > 4 || k === 0) b.box(w * 0.6, 0.05 * big, depth, m.matte, -hw + w * 0.3, y, zc, trim);
  }
  b.build(parent, -4); outer.build(outside, -4);
  outside.add(...panes.filter((p) => !p.parent), ...leaves);
  cornerShade(parent, H);

  return {
    glass,
    // open: 0 shut, 1 open. sheen: how much the glass hides the room when seen from far away.
    setWindow(open, sheen, glow) {
      for (const l of leaves) l.rotation.y = -l.userData.side * open * 1.72;
      glass.opacity = 0.1 + sheen * 0.9; glass.metalness = 0.3 + sheen * 0.62; glass.emissiveIntensity = glow * sheen;
    },
  };
}
