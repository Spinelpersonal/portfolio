// A tidy empty room with one ceiling lamp.
import * as THREE from 'three';
import { Batch } from '../scene/kit.js';
import { ROOM } from '../scene/layout.js';
import { buildShell } from './shell.js';

export function ceilingLamp(parent, m, x, z, height, drop = 0.42) {
  const b = new Batch(), top = ROOM.floor + height;
  b.lathe([[0, -0.05], [0.1, -0.05], [0.16, -0.03], [0.24, -0.028], [0.3, 0]], m.matte, x, top, z, { color: '#efe9dc', seg: 48 });
  b.cyl(0.05, 0.05, 0.05, m.brass, x, top - 0.09, z); b.cyl(0.009, 0.009, drop - 0.16, m.brass, x, top - drop + 0.1, z, { seg: 10 }); b.cyl(0.06, 0.045, 0.04, m.brass, x, top - drop + 0.09, z);
  // stepped glass shade
  const glass = new THREE.MeshStandardMaterial({ color: 0xfff6e6, emissive: 0xffd9a6, roughness: 0.35 });
  const shade = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.17], [0.05, -0.17], [0.055, -0.13], [0.1, -0.125], [0.105, -0.075], [0.155, -0.07], [0.16, 0], [0.1, 0.03], [0.05, 0.06]].map(([r, h]) => new THREE.Vector2(r, h)), 40), glass);
  shade.position.set(x, top - drop + 0.03, z); parent.add(shade);
  b.build(parent, -4);
  return glass;
}

export const simpleRoom = (theme, light = {}) => ({ parent, m, room }) => {
  const shell = buildShell(parent, m, room, theme), tall = room.height > 4;
  const glass = ceilingLamp(parent, m.in, 0, -4.2, room.height, tall ? 1.6 : 0.42);
  return {
    shell, lit: 1,
    light: { x: 0, z: -4.2, color: '#ffdcb0', power: tall ? 60 : 15, fillPower: tall ? 12 : 6, drop: tall ? 1.9 : 0.62, ...light },
    update({ look }) { glass.emissiveIntensity = 0.35 + look.lamps * 0.75; },
  };
};
