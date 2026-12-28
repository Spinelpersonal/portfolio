// Game cases, CDs and anime boxes. Picking a category takes them off the shelf and
// unfolds them like an accordion: one faces you, the others stand folded beside it.
import * as THREE from 'three';
import { Batch, canvasTexture } from '../scene/kit.js';
import { fitText } from './pieces.js';

const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const FOLD = 1.08; // how far the cases at the sides are turned
const ON_SHELF = 0.5; // they are shown larger than life, so the small print is readable

// Sizes in metres. `band` is the strip above the picture, `hinge` the one left of it.
const KINDS = {
  games: { w: 0.28, h: 0.41, d: 0.03, band: 0.036, shell: '#1e64a8', colors: ['#1d3f6e', '#8f2738', '#1f6b52', '#c2622a', '#4a3a78'] },
  music: { w: 0.33, h: 0.304, d: 0.024, hinge: 0.026, shell: '#17181a', colors: ['#cf2a55', '#e2a22e', '#2d6f77', '#e4572e', '#3a3f6b'] },
  anime: { w: 0.28, h: 0.4, d: 0.05, shell: '#efe7d6', colors: ['#6b3fa0', '#d64f7c', '#23608a', '#d9822b', '#2f7f5f'] },
};
const PX = 1500; // picture points per metre

// Breaks a title into lines that fit a drawn cover.
function lines(c, text, max) {
  const out = ['']; for (const word of text.split(' ')) { const next = `${out.at(-1)} ${word}`.trim(); if (out.at(-1) && c.measureText(next).width > max) out.push(word); else out[out.length - 1] = next; }
  return out;
}

function gem(c, x, y, s, color) {
  c.fillStyle = color; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.7, y); c.lineTo(x, y + s); c.lineTo(x - s * 0.7, y); c.fill();
}

// The cover for an entry that has no picture.
function drawn(c, key, title, color, x, y, w, h) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y);
  c.fillStyle = color; c.fillRect(0, 0, w, h);
  c.fillStyle = c.strokeStyle = 'rgba(255,240,214,0.2)';
  if (key === 'music') { c.lineWidth = w * 0.018; for (let i = 1; i < 9; i++) { c.beginPath(); c.arc(w * 0.5, h * 0.62, i * w * 0.075, 0, 7); c.stroke(); } }
  if (key === 'games') { const q = w / 8; for (let i = 0; i < 8; i++) for (let k = 0; k < 7; k++) if ((i * 5 + k * 3) % 7 < k * 0.75) c.fillRect(i * q, h - (7 - k) * q, q * 0.92, q * 0.92); }
  if (key === 'anime') for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; c.beginPath(); c.moveTo(w / 2, h * 0.66); c.lineTo(w / 2 + Math.cos(a) * h, h * 0.66 + Math.sin(a) * h); c.lineTo(w / 2 + Math.cos(a + 0.1) * h, h * 0.66 + Math.sin(a + 0.1) * h); c.fill(); }
  gem(c, w / 2, h * (key === 'music' ? 0.62 : 0.68), w * 0.12, '#fff1dc');
  c.fillStyle = '#fff6e8'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let size = w * 0.15, rows;
  do { c.font = `700 ${size}px "Josefin Sans", sans-serif`; rows = lines(c, title, w * 0.84); size *= 0.93; } while (size > 12 && (rows.length > 3 || rows.some((r) => c.measureText(r).width > w * 0.84)));
  rows.forEach((r, i) => c.fillText(r, w / 2, h * 0.24 + (i - (rows.length - 1) / 2) * size * 1.2));
  c.restore();
}

