import { DRESS } from '../dist/people/life.js';
import { KITS, kitOf, casual, PRINTS, EXTRAS, FRAGMENT } from '../dist/people/wardrobe.js';
import { masonry } from '../dist/buildings/masonry.js';
import { casts, sortCasters, limitShadow, Gate } from '../dist/render/swift.js';
import * as THREE from '../dist/vendor/three/three.module.min.js';
import { paneHit, gapAt } from '../dist/buildings/glass.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Cover, OFFENCES, shuffled, Infiltration } from '../dist/story/infiltration.js';
import { CUSTOMS, MISSIONS, missionAt, resume, bookmark, alienName, LINES } from '../dist/people/culture.js';
import { Campaign, PLANS, CROWDED } from '../dist/invasion/campaign.js';
import {
  PLACES as FRONTS,
  guards,
  armour,
  chance,
  assault,
  standing,
  repel,
  wave,
  placeOf,
} from '../dist/invasion/war.js';
import { Rule, DECREES, STYLES, rebels, TRUE, FALSE, RULED } from '../dist/invasion/reign.js';
import { CAMPS, POINTS, campAt, zone } from '../dist/buildings/base.js';
import { turned, USES, ITEMS, assignUse } from '../dist/buildings/purposes.js';
import { Supply, MAX_CHARGES, Arsenal, MAX_ROUNDS, MAX_ROCKETS, MAX_SHELLS } from '../dist/player/weapons.js';
import { GOODS, buy } from '../dist/player/store.js';
import { Wallet } from '../dist/player/heist.js';
import { Health, MAX_HEALTH, REST, impact, aimChance, route } from '../dist/people/pursuit.js';
import { Gait, bend } from '../dist/people/legs.js';
import { aroundCar, toCar } from '../dist/people/nav.js';
import { Schedule, order, directions, follow, kerbs } from '../dist/people/crew.js';
import { reach, inBed, overSide, REACH, SLOW, atDoors, intoHold } from '../dist/vehicles/ride.js';
import { VEHICLES, buildVehicle } from '../dist/vehicles/models.js';
import { pedal, steer, lap, legs, LAP, TOP, SPRINT, CRANK } from '../dist/vehicles/bike.js';
import { steaming, pressure, shed } from '../dist/world/air.js';
import { flocks, startle, steer as veer, pigeonGeometry } from '../dist/world/pigeons.js';
import { mist, glow } from '../dist/render/haze.js';
import { NEON, strokes, design, burning, hang } from '../dist/buildings/neon.js';
import { THEMES, theme, lines, panel } from '../dist/buildings/rooms.js';
import { pane as tankPane } from '../dist/buildings/aquarium.js';
import { puff, tiny } from '../dist/buildings/upholstery.js';
import { tongue } from '../dist/buildings/hearth.js';
import { HOMES as LIVED, HOME_ITEMS, wallsOf, covers } from '../dist/buildings/homes.js';
import { treat, REST_AID, CLINIC_ITEMS } from '../dist/buildings/clinic.js';
import { CIVIC_ITEMS, classrooms } from '../dist/buildings/civic.js';
import { HOTEL_ITEMS, chambers } from '../dist/buildings/hotel.js';
import { OFFICE_ITEMS, working } from '../dist/buildings/offices.js';
import { FILMS, show, shown, beat } from '../dist/buildings/film.js';
import { PICTURES, hue, which, crop } from '../dist/buildings/art.js';
import { RELICS, spine, reading, MUSEUM_ITEMS } from '../dist/buildings/museum.js';
import { cabin, panels, SEAT } from '../dist/vehicles/coach.js';
import { panes, paneOf, wheels, wheelAt, lean, limp } from '../dist/vehicles/bodywork.js';
import { beside } from '../dist/vehicles/ride.js';
import { work } from '../dist/player/heist.js';
import { sway } from '../dist/player/weapons.js';
import { contact, closing, ease, lanePose, CRASH } from '../dist/vehicles/physics.js';
import { BLOCK, buildEmbassy, embassyLayout, embassySpawn } from '../dist/buildings/embassy.js';
import {
  onGrounds,
  gatePost,
  around,
  inEstate,
  street,
  heightAt,
  hitGround,
  DRIVE,
  HEART,
  HILL,
  AREA,
  EDGE,
} from '../dist/world/estate.js';
import {
  valleyOf,
  valleyRow,
  subwayLine,
  stationBlock,
  roadV,
  roadTurn,
  roadY,
  bridge,
  groundAt,
  solidAt,
  walled,
  seeThrough,
  street as anyStreet,
  trainAt,
  trainNear,
  SPACING,
  PLATFORM,
  hitGround as groundHit,
} from '../dist/world/ground.js';
import { estateLayout, buildGrounds } from '../dist/world/scenery.js';
import { GLOAT, SPEECHES, moment, lasts, assembling, GATHER, START, LATEST } from '../dist/people/address.js';
import { lay, loud, SONGS, BLEND, REST as SILENCE } from '../dist/audio/music.js';
import { review, keep, MAX } from '../dist/ui/photo.js';
import { OUTFITS, excused, Disguise, gossip, MAX_PAPERS } from '../dist/player/disguise.js';
import { rounds } from '../dist/player/hide.js';
import { patches, minus, CELL as SQUARE } from '../dist/world/grass.js';
import { SURFACES, EXTRA, files } from '../dist/render/scans.js';
import { smooth } from '../dist/vehicles/models.js';
import { existsSync } from 'node:fs';
import { Army, chances, raid } from '../dist/invasion/capture.js';
import { TEAMS, CAP, LIFTED, missing, clearOf, teamOf } from '../dist/invasion/teams.js';
import { ground, middle, apart } from '../dist/invasion/command.js';
import { PRISON, DESK, ROOM, berth, forbidden, prisonLayout, buildPrison } from '../dist/buildings/prison.js';
import { LESSONS, pick as lesson, ease as start, Lessons, SHOWN } from '../dist/story/lessons.js';
import { fits, sites, climbTo, thud, buildEscape } from '../dist/player/climb.js';
import { pour, punctual, due, WAGES, LINE, ZONE, LATE as OVERDUE } from '../dist/player/jobs.js';
import {
  PODIUM,
  AUDIENCE,
  HALL,
  ROOMS,
  MAYOR_SPOTS,
  hallLayout,
  buildHall,
  levelAt,
  isPrivate,
  inSession,
  handsAt,
} from '../dist/buildings/cityhall.js';

const run = (c, s, ...a) => {
  let r = null;
  for (let t = 0; t < s; t += 0.1) r = c.tick(0.1, ...a) || r;
  return r;
};
test('offences only count when somebody is watching', () => {
  const c = new Cover();
  run(c, 20, 0, ['run']);
  assert.equal(c.value, 0);
  run(c, 3, 2, ['run']);
  assert.ok(c.value > 10);
});
test('running in plain sight takes several seconds to expose you', () => {
  const c = new Cover();
  run(c, 4, 1, ['run']);
  assert.equal(c.exposed, false);
  run(c, 20, 1, ['run']);
  assert.equal(c.exposed, true);
});
test('suspicion fades, and mimicry speeds it up', () => {
  const a = new Cover(50),
    b = new Cover(50);
  run(a, 5, 1);
  run(b, 5, 1, [], true);
  assert.ok(a.value < 50);
  assert.ok(b.value < a.value - 20);
});
test('hiding ends a chase, being seen restarts the countdown', () => {
  const c = new Cover();
  c.add(100);
  assert.ok(c.exposed);
  assert.equal(run(c, 6, 0), null);
  run(c, 0.2, 1);
  assert.equal(run(c, 6, 0), null);
  assert.equal(run(c, 3, 0), 'escaped');
  assert.equal(c.exposed, false);
  assert.equal(c.value, 45);
});
test('one-off offences need a witness', () => {
  const c = new Cover();
  c.hit('destroy', 0);
  assert.equal(c.value, 0);
  c.hit('destroy', 1);
  assert.equal(c.value, OFFENCES.destroy.hit);
});
test('suspicion stays within 0 and 100', () => {
  const c = new Cover();
  c.add(-50);
  assert.equal(c.value, 0);
  c.add(900);
  assert.equal(c.value, 100);
});
test('customs are complete and unique', () => {
  assert.equal(new Set(CUSTOMS.map((c) => c.id)).size, CUSTOMS.length);
  for (const c of CUSTOMS) {
    assert.ok(c.hint && c.note && c.ask);
    assert.equal(new Set(c.options).size, 3);
  }
});
test('shuffling keeps every answer', () => assert.deepEqual(shuffled(['a', 'b', 'c']).sort(), ['a', 'b', 'c']));
test('every mission can be finished', () => {
  const placed = new Set();
  for (let x = -20; x < 20; x++)
    for (let z = -20; z < 20; z++)
      for (const kind of ['loft', 'glass', 'garden', 'industrial', 'color', 'stone'])
        for (let i = 0; i < 2; i++) {
          const b = {};
          assignUse(b, i, x, z, kind, (a, c, s = 1) => (Math.imul(a, 73856093) ^ Math.imul(c, 19349663) ^ s) >>> 0);
          placed.add(b.use);
        }
  for (let i = 0; i < MISSIONS.length + 48; i++) {
    const m = missionAt(i);
    assert.ok(m.title && m.brief, 'mission ' + i);
    if (m.kind === 'intel') {
      assert.ok(USES[m.use], m.use);
      assert.ok(placed.has(m.use), m.use + ' is never built');
    } else if (m.kind === 'ride') assert.ok(m.n > 0);
    else if (m.kind === 'errand')
      assert.ok(m.steps.length > 1 && m.steps.every((s) => s.goal && s.line && s.at && (s.search || s.hint)));
    else if (m.kind !== 'choice') assert.ok(m.n > 0);
  }
  assert.ok(placed.has('weapons'));
});
test('assignments are repeatable', () => assert.deepEqual(missionAt(40), missionAt(40)));
test('residents have alien names and something to say', () => {
  assert.match(alienName(), /^\w+ \w+$/);
  for (const k in LINES) assert.ok(LINES[k].length && LINES[k].every(Boolean), k);
});

// The embassy, built with a stand-in for the engine that only records parts and colliders.
function embassy() {
  const l = embassyLayout(54, { name: 'Market Quarter' }),
    ch = {
      key: BLOCK.key,
      detail: true,
      l,
      parts: [],
      colliders: [],
      floors: [],
      buildings: [],
      up: 0,
      r: () => 0.5,
      ns: '',
      nsCount: 0,
    },
    none = () => {};
  const box = (x, y, z, w, h, d) => ({
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: y + ch.up - h / 2,
      maxY: y + ch.up + h / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    }),
    collider = (ch, ...a) => ch.colliders.push(box(...a));
  const part = (ch, name, x, y, z, w, h, d, c, o = {}) => {
    const p = {
      id: ch.key + ':' + (ch.ns ? ch.ns + ch.nsCount++ : ch.parts.length),
      name,
      kind: o.kind,
      solid: o.solid !== false,
      entries: [],
      ...box(x, y, z, w, h, d),
    };
    if (p.solid) ch.colliders.push(p);
    ch.parts.push(p);
    o.b?.parts.push(p);
    return p;
  };
  const entry = (p) => {
      const e = { matrix: new THREE.Matrix4() };
      p?.entries.push(e);
      return e;
    },
    prop = (ch) => part(ch, 'Prop', 0, -9, 0, 0, 0, 0);
  const E = {
    geo: {},
    bollard: prop,
    part,
    collider,
    box: (ch, x, y, z, w, h, d, c, p) => entry(p),
    shape: (ch, x, y, z, a, b, c, col, geo, mat, p) => entry(p),
    floor: none,
    sign: none,
    addLight: none,
    hangDoor: none,
    place: none,
    tree: prop,
    lamp: prop,
    traffic: prop,
    car: prop,
    rand: () => () => 0.5,
  };
  buildEmbassy(E, ch, l);
  ch.E = E;
  return ch;
}
test('every embassy piece has its own name, so saved damage survives changes to the building', () => {
  const c = embassy(),
    ids = c.parts.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((i) => i.startsWith(BLOCK.key + ':embassy/')));
});
test('the player starts inside the embassy with room to stand', () => {
  const c = embassy(),
    s = embassySpawn(54),
    b = c.buildings[0];
  assert.ok(Math.abs(s.x - b.x) < b.w / 2 && Math.abs(s.z - b.z) < b.d / 2);
  assert.deepEqual(
    c.colliders.filter(
      (q) =>
        s.x + 0.6 > q.minX &&
        s.x - 0.6 < q.maxX &&
        s.z + 0.6 > q.minZ &&
        s.z - 0.6 < q.maxZ &&
        q.minY < s.y + 1.8 &&
        q.maxY > s.y + 0.1,
    ),
    [],
  );
});
test('embassy furniture does not overlap walls or other furniture', () => {
  const s = embassy().buildings[0].parts.filter((p) => p.solid),
    e = 0.02;
  for (const [i, a] of s.entries())
    for (const b of s.slice(i + 1))
      if ([a, b].some((p) => p.id.match(/embassy\/(hall|office|quarters|bath|briefing|lounge|operations)\./)))
        assert.ok(
          a.maxX <= b.minX + e ||
            b.maxX <= a.minX + e ||
            a.maxZ <= b.minZ + e ||
            b.maxZ <= a.minZ + e ||
            a.maxY <= b.minY + e ||
            b.maxY <= a.minY + e,
          a.id + ' overlaps ' + b.id,
        );
});

test('charges run out and only a refill brings them back', () => {
  const s = new Supply();
  for (let i = 0; i < MAX_CHARGES; i++) assert.ok(s.take());
  assert.equal(s.take(), false);
  assert.equal(s.left, 0);
  assert.equal(s.refill(), MAX_CHARGES);
  assert.ok(s.full);
});
test('saved charges are restored, and saves without them start full', () => {
  assert.equal(new Supply(2).left, 2);
  assert.equal(new Supply(0).left, 0);
  for (const bad of [undefined, null, NaN, '3', 99]) assert.equal(new Supply(bad).left, MAX_CHARGES);
  assert.equal(new Supply(-4).left, 0);
});
test('the embassy has a charge crate to restock from', () =>
  assert.equal(embassy().supply?.id, BLOCK.key + ':embassy/operations.charges#0'));
