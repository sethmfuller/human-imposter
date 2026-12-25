// The guide must explain everything there is. When one of these fails after adding something to the game, write its article in dist/wiki.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS as FEST } from '../dist/story/events.js';
import { NEEDS } from '../dist/player/flat.js';
import { TRAITS } from '../dist/player/vigor.js';
import { EVENTFUL } from '../dist/people/onlookers.js';
import { STORIES } from '../dist/ui/paper.js';
import { SAID } from '../dist/ui/feed.js';
import { SCENES } from '../dist/people/scenes.js';
import { CREW, WAYS } from '../dist/player/caper.js';
import { LOOSE } from '../dist/vehicles/dents.js';
import { TRADES, EXTRAS as EXTRAS_OF } from '../dist/player/business.js';
import { EVENTS } from '../dist/sports/race.js';
import { MACHINES } from '../dist/sports/arcade.js';
import { FISH } from '../dist/sports/angling.js';
import { STATIONS } from '../dist/audio/radio.js';
import { MOTOS } from '../dist/vehicles/moto.js';
import { STAGES } from '../dist/vehicles/tuning.js';
import { KINDS as KINDS_OF_STRIP } from '../dist/world/plan.js';
import { FAVOURS } from '../dist/people/favours.js';
import { existsSync } from 'node:fs';
import { ARTICLES, SHELVES, byId, links, find, hours, plain } from '../dist/ui/wiki.js';
import { TIPS } from '../dist/people/talk.js';
import { USES } from '../dist/buildings/purposes.js';
import { VEHICLES } from '../dist/vehicles/models.js';
import { MISSIONS, CUSTOMS } from '../dist/people/culture.js';
import { OUTFITS } from '../dist/player/disguise.js';
import { GOODS } from '../dist/player/store.js';
import { TEAMS } from '../dist/invasion/teams.js';
import { PLACES } from '../dist/invasion/war.js';
import { PLANS } from '../dist/invasion/campaign.js';
import { WEATHER } from '../dist/world/storm.js';
import { KINDS } from '../dist/player/toss.js';
import { WAGES } from '../dist/player/jobs.js';
import { OFFENCES } from '../dist/story/infiltration.js';
import { STYLES } from '../dist/invasion/reign.js';
import { MOODS } from '../dist/people/bonds.js';

test('everything in the game has an article in the guide', () => {
  const covered = new Set(ARTICLES.flatMap((a) => a.covers)),
    want = {
      event: Object.keys(FEST),
      ride: ['taxi', 'tram', 'bus'],
      trait: Object.keys(TRAITS),
      need: Object.keys(NEEDS),
      crowd: Object.keys(EVENTFUL),
      race: Object.keys(EVENTS),
      machine: Object.keys(MACHINES),
      fish: Object.keys(FISH),
      trade: Object.keys(TRADES),
      extra: Object.keys(EXTRAS_OF),
      station: STATIONS.map((s) => s.id),
      moto: Object.keys(MOTOS),
      stage: Object.keys(STAGES),
      loose: Object.keys(LOOSE),
      tip: Object.keys(TIPS),
      crew: Object.keys(CREW),
      way: Object.keys(WAYS),
      scene: Object.keys(SCENES),
      said: Object.keys(SAID),
      strip: KINDS_OF_STRIP,
      story: Object.keys(STORIES),
      favour: Object.keys(FAVOURS),
      use: Object.keys(USES),
      vehicle: [...Object.keys(VEHICLES), 'titan'],
      mission: MISSIONS.map((m) => m.id),
      custom: CUSTOMS.map((c) => c.id),
      outfit: Object.keys(OUTFITS),
      good: GOODS.map((g) => g.id),
      team: TEAMS.map((t) => t.id),
      foe: ['wraith', 'turret'],
      front: PLACES.map((p) => p.id),
      plan: Object.keys(PLANS),
      weather: Object.keys(WEATHER),
      thing: Object.keys(KINDS),
      job: Object.keys(WAGES),
      offence: Object.keys(OFFENCES),
      style: Object.keys(STYLES),
      mood: Object.keys(MOODS),
    };
  for (const [kind, ids] of Object.entries(want))
    for (const id of ids) assert.ok(covered.has(kind + ':' + id), `no article covers ${kind}:${id}`);
});
test('articles of the guide are complete and lead to one another', () => {
  assert.equal(new Set(ARTICLES.map((a) => a.id)).size, ARTICLES.length);
  for (const a of ARTICLES) {
    assert.ok(
      SHELVES.some((s) => s.id === a.shelf),
      a.id,
    );
    assert.ok(a.lead && a.body && a.name, a.id);
    for (const l of links(a)) assert.ok(byId[l], `${a.id} links to ${l}`);
    for (const f of a.facts) assert.ok(f.length === 2 && f.every((v) => v && !/undefined|NaN/.test(v)), a.id + ' ' + f);
    assert.doesNotMatch(a.body + a.lead, /undefined|NaN|—/, a.id);
    if (a.hidden) assert.ok(links(byId[a.hidden]).includes(a.id), a.id);
  }
  for (const s of SHELVES)
    assert.ok(
      ARTICLES.some((a) => a.shelf === s.id),
      s.id,
    );
});
test('pictures of the guide exist', () => {
  for (const a of [...ARTICLES, ...SHELVES])
    assert.ok(a.pic && existsSync(new URL(`../dist/assets/guide/${a.pic}.webp`, import.meta.url)), a.pic);
});
test('the guide finds articles by name first', () => {
  assert.equal(find('bank')[0].id, 'b-bank');
  assert.equal(find('subway')[0].id, 'subway');
  assert.ok(find('fog').some((a) => a.id === 'weather'));
  assert.deepEqual(find('zzzz'), []);
  assert.deepEqual(find('  '), []);
  assert.equal(hours([7, 21]), '7 am to 9 pm');
  assert.equal(hours([0, 24]), 'Day and night');
  assert.equal(hours([14, 24]), '2 pm to midnight');
  assert.equal(plain('**A** [[bob]] `E`'), 'A Bob E');
});