function makeCase(m, key, entry, i) {
  const k = KINDS[key], color = k.colors[i % k.colors.length], group = new THREE.Group(), b = new Batch();
  const band = k.band ?? 0, hinge = k.hinge ?? 0, W = k.w - 0.008, H = k.h - 0.008;
  b.box(k.w, k.h, k.d, m.satin, 0, -k.h / 2, 0, { r: key === 'anime' ? 0.003 : 0.006, color: k.shell }); b.build(group);

  const front = canvasTexture(Math.round(W * PX), Math.round(H * PX), (c, w, h) => {
    c.fillStyle = k.shell; c.fillRect(0, 0, w, h);
    if (band) gem(c, w * 0.07, band * PX * 0.5, band * PX * 0.3, '#ffffff');
    if (hinge) { c.fillStyle = '#2b2d31'; for (let y = 6; y < h; y += 9) c.fillRect(4, y, hinge * PX - 9, 3); }
    drawn(c, key, entry.title, color, hinge * PX, band * PX, w - hinge * PX, h - band * PX);
  });
  const add = (map, w, h, x, z, ry) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.2 }));
    p.position.set(x, 0, z); p.rotation.y = ry; p.receiveShadow = true; group.add(p);
  };
  add(front, W, H, 0, k.d / 2 + 0.0008, 0);
  // the title runs down both narrow sides, so a folded case can still be read
  const side = canvasTexture(Math.round((k.d - 0.004) * PX), Math.round(H * PX), (c, w, h) => {
    c.fillStyle = key === 'music' ? '#efe9dc' : color; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2); c.rotate(Math.PI / 2);
    c.fillStyle = key === 'music' ? '#17181a' : '#fff6e8'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, entry.title, 0, w * 0.05, h * 0.86, Math.round(w * 0.62), 700);
  });
  for (const s of [-1, 1]) add(side, k.d - 0.004, H, s * (k.w / 2 + 0.0008), 0, s * Math.PI / 2);

  let asked = false;
  return {
    group, spin: 0,
    // pictures are only fetched once somebody opens the category
    load() {
      if (asked || !entry.image) return;
      asked = true;
      const img = new Image(); img.crossOrigin = 'anonymous'; img.src = entry.image;
      img.onload = () => { // cut to fit the cover
        const c = front.image.getContext('2d'), x = hinge * PX, y = band * PX, w = front.image.width - x, h = front.image.height - y, s = Math.max(w / img.width, h / img.height);
        c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.imageSmoothingQuality = 'high'; c.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s); c.restore();
        front.needsUpdate = true;
      };
    },
  };
}

// `homes` says where each category stands on the shelf, `centre` where it unfolds.
export function buildCases({ parent, m, lists, homes, centre, world, stop }) {
  const sets = {};
  let showing = null;
  for (const key in homes) {
    const cases = lists[key].map((entry, i) => makeCase(m, key, entry, i));
    const set = sets[key] = { cases, out: 0, at: Math.min(2, (cases.length - 1) >> 1), key };
    set.seen = set.at;
    cases.forEach((one, i) => {
      one.group.visible = false; parent.add(one.group);
      world.clickable(one.group, { stop, label: lists[key][i].title, when: () => showing === key && one.group.visible, action: () => world.emit('case', i) });
    });
  }

  const place = (set, one, i, time) => {
    const k = KINDS[set.key], n = set.cases.length, home = homes[set.key], g = one.group;
    const t = clamp(set.out * 1.5 - 0.5 * (i / Math.max(1, n - 1))), go = ease(t), pull = ease(clamp(t * 1.7));
    const d = i - set.seen, far = Math.abs(d), near = Math.min(1, far), side = Math.sign(d), fold = ease(near);
    const x = centre.x + side * (near * k.w * (side > 0 ? 0.8 : 0.96) + Math.max(0, far - 1) * 0.115);
    const z = centre.z - fold * 0.13 - Math.max(0, far - 1) * 0.02;
    g.visible = t > 0.001;
    g.position.set(mix(home.x + Math.min(i, 24) * k.d * 0.55, x, go), mix(home.y + (k.h * ON_SHELF) / 2, centre.y + Math.sin(time * 1.1 + i * 0.8) * 0.004, go), mix(home.z, z, pull));
    g.rotation.y = mix(Math.PI / 2, -side * fold * FOLD, go) + ease(one.spin) * Math.PI * 2;
    // a long row gets smaller towards its ends instead of running through the walls
    g.scale.setScalar(Math.max(0.001, mix(ON_SHELF, 1 - 0.06 * fold, go) * (1 - go * clamp((far - 4) / 1.5))));
  };

  return {
    get showing() { return showing; },
    // Unfolds one category, or puts everything back with null. Returns the entry in front.
    show(key) {
      showing = key;
      if (!key) return -1;
      sets[key].cases.forEach((c) => c.load());
      return sets[key].at;
    },
    choose(i) {
      const set = sets[showing]; if (!set?.cases[i]) return -1;
      if (set.at === i && Math.abs(set.seen - i) < 0.1) set.cases[i].spin = 1; // already in front: show it off
      return (set.at = i);
    },
    step(by) { const set = sets[showing]; return set ? this.choose(Math.min(set.cases.length - 1, Math.max(0, set.at + by))) : -1; },
    update({ dt, time, calm }) {
      for (const key in sets) {
        const set = sets[key], open = key === showing;
        if (!open && set.out === 0) continue;
        set.out = calm ? Number(open) : clamp(set.out + (open ? dt / 1.1 : -dt / 0.7));
        set.seen = calm ? set.at : mix(set.at, set.seen, Math.exp(-dt * 7));
        set.cases.forEach((one, i) => { one.spin = calm ? 0 : Math.max(0, one.spin - dt / 0.9); place(set, one, i, calm ? 0 : time); });
      }
    },
  };
}
