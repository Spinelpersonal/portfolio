// The city around the tower: avenues and side streets, stepped apartment blocks,
// water tanks, traffic, and the rooftop the visit starts from.
import * as THREE from 'three';
import { Batch, seeded } from './kit.js';
import { CELL } from './materials.js';

const W = CELL.w, FL = CELL.h; // building edges sit on this grid so windows are never cut in half
const grid = (v) => Math.round(v / W) * W;
const AVENUE = { x: -36, half: 9 }, STREET = { z: 12, half: 5.5 };
const BLOCK = { w: 120, d: 60, gapX: 28, gapZ: 18, x: -22, z: 3 }; // the tower stands on the block that ends at x, z

export function buildCity(scene, m, quality) {
  const group = new THREE.Group(); scene.add(group);
  const near = new Batch(), far = new Batch({ cast: false }), r = seeded(2024);

  /* ---------- ground ---------- */
  far.box(3600, 0.2, 3000, m.asphalt, 0, -0.2, -900, { color: '#ffffff' });
  const reach = quality.high ? 1150 : 700;
  for (let i = -7; i <= 6; i++) for (let k = -15; k <= 3; k++) {
    const x0 = BLOCK.x + i * (BLOCK.w + BLOCK.gapX), z1 = BLOCK.z + k * (BLOCK.d + BLOCK.gapZ), x1 = x0 + BLOCK.w, z0 = z1 - BLOCK.d;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, away = Math.hypot(cx, cz);
    if (away > reach || z0 > 240) continue;
    const close = away < 230;
    (close ? near : far).box(BLOCK.w + 9, 0.16, BLOCK.d + 6.6, m.stone, cx, 0, cz, { color: close ? '#a9a59c' : '#8c8982' });
    block(x0, x1, z0, z1, i, k, close);
  }

  function block(x0, x1, z0, z1, i, k, close) {
    const home = i === 0 && k === 0;
    for (const row of [0, 1]) {
      const back = row ? grid((z0 + z1) / 2) : grid(z0), front = row ? grid(z1) : grid((z0 + z1) / 2);
      let x = grid(x0);
      while (x < x1 - 8) {
        let w = W * (5 + ((r() * 6) | 0)); if (x1 - (x + w) < W * 5) w = grid(x1 - x);
        const cx = x + w / 2, cz = (back + front) / 2;
        const skip = (home && x < 27) || (i === -1 && k === 3 && x + w > -84) || (i === -1 && k === 2 && row === 1 && x + w > -80);
        if (!skip) building(x, x + w, back, front, tallness(cx, cz, i, k, home), close, home);
        x += w;
      }
    }
  }

  // How high to build at a spot: towers in two clusters, low near the tower so it stands free.
  function tallness(x, z, i, k, home) {
    const cluster = (cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (s * s));
    let h = 26 + r() * 34 + (cluster(-420, -520, 260) * 170 + cluster(430, -640, 300) * 190) * (0.35 + r() * 0.85);
    if (r() < 0.06) h += 50;
    if (home) return 30 + r() * 26;
    if (i === 0 && k === 1) return 22 + r() * 16;
    if (i === 0 && k > 1) return 26 + r() * 22;
    if (i === -1 && k > 0) return k === 1 ? 34 + r() * 18 : 46 + r() * 20;
    if (i === -1 && k > -3) return 40 + r() * 46;
    if (x > -60 && x < 220 && z < -100) h = Math.min(h, 44 + r() * 26); // keeps the crown against the sky
    return h;
  }

  function building(x0, x1, z0, z1, height, close, home) {
    const b = close ? near : far, tall = height > 85;
    const kind = tall && r() < 0.4 ? 4 : (r() * 4) | 0, mat = m.city[kind];
    const tint = new THREE.Color().setHSL(0.07 + r() * 0.05, 0.12 * r(), 0.72 + r() * 0.26), shift = [((r() * 8) | 0) * W, ((r() * 16) | 0) * FL];
    const wall = (ax, bx, az, bz, y, h) => {
      b.box(bx - ax, h, bz - az, mat, (ax + bx) / 2, y, (az + bz) / 2, { color: tint, shift });
      const lip = close ? 0.45 : 0.3, trim = kind === 4 ? '#6d757a' : ['#b7ab98', '#efe5d0', '#c9c7c0', '#a08c78'][kind];
      b.box(bx - ax + lip, close ? 0.9 : 0.7, bz - az + lip, close ? m.limestone : m.roofing, (ax + bx) / 2, y + h - 0.2, (az + bz) / 2, { color: trim });
      if (close) b.box(bx - ax - 0.6, 0.1, bz - az - 0.6, m.roofing, (ax + bx) / 2, y + h + 0.66, (az + bz) / 2, { color: '#d9d4ca' });
    };
    let y = 0, floors = Math.max(4, Math.round(height / FL)), ax = x0, bx = x1, az = z0, bz = z1;
    if (close) {
      b.box(bx - ax + 0.16, 5, bz - az + 0.16, m.shops, (ax + bx) / 2, 0.16, (az + bz) / 2, { shift: [r() * 15, -0.16] });
      b.box(bx - ax + 0.5, 0.45, bz - az + 0.5, m.limestone, (ax + bx) / 2, 5.1, (az + bz) / 2, { color: '#c9beab' });
    }
    // stepped top: each part is a little narrower than the one below
    const parts = floors > 13 && !(kind === 4 && r() < 0.6) ? (floors > 26 ? 3 : 2) : 1;
    for (let p = 0; p < parts; p++) {
      const n = p === parts - 1 ? floors : Math.round(floors * (p === 0 ? 0.55 : 0.6));
      wall(ax, bx, az, bz, y, n * FL);
      y += n * FL; floors -= n;
      if (p < parts - 1) { if (bx - ax > W * 5) { ax += W; bx -= W; } if (bz - az > W * 5) { az += W; bz -= W; } }
    }
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, w = bx - ax, d = bz - az;
    if (height > 130 && r() < 0.5) { b.box(w * 0.5, 9, d * 0.5, mat, cx, y, cz, { color: tint, shift }); b.cyl(0.25, 1.1, 26 + r() * 18, m.steel, cx, y + 9, cz, { seg: 8 }); }
    else if (close || r() < 0.4) b.box(w * 0.3, 3.4, d * 0.32, close ? m.limestone : m.roofing, cx + w * 0.16, y + 0.4, cz - d * 0.1, { color: '#a69a88' });
    if (close && !home) roofThings(b, ax, bx, az, bz, y + 0.7);
  }

  function roofThings(b, x0, x1, z0, z1, y) {
    if (r() < 0.62) tank(b, x0 + 3 + r() * (x1 - x0 - 6), y, z0 + 3 + r() * (z1 - z0 - 6), 0.85 + r() * 0.3);
    for (let i = 0; i < 4; i++) { const x = x0 + 2 + r() * (x1 - x0 - 4), z = z0 + 2 + r() * (z1 - z0 - 4), s = 0.8 + r() * 1.2; b.box(s * 1.4, s, s, m.steel, x, y, z, { color: '#9ba0a2' }); b.cyl(s * 0.38, s * 0.38, 0.12, m.iron, x, y + s, z, { seg: 14 }); }
  }

  function tank(b, x, y, z, s = 1) {
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(0.18 * s, 3 * s, 0.18 * s, m.iron, x + a * 1.25 * s, y, z + c * 1.25 * s);
    for (const q of [-1, 1]) for (const lean of [-1, 1]) b.box(0.08 * s, 3.7 * s, 0.08 * s, m.iron, x, y - 0.35 * s, z + q * 1.25 * s, { rz: lean * 0.72 });
    b.box(3.3 * s, 0.18 * s, 3.3 * s, m.iron, x, y + 3 * s, z);
    b.cyl(1.72 * s, 1.8 * s, 3.9 * s, m.timber, x, y + 3.15 * s, z, { seg: 24, color: '#b08d6c' });
    for (const k of [0.4, 1.2, 2.1, 3.1]) b.cyl((1.83 - k * 0.02) * s, (1.83 - k * 0.02) * s, 0.07 * s, m.iron, x, y + (3.12 + k) * s, z, { seg: 24, open: true });
    b.cyl(0.02, 2.05 * s, 1.35 * s, m.roofing, x, y + 7 * s, z, { seg: 24, color: '#8f8a83' });
  }

  /* ---------- the rooftop the visit starts from ---------- */
  const R = 77.6, rx0 = -83.2, rx1 = -43.7, rz0 = 178, rz1 = 205;
  near.box(rx1 - rx0, R - 0.1, rz1 - rz0, m.city[1], (rx0 + rx1) / 2, 0, (rz0 + rz1) / 2);
  near.box(rx1 - rx0 - 0.5, 0.12, rz1 - rz0 - 0.5, m.roofing, (rx0 + rx1) / 2, R - 0.06, (rz0 + rz1) / 2);
  near.box(rx1 - rx0 + 0.3, 1.45, 0.5, m.limestone, (rx0 + rx1) / 2, R - 0.1, rz0 + 0.1); near.box(rx1 - rx0 + 0.7, 0.22, 0.85, m.limestone, (rx0 + rx1) / 2, R + 1.35, rz0 + 0.1, { color: '#fff6e6' });
  near.box(0.5, 1.45, rz1 - rz0, m.limestone, rx1 - 0.1, R - 0.1, (rz0 + rz1) / 2); near.box(0.85, 0.22, rz1 - rz0 + 0.3, m.limestone, rx1 - 0.1, R + 1.35, (rz0 + rz1) / 2, { color: '#fff6e6' });
  for (let i = 0; i < 9; i++) near.box(0.9, 1.0, 0.16, m.limestone, rx1 - 2.6 - i * 3.2, R - 0.02, rz0 + 0.38, { color: '#cfc4b0' });
  // neighbour with a water tank, in front of it
  near.box(28.6, 20 * FL, 26, m.city[0], -65, 0, 146); near.box(29.2, 0.9, 26.6, m.limestone, -65, 20 * FL - 0.2, 146, { color: '#b7ab98' });
  tank(near, -56.6, 20 * FL + 0.4, 152, 1.05);

  /* ---------- streets near the tower ---------- */
  const line = (w, d, x, z, color = '#d8d6cf') => near.box(w, 0.012, d, m.paint, x, 0.0, z, { color });
  for (let z = -330; z < 330; z += 7) { if (Math.abs(((z - 12 + 39 + 7800) % 78) - 39) < 9) continue; for (const q of [-1, 1]) line(0.16, 2.6, AVENUE.x + q * 4.5, z); line(0.16, 7, AVENUE.x - 0.18, z, '#d8a72c'); line(0.16, 7, AVENUE.x + 0.18, z, '#d8a72c'); }
  for (let x = -20; x < 110; x += 6) line(2.4, 0.14, x, STREET.z);
  for (let k = -4; k <= 3; k++) { const z = 12 + k * 78; for (const q of [-1, 1]) for (let i = 0; i < 9; i++) line(0.75, 3.2, AVENUE.x - 7.6 + i * 1.9, z + q * 8.2); }
  for (let i = 0; i < 6; i++) line(3.2, 0.7, -24.2, STREET.z - 4.5 + i * 1.8);

  const lamp = new Batch();
  lamp.cyl(0.07, 0.13, 7.6, m.iron, 0, 0.16, 0, { seg: 10 }); lamp.cyl(0.2, 0.26, 0.7, m.iron, 0, 0.16, 0, { seg: 12 });
  lamp.tube([[0, 7.4, 0], [0.3, 8.1, 0], [1.1, 8.3, 0], [1.9, 8.15, 0]], 0.05, m.iron, { steps: 14 }); lamp.box(0.75, 0.13, 0.28, m.iron, 2.0, 8.02, 0); lamp.box(0.6, 0.05, 0.2, m.lampGlow, 2.0, 7.97, 0);
  const posts = [];
  for (let z = -300; z < 320; z += 26) for (const q of [-1, 1]) posts.push(spot(AVENUE.x + q * 10.4, z + (q > 0 ? 9 : 0), q > 0 ? Math.PI : 0));
  for (let x = 19; x < 100; x += 27) posts.push(spot(x, 4.6, -Math.PI / 2));
  copies(lamp, posts, true);

  // street trees
  const tree = new Batch(), q = seeded(8);
  tree.tube([[0, 0.1, 0], [0.05, 1.6, 0.03], [-0.04, 3, 0]], 0.1, m.timber, { steps: 8, color: '#8a7663' });
  for (let i = 0; i < 5; i++) { const a = i * 1.3; tree.tube([[0, 2.4, 0], [Math.cos(a) * 0.7, 3.6, Math.sin(a) * 0.7], [Math.cos(a) * 1.2, 4.7, Math.sin(a) * 1.2]], 0.04, m.timber, { steps: 6, seg: 5, color: '#8a7663' }); }
  for (let i = 0; i < (quality.high ? 620 : 260); i++) {
    const a = q() * 6.28, t = Math.acos(2 * q() - 1), k = 0.55 + q() * 0.5;
    tree.add(new THREE.CircleGeometry(1, 4), m.leaf, { x: Math.sin(t) * Math.cos(a) * 1.9 * k, y: 4.5 + Math.cos(t) * 1.6 * k, z: Math.sin(t) * Math.sin(a) * 1.9 * k, rx: q() * 3, ry: q() * 6, scale: 0.15 + q() * 0.1, color: ['#ffffff', '#d6e8ad', '#93b978'][(q() * 3) | 0], uv: 'keep' });
  }
  const trees = [];
  for (let x = -15; x < 100; x += 9.5) { if (x > 8) trees.push(spot(x, 5, r() * 6, 0.85 + r() * 0.3)); if (x > -4) trees.push(spot(x + 3, 19.4, r() * 6, 0.85 + r() * 0.3)); }
  for (let z = -160; z < 150; z += 15) if (Math.abs(z - 12) > 13) for (const s of [-1, 1]) if (r() < 0.75) trees.push(spot(AVENUE.x + s * 11.4, z, r() * 6, 0.8 + r() * 0.35));
  copies(tree, trees, true);

  /* ---------- traffic ---------- */
  const car = new Batch(), beam = new THREE.MeshBasicMaterial({ vertexColors: true });
  car.box(1.84, 0.62, 4.7, m.car, 0, 0.34, 0, { r: 0.2, seg: 1 }); car.box(1.6, 0.56, 2.5, m.car, 0, 0.88, 0.15, { r: 0.24, seg: 1, color: '#1a2026' }); car.box(1.5, 0.08, 1.7, m.car, 0, 1.4, 0.15, { r: 0.04 });
  for (const s of [-1, 1]) for (const z of [-1.45, 1.45]) car.cyl(0.34, 0.34, 0.24, m.car, s * 0.84, 0.34, z, { rz: Math.PI / 2, seg: 10, color: '#101113' });
  for (const s of [-1, 1]) { car.box(0.36, 0.14, 0.06, beam, s * 0.62, 0.66, -2.36, { color: '#fff1d6' }); car.box(0.36, 0.12, 0.06, beam, s * 0.62, 0.7, 2.36, { color: '#ff1a10' }); }
  const sign = new Batch(); sign.box(0.6, 0.16, 0.22, beam, 0, 1.47, 0.15, { color: '#ffd9a0' });
  const cars = [];
  const colours = ['#f2b10c', '#f2b10c', '#f2b10c', '#e9e9e6', '#23272b', '#6b7378', '#7a1d22', '#1f3350'];
  const lane = (x, z, dx, dz, n, length, speed) => { for (let i = 0; i < n; i++) cars.push({ x, z, dx, dz, at: (i + r() * 0.6) * (length / n), length, speed: speed * (0.94 + r() * 0.08), color: colours[(r() * colours.length) | 0] }); };
  const n = quality.high ? 15 : 8;
  lane(AVENUE.x + 2.4, 0, 0, -1, n, 620, 10); lane(AVENUE.x + 6.6, 0, 0, -1, n, 620, 8); lane(AVENUE.x - 2.4, 0, 0, 1, n, 620, 10); lane(AVENUE.x - 6.6, 0, 0, 1, n, 620, 8);
  lane(0, STREET.z + 2.7, 1, 0, 5, 260, 7); lane(0, STREET.z - 2.7, -1, 0, 5, 260, 7);
  const fleet = copies(car, cars.map(() => new THREE.Matrix4()), false);
  fleet.forEach((mesh) => { if (mesh.material === m.car) cars.forEach((c, i) => mesh.setColorAt(i, new THREE.Color(c.color))); });
  const cabs = cars.filter((c) => c.color === colours[0]), lights = copies(sign, cabs.map(() => new THREE.Matrix4()), false);
  const place = new THREE.Matrix4();
  const drive = (time) => {
    cars.forEach((c, i) => {
      const s = ((c.at + time * c.speed) % c.length) - c.length / 2;
      place.makeRotationY(c.dx ? (c.dx > 0 ? -Math.PI / 2 : Math.PI / 2) : c.dz > 0 ? Math.PI : 0).setPosition(c.x + c.dx * s, 0, c.z + c.dz * s);
      fleet.forEach((mesh) => mesh.setMatrixAt(i, place));
      const cab = cabs.indexOf(c); if (cab >= 0) lights[0].setMatrixAt(cab, place);
    });
    [...fleet, ...lights].forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
  };
  drive(0);

  near.build(group, 1); far.build(group, 2);

  function spot(x, z, turn = 0, s = 1) { return new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(s, s, s)).setPosition(x, 0, z); }
  function copies(batch, places, cast) {
    const holder = new THREE.Group(); batch.build(holder);
    return holder.children.map((part) => {
      const mesh = new THREE.InstancedMesh(part.geometry, part.material, places.length);
      places.forEach((p, i) => mesh.setMatrixAt(i, p));
      mesh.castShadow = cast && quality.high; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 1; group.add(mesh); return mesh;
    });
  }

  return {
    group,
    update({ time, look, calm }) {
      for (const mat of m.city) mat.emissiveIntensity = look.windows * 1.25;
      m.shops.emissiveIntensity = Math.max(look.windows, look.lamps) * 1.5;
      beam.color.setScalar(0.35 + look.lamps * 4.5);
      if (!calm) drive(time);
    },
  };
}
