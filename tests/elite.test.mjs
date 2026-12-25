// The Iron Wraith: what hurts it, whom it reaches, and where it turns out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WRAITH, HOMES, harm, reaches, escort, Elite } from '../dist/invasion/elite.js';
import { PLACES } from '../dist/invasion/war.js';

test('an Iron Wraith shrugs off fists, is scratched by bullets and hurt by rockets', () => {
  assert.equal(harm(1, 'punch'), 0);
  assert.equal(harm(1.6, 'shot'), 1);
  assert.equal(harm(1.6, 'punch'), 1, "a soldier's bullet");
  assert.ok(harm(1.6, 'head') > harm(1.6, 'shot'));
  assert.ok(harm(4, 'blast') > harm(3, 'car'));
  assert.ok(WRAITH.hits / harm(4, 'blast') >= 2, 'one rocket is not enough');
});

test('its blow only lands in front of it, near, and on the same floor', () => {
  const w = { x: 0, y: 0, z: 0, yaw: 0 };
  assert.ok(reaches(w, { x: 0, y: 0, z: 2 }));
  assert.ok(!reaches(w, { x: 0, y: 0, z: -2 }), 'behind it');
  assert.ok(!reaches(w, { x: 0, y: 0, z: 4 }), 'too far');
  assert.ok(!reaches(w, { x: 0, y: 4, z: 2 }), 'a floor above');
});

test('it can be outrun, and its blow can be seen coming', () => {
  assert.ok(WRAITH.speed < 6.3);
  assert.ok(WRAITH.wind >= 0.5);
  assert.ok(WRAITH.claw < 100, 'one blow never ends it');
});

test('only some places have one, and all of them exist', () => {
  for (const id of HOMES) assert.ok(PLACES.some((p) => p.id === id));
  assert.equal(escort('plaza'), 0);
  assert.equal(escort('command'), 1);
});

test('without its model nobody turns out', () => {
  const E = { life: { crowd: { models: [] }, spawnWarden: () => assert.fail('nobody should appear') } };
  assert.equal(new Elite(E).call(), null);
});

test('it falls once it has taken enough', () => {
  const e = new Elite({ life: { crowd: { models: [] } }, puff() {} }),
    w = e.enlist({ x: 0, y: 0, z: 0 });
  for (let i = 1; i < WRAITH.hits; i++) assert.ok(e.withstand(w, 1.6, 'shot'));
  assert.ok(!e.withstand(w, 1.6, 'shot'));
});
