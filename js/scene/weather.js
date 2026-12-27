// Rain, and the splashes it makes on the terrace.
import * as THREE from 'three';
import { seeded } from './kit.js';
import { PODIUM, TOWER } from './layout.js';

const dry = (half, front, back, top) => `step(abs(p.x), ${half.toFixed(2)}) * step(p.z, ${front.toFixed(2)}) * step(${back.toFixed(2)}, p.z) * step(p.y, ${top.toFixed(2)})`;

export class Rain {
  constructor(scene, count) {
    const r = seeded(9);
    const base = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.setAttribute('position', base.attributes.position);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = r();
    geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
    geo.instanceCount = count;
    this.uniforms = { uTime: { value: 0 }, uAmount: { value: 0 }, uEye: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color('#a9bfdc') } };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec4 seed;
        uniform float uTime, uAmount;
        uniform vec3 uEye;
        varying float vA; varying vec2 vUv;
        const vec3 BOX = vec3(34.0, 26.0, 34.0);
        void main() {
          float speed = 17.0 + seed.w * 7.0;
          vec3 p = seed.xyz * BOX;
          p.y -= uTime * speed; p.x -= uTime * 1.6;
          // keep the box of drops wrapped around the camera
          vec3 origin = uEye - BOX * vec3(0.5, 0.5, 0.92);
          p = origin + mod(p - origin, BOX);
          // no rain inside the tower
          float inside = max(${dry(TOWER.half + 0.1, 0.1, TOWER.back, TOWER.top)}, ${dry(PODIUM.half + 0.1, PODIUM.front + 0.1, PODIUM.back, PODIUM.top)});
          vec3 toEye = normalize(uEye - p);
          vec3 down = normalize(vec3(-1.6, -speed, 0.0));
          vec3 side = normalize(cross(down, toEye));
          float dist = distance(uEye, p);
          float len = 0.42 + seed.w * 0.35;
          p += side * position.x * (0.006 + dist * 0.0017) + down * position.y * len;
          vUv = position.xy + 0.5;
          vA = uAmount * (1.0 - inside) * smoothstep(0.6, 3.0, dist) * (1.0 - smoothstep(14.0, 32.0, dist)) * step(seed.w * 0.98, uAmount) * step(0.0, p.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; varying float vA; varying vec2 vUv;
        void main() {
          float a = vA * (1.0 - abs(vUv.x * 2.0 - 1.0)) * smoothstep(0.0, 0.7, vUv.y);
          gl_FragColor = vec4(uColor, a * 0.27);
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    scene.add(this.mesh);

    // Splash rings on the paving
    const rings = 260;
    const ringGeo = new THREE.InstancedBufferGeometry();
    const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    ringGeo.index = flat.index;
    ringGeo.setAttribute('position', flat.attributes.position);
    ringGeo.setAttribute('uv', flat.attributes.uv);
    const rs = new Float32Array(rings * 3);
    for (let i = 0; i < rs.length; i++) rs[i] = r();
    ringGeo.setAttribute('seed', new THREE.InstancedBufferAttribute(rs, 3));
    ringGeo.instanceCount = rings;
    this.rings = new THREE.Mesh(ringGeo, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 seed; uniform float uTime, uAmount; varying float vT; varying vec2 vUv;
        float hash(float n) { return fract(sin(n) * 43758.5453); }
        void main() {
          float cycle = uTime * 1.7 + seed.z * 10.0; float n = floor(cycle); vT = fract(cycle);
          vec3 p = position * (0.04 + vT * 0.26);
          p += vec3((hash(seed.x * 91.0 + n) - 0.5) * 28.0, ${(TOWER.top + 0.062).toFixed(3)}, -0.8 - hash(seed.y * 57.0 + n) * 7.0);
          vUv = uv - 0.5; vT = mix(1.0, vT, uAmount);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; varying float vT; varying vec2 vUv;
        void main() {
          float d = length(vUv) * 2.0;
          float ring = smoothstep(0.62, 0.86, d) * (1.0 - smoothstep(0.9, 1.0, d));
          gl_FragColor = vec4(uColor * ring * (1.0 - vT) * 0.55, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.rings.frustumCulled = false;
    scene.add(this.rings);
  }

  update(time, amount, eye) {
    this.mesh.visible = amount > 0.02;
    this.rings.visible = this.mesh.visible && Math.abs(eye.y - TOWER.top) < 30 && eye.z < 60;
    this.uniforms.uTime.value = time;
    this.uniforms.uAmount.value = amount;
    this.uniforms.uEye.value.copy(eye);
  }
}