test('wardens reach the gate from anywhere without crossing the embassy grounds', () => {
  const cx = HEART.ix * 54,
    cz = HEART.iz * 54;
  for (let a = 0; a < 6.28; a += 0.2)
    for (const r of [262, 300]) {
      let x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r,
        n = 0;
      const [gx, gz] = gatePost(54, 0);
      assert.ok(!onGrounds(gx, gz, 54, 0.4));
      while (Math.hypot(gx - x, gz - z) > 0.6) {
        const [tx, tz] = around(x, z, gx, gz),
          d = Math.hypot(tx - x, tz - z);
        x += ((tx - x) / d) * 0.5;
        z += ((tz - z) / d) * 0.5;
        assert.ok(!onGrounds(x, z, 54, 0.4), 'crossed at ' + x + ',' + z);
        assert.ok(n++ < 4000, 'never arrived from angle ' + a);
      }
    }
});
test('the embassy stands on a hill outside the city, and the city stays flat', () => {
  const s = embassySpawn(54);
  assert.ok(s.z > 300 && s.y >= HILL);
  assert.ok(Math.abs(heightAt(s.x, s.z) - HILL) < 0.5);
  for (let x = -600; x < 600; x += 23)
    for (let z = -600; z < 900; z += 23) if (!onGrounds(x, z, 54, 4)) assert.equal(heightAt(x, z), 0, x + ',' + z);
});
test('the driveway runs from the street to the hilltop without a step or a steep part', () => {
  const cx = HEART.ix * 54,
    cz = HEART.iz * 54;
  assert.ok(DRIVE[0].h < 0.3 && Math.abs(DRIVE.at(-1).h - HILL) < 0.1);
  for (const [i, q] of DRIVE.entries()) {
    if (i) {
      const p = DRIVE[i - 1];
      assert.ok(Math.abs(q.h - p.h) / Math.hypot(q.x - p.x, q.z - p.z) < 0.2);
    }
    assert.ok(
      q.z <= -EDGE || heightAt(cx + q.x, cz + q.z) <= q.h + 0.05,
      'ground covers the driveway at ' + q.x + ',' + q.z,
    );
  }
});
test('streets stop at the wall of the embassy grounds and go on outside it', () => {
  for (let i = AREA.x0; i <= AREA.x1; i++)
    for (let line = AREA.z0; line < AREA.z1; line++) assert.ok(!street('x', line, i));
  assert.ok(
    street('x', AREA.z0 - 1, 0) &&
      street('x', AREA.z1, 0) &&
      street('z', AREA.x1, HEART.iz) &&
      street('z', 0, AREA.z0 - 1) &&
      !street('z', 0, AREA.z0),
  );
});
test('police cars go round the embassy grounds, never through them', () => {
  const C = 54,
    mid = (v) => (Math.round(v / C - 0.5) + 0.5) * C;
  let q = 11;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 200; i++) {
    const side = () => {
      for (;;) {
        const x = r() * 700 - 350,
          z = HEART.iz * C + r() * 700 - 350;
        if (!inEstate(Math.round(x / C), Math.round(z / C))) return [x, z];
      }
    };
    let [x, z] = side(),
      n = 0;
    const [bx, bz] = side();
    if (inEstate(Math.round(mid(x) / C), Math.round(z / C)) || onGrounds(mid(x), z, C, 4)) continue;
    x = mid(x);
    for (;;) {
      const [wx, wz] = around(x, z, bx, bz),
        R = route(x, z, wx, wz, C, street),
        line = (R.line + 0.5) * C,
        s = R.axis === 'z' ? z : x,
        d = R.to - s;
      if (R.last && wx === bx && wz === bz && Math.abs(d) < 1) break;
      const m = Math.min(1, Math.abs(d)) * Math.sign(d);
      if (R.axis === 'z') {
        z += m;
        x += Math.max(-1, Math.min(1, line - x));
      } else {
        x += m;
        z += Math.max(-1, Math.min(1, line - z));
      }
      assert.ok(!onGrounds(x, z, C, 1), 'on the grounds at ' + x + ',' + z);
      assert.ok(n++ < 4000, 'lost from run ' + i);
    }
  }
});
test('a shot from the hill hits the ground where the ground is', () => {
  const cx = HEART.ix * 54,
    cz = HEART.iz * 54,
    o = { x: cx, y: 40, z: cz - 60 },
    t = hitGround(o, { x: 0, y: -1, z: 0 }, 100);
  assert.ok(Math.abs(40 - t - heightAt(o.x, o.z)) < 0.05);
  assert.equal(hitGround(o, { x: 0, y: 1, z: 0 }, 100), null);
  assert.ok(Math.abs(hitGround({ x: 0, y: 2, z: 0 }, { x: 0, y: -1, z: 0 }, 50) - 1.965) < 1e-6);
});
test('every piece of the grounds has its own name', () => {
  const E = { ...embassy().E, geo: {} };
  for (let ix = AREA.x0; ix <= AREA.x1; ix++)
    for (let iz = AREA.z0; iz <= AREA.z1; iz++) {
      const ch = {
        key: ix + ',' + iz,
        parts: [],
        colliders: [],
        floors: [],
        buildings: [],
        up: 0,
        r: () => 0.5,
        ns: '',
        nsCount: 0,
      };
      buildGrounds(E, ch, estateLayout(ix, iz));
      const ids = ch.parts.map((p) => p.id);
      assert.equal(new Set(ids).size, ids.length, ch.key);
      assert.ok(ids.every((i) => i.startsWith(ch.key + ':estate/')));
    }
});
const glassEntry = (x, y, z, yaw, w, h, geometry = 'box') => ({
  matrix: new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    new THREE.Vector3(w, h, geometry === 'pane' ? 1 : 0.03),
  ),
  batch: { geometry },
});
const slabTest = (b, o, d, limit) => {
  let a = 0,
    z = limit;
  for (const k of ['x', 'y', 'z']) {
    const K = k.toUpperCase();
    if (Math.abs(d[k]) < 1e-6) {
      if (o[k] < b['min' + K] || o[k] > b['max' + K]) return null;
      continue;
    }
    const p = (b['min' + K] - o[k]) / d[k],
      q = (b['max' + K] - o[k]) / d[k];
    a = Math.max(a, Math.min(p, q));
    z = Math.min(z, Math.max(p, q));
    if (a > z) return null;
  }
  return a;
};
test('a bullet meets a pane only where the glass really is, whichever way it faces', () => {
  const o = new THREE.Vector3(0, 1.5, 0),
    d = new THREE.Vector3(0, 0, -1),
    at = (e, limit = 50) => paneHit(e, slabTest, o, d, limit);
  for (const g of ['box', 'pane']) {
    assert.ok(Math.abs(at(glassEntry(0, 1.5, -5, 0, 2, 2, g)) - 5) < 0.05);
    assert.equal(at(glassEntry(1.2, 1.5, -5, 0, 2, 2, g)), null);
    assert.equal(at(glassEntry(0, 1.5, -5, 0, 2, 2, g), 4), null);
    assert.equal(at(glassEntry(0.5, 1.5, -5, Math.PI / 2, 2, 2, g)), null);
  }
  const t = at(glassEntry(0, 1.5, -5, Math.PI / 4, 2, 2));
  assert.ok(t > 4.9 && t < 5.1);
});
test('only a broken window that is big enough lets the player through', () => {
  const gap = (w, h, x = 0, broken = true, yaw = 0) => {
    const e = glassEntry(0, 2, 0, yaw, w, h);
    e.broken = broken;
    return gapAt({ window: true, broken: broken ? 1 : 0, entries: [e] }, yaw ? 0 : x, yaw ? x : 0, 0.32, 1.73);
  };
  assert.ok(Math.abs(gap(2, 2.6).sill - 0.7) < 0.01);
  assert.ok(gap(2, 2.6, 0.6));
  assert.ok(gap(2, 2.6, 0.6, true, Math.PI / 2));
  assert.equal(gap(2, 2.6, 0.9), null);
  assert.equal(gap(2, 2.6, 0, false), null);
  assert.equal(gap(2, 1.5), null);
  assert.equal(gap(0.6, 2.6), null);
});
test('being caught costs the money on the player, never the money in the safe', () => {
  const w = new Wallet();
  w.earn(3000);
  assert.equal(w.deposit(), 3000);
  w.earn(500);
  assert.equal(w.lose(), 500);
  assert.deepEqual([w.cash, w.safe], [0, 3000]);
  assert.equal(w.lose(), 0);
  assert.equal(w.deposit(), 0);
  assert.equal(w.safe, 3000);
});
test('damaged money saves start empty', () => {
  for (const bad of [undefined, null, {}, { cash: '9', safe: NaN }, { cash: -5, safe: 1.5 }]) {
    const w = new Wallet(bad);
    assert.deepEqual([w.cash, w.safe], [0, 0]);
  }
  assert.equal(new Wallet({ cash: 5, safe: 7 }).safe, 7);
});
test('the embassy has a safe', () => assert.equal(embassy().safe?.p.id, BLOCK.key + ':embassy/operations.vault#0'));
test('wardens go round a car, never through it', () => {
  const c = { x: 3, z: -2, yaw: 0.7, W: 1.9, L: 4.6 };
  for (let a = 0; a < 6.28; a += 0.3)
    for (let b = 0; b < 6.28; b += 0.7) {
      let x = 3 + Math.cos(a) * 6,
        z = -2 + Math.sin(a) * 6,
        n = 0;
      const gx = 3 + Math.cos(b) * 5,
        gz = -2 + Math.sin(b) * 5;
      while (Math.hypot(gx - x, gz - z) > 0.15) {
        const [tx, tz] = aroundCar(c, x, z, gx, gz),
          d = Math.hypot(tx - x, tz - z);
        x += ((tx - x) / d) * 0.1;
        z += ((tz - z) / d) * 0.1;
        const [u, v] = toCar(c, x, z);
        assert.ok(Math.abs(u) > 1.2 || Math.abs(v) > 2.55, 'inside the car');
        assert.ok(n++ < 400, 'never arrived');
      }
    }
});

test('health runs out once, and comes back after a rest', () => {
  const h = new Health();
  assert.equal(h.hurt(40), false);
  h.tick(REST - 0.1);
  h.tick(0.05);
  assert.equal(h.value, 60);
  for (let i = 0; i < 200; i++) h.tick(0.1);
  assert.equal(h.value, MAX_HEALTH);
  assert.equal(h.hurt(500), true);
  assert.equal(h.value, 0);
  assert.equal(h.hurt(5), false);
  h.tick(60);
  assert.equal(h.value, 0);
  h.fill();
  assert.equal(h.value, MAX_HEALTH);
});
test('a faster car hurts more, a crawling one not at all, and none kills a healthy player', () => {
  assert.equal(impact(1), 0);
  assert.ok(impact(5) > 0 && impact(5) < impact(10));
  assert.ok(impact(99) < MAX_HEALTH);
});
test('wardens miss more often far away and against a running player', () => {
  assert.ok(aimChance(5, 0) > aimChance(25, 0));
  assert.ok(aimChance(10, 0) > aimChance(10, 4));
  assert.ok(aimChance(10, 4) > aimChance(10, 9));
  assert.ok(aimChance(99, 9) > 0);
});
test('police cars reach any place by road, without cutting across a block', () => {
  const C = 54,
    mid = (v) => (Math.round(v / C - 0.5) + 0.5) * C;
  let q = 7;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 300; i++) {
    let x = mid(r() * 400 - 200),
      z = r() * 400 - 200,
      n = 0;
    const bx = r() * 400 - 200,
      bz = r() * 400 - 200;
    for (;;) {
      const R = route(x, z, bx, bz, C),
        line = (R.line + 0.5) * C,
        s = R.axis === 'z' ? z : x,
        d = R.to - s;
      if (R.last && Math.abs(d) < 1) break;
      const m = Math.min(1, Math.abs(d)) * Math.sign(d);
      if (R.axis === 'z') {
        z += m;
        x += Math.max(-1, Math.min(1, line - x));
      } else {
        x += m;
        z += Math.max(-1, Math.min(1, line - z));
      }
      assert.ok(Math.min(Math.abs(x - mid(x)), Math.abs(z - mid(z))) < 7, 'off the road');
      assert.ok(n++ < 1500, 'never arrived');
    }
    assert.ok(Math.min(Math.abs(x - bx), Math.abs(z - bz)) < 1.1);
  }
});

// Bob's six legs.
const HOMES = [1, -1].flatMap((k) =>
    [
      [0.3, 0.285, 0],
      [0.4, -0.06, 1],
      [0.29, -0.37, 0],
    ].map(([x, z, g]) => ({ x: x * k, z, group: k > 0 ? g : 1 - g })),
  ),
  STEP = { size: 2.1, spread: 2.1 * 0.94, ground: () => 0 };
function stroll(speed, turn, o = STEP, each = () => {}) {
  const g = new Gait(HOMES),
    b = { x: 0, z: 0, yaw: 0 };
  g.update(0, b, o);
  let steps = 0;
  for (let t = 0; t < 6; t += 1 / 60) {
    b.yaw += turn / 60;
    b.x += (Math.sin(b.yaw) * speed) / 60;
    b.z += (Math.cos(b.yaw) * speed) / 60;
    const was = g.feet.map((f) => ({ ...f }));
    g.update(1 / 60, b, o);
    g.feet.forEach((f, i) => {
      if (was[i].k >= 1 && f.k < 1) steps++;
    });
    each(g, b, was);
  }
  return steps;
}
test('six legs: three feet always stand, and planted feet do not slide', () => {
  for (const [v, w] of [
    [1.3, 0],
    [1.6, 0.8],
    [4.6, 0],
    [0, 2],
  ])
    assert.ok(
      stroll(v, w, STEP, (g, b, was) => {
        assert.ok(g.standing >= 3, `${g.standing} feet at ${v} m/s`);
        g.feet.forEach((f, i) => {
          if (was[i].k >= 1 && f.k >= 1) {
            assert.equal(f.x, was[i].x);
            assert.equal(f.z, was[i].z);
            assert.equal(f.y, 0);
          }
        });
      }) > 12,
      `no steps at ${v} m/s`,
    );
});
test('six legs: no foot is left behind, and nobody steps on the spot', () => {
  for (const v of [1.3, 1.65, 4.6])
    stroll(v, 0, STEP, (g, b) =>
      g.feet.forEach((f, i) => {
        const h = g.home(i, b, STEP.spread, {});
        assert.ok(
          Math.hypot(f.x - h.x, f.z - h.z) < 0.3 + v * 0.16,
          `${Math.hypot(f.x - h.x, f.z - h.z)} m at ${v} m/s`,
        );
      }),
    );
  assert.equal(stroll(0, 0), 0);
});
test('six legs: feet are pulled in between walls', () => {
  const g = new Gait(HOMES),
    b = { x: 0, z: 0, yaw: 0 },
    wall = (x) => Math.abs(x) > 0.5;
  g.update(0, b, { ...STEP, wall });
  for (const f of g.feet) assert.ok(Math.abs(f.x) <= 0.5);
});
test('a bent limb keeps the length of its bones and never overstretches', () => {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const q of [
    [0.3, 0.1, 0.2],
    [0.1, -0.1, 0],
    [2, 0, 0],
    [0, 0.02, 0],
  ]) {
    const p = [0, 0.2, 0],
      k = bend(p, q, 0.28, 0.24, [0, 1, 0], [0, 0, 0]);
    assert.ok(Math.abs(d(p, k) - 0.28) < 1e-6);
    assert.ok(Math.abs(d(k, q) - 0.24) < 1e-6);
  }
});
// ---------- Weapons stores ----------
const shop = (cash, arms = {}, charges = 0) => ({
    w: new Wallet({ cash }),
    a: new Arsenal(arms),
    s: new Supply(charges),
  }),
  good = (id) => GOODS.find((g) => g.id === id);
test('a gun is bought once, for cash, and comes with ammunition', () => {
  for (const id of ['mg', 'bazooka', 'sniper']) {
    const { w, a, s } = shop(20000),
      g = good(id);
    assert.equal(buy(g, a, s, w), true);
    assert.equal(w.cash, 20000 - g.price);
    assert.ok(a[id]);
    assert.ok(a.rounds + a.rockets + a.shells > 0);
    assert.equal(buy(g, a, s, w), false);
    assert.equal(w.cash, 20000 - g.price);
  }
});
test('nothing is sold to somebody who cannot pay, and the safe does not count', () => {
  const w = new Wallet({ cash: 100, safe: 99999 }),
    a = new Arsenal(),
    s = new Supply(0);
  for (const g of GOODS) if (g.shop !== 'embassy') assert.equal(buy(g, a, s, w, new Disguise()), false);
  assert.deepEqual([w.cash, w.safe], [100, 99999]);
  assert.equal(w.withdraw(5000), 5000);
  assert.equal(w.cash, 5100);
  assert.equal(w.withdraw(1e9), 94999);
  assert.equal(w.withdraw(5), 0);
});
test('ammunition needs its gun, and stops at what the player can carry', () => {
  const { w, a, s } = shop(1e7);
  assert.equal(buy(good('rounds'), a, s, w), false);
  assert.equal(buy(good('rockets'), a, s, w), false);
  assert.equal(buy(good('shells'), a, s, w), false);
  buy(good('mg'), a, s, w);
  buy(good('bazooka'), a, s, w);
  buy(good('sniper'), a, s, w);
  for (const [id, left, max] of [
    ['rounds', () => a.rounds, MAX_ROUNDS],
    ['rockets', () => a.rockets, MAX_ROCKETS],
    ['shells', () => a.shells, MAX_SHELLS],
    ['charge', () => s.left, MAX_CHARGES],
  ]) {
    let n = 0;
    while (buy(good(id), a, s, w)) assert.ok(n++ < 50);
    assert.equal(left(), max);
  }
});
test('bought guns are saved, and damaged saves give nothing away', () => {
  const a = new Arsenal({ mg: true, rounds: 40, bazooka: true, rockets: 2, sniper: true, shells: 7 });
  assert.deepEqual(new Arsenal(JSON.parse(JSON.stringify(a.pack()))), a);
  assert.ok(a.take('rockets') && a.take('rockets') && !a.take('rockets'));
  for (const bad of [undefined, null, {}, { mg: 'yes', rounds: 50 }, { rounds: 9, rockets: 9, shells: 9 }]) {
    const b = new Arsenal(bad);
    assert.deepEqual([b.mg, b.rounds, b.bazooka, b.rockets, b.sniper, b.shells], [false, 0, false, 0, false, 0]);
    assert.ok(b.owns(1) && !b.owns(5) && !b.owns(6) && !b.owns(7));
  }
  assert.equal(new Arsenal({ mg: true, rounds: 1e9 }).rounds, MAX_ROUNDS);
  // A save from before the sniper rifle keeps its machine gun, which is a rifle now.
  assert.deepEqual(new Arsenal({ mg: true, rounds: 40, bazooka: false, rockets: 0 }).pack(), {
    mg: true,
    rounds: 40,
    bazooka: false,
    rockets: 0,
    sniper: false,
    shells: 0,
  });
});

// River valleys, bridges, the road tunnel and the subway.
const V = valleyOf(-3),
  each = (f) => {
    for (let u = -216; u < 216; u++) f(u, V.x0 + u);
  };
test('valleys and subway lines keep clear of each other, the plaza and the embassy', () => {
  for (let i = -60; i < 60; i++) {
    if (valleyRow(i)) assert.ok(!subwayLine(i) && !subwayLine(i - 1), 'row ' + i);
    if ((i >= AREA.z0 && i <= AREA.z1) || Math.abs(i) < 2) assert.ok(!valleyRow(i) && !subwayLine(i), 'row ' + i);
  }
  assert.ok(stationBlock(0, 2));
});
test('the winding road is gentle enough to drive, and meets the street', () => {
  each((u) => {
    const t = roadTurn(u),
      bend = roadTurn(u + 0.5) - roadTurn(u - 0.5);
    assert.ok((1 + t * t) ** 1.5 / Math.max(1e-6, Math.abs(bend)) > 40, 'bend at ' + u);
    assert.ok(Math.abs(roadY(u + 0.5) - roadY(u - 0.5)) < 0.16, 'slope at ' + u);
    assert.ok(Math.abs(roadV(u)) < 42);
  });
  assert.ok(Math.abs(roadY(216)) < 0.05);
});
test('there is headroom under every street bridge, and in the tunnel', () => {
  each((u, x) => {
    const y = roadY(u),
      z = V.z + roadV(u);
    if (y > -5) return;
    for (let h = 0.1; h < 4; h += 0.3) assert.ok(!solidAt(x, y + h, z), u + ' at ' + h);
    assert.ok(Math.abs(groundAt(x, z, y) - y) < 0.01);
  });
});
test('a street bridge can be crossed above the road and the river', () => {
  const x = 27;
  assert.ok(bridge(V, 0));
  let y = groundAt(x, V.z - 52, 1);
  for (let v = -52; v <= 52; v += 0.5) {
    const n = groundAt(x, V.z + v, y);
    assert.ok(Math.abs(n - y) < 0.2, 'step at ' + v);
    assert.ok(n > -0.01);
    y = n;
  }
  assert.ok(groundAt(x, V.z, -6) < -6);
});
test('tunnel walls are solid, and the hill above can be stood on', () => {
  const x = V.x0,
    z = V.z + roadV(0);
  assert.ok(!walled(x, -6.2, z, 0.3));
  assert.ok(walled(x, -6.2, z - 5.6, 0.3));
  assert.ok(groundAt(x, z, 20) > 2);
  assert.ok(!seeThrough(x, 5, z - 20, x, -5, z));
});
test('streets stop at a valley unless a bridge crosses it', () => {
  assert.equal(anyStreet('x', -3, 0), false);
  assert.equal(anyStreet('z', 0, -3), true);
  assert.equal(anyStreet('z', 1, -3), false);
  assert.equal(anyStreet('z', 1, 0), true);
});
test('the way from the square to the platform has no gap and no high step', () => {
  const Z = 135;
  let y = 0.14;
  const go = (ax, az, bx, bz) => {
    for (let i = 0; i <= 200; i++) {
      const x = ax + ((bx - ax) * i) / 200,
        z = az + ((bz - az) * i) / 200,
        n = groundAt(x, z, y);
      assert.ok(Math.abs(n - y) < 0.12, `step at ${x},${z}`);
      assert.ok(!walled(x, n, z, 0.32), `wall at ${x},${z}`);
      y = n;
    }
  };
  go(0, 109.9, 0, 135);
  go(0, 135, 16, 135);
  assert.equal(y, PLATFORM);
  assert.ok(groundAt(0, 115, 1) < -1 && groundAt(30, 135, 1) > 0);
});
test('trains keep their timetable: they stop at every station and never jump', () => {
  for (const dir of [-1, 1]) {
    let was = trainAt(0, dir, 0).x;
    for (let t = 0.05; t < 100; t += 0.05) {
      const a = trainAt(t, dir, 0);
      assert.ok((a.x - was) * dir >= -1e-6 && Math.abs(a.x - was) < 1.3);
      if (a.dwell >= 0) assert.ok(Math.abs(a.x / SPACING - Math.round(a.x / SPACING)) < 1e-9);
      was = a.x;
    }
    for (const x of [-900, 5, 700])
      assert.ok(Math.abs(trainAt(33, dir, trainNear(33, dir, x)).x - x) <= SPACING / 2 + 0.01);
  }
});
test('bullets stop at the ground, a bridge deck or a tunnel wall', () => {
  const hit = (o, d, l = 200) => groundHit({ x: o[0], y: o[1], z: o[2] }, { x: d[0], y: d[1], z: d[2] }, l);
  assert.ok(Math.abs(hit([27, 10, V.z], [0, -1, 0]) - (10 - groundAt(27, V.z, 5))) < 0.1);
  assert.ok(hit([V.x0, -4, V.z + roadV(0)], [0, 0, -1]) < 6.5);
  assert.ok(Math.abs(hit([200, 2, 0], [0, -1, 0]) - 2) < 0.05);
});

