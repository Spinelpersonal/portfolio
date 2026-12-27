// Furniture and decoration that appears in more than one room.
import * as THREE from 'three';
import { Batch, canvasTexture, seeded } from '../scene/kit.js';
import { ROOM } from '../scene/layout.js';
import { contactShadow } from './shell.js';

const F = ROOM.floor;

export function ceilingLamp(parent, m, x, z, height, drop = 0.42) {
  const b = new Batch(), top = ROOM.floor + height;
  b.lathe([[0, -0.05], [0.1, -0.05], [0.16, -0.03], [0.24, -0.028], [0.3, 0]], m.matte, x, top, z, { color: '#efe9dc', seg: 48 });
  b.cyl(0.05, 0.05, 0.05, m.brass, x, top - 0.09, z); b.cyl(0.009, 0.009, drop - 0.16, m.brass, x, top - drop + 0.1, z, { seg: 10 }); b.cyl(0.06, 0.045, 0.04, m.brass, x, top - drop + 0.09, z);
  // stepped glass shade
  const glass = new THREE.MeshStandardMaterial({ color: 0xfff6e6, emissive: 0xffd9a6, roughness: 0.35 });
  const shade = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.17], [0.05, -0.17], [0.055, -0.13], [0.1, -0.125], [0.105, -0.075], [0.155, -0.07], [0.16, 0], [0.1, 0.03], [0.05, 0.06]].map(([r, h]) => new THREE.Vector2(r, h)), 40), glass);
  shade.position.set(x, top - drop + 0.03, z); parent.add(shade);
  b.build(parent, -4);
  glass.userData.shade = shade;
  return glass;
}


let leafShape;
function splitLeaf() { // a split leaf, gently folded along the middle
  if (leafShape) return leafShape;
  const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.35, -0.16, 0.56, 0.1, 0.52, 0.36); s.lineTo(0.2, 0.34); s.lineTo(0.5, 0.48); s.quadraticCurveTo(0.46, 0.66, 0.36, 0.74); s.lineTo(0.15, 0.58); s.lineTo(0.3, 0.84); s.quadraticCurveTo(0.16, 0.98, 0, 1.06);
  s.quadraticCurveTo(-0.16, 0.98, -0.3, 0.84); s.lineTo(-0.15, 0.58); s.lineTo(-0.36, 0.74); s.quadraticCurveTo(-0.46, 0.66, -0.5, 0.48); s.lineTo(-0.2, 0.34); s.lineTo(-0.52, 0.36); s.bezierCurveTo(-0.56, 0.1, -0.35, -0.16, 0, 0);
  const g = new THREE.ShapeGeometry(s, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.32 - p.getY(i) ** 2 * 0.3);
  g.computeVertexNormals();
  return (leafShape = g);
}

export function plant(parent, b, m, x, z, { size = 1, pot = '#e9e2d2', brass = false, leaves = 15 } = {}) {
  const r = seeded(Math.round(x * 100) + 700), k = size;
  b.lathe([[0.13, 0], [0.16, 0.02], [0.19, 0.3], [0.175, 0.31], [0.165, 0.27]].map(([a, h]) => [a * k, h * k]), brass ? m.brass : m.matte, x, F, z, { color: brass ? undefined : pot, seg: 40 });
  b.cyl(0.168 * k, 0.168 * k, 0.012, m.soil, x, F + 0.265 * k, z);
  contactShadow(parent, x, z + 0.06, 0.8 * k, 0.7 * k, 0.7);
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.4, reach = (0.16 + (i % 5) * 0.075) * k, h = (0.62 + ((i * 7) % 10) * 0.085) * k, X = x + Math.cos(a) * reach, Z = z + 0.02 + Math.sin(a) * reach * 0.75;
    b.tube([[x + Math.cos(a) * 0.04, F + 0.26 * k, z + Math.sin(a) * 0.04], [x + Math.cos(a) * reach * 0.45, F + h * 0.72, z + Math.sin(a) * reach * 0.4], [X, F + h, Z]], 0.007 * k, m.leaf, { steps: 10, seg: 6, color: '#cfe3a4' });
    b.add(splitLeaf(), m.leaf, { x: X, y: F + h, z: Z, ry: Math.PI / 2 - a, rx: 0.95 + r() * 0.45, rz: (r() - 0.5) * 0.5, scale: (0.27 + r() * 0.12) * k, color: ['#ffffff', '#d7edb0', '#a7cf8d'][i % 3], uv: 'keep' });
  }
}

