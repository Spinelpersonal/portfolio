// Puts the whole 3D scene together: renderer, lights, weather, glow and the frame loop.
import * as THREE from 'three';
import { EffectComposer } from '../../vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../../vendor/three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { FXAAPass } from '../../vendor/three/addons/postprocessing/FXAAPass.js';
import { OutputPass } from '../../vendor/three/addons/postprocessing/OutputPass.js';
import { createMaterials } from './materials.js';
import { Daylight } from './daylight.js';
import { Sky } from './sky.js';
import { Rain } from './weather.js';
import { buildTower } from './tower.js';
import { buildCity } from './city.js';
import { CameraRig } from './camera.js';
import { ScenePass } from './finish.js';
import { RoomLight } from './probe.js';
import { ROOM, ROOM_IDS, ROOMS, STOPS, TOWER } from './layout.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

export class World {
  constructor(canvas, { content, manager, scene: choice, calm, rooms }) {
    this.content = content;
    this.calm = calm;
    const coarse = matchMedia('(pointer: coarse)').matches;
    this.quality = { high: !coarse && Math.min(innerWidth, innerHeight) > 600 };
    const q = new URLSearchParams(location.search).get('quality');
    if (q) this.quality.high = q !== 'low';

    const renderer = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    if (!this.quality.high) this.scene.fog = new THREE.Fog(0xffffff, 50, 1200);
    this.rig = new CameraRig();
    this.daylight = new Daylight(choice);
    this.sky = new Sky(renderer, this.scene);
    this.m = createMaterials(manager);
    this.rain = new Rain(this.scene, this.quality.high ? 7000 : 2600);
    this.tower = buildTower(this.m, content, this.quality);
    this.scene.add(this.tower.group);
    this.city = buildCity(this.scene, this.m, this.quality);
    this.roomLight = new RoomLight(renderer, this.scene);

    this.rooms = {}; this.targets = []; this.updaters = [];
    for (const id of ROOM_IDS) this.rooms[id] = this.#room(id, rooms[id]);

    this.#lights();
    this.#glow();
    this.stop = 0; this.goal = 0; this.time = 0;
    this.leg = { from: 0, to: 1, t: 0 };
    this.daylight.update(0, true);
    this.changing = true;
  }