test('a repair crew waits until a block has been quiet for a while', () => {
  const s = new Schedule();
  s.touch('1,1');
  s.tick(15, ['1,1', '2,0']);
  s.touch('1,1');
  s.tick(10, ['1,1', '2,0']);
  assert.deepEqual(s.due(20), ['2,0']);
  s.tick(10, ['1,1']);
  assert.deepEqual(s.due(20), ['1,1'], 'a repaired block is forgotten');
});
test('repairs go from the ground up, one building at a time, and loose things last', () => {
  const A = {},
    B = {},
    p = (b, minY) => ({ b, bounds: { minY } }),
    L = [p(null, 0), p(A, 9), p(B, 3), p(A, 0), p(B, 0), p(B, 6)];
  const seq = (l, c) =>
    order(l, c)
      .map((q) => (q.b === A ? 'A' : q.b === B ? 'B' : '-') + q.bounds.minY)
      .join(' ');
  assert.equal(seq(L), 'B0 B3 B6 A0 A9 -0');
  assert.equal(seq(L, A), 'A0 A9 B0 B3 B6 -0');
});
test('a repair truck finds every side of a block by road, using only streets that exist', () => {
  for (const [ix, iz] of [
    [0, 0],
    [1, -1],
    [2, 4],
    [-2, 1],
    [3, 3],
  ])
    for (const to of kerbs(ix, iz)) {
      const i = (k) => (k.dir > 0 ? k.k : k.k + 1);
      if (!anyStreet(to.axis, to.line, i(to))) continue;
      for (const from of kerbs(ix + 1, iz)) {
        if (!anyStreet(from.axis, from.line, i(from))) continue;
        const way = directions(from, to, anyStreet);
        assert.ok(way, JSON.stringify([from, to]));
        let s = from;
        for (const m of way) {
          s = follow(s, m);
          assert.ok(anyStreet(s.axis, s.line, i(s)));
        }
        assert.deepEqual(s, to);
      }
    }
});
test('a pickup can be climbed on from beside or behind it, unless it goes too fast', () => {
  const P = VEHICLES.pickup,
    D = P.deck,
    side = P.W / 2 + 0.35,
    back = P.L / 2 + 0.35;
  assert.notEqual(reach(D, side, 1.6, 0), null);
  assert.notEqual(reach(D, -side, 1.6, SLOW), null);
  assert.notEqual(reach(D, 0, back, 0), null);
  assert.equal(reach(D, side, 1.6, SLOW + 1), null);
  assert.equal(reach(D, 0, -P.L / 2 - 0.4, 0), null, 'not from the bonnet');
  assert.equal(reach(D, side + REACH, 1.6, 0), null);
});
test('nobody walks out of the bed, and it lies inside the car', () => {
  const P = VEHICLES.pickup,
    D = P.deck;
  for (const [u, v] of [
    [9, 9],
    [-9, -9],
    [0, 1.5],
  ]) {
    const [a, b] = inBed(D, u, v);
    assert.ok(Math.abs(a) < P.W / 2 && b > 0 && b < P.L / 2);
  }
  assert.deepEqual(inBed(D, 0.1, 1.5), [0.1, 1.5]);
});
test('lying in a pickup hides from the street, but not from right beside it or from above', () => {
  const D = VEHICLES.pickup.deck;
  for (const d of [3, 8, 20]) assert.equal(overSide(D, 1.5, d), false, d + ' m');
  assert.equal(overSide(D, 1.6, 0.9), true);
  assert.equal(overSide(D, 9, 12), true);
});
test('riding on a pickup only raises suspicion when somebody sees it', () => {
  const c = new Cover();
  run(c, 10, 0, ['ride']);
  assert.equal(c.value, 0);
  run(c, 3, 1, ['ride']);
  assert.ok(c.value > 8 && !c.exposed);
});
test('a truck is only opened from behind, while it stands still', () => {
  const H = VEHICLES.truck.hold,
    at = H.door + 0.8;
  assert.ok(atDoors(H, 0, at, 0));
  assert.ok(!atDoors(H, 0, at, 3));
  assert.ok(!atDoors(H, 2, at, 0));
  assert.ok(!atDoors(H, 0, -4, 0));
  assert.ok(atDoors(H, 0, at + 1.8, 1.5, true), 'a truck that starts to move can still be held on to');
  assert.ok(!atDoors(H, 0, at + 1.8, 1.5));
  assert.ok(!atDoors(H, 0, at, 6, true));
  for (const [u, v] of [
    [0, 9],
    [-3, -9],
  ]) {
    const [a, b] = inBed(H, u, v);
    assert.ok(Math.abs(a) < H.wide / 2 && b < H.door && b > -1.6);
  }
});
test('nobody sees into a truck unless its doors are open and they stand behind it', () => {
  const H = VEHICLES.truck.hold;
  assert.ok(!intoHold(H, 0, 8, 0));
  assert.ok(intoHold(H, 0, 8, 0.16));
  assert.ok(!intoHold(H, 4, 8, 0.16));
  assert.ok(intoHold(H, 2, 8, 1));
  for (const o of [0, 0.16, 1]) assert.ok(!intoHold(H, 0, -8, o));
});
test('a bike outruns wardens, stops quickly and turns more sharply when slow', () => {
  let v = 0;
  for (let i = 0; i < 120; i++) v = pedal(v, 1, false, 0.05);
  assert.ok(v > 7.5 && v <= TOP);
  for (let i = 0; i < 120; i++) v = pedal(v, 1, true, 0.05);
  assert.ok(v > TOP && v <= SPRINT);
  let d = 0;
  while (v > 0) {
    v = pedal(v, -1, false, 0.05);
    d += v * 0.05;
  }
  assert.ok(d < 9, 'stops in ' + d);
  assert.ok(steer(0) > 1 && steer(-1.5) < 0);
  assert.ok(steer(3) > steer(12) && steer(12) > 0.5);
});
test('cyclists go round the block in one smooth line, forwards, and never on the pavement', () => {
  let p = lap(0);
  for (let s = 0.25; s <= LAP + 0.01; s += 0.25) {
    const q = lap(s),
      dx = q.x - p.x,
      dz = q.z - p.z;
    assert.ok(Math.hypot(dx, dz) < 0.27);
    assert.ok(-Math.sin(q.yaw) * dx - Math.cos(q.yaw) * dz > 0.24, 'forwards at ' + s);
    assert.ok(Math.max(Math.abs(q.x), Math.abs(q.z)) > 21.5);
    p = q;
  }
  const a = lap(5);
  assert.ok(a.x > 20 && -Math.cos(a.yaw) > 0.9, 'the lane next to the block on the right-hand side');
});
test('feet stay on the pedals', () => {
  for (let a = 0; a < 6.3; a += 0.2) {
    const { hip, knee } = legs(a),
      f = 0.44 * Math.sin(hip) + 0.42 * Math.sin(hip - knee),
      h = 0.44 * Math.cos(hip) + 0.42 * Math.cos(hip - knee);
    assert.ok(Math.hypot(f - 0.18 - Math.sin(a) * CRANK, h - 0.6 + Math.cos(a) * CRANK) < 0.02, 'at ' + a);
    assert.ok(knee > 0);
  }
});
test('two cars touch when their outlines overlap, at any angle', () => {
  const a = { x: 0, z: 0, yaw: 0, L: 4.5, W: 1.8 },
    b = (x, z, yaw = 0) => ({ x, z, yaw, L: 4.5, W: 1.8 });
  assert.equal(contact(a, b(2, 0)), null);
  assert.equal(contact(a, b(0, -4.6)), null);
  assert.ok(contact(a, b(1.7, 0)));
  assert.ok(contact(a, b(0, -3, Math.PI / 2)));
  assert.equal(contact(a, b(0, -3.3, Math.PI / 2)), null);
  assert.equal(contact(a, b(2.6, -3.4, Math.PI / 4)), null, 'corners pass each other');
  const n = contact(a, b(1.7, 0));
  assert.ok(n.nx > 0.99 && Math.abs(n.nz) < 0.01 && Math.abs(n.deep - 0.1) < 1e-9, 'from a to b');
  assert.ok(contact(a, b(2, 0), 0.3), 'nearly');
});
test('only what drives into each other crashes', () => {
  const n = { nx: 0, nz: -1 };
  assert.ok(closing([0, -20], [0, 0], n) > CRASH);
  assert.ok(closing([0, -10], [0, 10], n) === 20, 'head-on');
  assert.ok(closing([0, -10], [0, -9], n) < CRASH, 'same way');
  assert.ok(closing([0, 10], [0, 0], n) < 0, 'driving off');
  assert.ok(Math.abs(closing([20, 0], [0, 0], n)) < 1e-9, 'scraping past');
});
test('a car that was hit eases back into its lane, unless it is in no state to drive', () => {
  let k = ease(0, 10);
  assert.equal(k, 1);
  for (let d = 0.25; d <= 10; d += 0.25) {
    const q = ease(d, 10);
    assert.ok(q < k && k - q < 0.05);
    k = q;
  }
  assert.equal(ease(10, 10), 0);
  assert.equal(ease(99, 10), 0);
  assert.ok(lanePose(1, 3, 0.5));
  assert.ok(lanePose(1, 3, 2 * Math.PI), 'angles go round');
  assert.ok(!lanePose(0.2, 0, 0), 'on its side');
  assert.ok(!lanePose(1, 9, 0), 'far off');
  assert.ok(!lanePose(1, 0, Math.PI), 'facing the wrong way');
});
test('every window of a car has its own number, small enough for the shader', () => {
  for (const [type, V] of Object.entries(VEHICLES)) {
    const seen = new Set();
    for (const face of [0, 1, 2, 3]) for (let z = -V.L / 2; z <= V.L / 2; z += 0.05) seen.add(paneOf(type, face, z));
    assert.equal(seen.size, 2 + 2 * (type === 'van' || V.roof ? 2 : panes(type)[2]), type);
    assert.equal(Math.max(...seen), seen.size - 1, type);
    assert.ok(seen.size <= 23, type + ': a float holds 23 bits exactly');
  }
  assert.notEqual(paneOf('sedan', 2, -0.5), paneOf('sedan', 2, 0.9), 'front and rear door');
  assert.notEqual(paneOf('sedan', 2, 0), paneOf('sedan', 3, 0), 'left and right');
});
test('a tire is hit where the wheels are, and nowhere else', () => {
  for (const [type, V] of Object.entries(VEHICLES)) {
    wheels(type).forEach((w, i) => assert.equal(wheelAt(type, w.x, w.y, w.z), i, type));
    assert.equal(wheelAt(type, V.W / 2, V.wr, 0), -1);
    assert.equal(wheelAt(type, V.W / 2, V.wr * 2.4, V.wb[0]), -1);
  }
});
test('a car sinks towards its flat tires, drives more slowly and pulls to that side', () => {
  assert.deepEqual(lean('sedan', 0), { y: 0, pitch: 0, roll: 0 });
  assert.equal(limp(0).speed, 1);
  assert.equal(limp(0).pull, 0);
  const V = VEHICLES.sedan,
    corner = (l, w) => l.y + w.x * Math.sin(l.roll) - w.z * Math.sin(l.pitch);
  for (let i = 0; i < 4; i++) {
    const l = lean('sedan', 1 << i),
      h = wheels('sedan').map((w) => corner(l, w));
    assert.equal(h.indexOf(Math.min(...h)), i, 'wheel ' + i + ' is lowest');
  }
  assert.ok(limp(1).pull < 0 && limp(2).pull > 0 && limp(3).pull === 0);
  let v = 1;
  for (const f of [1, 3, 7, 15]) {
    const q = limp(f).speed;
    assert.ok(q < v && q > 0.3);
    v = q;
  }
  assert.ok(V);
});
test('a steel door turns its wheel first and swings afterwards, and shuts the other way round', () => {
  const o = { w: 0, t: 0, open: true },
    go = () => {
      const s = [];
      for (let i = 0; i < 80; i++) {
        s.push(...work(o, 0.05, 1.15, 1.5));
        assert.ok(o.t === 0 || o.w === 1, 'never swings while it is bolted');
      }
      return s;
    };
  assert.deepEqual(go(), ['safeWheel', 'safeBolt', 'safeSwing']);
  assert.ok(o.w === 1 && o.t === 1);
  o.open = false;
  assert.deepEqual(go(), ['safeSwing', 'safeShut', 'safeWheel']);
  assert.ok(o.w === 0 && o.t === 0);
  assert.deepEqual(go(), []);
});
test('hands hold still when standing, and swing more when running than when walking', () => {
  const far = (n) => {
    let m = 0,
      p = null,
      jump = 0;
    for (let a = 0; a < 25.2; a += 0.1) {
      const q = sway(a, n);
      m = Math.max(m, Math.abs(q.x));
      if (p) jump = Math.max(jump, Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z));
      p = q;
    }
    assert.ok(jump < 0.006, 'smooth');
    return m;
  };
  assert.ok(far(0) < 1e-9);
  assert.ok(far(1) > 0.008 && far(2) > far(1) * 1.5 && far(2) < 0.03);
  assert.ok(sway(0, 2).y < sway(0, 1).y - 0.02, 'lowered when running');
});
test('at the cab of a parked pickup E drives it, at the bed it climbs in', () => {
  const D = VEHICLES.pickup.deck;
  assert.ok(!beside(D, -0.3));
  assert.ok(beside(D, 1.7) && beside(D, 3));
});

// Driving and moving on foot.
import { drive, gears, slide, across, scrape, HANDLING } from '../dist/vehicles/drive.js';
import { glide, Leap, Eyes, LATE, EARLY } from '../dist/player/stride.js';
const still = () => ({ speed: 0, side: 0, steer: 0, spin: 0, yaw: 0 }),
  go = (c, s, input, h = HANDLING.sedan, dt = 1 / 60) => {
    let far = 0,
      slip = 0;
    for (let t = 0; t < s - 1e-9; t += dt) {
      Object.assign(c, drive(c, h, input, dt));
      far += c.speed * dt;
      slip = Math.max(slip, c.slip);
    }
    return { far, slip };
  };
test('every vehicle can be driven', () => {
  for (const k in VEHICLES) {
    const h = HANDLING[k],
      c = still();
    assert.ok(h, k);
    go(c, 30, { throttle: 1 }, h);
    assert.ok(Math.abs(c.speed - h.top) < 1, k + ' ' + c.speed);
  }
});
test('a car cannot turn on the spot, and steers the other way round in reverse', () => {
  const c = still();
  go(c, 2, { steer: 1 });
  assert.equal(Math.abs(c.yaw), 0);
  const f = still(),
    b = still();
  go(f, 1, { throttle: 1, steer: 1 });
  go(b, 1, { throttle: -1, steer: 1 });
  assert.ok(f.yaw < -0.1 && b.yaw > 0.1);
});
test('brakes stop a car within a street, later in the rain, and then it reverses slowly', () => {
  const stop = (wet) => {
    const c = { ...still(), speed: 31 };
    let d = 0;
    while (c.speed > 0) {
      Object.assign(c, drive(c, HANDLING.sedan, { throttle: -1, wet }, 1 / 60));
      d += c.speed / 60;
    }
    return d;
  };
  assert.ok(stop(0) < 30);
  assert.ok(stop(1) > stop(0) * 1.25);
  const c = still();
  go(c, 9, { throttle: -1 });
  assert.equal(c.speed, -10);
});
test('ordinary corners grip, the handbrake slides, and the tires catch the car afterwards', () => {
  const a = { ...still(), speed: 18 },
    b = { ...still(), speed: 18 },
    dry = go(a, 0.8, { throttle: 0.4, steer: 1 }),
    hand = go(b, 0.8, { steer: 1, hand: true });
  assert.ok(dry.slip < 1.5, 'grip ' + dry.slip);
  assert.ok(hand.slip > 4, 'slide ' + hand.slip);
  go(b, 1.2, { throttle: 1 });
  assert.ok(Math.abs(b.side) < 0.5);
});
test('turning the car does not change where it is going', () => {
  const c = { speed: 14, side: 2, yaw: 0.7 },
    w = across(c),
    [speed, side] = slide(c.speed, c.side, 0.4),
    v = across({ speed, side, yaw: 1.1 });
  w.forEach((q, i) => assert.ok(Math.abs(q - v[i]) < 1e-9));
});
test('driving does not depend on the frame rate', () => {
  const a = still(),
    b = still();
  for (const [c, dt] of [
    [a, 1 / 120],
    [b, 1 / 30],
  ]) {
    go(c, 2, { throttle: 1 }, HANDLING.sedan, dt);
    go(c, 1, { throttle: 1, steer: 0.6 }, HANDLING.sedan, dt);
  }
  assert.ok(Math.abs(a.speed - b.speed) < 0.8 && Math.abs(a.yaw - b.yaw) < 0.12, a.yaw + ' ' + b.yaw);
});
test('gears change up and do not hunt', () => {
  let g = 1,
    seen = [];
  for (let v = 0; v < 31; v += 0.1) {
    const q = gears(v, 31, g);
    assert.ok(q.gear >= g && q.rpm >= 0.16 && q.rpm <= 1);
    g = q.gear;
    seen.push(g);
  }
  assert.equal(g, 5);
  assert.equal(gears(31 * 0.79 + 0.05, 31, 5).gear, gears(31 * 0.79 - 0.2, 31, 5).gear);
});
test('a car that grazes a wall slides along it', () => {
  const c = { speed: 12, side: 0, yaw: 0.3, spin: 0 };
  for (let i = 0; i < 60; i++) Object.assign(c, scrape(c, 'x', 1 / 60));
  assert.ok(Math.abs(across(c)[0]) < 0.2);
  assert.ok(Math.abs(c.yaw) < 0.05);
  assert.ok(c.speed > 5);
});
test('jumps forgive being a moment early or late', () => {
  const early = new Leap();
  early.tick(false, 0.3);
  early.ask();
  assert.equal(early.tick(false, 0.05), false);
  assert.equal(early.tick(true, 0.05), true);
  assert.equal(early.tick(false, 0.01), false);
  const late = new Leap();
  late.tick(true, 0.02);
  late.tick(false, LATE * 0.8);
  late.ask();
  assert.equal(late.tick(false, 0.02), true);
  const never = new Leap();
  never.tick(false, 1);
  never.ask();
  never.tick(false, EARLY + 0.05);
  assert.equal(never.tick(true, 0.02), false);
});
test('walking speeds up quickly, and little changes in the air', () => {
  let g = 0,
    a = 0;
  for (let i = 0; i < 12; i++) {
    g = glide(g, 5, true, 1 / 60);
    a = glide(a, 5, false, 1 / 60);
  }
  assert.ok(g > 4.4 && a < 2.2);
  for (let i = 0; i < 30; i++) g = glide(g, 0, true, 1 / 60);
  assert.equal(g, 0);
});
test('kerbs, stairs and landings are soft, and the eyes come to rest', () => {
  const e = new Eyes();
  e.tick(0, true, 0, false, 1 / 60);
  const h = 0.15 + e.tick(0.15, true, 0, false, 1 / 60);
  assert.ok(h > 0 && h < 0.05);
  e.land(8);
  let low = 0;
  for (let i = 0; i < 120; i++) low = Math.min(low, e.tick(0.15, true, 0, false, 1 / 60));
  assert.ok(low < -0.02 && low > -0.2, low);
  assert.ok(Math.abs(e.tick(0.15, true, 0, false, 1 / 60)) < 0.003);
  const lift = new Eyes();
  lift.tick(0, true, 0, false, 0.02);
  assert.equal(lift.tick(3.4, true, 0, false, 0.02), 0);
});
import { revs } from '../dist/audio/audio.js';
test('the engine recording idles at its own speed, rises with the revs, and is lower in heavy vehicles', () => {
  assert.ok(Math.abs(revs(0.16) - 0.95) < 1e-9);
  assert.ok(revs(1) > 2.5 && revs(1) < 3.5);
  assert.ok(revs(0.6) > revs(0.3));
  assert.ok(revs(0.5, true) < revs(0.5));
});