// A row of books standing on a shelf at height y, from x0 to x1. `z` is the front edge.
export function books(b, m, r, x0, x1, y, z, { tall = 0.24, thin = 0.03, colors = BOOKS, lean = true } = {}) {
  let x = x0;
  while (x < x1 - 0.03) {
    const t = thin * (0.7 + r() * 0.7), h = tall * (0.82 + r() * 0.2), d = 0.15 + r() * 0.05, color = colors[(r() * colors.length) | 0];
    b.box(t, h, d, m.satin, x + t / 2, y, z - d / 2 - r() * 0.012, { color, r: 0.004, seg: 1 });
    if (t > 0.018) for (const k of r() < 0.5 ? [0.74] : [0.2, 0.8]) b.box(t * 0.98, 0.008, 0.002, m.brass, x + t / 2, y + h * k, z + 0.001 - 0.006);
    x += t + 0.002;
  }
  if (lean) b.box(thin, tall * 0.92, 0.16, m.satin, x + tall * 0.13, y, z - 0.09, { color: colors[1], rz: 0.26 });
}
export const BOOKS = ['#a8482f', '#d7c49b', '#38594f', '#7a8ea0', '#8b5e7b', '#e0d8c4', '#1f3350', '#c08a3a', '#5a2230', '#2f5d73'];

// A framed picture on the back wall. `art` is a drawing function or the address of an image.
export function picture(parent, b, m, x, y, w, h, art, { z = ROOM.back, frame = 'black', mount = 0.05 } = {}) {
  const px = 420, py = Math.round((px * h) / w);
  b.box(w + 0.09, h + 0.09, 0.03, m[frame], x, y - h / 2 - 0.045, z + 0.017, { r: 0.006 });
  b.box(w + 0.02, h + 0.02, 0.006, m.matte, x, y - h / 2 - 0.01, z + 0.0335, { color: '#f3eee2' });
  const material = new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTexture(px, py, typeof art === 'function' ? art : (c) => { c.fillStyle = '#d9d2c2'; c.fillRect(0, 0, px, py); }) });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w - mount * 2, h - mount * 2), material);
  p.position.set(x, y, z + 0.039); p.receiveShadow = true; parent.add(p);
  if (typeof art === 'string') {
    const img = new Image(); img.src = art;
    img.onload = () => { // cut to fit the frame
      const c = material.map.image.getContext('2d'), s = Math.max(px / img.width, py / img.height), iw = img.width * s, ih = img.height * s;
      c.drawImage(img, (px - iw) / 2, (py - ih) / 2, iw, ih); material.map.needsUpdate = true;
    };
  }
  return p;
}

// A flat rug, drawn on a canvas, with fringes on the short sides.
export function rug(parent, b, m, x, z, w, d, draw, { round = false, fringe = '#d8ccb2' } = {}) {
  const map = canvasTexture(768, Math.round((768 * d) / w), (c, W, H) => {
    draw(c, W, H);
    const r = seeded(2); for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '40,25,15' : '255,250,235'},0.07)`; c.fillRect(r() * W, r() * H, 3, 1.4); }
  });
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 1 });
  const mesh = round ? new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.016, 72), [m.matte, mat, m.matte]) : new THREE.Mesh(new THREE.BoxGeometry(w, 0.016, d), mat);
  mesh.position.set(x, F + 0.008, z); mesh.receiveShadow = true; parent.add(mesh);
  if (!round) { const r = seeded(5); for (const s of [-1, 1]) for (let i = 0; i < d / 0.036; i++) b.box(0.05, 0.005, 0.009, m.matte, x + s * (w / 2 + 0.022), F + 0.002, z - d / 2 + 0.02 + i * 0.0356, { color: fringe, ry: (r() - 0.5) * 0.5 }); }
  return mesh;
}

// Cloth, paper or paint that has its own picture on it, facing the room.
export function sheet(parent, x, y, z, w, h, draw, { px = 512, rough = 0.8, rx = 0, ry = 0, rz = 0, emissive = 0 } = {}) {
  const map = canvasTexture(px, Math.round((px * h) / w), draw);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: rough, ...(emissive ? { color: 0x060708, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: emissive } : {}) });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}

// Writes text as large as fits, at most `size` pixels high.
export function fitText(c, text, x, y, max, size, weight = 600) {
  do { c.font = `${weight} ${size}px "Josefin Sans", sans-serif`; size -= 1; } while (c.measureText(text).width > max && size > 8);
  c.fillText(text, x, y);
}
