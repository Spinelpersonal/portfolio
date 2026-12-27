// Every surface in the scene. Photo textures live in assets/textures (all CC0).
// `m` holds the outdoor materials and `m.in` the ones used inside the rooms.
import * as THREE from 'three';
import { canvasTexture, normalFromHeight, seeded } from './kit.js';

export const CELL = { w: 2.6, h: 3.6, cols: 8, rows: 16 }; // one window of a city building

// Polished spots in a texture would turn every lamp into a glaring dot, so keep a little roughness.
const soften = (mat, least) => {
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = max(roughnessFactor, ${least.toFixed(2)});`); };
  mat.customProgramCacheKey = () => `soft${least}`;
  return mat;
};

export function createMaterials(manager) {
  const loader = new THREE.TextureLoader(manager);
  const load = (file, metres, srgb) => {
    const t = loader.load(new URL(`../../assets/textures/${file}.webp`, import.meta.url).href);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / metres, 1 / metres);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const sets = {};
  const photo = (name, metres, params = {}, { grain = false, bump = 1 } = {}) => {
    const s = sets[name] ??= { map: load(`${name}_color`, metres, true), normalMap: load(`${name}_normal`, metres), arm: load(`${name}_arm`, metres) };
    const mat = new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normalMap, roughnessMap: s.arm, vertexColors: true, normalScale: new THREE.Vector2(bump, bump), ...params });
    mat.userData.grain = grain;
    return mat;
  };
  const plain = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, vertexColors: true, ...extra });

  // A lit window seen from outside: warm light, ceiling, curtains
  const glow = canvasTexture(64, 96, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#fff0cf'); g.addColorStop(0.3, '#ffd08a'); g.addColorStop(1, '#8f4a1c');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = seeded(4);
    for (const side of [0, 1]) for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(${150 + r() * 50},${84 + r() * 40},${40 + r() * 20},${0.45 + r() * 0.3})`; c.fillRect(side ? w - i * 2.6 - 2.6 : i * 2.6, 0, 2.8, h); }
  });
  const glass = (lit) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0x5d7182, roughness: 0.06, metalness: 0.92, emissive: lit ? 0xffffff : 0x000000, emissiveMap: lit ? glow : null, emissiveIntensity: 0 });
    mat.userData.noShadow = true;
    return mat;
  };

  // Aluminium panels between the windows, with a stepped fan pressed into them
  const fan = document.createElement('canvas'); fan.width = 256; fan.height = 224;
  { const c = fan.getContext('2d'); c.fillStyle = '#777'; c.fillRect(0, 0, 256, 224);
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#777' : '#c4c4c4'; const w = 116 - i * 13; c.beginPath(); c.moveTo(128 - w, 224); c.lineTo(128 - w, 150 - i * 7); c.lineTo(128, 20 + i * 16); c.lineTo(128 + w, 150 - i * 7); c.lineTo(128 + w, 224); c.fill(); }
    c.strokeStyle = '#d8d8d8'; c.lineWidth = 7; c.strokeRect(4, 4, 248, 216); }
  const fanMap = canvasTexture(256, 224, (c) => { c.fillStyle = '#e2e2e2'; c.fillRect(0, 0, 256, 224); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.55; c.drawImage(fan, 0, 0); });

  const m = {
    limestone: photo('limestone', 3, { color: 0xe3d9c6 }, { bump: 1.6 }),
    stone: photo('stone', 2.7, { color: 0xb9b4a8 }, { bump: 1.2 }),
    asphalt: photo('asphalt', 3, { color: 0x4c4c4e }),
    roofing: photo('asphalt', 4, { color: 0x86827b }),
    spandrel: new THREE.MeshStandardMaterial({ color: 0x8d8a84, map: fanMap, normalMap: normalFromHeight(fan, 1.8), roughness: 0.42, metalness: 0.65 }),
    frame: plain(0x3c3a37, 0.45, 0.6),
    glass: glass(false), glassLit: glass(true), glassDim: glass(true),
    iron: plain(0x202426, 0.55, 0.7),
    bronze: plain(0xb08a4a, 0.34, 0.95),
    steel: plain(0xc3c9ce, 0.28, 0.95),
    paint: plain(0xffffff, 0.6),
    car: plain(0xffffff, 0.25, 0.1),
    timber: photo('oak', 1.6, { color: 0x8a6a4c }, { grain: true }),
    leaf: plain(0x4d7038, 0.85, 0, { side: THREE.DoubleSide }),
    soil: plain(0x33261d, 1),
    crown: plain(0xe3d9c6, 0.75, 0, { emissive: 0xff3a6c, emissiveIntensity: 0 }),
    lampGlow: plain(0xffffff, 0.8, 0, { emissive: 0xffc27a, emissiveIntensity: 0 }),
    city: ['brick', 'cream', 'grey', 'brown', 'glass'].map((kind, i) => cityFront(kind, i)),
    shops: shopFronts(),
    in: {
      wall: photo('plaster', 2.4, { color: 0xffffff }, { bump: 0.6 }),
      parquet: soften(photo('parquet', 3.0, { color: 0xd6dccb, roughness: 0.86 }, { bump: 1.2 }), 0.46),
      marble: photo('marble', 2.6, { color: 0xffffff, roughness: 0.6 }),
      walnut: photo('walnut', 1.5, { color: 0xd6bda8 }, { grain: true }),
      oak: photo('oak', 1.6, { color: 0xffffff }, { grain: true }),
      wool: photo('wool', 0.34, { color: 0xffffff }, { bump: 1.6 }),
      linen: photo('wool', 0.2, { color: 0xffffff, side: THREE.DoubleSide }, { bump: 0.5 }),
      satin: plain(0xffffff, 0.36),
      matte: plain(0xffffff, 0.85),
      black: plain(0x17181a, 0.42),
      frame: plain(0x2f2e2c, 0.4, 0.5),
      chrome: plain(0xe6e8ea, 0.14, 1),
      brass: plain(0xc99a4b, 0.26, 1),
      leaf: plain(0x4d7038, 0.6, 0, { side: THREE.DoubleSide }),
      soil: plain(0x33261d, 1),
      led: plain(0xffffff, 0.8, 0, { emissive: 0xffc27a, emissiveIntensity: 2 }),
    },
  };
  return m;
}