// City Hall, built the way the game does it, with its furniture and the places where people can be.
function cityHall(detail = true) {
  const l = hallLayout(54, { name: 'Market Quarter' }),
    ch = {
      key: HALL.key,
      detail,
      l,
      parts: [],
      floors: [],
      colliders: [],
      buildings: [],
      r: () => 0.5,
      ns: '',
      nsCount: 0,
    },
    none = () => {};
  const box = (x, y, z, w, h, d) => ({
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: y - h / 2,
      maxY: y + h / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    }),
    entry = (p) => {
      const e = { matrix: new THREE.Matrix4() };
      p?.entries.push(e);
      return e;
    };
  const part = (ch, name, x, y, z, w, h, d, c, o = {}) => {
    const p = {
      id: ch.key + ':' + (ch.ns ? ch.ns + ch.nsCount++ : ch.parts.length),
      name,
      entries: [],
      solid: o.solid !== false,
      ...box(x, y, z, w, h, d),
    };
    if (p.solid) ch.colliders.push(p);
    ch.parts.push(p);
    o.b?.parts.push(p);
    return p;
  };
  const E = {
    geo: {},
    part,
    collider: (ch, ...a) => ch.colliders.push(box(...a)),
    box: (ch, x, y, z, w, h, d, c, p) => entry(p),
    shape: (ch, x, y, z, a, b, c, col, geo, mat, p) => entry(p),
    floor: (ch, ...a) => ch.floors.push(box(...a)),
    sign: none,
    addLight: none,
    hangDoor: none,
    place: none,
    rand: () => () => 0.5,
  };
  const b = buildHall(E, ch, l);
  ch.spots = b.fit?.() || [];
  return ch;
}
const hits = (c, x, z, r, y = 0.75) =>
  c.colliders
    .filter(
      (q) =>
        x + r > q.minX && x - r < q.maxX && z + r > q.minZ && z - r < q.maxZ && q.minY < y + 1.8 && q.maxY > y + 0.4,
    )
    .map((q) => q.id || 'wall');
test('every piece of City Hall has its own name, and the distant building has the same outside', () => {
  const c = cityHall(),
    ids = c.parts.map((p) => p.id),
    far = cityHall(false).parts.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((i) => i.startsWith('0,1:hall/')));
  assert.ok(far.length > 50 && far.every((i) => ids.includes(i)));
});
test('City Hall furniture does not overlap walls or other furniture', () => {
  const s = cityHall().buildings[0].parts.filter((p) => p.solid),
    e = 0.02;
  for (const [i, a] of s.entries())
    for (const b of s.slice(i + 1))
      if ([a, b].some((p) => /hall\/(hall|council|permits|mayor|staff|records)\./.test(p.id)))
        assert.ok(
          a.maxX <= b.minX + e ||
            b.maxX <= a.minX + e ||
            a.maxZ <= b.minZ + e ||
            b.maxZ <= a.minZ + e ||
            a.maxY <= b.minY + e ||
            b.maxY <= a.minY + e,
          a.id + ' overlaps ' + b.id,
        );
});
test('the mayor has room at every place in the office', () => {
  const c = cityHall(),
    [x0, x1, z0, z1] = ROOMS.mayor.area;
  for (const [x, z] of MAYOR_SPOTS) {
    assert.ok(x > x0 && x < x1 && z > z0 && z < z1);
    assert.deepEqual(hits(c, x, z + 54, 0.3), [], 'at ' + x + ',' + z);
  }
});
test('the way from the pavement up the stairs and through City Hall is free, without a high step', () => {
  const c = cityHall();
  let y = 0.15;
  for (let z = -16.03; z < -9.6; z += 0.1) {
    const f = Math.max(
      0.15,
      ...c.floors
        .filter((q) => q.minX < 0 && q.maxX > 0 && q.minZ <= z + 54 && q.maxZ >= z + 54 && q.maxY < 2)
        .map((q) => q.maxY),
    );
    assert.ok(f - y < 0.2 && f >= y - 1e-6, 'step at ' + z);
    assert.ok(Math.abs((levelAt(0, z) ?? 0.155) - f) < 0.03, 'people float at ' + z);
    y = f;
  }
  assert.ok(Math.abs(y - 0.75) < 0.01);
  assert.deepEqual(hits(c, 0, 43, 0.35), []);
  assert.deepEqual(hits(c, 0, 45.2, 0.35), []);
});
test('only the records room is private, and the council meets twice a day', () => {
  assert.ok(isPrivate(12, 10) && !isPrivate(0, 0) && !isPrivate(11, 4) && !isPrivate(0, 10));
  assert.ok(inSession(10.5) && inSession(15) && !inSession(13) && !inSession(3));
  const s = cityHall().spots.filter((s) => s.when);
  assert.ok(s.length > 20 && s.every((q) => q.when(11) && !q.when(12.5)));
});
test('the tower clock shows the time', () => {
  const q = Math.PI / 2;
  assert.deepEqual(handsAt(3), [q, 0]);
  assert.deepEqual(handsAt(18), [Math.PI, 0]);
  assert.ok(Math.abs(handsAt(9.25)[1] - q) < 1e-9);
});
test('talking works with everybody: residents may teach a custom, the mayor only chats', () => {
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  globalThis.document = {
    getElementById: () => ({ style: {}, dataset: {}, classList: { toggle() {} }, set textContent(v) {} }),
  };
  try {
    const said = [],
      G = new Proxy(
        {},
        { get: (_, k) => (k === 'speak' ? (s) => said.push(s) : k === 'phase' ? () => 'quiet' : () => '') },
      ),
      f = new Infiltration(G),
      ask = (o) => f.talk({ name: 'Karris', state: 'act', act: 'idle', fear: 0, talk: 0, ...o });
    for (let i = 0; i < 60; i++) assert.equal(typeof ask({}), 'boolean');
    assert.ok(said.length > 0 && f.s.learned.length > 0);
    for (let i = 0; i < 40; i++) assert.equal(ask({ mayor: true }), false);
  } finally {
    delete globalThis.localStorage;
    delete globalThis.document;
  }
});
test('the daily address: one line after the other, applause after every second, done before the council sits again', () => {
  for (const S of SPEECHES) {
    const T = lasts(S);
    let line = -1,
      claps = 0,
      was = false;
    for (let t = 0; t < T - 0.01; t += 0.05) {
      const m = moment(S, t);
      assert.ok(m, 'over too early');
      assert.ok(m.line === line || m.line === line + 1);
      line = m.line;
      if (m.clap && !was) {
        claps++;
        assert.equal(line % 2, 1);
      }
      was = m.clap;
    }
    assert.equal(line, S.length - 1);
    assert.equal(claps, S.length / 2);
    assert.ok(was, 'ends with applause');
    assert.equal(moment(S, T + 0.01), null);
    assert.ok(LATEST + T / 60 < 14);
  }
  assert.ok(!assembling(GATHER - 0.1) && assembling(GATHER) && assembling(START) && !assembling(LATEST));
});
test('the mayor stands at the top of the stairs, the listeners in the open before them, with room for each', () => {
  assert.equal(levelAt(PODIUM[0], PODIUM[1]), levelAt(0, -10));
  const ch = cityHall();
  assert.equal(ch.crowd.length, AUDIENCE.length);
  AUDIENCE.forEach(([x, z], i) => {
    assert.ok(Math.abs(z) < 20.8, 'on the pavement');
    assert.deepEqual(hits(ch, x, z + 54, 0.25, 0.16), [], x + ',' + z);
    AUDIENCE.slice(0, i).forEach(([a, b]) => assert.ok(Math.hypot(a - x, b - z) > 0.95));
    const s = ch.crowd[i],
      a = [0 - s.x, PODIUM[1] + 54 - s.z],
      l = Math.hypot(...a);
    assert.ok((Math.sin(s.yaw) * a[0] + Math.cos(s.yaw) * a[1]) / l > 0.99, 'faces the mayor');
  });
  assert.ok(ch.podium.p.entries.length && ch.podium.p.occupied, 'the lectern is put away until noon');
});
test('story saves find their mission again, also those from before missions had an id', () => {
  assert.equal(new Set(MISSIONS.map((m) => m.id)).size, MISSIONS.length);
  for (let i = 0; i < MISSIONS.length + 20; i++) assert.equal(resume(i, bookmark(i)), i);
  [
    'words',
    'watching',
    'manners',
    'mimic',
    'shelf',
    'payroll',
    'smalltalk',
    'bedside',
    'poster',
    'room',
    'signal',
  ].forEach((id, i) => assert.equal(MISSIONS[resume(i, '')].id, id));
  assert.equal(resume(11), MISSIONS.length);
  assert.equal(resume(14, ''), MISSIONS.length + 3);
});
test('errands lead to places in City Hall where the player can stand', () => {
  const ch = cityHall();
  for (const m of MISSIONS)
    for (const s of m.steps || [])
      if (s.at !== 'mayor') {
        const [x, z] = s.at,
          a = Object.values(ROOMS).some((r) => x > r.area[0] && x < r.area[1] && z > r.area[2] && z < r.area[3]);
        assert.ok(a, s.goal);
        assert.deepEqual(hits(ch, x, z + 54, 0.3), [], s.goal);
      }
  assert.ok(isPrivate(...MISSIONS.find((m) => m.id === 'form').steps[0].at));
});
test('music: songs blend slowly without a dip, start and end in silence, and rest in between', () => {
  const [a, b] = lay([
    ['a', 60],
    ['b', 110],
  ]);
  assert.equal(b.from, a.to - BLEND);
  assert.equal(b.to, 160);
  assert.ok(BLEND >= 6 && SILENCE[0] >= 30 && SILENCE[1] > SILENCE[0]);
  assert.equal(loud(a, 0), 0);
  assert.ok(loud(b, b.to) < 1e-9);
  assert.equal(loud(a, 30), 1);
  assert.equal(loud(b, 100), 1);
  assert.equal(loud(b, a.from + 20), 0);
  for (let t = b.from; t <= a.to; t += 0.5)
    assert.ok(Math.abs(loud(a, t) ** 2 + loud(b, t) ** 2 - 1) < 1e-9, 'power at ' + t);
  for (const n of SONGS) assert.ok(existsSync(new URL('../dist/assets/music/' + n + '.mp3', import.meta.url)), n);
});
test('photographs: odd behaviour earns stars, and the best and newest pictures are kept', () => {
  assert.equal(review([]).stars, 0);
  assert.equal(review(['Out for a walk', 'Heading to café']).stars, 0);
  const r = review(['Out for a walk', 'Applauding', 'Applauding', 'Cheering']);
  assert.equal(r.stars, 2);
  assert.ok(r.caption.startsWith('Applauding ×2 · Cheering'));
  assert.deepEqual(r.kinds.length, 3);
  assert.equal(review(['a', 'b', 'c', 'd', 'e']).stars, 3);
  let l = [];
  for (let i = 0; i < 30; i++) l = keep([{ n: i, stars: i === 4 ? 3 : i % 3 }, ...l]);
  assert.equal(l.length, MAX);
  assert.equal(l[0].n, 29);
  assert.ok(
    l.some((p) => p.n === 4),
    'a great old picture stays',
  );
});
test('a uniform excuses what its owners do, where they do it, but never a gun', () => {
  assert.deepEqual(excused(['tool', 'closed', 'run'], 'vest', 'office'), ['run']);
  assert.deepEqual(excused(['tool'], 'vest', 'office', true), ['tool']);
  assert.deepEqual(excused(['closed'], 'coat', 'hospital'), []);
  assert.deepEqual(excused(['closed'], 'coat', 'bank'), ['closed']);
  assert.deepEqual(excused(['records'], 'suit', 'cityhall'), []);
  assert.deepEqual(excused(['tool'], null, 'office'), ['tool']);
  for (const [k, o] of Object.entries(OUTFITS)) {
    for (const e of o.excuses) assert.ok(OFFENCES[e]?.rate, k + ' ' + e);
    for (const q of o.quiz || []) assert.equal(new Set(q.options).size, 3);
    assert.ok(!o.asks.length || o.quiz.length);
  }
});
test('clothes: put on in turn, kept by the wardens, sewn again by the tailor', () => {
  const d = new Disguise({ own: ['vest', 'nonsense'], worn: 'coat', papers: 99, envelopes: -1 });
  assert.deepEqual([d.own, d.worn, d.papers, d.envelopes], [['vest'], null, MAX_PAPERS, 0]);
  d.gain('tourist');
  assert.equal(d.next(), 'vest');
  d.blown = 5;
  assert.equal(d.as, null);
  d.blown = 0;
  assert.equal(d.as, 'vest');
  assert.equal(d.caught(), 'vest');
  assert.ok(!d.has('vest'));
  d.next();
  assert.equal(d.worn, 'tourist');
  assert.equal(d.caught(), null);
  assert.ok(d.has('tourist'));
  const t = new Disguise({ own: ['suit'], worn: 'suit', up: ['tailor'] });
  assert.equal(t.caught(), null);
  assert.ok(t.has('suit') && !t.worn);
});
test('the embassy pays its bills from the safe, and a lawyer gets half of the money back', () => {
  const w = new Wallet({ cash: 1000, safe: 4500 }),
    d = new Disguise(),
    a = new Arsenal(),
    s = new Supply(0);
  assert.equal(buy(good('scanner'), a, s, w, d), false);
  assert.equal(buy(good('tailor'), a, s, w, d), true);
  assert.deepEqual([w.cash, w.safe], [500, 0]);
  assert.ok(d.up.includes('tailor'));
  assert.equal(buy(good('tailor'), a, s, w, d), false);
  assert.equal(w.lose(0.5), 250);
  assert.equal(w.cash, 250);
});
test('rumours spread to whoever stands close, and are forgotten', () => {
  const P = (x, o) => ({ x, y: 0, z: 0, act: 'idle', state: 'act', ...o }),
    a = P(0, { knows: { what: 'shot', worn: null, until: 10 } }),
    b = P(1),
    c = P(9),
    w = P(0.5, { warden: true });
  assert.equal(
    gossip([a, w, b, c], 1, 1, () => 0),
    1,
  );
  assert.ok(b.knows && !c.knows && !w.knows);
  gossip([a, b], 11, 0);
  assert.ok(!a.knows && !b.knows);
});
test('wardens search the nearest hiding places first, one each, and not twice', () => {
  const p = [5, 2, 30, 9].map((x) => ({ x, z: 0 })),
    at = { x: 0, z: 0 },
    w = [1, 2, 3, 4];
  assert.deepEqual(
    rounds(p, w, at).map((q) => q?.x),
    [2, 5, 9, undefined],
  );
  assert.deepEqual(
    rounds(p, w.slice(0, 1), at, new Set([p[1]])).map((q) => q.x),
    [5],
  );
});
test('working like an alien calms people, working like a human does not', () => {
  assert.equal(pour(LINE), 'perfect');
  assert.equal(pour(ZONE[0]), 'good');
  assert.equal(pour(0.9), 'good');
  assert.equal(pour(0.3), 'poor');
  assert.equal(pour(1.1), 'poor');
  assert.equal(punctual(-20), 'perfect');
  assert.equal(punctual(0), 'perfect');
  assert.equal(punctual(OVERDUE[0] + 1), 'good');
  assert.equal(punctual(OVERDUE[1] + 1), 'poor');
  for (const w of Object.values(WAGES)) {
    assert.ok(w.perfect[0] > w.good[0] && w.good[0] > w.poor[0]);
    assert.ok(w.good[1] < 0 && w.perfect[1] > w.poor[1] && w.poor[1] > 0);
  }
  assert.ok(due({ x: 0, z: 0 }, { x: 54, z: 54 }) > 10);
});
test('fire escapes: only on flat roofs, beside whatever is in the way, and without shifting other pieces', () => {
  const b = (o = {}) => ({ style: 'loft', n: 3, i: 1, x: 0, z: 0, w: 16, d: 24, floors: [0.23, 4.58, 7.98], ...o });
  assert.ok(fits(b()));
  assert.ok(!fits(b({ style: 'garden' })) && !fits(b({ n: 9 })) && !fits(b({ style: 'glass', n: 7 })));
  const E = {
      part: (ch, name) => {
        const p = { name, id: ch.key + ':' + (ch.ns ? ch.ns + ch.nsCount++ : ch.parts.length), alive: true };
        ch.parts.push(p);
        return p;
      },
      box() {},
    },
    make = (colliders) => {
      const ch = { key: '1,1', ns: '', nsCount: 4, parts: [], colliders },
        q = b();
      buildEscape(E, ch, q, 4.35, 3.4);
      return { ch, e: q.escape };
    };
  const a = make([]);
  assert.equal(a.e.x, sites(b())[0].x);
  assert.deepEqual(
    a.ch.parts.map((p) => p.id),
    ['1,1:escape1.0', '1,1:escape1.1', '1,1:escape1.2'],
  );
  assert.deepEqual([a.ch.ns, a.ch.nsCount], ['', 4]);
  assert.ok(Math.abs(a.e.top - 11.38) < 0.01);
  const c = make([{ minX: -6, maxX: -3, minY: 0, maxY: 1.2, minZ: -14, maxZ: -12.5 }]);
  assert.notEqual(c.e.x, a.e.x);
  assert.equal(make([{ minX: -20, maxX: 20, minY: 0, maxY: 2, minZ: -14, maxZ: -12.5 }]).e, undefined);
});
test('climbing stops at both ends, and falling one storey is free', () => {
  assert.equal(climbTo(5, 1, 10, 0, 9), 9);
  assert.equal(climbTo(5, -1, 10, 0.2, 9), 0.2);
  assert.equal(climbTo(5, 0, 1, 0, 9), 5);
  const v = (h) => Math.sqrt(2 * 17.5 * h);
  assert.equal(thud(v(3.4 + 1.14)), 0);
  assert.ok(thud(v(7.8)) > 0 && thud(v(7.8)) < 40);
  assert.equal(thud(v(30)), 100);
});
test('lessons come one at a time, danger first, and never again once they are learned', () => {
  const s = { mission: 'words', progress: 0, walked: 0, person: false, watch: 0, suspicion: 0, exposed: false },
    shown = [],
    taught = [],
    L = new Lessons(taught, (l) => shown.push(l?.id)),
    run = (t) => {
      for (let i = 0; i < t * 10; i++) L.update(0.1, s);
    };
  for (const l of LESSONS) {
    assert.ok(l.text.length < 190, l.id);
    assert.ok(
      !l.done({
        ...s,
        mission: { gaze: 'watching', customs: 'manners', mimic: 'mimic', search: 'shelf' }[l.id] || 'words',
        suspicion: 20,
        exposed: true,
      }),
      l.id,
    );
  }
  run(2);
  assert.deepEqual(shown, ['walk']);
  s.person = true;
  run(1);
  assert.equal(shown.length, 1);
  s.exposed = true;
  run(0.3);
  assert.deepEqual(shown, ['walk', undefined, 'chase']);
  s.exposed = false;
  run(0.2);
  assert.deepEqual(taught, ['chase']);
  run(4);
  assert.equal(shown.at(-1), 'walk');
  s.walked = 20;
  run(4);
  assert.equal(shown.at(-1), 'talk');
  s.progress = 1;
  run(9);
  assert.deepEqual(taught, ['chase', 'walk', 'talk']);
  assert.equal(lesson(taught, s), null);
  s.mission = 'watching';
  s.progress = 0;
  run(SHOWN + 4);
  assert.ok(taught.includes('gaze'));
});
test('the first missions are easier, and each one a little less so', () => {
  for (let i = 0; i < 6; i++) {
    const a = start(i),
      b = start(i + 1);
    assert.ok(
      a.rate <= b.rate && a.squad <= b.squad && a.wave >= b.wave && a.hide <= b.hide && a.armed <= b.armed,
      'mission ' + i,
    );
  }
  assert.deepEqual(start(5), start(50));
  assert.equal(start(5).rate, 1);
});
test('an alarm exposes the player whatever they wear', () => {
  const c = new Cover();
  c.gentle = 0.3;
  c.add(100, 'x');
  assert.equal(c.exposed, false);
  c.expose('Bank alarm');
  assert.equal(c.exposed, true);
  assert.equal(c.why, 'Bank alarm');
});
test('every photographed surface the game asks for is there', () => {
  const L = files(Object.keys(SURFACES));
  assert.equal(L.length, Object.keys(SURFACES).length * 3 + EXTRA.length);
  for (const [, url] of L) assert.ok(existsSync(new URL('../dist/' + url, import.meta.url)), url);
});
test('blades of grass stay on the lawns near the player', () => {
  const l = { x0: 0, z0: 0, x1: 10, z1: 4, y: 0 },
    P = patches([l], 5, 2, 30);
  assert.equal(P.length, 5 * 2);
  for (const p of P) assert.ok(p.x + SQUARE > l.x0 && p.x < l.x1 && p.z + SQUARE > l.z0 && p.z < l.z1);
  assert.equal(patches([l], 500, 2, 30).length, 0);
  const area = (R) => R.reduce((s, r) => s + (r.x1 - r.x0) * (r.z1 - r.z0), 0);
  assert.equal(area(minus(l, { x0: 2, x1: 4, z0: 1, z1: 2 })), 38);
  assert.equal(area(minus(l, { x0: -5, x1: 50, z0: -5, z1: 50 })), 0);
  assert.deepEqual(minus(l, { x0: 20, x1: 30, z0: 0, z1: 4 }), [l]);
});
test('car bodies bend gently: curves go through the stations and never beyond them', () => {
  const rows = [
      [0, 1, 5],
      [1, 2, 5],
      [3, 2, 1],
      [4, 0, 0],
    ],
    S = smooth(rows, 4);
  assert.equal(S.length, 13);
  rows.forEach((r, i) => S[i * 4].forEach((v, k) => assert.ok(Math.abs(v - r[k]) < 1e-9)));
  for (const s of S) {
    assert.ok(s[1] >= 0 && s[1] <= 2 + 1e-9);
    assert.ok(s[2] >= 0 && s[2] <= 5 + 1e-9);
  }
});
test('every job with a uniform has one that can be sewn', () => {
  for (const [role, suit] of Object.entries(DRESS))
    if (suit !== 'warden') assert.ok(kitOf(suit) > 0, role + ' ' + suit);
  for (let k = 1; k < KITS.length - 1; k++) assert.ok(FRAGMENT.includes('k==' + k + ')'), KITS[k]);
});
test('clothes on days off belong to the person, and differ between people', () => {
  const prints = new Set(),
    extras = new Set();
  for (let i = 0; i < 2000; i++) {
    const s = i / 20,
      a = casual(s);
    assert.deepEqual(a, casual(s));
    assert.ok(PRINTS[a.print] && (a.extra === null || EXTRAS.includes(a.extra)));
    prints.add(a.print);
    extras.add(a.extra);
  }
  assert.equal(prints.size, PRINTS.length);
  assert.equal(extras.size, EXTRAS.length + 1);
});
test('mouldings take the place of a box: one unit in size, closed, and without holes in their numbers', () => {
  for (const [k, g] of Object.entries(masonry())) {
    const p = g.attributes.position;
    assert.ok(g.attributes.uv, k);
    for (const a of [p, g.attributes.normal]) for (const v of a.array) assert.ok(Number.isFinite(v), k);
    if (/fan|dish|louver/.test(k)) continue;
    g.computeBoundingBox();
    for (const c of 'xyz') {
      assert.ok(Math.abs(g.boundingBox.min[c] + 0.5) < 1e-6 && Math.abs(g.boundingBox.max[c] - 0.5) < 1e-6, k + c);
    }
    const n = g.toNonIndexed().attributes.position,
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3();
    let v = 0;
    for (let i = 0; i < n.count; i += 3)
      v += a.fromBufferAttribute(n, i).dot(b.fromBufferAttribute(n, i + 1).cross(c.fromBufferAttribute(n, i + 2))) / 6;
    assert.ok(v > 0.3 && v <= 1.0001, k + ' ' + v);
  }
});
test('only pieces that would leave a visible shadow are drawn into the shadow map, and none gets lost', () => {
  assert.ok(casts('box', [4, 3, 0.3]) && casts('trunk', [0.3, 4, 0.3]) && casts('m_crown', [3, 0.3, 0.4]));
  assert.ok(
    !casts('box', [4, 0.06, 0.06]) &&
      !casts('ball', [0.14, 0.13, 0.14]) &&
      !casts('m_sill', [3, 0.3, 0.3]) &&
      !casts('v_taxi_trim', [2, 2, 5]),
  );
  const g = new THREE.BoxGeometry(1, 1, 1),
    e = (i, w, h, d) => ({
      index: i,
      n: i,
      matrix: new THREE.Matrix4().makeRotationY(i).scale(new THREE.Vector3(w, h, d)),
    }),
    b = { geometry: 'box', entries: [e(0, 0.05, 2, 0.05), e(1, 3, 3, 0.3), e(2, 0.1, 0.1, 0.1), e(3, 1, 1, 1)] };
  assert.equal(sortCasters(b, g), 2);
  assert.deepEqual(
    b.entries.map((q) => q.n),
    [1, 3, 0, 2],
  );
  assert.deepEqual(
    b.entries.map((q) => q.index),
    [0, 1, 2, 3],
  );
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 4);
  m.castShadow = true;
  limitShadow(m, 2);
  m.onBeforeShadow();
  assert.equal(m.count, 2);
  m.onAfterShadow();
  assert.equal(m.count, 4);
  const o = new THREE.InstancedMesh(g, m.material, 4);
  o.castShadow = true;
  limitShadow(o, 0);
  assert.equal(o.castShadow, false);
});
import { call as sendLift, MARKS, BOARD, PAD } from '../dist/buildings/basement.js';
import { CHAMBER, LIFT, inBasement, below as underneath } from '../dist/world/ground.js';
import { slot, inLine, stepAside, choose, rival } from '../dist/invasion/squad.js';

