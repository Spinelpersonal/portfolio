// The lobby: marble, a wall of brass letterboxes (one per link), a clock, a bell and the lift.
import * as THREE from 'three';
import { Batch } from '../scene/kit.js';
import { ROOM } from '../scene/layout.js';
import { buildShell, contactShadow } from './shell.js';
import { fitText, plant, sheet } from './pieces.js';

const F = ROOM.floor, BACK = ROOM.back;

export function lobbyRoom({ parent, m: all, content, world, room: place, stop }) {
  const m = all.in, b = new Batch();
  const shell = buildShell(parent, all, place, { wall: '#efe5d3', wallMaterial: 'marble', floor: 'marble', floorColor: '#a99c88', trim: '#e3cf9f', door: false });
  const at = (x, y, z) => new THREE.Vector3(place.x + x, place.y + y, place.z + z);
  const dark = { color: '#3f524c' }, clicks = new THREE.MeshBasicMaterial();
  const zone = (x, y, z, w, h, d, label, action) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), clicks); p.visible = false; p.position.set(x, y, z); parent.add(p); world.clickable(p, { stop, label, action }); };

  // dark base and stepped pilasters with brass tops
  b.box(ROOM.half * 2, 0.42, 0.05, m.marble, 0, F, BACK + 0.025, dark); b.box(ROOM.half * 2, 0.03, 0.06, m.brass, 0, F + 0.42, BACK + 0.03);
  for (const x of [-3.5, -0.75, 2.3]) {
    for (const [w, d] of [[0.5, 0.07], [0.36, 0.12], [0.2, 0.17]]) b.box(w, 6.3, d, m.marble, x, F, BACK + d / 2, dark);
    for (let i = -2; i <= 2; i++) b.box(0.025, 0.9 - Math.abs(i) * 0.2, 0.025, m.brass, x + i * 0.055, F + 4.2 + Math.abs(i) * 0.1, BACK + 0.18);
  }

  /* ---------- letterboxes ---------- */
  const cols = 4, rows = 5, w = 0.5, h = 0.27, x0 = -3.16, y0 = F + 1.02, z = BACK + 0.2;
  b.box(cols * w + 0.16, rows * h + 0.16, 0.2, m.brass, x0 + (cols * w) / 2, y0 - 0.08, BACK + 0.1, { color: '#b8995c' });
  b.box(cols * w + 0.3, 0.07, 0.42, m.marble, x0 + (cols * w) / 2, y0 - 0.15, BACK + 0.21, dark); b.box(cols * w + 0.1, 0.8, 0.26, m.marble, x0 + (cols * w) / 2, F, BACK + 0.13, dark);
  b.box(cols * w + 0.26, 0.05, 0.27, m.brass, x0 + (cols * w) / 2, y0 + rows * h + 0.08, BACK + 0.135); b.box(cols * w - 0.2, 0.05, 0.24, m.brass, x0 + (cols * w) / 2, y0 + rows * h + 0.13, BACK + 0.12); b.box(cols * w - 0.7, 0.05, 0.2, m.brass, x0 + (cols * w) / 2, y0 + rows * h + 0.18, BACK + 0.1);
  const links = content.lobby.links, order = []; for (const row of [3, 2, 1, 4, 0]) for (let c = 0; c < cols; c++) order.push([c, row]);
  const flaps = [];
  order.forEach(([c, row], i) => {
    const x = x0 + (c + 0.5) * w, y = y0 + row * h, link = links[i], group = new THREE.Group(), g = new Batch();
    g.box(w - 0.035, h - 0.035, 0.022, m.brass, 0, 0.0175, 0, { r: 0.008, color: link ? '#ffe2a8' : '#cdb27a' }); g.box(w * 0.56, 0.016, 0.01, m.black, 0, h * 0.78, 0.012);
    g.cyl(0.013, 0.013, 0.012, m.chrome, w * 0.42, h * 0.4, 0.014, { rx: Math.PI / 2, seg: 16 });
    if (!link) g.box(0.13, 0.045, 0.008, m.satin, -0.02, h * 0.25, 0.012, { color: '#8f7440' });
    g.build(group); group.position.set(x, y, z + 0.012); parent.add(group);
    if (!link) return;
    sheet(group, -0.028, h * 0.4, 0.0135, 0.38, 0.13, (k, W, H) => { k.fillStyle = '#fbf4e2'; k.fillRect(0, 0, W, H); k.fillStyle = '#2b2118'; k.textAlign = 'center'; k.textBaseline = 'middle'; fitText(k, link.name, W / 2, H * 0.55, W - 24, 104); }, { px: 420 });
    flaps[i] = { group, open: 0 };
    world.clickable(group, { stop, label: link.name, action: () => { flaps[i].open = 1; world.emit('link', i); } });
  });

  /* ---------- clock ---------- */
  const kx = x0 + (cols * w) / 2, ky = F + 3.12, ray = new Batch();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, l = i % 2 ? 0.16 : 0.26; ray.box(0.022, l, 0.02, m.brass, kx + Math.sin(a) * (0.42 + l / 2), ky + Math.cos(a) * (0.42 + l / 2) - l / 2, BACK + 0.03, { rz: -a }); }
  ray.cyl(0.43, 0.43, 0.05, m.brass, kx, ky, BACK + 0.035, { rx: Math.PI / 2, seg: 64 }); ray.build(parent, -5);
  const dial = sheet(parent, kx, ky, BACK + 0.063, 0.78, 0.78, (c, W) => { c.fillStyle = '#c99a4b'; c.fillRect(0, 0, W, W); c.fillStyle = '#f6efdd'; c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 6, 0, 7); c.fill(); c.fillStyle = '#17302c'; c.translate(W / 2, W / 2); for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * 0.10472); c.fillRect(i % 5 ? -1.5 : -7, -W / 2 + 24, i % 5 ? 3 : 14, i % 5 ? 14 : i % 15 ? 44 : 74); c.restore(); } });
  dial.geometry = new THREE.CircleGeometry(0.385, 64);
  const hand = (len, wide, zz) => { const g = new THREE.Mesh(new THREE.BoxGeometry(wide, len, 0.008).translate(0, len * 0.4, 0), m.black); g.position.set(kx, ky, BACK + zz); parent.add(g); return g; };
  const hours = hand(0.24, 0.026, 0.072), minutes = hand(0.36, 0.016, 0.082);

  /* ---------- the lift ---------- */
  const lx = 0.78, lw = 1.5, lh = 2.6;
  for (const [d, e] of [[0.3, 0.06], [0.2, 0.11], [0.1, 0.16]]) { for (const s of [-1, 1]) b.box(0.1, lh + d * 0.9, e, e > 0.1 && e < 0.15 ? m.marble : m.brass, lx + s * (lw / 2 + d - 0.05), F, BACK + e / 2, e === 0.11 ? dark : {}); b.box(lw + d * 2, 0.1, e, e === 0.11 ? m.marble : m.brass, lx, F + lh + d - 0.1, BACK + e / 2, e === 0.11 ? dark : {}); }
  const leaf = (side) => (c, W, H) => {
    const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#0e2a25'); g.addColorStop(0.5, '#1a4c42'); g.addColorStop(1, '#0e2a25'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#d9b56b'; c.lineWidth = 6; const X = side < 0 ? W : 0, Y = H * 0.86; for (let i = 0; i <= 15; i++) { const a = i * (Math.PI / 2 / 15), dx = side < 0 ? -Math.cos(a) : Math.cos(a); c.beginPath(); c.moveTo(X + dx * W * 0.4, Y - Math.sin(a) * W * 0.4); c.lineTo(X + dx * (W * 0.85 + Math.sin(a) * H * 0.42), Y - Math.sin(a) * (W * 0.85 + Math.sin(a) * H * 0.42)); c.stroke(); }
    c.lineWidth = 7; c.strokeRect(18, 18, W - 36, H - 36); c.lineWidth = 3; c.strokeRect(32, 32, W - 64, H - 64);
  };
  for (const s of [-1, 1]) { const p = sheet(parent, lx + s * lw / 4, F + lh / 2, BACK + 0.035, lw / 2 - 0.006, lh, leaf(s), { rough: 0.32 }); p.material.metalness = 0.25; }
  b.box(0.008, lh, 0.02, m.black, lx, F, BACK + 0.028);
  sheet(parent, lx, F + lh + 0.62, BACK + 0.05, 0.9, 0.5, (c, W, H) => { c.fillStyle = '#c99a4b'; c.fillRect(0, 0, W, H); c.fillStyle = '#0b241f'; c.beginPath(); c.arc(W / 2, H - 24, W * 0.46, Math.PI, 0); c.fill(); c.strokeStyle = c.fillStyle = '#f0d79a'; c.lineWidth = 4; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 38px "Josefin Sans", sans-serif'; ['L', '9', '18', '27', '36', 'R'].forEach((t, i) => { const a = Math.PI + 0.22 + i * ((Math.PI - 0.44) / 5); c.fillText(t, W / 2 + Math.cos(a) * W * 0.34, H - 24 + Math.sin(a) * W * 0.34); }); c.strokeStyle = '#ff4d74'; c.lineWidth = 8; c.beginPath(); c.moveTo(W / 2, H - 24); c.lineTo(W / 2 - W * 0.24, H - 60); c.stroke(); }, { rough: 0.3 });
  b.box(0.12, 0.26, 0.02, m.brass, lx + lw / 2 + 0.44, F + 1.05, BACK + 0.05, { r: 0.006 }); for (const [y, mat] of [[1.12, m.black], [1.22, m.led]]) b.cyl(0.024, 0.024, 0.02, mat, lx + lw / 2 + 0.44, F + y, BACK + 0.066, { rx: Math.PI / 2, seg: 20 });
  zone(lx, F + lh / 2, BACK + 0.1, lw, lh, 0.2, 'Lift', () => world.emit('basement'));

  /* ---------- lamps ---------- */
  const glow = new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: 0xffd49a, roughness: 0.4, side: THREE.DoubleSide });
  const cx = -0.62, cz = -6.0, cy = F + 3.2, chand = new Batch();
  for (const [rad, y, hh] of [[0.62, 0.42, 0.2], [0.44, 0.2, 0.2], [0.26, 0, 0.18]]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, hh, 48, 1, true), glow); s.position.set(cx, cy + y + hh / 2, cz); parent.add(s); for (const q of [0, hh]) chand.add(new THREE.TorusGeometry(rad, 0.013, 8, 64), m.brass, { x: cx, y: cy + y + q, z: cz, rx: Math.PI / 2 }); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; chand.box(0.01, hh, 0.01, m.brass, cx + Math.cos(a) * (rad + 0.004), cy + y, cz + Math.sin(a) * (rad + 0.004)); } }
  const under = new THREE.Mesh(new THREE.CircleGeometry(0.26, 40).rotateX(Math.PI / 2), glow); under.position.set(cx, cy + 0.004, cz); parent.add(under);
  chand.ball(0.05, m.brass, cx, cy - 0.04, cz); chand.cyl(0.016, 0.016, place.height - 3.82, m.brass, cx, cy + 0.62, cz); chand.build(parent, -4);
  for (const x of [-0.75, 2.3]) { // fan-shaped wall lights
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.05, 0.36, 28, 1, true, -Math.PI / 2, Math.PI), glow); s.position.set(x, F + 2.55, BACK + 0.17); parent.add(s);
    b.box(0.1, 0.12, 0.09, m.brass, x, F + 2.3, BACK + 0.21, { r: 0.01 }); b.lathe([[0.008, -0.07], [0.03, 0], [0.05, 0.03]], m.brass, x, F + 2.3, BACK + 0.22);
  }

  /* ---------- floor star, plants, bell ---------- */
  const star = sheet(parent, cx, F + 0.004, -5.35, 3.9, 3.9, (c, W) => {
    c.clearRect(0, 0, W, W); c.translate(W / 2, W / 2); const disc = (q, col) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, (W / 2) * q, 0, 7); c.fill(); };
    disc(0.99, '#c99a4b'); disc(0.97, '#26413b'); disc(0.85, '#c99a4b'); disc(0.84, '#b3a487');
    for (const [n, q, inner, col] of [[16, 0.8, 0.3, '#8f7a52'], [8, 0.8, 0.24, '#8f4a3a'], [8, 0.52, 0.2, '#26413b']]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + (n === 8 && q < 0.6 ? 0.3927 : 0), s = Math.PI / n, R = (W / 2) * q, I = (W / 2) * inner; for (const [t, tone] of [[-1, 0], [1, 0.22]]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a + t * s) * I, Math.sin(a + t * s) * I); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.closePath(); c.fillStyle = col; c.fill(); c.fillStyle = `rgba(0,0,0,${tone})`; c.fill(); } }
    disc(0.1, '#c99a4b'); disc(0.08, '#cf2a55');
  }, { rx: -Math.PI / 2, px: 1024, rough: 0.34 });
  star.geometry = new THREE.CircleGeometry(1.8, 72); star.renderOrder = 0;
  plant(parent, b, m, 2.62, -7.05, { size: 1.5, brass: true }); plant(parent, b, m, -0.78, -7.15, { size: 1.15, brass: true });
  const bell = new THREE.Group(), bb = new Batch(), bx = -2.3, bz = BACK + 0.31; bb.cyl(0.058, 0.062, 0.014, m.walnut, 0, 0, 0, { seg: 32 }); bb.lathe([[0.052, 0.016], [0.05, 0.03], [0.035, 0.05], [0.01, 0.06], [0, 0.06]], m.brass, 0, 0, 0, { seg: 40 }); bb.cyl(0.006, 0.006, 0.02, m.chrome, 0, 0.058, 0); bb.cyl(0.011, 0.011, 0.006, m.chrome, 0, 0.076, 0); bb.build(bell); bell.scale.setScalar(1.35); bell.position.set(bx, y0 - 0.08, bz); parent.add(bell);
  zone(bx, y0 - 0.02, bz, 0.2, 0.18, 0.2, 'Bell', () => world.emit('bell'));
  // a few letters on the ledge
  for (const [x, a, col] of [[-2.86, 0.2, '#f7f1e2'], [-2.8, -0.12, '#e8d9bd'], [-1.8, 0.5, '#f3d3d8']]) b.box(0.2, 0.006, 0.13, m.matte, x, y0 - 0.08 + (a < 0 ? 0.007 : 0.001), BACK + 0.33, { ry: a, color: col });
  contactShadow(parent, kx, BACK + 0.35, cols * w + 1, 1, 0.6);
  b.build(parent, -5);

  const room = {
    shell, lit: 1,
    light: { x: cx, z: cz + 0.5, drop: 3.9, tz: -0.3, color: '#ffe4c0', power: 27, fx: 0.4, fy: 2.6, fz: BACK + 1.4, fill: '#ffd6a0', fillPower: 10 },
    focus: { links: { look: at(kx + 0.1, y0 + rows * h * 0.55, z), fit: [2.7, 1.7], tall: [2.2, 1.9], pitch: 2, yaw: 8, ceiling: place.y + 6, robot: at(kx + 1.45, 1.7, z + 0.7) } },
    update({ dt, look }) {
      const t = new Date(), mins = t.getMinutes() + t.getSeconds() / 60;
      minutes.rotation.z = -mins * (Math.PI / 30); hours.rotation.z = -((t.getHours() % 12) + mins / 60) * (Math.PI / 6);
      glow.emissiveIntensity = 0.5 + look.lamps * 0.75;
      for (const f of flaps) { if (!f) continue; f.open = Math.max(0, f.open - dt / 1.1); f.group.rotation.x = -Math.sin(Math.min(1, f.open * 1.2) * Math.PI) * 0.16; }
    },
  };
  return room;
}
