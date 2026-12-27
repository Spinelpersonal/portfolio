// Floor 9, the study: an old computer that shows what is going on right now, books and a telescope.
import * as THREE from 'three';
import { Batch, seeded } from '../scene/kit.js';
import { ROOM } from '../scene/layout.js';
import { buildShell, contactShadow } from './shell.js';
import { BOOKS, books, ceilingLamp, fitText, picture, plant, rug, sheet } from './pieces.js';

const F = ROOM.floor, BACK = ROOM.back;

export function studyRoom({ parent, m: all, content, world, room: place, stop }) {
  const m = all.in, b = new Batch(), r = seeded(91);
  const shell = buildShell(parent, all, place, { wall: '#6f8ea9', wainscot: '#e6e2d8', curtain: '#d8c7a6', door: 3.05 });
  const at = (x, y, z) => new THREE.Vector3(place.x + x, place.y + y, place.z + z);

  /* ---------- desk with rounded ends ---------- */
  const dx = -1.35, dz = BACK + 0.62, top = F + 0.76, w = 2.3, d = 0.82;
  const plate = new THREE.Shape(); plate.absarc(w / 2 - d / 2, 0, d / 2, -Math.PI / 2, Math.PI / 2); plate.absarc(-w / 2 + d / 2, 0, d / 2, Math.PI / 2, Math.PI * 1.5);
  const slab = (s, h, y, mat, opts = {}) => { const g = new THREE.ExtrudeGeometry(plate, { depth: h, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-Math.PI / 2); g.scale(s, 1, s); b.add(g, mat, { x: dx, y, z: dz, ...opts }); };
  slab(1, 0.045, top - 0.045, m.walnut); slab(1.004, 0.012, top - 0.05, m.brass); slab(0.93, 0.05, F + 0.06, m.walnut, { color: '#b09684' }); slab(0.9, 0.06, F, m.black);
  for (const s of [-1, 1]) {
    b.box(0.5, 0.62, 0.7, m.walnut, dx + s * 0.6, F + 0.1, dz, { r: 0.02 });
    for (let i = 0; i < 3; i++) { b.box(0.46, 0.18, 0.02, m.walnut, dx + s * 0.6, F + 0.13 + i * 0.195, dz + 0.35, { r: 0.006, color: '#c9a994' }); b.box(0.16, 0.016, 0.022, m.brass, dx + s * 0.6, F + 0.21 + i * 0.195, dz + 0.364, { r: 0.006 }); }
  }
  contactShadow(parent, dx, dz + 0.15, 3.1, 1.6, 0.8);

  /* ---------- the computer ---------- */
  const cx = dx - 0.12, cz = dz - 0.1, beige = { color: '#d9cfb8' }, group = new THREE.Group(), cb = new Batch(); parent.add(group);
  cb.box(0.5, 0.1, 0.42, m.satin, cx, top, cz, { ...beige, r: 0.015 }); cb.box(0.13, 0.012, 0.004, m.black, cx + 0.13, top + 0.045, cz + 0.211); cb.box(0.012, 0.012, 0.004, m.led, cx - 0.2, top + 0.045, cz + 0.211);
  cb.box(0.48, 0.41, 0.36, m.satin, cx, top + 0.115, cz - 0.01, { ...beige, r: 0.035, seg: 4 }); cb.box(0.42, 0.335, 0.02, m.satin, cx, top + 0.155, cz + 0.168, { color: '#b9ae96', r: 0.02, seg: 3 }); cb.box(0.38, 0.295, 0.012, m.black, cx, top + 0.175, cz + 0.174, { r: 0.02, seg: 3 });
  for (let i = 0; i < 8; i++) cb.box(0.3, 0.004, 0.012, m.black, cx, top + 0.522, cz - 0.12 + i * 0.026);
  cb.box(0.46, 0.028, 0.17, m.satin, cx - 0.02, top, cz + 0.33, { ...beige, r: 0.01, rx: 0.05 });
  for (let y = 0; y < 4; y++) for (let x = 0; x < 13; x++) cb.box(0.026, 0.012, 0.026, m.satin, cx - 0.215 + x * 0.0325, top + 0.03 - y * 0.0015, cz + 0.275 + y * 0.034, { color: x > 10 ? '#cf2a55' : x < 1 ? '#a39a86' : '#efe8d6', r: 0.004, seg: 1 });
  cb.box(0.065, 0.028, 0.1, m.satin, cx + 0.34, top, cz + 0.33, { ...beige, r: 0.012 }); cb.tube([[cx + 0.34, top + 0.01, cz + 0.28], [cx + 0.36, top + 0.01, cz + 0.18], [cx + 0.27, top + 0.01, cz + 0.1]], 0.004, m.black, { steps: 10, seg: 6 });
  cb.build(group);
  const items = content.now.items.slice(0, 4);
  const draw = (c, W, H, blink = true) => {
    const g = c.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.7); g.addColorStop(0, '#0d2a1f'); g.addColorStop(1, '#04100b'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.shadowColor = '#4dffa0'; c.shadowBlur = 8;
    const step = (H - 40) / (items.length + 0.35);
    items.forEach((it, i) => { const y = 48 + i * step; c.fillStyle = '#3aa873'; fitText(c, it.label, 34, y, W - 70, 24); c.fillStyle = '#9dffca'; fitText(c, it.text, 34, y + 38, W - 70, 36); });
    if (blink) { c.fillStyle = '#9dffca'; c.fillRect(34, H - 42, 16, 24); }
    c.shadowBlur = 0; c.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.6);
  };
  const screen = sheet(group, cx, top + 0.3225, cz + 0.182, 0.36, 0.275, draw, { emissive: 1.5, rough: 0.2 });

  /* ---------- on the desk ---------- */
  const lamp = new THREE.Group(), lb = new Batch(), lx = dx + 0.72, lz = dz - 0.12; parent.add(lamp);
  lb.cyl(0.085, 0.1, 0.028, m.brass, lx, top, lz, { seg: 36 }); lb.cyl(0.011, 0.011, 0.33, m.brass, lx, top + 0.02, lz); lb.ball(0.016, m.brass, lx, top + 0.4, lz); lb.build(lamp);
  const green = new THREE.MeshPhysicalMaterial({ color: 0x1c6b4a, emissive: 0x2fa06c, roughness: 0.18, clearcoat: 1, side: THREE.DoubleSide });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 28, 1, true, Math.PI * 0.5, Math.PI), green); shade.rotation.set(0, 0, Math.PI / 2); shade.position.set(lx, top + 0.325, lz + 0.02); shade.castShadow = true; lamp.add(shade);
  const tube = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.2, 4, 12), new THREE.MeshStandardMaterial({ color: 0xfff2dc, emissive: 0xffd9a4 })); tube.rotation.z = Math.PI / 2; tube.position.set(lx, top + 0.33, lz + 0.02); lamp.add(tube);
  b.lathe([[0.03, 0], [0.038, 0.004], [0.042, 0.09], [0.038, 0.091], [0.034, 0.012], [0, 0.011]], m.satin, dx + 0.42, top, dz + 0.18, { color: '#cf2a55' }); b.add(new THREE.TorusGeometry(0.025, 0.007, 8, 20), m.satin, { x: dx + 0.468, y: top + 0.047, z: dz + 0.18, color: '#cf2a55' }); b.cyl(0.034, 0.034, 0.003, m.soil, dx + 0.42, top + 0.072, dz + 0.18);
  ['#38594f', '#e0d8c4', '#a8482f', '#1f3350'].forEach((color, i) => b.box(0.24 - i * 0.012, 0.032, 0.17, m.satin, dx - 0.78, top + i * 0.033, dz - 0.14, { color, ry: (r() - 0.5) * 0.35, r: 0.004, seg: 1 }));
  sheet(parent, dx - 0.72, top + 0.004, dz + 0.17, 0.2, 0.28, (c, W, H) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, W, H); c.strokeStyle = '#33415a'; c.lineWidth = 4; for (let i = 0; i < 13; i++) { c.beginPath(); c.moveTo(50, 70 + i * 46); c.lineTo(i % 5 === 4 ? 230 : 380 + r() * 80, 70 + i * 46 + r() * 4); c.stroke(); } }, { rx: -Math.PI / 2, rz: 0.25 });
  b.cyl(0.004, 0.004, 0.15, m.satin, dx - 0.58, top + 0.009, dz + 0.2, { rx: Math.PI / 2, rz: 0.5, color: '#d9a441', seg: 8 });

  /* ---------- chair ---------- */
  const chair = new THREE.Group(), hb = new Batch(), seat = { color: '#a8482f', uv: 'local' };
  hb.cyl(0.24, 0.23, 0.08, m.wool, 0, 0.43, 0, { seg: 40, ...seat }); hb.add(new THREE.TorusGeometry(0.235, 0.03, 12, 40), m.wool, { y: 0.47, rx: Math.PI / 2, ...seat });
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.1; hb.box(0.062, 0.3 + Math.cos(a) * 0.08, 0.05, m.wool, Math.sin(a) * 0.27, 0.56, Math.cos(a) * 0.27, { r: 0.024, seg: 4, ry: a, ...seat }); }
  hb.add(new THREE.TorusGeometry(0.275, 0.012, 8, 36, 2.3), m.brass, { y: 0.55, rx: Math.PI / 2, rz: 0.42 });
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; hb.tube([[Math.cos(a) * 0.17, 0.44, Math.sin(a) * 0.17], [Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25]], 0.015, m.walnut, { steps: 2 }); }
  hb.build(chair); chair.position.set(dx + 0.62, F, dz + 0.95); chair.rotation.y = 0.75; parent.add(chair); contactShadow(parent, dx + 0.62, dz + 0.95, 0.95, 0.95, 0.7, F + 0.02);

  /* ---------- bookcase ---------- */
  const kx = 1.25, kw = 1.9, kh = 2.5, kd = 0.34, kz = BACK + kd / 2, rows = 5, rh = (kh - 0.16) / rows, frame = { color: '#c9a994' };
  b.box(kw, kh, 0.02, m.walnut, kx, F, BACK + 0.012, { color: '#8d7363' }); for (const x of [-kw / 2, 0, kw / 2]) b.box(0.035, kh, kd, m.walnut, kx + x, F, kz, frame);
  for (let i = 0; i <= rows; i++) b.box(kw, 0.032, kd, m.walnut, kx, F + 0.1 + i * rh - 0.032, kz, frame); b.box(kw + 0.08, 0.06, kd + 0.05, m.walnut, kx, F + kh, kz, frame); b.box(kw - 0.25, 0.06, kd, m.walnut, kx, F + kh + 0.06, kz, frame); b.box(kw - 0.6, 0.06, kd - 0.04, m.walnut, kx, F + kh + 0.12, kz, frame);
  for (let i = 0; i < rows; i++) for (const s of [0, 1]) {
    const x0 = kx - kw / 2 + 0.03 + s * (kw / 2), y = F + 0.1 + i * rh, z = BACK + kd - 0.03;
    if (i === 2 && s === 0) { // a small ship's globe
      b.lathe([[0.07, 0], [0.075, 0.01], [0.02, 0.03], [0.014, 0.09]], m.brass, x0 + 0.24, y, kz); b.ball(0.115, m.satin, x0 + 0.24, y + 0.2, kz, { color: '#3f7f8c', seg: 32, rings: 20 });
      for (const [a, t, s2] of [[0.2, 1.2, 0.05], [0.9, 1.7, 0.04], [-0.5, 1.0, 0.045], [1.5, 1.3, 0.05], [-0.1, 1.9, 0.03]]) b.ball(s2, m.satin, x0 + 0.24 + Math.sin(t) * Math.sin(a) * 0.075, y + 0.2 + Math.cos(t) * 0.075, kz + Math.sin(t) * Math.cos(a) * 0.075, { color: '#c9b06a', seg: 14, rings: 10 });
      b.add(new THREE.TorusGeometry(0.13, 0.006, 8, 40), m.brass, { x: x0 + 0.24, y: y + 0.2, z: kz, rz: 0.4, ry: 0.35 }); books(b, m, r, x0 + 0.48, x0 + 0.84, y, z, { tall: 0.3, lean: false }); continue;
    }
    if (i === 3 && s === 1) { books(b, m, r, x0, x0 + 0.42, y, z, { tall: 0.32 }); b.lathe([[0.03, 0], [0.06, 0.01], [0.085, 0.09], [0.05, 0.17], [0.035, 0.2], [0.05, 0.23]], m.satin, x0 + 0.7, y, kz, { color: '#e4a13c' }); continue; }
    books(b, m, r, x0, x0 + (0.62 + r() * 0.24), y, z, { tall: 0.27 + r() * 0.07, colors: s ? BOOKS : [...BOOKS].reverse(), lean: r() < 0.5 });
  }
  contactShadow(parent, kx, BACK + 0.4, kw + 0.6, 0.9, 0.7); plant(parent, b, m, -3.05, -7.2, { size: 0.95, pot: '#d8cdb6' });

  /* ---------- star chart, telescope, rug ---------- */
  picture(parent, b, m, dx, F + 2.02, 1.25, 0.86, (c, W, H) => {
    c.fillStyle = '#14233d'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(217,181,107,0.55)'; c.lineWidth = 1.5; for (const q of [0.14, 0.27, 0.4]) { c.beginPath(); c.arc(W / 2, H / 2, W * q * 0.82, 0, 7); c.stroke(); } for (let i = 0; i < 12; i++) { const a = i * 0.5236; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + Math.cos(a) * W * 0.33, H / 2 + Math.sin(a) * W * 0.33); c.stroke(); }
    const q = seeded(33); for (let i = 0; i < 190; i++) { c.fillStyle = `rgba(255,245,220,${0.3 + q() * 0.7})`; c.beginPath(); c.arc(q() * W, q() * H, 0.6 + q() * 1.5, 0, 7); c.fill(); }
    const lines = [[[110, 70], [150, 92], [186, 84], [214, 118], [196, 154], [238, 172], [214, 118]], [[290, 60], [330, 84], [322, 130], [282, 138], [290, 60]], [[90, 190], [134, 214], [176, 206], [190, 244]], [[300, 190], [342, 176], [370, 212], [340, 240], [300, 190]]];
    c.strokeStyle = '#f0d79a'; c.fillStyle = '#fff3d0'; c.lineWidth = 2; for (const l of lines) { c.beginPath(); l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); for (const [x, y] of l) { c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); } }
  }, { frame: 'brass' });
  const scope = new THREE.Group(), sb = new Batch(); parent.add(scope);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; sb.tube([[0, 1.12, 0], [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36]], 0.016, m.walnut, { steps: 2 }); } sb.cyl(0.035, 0.045, 0.12, m.brass, 0, 1.08, 0);
  const tilt = { rz: 1.16 }, dir = [-Math.sin(1.16), Math.cos(1.16)];
  for (const [k, l, r0, mat] of [[0.06, 0.62, 0.042, m.brass], [0.42, 0.34, 0.052, m.satin], [0.6, 0.05, 0.06, m.brass], [-0.33, 0.2, 0.026, m.black], [-0.46, 0.05, 0.032, m.brass]]) sb.cyl(r0, r0, l, mat, dir[0] * k, 1.26 + dir[1] * k, 0, { ...tilt, seg: 28, color: mat === m.satin ? '#1f3350' : undefined });
  sb.build(scope); scope.position.set(-2.72, F, -5.55); scope.rotation.y = 0.12; contactShadow(parent, -2.72, -5.55, 1.1, 1.0, 0.5);
  rug(parent, b, m, -0.7, -4.75, 3.3, 2.1, (c, W, H) => { c.fillStyle = '#ddd0b4'; c.fillRect(0, 0, W, H); c.strokeStyle = '#a8482f'; for (let i = 0; i < 4; i++) { c.lineWidth = i % 2 ? 5 : 15; c.strokeRect(20 + i * 24, 20 + i * 24, W - 40 - i * 48, H - 40 - i * 48); } for (let x = 0; x < 7; x++) for (let y = 0; y < 3; y++) { const X = 180 + x * 68, Y = 165 + y * 80; c.fillStyle = (x + y) % 2 ? '#33506b' : '#a8482f'; c.beginPath(); c.moveTo(X, Y + 26); c.lineTo(X - 28, Y + 26); c.arc(X, Y + 26, 28, Math.PI, 0); c.fill(); } });

  const ceiling = ceilingLamp(parent, m, -0.7, -4.8, place.height);
  b.build(parent, -5);

  /* ---------- behaviour ---------- */
  let blink = true, gazing = 0;
  const room = {
    shell, lit: 1,
    light: { x: -0.7, z: -4.8, tz: -0.35, color: '#ffe0b8', power: 14, fx: dx, fz: BACK + 1.3, fill: '#ffd8a4', fillPower: 6 },
    focus: { screen: { look: at(cx, top + 0.3, cz + 0.17), fit: [0.95, 0.52], tall: [0.62, 0.55], pitch: 7, yaw: 3, ceiling: place.y + 3.0, robot: at(cx + 0.52, top + 0.42, cz + 0.3) } },
    redraw() { const i = screen.material.map; draw(i.image.getContext('2d'), i.image.width, i.image.height, blink); i.needsUpdate = true; },
    update({ time, dt, look, calm }) {
      const now = calm || time % 1.1 < 0.65; if (now !== blink) { blink = now; room.redraw(); }
      const on = room.lit * (0.45 + look.lamps * 0.7); ceiling.emissiveIntensity = on * 0.95; tube.material.emissiveIntensity = on * 2.6; green.emissiveIntensity = on * 0.35;
      gazing = Math.max(0, gazing - dt); scope.rotation.y = 0.12 + (calm ? 0 : Math.sin(Math.min(1, gazing / 2.4) * Math.PI) * 0.5);
    },
  };
  world.clickable(group, { stop, label: 'Computer', action: () => world.emit('look', 'now', 'screen') });
  world.clickable(scope, { stop, label: 'Telescope', action: () => { gazing = 2.4; world.emit('stars'); } });
  for (const o of [lamp, ceiling.userData.shade]) world.clickable(o, { stop, label: 'Light switch', action: () => { room.lit = room.lit ? 0 : 1; world.emit('tick'); world.relight('now'); } });
  return room;
}
