// What everything else is built with: measures, random numbers, places of blocks, the player, and E, which modules ask for things of the game.
import * as THREE from '../vendor/three/three.module.min.js';
import { embassySpawn } from '../buildings/embassy.js';
import { state } from './state.js';

export const $ = (id) => document.getElementById(id);
export const CELL = 54;
export const HALF = CELL / 2;
const STREET = 12;
export const LOT = CELL - STREET;
export const EYE = 1.73;
export const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
export const dummy = new THREE.Object3D();
// What the modules may ask of the running game. game.js fills it.
export const E = {};
export const chunks = new Map();
export const removed = new Map();
export const claimed = new Set();
export const layouts = new Map();
export const visited = new Set();
export const discovered = new Set();
export const dust = [];
export const collapseQueue = [];
export const rings = [];
// The player always starts, returns and is sent back to the embassy hall. The transmitter mission stays on the plaza.
export const spawn = embassySpawn(CELL);
export const plaza = { x: 19.7, z: 16.4 };
export const player = { ...spawn, vy: 0, grounded: true };
export const keys = new Set();
export const touch = { x: 0, z: 0 };
export const rand = (seed) => {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export function hash(x, z, s = state.worldSeed) {
  let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(z, 0x85ebca6b) ^ s;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}
export function pick(r, a) {
  return a[Math.floor(r() * a.length)];
}
export function range(r, a, b) {
  return a + (b - a) * r();
}
export function coord(v) {
  return Math.floor((v + HALF) / CELL);
}
export function chunkKey(x, z) {
  return x + ',' + z;
}
export function notify(message) {
  if (state.hud) state.hud.note(message);
  else $('notice').textContent = message;
}
