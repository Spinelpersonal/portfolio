// The sky dome (sun, clouds, haze) and the light it reflects onto the city.
import * as THREE from 'three';

const vertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0);
    gl_Position = p.xyww;
  }`;

const fragment = /* glsl */ `
  uniform vec3 uTop, uMid, uHorizon, uGlowColor, uSun, uCloudLit, uCloudDark;
  uniform float uGlow, uCloud, uTime, uSunSize, uSunPower;
  varying vec3 vDir;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p, int n) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < n; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; }
    return s;
  }
  float clouds(vec2 p) {
    vec2 warp = vec2(fbm(p * 0.7 + 7.0, 3), fbm(p * 0.7 - 4.0, 3)) - 0.45;
    return fbm(p + warp * 0.9, 6);
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0), s = max(dot(d, uSun), 0.0);
    // the sky is palest near the horizon, where we look through the most air
    float air = exp(-h * 7.5);
    vec3 col = mix(uTop, uMid, exp(-h * 2.6));
    col = mix(col, uHorizon, air);
    // scattered light around the sun: wide and faint, then tight and bright
    col += uGlowColor * uGlow * (0.16 * pow(s, 4.0) + 0.3 * pow(s, 24.0) + 0.7 * pow(s, 220.0));
    // the sun itself, slightly darker towards its edge
    float edge = 1.0 - 0.000055 * uSunSize * uSunSize;
    float disc = smoothstep(edge, 1.0 - (1.0 - edge) * 0.82, s);
    vec3 sun = mix(uGlowColor, vec3(1.0), 0.45) * uSunPower * disc;
    if (d.y > 0.0) {
      vec2 p = d.xz / (h + 0.17) * 1.15 + vec2(uTime * 0.0045, uTime * 0.0012);
      float n = clouds(p);
      float body = smoothstep(1.0 - uCloud, 1.0 - uCloud + 0.3, n);
      float shade = clamp((n - clouds(p + normalize(uSun.xz + 1e-3) * 0.13)) * 4.2 + 0.62 - body * 0.25, 0.0, 1.0);
      vec3 cloud = mix(uCloudDark, uCloudLit, shade);
      cloud += uGlowColor * uGlow * pow(s, 10.0) * (1.0 - body) * 1.4; // bright rims near the sun
      // thin high streaks
      float veil = smoothstep(0.45, 0.95, fbm(vec2(p.x * 0.55, p.y * 2.4) + 11.0, 4)) * 0.3 * (1.0 - body);
      col = mix(col, uCloudLit, veil * smoothstep(0.05, 0.3, h));
      float cover = body * smoothstep(0.015, 0.2, h);
      col = mix(col, mix(cloud, uHorizon, air * 0.7), cover * 0.93);
      sun *= 1.0 - cover * 0.9;
    }
    gl_FragColor = vec4(col + sun, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Sky {
  constructor(renderer, scene) {
    const color = () => ({ value: new THREE.Color() });
    this.uniforms = {
      uTop: color(), uMid: color(), uHorizon: color(), uGlowColor: color(), uCloudLit: color(), uCloudDark: color(),
      uSun: { value: new THREE.Vector3(0, 1, 0) }, uGlow: { value: 0 }, uCloud: { value: 0 }, uTime: { value: 0 }, uSunSize: { value: 1 }, uSunPower: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vertex, fragmentShader: fragment, side: THREE.BackSide, depthWrite: false });
    const geometry = new THREE.SphereGeometry(1, 48, 24);
    this.dome = new THREE.Mesh(geometry, material);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 9; // last, so clouds are only worked out where sky is visible
    scene.add(this.dome);

    // A tiny second scene (sky plus ground) that is turned into reflections.
    this.scene = scene;
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.studio = new THREE.Scene();
    const dome = new THREE.Mesh(geometry, material);
    dome.scale.setScalar(50);
    dome.frustumCulled = false;
    this.ground = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial());
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -3;
    this.studio.add(dome, this.ground);
    this.sinceBake = 99;
  }

  // `sun` is where the sun stands: in the skyline outside, or the side the light comes from indoors.
  apply(look, time, dt, changing, sun) {
    const u = this.uniforms;
    u.uTop.value.copy(look.top); u.uMid.value.copy(look.mid); u.uHorizon.value.copy(look.horizon);
    u.uGlowColor.value.copy(look.glowColor); u.uSun.value.copy(sun);
    u.uCloudLit.value.copy(look.cloudLit); u.uCloudDark.value.copy(look.cloudDark);
    u.uGlow.value = look.glow; u.uCloud.value = look.cloud;
    u.uSunSize.value = look.sunSize; u.uSunPower.value = look.sunPower;
    u.uTime.value = time + 400;
    this.sinceBake += dt;
    if (this.dirty || changing || !this.target) {
      this.dirty = changing;
      if (this.sinceBake > 0.3 || !changing) this.#bake(look);
    }
  }

  #bake(look) {
    this.sinceBake = 0;
    const power = this.uniforms.uSunPower.value;
    this.uniforms.uSunPower.value = 0; // the sun is a separate light, so keep it out of the ambient light
    this.ground.material.color.copy(look.groundLight).multiplyScalar(0.6);
    const next = this.pmrem.fromScene(this.studio, 0.02, 0.1, 100);
    this.uniforms.uSunPower.value = power;
    this.scene.environment = next.texture;
    this.target?.dispose();
    this.target = next;
  }
}
