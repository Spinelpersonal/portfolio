// Finishing touches worked out from the depth of the picture: soft shading where
// surfaces meet, sunbeams in the air of a room, and haze over the far city.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from '../../vendor/three/addons/postprocessing/Pass.js';

const vertex = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';

// Half resolution: r = soft shading, g = sunbeams, b = distance (to blur without crossing edges)
const airShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tDepth;
  uniform highp sampler2DShadow tShadow;
  uniform mat4 uUnproject, uCamera, uShadow;
  uniform vec3 uEye, uSun, uBoxMin, uBoxMax;
  uniform vec2 uPixel;
  uniform float uZoom, uShaft, uTime;
  vec3 at(vec2 uv) { vec4 p = uUnproject * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
  float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  void main() {
    float depth = texture2D(tDepth, vUv).r;
    vec3 P = at(vUv);
    float dist = -P.z, noise = grain(gl_FragCoord.xy), shade = 0.0;
    if (depth < 1.0) {
      vec3 dx = dFdx(P), dy = dFdy(P);
      vec3 N = normalize(cross(dx, dy));
      float radius = clamp(dist * 0.05, 0.42, 5.0);
      float reach = min(radius * uZoom / dist, 0.16);
      for (int i = 0; i < 11; i++) {
        float r = (float(i) + 0.5 + noise * 0.8) / 11.8, a = (float(i) * 2.39996 + noise * 6.2832);
        vec2 uv = vUv + vec2(cos(a), sin(a) * uPixel.y / uPixel.x) * r * reach;
        vec3 v = at(uv) - P;
        float d2 = dot(v, v), up = dot(v, N) - 0.018 * (0.4 + dist * 0.06);
        float fall = max(1.0 - d2 / (radius * radius), 0.0);
        shade += max(up, 0.0) / (sqrt(d2) + 0.02) * fall;
      }
      shade = clamp(shade / 11.0 * 2.1, 0.0, 1.0);
    }
    float beam = 0.0;
    if (uShaft > 0.001) {
      vec3 hit = (uCamera * vec4(P, 1.0)).xyz, ray = hit - uEye;
      float len = min(length(ray), 9.0); ray = normalize(ray);
      const int STEPS = 18;
      for (int i = 0; i < STEPS; i++) {
        vec3 p = uEye + ray * len * (float(i) + noise) / float(STEPS);
        if (all(greaterThan(p, uBoxMin)) && all(lessThan(p, uBoxMax))) {
          vec4 q = uShadow * vec4(p, 1.0);
          beam += texture(tShadow, vec3(q.xy, q.z - 0.0006));
        }
      }
      float facing = dot(ray, uSun);
      beam *= len / float(STEPS) * (0.55 + 0.9 * pow(max(facing, 0.0), 3.0) + 0.2 * facing * facing);
    }
    gl_FragColor = vec4(1.0 - shade, beam, dist, 1.0);
  }`;

const mixShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tColor, tDepth, tAir;
  uniform mat4 uUnproject, uCamera;
  uniform vec3 uEye, uSunSky, uHaze, uHazeSun, uBeamColor;
  uniform vec2 uAirPixel;
  uniform float uHazeDensity, uShaft, uShade, uVignette;
  void main() {
    vec3 col = texture2D(tColor, vUv).rgb;
    float depth = texture2D(tDepth, vUv).r;
    vec4 q = uUnproject * vec4(vec3(vUv, depth) * 2.0 - 1.0, 1.0); vec3 P = q.xyz / q.w;
    float dist = -P.z, total = 0.0; vec2 air = vec2(0.0);
    for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) {
      vec4 a = texture2D(tAir, vUv + (vec2(float(x), float(y)) - 1.5) * uAirPixel);
      float w = 1.0 / (0.02 + abs(a.b - dist) / (0.25 + dist * 0.02));
      air += a.rg * w; total += w;
    }
    air /= total;
    if (depth < 1.0) {
      float shade = 1.0 - (1.0 - air.r) * uShade;
      col *= mix(vec3(shade), vec3(1.0), (1.0 - shade) * col / (1.0 + col)); // bright surfaces bounce light back
      vec3 world = (uCamera * vec4(P, 1.0)).xyz, ray = world - uEye;
      float far = length(ray); ray /= far;
      float low = exp(-max(world.y, 0.0) * 0.0065) * 1.25 + 0.2;
      float haze = 1.0 - exp(-max(far - 45.0, 0.0) * uHazeDensity * low);
      col = mix(col, mix(uHaze, uHazeSun, pow(max(dot(ray, uSunSky), 0.0), 7.0)), haze);
    }
    col += uBeamColor * air.g * uShaft;
    vec2 c = vUv - 0.5;
    col *= 1.0 - uVignette * smoothstep(0.12, 0.62, dot(c, c) * 1.25);
    gl_FragColor = vec4(col, 1.0);
  }`;

export class ScenePass extends Pass {
  constructor(scene, camera, sun) {
    super();
    Object.assign(this, { scene, camera, sun });
    const depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedInt248Type);
    depthTexture.format = THREE.DepthStencilFormat;
    this.picture = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthTexture, stencilBuffer: true });
    this.air = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const m = () => ({ value: new THREE.Matrix4() }), v = () => ({ value: new THREE.Vector3() }), c = () => ({ value: new THREE.Color() }), f = (x = 0) => ({ value: x });
    const shared = this.shared = { uUnproject: m(), uCamera: m(), uEye: v(), uShaft: f(), tDepth: { value: depthTexture } };
    this.airUniforms = { ...shared, tShadow: { value: null }, uShadow: m(), uSun: v(), uBoxMin: v(), uBoxMax: v(), uPixel: { value: new THREE.Vector2() }, uZoom: f(1), uTime: f() };
    this.mixUniforms = { ...shared, tColor: { value: this.picture.texture }, tAir: { value: this.air.texture }, uSunSky: v(), uHaze: c(), uHazeSun: c(), uBeamColor: c(), uAirPixel: { value: new THREE.Vector2() }, uHazeDensity: f(), uShade: f(1), uVignette: f(0.2) };
    const quad = (uniforms, fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader, depthTest: false, depthWrite: false }));
    this.airQuad = quad(this.airUniforms, airShader);
    this.mixQuad = quad(this.mixUniforms, mixShader);
  }

  setSize(w, h) {
    this.picture.setSize(w, h);
    const aw = Math.ceil(w / 2), ah = Math.ceil(h / 2);
    this.air.setSize(aw, ah);
    this.airUniforms.uPixel.value.set(1 / aw, 1 / ah).multiplyScalar(1);
    this.mixUniforms.uAirPixel.value.set(1 / aw, 1 / ah);
  }

  // room = the box of air that can hold sunbeams, or null in the open
  apply(look, sunSky, room, inside, strength = 1) {
    const a = this.airUniforms, x = this.mixUniforms;
    a.uSun.value.copy(look.keyDir);
    this.shared.uShaft.value = room ? look.shafts * strength : 0;
    if (room) { a.uBoxMin.value.copy(room.min); a.uBoxMax.value.copy(room.max); }
    x.uSunSky.value.copy(sunSky); x.uHaze.value.copy(look.haze); x.uHazeSun.value.copy(look.hazeSun);
    x.uHazeDensity.value = look.hazeDensity;
    x.uBeamColor.value.copy(look.key).multiplyScalar(look.keyPower * 0.028);
    x.uShade.value = inside ? 0.95 : 0.85;
  }

  render(renderer, writeBuffer) {
    const cam = this.camera, s = this.shared;
    renderer.setRenderTarget(this.picture);
    renderer.clear();
    renderer.render(this.scene, cam);
    s.uUnproject.value.copy(cam.projectionMatrixInverse);
    s.uCamera.value.copy(cam.matrixWorld);
    s.uEye.value.copy(cam.position);
    const a = this.airUniforms;
    a.uZoom.value = cam.projectionMatrix.elements[0] * 0.5;
    a.tShadow.value = this.sun.shadow.map?.depthTexture ?? null;
    a.uShadow.value.copy(this.sun.shadow.matrix);
    if (a.tShadow.value) { renderer.setRenderTarget(this.air); this.airQuad.render(renderer); }
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.mixQuad.render(renderer);
  }
}
