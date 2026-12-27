// Floor 27, the record room: turntable, modular shelf, armchair and a tiny TV.
import * as THREE from 'three';
import { Batch, canvasTexture, seeded } from '../scene/kit.js';
import { buildShell, contactShadow } from './shell.js';
import { ceilingLamp } from './simple.js';
import { ROOM } from '../scene/layout.js';

const F = ROOM.floor; // height of the floor surface
const DEEP = -2.5; // the furniture stands at the far end of the room

export function favouritesRoom({ parent: shellGroup, m: all, content, world, room: place, stop }) {
  const m = all.in;
  const shell = buildShell(shellGroup, all, place, { wall: '#4c7c80', wainscot: '#3d666b', trim: '#e9e3d3', curtain: '#e6d8bb', door: 2.9 });
  const parent = new THREE.Group(); parent.position.z = DEEP; shellGroup.add(parent);
  const b = new Batch();
  const level = place.y, at = (x, y, z) => new THREE.Vector3(place.x + x, level + y, place.z + DEEP + z);

  /* ---------- modular shelf: chrome tubes, balls and coloured steel ---------- */
  const sx = -3.15, sz = -4.92, cw = 0.74, ch = 0.385, sd = 0.4, cols = 3, rows = 4, sy = F + 0.08;
  for (let c = 0; c <= cols; c++) for (const z of [-1, 1]) {
    b.cyl(0.0125, 0.0125, rows * ch, m.chrome, sx + c * cw, sy, sz + z * sd / 2, { seg: 10 });
    b.cyl(0.018, 0.018, 0.08, m.black, sx + c * cw, F, sz + z * sd / 2, { seg: 10 });
    for (let r = 0; r <= rows; r++) b.ball(0.0195, m.chrome, sx + c * cw, sy + r * ch, sz + z * sd / 2, { seg: 12, rings: 8 });
  }
  for (let r = 0; r <= rows; r++) {
    for (const z of [-1, 1]) b.cyl(0.0115, 0.0115, cols * cw, m.chrome, sx + cols * cw / 2, sy + r * ch, sz + z * sd / 2, { rz: Math.PI / 2, seg: 10 });
    for (let c = 0; c <= cols; c++) b.cyl(0.0115, 0.0115, sd, m.chrome, sx + c * cw, sy + r * ch, sz, { rx: Math.PI / 2, seg: 10 });
    b.box(cols * cw - 0.02, 0.01, sd - 0.02, m.satin, sx + cols * cw / 2, sy + r * ch - 0.005, sz, { color: '#f0c02e' });
  }
  for (let c = 0; c < cols; c++) b.box(cw - 0.02, rows * ch - 0.02, 0.008, m.satin, sx + (c + 0.5) * cw, sy + 0.01, sz - sd / 2, { color: '#e5ac1c' });
  for (const c of [0, cols]) b.box(0.008, rows * ch - 0.02, sd - 0.02, m.satin, sx + c * cw, sy + 0.01, sz, { color: '#f0c02e' });
  // two flap doors
  for (const [c, r] of [[0, 0], [2, 1]]) {
    b.box(cw - 0.03, ch - 0.03, 0.012, m.satin, sx + (c + 0.5) * cw, sy + r * ch + 0.015, sz + sd / 2, { color: '#f0c02e' });
    b.cyl(0.013, 0.013, 0.018, m.chrome, sx + (c + 0.5) * cw, sy + (r + 1) * ch - 0.07, sz + sd / 2 + 0.012, { rx: Math.PI / 2, seg: 14 });
  }
  contactShadow(parent, sx + cols * cw / 2, sz + 0.12, 2.7, 1, 0.75);

  const rnd = seeded(303);
  const cell = (c, r) => [sx + c * cw + 0.03, sy + r * ch + 0.006];
  // rows of spines; the last one leans
  const spines = (c, r, tall, thin, colors, fill = 1) => {
    let [x, y] = cell(c, r); const end = x + (cw - 0.06) * fill;
    while (x < end - 0.03) {
      const t = thin * (0.8 + rnd() * 0.5), h = tall * (0.9 + rnd() * 0.12), d = 0.2 + rnd() * 0.05, color = colors[(rnd() * colors.length) | 0];
      b.box(t, h, d, m.satin, x + t / 2, y, sz + 0.05, { color, r: 0.004, seg: 1 });
      b.box(t * 0.62, h * 0.26, 0.002, m.matte, x + t / 2, y + h * (0.52 + rnd() * 0.1), sz + 0.051 + d / 2, { color: rnd() < 0.6 ? '#f3eee0' : '#1d1f22' });
      x += t + 0.0018;
    }
    if (fill < 1) b.box(thin, tall, 0.2, m.satin, x + tall * 0.15, y - 0.002, sz + 0.05, { color: colors[0], rz: 0.24 });
  };
  const GAMES = ['#c8313f', '#1e64a8', '#2b8a5b', '#e8e6df', '#d8782c', '#20242b'], FILMS = ['#1f2229', '#3c2b4f', '#6e2230', '#23405a', '#c9a24a', '#46505a'], BOOKS = ['#a8482f', '#d7c49b', '#38594f', '#7a8ea0', '#8b5e7b', '#e0d8c4'];
  spines(0, 3, 0.19, 0.015, GAMES); spines(1, 3, 0.19, 0.015, GAMES, 0.72);
  spines(0, 2, 0.2, 0.017, FILMS); spines(1, 2, 0.2, 0.017, FILMS, 0.8);
  spines(0, 1, 0.27, 0.03, BOOKS, 0.62); spines(2, 3, 0.26, 0.032, BOOKS, 0.55);
  spines(1, 0, 0.315, 0.0055, ['#1c1d20', '#b33a3a', '#e6dfcf', '#2f5d73', '#d59b3a', '#4c6b46']); spines(2, 0, 0.315, 0.0055, ['#e6dfcf', '#1c1d20', '#824266', '#2f5d73', '#c8552f'], 0.9);
  // game console and controller
  { const [x, y] = cell(1, 1); b.box(0.36, 0.075, 0.24, m.satin, x + 0.22, y, sz + 0.03, { color: '#cfcfc9', r: 0.012 }); b.box(0.36, 0.022, 0.245, m.satin, x + 0.22, y + 0.03, sz + 0.03, { color: '#5b5f66' });
    b.box(0.02, 0.008, 0.004, m.led, x + 0.09, y + 0.055, sz + 0.152);
    b.box(0.13, 0.03, 0.07, m.satin, x + 0.54, y, sz + 0.1, { color: '#3a3d44', r: 0.014 }); for (const s of [-1, 1]) { b.ball(0.026, m.satin, x + 0.54 + s * 0.058, y + 0.02, sz + 0.115, { color: '#3a3d44' }); b.cyl(0.011, 0.009, 0.014, m.black, x + 0.54 + s * 0.026, y + 0.028, sz + 0.11, { seg: 12 }); } }
  // things on open shelves and on top
  { const [x, y] = cell(2, 2); b.lathe([[0.02, 0], [0.055, 0.005], [0.075, 0.07], [0.05, 0.15], [0.024, 0.19], [0.03, 0.215]], m.satin, x + 0.15, y, sz + 0.05, { color: '#d86b4a' }); b.ball(0.07, m.satin, x + 0.38, y + 0.07, sz + 0.06, { color: '#efe9dc' }); b.box(0.13, 0.17, 0.015, m.walnut, x + 0.56, y, sz + 0.02, { rx: -0.12 }); }
  const top = sy + rows * ch + 0.006;
  b.lathe([[0.05, 0], [0.075, 0.01], [0.09, 0.13], [0.082, 0.135]], m.matte, sx + 0.32, top, sz, { color: '#e7e0d0' });
  b.cyl(0.08, 0.08, 0.01, m.soil, sx + 0.32, top + 0.115, sz);
  for (let i = 0; i < 46; i++) { // trailing plant
    const a = rnd() * 6.28, reach = 0.05 + rnd() * 0.17, drop = rnd() * rnd() * 0.42;
    b.add(new THREE.CircleGeometry(1, 7), m.leaf, { x: sx + 0.32 + Math.cos(a) * reach, y: top + 0.21 - drop * (Math.sin(a) > 0 ? 1 : 0.15) + rnd() * 0.05, z: sz + 0.05 + Math.sin(a) * (reach + 0.05), rx: -0.7 + rnd(), ry: rnd() * 2 - 1, rz: rnd() * 6, scale: [0.026, 0.034, 1], color: ['#ffffff', '#b9dd8a', '#8ec07a'][(rnd() * 3) | 0], uv: 'keep' });
  }
  b.box(0.3, 0.035, 0.22, m.matte, sx + 1.05, top, sz, { color: '#a8482f' }); b.box(0.27, 0.03, 0.2, m.matte, sx + 1.06, top + 0.035, sz + 0.005, { color: '#e0d8c4', ry: 0.12 });
  b.lathe([[0.035, 0], [0.04, 0.005], [0.012, 0.03], [0.012, 0.09], [0.05, 0.16], [0.052, 0.2]], m.brass, sx + 1.82, top, sz + 0.02);

  /* ---------- sideboard ---------- */
  const bx = 0.35, bz = -4.88, bw = 2.05, by = F + 0.2, bh = 0.46, bd = 0.5, deckY = by + bh;
  b.box(bw, 0.028, bd, m.walnut, bx, by, bz); b.box(bw, 0.028, bd, m.walnut, bx, deckY - 0.028, bz, { r: 0.006 });
  for (const x of [-bw / 2 + 0.014, bw / 2 - 0.014]) b.box(0.028, bh, bd, m.walnut, bx + x, by, bz);
  b.box(bw - 0.05, bh - 0.05, 0.02, m.walnut, bx, by + 0.025, bz - bd / 2 + 0.02, { color: '#8a7768' });
  for (let i = 0; i < 3; i++) {
    const x = bx - bw / 2 + 0.03 + (i + 0.5) * ((bw - 0.06) / 3), w = (bw - 0.06) / 3 - 0.008;
    if (i === 1) { for (const k of [0, 1]) { b.box(w, 0.195, 0.02, m.walnut, x, by + 0.032 + k * 0.201, bz + bd / 2 - 0.014, { r: 0.004 }); b.box(0.16, 0.014, 0.022, m.brass, x, by + 0.16 + k * 0.201, bz + bd / 2 + 0.004, { r: 0.005 }); } }
    else for (let q = 0; q < 17; q++) b.box(w / 17 - 0.006, bh - 0.064, 0.02, m.walnut, x - w / 2 + (q + 0.5) * (w / 17), by + 0.032, bz + bd / 2 - 0.014, { r: 0.005, seg: 1, swap: false });
  }
  for (const x of [-0.86, 0.86]) for (const z of [-0.17, 0.17]) b.cyl(0.019, 0.011, 0.21, m.walnut, bx + x, F + 0.1, bz + z, { rz: x > 0 ? 0.12 : -0.12, seg: 12 });
  contactShadow(parent, bx, bz + 0.1, 2.5, 1.05, 0.7);

  // speakers
  for (const x of [-0.88, 0.32]) {
    b.box(0.21, 0.35, 0.22, m.walnut, bx + x, deckY, bz - 0.04, { r: 0.008, swap: false }); b.box(0.19, 0.33, 0.012, m.black, bx + x, deckY + 0.01, bz + 0.072, { r: 0.004 });
    for (const [y, r] of [[0.13, 0.07], [0.265, 0.032]]) { b.add(new THREE.TorusGeometry(r, 0.008, 10, 32), m.black, { x: bx + x, y: deckY + y, z: bz + 0.082 }); b.add(new THREE.ConeGeometry(r, r * 0.4, 32, 1, true).rotateX(-Math.PI / 2), m.satin, { x: bx + x, y: deckY + y, z: bz + 0.08 - r * 0.15, color: '#33363b' }); b.ball(r * 0.34, m.satin, bx + x, deckY + y, bz + 0.074, { color: '#4b4f55' }); }
  }

  /* ---------- turntable ---------- */
  const px = bx - 0.38, pz = bz + 0.02, deck = new THREE.Group();
  deck.position.set(px, deckY, pz); parent.add(deck);
  const d = new Batch();
  d.box(0.62, 0.06, 0.4, m.walnut, 0, 0.018, 0, { r: 0.01 }); d.box(0.6, 0.006, 0.38, m.satin, 0, 0.076, 0, { color: '#d9d6cd' });
  for (const [x, z] of [[-0.26, -0.15], [0.26, -0.15], [-0.26, 0.15], [0.26, 0.15]]) d.cyl(0.024, 0.026, 0.02, m.black, x, 0, z);
  d.cyl(0.165, 0.165, 0.014, m.chrome, -0.09, 0.082, 0, { seg: 56 });
  d.cyl(0.02, 0.02, 0.012, m.chrome, 0.24, 0.082, 0.14, { seg: 20 }); d.cyl(0.016, 0.016, 0.012, m.chrome, 0.19, 0.082, 0.15, { seg: 20 });
  d.cyl(0.036, 0.038, 0.022, m.chrome, 0.215, 0.082, -0.11, { seg: 28 }); d.box(0.008, 0.06, 0.008, m.chrome, 0.262, 0.082, 0.02);
  d.build(deck);
  // record with grooves and a pink label
  const grooves = canvasTexture(1024, 1024, (c, w) => {
    c.fillStyle = '#0b0b0d'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2);
    const r = seeded(6);
    for (let q = 170; q < 502; q += 2.2) { const gap = [250, 318, 402, 455].some((g) => Math.abs(g - q) < 3); c.strokeStyle = gap ? '#050506' : `rgba(255,255,255,${0.02 + r() * 0.055})`; c.lineWidth = gap ? 5 : 1.1; c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); }
    for (const a of [0.6, 0.6 + Math.PI]) for (let k = -14; k <= 14; k++) { c.strokeStyle = `rgba(200,215,235,${0.018 * (1 - Math.abs(k) / 15)})`; c.lineWidth = 14; c.beginPath(); c.moveTo(Math.cos(a + k * 0.02) * 168, Math.sin(a + k * 0.02) * 168); c.lineTo(Math.cos(a + k * 0.02) * 498, Math.sin(a + k * 0.02) * 498); c.stroke(); }
    c.fillStyle = '#cf2a55'; c.beginPath(); c.arc(0, 0, 160, 0, 7); c.fill();
    c.strokeStyle = '#f7d9df'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 148, 0, 7); c.stroke();
    c.fillStyle = '#fff3ee'; c.textAlign = 'center';
    const fit = (text, y, size, weight) => { do { c.font = `${weight} ${size}px "Josefin Sans", sans-serif`; size -= 1; } while (c.measureText(text).width > 250 && size > 8); c.fillText(text, 0, y); };
    fit(content.favourites.record.song, -58, 34, 700); fit(content.favourites.record.artist, 84, 26, 500);
    c.fillStyle = '#111'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill();
  });
  const record = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.004, 72), [new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.4 }), new THREE.MeshPhysicalMaterial({ map: grooves, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25 }), new THREE.MeshStandardMaterial({ color: 0x08080a })]);
  record.position.set(-0.09, 0.099, 0); record.castShadow = record.receiveShadow = true; deck.add(record);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 10), m.chrome); pin.position.set(-0.09, 0.106, 0); deck.add(pin);
  // tone arm
  const arm = new THREE.Group(); arm.position.set(0.215, 0.118, -0.11); deck.add(arm);
  const ab = new Batch();
  ab.cyl(0.015, 0.018, 0.026, m.chrome, 0, -0.014, 0, { seg: 20 });
  ab.tube([[0, 0.008, -0.06], [0, 0.008, 0.02], [-0.002, 0.007, 0.13], [-0.022, 0.002, 0.225]], 0.0042, m.chrome, { steps: 24 });
  ab.cyl(0.015, 0.015, 0.032, m.black, 0, 0.008, -0.062, { rx: Math.PI / 2, seg: 20 });
  ab.box(0.017, 0.009, 0.036, m.black, -0.026, -0.006, 0.236, { ry: -0.25 });
  ab.build(arm);
  const REST = 0.1, PLAY = -0.36;
  arm.rotation.y = REST;

  /* ---------- tiny TV playing a tiny game ---------- */
  const tx = bx + 0.74, tz = bz - 0.02;
  b.box(0.42, 0.36, 0.34, m.satin, tx, deckY + 0.02, tz, { color: '#e4572e', r: 0.045, seg: 4 }); b.box(0.3, 0.27, 0.02, m.black, tx - 0.04, deckY + 0.065, tz + 0.166, { r: 0.03, seg: 3 });
  for (const y of [0.27, 0.2]) b.cyl(0.018, 0.02, 0.022, m.chrome, tx + 0.158, deckY + y, tz + 0.178, { rx: Math.PI / 2, seg: 18 });
  for (let i = 0; i < 5; i++) b.box(0.04, 0.005, 0.004, m.black, tx + 0.158, deckY + 0.085 + i * 0.014, tz + 0.171);
  for (const s of [-1, 1]) b.cyl(0.003, 0.003, 0.3, m.chrome, tx + s * 0.055, deckY + 0.51, tz - 0.04, { rz: -s * 0.38, seg: 6 });
  for (const s of [-1, 1]) b.box(0.03, 0.025, 0.24, m.walnut, tx + s * 0.14, deckY, tz);
  const tv = document.createElement('canvas'); tv.width = 96; tv.height = 84;
  const tvc = tv.getContext('2d'), tvTex = new THREE.CanvasTexture(tv); tvTex.colorSpace = THREE.SRGBColorSpace; tvTex.magFilter = THREE.NearestFilter;
  const glass = new THREE.SphereGeometry(0.62, 20, 16, Math.PI / 2 - 0.215, 0.43, Math.PI / 2 - 0.19, 0.38);
  const screen = new THREE.Mesh(glass, new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: 0.15, clearcoat: 1, emissive: 0xffffff, emissiveMap: tvTex, emissiveIntensity: 1.1 }));
  screen.position.set(tx - 0.04, deckY + 0.2, tz + 0.186 - 0.62); parent.add(screen);
  const ball = { x: 40, y: 30, vx: 38, vy: 27 }, pad = [40, 40]; let tvClock = 0;
  const drawTV = (dt) => {
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    if (ball.y < 3 || ball.y > 79) { ball.vy *= -1; ball.y = Math.max(3, Math.min(79, ball.y)); }
    if (ball.x < 9 || ball.x > 85) { ball.vx = Math.abs(ball.vx) * (ball.x < 9 ? 1 : -1); ball.vy = (Math.random() - 0.5) * 80; }
    pad.forEach((p, i) => { const want = (i ? ball.vx > 0 : ball.vx < 0) ? ball.y : 42; pad[i] += Math.max(-44 * dt, Math.min(44 * dt, want - p)); });
    tvc.fillStyle = '#0a1410'; tvc.fillRect(0, 0, 96, 84); tvc.fillStyle = '#1d4a36'; for (let y = 2; y < 84; y += 8) tvc.fillRect(47, y, 2, 4);
    tvc.fillStyle = '#7dffb5'; tvc.fillRect(5, pad[0] - 8, 3, 16); tvc.fillRect(88, pad[1] - 8, 3, 16); tvc.fillRect(ball.x - 1.5, ball.y - 1.5, 3, 3);
    tvTex.needsUpdate = true;
  };
  drawTV(0);

  /* ---------- geometric posters ---------- */
  const poster = (x, y, w, h, draw) => {
    b.box(w + 0.05, h + 0.05, 0.025, m.black, x, y, -5.18, { r: 0.004 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: 0.55, map: canvasTexture(384, Math.round(384 * h / w), draw) }));
    p.position.set(x, y + 0.025 + h / 2, -5.165); p.receiveShadow = true; parent.add(p);
  };
  poster(bx - 0.74, 1.38, 0.56, 0.8, (c, w, h) => { c.fillStyle = '#efe7d6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1b1b1d'; c.lineWidth = 15; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(w * 0.12, h * 0.86, 60 + i * 44, -Math.PI / 2, 0); c.stroke(); } c.fillStyle = '#cf2a55'; c.beginPath(); c.arc(w * 0.72, h * 0.2, 50, 0, 7); c.fill(); });
  poster(bx, 1.38, 0.56, 0.8, (c, w, h) => { c.fillStyle = '#e4572e'; c.fillRect(0, 0, w, h); c.fillStyle = '#f5ecd9'; c.translate(w / 2, h * 0.52); c.rotate(-0.5); for (let i = -5; i <= 5; i++) { const l = 330 - Math.abs(i) * 42; c.fillRect(i * 36 - 11, -l / 2, 22, l); } });
  poster(bx + 0.74, 1.38, 0.56, 0.8, (c, w, h) => { c.fillStyle = '#16324f'; c.fillRect(0, 0, w, h); const q = w / 4; for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) { const k = (x * 7 + y * 5) % 6; c.fillStyle = ['#f0c02e', '#efe7d6', '#cf2a55', '#4c9aa0', '#efe7d6', '#16324f'][k]; c.beginPath(); c.moveTo(x * q, y * q); c.arc(x * q, y * q, q, 0, Math.PI / 2); c.fill(); } });

  /* ---------- armchair, rug, lamp, side table ---------- */
  const rug = canvasTexture(768, 512, (c, w, h) => {
    c.fillStyle = '#c9b999'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a34a35'; c.lineWidth = 12; c.strokeRect(26, 26, w - 52, h - 52); c.strokeStyle = '#2d4f55'; c.lineWidth = 4; c.strokeRect(48, 48, w - 96, h - 96);
    for (let x = 0; x < 9; x++) for (let y = 0; y < 5; y++) { const cx = 96 + x * 72, cy = 96 + y * 80; c.fillStyle = ['#a34a35', '#d9a441', '#2d4f55'][(x + y) % 3]; c.beginPath(); c.moveTo(cx, cy - 25); c.lineTo(cx + 25, cy); c.lineTo(cx, cy + 25); c.lineTo(cx - 25, cy); c.fill(); }
    const r = seeded(2); for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '40,25,15' : '255,250,235'},0.07)`; c.fillRect(r() * w, r() * h, 3, 1.4); }
  });
  const rugMesh = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.016, 2.3), new THREE.MeshStandardMaterial({ map: rug, roughness: 1 }));
  rugMesh.position.set(0.35, F + 0.008, -2.75); rugMesh.receiveShadow = true; parent.add(rugMesh);
  for (const s of [-1, 1]) for (let i = 0; i < 64; i++) b.box(0.05, 0.005, 0.009, m.matte, 0.35 + s * 1.772, F + 0.002, -3.87 + i * 0.0356, { color: '#d8ccb2', ry: (rnd() - 0.5) * 0.5 });

  const chair = new THREE.Group(), cb = new Batch(), och = { color: '#d08a2c', uv: 'local' };
  cb.box(0.68, 0.17, 0.66, m.wool, 0, 0.3, 0.02, { r: 0.065, seg: 5, ...och }); cb.box(0.7, 0.1, 0.7, m.wool, 0, 0.22, 0, { r: 0.04, seg: 4, ...och });
  cb.box(0.7, 0.62, 0.16, m.wool, 0, 0.36, -0.34, { r: 0.07, seg: 5, rx: -0.24, ...och });
  for (const s of [-1, 1]) {
    cb.box(0.13, 0.32, 0.72, m.wool, s * 0.4, 0.24, -0.01, { r: 0.06, seg: 5, ...och });
    for (const z of [-0.28, 0.28]) cb.cyl(0.019, 0.011, 0.24, m.walnut, s * 0.33, 0.12, z, { rx: z > 0 ? -0.14 : 0.14, seg: 12 });
  }
  cb.box(0.4, 0.38, 0.13, m.wool, 0.06, 0.45, -0.2, { r: 0.06, seg: 5, rx: -0.3, rz: 0.12, color: '#2f6468', uv: 'local' });
  cb.build(chair); chair.position.set(1.72, F + 0.012, -3.1); chair.rotation.y = -0.62; chair.scale.setScalar(1.12); parent.add(chair);
  contactShadow(parent, 1.72, -3.1, 1.6, 1.5, 0.75, F + 0.02);

  b.cyl(0.24, 0.24, 0.022, m.walnut, 0.88, F + 0.47, -3.42, { seg: 40, uv: 'metres' }); b.cyl(0.013, 0.013, 0.46, m.black, 0.88, F + 0.02, -3.42); b.cyl(0.14, 0.15, 0.016, m.black, 0.88, F + 0.012, -3.42, { seg: 32 });
  b.lathe([[0.028, 0], [0.036, 0.004], [0.04, 0.075], [0.036, 0.076], [0.032, 0.012], [0, 0.011]], m.satin, 0.95, F + 0.492, -3.36, { color: '#efe9dc' }); b.add(new THREE.TorusGeometry(0.022, 0.006, 8, 20), m.satin, { x: 0.995, y: F + 0.535, z: -3.36, color: '#efe9dc' }); b.cyl(0.032, 0.032, 0.003, m.soil, 0.95, F + 0.556, -3.36);
  b.box(0.16, 0.018, 0.22, m.matte, 0.8, F + 0.492, -3.45, { color: '#16324f', ry: 0.35 }); b.box(0.15, 0.022, 0.21, m.matte, 0.805, F + 0.51, -3.45, { color: '#cf2a55', ry: 0.2 });
  contactShadow(parent, 0.88, -3.42, 0.7, 0.6, 0.6, F + 0.021);

  // reading lamp that arches over the chair
  const lamp = new THREE.Group(), lb = new Batch();
  lb.cyl(0.15, 0.16, 0.03, m.black, 2.75, F, -3.7, { seg: 36 }); lb.tube([[2.75, F + 0.02, -3.7], [2.76, 1.1, -3.7], [2.7, 1.72, -3.6], [2.4, 1.98, -3.4], [2.08, 1.86, -3.22]], 0.011, m.brass, { steps: 40, tension: 0.5 });
  lb.lathe([[0.03, 0.17], [0.06, 0.165], [0.145, 0.05], [0.17, 0], [0.163, 0], [0.138, 0.048], [0.055, 0.155]], m.satin, 2.06, 1.68, -3.2, { color: '#cf2a55', seg: 40 });
  lb.build(lamp); parent.add(lamp);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), new THREE.MeshStandardMaterial({ color: 0xfff2dc, emissive: 0xffc98a, emissiveIntensity: 2 })); bulb.position.set(2.06, 1.73, -3.2); lamp.add(bulb);

  const ceiling = ceilingLamp(shellGroup, m, 0.1, -5.0, place.height);

  /* ---------- big leafy plant, record crate ---------- */
  const px0 = 1.8;
  b.lathe([[0.13, 0], [0.16, 0.02], [0.19, 0.3], [0.175, 0.31], [0.165, 0.27]], m.matte, px0, F, -4.72, { color: '#e9e2d2', seg: 40 }); b.cyl(0.168, 0.168, 0.012, m.soil, px0, F + 0.265, -4.72);
  contactShadow(parent, px0, -4.66, 0.8, 0.7, 0.7);
  const leaf = (() => { // a split leaf, gently folded along the middle
    const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.35, -0.16, 0.56, 0.1, 0.52, 0.36); s.lineTo(0.2, 0.34); s.lineTo(0.5, 0.48); s.quadraticCurveTo(0.46, 0.66, 0.36, 0.74); s.lineTo(0.15, 0.58); s.lineTo(0.3, 0.84); s.quadraticCurveTo(0.16, 0.98, 0, 1.06);
    s.quadraticCurveTo(-0.16, 0.98, -0.3, 0.84); s.lineTo(-0.15, 0.58); s.lineTo(-0.36, 0.74); s.quadraticCurveTo(-0.46, 0.66, -0.5, 0.48); s.lineTo(-0.2, 0.34); s.lineTo(-0.52, 0.36); s.bezierCurveTo(-0.56, 0.1, -0.35, -0.16, 0, 0);
    const g = new THREE.ShapeGeometry(s, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.32 - p.getY(i) ** 2 * 0.3); g.computeVertexNormals(); return g;
  })();
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4, reach = 0.16 + (i % 5) * 0.075, hgt = 0.62 + ((i * 7) % 10) * 0.085, X = px0 + Math.cos(a) * reach, Z = -4.7 + Math.sin(a) * reach * 0.75;
    b.tube([[px0 + Math.cos(a) * 0.04, F + 0.26, -4.72 + Math.sin(a) * 0.04], [px0 + Math.cos(a) * reach * 0.45, F + hgt * 0.72, -4.72 + Math.sin(a) * reach * 0.4], [X, F + hgt, Z]], 0.007, m.leaf, { steps: 10, seg: 6, color: '#cfe3a4' });
    b.add(leaf, m.leaf, { x: X, y: F + hgt, z: Z, ry: Math.PI / 2 - a, rx: 0.95 + rnd() * 0.45, rz: (rnd() - 0.5) * 0.5, scale: 0.27 + rnd() * 0.12, color: ['#ffffff', '#d7edb0', '#a7cf8d'][i % 3], uv: 'keep' });
  }
  for (const [x, z, w, dd] of [[-0.95, -4.02, 0.4, 0.012], [-0.95, -3.68, 0.4, 0.012], [-1.15, -3.85, 0.012, 0.34], [-0.75, -3.85, 0.012, 0.34]]) for (const y of [0, 0.1, 0.2]) b.box(w, 0.075, dd, m.oak, x, F + 0.02 + y, z);
  b.box(0.4, 0.012, 0.34, m.oak, -0.95, F + 0.012, -3.85);
  for (let i = 0; i < 17; i++) b.box(0.315, 0.315, 0.004, m.satin, -0.95, F + 0.026, -3.99 + i * 0.0165, { rx: -0.13, color: ['#e4572e', '#16324f', '#efe7d6', '#cf2a55', '#1c1d20', '#d9a441', '#4c9aa0'][(i * 5) % 7] });
  contactShadow(parent, -0.95, -3.85, 0.8, 0.75, 0.7);
  b.build(parent, -5);

  /* ---------- behaviour ---------- */
  const FOCUS = {
    record: { look: at(px + 0.1, deckY + 0.3, pz), fit: [1.5, 1.25], tall: [1.1, 1.2], pitch: 32, yaw: 8, ceiling: level + 3.05, robot: at(px + 0.36, deckY + 0.6, pz - 0.02) },
    shelf: { look: at(sx + cols * cw / 2 + 0.3, sy + rows * ch * 0.55, sz), fit: [3.3, 1.9], tall: [2.7, 1.9], pitch: 5, yaw: 8, ceiling: level + 3.05, robot: at(sx + cols * cw + 0.24, 1.2, sz + 0.75) },
  };
  let playing = false, speed = 0;
  const room = {
    shell, lit: 1,
    light: { x: 0.1, z: -5.0, tz: -0.35, drop: 0.62, color: '#ffe0b8', power: 15, fx: 1.5, fz: -4.4, fill: '#ffd2a4', fillPower: 7 },
    focus: FOCUS,
    setPlaying(on) { playing = on; },
    update({ dt, look, calm }) {
      speed += ((playing ? 1 : 0) - speed) * (1 - Math.exp(-dt * 2.2));
      if (!calm) record.rotation.y -= dt * speed * 3.49; // 33 1/3 turns a minute
      arm.rotation.y += ((playing ? PLAY : REST) - arm.rotation.y) * (1 - Math.exp(-dt * 2.6));
      tvClock += dt; if (!calm && tvClock > 1 / 30) { drawTV(tvClock); tvClock = 0; }
      const on = room.lit * (0.45 + look.lamps * 0.75);
      ceiling.emissiveIntensity = on * 0.95; bulb.material.emissiveIntensity = on * 2.4;
    },
  };
  world.clickable(deck, { stop, label: 'Record player', action: () => world.emit('record') });
  const zone = (x, y, w, h, label, key) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, sd)); p.visible = false; p.position.set(x, y, sz); parent.add(p);
    world.clickable(p, { stop, label, action: () => world.emit('shelf', key) });
  };
  zone(sx + cw, sy + ch * 3.5, cw * 2, ch, 'Games', 'games'); zone(sx + cw, sy + ch * 2.5, cw * 2, ch, 'Films', 'films'); zone(sx + cw * 2, sy + ch * 0.5, cw * 2, ch, 'Music', 'music');
  world.clickable(lamp, { stop, label: 'Light switch', action: () => { room.lit = room.lit ? 0 : 1; } });
  return room;
}
