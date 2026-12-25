// Dust, rings and flying pieces, frame by frame.
import { scene } from '../core/stage.js';
import { dust, rings } from '../core/basics.js';
import { collapseUpdate } from '../world/parts.js';

export function updateEffects(dt) {
  collapseUpdate(dt);
  for (let i = dust.length - 1; i >= 0; i--) {
    let p = dust[i];
    p.age += dt;
    if (p.age > p.life) {
      scene.remove(p.m);
      p.m.material.dispose();
      dust.splice(i, 1);
      continue;
    }
    p.m.position.addScaledVector(p.v, dt);
    p.m.scale.setScalar(p.size * (1 + p.age * 1.3));
    p.m.material.opacity = 0.66 * (1 - p.age / p.life);
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    let p = rings[i];
    p.age += dt;
    p.m.scale.setScalar(0.5 + p.age * 12);
    p.m.material.opacity = Math.max(0, 0.82 - p.age * 1.28);
    if (p.age > 0.7) {
      scene.remove(p.m);
      p.m.geometry.dispose();
      p.m.material.dispose();
      rings.splice(i, 1);
    }
  }
}