test('the lift to the basement waits for soldiers, but not for ever, and does not leave with nobody on it', () => {
  const l = (o) =>
    sendLift({ at: 'top', home: 'top', armed: true, on: true, waiting: 0, boarding: 0, aboard: 0, patience: 4, ...o });
  assert.equal(l({}), 'bottom');
  assert.equal(l({ at: 'bottom' }), 'top');
  assert.equal(l({ at: null }), null, 'it is moving');
  assert.equal(l({ armed: false }), null, 'the player has only just arrived');
  assert.equal(l({ boarding: 2 }), null);
  assert.equal(l({ boarding: 2, patience: 0 }), 'bottom');
  assert.equal(l({ on: false }), null);
  assert.equal(l({ on: false, waiting: 2 }), 'bottom', 'soldiers are on the other level');
});
test('the basement is a closed room under the embassy: ground to stand on, walls, and no view out', () => {
  const y = CHAMBER.floor;
  for (const [x, z] of [...MARKS, [LIFT.x + 4, LIFT.z]]) {
    assert.ok(inBasement(x, y + 1, z));
    assert.ok(Math.abs(groundAt(x, z, y + 0.1) - y) < 0.2);
    assert.ok(!walled(x, y + 0.1, z, 0.3));
  }
  assert.ok(walled(CHAMBER.x1 - 0.1, y + 0.1, PAD.z, 0.3));
  assert.ok(walled(PAD.x, y + 0.1, CHAMBER.z0 + 0.1, 0.3));
  assert.ok(CHAMBER.top < LIFT.top - 1, 'a ceiling below the floor of the office');
  assert.ok(!seeThrough(PAD.x, y + 1, PAD.z, PAD.x, LIFT.top + 1.5, PAD.z));
  assert.ok(seeThrough(PAD.x, y + 1, PAD.z, PAD.x - 3, y + 1, PAD.z));
  for (const [x, z] of BOARD) assert.ok(Math.abs(x - LIFT.x) < LIFT.half && Math.abs(z - LIFT.z) < LIFT.half);
});
test('soldiers walk beside and behind the player, whichever way they go', () => {
  for (const yaw of [0, 1, 2.5, -2]) {
    const f = [-Math.sin(yaw), -Math.cos(yaw)];
    const at = Array.from({ length: CAP }, (_, i) => slot(i, 10, 20, yaw));
    for (const [x, z] of at) assert.ok((x - 10) * f[0] + (z - 20) * f[1] < 0, 'never in front');
    for (let i = 0; i < CAP; i++)
      for (let j = 0; j < i; j++) assert.ok(Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]) > 1);
  }
  const [x, z] = slot(0, 0, 0, 0);
  assert.ok(x > 0 && z > 0, 'facing north, the leader is to the east and behind');
});
test('nobody shoots through a friend, and soldiers leave the player’s line of fire', () => {
  const a = { x: 0, z: 0 },
    b = { x: 0, z: -20 };
  assert.ok(inLine(a, b, { x: 0.3, z: -8 }));
  assert.ok(!inLine(a, b, { x: 1.2, z: -8 }));
  assert.ok(!inLine(a, b, { x: 0, z: 3 }), 'behind');
  assert.ok(!inLine(a, b, { x: 0, z: -24 }), 'beyond');
  const pl = { x: 0, z: 0, yaw: 0 };
  assert.equal(stepAside(pl, { x: 0, z: 4 }), null);
  assert.equal(stepAside(pl, { x: 3, z: -5 }), null);
  assert.equal(stepAside(pl, { x: 0.3, z: -30 }), null);
  for (const x of [-0.4, 0.4]) {
    const s = stepAside(pl, { x, z: -5 });
    assert.ok(Math.sign(s[0]) === Math.sign(x) && Math.abs(s[1]) < 1e-9);
  }
  const e = stepAside({ x: 0, z: 0, yaw: -Math.PI / 2 }, { x: 5, z: 0.4 });
  assert.ok(e && e[1] > 0, 'also when the player faces east');
});
test('soldiers take the nearest enemy in sight, or the one they were told; wardens turn on whoever is closer', () => {
  const A = {},
    B = {},
    C = {},
    L = [
      { q: A, d: 20, seen: true },
      { q: B, d: 8, seen: false },
      { q: C, d: 18, seen: true },
    ];
  assert.equal(choose(L), C);
  assert.equal(choose(L, A), A, 'no change of mind for two metres');
  assert.equal(choose(L, null, A), A);
  assert.equal(choose(L, null, B), C, 'not through a wall');
  assert.equal(choose([]), null);
  assert.equal(rival(L, 30), C);
  assert.equal(rival(L, 10), null, 'the player is nearer');
});

// Capture and the prison.
test('nobody is in prison twice, leaders are not replaced, and names of the dead and the captured stay taken', () => {
  const a = new Army();
  assert.equal(a.recruit(), 'Trooper Two');
  a.jail({ name: 'Trooper Two' });
  a.jail({ name: 'Trooper Two' });
  assert.equal(a.held.length, 2, 'and Kowalski, from the start');
  a.dead.push('Trooper Three');
  assert.equal(a.recruit(['Trooper Four']), 'Trooper Five');
  a.jail({ name: 'Sergeant Okafor', leader: true });
  const b = new Army(JSON.parse(JSON.stringify(a.pack())));
  assert.deepEqual(b.pack(), a.pack());
  assert.ok(b.has('Sergeant Okafor'));
  assert.equal(b.release('Sergeant Okafor').leader, true);
  assert.ok(!b.has('Sergeant Okafor'));
  assert.equal(b.release('Nobody'), null);
  for (const bad of [undefined, null, {}, { held: 'x', dead: 3 }, { held: [null, { name: 4 }] }])
    assert.deepEqual(new Army(bad).pack(), {
      held: [{ name: 'Tiny Kowalski', leader: true, team: 1 }],
      dead: [],
      found: ['okafor'],
    });
});
test('a leader joins when found, and stays found; whoever is freed from the prison is found', () => {
  const a = new Army();
  assert.equal(a.release('Tiny Kowalski').team, 1);
  assert.deepEqual(a.found, ['okafor', 'kowalski']);
  const b = new Army(JSON.parse(JSON.stringify(a.pack())));
  assert.ok(!b.has('Tiny Kowalski'), 'not back in the cell');
  b.jail({ name: 'Tiny Kowalski', leader: true, team: 1 });
  assert.ok(new Army(b.pack()).found.includes('kowalski'));
  assert.deepEqual(new Army({ found: ['vex', 'nobody'] }).found, ['okafor', 'vex']);
});
test('the beam brings one squad for every leader who was found, and never more than the city holds', () => {
  assert.deepEqual(missing([], ['okafor']), [
    { team: 0, leader: true },
    { team: 0, leader: false },
    { team: 0, leader: false },
    { team: 0, leader: false },
  ]);
  const all = TEAMS.map((t) => t.id),
    L = missing([], all);
  assert.equal(
    L.length,
    TEAMS.reduce((n, t) => n + t.size, 0),
  );
  assert.ok(L.length <= CAP);
  assert.equal(L.filter((q) => q.leader).length, 4);
  assert.deepEqual(missing(L, all), []);
  assert.ok(!missing([], ['okafor'], ['Sergeant Okafor']).some((q) => q.leader), 'not a leader who is in prison');
  assert.ok(BOARD.length >= LIFTED);
  assert.equal(teamOf('vex'), 2);
});
test('rockets are never fired close to a friend, or to whoever fires', () => {
  const a = { x: 0, z: 0 },
    t = { x: 0, z: 20 };
  assert.ok(clearOf(a, t, [{ x: 0, z: 5 }]));
  assert.ok(!clearOf(a, t, [{ x: 3, z: 17 }]));
  assert.ok(!clearOf(a, { x: 0, z: 6 }, []));
});
test('a click from above finds the ground, also on a hill, and a squad is where most of it stands', () => {
  const g = ground({ x: 0, y: 50, z: 0 }, { x: 0, y: -1 / Math.SQRT2, z: -1 / Math.SQRT2 });
  assert.ok(Math.abs(g.z + 50) < 1e-6 && Math.abs(g.y) < 1e-6);
  assert.equal(ground({ x: 0, y: 50, z: 0 }, { x: 0, y: 0.1, z: -1 }), null);
  assert.ok(
    Math.abs(ground({ x: 0, y: 50, z: 0 }, { x: 0, y: -1 / Math.SQRT2, z: -1 / Math.SQRT2 }, () => 10).z + 40) < 1e-6,
  );
  assert.equal(middle([]), null);
  assert.deepEqual(
    middle([
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 90, y: 0, z: 0 },
    ]),
    { x: 1, y: 0, z: 0 },
  );
  const L = apart([
    [100, 100],
    [104, 96],
    [110, 108],
    [400, 100],
  ]);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < i; j++) assert.ok(Math.abs(L[i][0] - L[j][0]) >= 92 || Math.abs(L[i][1] - L[j][1]) >= 30);
  assert.deepEqual(L[3], [400, 100]);
});
test('a rescue is likelier with more soldiers and a leader, never certain, and never kills a leader', () => {
  assert.equal(chances(1, true), 0);
  assert.ok(chances(2, false) < chances(4, false) && chances(4, false) < chances(4, true));
  assert.ok(chances(20, true) < 1);
  const team = [{ name: 'Sergeant Okafor', leader: true }, { name: 'A' }, { name: 'B' }, { name: 'C' }];
  let q = 5;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  let won = 0;
  for (let i = 0; i < 400; i++) {
    const o = raid(team, r);
    won += o.won;
    assert.equal(o.back.length + o.jailed.length + o.dead.length, 4);
    assert.ok(!o.dead.some((p) => p.leader));
    if (o.won) assert.equal(o.jailed.length, 0);
  }
  assert.ok(Math.abs(won / 400 - chances(4, true)) < 0.08);
});
const jail = (detail = true) => {
  const l = prisonLayout(54, { name: 'Market Quarter' }),
    ch = {
      key: PRISON.key,
      detail,
      l,
      parts: [],
      floors: [],
      colliders: [],
      buildings: [],
      r: () => 0.5,
      ns: '',
      nsCount: 0,
    },
    none = () => {};
  const E = {
    rand: (s) => () => ((s = (Math.imul(s ^ (s >>> 15), 2246822507) + 1) | 0) >>> 0) / 4294967296,
    part(ch, name, x, y, z, w, h, d, color, o = {}) {
      const p = {
        id: ch.key + ':' + (ch.ns ? ch.ns + ch.nsCount++ : ch.parts.length),
        name,
        x,
        y,
        z,
        w,
        h,
        d,
        b: o.b,
        entries: [],
        solid: o.solid !== false,
      };
      ch.parts.push(p);
      return p;
    },
    shape: none,
    box: none,
    collider: none,
    sign: none,
    addLight: none,
    hangDoor: none,
  };
  const b = buildPrison(E, ch, l);
  ch.spots = b.fit?.() || [];
  return ch;
};
test('the prison has a cell for every prisoner, pieces with names of their own, and room to stand in front of each cell', () => {
  for (const detail of [true, false]) {
    const ch = jail(detail),
      ids = ch.parts.map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(
      ids.every((i) => i.startsWith(PRISON.key + ':prison/')),
      ids.find((i) => !i.startsWith(PRISON.key + ':prison/')),
    );
    assert.ok(ch.parts.every((p) => Math.max(Math.abs(p.x - ch.l.x) + p.w / 2, Math.abs(p.z - ch.l.z) + p.d / 2) < 19));
  }
  const ch = jail(),
    solid = ch.parts.filter((p) => p.solid),
    free = (x, z) =>
      !solid.some(
        (p) =>
          p.y - p.h / 2 < 1.6 &&
          Math.abs(p.x - ch.l.x - x) < p.w / 2 + 0.25 &&
          Math.abs(p.z - ch.l.z - z) < p.d / 2 + 0.25,
      );
  assert.equal(ch.cells.length, 7);
  const at = Array.from({ length: ROOM }, (_, n) => berth(n));
  assert.equal(new Set(at.map((b) => b.x + ',' + b.z)).size, ROOM);
  for (const b of at) {
    assert.ok(free(b.x, b.z), 'cell ' + b.cell);
    assert.ok(forbidden(b.x, b.z));
  }
  for (const c of ch.cells) assert.ok(free(c.x - ch.l.x, c.front - ch.l.z + 1));
  assert.ok(free(DESK.x, DESK.z + 0.4) && !forbidden(DESK.x, DESK.z));
  assert.ok(ch.spots.filter((s) => s.guard).length >= 4);
  for (const s of ch.spots.filter((s) => s.guard)) assert.ok(free(s.x - ch.l.x, s.z - ch.l.z));
  assert.ok(!inEstate(PRISON.ix, PRISON.iz));
});
test('a wagon finds its way to the prison from far away', () => {
  const to = kerbs(PRISON.ix, PRISON.iz).find((k) => k.axis === 'x' && k.line === PRISON.iz);
  for (const [ix, iz] of [
    [0, 0],
    [6, -1],
    [-9, 2],
    [0, 13],
    [3, -7],
  ])
    for (const from of kerbs(ix, iz))
      if (street(from.axis, from.line, from.dir > 0 ? from.k : from.k + 1))
        assert.ok(directions(from, to, street, 60), ix + ',' + iz);
});

