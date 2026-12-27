// The four scenes (sunrise, day, sunset, rainy night) and the blending between them.
// The time of day follows the visitor's own clock.
import * as THREE from 'three';

export function sceneAt(date) {
  const h = date.getHours() + date.getMinutes() / 60;
  if (h >= 5.5 && h < 8.5) return 'sunrise';
  if (h >= 8.5 && h < 17.5) return 'day';
  if (h >= 17.5 && h < 20.5) return 'sunset';
  return 'night';
}

const c = (hex) => new THREE.Color(hex);
const v = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
// A direction in the sky: degrees to the right of straight ahead, and degrees above the horizon.
const sky = (right, up) => v(Math.sin(right * Math.PI / 180) * Math.cos(up * Math.PI / 180), Math.sin(up * Math.PI / 180), -Math.cos(right * Math.PI / 180) * Math.cos(up * Math.PI / 180));

// key = sunlight on the tower and into the rooms. disc = where the sun stands in the skyline view.
export const SCENES = {
  sunrise: {
    top: c('#4f7fbe'), mid: c('#e6a27c'), horizon: c('#ff9a55'), glowColor: c('#ff7a30'), glow: 1.25, disc: sky(24.5, 13), sunSize: 1.25, sunPower: 26,
    cloudLit: c('#ffb27c'), cloudDark: c('#75668f'), cloud: 0.47,
    key: c('#ff9a58'), keyPower: 6.2, keyDir: v(0.4, 0.33, 0.86), skyLight: c('#b4c0e2'), groundLight: c('#8a6656'), ambient: 0.35,
    env: 0.95, haze: c('#e59f80'), hazeSun: c('#ff9b52'), hazeDensity: 0.0014, exposure: 1.0, lamps: 0.35, windows: 0.4, neon: 0.85, rain: 0, wet: 0.1, shafts: 0.85,
  },
  day: {
    top: c('#1f5fb4'), mid: c('#6fa8df'), horizon: c('#c7dcec'), glowColor: c('#fff0d2'), glow: 0.55, disc: sky(0.5, 27), sunSize: 1, sunPower: 60,
    cloudLit: c('#ffffff'), cloudDark: c('#9db1c8'), cloud: 0.42,
    key: c('#fff1dc'), keyPower: 7.4, keyDir: v(-0.8, 0.52, 0.27), skyLight: c('#b9d4f5'), groundLight: c('#9a9184'), ambient: 0.3,
    env: 1.0, haze: c('#b4cde2'), hazeSun: c('#f3ead8'), hazeDensity: 0.0013, exposure: 0.78, lamps: 0, windows: 0, neon: 0.6, rain: 0, wet: 0, shafts: 0.42,
  },
  sunset: {
    top: c('#46609c'), mid: c('#eda873'), horizon: c('#ffb54e'), glowColor: c('#ff9a30'), glow: 1.35, disc: sky(1.5, 8.5), sunSize: 1.35, sunPower: 30,
    cloudLit: c('#ffc184'), cloudDark: c('#836387'), cloud: 0.48,
    key: c('#ffb552'), keyPower: 6.6, keyDir: v(-0.9, 0.3, 0.22), skyLight: c('#b3a8d4'), groundLight: c('#8f6d48'), ambient: 0.35,
    env: 0.95, haze: c('#e3a071'), hazeSun: c('#ffb04c'), hazeDensity: 0.0013, exposure: 0.98, lamps: 0.6, windows: 0.75, neon: 0.95, rain: 0, wet: 0, shafts: 0.9,
  },
  night: {
    top: c('#0b1424'), mid: c('#1a2740'), horizon: c('#4a4a5e'), glowColor: c('#7d90b8'), glow: 0.1, disc: sky(-20, 40), sunSize: 0, sunPower: 0,
    cloudLit: c('#525c74'), cloudDark: c('#131b2b'), cloud: 0.7,
    key: c('#93aee0'), keyPower: 0.5, keyDir: v(-0.6, 0.7, 0.4), skyLight: c('#56688c'), groundLight: c('#4a3a30'), ambient: 0.5,
    env: 0.9, haze: c('#2c364c'), hazeSun: c('#2c364c'), hazeDensity: 0.0034, exposure: 1.2, lamps: 1, windows: 1.2, neon: 1.25, rain: 1, wet: 1, shafts: 0,
  },
};

const copy = (s) => Object.fromEntries(Object.entries(s).map(([k, x]) => [k, x.clone ? x.clone() : x]));

export class Daylight {
  constructor(choice = 'auto') {
    this.checked = 0;
    this.choose(choice);
    this.now = copy(SCENES[this.name]);
  }

  choose(choice) {
    this.choice = choice;
    this.name = choice === 'auto' ? sceneAt(new Date()) : choice;
    this.settled = false;
  }

  // Moves the current look a little closer to the chosen scene.
  update(dt, instant = false) {
    this.checked += dt;
    if (this.choice === 'auto' && this.checked > 20) {
      this.checked = 0;
      const name = sceneAt(new Date());
      if (name !== this.name) { this.name = name; this.settled = false; }
    }
    if (this.settled) return;
    const goal = SCENES[this.name], k = instant ? 1 : 1 - Math.exp(-dt * 1.9);
    let gap = 0;
    for (const key of Object.keys(goal)) {
      const g = goal[key], n = this.now[key];
      if (typeof g === 'number') { gap = Math.max(gap, Math.abs(g - n) / (Math.abs(g) + 1)); this.now[key] = n + (g - n) * k; }
      else if (g.isColor) { gap = Math.max(gap, Math.abs(g.r - n.r) + Math.abs(g.b - n.b)); n.lerp(g, k); }
      else n.lerp(g, k).normalize();
    }
    if (gap < 0.004 || instant) { this.now = copy(goal); this.settled = true; }
  }
}
