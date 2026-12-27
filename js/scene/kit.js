// Small modelling toolkit. A Batch collects many simple shapes and merges them
// into one mesh per material, so a detailed scene stays cheap to draw.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../../vendor/three/addons/geometries/RoundedBoxGeometry.js';

const WHITE = new THREE.Color(1, 1, 1);
const tint = new THREE.Color();

// Repeatable random numbers, so the city looks the same on every visit.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const jitter = seeded(77);

export function matrix(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const scale = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    scale,
  );
}

// Gives every triangle texture coordinates in metres, so all textures keep the
// same real-world size no matter how large the object is.
function metreUVs(geo, swap, ou, ov) {
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c);
    const nx = Math.abs(b.x), ny = Math.abs(b.y), nz = Math.abs(b.z);
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
      let u, v;
      if (ny >= nx && ny >= nz) { u = x; v = z; }
      else if (nx >= nz) { u = z; v = y; }
      else { u = x; v = y; }
      if (swap) { const t = u; u = v; v = t; }
      uv[(i + k) * 2] = u + ou;
      uv[(i + k) * 2 + 1] = v + ov;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export class Batch {
  constructor({ cast = true, receive = true } = {}) {
    this.cast = cast;
    this.receive = receive;
    this.parts = new Map();
  }

  // opts: x y z rx ry rz scale | color | uv: 'metres' | 'local' | 'keep' | swap | shift: [u, v] in metres
  add(geometry, material, opts = {}) {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale = 1 } = opts;
    let geo = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(geo.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) geo.deleteAttribute(name);
    }
    geo.morphAttributes = {};
    const mode = opts.uv ?? (rx || ry || rz ? 'local' : 'metres');
    const grain = material.userData.grain;
    const ou = opts.shift?.[0] ?? (grain ? jitter() * 2 : 0), ov = opts.shift?.[1] ?? (grain ? jitter() * 2 : 0);
    if (mode === 'local') metreUVs(geo, opts.swap, ou, ov);
    geo.applyMatrix4(opts.matrix ?? matrix(x, y, z, rx, ry, rz, scale));
    if (mode === 'metres') metreUVs(geo, opts.swap, ou, ov);

    const col = opts.color !== undefined ? tint.set(opts.color) : WHITE;
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) {
      colors[i] = col.r; colors[i + 1] = col.g; colors[i + 2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    if (!this.parts.has(material)) this.parts.set(material, []);
    this.parts.get(material).push(geo);
    return this;
  }

  // Box centred on x, z and standing on y.
  box(w, h, d, material, x, y, z, opts = {}) {
    const geo = opts.r ? new RoundedBoxGeometry(w, h, d, opts.seg ?? 2, Math.min(opts.r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
    const swap = opts.swap ?? (material.userData.grain ? w > h || (h < 0.1 && w > d) : false);
    return this.add(geo, material, { ...opts, swap, x, y: y + h / 2, z });
  }

  // Cylinder standing on y (unless rotated, then centred there).
  cyl(rTop, rBottom, h, material, x, y, z, opts = {}) {
    const geo = new THREE.CylinderGeometry(rTop, rBottom, h, opts.seg ?? 20, 1, opts.open ?? false);
    const lying = opts.rx || opts.rz;
    return this.add(geo, material, { uv: 'local', ...opts, x, y: lying ? y : y + h / 2, z });
  }

  ball(r, material, x, y, z, opts = {}) {
    return this.add(new THREE.SphereGeometry(r, opts.seg ?? 20, opts.rings ?? 14), material, { uv: 'local', ...opts, x, y, z });
  }

  // Turned shape from a list of [radius, height] points.
  lathe(points, material, x, y, z, opts = {}) {
    const geo = new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), opts.seg ?? 28);
    return this.add(geo, material, { uv: 'local', ...opts, x, y, z });
  }

  tube(points, r, material, opts = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), opts.closed ?? false, 'catmullrom', opts.tension ?? 0.5);
    return this.add(new THREE.TubeGeometry(curve, opts.steps ?? 24, r, opts.seg ?? 8, opts.closed ?? false), material, { uv: 'local', ...opts });
  }

  // Flat outline (with optional holes) pushed back by `depth`.
  slab(shape, depth, material, x, y, z, opts = {}) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: opts.curve ?? 16 });
    return this.add(geo, material, { ...opts, x, y, z });
  }

  // Lower `order` is drawn first. Near things go first so hidden things behind them are skipped.
  build(parent, order = 0) {
    const meshes = [];
    for (const [material, geos] of this.parts) {
      const mesh = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], material);
      mesh.castShadow = this.cast && !material.userData.noShadow;
      mesh.receiveShadow = this.receive;
      mesh.renderOrder = order;
      parent.add(mesh);
      meshes.push(mesh);
      geos.forEach((g) => geos.length > 1 && g.dispose());
    }
    this.parts.clear();
    return meshes;
  }
}

export function rectShape(x0, y0, x1, y1) {
  const s = new THREE.Shape();
  s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath();
  return s;
}

export function archShape(cx, y0, w, h) {
  // Straight sides with a half-round top; `h` is the full height.
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(cx - r, y0); s.lineTo(cx + r, y0); s.lineTo(cx + r, y0 + h - r);
  s.absarc(cx, y0 + h - r, r, 0, Math.PI, false);
  s.closePath();
  return s;
}

export function canvasTexture(w, h, draw, { srgb = true, repeat = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

// Turns a black and white height drawing into a normal map.
export function normalFromHeight(canvas, strength = 2) {
  const w = canvas.width, h = canvas.height, src = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const ctx = out.getContext('2d'), img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength, l = 1 / Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    img.data[i] = (nx * l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * l * 0.5 + 0.5) * 255; img.data[i + 2] = (l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
  return tex;
}
