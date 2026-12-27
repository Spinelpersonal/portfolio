// Spinel: the small round robot who lives here and shows people around.
import * as THREE from 'three';
import { Batch, canvasTexture, seeded } from './scene/kit.js';
import { CELLAR, ROOMS, STOPS } from './scene/layout.js';

const stopOf = (i) => (i < 0 ? CELLAR : STOPS[i]);
const PINK = '#ff5d86';
const ease = (t) => t * t * (3 - 2 * t);
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

export class Robot {
  constructor(world, { say, lines }) {
    this.world = world;
    this.say = say;
    this.lines = lines;
    this.root = new THREE.Group(); // place in the world
    this.body = new THREE.Group(); // bobbing, turning and leaning
    this.root.add(this.body);
    world.scene.add(this.root);
    this.#build(world.m);

    this.mood = 'idle'; this.moodUntil = 0;
    this.blinkAt = 2; this.look = new THREE.Vector2();
    this.home = new THREE.Vector3(); this.at = null; this.size = 0;
    this.greeted = new Set(); this.pets = 0; this.spin = 0; this.idle = 0; this.dancing = false;
    this.materials = [];
    this.root.traverse((o) => { if (o.material?.isMeshStandardMaterial && !this.materials.includes(o.material)) this.materials.push(o.material); });
    world.guest = this;
    world.clickable(this.root, { label: lines.name, action: () => this.pet() });
  }

