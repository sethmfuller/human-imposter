// Parks: trees, shrubs, ponds, playgrounds and what goes on there.
import { buildHill } from './quarter.js';
import { E, LOT, hash, pick, rand, range } from '../core/basics.js';
import { aabb, box, collider, part, shape, sign } from './parts.js';
import { bench, bin, lamp, outdoorSpot, planter } from './street.js';

export function tree(ch, x, z, s = 1, type = 'broad') {
  const r = ch.r,
    colors =
      type === 'autumn'
        ? [0xc98f3c, 0xd6a648, 0xb0722f, 0xb9652f]
        : type === 'maple'
          ? [0x8c1f3c, 0xa62a48, 0x74203a, 0xb8405c]
          : [0x587a3c, 0x6c8f46, 0x7f9f50, 0x648741, 0x4c6e37],
    y = 0.18;
  let p = part(ch, 'Tree', x, y + 1.6 * s, z, 0.52 * s, 3.2 * s, 0.52 * s, 0x75523d, { kind: 'tree' });
  p.bounds = aabb(x, y + 2.5 * s + (ch.up || 0), z, 3.8 * s, 5 * s, 3.8 * s);
  shape(ch, x, y + 1.55 * s, z, 0.4 * s, 3.1 * s, 0.4 * s, 0x6d5846, 'trunk', 'bark', p, 0.025, 0, 0.05);
  if (type === 'pine') {
    for (let i = 0; i < 4; i++)
      shape(
        ch,
        x,
        y + (1.8 + i * 0.9) * s,
        z,
        (3.9 - i * 0.72) * s,
        2.3 * s,
        (3.9 - i * 0.72) * s,
        pick(r, [0x3d5f3c, 0x4a6e42, 0x365537]),
        'cone',
        'leaf',
        p,
        0,
        i * 0.31,
      );
    return;
  }
  for (let n = 0; n < 3; n++) {
    let a = n * 2.1 + range(r, -0.3, 0.3);
    shape(
      ch,
      x + Math.cos(a) * 0.47 * s,
      y + 2.75 * s,
      z + Math.sin(a) * 0.47 * s,
      0.21 * s,
      1.65 * s,
      0.21 * s,
      0x6d5846,
      'trunk',
      'bark',
      p,
      Math.sin(a) * 0.55,
      0,
      -Math.cos(a) * 0.55,
    );
  }
  const leafCount = ch.detail ? 15 : 5;
  for (let i = 0; i < leafCount; i++) {
    let a = i * 2.4,
      d = i === 0 ? 0 : range(r, 0.28, 1.45) * s;
    let size = range(r, 1.7, 2.8) * s;
    shape(
      ch,
      x + Math.cos(a) * d,
      y + (i === 0 ? 4.3 : range(r, 2.9, 4.35)) * s,
      z + Math.sin(a) * d,
      size,
      size * range(r, 0.85, 1.18),
      size,
      pick(r, colors),
      ch.detail ? 'leaf' : 'sphere',
      'leaf',
      p,
      range(r, -0.35, 0.35),
      r() * 6.28,
    );
  }
}
export function shrub(ch, x, z, s = 1) {
  let r = ch.r;
  for (let i = 0; i < 3; i++)
    shape(
      ch,
      x + range(r, -0.3, 0.3) * s,
      0.22 + range(r, 0.35, 0.7) * s,
      z + range(r, -0.3, 0.3) * s,
      1.35 * s,
      1.1 * s,
      1.3 * s,
      pick(r, [0x5f843f, 0x78994c, 0x4f7539]),
      'sphere',
      'leaf',
    );
}
function parkLife(ch, l) {
  const { x, z } = l,
    q = rand(hash(l.ix, l.iz, 777)),
    S = (dx, dz, yaw, act, o = {}) =>
      ch.spots.push({ ...outdoorSpot(x + dx, z + dz, yaw, act, 0, 0, null, o), y: o.y ?? 0.23 });
  for (const [a, b] of [
    [-9.5, 8.4],
    [-7.8, 8.7],
    [-8.7, 10.4],
  ])
    S(a, b, Math.atan2(-8.7 - a, 9.2 - b), 'chat');
  for (let i = 0; i < 4; i++) {
    S(7.2 + i * 1.7, 12.6, 0, 'yoga');
    box(
      ch,
      x + 7.2 + i * 1.7,
      0.24,
      z + 12.6,
      0.66,
      0.02,
      1.8,
      pick(q, [0x7a5aa0, 0x3a8a8a, 0xc0607a]),
      null,
      'rubber',
    );
  }
  S(9.8, 15.3, Math.PI, 'yoga', { staff: true, role: 'Yoga instructor' });
  S(-3.2, -9, 1.6, 'guitar', { staff: true, role: 'Busker', y: 0.19 });
  S(-1.2, -9.6, -1.6, 'watchStand', { y: 0.19 });
  S(-1.2, -8.2, -1.8, 'watchStand', { y: 0.19 });
  for (const [a, b, w] of [
    [2.8, 7.2, 2.6],
    [-6.9, 2.2, 1.9],
    [6.9, -2.6, -1.6],
  ])
    S(a, b, w, 'photo', { y: 0.19 });
  // Playground
  {
    const px = x - 12.4,
      pz = z - 10.2;
    let p = part(ch, 'Slide', px, 1.1, pz, 1.2, 2.0, 3.6, 0xd9402c, { kind: 'prop' });
    shape(ch, px, 1.05, pz + 0.6, 0.8, 0.07, 2.8, 0xe0a82c, 'box', 'plain', p, 0.62);
    for (const k of [-0.42, 0.42])
      shape(ch, px + k, 1.15, pz + 0.6, 0.06, 0.24, 2.8, 0xd9402c, 'box', 'plain', p, 0.62);
    box(ch, px, 1.78, pz - 0.95, 1, 0.08, 0.9, 0x2f6a9c, p, 'plain');
    for (const a of [-0.45, 0.45])
      for (const b of [-1.35, -0.55]) box(ch, px + a, 1.1, pz + b, 0.07, 1.9, 0.07, 0x2f6a9c, p, 'metal');
    for (let i = 0; i < 5; i++) box(ch, px, 0.42 + i * 0.3, pz - 1.42, 0.8, 0.05, 0.06, 0xe0a82c, p, 'metal');
    p = part(ch, 'Swings', px + 3.8, 1.2, pz - 0.6, 0.3, 2.2, 0.3, 0x2f6a9c, { kind: 'prop', solid: false });
    box(ch, px + 3.8, 2.35, pz - 0.6, 3, 0.08, 0.08, 0x2f6a9c, p, 'metal');
    for (const k of [-1.5, 1.5])
      for (const a of [-0.35, 0.35])
        shape(ch, px + 3.8 + k, 1.25, pz - 0.6 + a * 0.6, 0.07, 2.3, 0.07, 0x2f6a9c, 'box', 'metal', p, -a * 0.45);
    for (const k of [-0.7, 0.7]) {
      for (const c of [-0.2, 0.2]) box(ch, px + 3.8 + k + c, 1.5, pz - 0.6, 0.015, 1.65, 0.015, 0x8c9194, p, 'metal');
      box(ch, px + 3.8 + k, 0.68, pz - 0.6, 0.46, 0.04, 0.2, 0x1d2022, p, 'rubber');
      ch.spots.push({ ...outdoorSpot(px + 3.8 + k, pz - 0.6, 0, 'swing', 0.7, 0.9, p, { kid: true }), y: 0.2 });
    }
    S(-11, -7.4, 2.4, 'play2', { kid: true });
    S(-14.4, -8.6, 0.8, 'play2', { kid: true });
    S(-9.8, -6.6, 3.4, 'watchStand');
  }
  // Picnic tables
  for (const [a, b] of [
    [12.8, -9.5],
    [8.9, -11.8],
  ]) {
    const px = x + a,
      pz = z + b,
      p = part(ch, 'Picnic table', px, 0.6, pz, 1.9, 0.8, 1.7, 0x9b7550, { kind: 'prop' });
    box(ch, px, 0.96, pz, 1.9, 0.07, 0.8, 0xa9825a, p, 'wood');
    for (const k of [-1, 1]) {
      box(ch, px, 0.66, pz + k * 0.68, 1.9, 0.06, 0.3, 0xa9825a, p, 'wood');
      box(ch, px + k * 0.7, 0.58, pz, 0.08, 0.7, 1.4, 0x6b4a32, p, 'wood');
      for (const s of [-0.45, 0.45])
        ch.spots.push({ ...outdoorSpot(px + s, pz + k * 0.68, k < 0 ? 0 : Math.PI, 'eat', 0.5, -0.7, p), y: 0.19 });
    }
    for (let i = 0; i < 3; i++)
      shape(
        ch,
        px - 0.5 + i * 0.5,
        1.03,
        pz,
        0.2,
        0.07,
        0.2,
        pick(q, [0xf6f4ee, 0xd8432e, 0xe9b83a]),
        'cyl',
        'plain',
        p,
      );
  }
}
export function park(ch, l) {
  let { x, z } = l,
    r = ch.r;
  if (l.hill) {
    buildHill(E, ch, l);
    return;
  }
  shape(ch, x, 0.157, z, LOT - 0.6, 1, LOT - 0.6, 0x8fa562, 'tile', 'grass');
  box(ch, x, 0.165, z, 8, 0.06, LOT - 0.8, 0xe2d1b4, null, 'pave');
  box(ch, x, 0.167, z, LOT - 0.8, 0.06, 8, 0xdbceb0, null, 'pave');
  for (let a of [-1, 1])
    for (let b of [-1, 1]) {
      let tx = x + a * 12.6,
        tz = z + b * 12.6;
      box(ch, tx, 0.18, tz, 13.8, 0.1, 13.8, 0x86a05a, null, 'grass');
      if (ch.detail) {
        tree(ch, tx + a * 2, tz + b * 2, 1.32, 'broad');
        tree(ch, tx - a * 2.6, tz - b * 2.9, 0.94, r() < 0.36 ? 'autumn' : 'broad');
        for (let i = 0; i < 6; i++) shrub(ch, tx - 4.5 + i * 1.8, tz + b * 5.4, 1.0);
        bench(ch, tx, z + b * 5.4, b === 1 ? 0 : Math.PI);
        bin(ch, tx + 4.5, z + b * 5.4);
        planter(ch, tx, tz - b * 4.9, 5.2, 1.2, 0, true);
      } else tree(ch, tx, tz, 1.15, 'broad');
    }
  // Landmark varieties: circular stepped fountain, a sculpture garden, or a clock tower.
  if (ch.detail) {
    if ((l.ix === 0 && l.iz === 0) || hash(l.ix, l.iz) % 3 === 0) {
      let p = part(ch, 'Stone fountain', x, 1.6, z, 11.1, 3.2, 11.1, 0xbcc9c4, { solid: false, kind: 'landmark' });
      p.collider = collider(ch, x, 0.55, z, 9.8, 1.1, 9.8, p);
      shape(ch, x, 0.28, z, 12, 0.24, 12, 0xa99f8c, 'cyl', 'concrete', p);
      shape(ch, x, 0.53, z, 10.8, 0.52, 10.8, 0xd6ccb7, 'cyl', 'concrete', p);
      shape(ch, x, 0.83, z, 10.1, 0.1, 10.1, 0x69c2cb, 'cyl', 'water', p);
      shape(ch, x, 1.28, z, 1.95, 1, 1.95, 0xbdbeb0, 'cyl', 'concrete', p);
      shape(ch, x, 2.1, z, 0.69, 1.9, 0.69, 0xc5bdac, 'cyl', 'concrete', p);
      shape(ch, x, 3.01, z, 3.75, 0.39, 3.75, 0xd5d0bd, 'cyl', 'concrete', p);
      shape(ch, x, 3.25, z, 3.4, 0.055, 3.4, 0x83d2d4, 'cyl', 'water', p);
      shape(ch, x, 3.49, z, 0.32, 0.58, 0.32, 0xe6e1cd, 'cyl', 'concrete', p);
      for (let i = 0; i < 16; i++) {
        let a = (i * Math.PI) / 8;
        shape(
          ch,
          x + Math.cos(a) * 1.78,
          2.13,
          z + Math.sin(a) * 1.78,
          0.056,
          1.72,
          0.056,
          0x9de7e8,
          'cyl',
          'water',
          p,
          Math.sin(a) * 0.25,
          0,
          Math.cos(a) * 0.25,
        );
      }
    } else if (hash(l.ix, l.iz) % 3 === 1) {
      let p = part(ch, 'Modern sculpture', x, 2.9, z, 5, 5.4, 4, 0xc59c63, { kind: 'landmark' });
      shape(ch, x, 0.25, z, 6, 0.4, 6, 0xcac5b4, 'cyl', 'concrete', p);
      for (let i = 0; i < 4; i++)
        shape(
          ch,
          x + Math.sin(i * 1.6) * 0.8,
          1.1 + i * 1.05,
          z,
          2.9,
          0.65,
          2.3,
          0xb99660,
          'box',
          'metal',
          p,
          0.12,
          i * 0.7,
          0.28,
        );
    } else {
      let p = part(ch, 'Clock tower', x, 4.8, z, 3.8, 9.6, 3.8, 0xc3aa86, { kind: 'landmark' });
      box(ch, x, 4.5, z, 3.4, 8.6, 3.4, 0xb5a086, p, 'brick');
      shape(ch, x, 9.3, z, 4.7, 2.2, 4.7, 0x678080, 'roof', 'roof', p);
      for (let s of [-1, 1]) {
        shape(ch, x, 7.1, z + s * 1.75, 1.65, 0.1, 1.65, 0xe5d8b9, 'cyl', 'plain', p, Math.PI / 2);
        box(ch, x, 7.45, z + s * 1.81, 0.055, 0.69, 0.055, 0x4b5756, p, 'metal');
        box(ch, x + 0.22, 7.1, z + s * 1.81, 0.45, 0.05, 0.06, 0x4b5756, p, 'metal');
      }
    }
    parkLife(ch, l);
    sign(ch, l.landmark.toUpperCase(), x - 5, 0.98, z + 19, 6.3, 0.71, '#345a56', '#f4e6cf');
    box(ch, x - 7.9, 0.55, z + 19.1, 0.19, 1.1, 0.19, 0x4f6c62, null, 'metal');
    box(ch, x - 2.1, 0.55, z + 19.1, 0.19, 1.1, 0.19, 0x4f6c62, null, 'metal');
    for (let s of [-1, 1]) {
      lamp(ch, x + s * 19, z + 4, s > 0 ? Math.PI : 0);
      lamp(ch, x + 4, z + s * 19, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    if (l.ix === 0 && l.iz === 0) {
      for (let s of [-1, 1]) {
        planter(ch, x + s * 6.4, z + 18.8, 4.3, 1.25, 0, true);
        planter(ch, x + s * 6.4, z - 18.8, 4.3, 1.25, 0, true);
      }
    }
  } else shape(ch, x, 0.42, z, 9.8, 0.72, 9.8, 0x83c3c7, 'cyl', 'water');
}