// Tiling fronts for the buildings of the city: 8 windows wide, 16 floors high.
function cityFront(kind, seed) {
  const r = seeded(60 + seed), cw = 64, ch = 60, W = cw * CELL.cols, H = ch * CELL.rows;
  const wall = { brick: [142, 92, 74], cream: [205, 192, 166], grey: [160, 160, 156], brown: [122, 98, 82], glass: [92, 104, 112] }[kind];
  const sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); };
  const color = sheet(), bump = sheet(), rough = sheet(), light = sheet();
  color.fillStyle = `rgb(${wall})`; color.fillRect(0, 0, W, H);
  bump.fillStyle = '#a0a0a0'; bump.fillRect(0, 0, W, H);
  rough.fillStyle = 'rgb(0,225,0)'; rough.fillRect(0, 0, W, H);
  light.fillStyle = '#000'; light.fillRect(0, 0, W, H);
  if (kind !== 'glass') for (let i = 0; i < 9000; i++) { const s = r() * 34 - 17; color.fillStyle = `rgba(${wall.map((x) => (x + s) | 0)},0.55)`; color.fillRect(r() * W, r() * H, kind === 'brick' ? 7 : 12, kind === 'brick' ? 2.4 : 5); }
  for (let i = 0; i < 60; i++) { color.fillStyle = `rgba(40,34,30,${r() * 0.07})`; color.fillRect(r() * W, r() * H, 3 + r() * 14, 60 + r() * 260); } // rain streaks
  const [wx, wy, ww, wh] = kind === 'glass' ? [2, 5, 60, 47] : kind === 'cream' ? [14, 10, 36, 40] : [17, 13, 30, 35];
  for (let y = 0; y < CELL.rows; y++) for (let x = 0; x < CELL.cols; x++) {
    const X = x * cw + wx, Y = y * ch + wy, k = r();
    const tone = 24 + r() * 34;
    color.fillStyle = `rgb(${tone * 0.85},${tone},${tone * 1.12})`; color.fillRect(X, Y, ww, wh);
    if (k < 0.5) { const b = r() * 0.75 * wh, q = 120 + r() * 70; color.fillStyle = `rgb(${q},${q * 0.96},${q * 0.86})`; color.fillRect(X + 2, Y, ww - 4, b); } // blinds
    bump.fillStyle = '#282828'; bump.fillRect(X, Y, ww, wh);
    rough.fillStyle = 'rgb(0,28,0)'; rough.fillRect(X, Y, ww, wh);
    const bar = (a, b, c2, d) => { color.fillStyle = kind === 'glass' ? '#3c464d' : '#4a4641'; color.fillRect(a, b, c2, d); bump.fillStyle = '#606060'; bump.fillRect(a, b, c2, d); };
    if (kind === 'glass') bar(X + ww / 2 - 1, Y, 2, wh); else { bar(X, Y + wh / 2 - 1, ww, 3); if (kind === 'cream') bar(X + ww / 2 - 1, Y, 2, wh); }
    if (kind !== 'glass') { color.fillStyle = `rgb(${wall.map((v) => Math.min(255, v * 1.18) | 0)})`; color.fillRect(X - 2, Y + wh, ww + 4, 4); bump.fillStyle = '#e8e8e8'; bump.fillRect(X - 2, Y + wh, ww + 4, 4); }
    if (r() < (kind === 'glass' ? 0.42 : 0.33)) {
      const a = 0.35 + r() * 0.65, cool = r() < (kind === 'glass' ? 0.4 : 0.12), g = light.createLinearGradient(0, Y, 0, Y + wh);
      const hue = cool ? [205, 225, 255] : [255, 196 + r() * 24, 118 + r() * 40];
      g.addColorStop(0, `rgb(${hue.map((v) => (v * a) | 0)})`); g.addColorStop(1, `rgb(${hue.map((v) => (v * a * 0.45) | 0)})`);
      light.fillStyle = g; light.fillRect(X, Y, ww, wh);
    }
  }
  const tile = (ctx, srgb) => { const t = new THREE.CanvasTexture(ctx.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const maps = [tile(color, true), normalFromHeight(bump.canvas, 2.2), tile(rough), tile(light, true)];
  maps.forEach((t) => t.repeat.set(1 / (CELL.w * CELL.cols), 1 / (CELL.h * CELL.rows)));
  return new THREE.MeshStandardMaterial({ map: maps[0], normalMap: maps[1], roughnessMap: maps[2], emissiveMap: maps[3], emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, metalness: kind === 'glass' ? 0.25 : 0 });
}

// Street-level shop windows, 15.6 m wide and 5 m high
function shopFronts() {
  const W = 1024, H = 330;
  const draw = (lit) => canvasTexture(W, H, (c) => {
    const q = seeded(91);
    c.fillStyle = lit ? '#000' : '#35322e'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) {
      const x = i * (W / 6) + 10, w = W / 6 - 20, hue = ['#ffcf8a', '#ffe3b5', '#ffc071', '#e8efff', '#ffd49a', '#ffb866'][i];
      if (!lit) { c.fillStyle = ['#1f4a44', '#7a2b32', '#2c3a57', '#8a7443', '#3c3c3e', '#5b3a57'][i]; c.fillRect(x - 6, 18, w + 12, 52); }
      const g = c.createLinearGradient(0, 80, 0, H); g.addColorStop(0, lit ? hue : '#1b2126'); g.addColorStop(1, lit ? '#6b451f' : '#2b3137');
      c.fillStyle = g; c.fillRect(x, 84, w, H - 100);
      c.fillStyle = lit ? 'rgba(0,0,0,0.55)' : '#0f1316';
      for (let k = 0; k < 5; k++) c.fillRect(x + q() * w * 0.85, H - 40 - q() * 90, 8 + q() * 22, 130);
      c.fillStyle = '#17181a'; c.fillRect(x + w * 0.62, 84, 6, H);
    }
  }, { repeat: true });
  const map = draw(false), glow = draw(true);
  for (const t of [map, glow]) t.repeat.set(1 / 15.6, 1 / 5);
  return new THREE.MeshStandardMaterial({ map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.35, vertexColors: true });
}
