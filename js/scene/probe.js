// Photographs a room from its middle and uses the picture as its indirect light,
// so sunlight that lands on the floor also brightens the walls around it.
import * as THREE from 'three';

export class RoomLight {
  constructor(renderer, scene) {
    this.renderer = renderer; this.scene = scene;
    this.cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
    this.eye = new THREE.CubeCamera(0.05, 3000, this.cube);
    this.pmrem = new THREE.PMREMGenerator(renderer);
  }

  // An empty reflection of the same size as the real ones.
  blank() { return this.pmrem.fromCubemap(this.cube.texture); }

  #photo(room) {
    this.eye.update(this.renderer, this.scene);
    const old = room.bounce;
    room.bounce = this.pmrem.fromCubemap(this.cube.texture);
    this.use(room.materials, room.bounce.texture);
    old?.dispose();
  }

  // Two rounds: first only direct light, then once more with the light that bounced off the walls.
  bake(room, position) {
    const env = this.scene.environmentIntensity;
    this.eye.position.copy(position);
    if (room.bounce) for (const m of room.materials) m.envMapIntensity = 0; else this.scene.environmentIntensity = 0;
    this.#photo(room);
    this.scene.environmentIntensity = env;
    for (const m of room.materials) m.envMapIntensity = 1.7;
    this.#photo(room);
  }

  // Pass null to go back to the light of the open sky.
  use(materials, map) {
    for (const m of materials) { if (!m.envMap !== !map) m.needsUpdate = true; m.envMap = map; }
  }
}
