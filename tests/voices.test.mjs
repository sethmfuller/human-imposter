// The language of the residents and their voices.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { own } from './sources.mjs';
import { translate, alien, syllables, voiceOf, prosody, mouth, VOWELS, CONSONANTS } from '../dist/audio/voices.js';
test('a word is always the same word, and endings mean the same', () => {
  assert.equal(translate('Hello'), translate('hello'));
  assert.notEqual(translate('tea'), translate('queue'));
  assert.ok(translate('walking').endsWith('ren'));
  assert.ok(translate('kettles').endsWith('i'));
  assert.equal(alien('Hello, Zorla. We wait.').includes('Zorla'), true);
  assert.match(alien('Is it on?'), /^[A-Z].*\?$/);
});
test('no word of theirs means something in ours', () => {
  const words = new Set();
  for (const f of own())
    for (const w of readFileSync(f, 'utf8')
      .toLowerCase()
      .match(/[a-z]{1,16}/g))
      words.add(w);
  const BAD = /\b(bum|anal|numb|boo+b|bal+z|moron|venal)\w*\b/;
  let n = 0;
  for (const w of words) {
    const a = translate(w);
    assert.ok(a && /^[a-z]+$/.test(a), w);
    assert.ok(!BAD.test(a), w + ' would be ' + a);
    n++;
  }
  assert.ok(n > 5000);
});
test('everything written can be said', () => {
  for (const l of ['Move along, please. Or do not.', 'No!', 'Room 12 is free.', 'Zorla Vint? Ts ts.']) {
    const S = syllables(alien(l));
    assert.ok(S.length);
    for (const s of S) assert.ok(VOWELS[s.v] && (s.c === '' || CONSONANTS[s.c]), l);
  }
});
test('everybody keeps a voice of their own', () => {
  const a = voiceOf({ seed: 12.3, look: 0 });
  assert.deepEqual(a, voiceOf({ seed: 12.3, look: 0 }));
  assert.notEqual(a.pitch, voiceOf({ seed: 40.1, look: 0 }).pitch);
  const kid = voiceOf({ seed: 12.3, kid: true }),
    bob = voiceOf({ seed: 12.3, six: true });
  assert.ok(kid.pitch > voiceOf({ seed: 12.3, look: 1 }).pitch && bob.pitch < a.pitch);
});
test('questions rise, statements sink, and nobody talks for ever', () => {
  const v = voiceOf({ seed: 12.3, look: 0 }),
    end = (l) => prosody(l, v).notes.at(-1).f;
  assert.ok(end('Mamir nov mono?') > end('Mamir nov mono.') * 1.2);
  assert.ok(prosody('ma '.repeat(200), v).dur < 8);
  const N = prosody('Mamir nov, mono.', v);
  for (let i = 1; i < N.notes.length; i++) assert.ok(N.notes[i].t >= N.notes[i - 1].t + N.notes[i - 1].len - 1e-9);
  assert.equal(mouth(N, N.dur + 1), 0);
  let m = 0;
  for (let t = 0; t < N.dur; t += 0.02) {
    const k = mouth(N, t);
    assert.ok(k >= 0 && k <= 1);
    m = Math.max(m, k);
  }
  assert.ok(m > 0.6);
});