  #build(m) {
    // enamelled shell with small scratches where the metal shows through
    const r = seeded(44);
    const wear = (base, mark, lines) => canvasTexture(1024, 512, (c, w, h) => {
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      for (let i = 0; i < lines; i++) {
        c.strokeStyle = mark; c.globalAlpha = 0.12 + r() * 0.4; c.lineWidth = 0.5 + r() * 1.3;
        const x = r() * w, y = h * (0.2 + r() * 0.65), a = r() * 6.3, l = 5 + r() * 36;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5); c.stroke();
      }
      for (let i = 0; i < 80; i++) { c.fillStyle = mark; c.globalAlpha = 0.25 + r() * 0.5; c.beginPath(); c.ellipse(r() * w, h * (0.74 + r() * 0.1), 1 + r() * 7, 1 + r() * 3, r() * 3, 0, 7); c.fill(); }
      c.globalAlpha = 1;
    });
    const shell = this.shell = new THREE.MeshPhysicalMaterial({ map: wear('#e9e4d8', '#7d7468', 150), roughness: 0.42, metalness: 0.12, clearcoat: 0.55, clearcoatRoughness: 0.28 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x74808a, roughness: 0.32, metalness: 0.95 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.35, metalness: 0.4 });
    this.gemMaterial = new THREE.MeshPhysicalMaterial({ color: 0xd61f4e, roughness: 0.08, metalness: 0, clearcoat: 1, emissive: 0xff2a5e, emissiveIntensity: 1.2, flatShading: true });
    this.glowMaterial = new THREE.MeshStandardMaterial({ color: 0x3a0a16, emissive: 0xff3d6d, emissiveIntensity: 2 });
    const add = (geo, mat, x = 0, y = 0, z = 0, parent = this.body) => {
      const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    };

    const R = 0.3;
    add(new THREE.SphereGeometry(R, 56, 40), shell).scale.set(1, 0.94, 0.97);
    // seam and rivets around the middle
    const seam = add(new THREE.TorusGeometry(R * 0.972, 0.0065, 10, 72), trim, 0, -0.095, 0); seam.rotation.x = Math.PI / 2; seam.scale.set(0.985, 0.955, 1);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      add(new THREE.SphereGeometry(0.0085, 8, 6), trim, Math.sin(a) * 0.271, -0.125, Math.cos(a) * 0.263);
    }
    // screen, curved with the shell
    const patch = (half, up, down, rad) => new THREE.SphereGeometry(rad, 40, 24, Math.PI / 2 - half, half * 2, Math.PI / 2 - up, up + down);
    const mask = canvasTexture(256, 176, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, 62); c.fill(); }, { srgb: false });
    const bezel = add(patch(0.79, 0.53, 0.27, R * 1.004), new THREE.MeshStandardMaterial({ color: 0x59636c, roughness: 0.3, metalness: 0.9, alphaMap: mask, alphaTest: 0.5 }));
    bezel.scale.set(1, 0.95, 0.98);
    this.face = document.createElement('canvas'); this.face.width = 512; this.face.height = 300;
    this.faceTexture = new THREE.CanvasTexture(this.face); this.faceTexture.colorSpace = THREE.SRGBColorSpace; this.faceTexture.anisotropy = 8;
    this.screen = new THREE.MeshPhysicalMaterial({ color: 0x07080c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, alphaMap: mask, alphaTest: 0.5, emissive: 0xffffff, emissiveMap: this.faceTexture, emissiveIntensity: 1.5 });
    add(patch(0.735, 0.485, 0.225, R * 1.012), this.screen).scale.set(1, 0.95, 0.985);

    // ears
    for (const s of [-1, 1]) {
      const ear = new THREE.Group(); ear.position.set(s * 0.293, 0.02, 0); ear.rotation.z = -s * Math.PI / 2; this.body.add(ear);
      add(new THREE.CylinderGeometry(0.072, 0.09, 0.045, 28), trim, 0, 0.005, 0, ear);
      add(new THREE.CylinderGeometry(0.05, 0.056, 0.035, 28), dark, 0, 0.034, 0, ear);
      add(new THREE.TorusGeometry(0.046, 0.007, 8, 28), this.glowMaterial, 0, 0.052, 0, ear).rotation.x = Math.PI / 2;
    }
    // antenna with an octahedral crystal, the natural shape of spinel
    this.antenna = new THREE.Group(); this.antenna.position.set(0.05, 0.27, -0.02); this.body.add(this.antenna);
    add(new THREE.CylinderGeometry(0.026, 0.04, 0.03, 20), trim, 0, 0.005, 0, this.antenna);
    add(new THREE.CylinderGeometry(0.0065, 0.009, 0.15, 10), trim, 0, 0.085, 0, this.antenna);
    this.gem = add(new THREE.OctahedronGeometry(0.046), this.gemMaterial, 0, 0.2, 0, this.antenna); this.gem.scale.y = 1.25;
    // hover ring underneath
    add(new THREE.CylinderGeometry(0.13, 0.085, 0.055, 32), trim, 0, -0.282, 0);
    add(new THREE.CylinderGeometry(0.075, 0.055, 0.03, 28), this.glowMaterial, 0, -0.315, 0);
    // little floating hands
    this.hands = [-1, 1].map((s) => {
      const h = new THREE.Group(); this.body.add(h);
      add(new THREE.SphereGeometry(0.058, 24, 18), shell, 0, 0, 0, h).scale.set(0.85, 1.05, 0.95);
      const cuff = add(new THREE.CylinderGeometry(0.041, 0.046, 0.026, 22), trim, 0, 0.05, 0, h); cuff.rotation.z = s * 0.1;
      for (let i = 0; i < 3; i++) add(new THREE.CapsuleGeometry(0.014, 0.03, 4, 10), shell, (i - 1) * 0.027, -0.062, 0.012, h).rotation.z = (i - 1) * 0.22;
      add(new THREE.CapsuleGeometry(0.014, 0.022, 4, 10), shell, -s * 0.05, -0.018, 0.018, h).rotation.z = -s * 0.8;
      h.userData.side = s; return h;
    });
    this.light = new THREE.PointLight('#ff7a98', 1, 1.4, 2); this.light.position.set(0, -0.42, 0.2); this.body.add(this.light);

    // music notes that drift up while dancing
    const note = canvasTexture(64, 64, (c) => { c.fillStyle = '#fff'; c.font = '700 54px "Segoe UI Symbol", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('\u266A', 32, 34); });
    this.notes = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: note, color: PINK, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(0.17); this.root.add(s); return s; });
  }

  feel(mood, seconds) { this.mood = mood; this.moodUntil = this.world.time + seconds; }

  pet() {
    const t = this.lines.petted;
    this.idle = 0;
    this.feel('love', 2.2); this.spin = this.world.calm ? 0 : 1;
    this.say(t[this.pets++ % t.length], 2.4);
  }

  // Says a line the first time each floor is reached.
  arrive(id) {
    this.idle = 0;
    if (this.greeted.has(id)) return;
    this.greeted.add(id);
    const line = id === 'arrive' ? this.lines.hello : this.lines[id];
    if (line) { this.feel('happy', 1.6); this.say(line, id === 'arrive' ? 7 : 4.5); }
  }

  // Where Spinel waits at a stop. Rooms measure from their own window.
  #spot(i, out) {
    const s = stopOf(i), r = s.room && ROOMS[s.room], p = (this.world.rig.narrow && s.spotTall) || s.spot;
    return out.set(p[0] + (r ? r.x : 0), p[1] + (r ? r.y : 0), p[2] + (r ? r.z : 0));
  }

  update(state) {
    const { dt, time, leg, calm, look } = state, w = this.world, cam = w.rig.camera;
    // Spinel does not travel along: leaving one spot and popping up at the next, before we arrive there
    const i = w.rig.cellar ? -1 : leg.t < 0.5 ? leg.from : leg.to;
    this.at ??= i;
    this.size = Math.max(0, Math.min(1, this.size + (this.at === i ? dt : -dt) / 0.22));
    if (calm) this.size = 1;
    if (this.at !== i && (this.size === 0 || calm)) this.at = i;
    this.#spot(this.at, this.home);
    if (this.override) this.home.lerp(this.override, w.rig.closeness);
    this.root.position.copy(this.home);
    this.root.scale.setScalar((stopOf(this.at).size ?? (stopOf(this.at).room ? 1.1 : 1.25)) * (1 - 0.3 * w.rig.closeness) * Math.max(0.001, ease(this.size)));

    /* mood */
    this.idle += dt;
    const hour = new Date().getHours(), late = hour >= 23 || hour < 6;
    const asleep = late && this.idle > 45 && !this.dancing;
    if (asleep && !this.wasAsleep) this.say(this.lines.sleepy, 3.5);
    this.wasAsleep = asleep;
    let mood = time < this.moodUntil ? this.mood : asleep ? 'sleepy' : this.dancing ? 'happy' : w.hovered === this.root ? 'wide' : 'idle';
    if (mood === 'idle' && time > this.blinkAt) { mood = 'blink'; if (time > this.blinkAt + 0.13) this.blinkAt = time + 1.8 + Math.random() * 3.6; }

    /* looking at the cursor */
    const p = (this._p ??= new THREE.Vector3()).copy(this.root.position).project(cam), aim = w.rig.pointer;
    const free = asleep || calm ? 0 : 1;
    this.look.x = damp(this.look.x, THREE.MathUtils.clamp((aim.x - p.x) * 1.1, -1, 1) * free, 6, dt);
    this.look.y = damp(this.look.y, THREE.MathUtils.clamp((aim.y - p.y) * 1.1, -1, 1) * free, 6, dt);
    const toCam = Math.atan2(cam.position.x - this.root.position.x, cam.position.z - this.root.position.z);
    const lift = Math.atan2(cam.position.y - this.root.position.y, cam.position.distanceTo(this.root.position)) * 0.7;

    /* movement */
    const beat = this.dancing && !calm ? time * Math.PI * 1.9 : 0, dance = this.dancing && !calm ? 1 : 0;
    this.spin = Math.max(0, this.spin - dt / 0.9);
    const bob = calm ? 0 : Math.sin(time * 1.9) * 0.025 + dance * Math.abs(Math.sin(beat)) * 0.055;
    this.body.position.y = bob;
    this.body.rotation.y = toCam + this.look.x * 0.55 + ease(this.spin) * Math.PI * 2 + dance * Math.sin(beat * 0.5) * 0.35;
    this.body.rotation.x = -lift - this.look.y * 0.28 + (asleep ? 0.22 : 0);
    this.body.rotation.z = dance * Math.sin(beat * 0.5) * 0.2;
    this.antenna.rotation.z = calm ? 0 : Math.sin(time * 2.3) * 0.05 + this.body.rotation.z * 0.5;
    this.gem.rotation.y = calm ? 0.4 : time * 0.9;
    const wave = time < (this.waveUntil ?? 0) && !calm;
    this.hands.forEach((h) => {
      const s = h.userData.side, up = wave && s === 1;
      const y = up ? 0.12 : dance ? -0.06 + Math.sin(beat * 0.5 + s) * 0.13 : mood === 'love' ? 0.02 : -0.17 + (calm ? 0 : Math.sin(time * 1.9 + 0.8 * s) * 0.015);
      const x = up ? 0.43 : dance ? 0.4 : 0.36;
      h.position.x = damp(h.position.x, s * x, 10, dt); h.position.y = damp(h.position.y, y, 10, dt); h.position.z = damp(h.position.z, dance ? 0.1 : 0.12, 10, dt);
      h.rotation.z = up ? Math.PI + Math.sin(time * 11) * 0.35 : s * (0.18 + dance * 0.7);
    });

    /* glow */
    const pulse = calm ? 1 : 0.85 + Math.sin(time * 2.4) * 0.15, dim = asleep ? 0.35 : 1;
    this.gemMaterial.emissiveIntensity = (0.55 + look.lamps * 0.9) * pulse * dim;
    this.glowMaterial.emissiveIntensity = (0.8 + look.lamps * 0.35 * (1 - w.rig.closeness)) * pulse * dim;
    this.shell.color.setScalar(this.at < 0 ? 1 : STOPS[this.at].room ? 1 - look.lamps * 0.45 : 1); // lamps are close indoors
    this.screen.emissiveIntensity = 1.15 + (1 - look.lamps) * 0.5;
    this.light.intensity = (0.2 + look.lamps * 0.7) * dim * (1 - 0.88 * w.rig.closeness);
    this.notes.forEach((s, n) => {
      const t = (time * 0.45 + n / 3) % 1;
      s.position.set(0.3 + n * 0.1 + Math.sin(t * 7 + n) * 0.07, 0.3 + t * 0.6, 0.05);
      s.material.opacity = damp(s.material.opacity, this.dancing ? Math.sin(t * Math.PI) : 0, 8, dt);
      s.visible = s.material.opacity > 0.01;
    });
    this.#drawFace(mood);
  }

  wave(seconds) { this.waveUntil = this.world.time + seconds; }

  #drawFace(mood) {
    const ex = Math.round(this.look.x * 12), ey = Math.round(-this.look.y * 8), key = `${mood}|${ex}|${ey}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const c = this.face.getContext('2d'), w = 512, h = 300;
    c.fillStyle = '#060709'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,93,134,0.05)';
    for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);
    c.fillStyle = c.strokeStyle = '#ff8fab'; c.lineCap = 'round'; c.lineWidth = 17;
    c.shadowColor = '#ff2f63'; c.shadowBlur = 20;
    for (const s of [-1, 1]) {
      const x = w / 2 + s * 88 + ex * 2.4, y = 143 + ey * 2.2;
      c.beginPath();
      if (mood === 'blink') { c.moveTo(x - 25, y + 6); c.lineTo(x + 25, y + 6); c.stroke(); }
      else if (mood === 'sleepy') { c.arc(x, y - 8, 27, 0.25, Math.PI - 0.25); c.stroke(); }
      else if (mood === 'happy') { c.arc(x, y + 20, 31, Math.PI + 0.2, -0.2); c.stroke(); }
      else if (mood === 'love') { const q = 2.5; c.moveTo(x, y + 17 * q); c.bezierCurveTo(x - 27 * q, y - 1 * q, x - 14 * q, y - 21 * q, x, y - 8 * q); c.bezierCurveTo(x + 14 * q, y - 21 * q, x + 27 * q, y - 1 * q, x, y + 17 * q); c.fill(); }
      else if (mood === 'wide') { c.arc(x, y, 38, 0, 7); c.fill(); }
      else { c.roundRect(x - 23, y - 38, 46, 76, 23); c.fill(); }
    }
    // small mouth
    c.lineWidth = 9; c.beginPath();
    const mx = w / 2 + ex * 2.4, my = 207 + ey * 2;
    if (mood === 'wide') { c.arc(mx, my, 10, 0, 7); }
    else if (mood === 'sleepy') { c.moveTo(mx - 9, my); c.lineTo(mx + 9, my); }
    else c.arc(mx, my - 14, 20, 0.6, Math.PI - 0.6);
    c.stroke();
    c.shadowBlur = 0;
    this.faceTexture.needsUpdate = true;
  }
}
