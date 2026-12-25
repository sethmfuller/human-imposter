// The canvas, the scene, the camera and the lights.
import * as THREE from '../vendor/three/three.module.min.js';
import { bend } from '../world/lie.js';
import { $ } from './basics.js';

const W = $('world');
export let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  $('loading').classList.add('hidden');
  $('error').classList.remove('hidden');
  $('error').textContent = 'WebGL is unavailable. Open this game in a hardware-accelerated desktop browser.';
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.15));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
W.appendChild(renderer.domElement);
export const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xc5c4b7, 0.004);
export const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.09, 420);
camera.rotation.order = 'YXZ';
scene.add(camera);
export const hemi = new THREE.HemisphereLight(0xe1eafa, 0x8b8474, 0.5);
scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xffd8a4, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, near: 1, far: 260 });
sun.shadow.normalBias = 0.05;
sun.shadow.bias = -0.0002;
sun.shadow.radius = 2.2;
scene.add(sun, sun.target);
// A small pool of lamps follows the fixtures nearest the player. It is all on or all off, so only two sets of shaders exist.
export const lampPool = Array.from({ length: 4 }, () => {
  const l = new THREE.PointLight(0xffd9a4, 0, 13, 1.7);
  scene.add(l);
  return l;
});
bend.lights.push(sun, ...lampPool);