test('what is found out in the base decides the battle, and a failed invasion costs part of it', () => {
  const w = new Campaign();
  assert.equal(w.limit(16), CROWDED);
  assert.ok(w.shield);
  assert.equal(w.tanks(), 3);
  assert.ok(w.mark('tanks0'));
  assert.ok(!w.mark('tanks0'), 'only once');
  assert.ok(!w.mark('nonsense'));
  assert.equal(w.tanks(), 2);
  assert.ok(!w.ready('tanks'));
  w.mark('tanks1');
  w.mark('tanks2');
  assert.ok(w.ready('tanks'));
  const few = w.troops();
  w.mark('cells0');
  assert.ok(w.troops() > few);
  const g = w.garrison(9);
  w.mark('codes');
  assert.ok(w.garrison(9) < g);
  w.mark('core');
  w.mark('plans');
  assert.ok(w.shield, 'it holds until the signal');
  w.phase = 'war';
  assert.ok(!w.shield);
  assert.equal(w.limit(16), 16);
  const back = new Campaign(JSON.parse(JSON.stringify(w.pack())));
  assert.deepEqual(back.pack(), w.pack());
  w.fail();
  assert.ok(w.shield && w.phase === 'quiet' && w.has('codes') && w.has('plans') && !w.has('core') && w.tanks() === 1);
  assert.deepEqual(new Campaign({ done: ['x', 'core', 'core'], phase: 'odd', reserve: -4 }).pack(), {
    done: ['core'],
    phase: 'quiet',
    taken: [],
    tries: 0,
    reserve: 0,
    rule: null,
    guard: {},
    turned: [],
    general: false,
    gloat: false,
  });
});
test('everything to do in the base is inside its house, and every plan can be finished there', () => {
  for (const q of POINTS) {
    const c = CAMPS.find((c) => c.id === q.camp);
    assert.ok(c, q.id);
    assert.ok(Math.abs(q.at[0]) < 14 && q.at[1] > -13.5 && q.at[1] < c.z1, q.id);
  }
  for (const k in PLANS)
    assert.equal(
      POINTS.filter((q) => q.id === k || (q.id.startsWith(k) && /^\d$/.test(q.id.slice(k.length)))).length,
      PLANS[k].n,
      k,
    );
  const c = CAMPS[1];
  assert.equal(campAt(c.ix, c.iz), c);
  assert.equal(campAt(5, 5), null);
  assert.equal(zone(c, 0, 0), 'command');
  assert.equal(zone(c, 0, 12), 'base');
  assert.equal(zone(CAMPS[0], 0, 0), 'base');
  assert.equal(zone(c, 0, 25), null);
});

test('City Hall is hardest while everything else is theirs, and preparation makes every place easier', () => {
  const w = new Campaign(),
    hall = FRONTS.find((p) => p.id === 'hall'),
    rest = FRONTS.filter((p) => p !== hall).map((p) => p.id);
  assert.ok(guards(hall, [], w) > guards(hall, rest, w));
  for (const p of FRONTS) assert.ok(guards(p, [], w) >= 2);
  assert.equal(
    FRONTS.reduce((a, p) => a + armour(p.id, w), 0),
    3,
  );
  const before = guards(hall, [], w);
  w.mark('codes');
  w.mark('tanks1');
  assert.ok(guards(hall, [], w) < before);
  assert.equal(
    FRONTS.reduce((a, p) => a + armour(p.id, w), 0),
    2,
  );
});
test('a squad fighting alone: more soldiers and fewer defenders help, everybody is accounted for, and leaders never die', () => {
  const team = (n) => Array.from({ length: n }, (_, i) => ({ name: 'T' + i, leader: !i, team: 0 }));
  assert.equal(chance(team(1), 3, 0), 0);
  assert.ok(chance(team(6), 5, 0) > chance(team(3), 5, 0));
  assert.ok(chance(team(6), 5, 0) > chance(team(6), 9, 0));
  assert.ok(chance(team(6), 5, 1) < chance(team(6), 5, 0));
  const gun = team(4).map((q) => ({ ...q, team: 2 }));
  assert.ok(chance(gun, 5, 1) > chance(team(4), 5, 1), 'rockets are for tanks');
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 300; i++) {
    const o = assault(team(5), 6, 0, r);
    assert.equal(o.back.length + o.jailed.length + o.dead.length, 5);
    assert.ok(!o.dead.some((q) => q.leader));
    assert.ok(o.won ? o.left === 0 && !o.jailed.length : o.left > 0 && o.left <= 6);
  }
  assert.ok(!standing({ field: 0, away: 0, reserve: 0, ready: 0 }));
  for (const k of ['field', 'away', 'reserve', 'ready'])
    assert.ok(standing({ field: 0, away: 0, reserve: 0, ready: 0, [k]: 1 }), k);
});
test('governing: every decree has a kind way out, unrest settles by the way of governing, and it can end in a revolt', () => {
  for (const d of DECREES) {
    assert.equal(d.options.length, 3);
    assert.ok(
      d.options.some((o) => o[1] < 0),
      d.ask,
    );
  }
  const r = new Rule();
  r.unrest = 60;
  for (let i = 0; i < 4000; i++) r.tick(1);
  assert.ok(Math.abs(r.unrest - STYLES.light.rest) < 0.1);
  r.style = 'firm';
  for (let i = 0; i < 4000; i++) r.tick(1);
  assert.ok(Math.abs(r.unrest - STYLES.firm.rest) < 0.1);
  const kind = new Rule(),
    hard = new Rule({ style: 'firm' });
  for (const d of DECREES) {
    const by = (f) => d.options.reduce((b, o, i) => (f(o[1], d.options[b][1]) ? i : b), 0);
    kind.sign(by((a, b) => a < b));
    hard.sign(by((a, b) => a > b));
  }
  assert.ok(kind.unrest < 10 && !kind.revolt);
  assert.ok(hard.unrest > 90);
  assert.ok(kind.quiet() && !kind.quiet(), 'said once');
  assert.deepEqual(new Rule(JSON.parse(JSON.stringify(hard.pack()))).pack(), hard.pack());
  assert.ok(rebels(0) >= 2 && rebels(100) > rebels(20) && rebels(100) <= 7);
  assert.ok(!TRUE.some((l) => FALSE.includes(l)));
  for (const S of RULED) assert.ok(START + lasts(S) / 60 < 14);
});

test('they come back: guards hold a place sometimes, nobody never does, and codes make the attack smaller', () => {
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    rate = (k, n) => {
      let h = 0;
      for (let i = 0; i < 600; i++) {
        const o = repel(k, n, r);
        assert.ok(o.lost >= 0 && o.lost <= k);
        if (!o.held) assert.equal(o.lost, k);
        h += o.held;
      }
      return h / 600;
    };
  assert.equal(rate(0, 3), 0);
  assert.ok(rate(2, 5) > 0.45 && rate(2, 5) < 0.9);
  assert.ok(rate(4, 5) > rate(2, 5) && rate(2, 3) > rate(2, 8));
  assert.ok(wave(4, false) > wave(1, false) && wave(4, true) < wave(4, false));
  assert.equal(placeOf('gate').id, 'gate');
  for (const p of FRONTS) assert.ok(p.bonus);
});
test('a retreat keeps what a defeat loses, and only a defeat is boasted about', () => {
  const make = () => {
      const w = new Campaign();
      for (const k of ['core', 'key', 'tanks0', 'cells0', 'plans']) w.mark(k);
      w.phase = 'war';
      w.taken = ['plaza'];
      w.guard = { plaza: 2 };
      w.general = true;
      return new Campaign(JSON.parse(JSON.stringify(w.pack())));
    },
    a = make(),
    b = make();
  assert.deepEqual(a.guard, { plaza: 2 });
  a.fail(true);
  b.fail();
  for (const w of [a, b]) {
    assert.equal(w.phase, 'quiet');
    assert.deepEqual([w.taken, w.guard, w.general, w.has('core'), w.has('plans')], [[], {}, false, false, true]);
  }
  assert.ok(a.has('key') && a.has('cells0') && a.has('tanks0') && !a.gloat);
  assert.ok(!b.has('key') && !b.has('cells0') && b.gloat);
  for (const S of GLOAT) assert.ok(START + lasts(S) / 60 < 14);
});

import {
  fly,
  lead as aim,
  chase as homing,
  blur,
  record,
  ahead as nose,
  SPEED as WINGS,
  CLOUDS,
} from '../dist/invasion/flight.js';
import {
  GATES as LOCKS,
  TUNNEL,
  CORE as REACTOR,
  MOUTH,
  END as TUBE,
  RIM,
  CHAMBER as DOME,
  HOME as SKYSHIP,
  bend as winding,
  hits as strikes,
  confine,
  bump as hull,
  fire as flames,
  ESCAPE as DEADLINE,
  skin as shell,
} from '../dist/invasion/mothership.js';
test('the ship gets up to speed, boosts until the boost is empty, stops by itself and turns the short way', () => {
  const none = { forward: 0, side: 0, lift: 0, boost: false, yaw: 0, pitch: 0 },
    go = (s, i, t) => {
      for (let k = 0; k < t * 60; k++) s = fly(s, { ...none, ...i }, 1 / 60);
      return s;
    },
    rest = { yaw: 0, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, fuel: 1, spent: false };
  assert.ok(Math.abs(-go(rest, { forward: 1 }, 5).vz - WINGS.ahead) < 0.5);
  const b = go(rest, { forward: 1, boost: true }, 3);
  assert.ok(-b.vz > WINGS.boost * 0.95 && b.fuel < 0.4);
  const dry = go(rest, { forward: 1, boost: true }, 4.4);
  assert.ok(dry.spent && !dry.burn);
  assert.ok(go(b, {}, 6).fuel > b.fuel);
  const s = go(b, {}, 5);
  assert.ok(Math.hypot(s.vx, s.vy, s.vz) < 0.1);
  assert.ok(go(rest, { lift: 1 }, 3).vy > 20);
  const t = go({ ...rest, yaw: 3 }, { yaw: -3 }, 1);
  assert.ok(Math.abs(Math.abs(t.yaw) - 3) < 0.05);
  assert.ok(go(rest, { yaw: 1.5 }, 0.1).yaw < 0.4, 'not at once');
});
test('shots are led to where the target will be, and missiles turn only so fast', () => {
  const q = { x: 100, y: 20, z: 0 },
    w = { x: 0, y: 5, z: 30 },
    a = aim({ x: 0, y: 0, z: 0 }, q, w, 250);
  assert.ok(a.t > 0 && Math.abs(Math.hypot(a.x, a.y, a.z) - 250 * a.t) < 0.01);
  const far = aim({ x: 0, y: 0, z: 0 }, q, { x: 400, y: 0, z: 0 }, 250);
  assert.deepEqual([far.x, far.y, far.z], [100, 20, 0]);
  const d = { x: 0, y: 0, z: -1 };
  let e = homing(d, 1, 0, 0, 0.1);
  assert.ok(Math.abs(Math.acos(-e.z) - 0.1) < 1e-6 && Math.abs(Math.hypot(e.x, e.y, e.z) - 1) < 1e-6);
  for (let i = 0; i < 20; i++) e = homing(e, 1, 0, 0, 0.1);
  assert.ok(e.x > 0.999);
  assert.ok(homing(d, 0, 0, 1, 0.1).z > -1, 'also straight behind');
  assert.equal(blur(CLOUDS), 1);
  assert.equal(blur(CLOUDS + 60), 0);
  assert.deepEqual(record({ downed: -1, best: 'x', kills: 2 }), { downed: 0, best: 0, kills: 2, taken: 0 });
  assert.deepEqual(
    nose(0, 0).map((v) => Math.round(v) + 0),
    [0, 0, -1],
  );
});
test('every gate in the mothership can be passed by a ship, but not blindly', () => {
  for (const g of LOCKS) {
    let gap = 0,
      shut = 0;
    for (let t = 0; t < 40; t += 0.1) {
      let way = false;
      for (let r = 0; r <= TUNNEL - 3; r += 1.5)
        for (let a = 0; a < 6.28; a += 0.4) way ||= !strikes(g, t, Math.cos(a) * r, Math.sin(a) * r, 3);
      way ? gap++ : shut++;
    }
    assert.ok(gap > 150, g.kind + ' at ' + g.z);
    assert.ok(g.z < RIM && g.z > TUBE);
  }
  for (const kind of ['bar', 'cross', 'half', 'iris', 'slit']) assert.ok(LOCKS.some((g) => g.kind === kind));
  let middle = 0;
  for (const g of LOCKS) if (strikes(g, 0, 0, 0, 3)) middle++;
  assert.ok(middle > LOCKS.length / 2);
});
test('nothing leaves the tunnel through its wall, and the hull stops a ship outside', () => {
  for (let z = RIM; z > TUBE; z -= 5) {
    const [x, y] = winding(z),
      [a, b] = winding(z - 5);
    assert.ok(Math.hypot(a - x, b - y) < 4, 'gentle bends');
    assert.equal(confine(x, y, z, 3), null);
    const c = confine(x + TUNNEL, y, z, 3);
    assert.ok(c.deep > 2.9 && c.x < -0.99);
  }
  assert.equal(confine(0, 0, TUBE, 3), null);
  assert.equal(confine(0, 0, REACTOR + 40, 3), null);
  assert.ok(confine(DOME, 0, REACTOR, 3).deep > 0);
  assert.equal(hull(0, 200, 0, 3), null);
  assert.ok(hull(0, shell(0)[1], 0, 3).y > 0);
  assert.ok(hull(100, shell(100)[0] - 1, 0, 3).y < 0);
  assert.equal(hull(0, 0, MOUTH + 20, 3), null);
  assert.ok(SKYSHIP.y + shell(0)[0] > CLOUDS + 100, 'well above the clouds');
});
test('the fire can be outrun with boost, and catches whoever dawdles', () => {
  assert.equal(flames(0), REACTOR);
  for (let s = 0; s < 30; s++) assert.ok(flames(s + 1) >= flames(s));
  assert.ok(DEADLINE > 15 && DEADLINE < 35);
  const way = MOUTH - REACTOR;
  assert.ok(way / WINGS.boost < DEADLINE - 6);
  assert.ok(way / (WINGS.ahead * 0.65) > DEADLINE);
});

import {
  bent,
  refold,
  across as stepOver,
  polar,
  place as putAt,
  nightly,
  record as folds,
  AXIS,
  SIDES as ROUND,
  TURN,
  CELL as ROW,
} from '../dist/story/fold.js';
test('the folded city closes: every street stays joined, and twelve rows make one round', () => {
  for (const a of [0, 0.2, TURN])
    for (let d = -6; d < 6; d++) {
      const p = bent(d, a),
        q = bent(d + 1, a),
        h = ROW / 2;
      assert.ok(
        Math.hypot(
          p.x + h * Math.cos(p.turn) - q.x + h * Math.cos(q.turn),
          p.y + h * Math.sin(p.turn) - q.y + h * Math.sin(q.turn),
        ) < 1e-9,
      );
    }
  const flat = bent(3, 0);
  assert.deepEqual([flat.x, flat.y], [3 * ROW, 0]);
  const round = bent(ROUND, TURN);
  assert.ok(Math.hypot(round.x, round.y) < 1e-9);
  const top = bent(ROUND / 2, TURN);
  assert.ok(Math.abs(top.x) < 1e-9 && Math.abs(top.y - 2 * AXIS) < 1e-9);
});
test('in the tube, down is always the nearest street, and places survive being measured round and round', () => {
  assert.equal(refold(5, 10)[0], 0);
  const [d, u, y] = refold(0, AXIS + 20);
  assert.equal(Math.abs(d), ROUND / 2);
  assert.ok(Math.abs(u) < 1e-9 && Math.abs(y - (AXIS - 20)) < 1e-9);
  assert.equal(refold(26, 60)[0], 1);
  assert.equal(refold(-26, 60)[0], -1);
  for (const n of [-5, 1, 6]) {
    const [a, b] = stepOver(4, 30, n),
      [c, e] = stepOver(a, b, -n);
    assert.ok(Math.hypot(c - 4, e - 30) < 1e-9);
  }
  for (let a = -3; a < 3.1; a += 0.37) {
    const q = putAt(a, 60),
      p = polar(q.row, q.u, q.y);
    assert.ok(Math.abs(p.a - a) < 1e-9 && Math.abs(p.r - 60) < 1e-9 && q.row >= -6 && q.row <= 5);
  }
  assert.ok(nightly(23) && nightly(1) && !nightly(12));
  assert.deepEqual(folds('x'), { own: false, seen: false });
});

