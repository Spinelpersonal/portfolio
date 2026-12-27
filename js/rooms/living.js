// Floor 36, the living room: fireplace, shell-backed sofa and pictures.
import * as THREE from 'three';
import { Batch, seeded } from '../scene/kit.js';
import { ROOM } from '../scene/layout.js';
import { buildShell, contactShadow } from './shell.js';
import { books, ceilingLamp, picture, plant, rug } from './pieces.js';

const F = ROOM.floor, BACK = ROOM.back;

// Deco prints for frames without a photo
const PRINTS = [
  (c, w, h) => { c.fillStyle = '#17302c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d9b56b'; c.lineWidth = 5; for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(w / 2, h * 0.8); c.lineTo(w / 2 + Math.sin(i * 0.17) * h, h * 0.8 - Math.cos(i * 0.17) * h); c.stroke(); } c.fillStyle = '#e8a34c'; c.beginPath(); c.arc(w / 2, h * 0.8, w * 0.25, Math.PI, 0); c.fill(); c.fillStyle = '#0d1d1a'; c.fillRect(0, h * 0.8, w, h); },
  (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e88f5c'); g.addColorStop(1, '#f6d9a0'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3d6'; c.beginPath(); c.arc(w * 0.7, h * 0.26, w * 0.12, 0, 7); c.fill(); for (const [x, k, col] of [[0.2, 0.45, '#b85a48'], [0.5, 0.78, '#7d3440'], [0.8, 0.52, '#a04a45']]) { c.fillStyle = col; for (const [q, t] of [[0.15, 0.6], [0.1, 0.82], [0.055, 0.94], [0.012, 1.08]]) c.fillRect((x - q) * w, h * (1 - k * t), q * 2 * w, h); } },
  (c, w, h) => { c.fillStyle = '#efe6d2'; c.fillRect(0, 0, w, h); const q = w / 3; for (let y = -1; y < 5; y++) for (let x = -1; x < 5; x++) { const X = x * q + (y % 2 ? q / 2 : 0), Y = y * q * 0.5 + q; for (const [k, col] of [[0.5, '#2f6468'], [0.38, '#efe6d2'], [0.27, '#d08a2c'], [0.14, '#cf2a55']]) { c.fillStyle = col; c.beginPath(); c.arc(X, Y, q * k, Math.PI, 0); c.fill(); } } },
];

