// Floor 18, the workshop: bench, tools, project plans, a busy little printer and wet paint.
import * as THREE from 'three';
import { Batch, seeded } from '../scene/kit.js';
import { ROOM } from '../scene/layout.js';
import { buildShell, contactShadow } from './shell.js';
import { ceilingLamp, fitText, sheet } from './pieces.js';

const F = ROOM.floor, BACK = ROOM.back;

// One blueprint per project, each with its own drawing
const SKETCHES = [
  (c) => { for (let i = 0; i < 5; i++) c.strokeRect(110 + i * 26, 130 + i * 34, 292 - i * 52, 34); c.beginPath(); c.arc(256, 395, 78, 0, 7); c.moveTo(178, 395); c.lineTo(334, 395); c.moveTo(256, 317); c.lineTo(256, 473); c.stroke(); for (let i = 0; i < 12; i++) { const a = i * 0.5236; c.beginPath(); c.moveTo(256 + Math.cos(a) * 78, 395 + Math.sin(a) * 78); c.lineTo(256 + Math.cos(a) * 94, 395 + Math.sin(a) * 94); c.stroke(); } },
  (c) => { const p = [[256, 120], [400, 200], [400, 370], [256, 450], [112, 370], [112, 200]]; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); for (const i of [1, 3, 5]) { c.moveTo(256, 285); c.lineTo(...p[i]); } c.stroke(); c.setLineDash([9, 8]); c.beginPath(); for (const i of [0, 2, 4]) { c.moveTo(256, 285); c.lineTo(...p[i]); } c.stroke(); c.setLineDash([]); c.strokeRect(112, 480, 288, 22); },
  (c) => { c.beginPath(); c.ellipse(256, 270, 130, 122, 0, 0, 7); c.stroke(); c.beginPath(); c.roundRect(165, 220, 182, 84, 40); c.stroke(); for (const s of [-1, 1]) { c.strokeRect(256 + s * 42 - 9, 243, 18, 36); c.beginPath(); c.arc(256 + s * 142, 262, 24, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(256, 148); c.lineTo(262, 98); c.moveTo(262, 98); c.lineTo(248, 80); c.lineTo(262, 58); c.lineTo(276, 80); c.closePath(); c.stroke(); c.setLineDash([9, 8]); c.beginPath(); c.moveTo(80, 392); c.lineTo(432, 392); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(126, 440); c.lineTo(386, 440); for (const x of [126, 386]) { c.moveTo(x, 426); c.lineTo(x, 454); } c.stroke(); },
];

export function workshopRoom({ parent, m: all, content, world, room: place, stop }) {
  const m = all.in, b = new Batch(), r = seeded(181);
  const shell = buildShell(parent, all, place, { wall: '#d3c7a8', trim: '#e9e2d0', door: 3.05, doorColor: '#5f7d74' });
  const at = (x, y, z) => new THREE.Vector3(place.x + x, place.y + y, place.z + z);
  const steel = { color: '#59636a' };

  /* ---------- workbench ---------- */
  const bx0 = -3.25, bx1 = 2.1, bw = bx1 - bx0, bx = (bx0 + bx1) / 2, bz = BACK + 0.4, top = F + 0.93;
  b.box(bw, 0.07, 0.76, m.oak, bx, top - 0.07, bz, { color: '#d9b48a', r: 0.012 });
  b.box(bw - 0.1, 0.09, 0.04, m.oak, bx, top - 0.16, bz + 0.32, { color: '#c39a70' });
  for (const x of [bx0 + 0.12, bx0 + 1.75, bx1 - 1.75, bx1 - 0.12]) for (const z of [-0.3, 0.3]) b.box(0.07, 0.86, 0.07, m.satin, x, F, bz + z, steel);
  b.box(1.5, 0.03, 0.6, m.oak, bx, F + 0.22, bz, { color: '#c39a70' });
  // drawers on the right, crates on the shelf
  b.box(1.4, 0.72, 0.6, m.satin, bx1 - 0.93, F + 0.06, bz - 0.02, { color: '#5f7d74', r: 0.012 });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { b.box(0.66, 0.205, 0.02, m.satin, bx1 - 0.93 + s * 0.342, F + 0.1 + i * 0.22, bz + 0.29, { color: '#6d8d83', r: 0.006 }); b.box(0.2, 0.02, 0.03, m.brass, bx1 - 0.93 + s * 0.342, F + 0.23 + i * 0.22, bz + 0.31, { r: 0.008 }); }
  for (const [x, col] of [[-1.05, '#cf2a55'], [-0.58, '#3a6ea5'], [-0.12, '#d9a441']]) { b.box(0.42, 0.24, 0.42, m.satin, x, F + 0.25, bz, { color: col, r: 0.02 }); b.box(0.16, 0.05, 0.01, m.black, x, F + 0.39, bz + 0.212, { r: 0.004 }); }
  b.box(1.35, 0.5, 0.55, m.oak, bx0 + 0.95, F + 0.02, bz, { color: '#b98d62' }); for (let i = 0; i < 4; i++) b.box(1.3, 0.09, 0.02, m.oak, bx0 + 0.95, F + 0.06 + i * 0.115, bz + 0.28, { color: '#d2a878' });
  contactShadow(parent, bx, bz + 0.2, bw + 0.8, 1.5, 0.75);

  /* ---------- pegboard with tools ---------- */
  const px = -2.1, pw = 2.1, py = F + 1.28, ph = 1.12, pz = BACK + 0.03;
  b.box(pw, ph, 0.03, m.matte, px, py, pz, { color: '#efe8d6' }); for (const s of [-1, 1]) b.box(0.05, ph + 0.1, 0.05, m.oak, px + s * (pw / 2 + 0.02), py - 0.05, pz + 0.005, { color: '#c39a70' }); for (const y of [py - 0.05, py + ph]) b.box(pw + 0.09, 0.05, 0.05, m.oak, px, y, pz + 0.005, { color: '#c39a70' });
  const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.006, 6), new THREE.MeshBasicMaterial({ color: 0x8c8474 }), 41 * 21), hp = new THREE.Matrix4();
  for (let i = 0; i < 41 * 21; i++) holes.setMatrixAt(i, hp.makeTranslation(px - 1 + (i % 41) * 0.05, py + 0.06 + Math.floor(i / 41) * 0.05, pz + 0.0165)); parent.add(holes);
  const tz = pz + 0.045;
  const handle = (x, y, l, col) => b.cyl(0.017, 0.02, l, m.satin, x, y, tz, { color: col, seg: 12 });
  // hammer, screwdrivers, spanners, saw, pliers, ruler
  b.cyl(0.013, 0.017, 0.34, m.oak, px - 0.88, py + 0.42, tz, { color: '#c99a62', seg: 12 }); b.box(0.15, 0.045, 0.045, m.black, px - 0.87, py + 0.74, tz, { r: 0.01 }); b.cyl(0.026, 0.026, 0.03, m.chrome, px - 0.785, py + 0.763, tz, { rz: Math.PI / 2, seg: 16 });
  ['#cf2a55', '#d9a441', '#3a6ea5', '#5f7d74', '#e4572e'].forEach((col, i) => { const x = px - 0.68 + i * 0.075; handle(x, py + 0.7, 0.11, col); b.cyl(0.005, 0.005, 0.13 + (i % 3) * 0.03, m.chrome, x, py + 0.7 - 0.13 - (i % 3) * 0.03, tz, { seg: 8 }); });
  for (let i = 0; i < 5; i++) { const x = px - 0.2 + i * 0.1, l = 0.17 + i * 0.035; b.box(0.016 + i * 0.002, l, 0.008, m.chrome, x, py + 0.82 - l, tz); for (const y of [0.82, 0.82 - l]) b.add(new THREE.TorusGeometry(0.018 + i * 0.002, 0.007, 8, 16, y === 0.82 ? 4.6 : 6.28), m.chrome, { x, y: py + y, z: tz, rz: 2.4 }); }
  { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.5, 0.05); s.lineTo(0.5, 0.075); s.lineTo(0, 0.15); s.closePath(); b.slab(s, 0.003, m.chrome, px + 0.32, py + 0.13, tz, { rz: 0.06 }); b.box(0.12, 0.15, 0.022, m.walnut, px + 0.27, py + 0.12, tz, { r: 0.02, rz: 0.06 }); }
  for (const q of [-1, 1]) b.box(0.018, 0.13, 0.014, m.satin, px + 0.55 + q * 0.022, py + 0.62, tz, { color: '#cf2a55', rz: q * 0.18, r: 0.006 }); b.box(0.03, 0.08, 0.014, m.black, px + 0.55, py + 0.745, tz, { r: 0.006 });
  b.box(0.04, 0.6, 0.006, m.brass, px + 0.88, py + 0.3, tz - 0.01); b.add(new THREE.TorusGeometry(0.085, 0.012, 8, 36), m.black, { x: px - 0.45, y: py + 0.26, z: tz }); b.add(new THREE.TorusGeometry(0.06, 0.012, 8, 36), m.satin, { x: px - 0.45, y: py + 0.26, z: tz + 0.01, color: '#e4572e' });

  /* ---------- project plans ---------- */
  const plans = content.workshop.projects.slice(0, 3), sheets = [];
  plans.forEach((p, i) => {
    const x = -0.36 + i * 0.78, y = F + 1.95 + (i % 2) * 0.05, tilt = [0.012, -0.018, 0.022][i];
    const s = sheet(parent, x, y, BACK + 0.02 + i * 0.002, 0.68, 0.86, (c, w, h) => {
      c.fillStyle = '#1d4f8f'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,0.13)'; c.lineWidth = 1; for (let k = 0; k < w; k += 21.3) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, h); c.stroke(); } for (let k = 0; k < h; k += 21.3) { c.beginPath(); c.moveTo(0, k); c.lineTo(w, k); c.stroke(); }
      c.strokeStyle = c.fillStyle = '#eef4ff'; c.lineWidth = 3; c.strokeRect(16, 16, w - 32, h - 32); SKETCHES[i](c);
      c.strokeRect(16, h - 112, w - 32, 96); c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, p.name, w / 2, h - 60, w - 70, 50);
    }, { rz: tilt });
    for (const q of [-1, 1]) b.ball(0.014, m.satin, x + q * 0.3, y + 0.4 + q * tilt * 0.3, BACK + 0.03, { color: '#cf2a55', seg: 12, rings: 8 });
    world.clickable(s, { stop, label: p.name, action: () => world.emit('project', i) }); sheets.push(s);
  });

  /* ---------- on the bench ---------- */
  // vice
  b.box(0.16, 0.1, 0.2, m.satin, -2.95, top, bz + 0.24, { color: '#2f5d73', r: 0.02 }); for (const z of [0.2, 0.34]) b.box(0.18, 0.09, 0.03, m.satin, -2.95, top + 0.09, bz + z, { color: '#2f5d73', r: 0.008 }); b.cyl(0.013, 0.013, 0.22, m.chrome, -2.95, top + 0.07, bz + 0.46, { rx: Math.PI / 2 }); b.cyl(0.007, 0.007, 0.2, m.chrome, -2.95, top + 0.07, bz + 0.56, { rz: Math.PI / 2 });
  // jars of screws and pens
  [[-2.55, '#d9a441'], [-2.42, '#8a8f94'], [-2.29, '#b56a3a']].forEach(([x, col]) => { b.cyl(0.05, 0.05, 0.08, m.satin, x, top + 0.003, bz - 0.22, { color: col, seg: 24 }); b.cyl(0.053, 0.053, 0.022, m.brass, x, top + 0.12, bz - 0.22, { seg: 24 }); b.cyl(0.053, 0.053, 0.12, m.chrome, x, top, bz - 0.22, { seg: 24, open: true, color: '#cfd8da' }); });
  b.lathe([[0.04, 0], [0.043, 0.11], [0.038, 0.11], [0.036, 0.01], [0, 0.01]], m.satin, -2.08, top, bz - 0.2, { color: '#cf2a55' }); for (let i = 0; i < 7; i++) b.cyl(0.004, 0.004, 0.18, m.satin, -2.08 + (r() - 0.5) * 0.04, top + 0.02, bz - 0.2 + (r() - 0.5) * 0.04, { color: ['#d9a441', '#1f3350', '#5f7d74', '#e4572e'][i % 4], rz: (r() - 0.5) * 0.35, y: top + 0.1, seg: 6 });
  // soldering iron, a half-finished circuit board
  b.box(0.3, 0.012, 0.22, m.matte, -1.7, top, bz + 0.12, { color: '#3d6b57' }); b.box(0.2, 0.008, 0.13, m.satin, -1.7, top + 0.012, bz + 0.12, { color: '#1f7a4d' });
  for (let i = 0; i < 14; i++) b.box(0.012 + r() * 0.022, 0.012, 0.012 + r() * 0.015, i % 3 ? m.black : m.chrome, -1.78 + r() * 0.16, top + 0.02, bz + 0.07 + r() * 0.1); b.box(0.01, 0.01, 0.01, m.led, -1.63, top + 0.02, bz + 0.17);
  for (let i = 0; i < 9; i++) b.add(new THREE.TorusGeometry(0.028, 0.004, 6, 20), m.chrome, { x: -1.42, y: top + 0.03, z: bz + 0.02 + i * 0.009 }); b.box(0.09, 0.02, 0.12, m.black, -1.42, top, bz + 0.05); b.cyl(0.011, 0.014, 0.14, m.satin, -1.38, top + 0.075, bz + 0.15, { rx: 1.0, color: '#e4572e' });

  // the printer, making a tiny Spinel
  const gx = 0.95, gz = bz - 0.03, gy = top, pr = new Batch(), dark = { color: '#2b2f35' };
  b.box(0.5, 0.07, 0.46, m.satin, gx, gy, gz, { ...dark, r: 0.015 }); b.box(0.32, 0.012, 0.3, m.chrome, gx, gy + 0.085, gz); b.box(0.12, 0.035, 0.006, m.led, gx + 0.14, gy + 0.018, gz + 0.232);
  for (const s of [-1, 1]) b.box(0.035, 0.5, 0.05, m.satin, gx + s * 0.225, gy + 0.05, gz - 0.06, dark); b.box(0.485, 0.04, 0.05, m.satin, gx, gy + 0.55, gz - 0.06, dark);
  b.add(new THREE.TorusGeometry(0.075, 0.03, 12, 32), m.satin, { x: gx, y: gy + 0.69, z: gz - 0.06, color: '#ff5d86' });
  b.lathe([[0, 0], [0.035, 0.004], [0.06, 0.03], [0.07, 0.07], [0.0685, 0.1], [0, 0.1]], m.satin, gx, gy + 0.097, gz, { color: '#ff5d86', seg: 32 });
  const bar = new THREE.Group(); parent.add(bar); pr.box(0.43, 0.025, 0.025, m.chrome, 0, 0, -0.045); pr.build(bar); bar.position.set(gx, gy + 0.235, gz);
  const head = new THREE.Group(), hb = new Batch(); hb.box(0.07, 0.08, 0.06, m.black, 0, 0, 0, { r: 0.01 }); hb.lathe([[0.003, -0.035], [0.012, -0.012], [0.012, 0]], m.brass, 0, 0, 0.0); hb.box(0.012, 0.012, 0.004, m.led, 0, 0.045, 0.031); hb.build(head); bar.add(head);

  // desk lamp on springs
  const lamp = new THREE.Group(), lb = new Batch(), lx = 1.72; parent.add(lamp);
  lb.cyl(0.08, 0.09, 0.025, m.satin, lx, top, bz - 0.12, { color: '#d9a441', seg: 32 }); lb.tube([[lx, top + 0.02, bz - 0.12], [lx + 0.16, top + 0.36, bz - 0.14]], 0.009, m.chrome, { steps: 4 }); lb.tube([[lx + 0.16, top + 0.36, bz - 0.14], [lx - 0.14, top + 0.62, bz - 0.02]], 0.009, m.chrome, { steps: 4 });
  lb.lathe([[0.03, 0.12], [0.045, 0.1], [0.05, 0.07], [0.1, 0], [0.095, 0], [0.045, 0.07]], m.satin, lx - 0.17, top + 0.53, bz + 0.0, { color: '#d9a441', rz: -0.35, seg: 36 }); lb.build(lamp);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff2dc, emissive: 0xffd09a })); bulb.position.set(lx - 0.18, top + 0.55, bz + 0.01); lamp.add(bulb);

  /* ---------- the cabinet that is still drying ---------- */
  const cab = new THREE.Group(), cb = new Batch(), W = 0.92, H = 0.86; parent.add(cab); cab.position.set(-2.05, F, -5.45); cab.rotation.y = 0.5;
  cb.box(W, H - 0.02, 0.42, m.oak, 0, 0.09, 0, { color: '#d2a878' }); cb.box(W + 0.05, 0.035, 0.47, m.oak, 0, H + 0.07, 0, { color: '#d2a878', r: 0.008 }); for (const x of [-0.38, 0.38]) for (const z of [-0.15, 0.15]) cb.cyl(0.022, 0.016, 0.1, m.walnut, x, 0, z);
  cb.build(cab);
  const paint = (c, w, h) => {
    c.fillStyle = '#c99c6b'; c.fillRect(0, 0, w, h); const q = seeded(8); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(110,70,35,${q() * 0.25})`; c.lineWidth = 1 + q() * 2; const y = q() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + q() * 14 - 7, w * 0.7, y + q() * 14 - 7, w, y); c.stroke(); }
    c.fillStyle = '#ff5d86'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.5); for (let x = w; x >= 0; x -= 10) c.lineTo(x, h * (0.6 + Math.sin(x * 0.021) * 0.05) + (q() < 0.14 ? 30 + q() * 60 : q() * 12)); c.fill();
    for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(255,${q() < 0.5 ? '190,205' : '50,100'},0.16)`; c.lineWidth = 2 + q() * 3; const y = q() * h * 0.55, x = q() * w * 0.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 60 + q() * 160, y + q() * 6); c.stroke(); }
    c.strokeStyle = 'rgba(60,25,25,0.6)'; c.lineWidth = 5; c.strokeRect(8, 8, w / 2 - 12, h - 16); c.strokeRect(w / 2 + 4, 8, w / 2 - 12, h - 16);
  };
  const door = sheet(cab, 0, 0.09 + (H - 0.02) / 2, 0.2115, W - 0.03, H - 0.05, paint, { rough: 0.28 });
  const knobs = new Batch(); for (const s of [-1, 1]) knobs.ball(0.018, m.brass, s * 0.05, 0.55, 0.23); knobs.build(cab);
  const sign = sheet(cab, 0.03, 0.31, 0.225, 0.34, 0.2, (c, w, h) => { c.fillStyle = '#f7f1df'; c.fillRect(0, 0, w, h); c.fillStyle = '#b51f47'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 96px "Josefin Sans", sans-serif'; c.fillText('WET', w / 2, h * 0.32); c.fillText('PAINT', w / 2, h * 0.7); }, { rz: -0.06 }); sign.castShadow = true;
  const cloth = sheet(parent, -1.95, F + 0.006, -5.25, 2.1, 1.7, (c, w, h) => { c.fillStyle = '#e4dcc9'; c.fillRect(0, 0, w, h); const q = seeded(4); for (let i = 0; i < 70; i++) { c.fillStyle = ['#ff5d86', '#ff5d86', '#5f7d74', '#d9a441'][(q() * 4) | 0]; c.beginPath(); c.ellipse(q() * w, h * (0.35 + q() * 0.6), 2 + q() * 9, 2 + q() * 6, q() * 3, 0, 7); c.fill(); } }, { rx: -Math.PI / 2, rough: 1 }); cloth.rotation.z = 0.12;
  contactShadow(parent, -2.05, -5.4, 1.5, 1.1, 0.7, F + 0.012);
  // paint tin and brush
  b.cyl(0.09, 0.09, 0.19, m.chrome, -1.32, F + 0.007, -5.02, { seg: 36 }); b.cyl(0.094, 0.094, 0.08, m.satin, -1.32, F + 0.05, -5.02, { seg: 36, color: '#f7f1df' }); b.cyl(0.082, 0.082, 0.004, m.satin, -1.32, F + 0.196, -5.02, { seg: 36, color: '#ff5d86' }); b.add(new THREE.TorusGeometry(0.093, 0.003, 6, 30, Math.PI), m.chrome, { x: -1.32, y: F + 0.19, z: -5.02, rx: 0.7 });
  b.cyl(0.011, 0.014, 0.16, m.satin, -1.3, F + 0.23, -4.98, { rz: 1.35, color: '#5f7d74' }); b.box(0.06, 0.02, 0.05, m.chrome, -1.42, F + 0.2, -4.98); b.box(0.07, 0.016, 0.048, m.satin, -1.48, F + 0.198, -4.98, { color: '#ff5d86' });
  contactShadow(parent, -1.32, -5.0, 0.4, 0.4, 0.6, F + 0.013);

  /* ---------- stool ---------- */
  b.cyl(0.18, 0.18, 0.045, m.walnut, 0.35, F + 0.62, -5.95, { seg: 40, uv: 'metres' }); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; b.tube([[0.35 + Math.cos(a) * 0.12, F + 0.62, -5.95 + Math.sin(a) * 0.12], [0.35 + Math.cos(a) * 0.22, F, -5.95 + Math.sin(a) * 0.22]], 0.013, m.black, { steps: 2 }); } b.add(new THREE.TorusGeometry(0.18, 0.009, 8, 36), m.black, { x: 0.35, y: F + 0.22, z: -5.95, rx: Math.PI / 2 });
  contactShadow(parent, 0.35, -5.95, 0.8, 0.8, 0.6);

  const ceiling = ceilingLamp(parent, m, -0.7, -4.8, place.height);
  b.build(parent, -5);

  /* ---------- behaviour ---------- */
  let prints = 0;
  const touch = () => {
    const map = door.material.map, c = map.image.getContext('2d'), w = map.image.width, h = map.image.height;
    if (prints >= 9) { paint(c, w, h); prints = 0; } // a fresh coat
    const x = w * (0.16 + Math.random() * 0.68), y = h * (0.14 + Math.random() * 0.36), a = Math.random() - 0.5;
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(214,52,98,0.85)';
    c.beginPath(); c.ellipse(0, 0, 27, 25, 0, 0, 7); c.fill();
    for (const [dx, dy, l, t] of [[-19, -35, 17, -0.18], [0, -41, 19, 0], [19, -35, 17, 0.18], [35, -5, 15, 1]]) { c.save(); c.translate(dx, dy); c.rotate(t); c.beginPath(); c.ellipse(0, 0, 8, l, 0, 0, 7); c.fill(); c.restore(); }
    c.restore(); map.needsUpdate = true; prints++;
    world.emit('paint');
  };
  const near = { pitch: 2, yaw: 2, ceiling: place.y + 3.0 };
  const room = {
    shell, lit: 1,
    light: { x: -0.7, z: -4.8, tz: -0.35, color: '#ffe6c4', power: 16, fx: 1.4, fz: BACK + 1.1, fill: '#ffd8a4', fillPower: 6 },
    focus: Object.fromEntries(plans.map((_, i) => [i, { ...near, look: at(-0.36 + i * 0.78 + 0.1, F + 1.9, BACK), fit: [1.7, 1.12], tall: [1.1, 1.1], robot: at(i < 2 ? -0.36 + i * 0.78 - 0.72 : 0.42, 1.62, BACK + 0.75) }])),
    update({ time, look, calm }) {
      const t = calm ? 1 : time;
      head.position.x = Math.sin(t * 2.7) * 0.055; bar.position.z = gz + Math.sin(t * 0.9) * 0.05;
      const on = room.lit * (0.45 + look.lamps * 0.7); ceiling.emissiveIntensity = on * 0.95; bulb.material.emissiveIntensity = on * 2.4;
    },
  };
  world.clickable(cab, { stop, label: 'Wet paint', action: touch });
  for (const o of [lamp, ceiling.userData.shade]) world.clickable(o, { stop, label: 'Light switch', action: () => { room.lit = room.lit ? 0 : 1; world.emit('tick'); world.relight('workshop'); } });
  return room;
}