import {
  foothold,
  Strider,
  allowed as mayTread,
  visiting,
  record as giants,
  SPEED as PACE,
  S as GIANT,
  HOMES as SOLES,
} from '../dist/story/giant.js';
test('Upper Management only treads on streets, and always keeps three feet on the ground', () => {
  const street = (x, z) =>
    [x, z].some(
      (v) => Math.abs((((v - 27) % 54) + 54) % 54) < 1e-6 || Math.abs(((((v - 27) % 54) + 54) % 54) - 54) < 1e-6,
    );
  for (const [x, z] of [
    [0, 0],
    [13, -40],
    [-300, 77],
  ])
    assert.ok(street(...foothold(x, z)));
  for (const sp of [PACE.visit, PACE.run]) {
    const w = new Strider(),
      b = { x: 0, z: 0, yaw: 0.4 },
      v = { x: Math.sin(0.4) * sp, z: Math.cos(0.4) * sp, w: 0 };
    w.plant(b, () => 0);
    let steps = 0,
      worst = 0;
    for (let t = 0; t < 60; t += 0.05) {
      b.x += v.x * 0.05;
      b.z += v.z * 0.05;
      steps += w.update(0.05, b, v, () => 0).length;
      assert.ok(w.standing >= 3);
      w.feet.forEach((f, i) => {
        if (f.k >= 1) {
          assert.ok(street(f.x, f.z));
          const h = w.home(i, b);
          worst = Math.max(worst, Math.hypot(f.x - h[0], f.z - h[1]));
        }
      });
    }
    assert.ok(steps > 30);
    assert.ok(worst < 75, 'legs are long enough: ' + worst);
  }
  assert.equal(SOLES.length, 6);
  assert.ok(GIANT > 100);
});
test('Upper Management stamps where told, stays off the embassy hill and keeps office hours', () => {
  const w = new Strider(),
    b = { x: 0, z: 0, yaw: 0 },
    v = { x: 0, z: 0, w: 0 };
  w.plant(b, () => 0);
  w.stamp = { x: 10, z: 44 };
  let hit = null;
  for (let i = 0; i < 60 && hit === null; i++)
    for (const n of w.update(0.05, b, v, () => 0)) if (w.feet[n].slam) hit = w.feet[n];
  assert.deepEqual([hit.x, hit.z, hit.y], [10, 44, 0]);
  assert.ok(!mayTread(0, 7 * 54) && mayTread(0, 0) && mayTread(400, 378));
  assert.ok(visiting(15) && !visiting(18) && !visiting(12));
  assert.deepEqual(giants(null), { own: false, stamps: 0 });
});

import {
  light as lampAt,
  choose as brightest,
  carLights,
  MAX as LAMPS,
  FAR as DARK,
} from '../dist/render/nightlights.js';
test('after dark only the nearest lights in view are drawn, and none pops in or out', () => {
  const eye = { x: 0, y: 2, z: 0, dx: 0, dy: 0, dz: -1 },
    at = (z, r = 15) => lampAt(0, 4, z, r, 0xffffff, 1);
  assert.equal(
    brightest([at(40), at(5), at(-10)], eye).length,
    2,
    'behind the camera, but close enough to shine past it',
  );
  assert.equal(brightest([at(-DARK - 40)], eye).length, 0);
  assert.equal(brightest([at(-80, 5)], eye).length, 0, 'a small one is gone sooner');
  const row = Array.from({ length: LAMPS + 40 }, (_, i) => at(-i * 0.5)),
    got = brightest(row, eye);
  assert.ok(got.length <= LAMPS);
  for (let i = 1; i < got.length; i++) assert.ok(got[i].k <= got[i - 1].k);
  assert.equal(got[0].k, 1);
  assert.ok(got.at(-1).k < 0.1, 'the last one has all but faded');
});
test('cars shine forwards, glow red behind, and a siren changes sides', () => {
  const c = { x: 0, y: 0, z: 0, yaw: 0 },
    [head, tail] = carLights(c, 4.5);
  assert.ok(head.z < -2 && head.dz < -0.9 && head.cone > 0);
  assert.ok(tail.z > 2 && tail.cone === -1);
  assert.ok(carLights(c, 4.5, [], { brake: true })[1].power > tail.power);
  const s = [0, 1].map((blink) => carLights(c, 4.5, [], { siren: true, blink })[2]);
  assert.ok(s[0].x * s[1].x < 0);
  assert.notEqual(s[0].color, s[1].color);
});

import { boxes, ring, VIEW as BEYOND } from '../dist/world/skyline.js';
test('houses beyond the loaded blocks are as tall as the real ones, and stand only where nothing is loaded', () => {
  for (const [style, n] of [
    ['stone', 4],
    ['glass', 3],
    ['glass', 10],
  ]) {
    const L = boxes(style, n, 4.35, 3.4);
    let y = 0;
    for (const [a, h] of L) {
      assert.ok(Math.abs(a - y) < 1e-9);
      y = a + h;
    }
    assert.ok(Math.abs(y - (4.35 + (n - 1) * 3.4)) < 1e-9);
  }
  assert.equal(boxes('glass', 10, 4.35, 3.4).length, 3);
  const near = (i, j) => Math.max(Math.abs(i - 2), Math.abs(j + 1)) <= 3,
    R = ring(2, -1, BEYOND, near);
  assert.ok(R.length > 60);
  assert.ok(R.every(([i, j]) => !near(i, j) && Math.hypot(i - 2, j + 1) <= BEYOND + 0.4));
  assert.equal(new Set(R.map(String)).size, R.length);
});

import { sheet } from '../dist/world/water.js';
import { WATER as LEVEL, landY as bedAt, riverV, along } from '../dist/world/ground.js';
test('a sheet of water faces the sky, however its lines run, and knows how deep it is', () => {
  const up = ({ P, I }) => {
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3],
        y = (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]);
      if (y < -1e-9) return false;
    }
    return I.length > 0;
  };
  for (const at of [(u, v) => [u, v], (u, v) => [v, u], (a, r) => [Math.cos(a) * r, Math.sin(a) * r]])
    assert.ok(up(sheet([0, 1, 2, 3], [0, 1, 2], 5, at, () => 1)));
  // The river: deep in the middle, dry at both edges, so that its own shoreline never shows.
  const V = valleyOf(-3),
    s = sheet(
      [10, 12],
      [-16, 0, 16],
      LEVEL,
      (x, d) => [x, V.z + riverV(along(V, x)) + d],
      (x, z) => LEVEL - bedAt(V, x, z - V.z),
    );
  assert.ok(s.D[1] > 1);
  for (const i of [0, 2, 3, 5]) assert.ok(s.D[i] < 0, 'edge ' + s.D[i]);
  assert.ok(s.F.every((f) => f === 0));
});

import { across as onStreet, ROAD as WEAR, LANE as RUT, PITCH } from '../dist/world/wear.js';
test('wear knows where the streets are', () => {
  for (const n of [-3, 0, 2]) {
    assert.equal(onStreet(n * PITCH, n * PITCH), null, 'the middle of a block');
    assert.deepEqual(onStreet(n * PITCH + 27, n * PITCH), { a: 0, way: 'z' });
    assert.deepEqual(onStreet(n * PITCH, n * PITCH + 27 + RUT), { a: onStreet(0, 27 + RUT).a, way: 'x' });
    assert.ok(onStreet(n * PITCH + 27, n * PITCH - 27).crossing);
  }
  assert.ok(Math.abs(onStreet(0, 27 + RUT).a - RUT) < 1e-9);
  assert.equal(onStreet(27 + 6.2, 0), null);
  assert.ok(WEAR.includes(RUT.toFixed(2)));
});

import { Forecast, WEATHER, wet, snowing, sight, flash, thunderAfter, bolt } from '../dist/world/storm.js';
test('the weather changes by itself: clouds before rain, and every kind comes round', () => {
  let n = 7;
  const r = () => (n = (n * 16807) % 2147483647) / 2147483647,
    f = new Forecast(r),
    seen = [];
  let t = 0,
    was = f.kind;
  for (let i = 0; i < 90000; i++) {
    const k = f.step(1);
    if (k) {
      seen.push([was, k, i - t]);
      was = k;
      t = i;
    }
  }
  for (const k in WEATHER)
    if (!snowing(k))
      assert.ok(
        seen.some((s) => s[1] === k),
        k + ' never comes',
      ); // snow has its own test in seasons.test.mjs
  for (const [from, to, long] of seen.slice(1)) {
    const [a, b] = WEATHER[from].span;
    assert.ok(long >= a - 1 && long <= b + 1, from + ' lasted ' + long);
    assert.ok(WEATHER[from].next[to], from + ' to ' + to);
    if (wet(to) && !wet(from)) assert.equal(from, 'cloudy');
  }
  for (const k in WEATHER) assert.ok(Math.abs(Object.values(WEATHER[k].next).reduce((a, b) => a + b) - 1) < 1e-9);
});
test('the weather is saved, and hides people a little', () => {
  const f = new Forecast(() => 0.5);
  f.turn('storm');
  f.step(20);
  const g = new Forecast(() => 0.5, f.pack());
  assert.equal(g.kind, 'storm');
  assert.ok(Math.abs(g.left - f.left) < 1);
  assert.equal(new Forecast(() => 0.5, { kind: 'frogs', left: 9 }).kind, 'dry');
  assert.equal(sight(), 1);
  assert.ok(sight(1) < 1 && sight(1, 1) < sight(1) && sight(0, 0, 1) < sight(1, 1) && sight(1, 1, 1) > 0.5);
});
test('lightning flashes twice at most, and thunder comes later', () => {
  let peaks = 0;
  for (let i = 1; i < 400; i++) {
    const a = flash((i - 1) / 200),
      b = flash(i / 200),
      c = flash((i + 1) / 200);
    assert.ok(b <= 1);
    if (b > a && b >= c) peaks++;
  }
  assert.ok(peaks <= 2);
  assert.equal(flash(-1), 0);
  assert.equal(flash(2), 0);
  assert.ok(Math.abs(thunderAfter(686) - 2) < 1e-9);
  let s = 7;
  const L = bolt(() => (s = (s * 16807) % 2147483647) / 2147483647);
  assert.ok(L.length >= 26);
  assert.equal(L[0][1], 150);
  assert.ok(Math.min(...L.map((p) => p[3])) < 1e-6 && Math.min(...L.map((p) => p[3])) > -1e-6);
});

test('the cabin behind the glass fits into every car, and its seams lie on the body', () => {
  for (const [type, V] of Object.entries(VEHICLES)) {
    const c = cabin(type),
      p = panels(type);
    assert.equal(!!c, !!V.roof, type);
    if (c) {
      assert.ok(c.z0 < c.z1 && c.z1 < c.z2 && c.z2 < c.z3, type);
      assert.ok(c.belt > 0.8 && c.roof > c.belt + 0.35, type);
      assert.ok(c.high < c.low && c.low < V.W / 2, type);
      assert.ok(c.z1 + SEAT < c.z2 + 0.25, type + ' has room for its seats');
    }
    if (p) {
      assert.ok(p.hood > -V.L / 2 && p.hood < 0, type);
      assert.ok(p.half <= V.W / 2);
      if (!V.bed) assert.ok(p.boot < V.L / 2 && p.door > 0 && p.door < V.wb[1] - V.wr, type);
    }
  }
});
test('the lamps of cars lie on the body, on both sides alike', () => {
  for (const type of ['sedan', 'hatch', 'suv', 'pickup', 'van']) {
    const V = VEHICLES[type],
      a = buildVehicle(type).light.attributes.position.array;
    let left = 0,
      right = 0;
    for (let i = 0; i < a.length; i += 3) {
      assert.ok(Number.isFinite(a[i] + a[i + 1] + a[i + 2]), type);
      assert.ok(Math.abs(a[i + 2]) < V.L / 2 + 0.1 && Math.abs(a[i]) <= V.W / 2 + 0.02, type);
      a[i] < 0 ? left++ : right++;
    }
    assert.equal(left, right, type);
  }
});

test('steam and leaves are the same in every visit, and stay near where they belong', () => {
  let n = 0;
  for (let i = 0; i < 2000; i++) {
    const x = i * 7.13 - 900,
      z = i * 3.77 - 400;
    assert.equal(steaming(x, z), steaming(x, z));
    n += steaming(x, z);
  }
  assert.ok(n > 600 && n < 1000, 'some manholes steam, most do not: ' + n);
  assert.ok(pressure(3) > pressure(15) && pressure(15, 1) > pressure(15));
  for (let h = 0; h < 24; h++) assert.ok(pressure(h, 1) <= 1 && pressure(h) > 0);
  const a = shed(10, -20, 1, 'full');
  assert.deepEqual(a, shed(10, -20, 1, 'full'));
  assert.ok(a.length > shed(10, -20, 1, 'few').length);
  for (const [x, z, k, t] of a) {
    assert.ok(Math.hypot(x - 10, z + 20) < 3);
    assert.ok(k > 0 && k < 1 && t > 0 && t < 1);
  }
});

test('pigeons gather in the same places, away from the road, and mind who comes near', () => {
  let corners = 0;
  for (let i = -6; i < 6; i++)
    for (let j = -6; j < 6; j++) {
      assert.deepEqual(flocks(i, j, true), flocks(i, j, true));
      corners += flocks(i, j, false).take;
      for (const park of [true, false])
        for (const q of flocks(i, j, park).list) {
          assert.ok(Math.abs(q.x - i * 54) < 20 && Math.abs(q.z - j * 54) < 20, 'on the block');
          assert.ok(q.n >= 5 && q.n <= 16);
          if (!park) assert.ok(Math.abs(q.x - i * 54) > 17 && Math.abs(q.z - j * 54) > 17, 'on a corner');
        }
    }
  assert.ok(corners > 50 && corners < 110);
  assert.equal(flocks(0, 0, true).take, 2);
  assert.ok(startle(0) < 1 && startle(1.5) < 1.6 && startle(7) > 5 && startle(60) <= 11);
  let v = [0, 0, 0];
  const one = veer(v, [10, 0, 0], 2);
  assert.ok(Math.abs(one[0] - 2) < 1e-9);
  for (let i = 0; i < 9; i++) v = veer(v, [3, 4, 0], 1);
  assert.deepEqual(
    v.map((q) => +q.toFixed(6)),
    [3, 4, 0],
  );
  const g = pigeonGeometry(),
    n = g.attributes.position.count;
  for (const k of ['normal', 'color', 'limb', 'open']) assert.equal(g.attributes[k].count, n);
  assert.ok(n / 3 < 1500, 'light enough for a flock: ' + n / 3);
  for (const k of ['position', 'open']) assert.ok(g.attributes[k].array.every(Number.isFinite));
});

test('mist gathers before sunrise, burns off, and gives way to rain', () => {
  assert.ok(mist(6) > 0.95);
  assert.equal(mist(12), 0);
  assert.equal(mist(17), 0);
  assert.ok(mist(23.9) > 0.2 && mist(23.9) < 0.4);
  assert.ok(Math.abs(mist(23.999) - mist(0)) < 0.01, 'no jump at midnight');
  for (let h = 0; h < 24; h += 0.05) {
    assert.ok(Math.abs(mist(h + 0.05) - mist(h % 24)) < 0.06 || h > 23.9, 'no jumps at ' + h);
    assert.ok(mist(h, 1) <= 1 && mist(h, 1) >= mist(h));
    assert.equal(mist(h, 1, 1), 0);
  }
  assert.ok(glow(0.05) > 0.95 && glow(0.9) < 0.2);
  assert.equal(glow(0.05, 1), 0);
  assert.equal(glow(0.05, 0, 1), 0);
});

test('neon signs can be written, keep the hours of their shop and hang free', () => {
  for (const use in NEON) {
    assert.ok(USES[use]?.sign, use);
    const d = design(use, 'blade');
    assert.equal(strokes(NEON[use][1], 1, 0).filter((s) => s[1].some((p) => p.some(Number.isNaN))).length, 0);
    for (const c of NEON[use][1]) assert.ok(strokes(c, 1, 0).length, use + ' ' + c);
    for (const k of ['blade', 'window', 'open']) {
      const q = design(use, k);
      for (const [, pts] of q.tubes) {
        assert.ok(pts.length > 1);
        for (const [x, y] of pts)
          assert.ok(Math.abs(x) <= q.w / 2 + 0.02 && Math.abs(y) <= q.h / 2 + 0.02, use + ' ' + k);
      }
    }
    assert.ok(d.h > d.w);
  }
  assert.equal(burning('cafe', 'open', 22, false), 0);
  assert.equal(burning('cafe', 'open', 10, true), 1);
  assert.equal(burning('cafe', 'blade', 22, false), 1);
  assert.equal(burning('cafe', 'blade', 3, false), 0);
  assert.equal(burning('hotel', 'blade', 3, true), 1);
  assert.ok(burning('cafe', 'blade', 12, true) < 1);
  const b = { use: 'cafe', x: 44, z: 1, w: 18, d: 26, n: 3, style: 'loft', variant: 0 },
    seg = (l, s) => Math.max(3, Math.round(l / 3.5)),
    all = hang(b, seg);
  assert.deepEqual(
    all.map((s) => s.kind),
    ['open', 'window', 'blade', 'blade'],
  );
  assert.equal(hang(b, seg, () => false).length, 3);
  assert.equal(hang({ ...b, n: 1 }, seg).length, 2);
  assert.equal(hang({ ...b, use: 'bank' }, seg).length, 0);
  for (const s of all)
    if (s.kind === 'blade') {
      const h = (design('cafe', 'blade').h * s.k) / 2;
      assert.ok(s.y - h > 4 && s.y + h < 4.35 + 2 * 3.4, 'above the awning, below the roof');
    }
});
test('every room has a ceiling, whose beams never cross a lamp', () => {
  for (const [use, u] of Object.entries(USES))
    for (const plan of [u.ground, u.upper]) if (plan) assert.ok(THEMES[plan], use + ' ' + plan);
  for (const marks of [[], [0], [-3, 0, 3], [-5.2, -2.6, 0, 2.6, 5.2], [1, 1.3, 1.6]])
    for (const step of [1.7, 2.7, 5.2]) {
      const q = lines(-8, 8, step, marks, 0.42);
      for (const x of q) {
        assert.ok(Math.abs(x) < 8);
        for (const m of marks) assert.ok(Math.abs(m - x) >= 0.42 - 1e-5);
      }
      for (const a of q) for (const b of q) assert.ok(a === b || Math.abs(a - b) >= step * 0.3);
    }
  assert.equal(lines(-8, 8, 2).length, 7);
  assert.deepEqual(lines(0, 2, 5), []);
  const p = panel(4.5);
  assert.equal(p.length, 5);
  assert.ok(p[0][0] - p[0][1] / 2 > -2.25 && p.at(-1)[0] + p.at(-1)[1] / 2 < 2.25);
  assert.deepEqual(theme('flat', 12345), theme('flat', 12345));
  assert.equal(typeof theme('flat', 3).wall, 'number');
  assert.ok(new Set([0, 1, 2, 3].map((s) => theme('house', s).wall)).size === 4);
});
test('there are no bars in the city, and aquariums in their place', () => {
  assert.ok(!USES.bar && !NEON.bar);
  for (const [k, u] of Object.entries(USES))
    assert.ok(!/\b(bar|pub|club|lounge)\b/i.test([u.label, ...u.names].join(' ')), k);
  assert.equal(USES.aquarium.names.length, 3);
  for (const k of ['barcounter', 'bottles', 'dance']) assert.ok(!ITEMS[k], k);
  for (const k of ['tank', 'tunnel', 'jellies', 'touchpool']) assert.ok(ITEMS[k][1] > 1 && ITEMS[k][2] < 3.9, k);
  assert.ok(
    tankPane('jelly') >> 16 > 200 &&
      tankPane('above') >> 16 > 100 &&
      tankPane('above') >> 16 < 200 &&
      tankPane('reef') >> 16 === 0,
  );
});