  #room(id, build) {
    const place = ROOMS[id], group = new THREE.Group(), inner = new THREE.Group(), outside = new THREE.Group();
    group.position.set(place.x, place.y, place.z); group.add(outside, inner); this.scene.add(group);
    inner.userData.outside = outside;
    const room = build({ parent: inner, m: this.m, content: this.content, world: this, room: place, stop: STOPS.findIndex((s) => s.id === id) });
    const materials = new Set();
    inner.traverse((o) => { for (const mat of [o.material].flat()) if (mat?.isMeshStandardMaterial) materials.add(mat); });
    const at = (x, y, z) => new THREE.Vector3(place.x + x, place.y + y, place.z + z);
    return Object.assign(room, {
      id, group, inner, place, materials: [...materials], stale: true, middle: at(0, place.height * 0.52, -4.1),
      box: { min: at(-ROOM.half, ROOM.floor, ROOM.back), max: at(ROOM.half, ROOM.floor + place.height, ROOM.front) },
    });
  }

  #lights() {
    const s = this.scene, size = this.quality.high ? 2048 : 1024;
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true; this.sun.shadow.autoUpdate = false;
    this.sun.shadow.mapSize.set(size, size); this.sun.shadow.radius = 2.5;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
    const point = (color, reach) => { const l = new THREE.PointLight(color, 0, reach, 2); s.add(l); return l; };
    this.neonLight = point('#ff3a68', 24); this.neonLight.position.set(0, TOWER.top + 5.5, -3.4);
    this.fill = point('#ffc98d', 14); // the terrace bulbs, or the soft light of a room
    this.lamp = new THREE.SpotLight('#ffd2a0', 0, 13, 1.42, 1, 1.25);
    this.lamp.castShadow = true; this.lamp.shadow.autoUpdate = false;
    this.lamp.shadow.mapSize.set(1024, 1024);
    this.lamp.shadow.bias = -0.0006; this.lamp.shadow.normalBias = 0.02; this.lamp.shadow.radius = 4;
    this.lamp.shadow.camera.near = 0.15; this.lamp.shadow.camera.far = 11;
    s.add(this.sun, this.sun.target, this.hemi, this.lamp, this.lamp.target);
    this.focusA = new THREE.Vector3(); this.focusB = new THREE.Vector3(); this.offset = new THREE.Vector3(-2, 2.6, 3.2);
  }

  #glow() {
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.composer = new EffectComposer(this.renderer, target);
    this.picture = this.quality.high ? new ScenePass(this.scene, this.rig.camera, this.sun) : new RenderPass(this.scene, this.rig.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.55, 1.0);
    this.composer.addPass(this.picture);
    this.composer.addPass(this.bloom);
    // the glow is blurry anyway, so half the resolution is plenty
    const setSize = this.bloom.setSize.bind(this.bloom);
    this.bloom.setSize = (w, h) => setSize(w / 2, h / 2);
    this.composer.addPass(new OutputPass());
    this.smooth = new FXAAPass();
    this.composer.addPass(this.smooth);
  }

  resize(w, h, free) {
    this.size = [w, h, free];
    this.top = Math.min(devicePixelRatio || 1, this.quality.high ? 2 : 1.5);
    this.sharpness ??= this.top;
    this.renderer.setPixelRatio(this.sharpness);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.sharpness);
    this.composer.setSize(w, h);
    this.rig.resize(w, h, free);
  }

  // Rooms report clicks here; main.js decides what happens.
  emit(name, ...args) { this.handlers?.[name]?.(...args); }

  lookCloser(target) {
    this.rig.focus(target);
    this.emit('closer', Boolean(target));
  }

  setScene(choice) { this.daylight.choose(choice); this.changing = true; }

  // Something in a room changed its light, for example a lamp was switched off.
  relight(id) { this.rooms[id].stale = true; }

  // Anything the visitor can click. `object` may be a mesh or a group, `when` says if it counts right now.
  clickable(object, { stop, label, action, when }) {
    const hit = { object, stop, label, action, when };
    this.targets.push(hit);
    return hit;
  }

  pick(x, y) {
    const [w, h] = this.size;
    this.ray ??= new THREE.Raycaster();
    this.ray.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, -(y / h) * 2 + 1), this.rig.camera);
    let best = null;
    for (const t of this.targets) {
      if (this.rig.cellar ? t.stop >= 0 : t.stop !== undefined && Math.abs(this.stop - t.stop) > 0.1) continue;
      if (t.when && !t.when()) continue;
      const hit = this.ray.intersectObject(t.object, true)[0];
      if (hit && (!best || hit.distance < best.distance)) best = { ...t, distance: hit.distance };
    }
    return best;
  }

  // Screen position of a point in the scene, in pixels.
  project(v) {
    const [w, h] = this.size, p = v.clone().project(this.rig.camera);
    return { x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h, visible: p.z < 1 };
  }

  // Goes straight to a stop: out of this window, along the tower and in through the other one.
  ride(to) {
    if (this.calm) return;
    const { from, to: end, t } = this.leg;
    // carry on from wherever the camera is right now
    const next = this.riding ? (t < 0.5 ? { from, t } : { from: end, t: 1 - t }) : to >= this.stop ? { from: Math.floor(this.stop), t: this.stop % 1 } : { from: Math.ceil(this.stop), t: Math.ceil(this.stop) - this.stop };
    if (next.from === to) { if (next.t < 0.01) return; next.from = this.riding && t < 0.5 ? end : next.from + (to >= this.stop ? -1 : 1); next.from = clamp(next.from, 0, STOPS.length - 1); next.t = 1 - next.t; }
    this.leg = { ...next, to };
    this.riding = { seconds: (next.from === 0 || to === 0 ? 4.2 : 3.4) + Math.abs(to - next.from) * 0.25 };
    this.rig.jump = true;
  }

  // The hidden floor: main.js closes the lift doors before calling this.
  setCellar(on) {
    this.rig.cellar = on; this.rig.focus(null);
    this.rig.sway.set(0, 0);
  }

  // Where on the route are we? Scrolling moves between neighbouring stops, a ride may skip some.
  #travel(dt) {
    if (this.calm) { this.riding = null; this.stop = Math.round(this.goal); }
    else {
      const lag = Math.abs(this.goal - this.stop), aim = Math.round(this.goal);
      if (this.riding ? aim !== this.leg.to && Math.abs(this.goal - this.leg.to) > 0.6 : lag > 1.3) this.ride(aim);
      if (this.riding) {
        const l = this.leg;
        l.t = Math.min(1, l.t + dt / this.riding.seconds);
        this.stop = mix(l.from, l.to, l.t);
        if (l.t >= 1) this.riding = null;
      } else {
        this.stop = mix(this.stop, this.goal, 1 - Math.exp(-dt * 4.2));
        if (lag < 0.0005) this.stop = this.goal;
      }
    }
    if (!this.riding) {
      const from = Math.min(STOPS.length - 2, Math.floor(this.stop));
      this.leg = { from, to: from + 1, t: this.stop - from };
    }
  }

  frame(dt) {
    this.time += dt;
    const calm = this.calm, rig = this.rig;
    this.#travel(dt);
    rig.update(this.leg, dt, calm);

    const changing = this.changing || !this.daylight.settled;
    this.daylight.update(dt, calm);
    this.changing = !this.daylight.settled;
    if (changing) for (const id of ROOM_IDS) this.rooms[id].stale = true;
    const look = this.daylight.now, room = rig.room && rig.approach > 0 ? this.rooms[rig.room] : null;
    const state = this.state = { time: this.time, dt, look, stop: this.stop, goal: this.goal, leg: this.leg, calm, scene: this.daylight.name, room };

    // open the window in front of us, keep every other room dark behind its glass
    for (const id of ROOM_IDS) {
      const r = this.rooms[id], here = r === room;
      r.inner.visible = here;
      r.group.visible = here || (!rig.inside && !r.dark);
      r.shell.setWindow(here ? smooth(0.3, 0.85, rig.approach) : 0, here ? 1 - smooth(0, 0.3, rig.approach) : 1, look.windows * 1.25);
    }
    this.tower.group.visible = !rig.inside;
    this.city.group.visible = this.sky.dome.visible = !rig.cellar;

    this.#applyLook(look, room, changing, dt);
    if (rig.focused && Math.abs(this.goal - rig.focused.stop) > 0.03) this.lookCloser(null);
    this.tower.update(state);
    this.tower.neon.userData.update(this.time, look.neon, calm);
    this.city.update(state);
    this.rain.update(this.time, calm ? 0 : look.rain, rig.camera.position);
    room?.update?.(state);
    for (const f of this.updaters) f(state);
    this.#shadows(changing);
    this.#bounce(room, changing, dt);
    this.composer.render(dt);
    this.#adapt(dt);
  }

  // Shadows only need redrawing when something moved. Otherwise every fifth frame is enough.
  #shadows(changing) {
    const p = this.rig.now.pos, key = p.x * 3 + p.y * 7 + p.z * 5 + this.sun.shadow.camera.right;
    this.count = (this.count ?? 0) + 1;
    const due = changing || Math.abs(key - (this.shadowKey ?? -9)) > 0.02 || this.count % 5 === 0;
    if (due) this.shadowKey = key;
    this.sun.shadow.needsUpdate = due;
    this.lamp.shadow.needsUpdate = this.lamp.intensity > 0 && (due || (this.count + 2) % 5 === 0);
  }

  // Light that bounces around inside the room we are visiting.
  #bounce(room, changing, dt) {
    this.sinceBake = (this.sinceBake ?? 9) + dt;
    const guests = this.guest?.materials ?? [];
    if (room?.stale && this.rig.approach > 0.98 && (!changing || this.sinceBake > 0.35 || !room.bounce)) {
      const sun = this.sky.uniforms.uSunPower, power = sun.value, hide = [this.rain.mesh, this.rain.rings], was = hide.map((o) => o.visible), spinel = this.guest?.root.position;
      sun.value = 0; hide.forEach((o) => { o.visible = false; }); // the sun is a light of its own
      if (spinel) spinel.y -= 900; // out of the picture, but not hidden: one lamp less would mean new shaders for everything
      this.sun.shadow.needsUpdate = this.lamp.shadow.needsUpdate = true;
      this.roomLight.bake(room, room.middle);
      sun.value = power; hide.forEach((o, i) => { o.visible = was[i]; });
      if (spinel) spinel.y += 900;
      this.sun.shadow.needsUpdate = this.lamp.shadow.needsUpdate = true; // Spinel's shadow again
      room.stale = changing; this.sinceBake = 0; this.guestMap = undefined;
    }
    const map = room?.bounce?.texture ?? null;
    if (map !== this.guestMap) { this.guestMap = map; this.roomLight.use(guests, map); }
  }

  #applyLook(look, room, changing, dt) {
    const m = this.m, rig = this.rig, depth = rig.depth, dim = look.lamps, on = room ? room.lit ?? 1 : 0;
    this.sky.apply(look, this.time, dt, changing, depth > 0.5 ? look.keyDir : look.disc);
    this.scene.environmentIntensity = look.env;
    this.renderer.toneMappingExposure = rig.cellar ? 1.05 : look.exposure * mix(1, mix(1.4, 0.72, dim), depth); // our eyes adjust indoors
    this.hemi.color.copy(look.skyLight); this.hemi.groundColor.copy(look.groundLight); this.hemi.intensity = rig.cellar ? 0 : mix(look.ambient, (1 - dim) * 0.75, depth); // indoors: cool light from the sky coming through the windows
    this.bloom.strength = mix(0.14, 0.4, dim) * mix(1, 0.75, depth);
    if (this.quality.high) this.picture.apply(look, look.disc, depth > 0 && room && !room.dark ? room.box : null, rig.inside, room?.place.height > 4 ? 0.45 : 0.8);
    else { const f = this.scene.fog; f.color.copy(look.haze); f.near = 60; f.far = 2.1 / look.hazeDensity; }

    this.#aimSun(look, room);

    m.glassLit.emissiveIntensity = look.windows * 1.25;
    m.glassDim.emissiveIntensity = look.windows * 0.4;
    m.lampGlow.emissiveIntensity = dim * 3;
    this.neonLight.intensity = (this.tower.neon.userData.power ?? look.neon) * mix(6, 34, dim) * (1 - depth);

    // rain makes stone darker and shinier
    const wet = look.wet;
    m.asphalt.roughness = mix(1, 0.3, wet); m.asphalt.color.setHex(0x4c4c4e).multiplyScalar(mix(1, 0.5, wet));
    m.stone.roughness = mix(1, 0.42, wet); m.roofing.roughness = mix(1, 0.5, wet);
    m.limestone.roughness = mix(1, 0.8, wet);

    if (room) {
      const { x, y, z, height } = room.place, l = room.light, need = mix(0.3, 0.8, dim) * on * smooth(0, 0.3, rig.approach);
      this.lamp.position.set(x + l.x, y + ROOM.floor + height - (l.drop ?? 0.6), z + l.z);
      this.lamp.target.position.set(x + l.x + (l.tx ?? 0), y, z + l.z + (l.tz ?? -0.2));
      this.lamp.distance = height > 4 ? 20 : 13;
      this.lamp.color.set(l.color); this.lamp.intensity = l.power * (room.dark ? 1 : need);
      this.fill.distance = 14;
      this.fill.position.set(x + (l.fx ?? 0), y + (l.fy ?? 1.7), z + (l.fz ?? -3.4));
      this.fill.color.set(l.fill ?? l.color); this.fill.distance = room.dark ? 20 : 14; this.fill.intensity = l.glow ?? (l.fillPower ?? 6) * need * 0.6; // `glow` ignores the lamps, for a fire or a screen
    } else {
      // outside: floodlights on the top of the tower from far away, terrace bulbs up close, and a light on Spinel
      const near = this.leg.from === 0 ? smooth(0.3, 0.9, this.leg.t) : 1, spot = this.guest?.root.position;
      this.fill.position.set(mix(-15, -9.5, near), TOWER.top + mix(5, 3, near), mix(15, -4.2, near));
      this.fill.distance = mix(95, 16, near); this.fill.color.set('#ffc188'); this.fill.intensity = dim * mix(2600, 16, near);
      this.lamp.intensity = spot ? dim * 26 : 0;
      if (spot) { this.lamp.position.copy(spot).add(this.offset); this.lamp.target.position.copy(spot); this.lamp.color.set('#ffdcb4'); this.lamp.distance = 14; }
    }
  }

  // The sun follows whatever we look at, with sharper shadows up close.
  #aimSun(look, room) {
    const { from, to, t } = this.leg, k = smooth(0.25, 0.9, t);
    const area = (i, out) => {
      const s = STOPS[i], r = s.room && ROOMS[s.room];
      if (r) { out.set(r.x + 2, r.y + 1.5, r.z - 2); return [25, 25]; }
      if (s.id === 'roof') { out.set(0, TOWER.top + 5, -7); return [21, 21]; }
      out.set(0, 122, -13); return [36, 86];
    };
    const [w0, h0] = area(from, this.focusA), [w1, h1] = area(to, this.focusB);
    let span = mix(h0, h1, k), wide = mix(w0, w1, k);
    const centre = this.focusA.lerp(this.focusB, k), near = room ? smooth(0.1, 0.8, this.rig.approach) : 0;
    let front = span * 2.2; // things further than this towards the sun cast no shadow
    if (room) { centre.lerp(room.middle, near); const size = room.place.height > 4 ? 7.4 : 6; span = mix(span, size, near); wide = mix(wide, size, near); front = mix(front, 9, near); }
    const sun = this.sun, shadow = sun.shadow, c = shadow.camera;
    sun.color.copy(look.key); sun.intensity = room?.dark ? 0 : look.keyPower;
    sun.target.position.copy(centre);
    sun.position.copy(centre).addScaledVector(look.keyDir, front);
    if (Math.abs(c.top - span) + Math.abs(c.right - wide) > 0.001) {
      c.left = -wide; c.right = wide; c.top = span; c.bottom = -span; c.near = 0.1; c.far = front * 2.2;
      c.updateProjectionMatrix();
      shadow.normalBias = 0.012 + wide * 0.0014; shadow.bias = -(0.006 + span * 0.0006) / c.far;
    }
  }

  // Readies all materials side by side, in exactly the form the picture will need them.
  // Left to the first frame, the graphics driver would do them one after the other.
  async prepare() {
    const r = this.renderer, rooms = Object.values(this.rooms), standIn = this.roomLight.blank();
    for (const room of rooms) this.roomLight.use(room.materials, standIn.texture);
    this.scene.environment = standIn.texture; // the sky has not made its own yet
    r.setRenderTarget(this.quality.high ? this.picture.picture : this.composer.readBuffer);
    const ready = r.compileAsync(this.scene, this.rig.camera);
    r.setRenderTarget(null);
    this.scene.environment = null;
    await ready;
    for (const room of rooms) this.roomLight.use(room.materials, null);
    standIn.dispose();
  }

  // Shows every stop once behind the loading doors, so nothing stutters later on.
  warmUp() {
    const goal = this.goal;
    for (let i = 0; i < STOPS.length; i++) { this.goal = i; this.#jump(); }
    this.setCellar(true); this.#jump(); this.setCellar(false);
    this.goal = goal; this.#jump();
  }

  // Puts everything at the current goal without any movement in between.
  #jump() {
    const calm = this.calm;
    this.calm = true; this.frame(0); this.calm = calm;
  }

  // Times a few real frames while the loading doors are still shut, then picks a quality to match.
  tune() {
    const gl = this.renderer.getContext(), pixel = new Uint8Array(4), goal = this.goal, stop = this.stop;
    const draw = () => { this.frame(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); };
    const measure = (n) => Math.max(...[0, 3].map((i) => {
      this.stop = this.goal = i; draw(); draw();
      const start = performance.now();
      for (let k = 0; k < n; k++) draw();
      return (performance.now() - start) / n;
    }));
    let ms = measure(4);
    if (ms < 6 && this.quality.high) { // plenty of power: finer edges
      this.picture.picture.dispose(); this.picture.picture.samples = 4;
      this.smooth.enabled = false;
    }
    for (let i = 0; i < 3 && ms > 17 && this.sharpness > 0.7; i++) {
      this.sharpness = Math.max(0.7, this.sharpness * Math.max(0.72, Math.sqrt(15.5 / ms)));
      this.resize(...this.size);
      ms = measure(3);
    }
    this.stop = stop; this.goal = goal;
    this.#jump();
    return ms;
  }

  // Lowers the resolution a step when a computer struggles, and raises it again if there is room.
  #adapt(dt) {
    if (document.hidden || dt <= 0 || dt > 0.25 || this.fixed) return;
    this.average = mix(this.average ?? 1 / 60, dt, 0.05);
    this.cool = (this.cool ?? 3) - dt;
    if (this.cool > 0) return;
    let next = this.sharpness;
    if (this.average > 1 / 42) next = Math.max(0.7, this.sharpness * 0.85);
    else if (this.average < 1 / 57 && !this.lowered) next = Math.min(this.top, this.sharpness * 1.1);
    if (next < this.sharpness) this.lowered = true;
    this.cool = 2.5;
    if (Math.abs(next - this.sharpness) > 0.02) { this.sharpness = next; this.resize(...this.size); }
  }
}