export function livingRoom({ parent, m: all, content, world, room: place, stop }) {
  const m = all.in, b = new Batch(), r = seeded(361);
  const shell = buildShell(parent, all, place, { wall: '#b98468', wainscot: '#ece4d4', curtain: '#e9dcc2', door: 3.05 });
  const at = (x, y, z) => new THREE.Vector3(place.x + x, place.y + y, place.z + z);

  /* ---------- fireplace with a stepped chimney ---------- */
  const fx = 1.2, front = BACK + 0.42, stone = { color: '#efe7d8' };
  b.box(1.72, 3.2, 0.3, m.wall, fx, F, BACK + 0.15, { color: '#b98468' });
  b.box(1.36, 3.2, 0.08, m.wall, fx, F, BACK + 0.34, { color: '#c08d72' });
  for (const s of [-1, 1]) for (const [x, w, h, d] of [[0.86, 0.2, 1.08, 0.36], [0.69, 0.16, 1.16, 0.44], [0.55, 0.13, 1.16, 0.5]]) b.box(w, h, d, m.marble, fx + s * x, F, BACK + d / 2, stone);
  b.box(1.94, 0.1, 0.5, m.marble, fx, F + 1.16, BACK + 0.25, stone); b.box(2.06, 0.06, 0.58, m.marble, fx, F + 1.26, BACK + 0.29, stone);
  b.box(0.98, 0.3, 0.5, m.marble, fx, F + 0.86, BACK + 0.25, stone);
  for (let i = -3; i <= 3; i++) b.box(0.03, 0.2, 0.02, m.brass, fx + i * 0.06, F + 0.91, BACK + 0.505, { rz: -i * 0.13 });
  b.box(0.98, 0.86, 0.02, m.black, fx, F, BACK + 0.4, { color: '#4a3a32' });
  for (let y = 0; y < 8; y++) b.box(0.98, 0.006, 0.004, m.matte, fx, F + 0.1 + y * 0.1, BACK + 0.412, { color: '#241a16' });
  b.box(2.2, 0.05, 0.55, m.marble, fx, F, front + 0.36, { color: '#4a4744' });
  // brass edge, grate, logs
  for (const s of [-1, 1]) b.box(0.025, 0.86, 0.03, m.brass, fx + s * 0.48, F, BACK + 0.51); b.box(0.98, 0.025, 0.03, m.brass, fx, F + 0.84, BACK + 0.51);
  for (let i = -4; i <= 4; i++) b.cyl(0.008, 0.008, 0.18, m.black, fx + i * 0.08, F + 0.05, BACK + 0.62, { seg: 8 });
  b.cyl(0.01, 0.01, 0.72, m.black, fx, F + 0.21, BACK + 0.62, { rz: Math.PI / 2, seg: 8 });
  for (const [x, y, z, a, s] of [[-0.05, 0.13, 0.5, 0.05, 0.6], [0.08, 0.15, 0.57, -0.1, 0.52], [0, 0.24, 0.53, 0.16, 0.5]]) b.cyl(0.05, 0.055, s, m.walnut, fx + x, F + y, BACK + z, { rz: Math.PI / 2 + a, seg: 12, color: '#6b5142' });
  contactShadow(parent, fx, front + 0.55, 2.5, 0.9, 0.5);

  // flames: a few upright sheets of moving noise
  const flame = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uPower: { value: 1 } },
    vertexShader: 'varying vec2 vUv; varying float vSeed; void main() { vUv = uv; vSeed = modelMatrix[3].x * 7.0 + position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying float vSeed; uniform float uTime, uPower;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 p = vec2(vUv.x * 5.0 + vSeed * 3.1, vUv.y * 2.6 - uTime * 1.9);
        float n = noise(p) * 0.65 + noise(p * 2.3) * 0.35;
        float edge = 1.0 - pow(abs(vUv.x * 2.0 - 1.0), 2.5);
        float body = smoothstep(vUv.y * 0.95, vUv.y * 0.95 + 0.28, n * edge * (1.15 - vUv.y * 0.35));
        vec3 col = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.72, 0.28), smoothstep(0.3, 1.0, body) * (1.0 - vUv.y * 0.7));
        gl_FragColor = vec4(col * body * uPower * 2.4, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const fire = new THREE.Group(); fire.position.set(fx, F + 0.16, BACK + 0.55); parent.add(fire);
  for (const [z, w, h] of [[-0.06, 0.66, 0.5], [0, 0.5, 0.42], [0.05, 0.6, 0.34]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, z), flame); p.renderOrder = 4; fire.add(p); }
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.5), new THREE.MeshBasicMaterial()); hearth.visible = false; hearth.position.set(fx, F + 0.5, BACK + 0.45); parent.add(hearth);

  // on the mantel: sunburst mirror, clock-like ornaments, candles
  const my = F + 2.05;
  b.cyl(0.27, 0.27, 0.03, m.brass, fx, my, BACK + 0.4, { rx: Math.PI / 2, seg: 56 }); b.cyl(0.235, 0.235, 0.012, m.chrome, fx, my, BACK + 0.42, { rx: Math.PI / 2, seg: 56 });
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, l = i % 2 ? 0.17 : 0.27; b.box(0.02, l, 0.012, m.brass, fx + Math.sin(a) * (0.27 + l / 2), my + Math.cos(a) * (0.27 + l / 2) - l / 2, BACK + 0.395, { rz: -a }); }
  for (const [x, h] of [[-0.78, 0.2], [-0.68, 0.29], [0.76, 0.24]]) { b.lathe([[0.04, 0], [0.042, 0.008], [0.012, 0.03], [0.012, h * 0.5], [0.028, h * 0.52], [0.028, h * 0.56]], m.brass, fx + x, F + 1.32, BACK + 0.3); b.cyl(0.013, 0.014, 0.17, m.matte, fx + x, F + 1.32 + h * 0.55, BACK + 0.3, { color: '#f4ecdb', seg: 14 }); }
  b.lathe([[0.03, 0], [0.07, 0.01], [0.1, 0.1], [0.05, 0.2], [0.03, 0.23], [0.045, 0.27]], m.satin, fx + 0.55, F + 1.32, BACK + 0.28, { color: '#2f6468' });

  /* ---------- sofa with a shell-shaped back ---------- */
  const sofa = new THREE.Group(), s = new Batch(), green = { color: '#3b6f62', uv: 'local' };
  s.box(2.1, 0.24, 0.8, m.wool, 0, 0.14, 0.02, { r: 0.09, seg: 5, ...green });
  for (const q of [-1, 1]) s.box(1.02, 0.19, 0.76, m.wool, q * 0.515, 0.34, 0.05, { r: 0.075, seg: 6, ...green });
  const n = 13; for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) / ((n - 1) / 2), h = 0.62 + 0.24 * Math.cos(k * 1.35); s.box(0.178, h, 0.17, m.wool, k * 0.98, 0.3, -0.33 + k * k * 0.1, { r: 0.08, seg: 6, rx: -0.15, ry: -k * 0.28, ...green }); }
  for (const q of [-1, 1]) { s.box(0.24, 0.44, 0.84, m.wool, q * 1.12, 0.16, 0.02, { r: 0.11, seg: 6, ...green }); for (const z of [-0.28, 0.34]) s.lathe([[0.02, 0], [0.024, 0.01], [0.034, 0.12], [0.036, 0.14]], m.brass, q * 0.98, 0, z); }
  for (const [x, z, a, color] of [[-0.72, -0.1, 0.2, '#d08a2c'], [-0.42, -0.06, -0.18, '#efe3cb'], [0.7, -0.09, -0.24, '#c2486a']]) s.box(0.42, 0.4, 0.13, m.wool, x, 0.52, z, { r: 0.06, seg: 5, rx: -0.28, rz: a, color, uv: 'local' });
  s.build(sofa); sofa.position.set(-1.45, F, -6.95); parent.add(sofa);
  contactShadow(parent, -1.45, -6.85, 3.0, 1.5, 0.8);

  // pictures above it
  const shots = content.about.pictures ?? [];
  [[-2.3, 0.62, 0.8], [-1.45, 0.72, 0.94], [-0.6, 0.62, 0.8]].forEach(([x, w, h], i) => picture(parent, b, m, x, F + 1.98, w, h, shots[i] || PRINTS[i], { frame: 'brass' }));

  /* ---------- rug, coffee table, pouf ---------- */
  rug(parent, b, m, -1.0, -5.0, 3.5, 2.5, (c, w, h) => {
    c.fillStyle = '#e6dac0'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) { const X = (x + (y % 2 ? 0.5 : 0)) * (w / 8), Y = (y + 1) * (h / 5); for (const [k, col] of [[1, '#2f5a50'], [0.82, '#e6dac0'], [0.66, '#c5875c'], [0.46, '#e6dac0'], [0.28, '#2f5a50']]) { c.fillStyle = col; c.beginPath(); c.arc(X, Y, (w / 16) * k, Math.PI, 0); c.fill(); } }
    c.strokeStyle = '#2f5a50'; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16);
  });
  const tx = -1.2, tz = -5.25;
  b.cyl(0.56, 0.56, 0.03, m.marble, tx, F + 0.4, tz, { seg: 60, uv: 'metres', color: '#3c4a46' }); b.cyl(0.565, 0.565, 0.018, m.brass, tx, F + 0.385, tz, { seg: 60 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.cyl(0.011, 0.011, 0.4, m.brass, tx + Math.cos(a) * 0.32, F + 0.016, tz + Math.sin(a) * 0.32, { seg: 8 }); }
  b.add(new THREE.TorusGeometry(0.32, 0.011, 8, 48), m.brass, { x: tx, y: F + 0.03, z: tz, rx: Math.PI / 2 });
  contactShadow(parent, tx, tz, 1.5, 1.4, 0.65, F + 0.02);
  b.box(0.34, 0.035, 0.25, m.satin, tx - 0.2, F + 0.43, tz + 0.04, { color: '#a8482f', ry: 0.3 }); b.box(0.3, 0.03, 0.22, m.satin, tx - 0.19, F + 0.465, tz + 0.03, { color: '#e0d8c4', ry: 0.12 });
  b.lathe([[0.03, 0], [0.13, 0.02], [0.17, 0.07], [0.163, 0.072], [0.12, 0.03], [0, 0.02]], m.brass, tx + 0.2, F + 0.43, tz - 0.08, { seg: 40 });
  for (const [x, z, col] of [[0.16, -0.1, '#d9662e'], [0.24, -0.04, '#d9662e'], [0.23, -0.13, '#a9b84a']]) b.ball(0.045, m.satin, tx + x, F + 0.5, tz + z, { color: col });
  b.lathe([[0.027, 0], [0.036, 0.004], [0.04, 0.08], [0.036, 0.081], [0.032, 0.012], [0, 0.011]], m.satin, tx + 0.12, F + 0.43, tz + 0.28, { color: '#efe9dc' }); b.add(new THREE.TorusGeometry(0.022, 0.006, 8, 20), m.satin, { x: tx + 0.165, y: F + 0.472, z: tz + 0.28, color: '#efe9dc' });
  b.cyl(0.29, 0.29, 0.34, m.wool, 0.62, F + 0.016, -4.75, { seg: 40, color: '#d08a2c' }); b.cyl(0.293, 0.293, 0.03, m.brass, 0.62, F + 0.03, -4.75, { seg: 40 }); b.ball(0.27, m.wool, 0.62, F + 0.35, -4.75, { scale: [1.05, 0.2, 1.05], color: '#d08a2c' });
  contactShadow(parent, 0.62, -4.72, 0.95, 0.9, 0.7, F + 0.021);

  /* ---------- floor lamp, plant, a stack of books by the fire ---------- */
  const lamp = new THREE.Group(), lb = new Batch(), lx = -3.0, lz = -7.1;
  lb.cyl(0.15, 0.17, 0.03, m.brass, lx, F, lz, { seg: 36 }); lb.cyl(0.012, 0.012, 1.5, m.brass, lx, F + 0.03, lz, { seg: 12 });
  lb.build(lamp); parent.add(lamp);
  const shadeGlass = new THREE.MeshStandardMaterial({ color: 0xfff1dc, emissive: 0xffc98a, roughness: 0.6, side: THREE.DoubleSide });
  const shade = new THREE.Mesh(new THREE.LatheGeometry([[0.24, 0], [0.235, 0.1], [0.19, 0.105], [0.185, 0.2], [0.13, 0.205], [0.125, 0.29]].map(([x, y]) => new THREE.Vector2(x, y)), 40), shadeGlass);
  shade.position.set(lx, F + 1.42, lz); lamp.add(shade); contactShadow(parent, lx, lz, 0.6, 0.6, 0.6);
  plant(parent, b, m, 0.0, -7.25, { size: 1.05, pot: '#c5875c' });
  books(b, m, r, 2.02, 2.32, F + 0.05, front + 0.42, { tall: 0.25, lean: false });

  const ceiling = ceilingLamp(parent, m, -0.7, -4.8, place.height);
  b.build(parent, -5);

  /* ---------- behaviour ---------- */
  let burning = 1, heat = 1;
  const room = {
    shell, lit: 1, burning: true,
    light: { x: -0.7, z: -4.8, tx: -0.1, tz: -0.3, color: '#ffe0b8', power: 14, fx: fx, fy: 0.65, fz: BACK + 1.0, fill: '#ff8a3c', fillPower: 9 },
    focus: { pictures: { look: at(-1.45, F + 1.85, BACK), fit: [2.7, 1.5], tall: [2.3, 1.7], pitch: 0, yaw: 6, ceiling: place.y + 3.0, robot: at(0.05, 1.75, -6.6) } },
    update({ time, dt, look, calm }) {
      heat += (burning - heat) * (1 - Math.exp(-dt * 2.5));
      const flicker = calm ? 1 : 0.86 + Math.sin(time * 9.1) * 0.05 + Math.sin(time * 14.7 + 1) * 0.05 + Math.sin(time * 23.3) * 0.03;
      flame.uniforms.uTime.value = calm ? 3 : time; flame.uniforms.uPower.value = heat; fire.visible = heat > 0.02;
      room.light.glow = heat * flicker * 5; // the fire shines whether or not the lamps are on
      const on = room.lit * (0.4 + look.lamps * 0.7);
      ceiling.emissiveIntensity = on; shadeGlass.emissiveIntensity = on * 1.1;
    },
  };
  world.clickable(hearth, { stop, label: 'Fireplace', action: () => { burning = burning ? 0 : 1; room.burning = Boolean(burning); world.emit('tick'); setTimeout(() => world.relight('about'), 900); } });
  for (const o of [lamp, ceiling.userData.shade]) world.clickable(o, { stop, label: 'Light switch', action: () => { room.lit = room.lit ? 0 : 1; world.emit('tick'); world.relight('about'); } });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.1, 0.1), hearth.material); wall.visible = false; wall.position.set(-1.45, F + 1.98, BACK + 0.06); parent.add(wall);
  world.clickable(wall, { stop, label: 'Pictures', action: () => world.emit('look', 'about', 'pictures') });
  return room;
}
