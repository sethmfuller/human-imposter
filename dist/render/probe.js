// What shiny things reflect: the real surroundings, photographed in six directions from where the player stands.
import * as THREE from '../vendor/three/three.module.min.js';

const SIZE = 128,
  EVERY = 3,
  FAR = 6,
  OLD = 7,
  JUMP = 30; // pixels per side; frames between two sides; metres and seconds after which the pictures are taken again; metres that make the old ones useless at once

export class Probe {
  // Materials take part by userData.probe, how strongly they reflect. Copies of a material keep it.
  constructor(renderer, scene) {
    this.r = renderer;
    this.scene = scene;
    this.rt = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.cams = new THREE.CubeCamera(0.3, 1600, this.rt);
    this.cams.coordinateSystem = renderer.coordinateSystem;
    this.cams.updateCoordinateSystem();
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.side = -1;
    this.frame = 0;
    this.age = 1e9;
    this.at = new THREE.Vector3(1e9, 0, 0);
    this.on = true;
  }
  // Empty surroundings, before the first pictures are taken. Reflecting changes a shader, so materials reflect from the start; otherwise all of them would be made again in the middle of a frame.
  blank() {
    this.env ||= this.pmrem.fromCubemap(this.rt.texture);
  }
  wear(m) {
    if (!m.userData.probe) return;
    const v = (this.on && this.env?.texture) || null;
    if (!m.envMap !== !v) m.needsUpdate = true;
    m.envMap = v;
    if (v) m.envMapIntensity = m.userData.probe;
  }
  dress(root = this.scene) {
    root.traverse((o) => {
      if (o.isMesh) for (const m of [o.material].flat()) this.wear(m);
    });
  }
  // eye: where to stand; hide: what must not be in the picture (the player's hands and car). Takes one side at a time, so that no frame gets long.
  update(dt, eye, hide = []) {
    if (!this.on) return;
    this.age += dt;
    const all = !this.env || this.at.distanceToSquared(eye) > JUMP * JUMP;
    if (all) this.side = -1;
    if (this.side < 0) {
      if (!all && this.age < OLD && this.at.distanceToSquared(eye) < FAR * FAR) return;
      this.side = 0;
      this.at.copy(eye);
      this.cams.position.copy(eye);
      this.cams.updateMatrixWorld(true);
    }
    if (this.frame++ % EVERY && !all) return;
    const r = this.r,
      target = r.getRenderTarget(),
      was = hide.map((o) => o.visible),
      shadows = r.shadowMap.needsUpdate;
    hide.forEach((o) => (o.visible = false));
    r.shadowMap.needsUpdate = false;
    const n = all ? 6 : 1;
    for (let i = 0; i < n; i++, this.side++) {
      r.setRenderTarget(this.rt, this.side);
      r.clear();
      r.render(this.scene, this.cams.children[this.side]);
    }
    hide.forEach((o, i) => (o.visible = was[i]));
    if (this.side > 5) {
      this.side = -1;
      this.age = 0;
      const old = this.env;
      this.env = this.pmrem.fromCubemap(this.rt.texture);
      this.dress();
      old?.dispose();
    }
    r.setRenderTarget(target);
    r.shadowMap.needsUpdate = shadows;
  }
  set(on) {
    this.on = on;
    this.side = -1;
    this.age = 1e9;
    this.dress();
  }
}
