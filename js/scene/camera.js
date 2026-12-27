// The camera's journey: from the skyline to the terrace, then in through a window,
// back out, along the front of the tower and in through the next one.
import * as THREE from 'three';
import { CELLAR, ROOM, ROOMS, STOPS } from './layout.js';

const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const DEG = 180 / Math.PI;
const OUTSIDE = 14; // how far the camera backs away from the tower between rooms
const pose = () => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 45 });

export class CameraRig {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 5000);
    this.rest = STOPS.map(pose); this.out = STOPS.map(pose);
    this.now = pose(); this.near = pose();
    this.focused = null; this.lean = 0; this.closeness = 0;
    this.pointer = new THREE.Vector2(); this.sway = new THREE.Vector2();
    this.room = null; this.inside = false; this.approach = 0; this.depth = 0;
    this.path = pose(); this.offset = pose(); this.offset.fov = 0; this.jump = false;
  }

  // free = { left, top, width, height } in pixels: the area not covered by a text panel
  resize(w, h, free) {
    this.view = [w, h, free];
    this.camera.aspect = w / h;
    this.narrow = free.width / free.height < 1.15;
    const wide = smooth(0.75, 1.3, free.width / free.height), blend = (a, b) => a + (b - a) * wide;
    this.aside = blend(0.45, 0.58);
    STOPS.forEach((s, i) => {
      const rest = this.rest[i], out = this.out[i];
      if (s.room) {
        const r = ROOMS[s.room], tall = r.height > 4, eye = tall ? 2.45 : 1.72;
        // turned left, so the windows on that side are in view
        rest.pos.set(r.x, r.y + eye, r.z - 1.05);
        rest.look.set(r.x - blend(0.6, 1.1), r.y + (tall ? 1.72 : 1.4), r.z + ROOM.back);
        rest.fov = this.#fovFor(blend(4.9, 7.9), tall ? 5.0 : 3.0, -1.05 - ROOM.back, 44, 88);
        out.pos.set(r.x, r.y + eye + (tall ? 1.6 : 0.1), OUTSIDE);
        out.look.set(r.x, r.y + eye + (tall ? 0.6 : 0.05), r.z);
        out.fov = this.narrow ? 60 : 46;
      } else {
        rest.look.set(...s.look); rest.fov = this.narrow ? s.tallFov ?? s.fov + 6 : s.fov;
        if (s.pos) rest.pos.set(...s.pos); else this.#stepBack(s, rest);
        out.pos.copy(rest.pos); out.look.copy(rest.look); out.fov = rest.fov;
      }
    });
    if (this.focused) this.#frame(this.focused);
    const cx = free.left + free.width / 2, cy = free.top + free.height / 2;
    this.camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
  }

  // Lens angle that fits a width and height at a distance into the open area.
  #fovFor(width, height, distance, min, max) {
    const [w, h, free] = this.view;
    const t = Math.max(height / (free.height / h), width / ((w / h) * (free.width / w))) / 2 / distance;
    return clamp(2 * Math.atan(t) * DEG, min, max);
  }

  // Steps back from a subject until all of it fits.
  #stepBack(s, out, ceiling) {
    const [w, h, free] = this.view, tan = Math.tan(out.fov / 2 / DEG);
    const [fw, fh] = this.narrow ? s.tall : s.fit;
    const d = Math.max(fh / (2 * tan * (free.height / h)), fw / (2 * tan * (w / h) * (free.width / w)));
    let p = s.pitch / DEG; const y = s.yaw / DEG;
    if (ceiling) p = Math.min(p, Math.asin(Math.min(1, (ceiling - out.look.y) / d)));
    out.pos.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)).multiplyScalar(d).add(out.look);
  }

  #frame(target) {
    this.near.look.copy(target.look); this.near.fov = 38;
    this.#stepBack(target, this.near, target.ceiling);
    // never lean back through a wall
    const r = ROOMS[STOPS[target.stop].room];
    if (!r) return;
    this.near.pos.x = clamp(this.near.pos.x, r.x - ROOM.half + 0.3, r.x + ROOM.half - 0.3);
    this.near.pos.z = Math.min(this.near.pos.z, r.z - 0.8);
  }

  // Leans in on one object, for example the record player. Pass null to step back.
  focus(target) {
    this.focused = target;
    if (target) this.#frame(target);
  }

  // leg = { from, to, t }: on the way from one stop to another, with t running from 0 to 1.
  update({ from: start, to: end, t }, dt, calm) {
    const from = STOPS[start], to = STOPS[end], n = this.now;
    const s0 = from.room ? 0.3 : 0, s1 = to.room ? 0.7 : 1;
    const leave = from.room ? ease(t / 0.42) : 0, travel = ease((t - s0) / (s1 - s0)), enter = to.room ? ease((t - 0.58) / 0.42) : 0;
    const a = this.rest[start], b = this.out[start], c = this.out[end], d = this.rest[end];
    for (const key of ['pos', 'look']) {
      n[key].copy(a[key]).addScaledVector(b[key], leave).addScaledVector(a[key], -leave)
        .addScaledVector(c[key], travel).addScaledVector(b[key], -travel)
        .addScaledVector(d[key], enter).addScaledVector(c[key], -enter);
    }
    n.fov = a.fov + (b.fov - a.fov) * leave + (c.fov - b.fov) * travel + (d.fov - c.fov) * enter;
    const arc = Math.sin(travel * Math.PI), drop = b.pos.y - c.pos.y;
    if (!from.room && !to.room) n.pos.y += arc * 9;
    else n.look.y -= arc * clamp(drop, -5, 5); // glance towards the next floor
    // step further back on a long ride, but not into the buildings across the street
    if (from.room && to.room) n.pos.z += arc * Math.min(24, Math.max(0, Math.abs(drop) - 30) * 0.3) * smooth(46, 80, n.pos.y);

    // changing plans halfway: ease from the old path to the new one
    if (this.jump) { for (const key of ['pos', 'look']) this.offset[key].copy(this.path[key]).sub(n[key]); this.offset.fov = this.path.fov - n.fov; this.jump = false; }
    const left = calm ? 0 : Math.exp(-dt * 2.6);
    for (const key of ['pos', 'look']) { n[key].add(this.offset[key]); this.offset[key].multiplyScalar(left); }
    // between the skyline and a low floor: clear the rooftop first, then follow the avenue
    n.pos.y += Math.max(0, 80 - n.pos.y) * smooth(150, 176, n.pos.z);
    n.pos.x += Math.min(0, -28 - n.pos.x) * smooth(15, 21, n.pos.z) * smooth(54, 44, n.pos.y);
    for (const key of ['pos', 'look']) this.path[key].copy(n[key]);
    n.fov += this.offset.fov; this.path.fov = n.fov; this.offset.fov *= left;

    // which window are we at, and are we through it?
    const nearest = STOPS[t < 0.5 ? start : end], r = nearest.room ? ROOMS[nearest.room] : null;
    if (r) n.pos.x += this.aside * (1 - smooth(-1.05, -0.12, n.pos.z - r.z)); // step aside once inside
    const gap = r ? Math.hypot((n.pos.y - r.y - 1.8) * 1.4, n.pos.z - r.z) : 99;
    this.room = nearest.room ?? null;
    this.inside = Boolean(r) && n.pos.z < r.z - 0.42;
    this.approach = r ? (this.inside ? 1 : 1 - smooth(3.4, 11, gap)) : 0;
    this.depth = this.approach > 0 ? 1 - smooth(-0.5, 2.2, n.pos.z - r.z) : 0; // 0 outside, 1 fully inside

    if (this.cellar) { // down in the basement: a fixed spot, only the small sway stays
      const c = ROOMS.basement; this.room = 'basement'; this.inside = true; this.approach = this.depth = 1;
      n.pos.set(c.x + CELLAR.pos[0], c.y + CELLAR.pos[1], c.z + CELLAR.pos[2]); n.look.set(c.x + CELLAR.look[0], c.y + CELLAR.look[1], c.z + CELLAR.look[2]); n.fov = this.narrow ? 66 : 52;
    }

    this.lean = calm ? (this.focused ? 1 : 0) : clamp(this.lean + (this.focused ? dt : -dt) / 1.4, 0, 1);
    this.closeness = ease(this.lean);
    n.pos.lerp(this.near.pos, this.closeness); n.look.lerp(this.near.look, this.closeness);
    n.fov += (this.near.fov - n.fov) * this.closeness;

    const k = 1 - Math.exp(-dt * 3);
    this.sway.x += ((calm ? 0 : this.pointer.x) - this.sway.x) * k;
    this.sway.y += ((calm ? 0 : this.pointer.y) - this.sway.y) * k;
    // tiny movements inside, wider ones in the open air
    const reach = this.inside ? 0.3 * (1 - this.closeness * 0.6) : Math.min(1.1, n.pos.distanceTo(n.look) * 0.03) * (1 - this.approach * 0.9);
    n.pos.x += this.sway.x * reach; n.pos.y += this.sway.y * reach * 0.4;

    const cam = this.camera, close = this.inside || this.approach > 0;
    cam.position.copy(n.pos); cam.lookAt(n.look);
    cam.near = close ? 0.06 : 0.4;
    cam.fov = n.fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
}
