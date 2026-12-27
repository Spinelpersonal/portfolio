// The floor that is not on the lift panel: a small cave where the spinel crystals grow.
import * as THREE from 'three';
import { Batch, seeded } from '../scene/kit.js';
import { contactShadow } from './shell.js';
import { fitText, sheet } from './pieces.js';

export function basementRoom({ parent, m: all, content, world, room: place }) {
  const m = all.in, b = new Batch(), r = seeded(77);

  /* ---------- rock: a rough hollow, seen from the inside ---------- */
  const rock = new THREE.IcosahedronGeometry(1, 24), p = rock.attributes.position, v = new THREE.Vector3();
  const wave = (x, y, z) => Math.sin(x * 2.1 + y * 1.7) * Math.cos(z * 2.4 - x) * 0.5 + Math.sin(x * 5.3 + z * 4.1) * Math.sin(y * 4.7 + 1) * 0.28 + Math.sin(x * 11 + y * 9) * Math.sin(z * 12 - y * 7) * 0.1;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = 1 + wave(v.x, v.y, v.z) * 0.24;
    v.set(v.x * 4.6 * n, v.y * 3.1 * n + 1.7, v.z * 5.0 * n - 4.0);
    v.y = Math.max(v.y, 0.03 + wave(v.x * 0.6, 0.4, v.z * 0.6) * 0.06);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  rock.computeVertexNormals();
  const uv = rock.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.8 + p.getZ(i) * 0.5, p.getY(i) * 0.8 + p.getZ(i) * 0.3);
  const colors = new Float32Array(p.count * 3).fill(1); rock.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const stone = m.marble.clone(); stone.color.set('#5a4f60'); stone.side = THREE.BackSide; stone.roughness = 1; stone.metalness = 0; stone.normalScale.set(1.6, 1.6); stone.flatShading = true;
  const cave = new THREE.Mesh(rock, stone); cave.receiveShadow = true; parent.add(cave);

  /* ---------- crystals: stretched octahedra, the way spinel really grows ---------- */
  // Each pixel follows its line of sight into the stone and out through the back, so the far facets show through.
  const gem = new THREE.MeshPhysicalMaterial({ color: 0x5a0c26, roughness: 0.06, clearcoat: 1, emissive: 0xff2458, emissiveIntensity: 1, flatShading: true });
  gem.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGem, vEye;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGem = position; vEye = (inverse(modelMatrix * instanceMatrix) * vec4(cameraPosition, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGem, vEye;
      vec3 crossGem(vec3 p, vec3 d, out float far, out float edge) { // the facet the ray leaves through, how far away, and how close to an edge
        float t1 = 1e3, t2 = 1e3; vec3 n = vec3(0.0);
        for (int i = 0; i < 4; i++) {
          vec3 s = i == 0 ? vec3(1.0) : i == 1 ? vec3(1.0, 1.0, -1.0) : i == 2 ? vec3(1.0, -1.0, 1.0) : vec3(-1.0, 1.0, 1.0);
          float k = dot(s, d); if (abs(k) < 1e-3) continue;
          float t = max((sign(k) - dot(s, p)) / k, 0.0);
          if (t < t1) { t2 = t1; t1 = t; n = s * sign(k); } else t2 = min(t2, t);
        }
        far = min(t1, 4.0); edge = 1.0 - smoothstep(0.0, 0.05, t2 - t1);
        return n * 0.577;
      }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        vec3 face = (step(0.0, vGem) * 2.0 - 1.0) * 0.577, look = normalize(vGem - vEye), way = normalize(mix(look, -face, 0.38)), p = vGem * 0.999;
        float glow = 0.0, left = 1.0;
        for (int i = 0; i < 3; i++) {
          float far, edge; vec3 e = crossGem(p, way, far, edge);
          p = (p + way * far) * 0.999; left *= exp(-far * 0.55);
          float light = max(dot(e, normalize(vec3(0.5, 0.75, 0.45))), 0.0);
          glow += left * (0.05 + 0.95 * light * light + edge * 0.22) * (0.75 + p.y * 0.45);
          way = normalize(reflect(way, -e));
        }
        float rim = pow(clamp(1.0 - abs(dot(look, face)), 0.0, 1.0), 3.0);
        vec3 tint = diffuseColor.rgb / max(max(diffuseColor.r, diffuseColor.g), max(diffuseColor.b, 0.001));
        totalEmissiveRadiance = (emissive * mix(vec3(1.0), tint, 0.5) + vec3(0.25, 0.1, 0.16) * glow) * glow * 0.8 + emissive * rim * 0.25;
      }`);
  };
  const places = [], cluster = (x, z, n, size, spread) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * spread, s = size * (0.35 + r() * 0.8) * (1 - (d / spread) * 0.55); places.push(new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * d, 0.02 + s * 0.55, z + Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a) * d / spread * 0.6, r() * 3, -Math.cos(a) * d / spread * 0.6)), new THREE.Vector3(s * 0.55, s * 1.25, s * 0.55))); } };
  cluster(-1.9, -6.3, 26, 0.95, 1.0); cluster(1.3, -7.0, 20, 0.8, 0.9); cluster(-3.0, -3.9, 12, 0.5, 0.6); cluster(2.3, -4.6, 13, 0.5, 0.65); cluster(-0.4, -7.4, 10, 0.45, 0.6);
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 1 + r() * 2.2, s = 0.18 + r() * 0.34; places.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * d, 4.25 - d * 0.22, -4.6 + Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 0.5 - 0.25, r() * 3, Math.PI + r() * 0.5 - 0.25)), new THREE.Vector3(s * 0.5, s * 1.6, s * 0.5))); }
  const crystals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), gem, places.length), shades = ['#ffffff', '#ffc4d6', '#c9a4ff', '#ff9a8a'];
  places.forEach((q, i) => { crystals.setMatrixAt(i, q); crystals.setColorAt(i, new THREE.Color(shades[(r() * r() * 4) | 0])); });
  crystals.castShadow = crystals.receiveShadow = true; parent.add(crystals);

  /* ---------- signs of life: a lantern, a crate, a cushion and a note ---------- */
  b.box(0.74, 0.42, 0.46, m.oak, 1.05, 0.03, -4.9, { color: '#a87f55', ry: -0.3 }); for (const y of [0.1, 0.24, 0.38]) b.box(0.78, 0.05, 0.5, m.oak, 1.05, y, -4.9, { color: '#c39a70', ry: -0.3 });
  b.cyl(0.42, 0.45, 0.13, m.wool, -0.45, 0.04, -4.7, { seg: 40, color: '#d08a2c' }); b.add(new THREE.TorusGeometry(0.4, 0.065, 12, 40), m.wool, { x: -0.45, y: 0.16, z: -4.7, rx: Math.PI / 2, color: '#b8741f' });
  contactShadow(parent, -0.45, -4.7, 1.4, 1.3, 0.8, 0.05); contactShadow(parent, 1.05, -4.85, 1.2, 1.0, 0.8, 0.05);
  const lx = 0.8, ly = 0.45, lz = -4.94; b.cyl(0.085, 0.095, 0.03, m.brass, lx, ly, lz); b.cyl(0.05, 0.085, 0.04, m.brass, lx, ly + 0.2, lz); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.4; b.cyl(0.004, 0.004, 0.18, m.brass, lx + Math.cos(a) * 0.075, ly + 0.03, lz + Math.sin(a) * 0.075, { seg: 6 }); } b.add(new THREE.TorusGeometry(0.06, 0.005, 8, 28), m.brass, { x: lx, y: ly + 0.29, z: lz });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffb45c, emissiveIntensity: 9 })); flame.scale.y = 1.7; flame.position.set(lx, ly + 0.1, lz); parent.add(flame);
  const note = sheet(parent, 1.24, 0.61, -4.78, 0.44, 0.33, (c, w, h) => { c.fillStyle = '#f6ecd4'; c.fillRect(0, 0, w, h); c.fillStyle = '#4b2433'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, 'You found it!', w / 2, h * 0.36, w - 70, 78); fitText(c, 'Sshh.', w / 2, h * 0.68, w - 70, 60, 500); }, { ry: -0.3, rx: -0.16 }); note.castShadow = true;
  b.build(parent, -5);

  // slow motes of light
  const N = 90, dust = new THREE.BufferGeometry(), seeds = new Float32Array(N * 3); for (let i = 0; i < N; i++) seeds.set([(r() - 0.5) * 6, 0.3 + r() * 3.2, -1.8 - r() * 5.5], i * 3);
  dust.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const motes = new THREE.Points(dust, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uScale: { value: 1 } },
    vertexShader: 'uniform float uTime, uScale; varying float vA; void main() { vec3 p = position; float s = p.x * 12.9 + p.z * 7.1; p += vec3(sin(uTime * 0.23 + s), sin(uTime * 0.31 + s * 1.7), cos(uTime * 0.19 + s)) * 0.35; vA = 0.35 + 0.65 * abs(sin(uTime * 0.7 + s)); vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = uScale * 0.03 / -q.z; }',
    fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.42, 0.6) * vA * pow(max(1.0 - d, 0.0), 2.0), 1.0); }' }));
  motes.frustumCulled = false; parent.add(motes);

  const room = {
    dark: true, lit: 1, shell: { setWindow() {} },
    light: { x: 0.82, z: -4.9, drop: place.height - 1.6, tx: -0.6, tz: -0.6, color: '#ffc07a', power: 5, fx: -0.6, fy: 1.7, fz: -5.6, fill: '#ff3f74', glow: 16 },
    update({ time, calm }) {
      const t = calm ? 2 : time; motes.material.uniforms.uTime.value = t; motes.material.uniforms.uScale.value = world.size[1] * world.sharpness;
      gem.emissiveIntensity = 1 + Math.sin(t * 0.9) * 0.18; flame.material.emissiveIntensity = 8 + (calm ? 0 : Math.sin(t * 13) * 0.9 + Math.sin(t * 7.3));
    },
  };
  world.clickable(crystals, { stop: -1, label: 'Spinel crystals', action: () => world.emit('crystal') });
  return room;
}