test('cushions are round at the corners, full in the middle, and never leave their box', () => {
  for (const n of [3.2, 5, 14])
    for (const p of [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [0.3, -1, 0.7],
    ]) {
      const q = puff(...p, n);
      assert.ok(q.at.every((v) => Math.abs(v) <= 0.5 + 1e-9));
      assert.ok(Math.abs(Math.hypot(...q.normal) - 1) < 1e-9);
    }
  assert.equal(puff(0, 1, 0).at[1], 0.5);
  assert.ok(puff(1, 1, 1, 5).at[0] < puff(1, 1, 1, 14).at[0]);
  const a = tiny(5),
    b = tiny(5);
  for (let i = 0; i < 9; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});
test('flames stay in the grate and move slowly', () => {
  for (let t = 0; t < 40; t += 0.37)
    for (let x = -1; x <= 1; x += 0.1) {
      const h = tongue(x, t);
      assert.ok(h >= 0 && h < 1);
      assert.ok(Math.abs(tongue(x, t + 1 / 30) - h) < 0.03);
    }
  assert.equal(tongue(1, 3), 0);
});
test('furniture against an inner wall looks into its own room, and pictures keep off windows', () => {
  const walls = [
    { alongX: true, u: 0, v: 2, l: 6 },
    { alongX: true, u: 0, v: 2, l: 6, head: true },
    { alongX: false, u: 3, v: 0, l: 4 },
  ];
  const south = wallsOf([-3, 2.92, 2.08, 6], walls);
  assert.equal(south.length, 1);
  assert.equal(south[0].k, 0);
  assert.ok(south[0].at > 2);
  const north = wallsOf([-3, 2.92, -2, 1.92], walls);
  assert.deepEqual(north.map((g) => g.k).sort(), [2, 3]);
  assert.equal(wallsOf([-3, 3, 8, 12], walls).length, 0);
  const P = [{ x: 5, z: 0, inside: { isX: true, ww: 1.4 } }];
  assert.ok(covers({ x: 4.8, z: 0.5, w: 0.1, d: 1.6 }, P));
  assert.ok(!covers({ x: 4.8, z: 1.9, w: 0.1, d: 1.6 }, P));
  assert.ok(!covers({ x: -4.8, z: 0, w: 0.1, d: 1.6 }, P));
});
test('homes add their things last, so that saved damage keeps its place', async () => {
  const { furnish, USES } = await import('../dist/buildings/purposes.js');
  const rand = (s) => () => {
    let t = (s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const names = new Set(Object.values(HOME_ITEMS).map((d) => d[0]));
  let fires = 0,
    homes = 0;
  for (const use of Object.keys(USES))
    for (const f of [0, 1]) {
      if (!LIVED.has(f ? USES[use].upper : USES[use].ground)) continue;
      for (let s = 1; s < 6; s++) {
        const parts = [],
          b = {
            use,
            seed: s * 977,
            x: 0,
            z: 0,
            w: 14,
            d: 18,
            n: 3,
            liftX: 5,
            liftZ: -3,
            doors: [{ side: 's', x: 0, z: 9 }],
            parts: [],
            style: 'stone',
          };
        const E = {
          rand,
          part: (ch, name, x, y, z, w, h, d) => {
            const p = { name, x, y, z, w, h, d, entries: [] };
            parts.push(p);
            return p;
          },
          shape: () => ({}),
          box: () => ({}),
          addLight() {},
          collider() {},
          slabAbove() {},
        };
        furnish(E, { key: 'k', lights: [], buildings: [b], parts }, b, f, 0, 3.45, null);
        const first = parts.findIndex((p) => names.has(p.name));
        assert.ok(first > 0);
        homes++;
        fires += parts.some((p) => p.name === 'Fireplace');
        // Rugs and chairs of a home may follow, but nothing the floor plan itself puts down.
        assert.ok(
          parts.slice(first).every((p) => names.has(p.name) || ['Rug', 'Armchair'].includes(p.name)),
          use,
        );
      }
    }
  assert.ok(fires > homes * 0.4);
});
test('a canvas shows the picture it was given, without stretching it', () => {
  assert.equal(PICTURES.length, 16);
  for (let k = 0; k < 16; k++) assert.equal(which(hue(k)), k);
  assert.equal(which(hue(17)), 1);
  assert.equal(which(hue(-1)), 15);
  assert.deepEqual(crop(2, 1), [1, 0.5]);
  assert.deepEqual(crop(1, 2), [0.5, 1]);
  for (const [t, x] of PICTURES) assert.ok(t && x.length < 120, t);
  assert.ok(existsSync(new URL('../dist/assets/art/paintings.webp', import.meta.url)));
});
test('the dinosaur has a spine and every exhibit a label', () => {
  let last = -9;
  for (let i = 0; i <= 40; i++) {
    const [x, y, r] = spine(i / 40);
    assert.ok(x > last && y > 1.4 && y < 2.8 && r > 0);
    last = x;
  }
  for (const [t, x, f] of RELICS) assert.ok(t && x && typeof f === 'function');
  assert.equal(new Set(RELICS.map((r) => r[0])).size, RELICS.length);
  for (const [n, w, h, d] of Object.values(MUSEUM_ITEMS)) assert.ok(n && w > 0 && h > 0 && d > 0);
});
test('a label is read from in front of it, and only by who looks at it', () => {
  const p = (x, z, o = {}) => ({ tag: ['a', 'b'], alive: true, x, y: 1, z, w: 0.6, h: 2, d: 0.6, ...o }),
    a = p(0, -1.5),
    b = p(0, -1.9);
  assert.equal(reading([b, a], 0, 0, 0, 0), a);
  assert.equal(reading([a], 0, 0, 0, Math.PI), null);
  assert.equal(reading([p(0, -4)], 0, 0, 0, 0), null);
  const wall = p(0, -1, {
    tag: undefined,
    tags: [
      { x: -0.9, z: -0.85, tag: 1 },
      { x: 0.9, z: -0.85, tag: 2 },
      { x: -0.9, z: -1.15, tag: 3 },
    ],
  });
  assert.equal(reading([wall], 0.9, 0, 0, 0).tag, 2);
  assert.equal(reading([wall], -0.9, 0, 0, 0).tag, 1);
  assert.equal(reading([wall], -0.9, 0, -2, Math.PI).tag, 3);
  assert.equal(reading([p(0, -1.5, { alive: false }), p(0, -1.5, { tag: undefined })], 0, 0, 0, 0), null);
  assert.equal(reading([a], 0, 5, 0, 0), null);
});
test('a tilted piece leans the same way however its furniture stands', () => {
  const rot = ([x, y, z], v) => {
    let [a, b, c] = v;
    [a, b] = [a * Math.cos(z) - b * Math.sin(z), a * Math.sin(z) + b * Math.cos(z)];
    [a, c] = [a * Math.cos(y) + c * Math.sin(y), c * Math.cos(y) - a * Math.sin(y)];
    [b, c] = [b * Math.cos(x) - c * Math.sin(x), b * Math.sin(x) + c * Math.cos(x)];
    return [a, b, c];
  };
  for (const r of [
    [0.4, 0, 0],
    [Math.PI / 2, 0, 0],
    [-0.5, 0.3, 0.7],
    [0, 1, 0.2],
    [0.2, 0, 1.4],
  ])
    for (let k = 0; k < 4; k++)
      for (const v of [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]) {
        const a = (k * Math.PI) / 2,
          p = rot(turned(...r, a), v),
          q = rot([0, a, 0], rot(r, v));
        p.forEach((x, i) => assert.ok(Math.abs(x - q[i]) < 1e-6, r + ' ' + k + ' ' + v + ' ' + p + ' ' + q));
      }
});
test('a screen shows what it was given, and residents have two hearts', () => {
  for (const n of FILMS) for (const v of [0, 0.4, 1]) assert.equal(shown(show(n, v)), n);
  const peaks = [];
  for (let i = 1; i < 999; i++) {
    const [a, b, c] = [i - 1, i, i + 1].map((k) => beat(k / 1000));
    if (b > 0.4 && b > a && b >= c) peaks.push(i / 1000);
  }
  assert.equal(peaks.length, 2);
  assert.ok(Math.abs(beat(0.3) - beat(4.3)) < 1e-9);
  for (const [n, w, h, d] of Object.values(CLINIC_ITEMS)) assert.ok(n && w > 0 && h > 0 && d > 0);
});
test('a first aid point helps whoever is hurt, but not twice in a row', () => {
  assert.equal(treat(40, 100, 1e9), 'help');
  assert.equal(treat(100, 100, 1e9), 'well');
  assert.equal(treat(40, 100, REST_AID - 1), 'empty');
  assert.equal(treat(40, 100, REST_AID + 1), 'help');
});
test('every computer shows something that offices look at', () => {
  const seen = new Set();
  for (let n = -9; n < 40; n += 0.7) {
    assert.ok(FILMS.includes(working(n)));
    seen.add(working(n));
  }
  assert.equal(seen.size, 4);
  for (const [n, w, h, d] of Object.values(OFFICE_ITEMS)) assert.ok(n && w > 0 && h > 0 && d > 0);
  for (const k of Object.keys(OFFICE_ITEMS)) assert.equal(ITEMS[k], OFFICE_ITEMS[k]);
});
test('hotel rooms lie on both sides of the corridor, inside the house and apart from each other', () => {
  for (const [hw, hd, lv] of [
    [10, 11, -6],
    [7, 8, -4],
    [12, 14, -9],
  ]) {
    const C = chambers(hw, hd, lv);
    assert.ok(C.length >= 2 && C.length % 2 === 0);
    for (const {
      room: [a, b, c, d],
      side,
    } of C) {
      assert.ok(a < b && c < d && a >= -hw && b <= hw && d <= hd && c > lv);
      assert.ok(side === 'w' ? b < -0.7 : a > 0.7);
    }
    for (const p of C)
      for (const q of C) if (p !== q && p.side === q.side) assert.ok(p.room[3] <= q.room[2] || q.room[3] <= p.room[2]);
  }
  for (const k of Object.keys(HOTEL_ITEMS)) assert.equal(ITEMS[k], HOTEL_ITEMS[k]);
});
test('classrooms fill the front of a school, two of them upstairs if it is wide', () => {
  assert.equal(classrooms(10, 11, -6, 0).length, 1);
  assert.equal(classrooms(10, 11, -6, 1).length, 2);
  assert.equal(classrooms(7, 11, -6, 1).length, 1);
  for (const f of [0, 1])
    for (const [a, b, c, d] of classrooms(10, 11, -6, f)) assert.ok(a >= -10 && b <= 10 && a < b && c > -6 && d === 11);
  const [A, B] = classrooms(10, 11, -6, 1);
  assert.ok(A[1] < B[0]);
  for (const k of Object.keys(CIVIC_ITEMS)) assert.equal(ITEMS[k], CIVIC_ITEMS[k]);
  assert.equal(new Set(FILMS).size, FILMS.length);
  for (const n of FILMS) for (const v of [0, 0.5, 1]) assert.equal(shown(show(n, v)), n);
});
import { Roster, LOAD as SEATS, WAIT as GAP, SETBACK } from '../dist/people/relief.js';
import { berth as rideAt, aboardX, doorway as trainDoor } from '../dist/world/subway.js';
import {
  KINDS as THINGS,
  kindOf,
  sort as sortThing,
  force as windUp,
  speed as thrown,
  outcome,
  arc,
  GRAVITY,
} from '../dist/player/toss.js';
import { SHOTS, glide as drift, standing as standingAt } from '../dist/ui/title.js';
import { parse as wikiText, pieces } from '../dist/ui/guide.js';
// ---------- Stationed wardens, soldiers on the train, throwing, the title page and the wiki ----------
test('a taken out warden leaves a gap until a carrier brings another', () => {
  const r = new Roster();
  for (let i = 0; i < 3; i++) r.miss('0,0', 'p' + i, 'spot');
  assert.ok(r.empty('0,0', 'p1'));
  assert.equal(r.short('spot'), 3);
  assert.equal(r.due(), null);
  r.t = GAP - 1;
  assert.equal(r.due(), null);
  r.t = GAP;
  assert.equal(r.due(), '0,0');
  assert.equal(
    r.due(() => false),
    null,
  );
  r.miss('0,0', 'p3', 'beat');
  assert.equal(r.due(), null, 'a new loss starts the wait again');
  r.t += GAP;
  const l = r.load('0,0', 3);
  assert.equal(l.length, 3);
  assert.equal(r.short('beat'), 1);
  r.back('0,0', l);
  assert.equal(r.short('spot'), 3);
  r.t += GAP;
  assert.equal(r.due(), null, 'one that was stopped takes longer');
  r.t += SETBACK - GAP;
  assert.equal(r.due(), '0,0');
  assert.ok(SEATS >= 4 && SETBACK > GAP);
  r.forget('0,0');
  assert.equal(r.short('spot'), 0);
});
test('soldiers stand apart inside the train and get on through a door', () => {
  const at = Array.from({ length: 12 }, (_, i) => rideAt(i));
  for (const [i, a] of at.entries()) {
    assert.ok(Math.hypot(...a) > 1);
    for (const b of at.slice(0, i)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.45, i + '');
  }
  for (const x of [-500, 0, 137])
    for (const u of [-300, -12, 0, 9, 400]) {
      const p = aboardX(x, x + u);
      assert.ok(Math.abs(p - x) <= 19);
      if (Math.abs(u) < 18) assert.equal(p, x + u);
      assert.ok(Math.abs(trainDoor(x, x + u) - x) < 20);
    }
});
test('small things are known by their shape, and big ones are left alone', () => {
  const e = (o) => ({ upright: true, low: 0.8, ...o });
  assert.equal(kindOf(e({ geo: 'cyl', mat: 'ceramic', w: 0.09, d: 0.09, h: 0.1 })), 'Cup');
  assert.equal(kindOf(e({ geo: 'cyl', mat: 'ceramic', w: 0.24, d: 0.24, h: 0.015 })), 'Plate');
  assert.equal(kindOf(e({ geo: 'bottle', mat: 'x', w: 0.09, d: 0.09, h: 0.3 })), 'Bottle');
  assert.equal(kindOf(e({ geo: 'cyl', mat: 'ceramic', w: 0.09, d: 0.09, h: 0.1, low: 0 })), null);
  assert.equal(kindOf(e({ geo: 'box', mat: 'wood', w: 2, d: 1, h: 0.8 })), null);
  const l = sortThing([
    { geo: 'cyl', mat: 'ceramic', w: 0.24, d: 0.24, h: 0.015, x: 0, z: 0, low: 0.8, upright: true },
    { geo: 'ball', mat: 'plain', w: 0.1, d: 0.1, h: 0.1, x: 0.02, z: 0, low: 0.82, upright: true },
    { geo: 'box', mat: 'wood', w: 2, d: 1, h: 0.05, x: 0, z: 0, low: 0.75, upright: true },
  ]);
  assert.deepEqual(l, [{ name: 'Plate', list: [0, 1] }], 'what lies on a plate goes along');
});
test('throws: longer holds go further, heavy things hurt more, helmets help', () => {
  assert.ok(windUp(0) < windUp(0.4) && windUp(5) === 1);
  assert.ok(thrown(0.5, 1) > thrown(0.5, 0.4));
  assert.ok(thrown(0.15, 1) >= thrown(9, 1));
  assert.equal(outcome(0.5, 16, { head: true }), 'out');
  assert.notEqual(outcome(0.5, 14, { head: true, warden: true }), 'nothing');
  assert.equal(outcome(0.1, 6), 'nothing');
  assert.equal(outcome(THINGS['Office chair'].m, thrown(9, 1), { warden: true }), 'out');
  const a = arc([0, 1.6, 0], [10, 2, 0], 20, 0.05);
  assert.equal(a.length, 20);
  assert.ok(a.at(-1)[1] < 1.6 && Math.abs(a.at(-1)[0] - 10) < 1e-9);
  const v = 2 - GRAVITY * 1;
  assert.ok(v < 0);
  for (const k in THINGS) assert.ok(THINGS[k].m > 0 && THINGS[k].noise >= 0, k);
});
test('the title camera cuts in the dark and never jumps', () => {
  const all = SHOTS.reduce((a, s) => a + s.secs, 0);
  let p = drift(0);
  assert.equal(p.dark, 0);
  for (let t = 0.05; t < all * 2; t += 0.05) {
    const q = drift(t);
    if (q.i === p.i) assert.ok(Math.hypot(...q.at.map((v, i) => v - p.at[i])) < 0.4, 'at ' + t);
    else assert.ok(p.dark > 0.9 && q.dark > 0.9, 'cut at ' + t);
    p = q;
  }
  assert.deepEqual(drift(3, true), drift(90, true));
  assert.ok(!SHOTS[0].stand, 'the streets are not there yet');
  assert.equal(standingAt({ mission: 0 }).button, 'Go undercover');
  assert.match(standingAt({ mission: 2 }).line, /3 of/);
  assert.match(standingAt({ mission: 99 }).line, /told/);
});
test('the wiki reads its own text', () => {
  assert.deepEqual(wikiText('One.\n\n## Two\n- a\n- b\n\n1. c'), [
    { kind: 'p', text: 'One.' },
    { kind: 'h3', text: 'Two' },
    { kind: 'ul', items: ['a', 'b'] },
    { kind: 'ol', items: ['c'] },
  ]);
  assert.deepEqual(
    pieces('Press `E` near [[b-bank|a bank]] or **run**').map((q) => q.kind + ':' + q.text),
    ['text:Press ', 'kbd:E', 'text: near ', 'link:a bank', 'text: or ', 'b:run'],
  );
});

test('something new is only drawn once its shaders are ready', () => {
  const programs = [],
    program = () => ({ ok: false, isReady: () => program.all }),
    renderer = {
      info: { programs },
      properties: { get: () => ({}) },
      compile(root) {
        root.traverse(() => programs.push(program()));
        return new Set();
      },
    },
    scene = new THREE.Scene(),
    dressed = [],
    gate = new Gate(renderer, [{ visible: false }], (m) => dressed.push(m)),
    a = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()),
    seen = (now) => {
      gate.enter(scene, null, now);
      const v = scene.children.map((o) => o.visible);
      gate.leave();
      assert.ok(scene.children.every((o) => o.visible));
      return v;
    };
  scene.add(a);
  program.all = false;
  assert.deepEqual(seen(0), [false]);
  assert.deepEqual(seen(100), [false]);
  program.all = true;
  assert.deepEqual(seen(200), [true]);
  assert.equal(dressed.length, 1);
  // The same material on many things at once needs another shader; what is there already stays in the picture.
  program.all = false;
  scene.add(new THREE.InstancedMesh(a.geometry, a.material, 2));
  assert.deepEqual(seen(300), [true, false]);
  assert.deepEqual(seen(9000), [true, true], 'not for ever');
});
