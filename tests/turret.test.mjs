// The auto turrets: when they are awake, whose they are, and what they take.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TURRET, Turrets, bite, ease, mode } from '../dist/invasion/turret.js';
import { CAMPS, TURRETS } from '../dist/buildings/base.js';
import { Campaign } from '../dist/invasion/campaign.js';
import { PLACES } from '../dist/invasion/war.js';
import { TEAMS } from '../dist/invasion/teams.js';

const doctor = TEAMS.findIndex((t) => t.doctor);
// A base with nothing in the way. on: what differs.
function field(on = {}) {
  const war = new Campaign({ phase: 'war' }),
    log = { hurt: 0, wounds: 0, wings: 0, saves: 0 },
    E = {
      CELL: 54,
      war,
      player: { x: 40, y: 0.17, z: -235 },
      life: { people: [], t: 0 },
      squad: { up: [], hurt: () => log.wounds++, wing: () => log.wings++ },
      pursuit: { chasing: true, feud: 0, sheltered: false, sees: () => true, speed: () => 0, hurt: () => log.hurt++ },
      weapons: { incoming: (...a) => a[6], flash() {} },
      cover: { ease: { armed: true }, event() {} },
      base: { here: () => ({}) },
      chunks: new Map(),
      getVehicle: () => null,
      clear: () => true,
      nearness: () => 1,
      sound() {},
      notify() {},
      caption() {},
      saveWar: () => log.saves++,
      setAlive: (p, yes) => (p.alive = yes),
      ...on,
    };
  for (const c of CAMPS) {
    const ch = { detail: true, parts: [] };
    ch.parts = TURRETS.filter((t) => t.camp === c.id).map((t) => ({ turret: t.id, alive: true, ch }));
    E.chunks.set(c.key, ch);
  }
  const T = (E.turrets = new Turrets(E));
  T.asked = true;
  const t = T.list.find((t) => t.id === 'gate');
  return {
    E,
    T,
    t,
    log,
    run: (s) => {
      for (let i = 0; i < s * 20; i++) ((E.life.t += 0.05), T.update(0.05));
    },
  };
}

test('turrets sleep on a quiet day, wake with an alarm, and stop once their place is taken', () => {
  const t = { id: 'core', place: 'command' },
    w = { phase: 'quiet', taken: [], turned: [], chase: false };
  assert.equal(mode(t, w), 'off');
  assert.equal(mode(t, { ...w, chase: true }), 'theirs');
  assert.equal(mode(t, { ...w, phase: 'war' }), 'theirs');
  assert.equal(mode(t, { ...w, phase: 'war', taken: ['command'] }), 'off');
  assert.equal(mode(t, { ...w, phase: 'war', taken: ['command'], turned: ['core'] }), 'ours');
  assert.equal(mode(t, { ...w, turned: ['core'] }), 'off', 'it keeps up appearances');
  assert.equal(mode(t, { ...w, phase: 'won' }), 'off');
});

test('every turret stands in a camp and belongs to a place that can be taken', () => {
  assert.equal(new Set(TURRETS.map((t) => t.id)).size, TURRETS.length);
  for (const t of TURRETS) {
    assert.ok(CAMPS.some((c) => c.id === t.camp));
    assert.ok(PLACES.some((p) => p.id === t.place));
  }
});

test('a turret turns the short way, and no faster than it can', () => {
  assert.ok(Math.abs(ease(3, -3, 0.1) - 3.1) < 1e-9);
  assert.equal(ease(0, 0.05, 0.1), 0.05);
});

test('it fires at the player only after its lamp has been red, and never at somebody at its foot', () => {
  const { E, t, log, run } = field();
  Object.assign(E.player, { x: t.x, z: t.z + 10 });
  run(TURRET.lock * 0.8);
  assert.equal(log.hurt, 0, 'time to get away');
  run(12);
  assert.ok(log.hurt > 0);
  const n = log.hurt;
  Object.assign(E.player, { x: t.x, z: t.z + 1.5 });
  for (const o of E.turrets.list) if (o !== t) o.p.alive = false;
  run(6);
  assert.equal(log.hurt, n);
});

test('an engineer beside it turns it round, others do not, and a repaired one is theirs again', () => {
  const { E, t, run } = field();
  E.pursuit.chasing = false;
  E.squad.up = [{ team: (doctor + 1) % TEAMS.length, x: t.x + 1, y: 0.17, z: t.z }];
  run(TURRET.work + 1);
  assert.equal(t.mode, 'theirs');
  E.squad.up = [{ team: doctor, name: 'Doc', x: t.x + 1, y: 0.17, z: t.z }];
  run(1);
  assert.ok(!E.turrets.live(t), 'nobody fires a rocket at their own engineer');
  run(TURRET.work);
  assert.equal(t.mode, 'ours');
  assert.deepEqual(new Campaign(E.war.pack()).turned, ['gate'], 'it is saved');
  t.p.alive = false;
  run(1);
  assert.deepEqual(E.war.turned, []);
  t.p.alive = true;
  E.squad.up = [];
  run(1);
  assert.equal(t.mode, 'theirs');
});

test('one that was turned round shoots at wardens', () => {
  const { E, t, log, run } = field();
  E.war.turned.push('gate');
  E.pursuit.chasing = false;
  E.life.people = [{ warden: true, state: 'hunt', x: t.x, y: 0.17, z: t.z + 9 }];
  run(8);
  assert.ok(log.wings > 0);
  assert.equal(log.hurt, 0);
});

test('bullets wear it down, and the sniper rifle does it faster', () => {
  const { E, t, run } = field();
  run(0.5);
  for (let i = 1; i < TURRET.hits; i++) E.turrets.struck(t.p, 1);
  assert.ok(t.p.alive);
  E.turrets.struck(t.p, 1);
  assert.ok(!t.p.alive);
  assert.ok(bite(2) > bite(1));
  E.turrets.struck({}, 1); // any other piece of the city
});

test('a failed invasion gives the turrets back', () => {
  const c = new Campaign({ phase: 'war', turned: ['core', 'nonsense', 'core'] });
  assert.deepEqual(c.turned, ['core']);
  c.fail();
  assert.deepEqual(c.turned, []);
});
